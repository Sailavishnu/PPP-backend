const router  = require('express').Router();
const ctrl    = require('../controllers/testResultController');
const protect = require('../middleware/auth');

// All result routes require auth
router.use(protect);

router.post('/:module',      ctrl.saveResult);
router.get ('/:module',      ctrl.getResults);
router.get ('/:module/:id',  ctrl.getResultById);

module.exports = router;
