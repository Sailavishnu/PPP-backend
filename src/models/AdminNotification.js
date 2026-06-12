const mongoose = require('mongoose');

const adminNotificationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  subject: { type: String, required: true, trim: true, maxlength: 150 },
  message: { type: String, required: true, trim: true, maxlength: 20000 },
  recipientType: {
    type: String,
    enum: ['all_users', 'active_users', 'specific_user'],
    required: true,
  },
  recipientUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  recipientCount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['draft', 'sent', 'failed'],
    default: 'draft',
  },
  sentBy: { type: String, required: true, trim: true, lowercase: true },
  sentDate: { type: Date },
  deliveryStatus: { type: String, default: 'draft', trim: true, maxlength: 40 },
}, {
  timestamps: true,
  collection: 'admin_notifications',
});

adminNotificationSchema.index({ createdAt: -1 });
adminNotificationSchema.index({ status: 1, createdAt: -1 });
adminNotificationSchema.index({ recipientType: 1, createdAt: -1 });

module.exports = mongoose.model('AdminNotification', adminNotificationSchema);
