const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const validate = require('../middleware/validate');
const { authenticateAdmin, authorizeAdmin } = require('../middleware/adminMiddleware');
const S = require('../schemas/admin');

router.use(authenticateAdmin, authorizeAdmin);

router.get('/dashboard', ctrl.dashboard);
router.get('/analytics', ctrl.analytics);
router.get('/users', validate(S.usersQuery, 'query'), ctrl.getUsers);
router.get('/users/:id', validate(S.userParams, 'params'), ctrl.getUserById);
router.patch('/users/:id/suspend', validate(S.userParams, 'params'), ctrl.suspendUser);
router.patch('/users/:id/reactivate', validate(S.userParams, 'params'), ctrl.reactivateUser);
router.patch('/users/:id/notes', validate(S.userParams, 'params'), validate(S.adminNotes), ctrl.updateAdminNotes);
router.get('/support', validate(S.supportQuery, 'query'), ctrl.getSupportTickets);
router.get('/support/:id', validate(S.userParams, 'params'), ctrl.getSupportTicketById);
router.patch('/support/:id', validate(S.userParams, 'params'), validate(S.supportUpdate), ctrl.updateSupportTicket);
router.post('/support/:id/reply', validate(S.userParams, 'params'), validate(S.supportReply), ctrl.replyToSupportTicket);

module.exports = router;
