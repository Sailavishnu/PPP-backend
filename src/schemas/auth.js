const Joi = require('joi');

const objectId = Joi.string().pattern(/^[a-f0-9]{24}$/i);

// India-style 10-digit mobile. Accept any input (spaces, dashes, +91) — strip
// non-digits first, then validate the bare 10-digit form. Stored as 10 digits.
const phone = Joi.string()
  .custom((raw, helpers) => {
    if (raw === undefined || raw === null || String(raw).trim() === '') return undefined;
    const digits = String(raw).replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return helpers.message({ custom: 'phone must be a valid 10-digit Indian mobile number' });
    }
    return digits;
  });

exports.signup = Joi.object({
  name:           Joi.string().min(2).max(60).trim().required(),
  email:          Joi.string().email().lowercase().trim().max(160).required(),
  phone:          phone.optional(),
  password:       Joi.string().min(8).max(128).required(),
  college:        Joi.string().max(120).allow(''),
  branch:         Joi.string().max(60).allow(''),
  currentYear:    Joi.string().valid('1st', '2nd', '3rd', 'Final').allow(''),
  targetGradYear: Joi.number().integer().min(2000).max(2100),
});

exports.login = Joi.object({
  email:    Joi.string().email().lowercase().trim().required(),
  password: Joi.string().required(),
});

exports.googleAuth = Joi.object({
  credential:   Joi.string(),
  access_token: Joi.string(),
}).or('credential', 'access_token');

exports.forgotPassword = Joi.object({
  email: Joi.string().email().lowercase().trim().required(),
});

exports.resetPassword = Joi.object({
  password: Joi.string().min(8).max(128).required(),
});

exports.onboarding = Joi.object({
  // Profile completion
  name:           Joi.string().min(2).max(60).trim(),
  college:        Joi.string().max(120),
  branch:         Joi.string().max(60),
  currentYear:    Joi.string().valid('1st', '2nd', '3rd', 'Final'),
  targetGradYear: Joi.number().integer().min(2000).max(2100),

  // Onboarding answers
  targetCompanies:  Joi.array().items(Joi.string().max(60)).max(10),
  targetDate:       Joi.date(),
  learningLanguage: Joi.string().max(40),
  comfortLevel:     Joi.string().valid('beginner', 'basic', 'intermediate', 'advanced'),
  skillVector:      Joi.object().pattern(Joi.string(), Joi.number().min(0).max(1)),
  dailyHours:       Joi.number().min(0).max(24),

  // Senior self-declare
  isSenior: Joi.boolean(),
  company:  Joi.string().max(80).allow(''),
  jobRole:  Joi.string().max(80).allow(''),
  gradYear: Joi.number().integer().min(1980).max(2100),
  bio:      Joi.string().max(280).allow(''),
  phone:    phone.optional(),
});

// Profile self-edit (post-onboarding). Only fields a user can change.
exports.updateProfile = Joi.object({
  name:             Joi.string().min(2).max(60).trim(),
  phone:            phone.optional().allow(''),
  college:          Joi.string().max(120).allow(''),
  branch:           Joi.string().max(60).allow(''),
  targetGradYear:   Joi.number().integer().min(2000).max(2100),
  bio:              Joi.string().max(280).allow(''),
  company:          Joi.string().max(80).allow(''),
  jobRole:          Joi.string().max(80).allow(''),
  gradYear:         Joi.number().integer().min(1980).max(2100),
  theme:            Joi.string().valid('light', 'dark'),
  learningLanguage: Joi.string().max(40).allow(''),
  dailyHours:       Joi.number().min(0).max(24),
}).min(1);

exports.changePassword = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).max(128).required(),
});

exports.objectIdParam = Joi.object({ id: objectId.required() });
