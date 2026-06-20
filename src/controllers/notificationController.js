const Notification = require('../models/Notification');

// ─── GET /api/notifications ─────────────────────────────────────────────────
// Notifications use a delete-on-read pattern — every notification in the DB is
// unread by definition. The `unread` count therefore equals the total count.
exports.list = async (req, res) => {
  try {
    const items = await Notification
      .find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    // All stored notifications are unread (they are deleted when read).
    // Use items.length so we never count more than the 50 we just fetched —
    // avoids a second round-trip and is accurate for the badge display.
    const unread = items.length;
    return res.json({ items, unread });
  } catch (err) {
    console.error('notifications.list error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// ─── POST /api/notifications/:id/read ──────────────────────────────────────
exports.markRead = async (req, res) => {
  try {
    const n = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!n) return res.status(404).json({ message: 'Notification not found.' });
    return res.json({ ok: true, deletedId: req.params.id });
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
    const r = await Notification.deleteMany({ userId: req.user._id, targetUrl });
    return res.json({ ok: true, deletedCount: r.deletedCount });
  } catch (err) {
    console.error('notifications.markByTarget error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/notifications/read-all ──────────────────────────────────────
exports.markAllRead = async (req, res) => {
  try {
    const r = await Notification.deleteMany({ userId: req.user._id });
    return res.json({ ok: true, deletedCount: r.deletedCount });
  } catch (err) {
    console.error('notifications.markAllRead error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
