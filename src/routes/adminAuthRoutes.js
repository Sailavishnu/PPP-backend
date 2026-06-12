const router = require('express').Router();
const ctrl = require('../controllers/adminAuthController');
const validate = require('../middleware/validate');
const limits = require('../middleware/rateLimit');
const { authenticateAdmin, authorizeAdmin } = require('../middleware/adminMiddleware');
const S = require('../schemas/admin');

router.post('/login', limits.adminLogin, validate(S.login), ctrl.login);
router.post('/logout', ctrl.logout);
router.get('/session', authenticateAdmin, authorizeAdmin, ctrl.session);

module.exports = router;
