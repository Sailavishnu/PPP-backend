const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

// Generic API ceiling so a runaway client can't hammer us.
const api = rateLimit({
  windowMs: 60 * 1000,
  max: 300,                   // 300 requests/min/ip
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many requests, slow down.' },
});

// Login/signup are sensitive — small bucket per IP.
const auth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many auth attempts. Try again in 15 minutes.' },
});

const adminLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Try again in 15 minutes.' },
});

// Writes (messages, posts, replies) — per-user when possible, per-IP fallback.
const write = rateLimit({
  windowMs: 60 * 1000,
  max: 60,                    // 1 msg/sec/user average
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req, res) => req.user?._id?.toString() || ipKeyGenerator(req.ip),
  message: { message: 'You\'re sending things too fast.' },
});

module.exports = { api, auth, adminLogin, write };
