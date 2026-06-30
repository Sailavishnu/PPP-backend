const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;

function parseCookies(cookieString) {
  if (!cookieString) return {};
  return cookieString.split(';').reduce((acc, pair) => {
    const parts = pair.split('=');
    if (parts[0]) {
      acc[parts[0].trim()] = (parts[1] || '').trim();
    }
    return acc;
  }, {});
}

exports.initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      credentials: true,
    },
  });

  // Auth Middleware
  io.use((socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie || '');
      const token = cookies.ppp_token || socket.handshake.auth?.token || socket.handshake.query?.token;

      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected to socket: ${socket.userId}`);

    // Join personal room for notifications and targeted messages
    socket.join(`user:${socket.userId}`);

    socket.on('join_convo', (convoId) => {
      socket.join(`convo:${convoId}`);
      console.log(`🔌 User ${socket.userId} joined conversation room convo:${convoId}`);
    });

    socket.on('leave_convo', (convoId) => {
      socket.leave(`convo:${convoId}`);
      console.log(`🔌 User ${socket.userId} left conversation room convo:${convoId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected from socket: ${socket.userId}`);
    });
  });

  return io;
};

exports.getIO = () => {
  return io;
};
