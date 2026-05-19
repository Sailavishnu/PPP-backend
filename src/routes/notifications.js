const router   = require('express').Router();
const ctrl     = require('../controllers/notificationController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const S        = require('../schemas/notifications');

router.use(protect);

router.get ('/',                ctrl.list);
router.post('/read-all',        ctrl.markAllRead);
router.post('/read-by-target',  validate(S.markByTarget), ctrl.markByTarget);
router.post('/:id/read',        validate(S.idParam, 'params'), ctrl.markRead);

module.exports = router;
