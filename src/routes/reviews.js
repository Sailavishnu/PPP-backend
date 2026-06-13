const router = require('express').Router();
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const ctrl = require('../controllers/reviewController');
const S = require('../schemas/reviews');

router.get('/', ctrl.list);
router.post('/', auth, validate(S.create), ctrl.create);

module.exports = router;
