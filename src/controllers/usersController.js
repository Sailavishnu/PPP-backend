const mongoose = require('mongoose');
const User     = require('../models/User');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ─── GET /api/users?role=senior|peer ─────────────────────────────────────────
// Returns the Members list. Hides users blocked by me AND users that blocked me.
exports.list = async (req, res) => {
  try {
    const { role } = req.query;
    const filter = { _id: { $ne: req.user._id } };
    if (role === 'senior') filter.isSenior = true;
    if (role === 'peer')   filter.isSenior = { $ne: true };

    // Exclude users I blocked
    const myBlocks = (req.user.blockedUsers || []).map(String);
    if (myBlocks.length) filter._id = { $ne: req.user._id, $nin: myBlocks };

    // Exclude users who blocked me
    const blockedMe = await User.find({ blockedUsers: req.user._id }).select('_id').lean();
    if (blockedMe.length) {
      const ids = blockedMe.map(u => u._id);
      filter._id = filter._id.$nin
        ? { $ne: req.user._id, $nin: [...filter._id.$nin, ...ids] }
        : { $ne: req.user._id, $nin: ids };
    }

    let sortOption = { isSenior: -1, xp: -1 };
    if (req.query.sort === 'xp') {
      sortOption = { xp: -1 };
    }

    const users = await User.find(filter).sort(sortOption).limit(200);
    return res.json({ users: users.map(u => u.toCard()) });
  } catch (err) {
    console.error('users.list error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── GET /api/users/:id ─────────────────────────────────────────────────────
exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: 'User not found.' });
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.json({ user: user.toCard() });
  } catch (err) {
    console.error('users.getOne error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/users/:id/block ──────────────────────────────────────────────
exports.block = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid user id.' });
    if (String(id) === String(req.user._id))
      return res.status(400).json({ message: "Can't block yourself." });

    await User.findByIdAndUpdate(req.user._id, { $addToSet: { blockedUsers: id } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('users.block error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/users/unblock-many ───────────────────────────────────────────
// Body: { ids: [userId, ...] } — bulk unblock from the Settings panel.
exports.unblockMany = async (req, res) => {
  try {
    const ids = (req.body.ids || []).filter(isValidId);
    if (!ids.length) return res.json({ ok: true, count: 0 });
    await User.findByIdAndUpdate(req.user._id, { $pullAll: { blockedUsers: ids } });
    return res.json({ ok: true, count: ids.length });
  } catch (err) {
    console.error('users.unblockMany error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/users/:id/unblock ────────────────────────────────────────────
exports.unblock = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid user id.' });
    await User.findByIdAndUpdate(req.user._id, { $pull: { blockedUsers: id } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('users.unblock error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── GET /api/users/blocked ─────────────────────────────────────────────────
exports.listBlocked = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('blockedUsers', 'name college company jobRole');
    return res.json({ blocked: user.blockedUsers });
  } catch (err) {
    console.error('users.listBlocked error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/users/roadmap/complete-topic ──────────────────────────────────
exports.completeRoadmapTopic = async (req, res) => {
  try {
    const { topicKey } = req.body;
    if (!topicKey) return res.status(400).json({ message: 'topicKey is required.' });

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (!user.completedRoadmapTopics.includes(topicKey)) {
      user.completedRoadmapTopics.push(topicKey);
      await user.save();
    }
    
    return res.json({ user: user.toPublic() });
  } catch (err) {
    console.error('users.completeRoadmapTopic error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/users/roadmap/complete-stage ──────────────────────────────────
exports.completeRoadmapStage = async (req, res) => {
  try {
    const { stageId } = req.body;
    
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    // Only increment if they are completing their current stage
    if (stageId === user.currentStage) {
      user.currentStage += 1;
      user.xp += 300;
      await user.save();
    }

    return res.json({ user: user.toPublic() });
  } catch (err) {
    console.error('users.completeRoadmapStage error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
