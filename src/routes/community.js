const router   = require('express').Router();
const ctrl     = require('../controllers/communityController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const limits   = require('../middleware/rateLimit');
const S        = require('../schemas/community');

router.use(protect);

router.get ('/posts',              validate(S.listQuery, 'query'),                        ctrl.getPosts);
router.post('/posts',              limits.write, validate(S.createPost),                  ctrl.createPost);
router.post('/posts/:id/like',     limits.write, validate(S.idParam, 'params'),           ctrl.toggleLike);
router.get ('/posts/:id/replies',  validate(S.idParam, 'params'),                         ctrl.getReplies);
router.post('/posts/:id/replies',  limits.write, validate(S.idParam, 'params'), validate(S.addReply), ctrl.addReply);

module.exports = router;
