const mongoose = require('mongoose');

// Single collection for aptitude + subject + interview test results.
// Differentiated by the `module` field.

const questionAttemptSchema = new mongoose.Schema({
  questionId:     { type: String, required: true },
  topicId:        { type: String, required: true },
  topicLabel:     { type: String },
  areaId:         { type: String },
  difficulty:     { type: String, enum: ['Easy', 'Medium', 'Hard'] },
  type:           { type: String, enum: ['mcq', 'fillup'], default: 'mcq' }, // interview has fillup
  selectedOption: { type: mongoose.Schema.Types.Mixed, default: null },      // Number (mcq) | String (fillup) | null
  correctOption:  { type: mongoose.Schema.Types.Mixed, required: true },
  isCorrect:      { type: Boolean, required: true },
  timedOut:       { type: Boolean, default: false },
  timeTakenSec:   { type: Number },
  aiScores: {
    content:    { type: Number, min: 0, max: 10 },
    clarity:    { type: Number, min: 0, max: 10 },
    confidence: { type: Number, min: 0, max: 10 },
  },
  feedback:       { type: String },
  prompt:         { type: String },
}, { _id: false });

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
    topicLabels:        [{ type: String }],
    areaIds:            [{ type: String }],
    difficulty:         { type: String, enum: ['All', 'Easy', 'Medium', 'Hard'], default: 'All' },
    numQuestions:       { type: Number },
    timePerQuestionSec: { type: Number },
    mode:               { type: String },
    company:            { type: String },
  },

  attempts: [questionAttemptSchema],

  totalQuestions:  { type: Number, required: true },
  correctCount:    { type: Number, required: true },
  wrongCount:      { type: Number, required: true },
  timedOutCount:   { type: Number, default: 0 },
  score:           { type: Number, required: true, min: 0, max: 100 },
  totalTimeSec:    { type: Number },
  takenAt:         { type: Date, default: Date.now },

}, {
  timestamps: true,
  collection: 'test_results',
});

testResultSchema.index({ userId: 1, module: 1, takenAt: -1 });  // user history per module
testResultSchema.index({ userId: 1, score: -1 });                // personal best
testResultSchema.index({ 'config.topicIds': 1 });                // topic analytics
testResultSchema.index({ module: 1, score: -1 });                // leaderboard per module

module.exports = mongoose.model('TestResult', testResultSchema);
