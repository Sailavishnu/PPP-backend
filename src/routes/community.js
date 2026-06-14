const router   = require('express').Router();
const ctrl     = require('../controllers/communityController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const limits   = require('../middleware/rateLimit');
const S        = require('../schemas/community');

router.use(protect);

router.get ('/experiences', ctrl.getExperiences);
router.post('/experiences', limits.write, validate(S.createInterviewExperience), ctrl.createExperience);

router.get ('/tips', ctrl.getTips);
router.post('/tips', limits.write, validate(S.createQuickTip), ctrl.createTip);

module.exports = router;
