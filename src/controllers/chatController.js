const mongoose     = require('mongoose');
const Conversation = require('../models/Conversation');
const Message      = require('../models/Message');
const User         = require('../models/User');
const Notification = require('../models/Notification');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Computes unread count for the current user in a given conversation
async function unreadCountFor(conversationId, userId) {
  return Message.countDocuments({
    conversationId,
    authorId: { $ne: userId },
    readBy:   { $ne: userId },
  });
}

// ─── GET /api/chat/conversations ─────────────────────────────────────────────
exports.getConversations = async (req, res) => {
  try {
    const convos = await Conversation
      .find({ participants: req.user._id })
      .sort({ lastMessageAt: -1 })
      .lean();

    // Decorate with unread count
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
// Start (or fetch existing) DM with another user. Body: { peerId }
exports.startDM = async (req, res) => {
  try {
    const { peerId } = req.body;
    if (!peerId) return res.status(400).json({ message: 'peerId is required.' });
    if (!isValidId(peerId)) return res.status(400).json({ message: 'Invalid peerId.' });
    if (String(peerId) === String(req.user._id))
      return res.status(400).json({ message: "Can't DM yourself." });

    // Block check — either direction blocks
    const peer = await User.findById(peerId).select('blockedUsers');
    if (!peer) return res.status(404).json({ message: 'User not found.' });
    const iBlockedThem = (req.user.blockedUsers || []).some(id => String(id) === String(peerId));
    const theyBlockedMe = (peer.blockedUsers || []).some(id => String(id) === String(req.user._id));
    if (iBlockedThem || theyBlockedMe)
      return res.status(403).json({ message: 'Unable to message this user.' });

    let convo = await Conversation.findOne({
      type: 'dm',
      participants: { $all: [req.user._id, peerId], $size: 2 },
    });

    if (!convo) {
      convo = await Conversation.create({
        type:         'dm',
        participants: [req.user._id, peerId],
      });
    }

    return res.json({
      conversation: { ...convo.toObject(), unread: 0 },
    });
  } catch (err) {
    console.error('startDM error:', err);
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
      .limit(500);

    return res.json({ messages });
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
    await convo.save();

    // Fire-and-forget notifications for every other participant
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

// ─── POST /api/chat/conversations/:id/read ───────────────────────────────────
// Mark all unread messages in this conversation as read by the current user.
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
