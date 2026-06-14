const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  type: { type: String, default: 'dm' },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  lastMessageAt: { type: Date, default: Date.now },
  hiddenFor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, {
  timestamps: true,
  collection: 'conversations',
});

conversationSchema.index({ participants: 1, lastMessageAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
