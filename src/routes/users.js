const router   = require('express').Router();
const ctrl     = require('../controllers/usersController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const S        = require('../schemas/users');

router.use(protect);

router.get ('/',              validate(S.listQuery, 'query'),  ctrl.list);
router.get ('/blocked',                                        ctrl.listBlocked);
router.post('/unblock-many',  validate(S.unblockMany),         ctrl.unblockMany);
router.get ('/:id',           validate(S.idParam, 'params'),   ctrl.getOne);
router.post('/:id/block',     validate(S.idParam, 'params'),   ctrl.block);
router.post('/:id/unblock',   validate(S.idParam, 'params'),   ctrl.unblock);

router.post('/roadmap/complete-topic', ctrl.completeRoadmapTopic);
router.post('/roadmap/complete-stage', ctrl.completeRoadmapStage);

module.exports = router;
