const Review = require('../models/Review');

// GET /api/reviews
exports.list = async (req, res) => {
  try {
    const items = await Review.find().sort({ createdAt: -1 }).limit(200);
    return res.json({ items });
  } catch (err) {
    console.error('reviews.list error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// POST /api/reviews
exports.create = async (req, res) => {
  try {
    const { message } = req.body;
    const r = await Review.create({
      userId: req.user._id,
      userName: req.user.name,
      message,
    });
    return res.json({ review: r });
  } catch (err) {
    console.error('reviews.create error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};
