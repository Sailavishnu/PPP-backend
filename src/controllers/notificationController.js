const Notification = require('../models/Notification');

// ─── GET /api/notifications ─────────────────────────────────────────────────
exports.list = async (req, res) => {
  try {
    const items = await Notification
      .find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    const unread = await Notification.countDocuments({ userId: req.user._id, read: false });
    return res.json({ items, unread });
  } catch (err) {
    console.error('notifications.list error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/notifications/:id/read ──────────────────────────────────────
exports.markRead = async (req, res) => {
  try {
    const n = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { read: true } },
      { new: true },
    );
    if (!n) return res.status(404).json({ message: 'Notification not found.' });
    return res.json({ notification: n });
  } catch (err) {
    console.error('notifications.markRead error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/notifications/read-by-target ────────────────────────────────
// Body: { targetUrl: '/app/messages?chat=...' } — marks all matching unread as read.
exports.markByTarget = async (req, res) => {
  try {
    const { targetUrl } = req.body;
    if (!targetUrl) return res.status(400).json({ message: 'targetUrl required.' });
    const r = await Notification.updateMany(
      { userId: req.user._id, read: false, targetUrl },
      { $set: { read: true } },
    );
    return res.json({ ok: true, modified: r.modifiedCount });
  } catch (err) {
    console.error('notifications.markByTarget error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/notifications/read-all ──────────────────────────────────────
exports.markAllRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user._id, read: false },
      { $set: { read: true } },
    );
    return res.json({ ok: true });
  } catch (err) {
    console.error('notifications.markAllRead error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
