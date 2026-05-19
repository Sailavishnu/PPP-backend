const mongoose = require('mongoose');

// Either a group channel (e.g. tcs-prep) or a 1-on-1 DM.
// For DMs, `participants` has exactly two user ids and `name`/`company` are unset.
// For groups, `name` is the channel slug.
const conversationSchema = new mongoose.Schema({
  type: { type: String, enum: ['group', 'dm'], required: true },

  // Group fields
  name:    { type: String, trim: true },
  company: { type: String, trim: true },

  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],

  lastMessageAt: { type: Date, default: Date.now },

  // Users who hid this convo from their sidebar. A new message from anyone
  // un-hides it for all of them automatically.
  hiddenFor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, {
  timestamps: true,
  collection: 'conversations',
});

conversationSchema.index({ participants: 1, lastMessageAt: -1 });
conversationSchema.index({ type: 1, name: 1 });

module.exports = mongoose.model('Conversation', conversationSchema);
