const router   = require('express').Router();
const ctrl     = require('../controllers/authController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const S        = require('../schemas/auth');

router.post('/google', validate(S.googleAuth), ctrl.googleAuth);
router.post('/logout',                         ctrl.logout);

router.get ('/me',             protect, ctrl.getMe);
router.put ('/onboarding',     protect, validate(S.onboarding),    ctrl.saveOnboarding);
router.put ('/profile',        protect, validate(S.updateProfile), ctrl.updateProfile);
router.delete('/delete-account', protect, ctrl.deleteAccount);

module.exports = router;
