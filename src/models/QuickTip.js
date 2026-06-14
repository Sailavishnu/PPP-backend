const mongoose = require('mongoose');

const quickTipSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: { type: String, trim: true, required: true },
  tipContent: { type: String, required: true },
  category: { type: String },
}, {
  timestamps: true,
  collection: 'quick_tips',
});

quickTipSchema.index({ createdAt: -1 });
quickTipSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('QuickTip', quickTipSchema);
