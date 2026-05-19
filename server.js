require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const helmet   = require('helmet');
const morgan   = require('morgan');

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));
app.use(express.json());
app.use(morgan('dev'));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',          require('./src/routes/auth'));
app.use('/api/results',       require('./src/routes/results'));
app.use('/api/community',     require('./src/routes/community'));
app.use('/api/chat',          require('./src/routes/chat'));
app.use('/api/prefs',         require('./src/routes/prefs'));
app.use('/api/users',         require('./src/routes/users'));
app.use('/api/notifications', require('./src/routes/notifications'));

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

// 404
app.use((_, res) => res.status(404).json({ message: 'Route not found.' }));

// ─── DB + Start ───────────────────────────────────────────────────────────────
const { ensureSeedChannels } = require('./src/services/channels');

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✅ MongoDB connected →', process.env.MONGO_URI);
    await ensureSeedChannels();
    app.listen(process.env.PORT, () =>
      console.log(`🚀 Server running on http://localhost:${process.env.PORT}`)
    );
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
