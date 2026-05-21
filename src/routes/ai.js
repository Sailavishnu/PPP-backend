const router = require('express').Router();
const ctrl = require('../controllers/aiController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const limits = require('../middleware/rateLimit');
const S = require('../schemas/ai');

router.use(protect);

router.post('/interview/start',  limits.write, validate(S.interviewStart),  ctrl.startInterview);
router.post('/interview/answer', limits.write, validate(S.interviewAnswer), ctrl.answerInterview);

router.post('/resume/analyze',  limits.write, validate(S.resumeAnalyze),  ctrl.analyzeResume);
router.post('/resume/jd-match', limits.write, validate(S.resumeJdMatch),  ctrl.analyzeJdMatch);
router.post('/resume/rewrite',  limits.write, validate(S.resumeRewrite),  ctrl.rewriteResume);

module.exports = router;
