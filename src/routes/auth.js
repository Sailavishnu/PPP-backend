const router   = require('express').Router();
const ctrl     = require('../controllers/authController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const S        = require('../schemas/auth');

// ── OAuth ─────────────────────────────────────────────────────────────────────
router.post('/google', validate(S.googleAuth), ctrl.googleAuth);

// ── Email/Password Auth ───────────────────────────────────────────────────────
router.post('/register',        validate(S.register),        ctrl.register);
router.post('/login',           validate(S.login),           ctrl.login);
router.post('/verify-otp',      validate(S.verifyOTP),       ctrl.verifyOTP);
router.post('/resend-otp',      validate(S.resendOTP),       ctrl.resendOTP);
router.post('/forgot-password', validate(S.forgotPassword),  ctrl.forgotPassword);
router.post('/reset-password',  validate(S.resetPassword),   ctrl.resetPassword);

// ── Common ────────────────────────────────────────────────────────────────────
router.post('/logout', ctrl.logout);

// ── Protected Routes ──────────────────────────────────────────────────────────
router.get ('/me',             protect, ctrl.getMe);
router.put ('/onboarding',     protect, validate(S.onboarding),    ctrl.saveOnboarding);
router.put ('/profile',        protect, validate(S.updateProfile), ctrl.updateProfile);
router.delete('/delete-account', protect, ctrl.deleteAccount);

module.exports = router;

