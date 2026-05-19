const router  = require('express').Router();
const ctrl    = require('../controllers/communityController');
const protect = require('../middleware/auth');

router.use(protect);

router.get ('/posts',                ctrl.getPosts);
router.post('/posts',                ctrl.createPost);
router.post('/posts/:id/like',       ctrl.toggleLike);
router.get ('/posts/:id/replies',    ctrl.getReplies);
router.post('/posts/:id/replies',    ctrl.addReply);

module.exports = router;
