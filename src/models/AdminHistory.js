const mongoose = require('mongoose');

const adminHistorySchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  adminEmail: { type: String, required: true, trim: true, lowercase: true },
  action: { type: String, required: true, trim: true, maxlength: 120 },
  module: {
    type: String,
    enum: ['authentication', 'users', 'support', 'notifications', 'settings', 'general'],
    required: true,
    default: 'general',
  },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, {
  timestamps: true,
  collection: 'admin_history',
});

adminHistorySchema.index({ createdAt: -1 });
adminHistorySchema.index({ adminId: 1, createdAt: -1 });

module.exports = mongoose.model('AdminHistory', adminHistorySchema);
