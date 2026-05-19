const UserPrefs = require('../models/UserPrefs');

// ─── GET /api/prefs ──────────────────────────────────────────────────────────
exports.getPrefs = async (req, res) => {
  try {
    let prefs = await UserPrefs.findOne({ userId: req.user._id });
    if (!prefs) prefs = await UserPrefs.create({ userId: req.user._id });
    return res.json({ prefs });
  } catch (err) {
    console.error('getPrefs error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── PUT /api/prefs ──────────────────────────────────────────────────────────
exports.updatePrefs = async (req, res) => {
  try {
    const { theme } = req.body;
    const update = {};
    if (theme !== undefined) {
      if (!['light', 'dark'].includes(theme))
        return res.status(400).json({ message: 'theme must be light or dark.' });
      update.theme = theme;
    }

    const prefs = await UserPrefs.findOneAndUpdate(
      { userId: req.user._id },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return res.json({ prefs });
  } catch (err) {
    console.error('updatePrefs error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
