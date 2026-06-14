const mongoose = require('mongoose');

const testResultSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  module: {
    type: String,
    enum: ['aptitude', 'subject', 'interview', 'ai_interview'],
    required: true,
  },
  config: {
    topicIds:           [{ type: String }],
    difficulty:         { type: String, enum: ['All', 'Easy', 'Medium', 'Hard'], default: 'All' },
  },
  totalQuestions:  { type: Number, required: true },
  correctCount:    { type: Number, required: true },
  score:           { type: Number, required: true, min: 0, max: 100 },
  totalTimeSec:    { type: Number },
  takenAt:         { type: Date, default: Date.now },
}, {
  timestamps: true,
  collection: 'test_results',
});

testResultSchema.index({ userId: 1, module: 1, takenAt: -1 });
testResultSchema.index({ userId: 1, score: -1 });
testResultSchema.index({ 'config.topicIds': 1 });
testResultSchema.index({ module: 1, score: -1 });

module.exports = mongoose.model('TestResult', testResultSchema);
