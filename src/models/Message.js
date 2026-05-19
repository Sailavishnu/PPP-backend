const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  authorId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User',         required: true },
  body:           { type: String, required: true },

  // Per-recipient read tracking. We push userIds that have read up through this message.
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  // Deletion model:
  //   deletedFor:        users who hid this message from their own view (soft delete)
  //   deletedForEveryone: author unsent it within the unsend window — keep the row so
  //                       we can render "This message was deleted" in place.
  deletedFor:         [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  deletedForEveryone: { type: Boolean, default: false },
}, {
  timestamps: true,
  collection: 'messages',
});

messageSchema.index({ conversationId: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
