const mongoose = require('mongoose');

const postReplySchema = new mongoose.Schema({
  postId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body:     { type: String, required: true },
}, {
  timestamps: true,
  collection: 'post_replies',
});

postReplySchema.index({ postId: 1, createdAt: 1 });

module.exports = mongoose.model('PostReply', postReplySchema);
