const mongoose = require('mongoose');

const supportReplySchema = new mongoose.Schema({
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  sentAt: { type: Date, default: Date.now },
  sentBy: { type: String, required: true, trim: true },
}, { _id: false });

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['open', 'in_progress', 'resolved', 'rejected'],
    required: true,
  },
  changedAt: { type: Date, default: Date.now },
  changedBy: { type: String, required: true, trim: true },
}, { _id: false });

const supportTicketSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String, required: true, trim: true, maxlength: 120 },
  userEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
  category: {
    type: String,
    enum: ['bug_report', 'feature_request', 'general_feedback', 'account_issue', 'placement_guidance'],
    required: true,
  },
  subject: { type: String, required: true, trim: true, maxlength: 180 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'resolved', 'rejected'],
    default: 'open',
  },
  adminNotes: { type: String, default: '', maxlength: 3000 },
  replies: [supportReplySchema],
  statusHistory: [statusHistorySchema],
}, {
  timestamps: true,
  collection: 'support_tickets',
});

supportTicketSchema.index({ status: 1, createdAt: -1 });
supportTicketSchema.index({ category: 1, createdAt: -1 });
supportTicketSchema.index({ userEmail: 1 });
supportTicketSchema.index({ subject: 'text', message: 'text', userName: 'text', userEmail: 'text' });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
