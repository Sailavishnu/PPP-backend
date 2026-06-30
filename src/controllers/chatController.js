const mongoose     = require('mongoose');
const Conversation = require('../models/Conversation');
const Message      = require('../models/Message');
const User         = require('../models/User');
const Notification = require('../models/Notification');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const UNSEND_WINDOW_MS = 60 * 60 * 1000;
const MESSAGE_LIMIT = 500;

const PARTICIPANT_FIELDS = 'name college branch isSenior isVerified company jobRole gradYear bio xp';

async function getConversationsWithUnread(userId) {
  return Conversation.aggregate([
    { $match: { participants: userId, hiddenFor: { $ne: userId } } },
    { $sort:  { lastMessageAt: -1 } },
    { $limit: 100 },
    { $lookup: {
        from: 'messages',
        let:  { cid: '$_id' },
        pipeline: [
          { $match: {
              $expr: { $eq: ['$conversationId', '$$cid'] },
              authorId:   { $ne: userId },
              readBy:     { $ne: userId },
              deletedFor: { $ne: userId },
            },
          },
          { $count: 'n' },
        ],
        as: 'unreadDoc',
      },
    },
    { $addFields: { unread: { $ifNull: [{ $arrayElemAt: ['$unreadDoc.n', 0] }, 0] } } },
    { $project: { unreadDoc: 0 } },
    { $lookup: {
        from: 'users',
        localField: 'participants',
        foreignField: '_id',
        as: 'participants',
        pipeline: [
          { $project: {
              name: 1, college: 1, branch: 1, isSenior: 1, isVerified: 1,
              company: 1, jobRole: 1, gradYear: 1, bio: 1, xp: 1,
            },
          },
        ],
      },
    },
  ]);
}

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

exports.getConversations = async (req, res) => {
  try {
    const conversations = await getConversationsWithUnread(req.user._id);
    return res.json({ conversations });
  } catch (err) {
    console.error('getConversations error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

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

exports.clearAll = async (req, res) => {
  try {
    const convos = await Conversation.find({ participants: req.user._id }).select('_id');
    const ids = convos.map(c => c._id);
    if (!ids.length) return res.json({ ok: true, cleared: 0 });

    await Conversation.updateMany(
      { _id: { $in: ids } },
      { $addToSet: { hiddenFor: req.user._id } },
    );
    await Message.updateMany(
      { conversationId: { $in: ids } },
      { $addToSet: { deletedFor: req.user._id } },
    );

    return res.json({ ok: true, cleared: ids.length });
  } catch (err) {
    console.error('clearAll error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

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

exports.getMessages = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: 'Conversation not found.' });
    const convo = await Conversation.findOne({ _id: id, participants: req.user._id });
    if (!convo) return res.status(404).json({ message: 'Conversation not found.' });

    const messages = await Message
      .find({ conversationId: id })
      .sort({ createdAt: 1 })
      .limit(MESSAGE_LIMIT)
      .lean();

    return res.json({ messages: visibleMessages(messages, req.user._id) });
  } catch (err) {
    console.error('getMessages error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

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
    if ((convo.hiddenFor || []).length) convo.hiddenFor = [];
    await convo.save();

    const count = await Message.countDocuments({ conversationId: id });
    if (count > MESSAGE_LIMIT) {
      const toKeep = await Message.find({ conversationId: id }).sort({ createdAt: -1 }).limit(MESSAGE_LIMIT).select('_id');
      const keepIds = toKeep.map(m => m._id);
      await Message.deleteMany({ conversationId: id, _id: { $nin: keepIds } });
    }

    const recipients = convo.participants.filter(p => String(p) !== String(req.user._id));
    let notifications = [];
    if (recipients.length) {
      const preview = body.length > 80 ? body.slice(0, 77) + '…' : body;
      try {
        notifications = await Notification.insertMany(recipients.map(uid => ({
          userId:     uid,
          kind:       'message',
          fromUserId: req.user._id,
          title:      `${req.user.name} messaged you`,
          body:       preview,
          targetUrl:  `/app/messages?chat=${id}`,
        })));
      } catch (err) {
        console.warn('notification insert failed', err.message);
      }
    }

    const socketIO = require('../services/socket').getIO();
    if (socketIO) {
      // Emit message to the convo room
      socketIO.to(`convo:${id}`).emit('chat:message', msg);
      
      // Also emit to individual user rooms to update their lists / badges in real-time
      convo.participants.forEach(uid => {
        socketIO.to(`user:${uid}`).emit('chat:message_received', {
          message: msg,
          conversationId: id
        });
      });

      // Emit new notification objects to recipients
      notifications.forEach(n => {
        socketIO.to(`user:${n.userId}`).emit('notification:new', n);
      });
    }

    return res.status(201).json({ message: msg });
  } catch (err) {
    console.error('sendMessage error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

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

    await Message.updateOne({ _id: msgId }, { $addToSet: { deletedFor: req.user._id } });
    return res.json({ ok: true, scope: 'me' });
  } catch (err) {
    console.error('deleteMessage error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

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

exports.exportChat = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: 'Conversation not found.' });

    const convo = await Conversation.findOne({ _id: id, participants: req.user._id })
      .populate('participants', 'name');
    if (!convo) return res.status(404).json({ message: 'Conversation not found.' });

    const messages = await Message
      .find({ conversationId: id })
      .sort({ createdAt: 1 })
      .populate('authorId', 'name')
      .lean();

    const visible = visibleMessages(messages, req.user._id);

    let text = `Chat Export\nDownloaded: ${new Date().toISOString()}\n\n`;
    for (const msg of visible) {
      if (msg.deleted) {
        text += `[${new Date(msg.createdAt).toLocaleString()}] ${msg.authorId?.name || 'User'}: <Message deleted>\n`;
      } else {
        text += `[${new Date(msg.createdAt).toLocaleString()}] ${msg.authorId?.name || 'User'}: ${msg.body}\n`;
      }
    }

    res.setHeader('Content-disposition', `attachment; filename=chat_export_${id}.txt`);
    res.setHeader('Content-type', 'text/plain');
    return res.send(text);
  } catch (err) {
    console.error('exportChat error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
