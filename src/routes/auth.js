const router  = require('express').Router();
const ctrl    = require('../controllers/authController');
const protect = require('../middleware/auth');

router.post('/signup',                    ctrl.signup);
router.post('/login',                     ctrl.login);
router.post('/google',                    ctrl.googleAuth);
router.post('/forgot-password',           ctrl.forgotPassword);
router.post('/reset-password/:token',     ctrl.resetPassword);
router.get ('/me',          protect,      ctrl.getMe);
router.put ('/onboarding',  protect,      ctrl.saveOnboarding);

module.exports = router;
