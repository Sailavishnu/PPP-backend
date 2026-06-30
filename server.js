require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const helmet   = require('helmet');
const morgan   = require('morgan');
const cookieParser = require('cookie-parser');
const limits   = require('./src/middleware/rateLimit');
const originCheck = require('./src/middleware/originCheck');

const http     = require('http');
const { initSocket } = require('./src/services/socket');

const app = express();

const server = http.createServer(app);
initSocket(server);

// Admin and app APIs are session/state driven; avoid cached 304 responses
// so clients always receive a fresh JSON payload.
app.disable('etag');

// Trust the loopback proxy (and any future reverse proxy) so rate-limit reads
// the correct client IP. Without this express-rate-limit emits a validation
// warning in dev.
app.set('trust proxy', 1);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "http://localhost:5000", "https://api.groq.com", "https://www.googleapis.com"],
    },
  },
}));
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));
app.use(cookieParser());
// Pin a small JSON limit so oversized bodies fail fast (instead of OOM).
app.use(express.json({ limit: '100kb' }));
app.use(morgan('dev'));
app.use(originCheck);

app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Global per-IP ceiling. Per-route limits are stricter where it matters.
app.use('/api', limits.api);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',          require('./src/routes/auth'));
app.use('/api/dashboard',     require('./src/routes/dashboard'));
app.use('/api/results',       require('./src/routes/results'));
app.use('/api/community',     require('./src/routes/community'));
app.use('/api/chat',          require('./src/routes/chat'));
app.use('/api/users',         require('./src/routes/users'));
app.use('/api/notifications', require('./src/routes/notifications'));
app.use('/api/ai',            require('./src/routes/ai'));
app.use('/api/admin/auth',    require('./src/routes/adminAuthRoutes'));
app.use('/api/admin',         require('./src/routes/admin'));
app.use('/api/reviews',       require('./src/routes/reviews'));
app.use('/api/support',       require('./src/routes/support'));

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

// 404
app.use((_, res) => res.status(404).json({ message: 'Route not found.' }));

// JSON error handler — catches body-parser 'PayloadTooLargeError', etc.
// Express identifies this as an error handler by its 4-arg signature; do not
// rename or drop unused params.
app.use(function jsonErrorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Server error.',
    code: err.type || err.code,
  });
});


mongoose.connect(process.env.MONGO_URI, { dbName: 'PPP' })
  .then(async () => {
    console.log('✅ MongoDB connected');
    const { verifySMTP } = require('./src/services/email');
    verifySMTP();
    server.listen(process.env.PORT, () =>
      console.log('🚀 Server running with Socket.io')
    );
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed');
    process.exit(1);
  });
