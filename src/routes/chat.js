const router  = require('express').Router();
const ctrl    = require('../controllers/chatController');
const protect = require('../middleware/auth');

router.use(protect);

router.get   ('/conversations',                          ctrl.getConversations);
router.post  ('/conversations/dm',                       ctrl.startDM);
router.delete('/conversations/:id',                      ctrl.hideConversation);
router.get   ('/conversations/:id/messages',             ctrl.getMessages);
router.post  ('/conversations/:id/messages',             ctrl.sendMessage);
router.delete('/conversations/:id/messages/:msgId',      ctrl.deleteMessage);
router.post  ('/conversations/:id/read',                 ctrl.markRead);

module.exports = router;
