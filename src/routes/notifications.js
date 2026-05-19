const router  = require('express').Router();
const ctrl    = require('../controllers/notificationController');
const protect = require('../middleware/auth');

router.use(protect);

router.get ('/',                ctrl.list);
router.post('/read-all',        ctrl.markAllRead);
router.post('/read-by-target',  ctrl.markByTarget);
router.post('/:id/read',        ctrl.markRead);

module.exports = router;
