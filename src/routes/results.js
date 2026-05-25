const router   = require('express').Router();
const ctrl     = require('../controllers/testResultController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const limits   = require('../middleware/rateLimit');
const S        = require('../schemas/results');

router.use(protect);

router.get ('/history',      ctrl.getHistory);
router.post('/:module',     limits.write, validate(S.moduleParam, 'params'), validate(S.saveResult), ctrl.saveResult);
router.get ('/:module',     validate(S.moduleParam, 'params'),                                        ctrl.getResults);
router.get ('/:module/:id', validate(S.moduleAndId, 'params'),                                        ctrl.getResultById);

module.exports = router;
