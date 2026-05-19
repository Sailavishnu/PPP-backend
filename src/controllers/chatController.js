const mongoose     = require('mongoose');
const Conversation = require('../models/Conversation');
const Message      = require('../models/Message');
const User         = require('../models/User');
const Notification = require('../models/Notification');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Author-only "delete for everyone" window. After this, only "delete for me" works.
const UNSEND_WINDOW_MS = 60 * 60 * 1000;  // 1 hour

// Public projection for participants attached to a conversation/message.
const PARTICIPANT_FIELDS = 'name college branch isSenior isVerified company jobRole gradYear bio xp';

async function unreadCountFor(conversationId, userId) {
  return Message.countDocuments({
    conversationId,
    authorId:   { $ne: userId },
    readBy:     { $ne: userId },
    deletedFor: { $ne: userId },
  });
}

// Strip messages the user shouldn't see, and replace body for unsent ones.
function visibleMessages(messages, userId) {
  return messages
    .filter(m => !(m.deletedFor || []).some(id => String(id) === String(userId)))
    .map(m => {
      if (m.deletedForEveryone) {
        return { ...m, body: '', deleted: true };
      }
      return m;
    });
}

// ─── GET /api/chat/conversations ─────────────────────────────────────────────
exports.getConversations = async (req, res) => {
  try {
    const convos = await Conversation
      .find({ participants: req.user._id, hiddenFor: { $ne: req.user._id } })
      .populate('participants', PARTICIPANT_FIELDS)
      .sort({ lastMessageAt: -1 })
      .lean();

    const decorated = await Promise.all(convos.map(async c => ({
      ...c,
      unread: await unreadCountFor(c._id, req.user._id),
    })));

    return res.json({ conversations: decorated });
  } catch (err) {
    console.error('getConversations error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/chat/conversations/dm ─────────────────────────────────────────
// Find-or-create a DM with another user. Race-safe via a sorted-pair upsert.
exports.startDM = async (req, res) => {
  try {
    const { peerId } = req.body;
    if (!peerId) return res.status(400).json({ message: 'peerId is required.' });
    if (!isValidId(peerId)) return res.status(400).json({ message: 'Invalid peerId.' });
    if (String(peerId) === String(req.user._id))
      return res.status(400).json({ message: "Can't DM yourself." });

    const peer = await User.findById(peerId).select('blockedUsers name');
    if (!peer) return res.status(404).json({ message: 'User not found.' });

    const iBlockedThem  = (req.user.blockedUsers || []).some(id => String(id) === String(peerId));
    const theyBlockedMe = (peer.blockedUsers || []).some(id => String(id) === String(req.user._id));
    if (iBlockedThem || theyBlockedMe)
      return res.status(403).json({ message: 'Unable to message this user.' });

    // Sort pair so the same two users always produce the same query no matter who initiates.
    const pair = [req.user._id, peer._id].map(id => id.toString()).sort();

    let convo = await Conversation.findOne({
      type: 'dm',
      participants: { $all: pair, $size: 2 },
    });
    if (!convo) {
      convo = await Conversation.create({
        type:         'dm',
        participants: pair,
      });
    }

    // Unhide if either side had previously hidden it.
    if ((convo.hiddenFor || []).length) {
      await Conversation.updateOne({ _id: convo._id }, { $set: { hiddenFor: [] } });
    }

    const populated = await Conversation
      .findById(convo._id)
      .populate('participants', PARTICIPANT_FIELDS)
      .lean();

    return res.json({ conversation: { ...populated, unread: 0 } });
  } catch (err) {
    console.error('startDM error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── DELETE /api/chat/conversations/:id ──────────────────────────────────────
// "Hide for me" — soft delete. New messages from the other side will un-hide it.
exports.hideConversation = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: 'Conversation not found.' });
    const convo = await Conversation.findOne({ _id: id, participants: req.user._id });
    if (!convo) return res.status(404).json({ message: 'Conversation not found.' });

    await Conversation.updateOne(
      { _id: id },
      { $addToSet: { hiddenFor: req.user._id } },
    );
    // Also soft-delete all current messages for me so reopening starts fresh.
    await Message.updateMany(
      { conversationId: id },
      { $addToSet: { deletedFor: req.user._id } },
    );

    return res.json({ ok: true });
  } catch (err) {
    console.error('hideConversation error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── GET /api/chat/conversations/:id/messages ────────────────────────────────
exports.getMessages = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: 'Conversation not found.' });
    const convo = await Conversation.findOne({ _id: id, participants: req.user._id });
    if (!convo) return res.status(404).json({ message: 'Conversation not found.' });

    const messages = await Message
      .find({ conversationId: id })
      .sort({ createdAt: 1 })
      .limit(500)
      .lean();

    return res.json({ messages: visibleMessages(messages, req.user._id) });
  } catch (err) {
    console.error('getMessages error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/chat/conversations/:id/messages ───────────────────────────────
exports.sendMessage = async (req, res) => {
  try {
    const { id }   = req.params;
    const { body } = req.body;
    if (!isValidId(id)) return res.status(404).json({ message: 'Conversation not found.' });
    if (!body || !body.trim())
      return res.status(400).json({ message: 'body is required.' });

    const convo = await Conversation.findOne({ _id: id, participants: req.user._id });
    if (!convo) return res.status(404).json({ message: 'Conversation not found.' });

    const msg = await Message.create({
      conversationId: id,
      authorId:       req.user._id,
      body,
      readBy:         [req.user._id],
    });

    convo.lastMessageAt = msg.createdAt;
    // Sending un-hides for everyone — they shouldn't miss a new message.
    if ((convo.hiddenFor || []).length) convo.hiddenFor = [];
    await convo.save();

    const recipients = convo.participants.filter(p => String(p) !== String(req.user._id));
    if (recipients.length) {
      const preview = body.length > 80 ? body.slice(0, 77) + '…' : body;
      Notification.insertMany(recipients.map(uid => ({
        userId:     uid,
        kind:       'message',
        fromUserId: req.user._id,
        title:      `${req.user.name} messaged you`,
        body:       preview,
        targetUrl:  `/app/messages?chat=${id}`,
      }))).catch(err => console.warn('notification insert failed', err.message));
    }

    return res.status(201).json({ message: msg });
  } catch (err) {
    console.error('sendMessage error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── DELETE /api/chat/conversations/:id/messages/:msgId?scope=me|everyone ────
exports.deleteMessage = async (req, res) => {
  try {
    const { id, msgId } = req.params;
    const scope = (req.query.scope || 'me').toLowerCase();
    if (!isValidId(id) || !isValidId(msgId))
      return res.status(404).json({ message: 'Message not found.' });

    const msg = await Message.findOne({ _id: msgId, conversationId: id });
    if (!msg) return res.status(404).json({ message: 'Message not found.' });

    const convo = await Conversation.findOne({ _id: id, participants: req.user._id });
    if (!convo) return res.status(403).json({ message: 'Not your conversation.' });

    if (scope === 'everyone') {
      if (String(msg.authorId) !== String(req.user._id))
        return res.status(403).json({ message: 'Only the author can unsend.' });
      if (Date.now() - new Date(msg.createdAt).getTime() > UNSEND_WINDOW_MS)
        return res.status(403).json({ message: 'Unsend window has passed.' });
      msg.deletedForEveryone = true;
      msg.body = '';
      await msg.save();
      return res.json({ ok: true, scope: 'everyone' });
    }

    // 'me' — soft delete for current user only.
    await Message.updateOne({ _id: msgId }, { $addToSet: { deletedFor: req.user._id } });
    return res.json({ ok: true, scope: 'me' });
  } catch (err) {
    console.error('deleteMessage error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/chat/conversations/:id/read ───────────────────────────────────
exports.markRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: 'Conversation not found.' });
    const convo = await Conversation.findOne({ _id: id, participants: req.user._id });
    if (!convo) return res.status(404).json({ message: 'Conversation not found.' });

    await Message.updateMany(
      { conversationId: id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } },
    );

    return res.json({ ok: true });
  } catch (err) {
    console.error('markRead error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
