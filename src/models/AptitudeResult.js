const mongoose = require('mongoose');

// Collection: aptitude_results
// Stores complete test session details — config + per-question breakdown + summary
// Frontend migration: replace aptitudeStore.js localStorage with POST /api/aptitude/results

const questionAttemptSchema = new mongoose.Schema({
  questionId:     { type: String, required: true },  // matches id in questions.js
  topicId:        { type: String, required: true },  // e.g. 'time_work'
  topicLabel:     { type: String },
  areaId:         { type: String },                  // 'quantitative' | 'logical' | 'verbal'
  difficulty:     { type: String, enum: ['Easy', 'Medium', 'Hard'] },
  selectedOption: { type: Number, default: null },   // 0–3, null if timed out
  correctOption:  { type: Number, required: true },
  isCorrect:      { type: Boolean, required: true },
  timedOut:       { type: Boolean, default: false }, // true if no answer before timer
  timeTakenSec:   { type: Number },                  // how many seconds used for this question
}, { _id: false });

const aptitudeResultSchema = new mongoose.Schema({

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // ── Test Configuration (what the user chose before starting) ──────────
  config: {
    topicIds:    [{ type: String }],       // e.g. ['time_work', 'percentage']
    topicLabels: [{ type: String }],       // human-readable
    areaIds:     [{ type: String }],       // which big areas were covered
    difficulty:  { type: String, enum: ['All', 'Easy', 'Medium', 'Hard'], default: 'All' },
    numQuestions: { type: Number },        // how many questions they requested
    timePerQuestionSec: { type: Number },  // 30 | 45 | 60
  },

  // ── Per-question breakdown ─────────────────────────────────────────────
  attempts: [questionAttemptSchema],

  // ── Summary stats ─────────────────────────────────────────────────────
  totalQuestions:  { type: Number, required: true },
  correctCount:    { type: Number, required: true },
  wrongCount:      { type: Number, required: true },
  timedOutCount:   { type: Number, default: 0 },       // questions where time ran out
  score:           { type: Number, required: true, min: 0, max: 100 }, // percentage
  totalTimeSec:    { type: Number },                   // total seconds spent on test
  takenAt:         { type: Date, default: Date.now },

}, {
  timestamps: true,
  collection: 'aptitude_results',
});

// ── Indexes ───────────────────────────────────────────────────────────────
aptitudeResultSchema.index({ userId: 1, takenAt: -1 });    // user history
aptitudeResultSchema.index({ score: -1 });                  // leaderboard
aptitudeResultSchema.index({ 'config.topicIds': 1 });       // topic-wise analytics
aptitudeResultSchema.index({ userId: 1, score: -1 });       // personal best

module.exports = mongoose.model('AptitudeResult', aptitudeResultSchema);
