const router   = require('express').Router();
const ctrl     = require('../controllers/authController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const limits   = require('../middleware/rateLimit');
const S        = require('../schemas/auth');

router.post('/signup',                limits.auth, validate(S.signup),         ctrl.signup);
router.post('/login',                 limits.auth, validate(S.login),          ctrl.login);
router.post('/google',                limits.auth, validate(S.googleAuth),     ctrl.googleAuth);
router.post('/forgot-password',       limits.auth, validate(S.forgotPassword), ctrl.forgotPassword);
router.post('/reset-password/:token', limits.auth, validate(S.resetPassword),  ctrl.resetPassword);
router.post('/logout',                                                   ctrl.logout);

router.get ('/me',         protect, ctrl.getMe);
router.put ('/onboarding', protect, validate(S.onboarding),    ctrl.saveOnboarding);
router.put ('/profile',    protect, validate(S.updateProfile), ctrl.updateProfile);
router.put ('/change-password', protect, validate(S.changePassword), ctrl.changePassword);
router.delete('/delete-account', protect, ctrl.deleteAccount);

module.exports = router;
