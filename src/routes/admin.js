const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const validate = require('../middleware/validate');
const { authenticateAdmin, authorizeAdmin } = require('../middleware/adminMiddleware');
const S = require('../schemas/admin');
const reqCtrl = require('../controllers/requestController');
const R = require('../schemas/requests');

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
router.get('/notifications', validate(S.notificationsQuery, 'query'), ctrl.getNotifications);
router.get('/notifications/:id', validate(S.userParams, 'params'), ctrl.getNotificationById);
router.post('/notifications/draft', validate(S.notificationDraft), ctrl.saveNotificationDraft);
router.post('/notifications/send', validate(S.notificationSend), ctrl.sendNotification);
router.get('/settings', ctrl.getSettings);
router.put('/settings/general', validate(S.settingsGeneral), ctrl.updateGeneralSettings);
router.put('/settings/notification', validate(S.settingsNotification), ctrl.updateNotificationSettings);
router.put('/settings/maintenance', validate(S.settingsMaintenance), ctrl.updateMaintenanceSettings);
router.post('/settings/reset', ctrl.resetSettings);
router.get('/history', validate(S.historyQuery, 'query'), ctrl.getHistory);

// User requests (separate from support tickets)
router.get('/requests', reqCtrl.adminList);
router.post('/requests/:id/reply', validate(R.reply), reqCtrl.adminReply);

module.exports = router;
