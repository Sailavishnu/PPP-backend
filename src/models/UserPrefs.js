const mongoose = require('mongoose');

// Per-user UI/app preferences. Kept separate from User so we can extend
// it (notifications, density, layout, etc.) without touching auth.
const userPrefsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },

  theme: { type: String, enum: ['light', 'dark'], default: 'light' },
}, {
  timestamps: true,
  collection: 'user_prefs',
});

module.exports = mongoose.model('UserPrefs', userPrefsSchema);
