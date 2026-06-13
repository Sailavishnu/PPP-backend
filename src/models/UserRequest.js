const mongoose = require('mongoose');

const userRequestSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String, required: true, trim: true, maxlength: 120 },
  userEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
}, {
  timestamps: true,
  collection: 'user_requests',
});

userRequestSchema.index({ createdAt: -1 });
userRequestSchema.index({ userEmail: 1 });

module.exports = mongoose.model('UserRequest', userRequestSchema);
