const router = require('express').Router();
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const ctrl = require('../controllers/requestController');
const S = require('../schemas/requests');

router.post('/', auth, validate(S.create), ctrl.create);
router.get('/', auth, ctrl.listMine);

module.exports = router;
