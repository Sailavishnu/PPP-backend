const mongoose = require('mongoose');

// Community feed post. Two kinds: 'experience' (long-form interview story)
// and 'tip' (short opinionated take).
const postSchema = new mongoose.Schema({
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  kind: { type: String, enum: ['experience', 'tip'], required: true },

  // Experience-only fields (optional on tips)
  company: { type: String, trim: true },
  role:    { type: String, trim: true },
  round:   { type: String, trim: true },
  year:    { type: Number },
  title:   { type: String, trim: true },

  // Common
  body:    { type: String, required: true },

  likes:        { type: Number, default: 0 },
  repliesCount: { type: Number, default: 0 },
}, {
  timestamps: true,
  collection: 'posts',
});

postSchema.index({ kind: 1, createdAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
