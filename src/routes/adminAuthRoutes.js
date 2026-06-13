const router = require('express').Router();
const ctrl = require('../controllers/adminAuthController');
const limits = require('../middleware/rateLimit');
const S = require('../schemas/admin');

router.post('/login', limits.adminLogin, (req, res, next) => {
  const { error, value } = S.login.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    return res.status(401).json({ message: 'Invalid email or pass' });
  }
  req.body = value;
  return next();
}, ctrl.login);
router.post('/logout', ctrl.logout);
router.get('/session', ctrl.session);

module.exports = router;
