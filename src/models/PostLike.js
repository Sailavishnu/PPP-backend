const mongoose = require('mongoose');

// Records that a given user liked a given post. The aggregate count lives
// on Post.likes; this collection lets us answer "did *I* like this post?"
// and prevents double-likes.
const postLikeSchema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  timestamps: true,
  collection: 'post_likes',
});

postLikeSchema.index({ postId: 1, userId: 1 }, { unique: true });
postLikeSchema.index({ userId: 1 });

module.exports = mongoose.model('PostLike', postLikeSchema);
