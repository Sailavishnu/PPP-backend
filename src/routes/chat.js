const router   = require('express').Router();
const ctrl     = require('../controllers/chatController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const limits   = require('../middleware/rateLimit');
const S        = require('../schemas/chat');

router.use(protect);

router.get   ('/conversations',                       ctrl.getConversations);
router.post  ('/conversations/dm',                    limits.write, validate(S.startDM),         ctrl.startDM);
router.post  ('/clear-all',                                                                       ctrl.clearAll);
router.delete('/conversations/:id',                   validate(S.convoIdParam, 'params'),         ctrl.hideConversation);

router.get   ('/conversations/:id/messages',          validate(S.convoIdParam, 'params'),         ctrl.getMessages);
router.post  ('/conversations/:id/messages',          limits.write, validate(S.convoIdParam, 'params'), validate(S.sendMessage), ctrl.sendMessage);
router.delete('/conversations/:id/messages/:msgId',   validate(S.messageIdParams, 'params'), validate(S.deleteMessageQuery, 'query'), ctrl.deleteMessage);

router.post  ('/conversations/:id/read',              validate(S.convoIdParam, 'params'),         ctrl.markRead);
router.get   ('/conversations/:id/export',            validate(S.convoIdParam, 'params'),         ctrl.exportChat);

module.exports = router;
