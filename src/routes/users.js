const router  = require('express').Router();
const ctrl    = require('../controllers/usersController');
const protect = require('../middleware/auth');

router.use(protect);

router.get ('/',              ctrl.list);
router.get ('/blocked',       ctrl.listBlocked);
router.get ('/:id',           ctrl.getOne);
router.post('/:id/block',     ctrl.block);
router.post('/:id/unblock',   ctrl.unblock);

module.exports = router;
