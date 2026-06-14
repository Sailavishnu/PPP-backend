const mongoose = require('mongoose');

// Generic in-app notification. `kind` tells the UI how to render and where to route.
// `targetUrl` is the SPA path to navigate to on click.
const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

  kind: {
    type: String,
    enum: ['message', 'reply', 'like', 'system'],
    required: true,
  },

  fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  title:     { type: String, required: true },
  body:      { type: String },
  targetUrl: { type: String },   // e.g. '/messages/<convoId>'
}, {
  timestamps: true,
  collection: 'notifications',
});

notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
