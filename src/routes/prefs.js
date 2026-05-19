const router   = require('express').Router();
const ctrl     = require('../controllers/prefsController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const S        = require('../schemas/prefs');

router.use(protect);

router.get('/',  ctrl.getPrefs);
router.put('/',  validate(S.updatePrefs), ctrl.updatePrefs);

module.exports = router;
