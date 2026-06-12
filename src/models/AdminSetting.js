const mongoose = require('mongoose');

const adminSettingSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'singleton' },
  general: {
    platformName: { type: String, default: 'PPP', trim: true, maxlength: 80 },
    supportEmail: { type: String, default: '', trim: true, lowercase: true, maxlength: 160 },
    contactEmail: { type: String, default: '', trim: true, lowercase: true, maxlength: 160 },
    footerText: { type: String, default: '', trim: true, maxlength: 280 },
  },
  notification: {
    senderName: { type: String, default: 'PPP Team', trim: true, maxlength: 80 },
    senderEmail: { type: String, default: '', trim: true, lowercase: true, maxlength: 160 },
    replyToEmail: { type: String, default: '', trim: true, lowercase: true, maxlength: 160 },
    emailFooter: { type: String, default: '', trim: true, maxlength: 280 },
  },
  maintenance: {
    enabled: { type: Boolean, default: false },
    message: { type: String, default: 'PPP is currently under maintenance. Please check back later.', trim: true, maxlength: 500 },
  },
}, {
  timestamps: true,
  collection: 'admin_settings',
});

adminSettingSchema.index({ key: 1 }, { unique: true });

module.exports = mongoose.model('AdminSetting', adminSettingSchema);
