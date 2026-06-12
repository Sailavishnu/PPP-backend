const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const validate = require('../middleware/validate');
const { authenticateAdmin, authorizeAdmin } = require('../middleware/adminMiddleware');
const S = require('../schemas/admin');

router.use(authenticateAdmin, authorizeAdmin);

router.get('/dashboard', ctrl.dashboard);
router.get('/users', validate(S.usersQuery, 'query'), ctrl.getUsers);
router.get('/users/:id', validate(S.userParams, 'params'), ctrl.getUserById);
router.patch('/users/:id/suspend', validate(S.userParams, 'params'), ctrl.suspendUser);
router.patch('/users/:id/reactivate', validate(S.userParams, 'params'), ctrl.reactivateUser);
router.patch('/users/:id/notes', validate(S.userParams, 'params'), validate(S.adminNotes), ctrl.updateAdminNotes);

module.exports = router;
