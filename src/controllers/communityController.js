const mongoose  = require('mongoose');
const Post      = require('../models/Post');
const PostReply = require('../models/PostReply');
const PostLike  = require('../models/PostLike');
const { XP, award } = require('../services/xp');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ─── GET /api/community/posts?kind=experience|tip ────────────────────────────
exports.getPosts = async (req, res) => {
  try {
    const { kind } = req.query;
    const filter = {};
    if (kind) {
      if (!['experience', 'tip'].includes(kind))
        return res.status(400).json({ message: 'Invalid kind.' });
      filter.kind = kind;
    }

    const posts = await Post.find(filter).sort({ createdAt: -1 }).limit(100).lean();

    // Annotate with whether the current user has liked each post
    const ids = posts.map(p => p._id);
    const myLikes = await PostLike.find({ userId: req.user._id, postId: { $in: ids } })
      .select('postId').lean();
    const likedSet = new Set(myLikes.map(l => String(l.postId)));

    return res.json({
      posts: posts.map(p => ({ ...p, likedByMe: likedSet.has(String(p._id)) })),
    });
  } catch (err) {
    console.error('getPosts error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/community/posts ───────────────────────────────────────────────
exports.createPost = async (req, res) => {
  try {
    const { kind, body, company, role, round, year, title } = req.body;
    if (!kind || !['experience', 'tip'].includes(kind))
      return res.status(400).json({ message: 'kind must be experience or tip.' });
    if (!body || !body.trim())
      return res.status(400).json({ message: 'body is required.' });

    const post = await Post.create({
      authorId: req.user._id,
      kind, body,
      company, role, round, year, title,
    });

    award(req.user._id, XP.post_create);
    return res.status(201).json({ post });
  } catch (err) {
    console.error('createPost error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/community/posts/:id/like ──────────────────────────────────────
// Toggle a like. Returns the new like state + updated total.
exports.toggleLike = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: 'Post not found.' });
    const existing = await PostLike.findOne({ postId: id, userId: req.user._id });

    let delta;
    if (existing) {
      await existing.deleteOne();
      delta = -1;
    } else {
      await PostLike.create({ postId: id, userId: req.user._id });
      delta = 1;
    }

    const post = await Post.findByIdAndUpdate(
      id,
      { $inc: { likes: delta } },
      { new: true },
    );
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    return res.json({ likedByMe: !existing, likes: post.likes });
  } catch (err) {
    console.error('toggleLike error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── GET /api/community/posts/:id/replies ────────────────────────────────────
exports.getReplies = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.json({ replies: [] });
    const replies = await PostReply.find({ postId: req.params.id })
      .sort({ createdAt: 1 })
      .limit(200);
    return res.json({ replies });
  } catch (err) {
    console.error('getReplies error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/community/posts/:id/replies ───────────────────────────────────
exports.addReply = async (req, res) => {
  try {
    const { id } = req.params;
    const { body } = req.body;
    if (!isValidId(id)) return res.status(404).json({ message: 'Post not found.' });
    if (!body || !body.trim())
      return res.status(400).json({ message: 'body is required.' });

    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    const reply = await PostReply.create({
      postId:   id,
      authorId: req.user._id,
      body,
    });
    post.repliesCount += 1;
    await post.save();

    award(req.user._id, XP.reply_create);
    return res.status(201).json({ reply, repliesCount: post.repliesCount });
  } catch (err) {
    console.error('addReply error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
