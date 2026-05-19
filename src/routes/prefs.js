const router  = require('express').Router();
const ctrl    = require('../controllers/prefsController');
const protect = require('../middleware/auth');

router.use(protect);

router.get('/', ctrl.getPrefs);
router.put('/', ctrl.updatePrefs);

module.exports = router;
