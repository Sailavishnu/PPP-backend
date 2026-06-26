const Joi = require('joi');

const objectId = Joi.string().pattern(/^[a-f0-9]{24}$/i);

// ── Sanitization helpers ─────────────────────────────────────────────────────
// Strip HTML / script tags from any free-text field
const safeText = (max = 120) =>
  Joi.string()
    .max(max)
    .trim()
    .replace(/<[^>]*>/g, '')          // strip HTML tags
    .replace(/[<>{}$]/g, '');         // strip dangerous chars

// India-style 10-digit mobile. Accept any input (spaces, dashes, +91) — strip
// non-digits first, then validate the bare 10-digit form. Stored as 10 digits.
const phone = Joi.string()
  .custom((raw, helpers) => {
    if (raw === undefined || raw === null || String(raw).trim() === '') return undefined;
    const digits = String(raw).replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return helpers.message({ custom: 'Phone must be a valid 10-digit Indian mobile number (starting with 6-9)' });
    }
    return digits;
  });

// Alphanumeric + limited punctuation only (for names, colleges, etc.)
const safeString = (max = 120) =>
  Joi.string()
    .max(max)
    .trim()
    .pattern(/^[a-zA-Z0-9\s.,()'\-&/]+$/)
    .message(`Must contain only letters, numbers, and basic punctuation (max ${max} chars)`);

// ── Schemas ──────────────────────────────────────────────────────────────────

exports.googleAuth = Joi.object({
  credential:   Joi.string().max(4096),
  access_token: Joi.string().max(4096),
}).or('credential', 'access_token');

exports.onboarding = Joi.object({
  // Profile completion
  name:           safeString(60).min(2),
  phone:          phone.optional(),
  college:        safeString(120),
  branch:         Joi.string().max(100).valid(
    'Computer Science and Engineering (CSE)',
    'Information Technology (IT)',
    'Electronics and Communication (ECE)',
    'Electrical and Electronics (EEE)',
    'Mechanical Engineering (MECH)',
    'Civil Engineering (CIVIL)',
    'Other'
  ),
  currentYear:    Joi.string().valid('1st', '2nd', '3rd', 'Final'),
  targetGradYear: Joi.number().integer().min(new Date().getFullYear()).max(new Date().getFullYear() + 6),

  // Onboarding answers
  targetCompanies:  Joi.array().items(
    Joi.string().max(60).pattern(/^[a-zA-Z0-9\s.\-&]+$/)
  ).max(10),
  targetDate:       Joi.date().min('now').max(new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000)),
  learningLanguage: Joi.string().valid('python', 'java', 'cpp', 'c', 'js'),
  comfortLevel:     Joi.string().valid('beginner', 'basic', 'intermediate', 'advanced'),
  skillVector:      Joi.object().pattern(
    Joi.string().valid('dsa', 'aptitude', 'coreCS', 'oops', 'communication'),
    Joi.number().min(0).max(1)
  ),
  dailyHours:       Joi.number().integer().valid(1, 2, 3, 4),

  // Senior self-declare
  isSenior: Joi.boolean(),
  company:  safeString(80).allow(''),
  jobRole:  safeString(80).allow(''),
  gradYear: Joi.number().integer().min(1980).max(new Date().getFullYear()),
  bio:      safeText(280).allow(''),
});

// Profile self-edit (post-onboarding). Only fields a user can change.
exports.updateProfile = Joi.object({
  name:             safeString(60).min(2),
  phone:            phone.optional().allow(''),
  college:          safeString(120).allow(''),
  branch:           Joi.string().max(100).allow(''),
  targetGradYear:   Joi.number().integer().min(2000).max(new Date().getFullYear() + 6),
  bio:              safeText(280).allow(''),
  company:          safeString(80).allow(''),
  jobRole:          safeString(80).allow(''),
  gradYear:         Joi.number().integer().min(1980).max(new Date().getFullYear()),
  theme:            Joi.string().valid('light', 'dark'),
  learningLanguage: Joi.string().valid('python', 'java', 'cpp', 'c', 'js', '').allow(''),
  dailyHours:       Joi.number().integer().valid(1, 2, 3, 4),
}).min(1);

exports.objectIdParam = Joi.object({ id: objectId.required() });
