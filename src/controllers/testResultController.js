const TestResult = require('../models/TestResult');
const { XP, award } = require('../services/xp');

// ─── POST /api/results/:module ────────────────────────────────────────────────
// Save a completed test. :module must be aptitude | subject | interview
exports.saveResult = async (req, res) => {
  try {
    const { module } = req.params;
    if (!['aptitude', 'subject', 'interview'].includes(module))
      return res.status(400).json({ message: 'Invalid module.' });

    const {
      config, attempts,
      totalQuestions, correctCount, wrongCount, timedOutCount,
      score, totalTimeSec,
    } = req.body;

    if (score == null || totalQuestions == null || correctCount == null)
      return res.status(400).json({ message: 'score, totalQuestions and correctCount are required.' });

    const result = await TestResult.create({
      userId: req.user._id,
      module,
      config,
      attempts,
      totalQuestions,
      correctCount,
      wrongCount:    wrongCount    ?? 0,
      timedOutCount: timedOutCount ?? 0,
      score,
      totalTimeSec,
    });

    // XP: base award for finishing + bonus for 90%+
    const base = XP[`${module}_quiz`] || 0;
    const bonus = score >= 90 ? XP.high_score : 0;
    if (base + bonus) award(req.user._id, base + bonus);

    return res.status(201).json({ result, xpEarned: base + bonus });
  } catch (err) {
    console.error('saveResult error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── GET /api/results/:module ─────────────────────────────────────────────────
// Fetch user's history for one module. Returns newest-first, last 100.
exports.getResults = async (req, res) => {
  try {
    const { module } = req.params;
    if (!['aptitude', 'subject', 'interview'].includes(module))
      return res.status(400).json({ message: 'Invalid module.' });

    const results = await TestResult
      .find({ userId: req.user._id, module })
      .sort({ takenAt: -1 })
      .limit(100)
      .select('-attempts');   // strip per-question detail from list view

    return res.json({ results });
  } catch (err) {
    console.error('getResults error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── GET /api/results/:module/:id ─────────────────────────────────────────────
// Full result with attempts (for the result-review screen after a test).
exports.getResultById = async (req, res) => {
  try {
    const { module, id } = req.params;
    const result = await TestResult.findOne({
      _id: id,
      userId: req.user._id,
      module,
    });
    if (!result) return res.status(404).json({ message: 'Result not found.' });
    return res.json({ result });
  } catch (err) {
    console.error('getResultById error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
