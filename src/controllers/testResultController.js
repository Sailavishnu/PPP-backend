const TestResult = require('../models/TestResult');
const User = require('../models/User');
const { XP, award } = require('../services/xp');
const { recordUserActivity } = require('../services/activity');

// ─── POST /api/results/:module ────────────────────────────────────────────────
// Save a completed test. :module must be aptitude | subject | interview
exports.saveResult = async (req, res) => {
  try {
    const { module } = req.params;
    if (!['aptitude', 'subject', 'interview', 'ai_interview'].includes(module))
      return res.status(400).json({ message: 'Invalid module.' });

    const {
      config, attempts,
      totalQuestions, correctCount, wrongCount, timedOutCount,
      score, totalTimeSec,
    } = req.body;

    const attemptList = Array.isArray(attempts) ? attempts : [];
    let finalTotal = totalQuestions;
    let finalCorrect = correctCount;
    let finalWrong = wrongCount ?? 0;
    let finalTimedOut = timedOutCount ?? 0;
    let finalScore = score;

    if (attemptList.length) {
      finalTotal = attemptList.length;
      finalCorrect = attemptList.filter(a => a.isCorrect).length;
      finalTimedOut = attemptList.filter(a => a.timedOut).length;
      finalWrong = Math.max(0, finalTotal - finalCorrect - finalTimedOut);
      finalScore = finalTotal ? Math.round((finalCorrect / finalTotal) * 100) : 0;
    }

    if (finalScore == null || finalTotal == null || finalCorrect == null)
      return res.status(400).json({ message: 'score, totalQuestions and correctCount are required.' });

    const result = await TestResult.create({
      userId: req.user._id,
      module,
      config,
      attempts: attemptList,
      totalQuestions: finalTotal,
      correctCount:   finalCorrect,
      wrongCount:     finalWrong,
      timedOutCount:  finalTimedOut,
      score:          finalScore,
      totalTimeSec,
    });

    const activityUser = await User.findById(req.user._id);
    await recordUserActivity(activityUser, result.takenAt || new Date());

    // XP: base award for finishing + bonus for 90%+
    let xpEarned = 0;
    if (attemptList.length) {
      const base = XP[`${module}_quiz`] || 0;
      const bonus = finalScore >= 90 ? XP.high_score : 0;
      xpEarned = base + bonus;
      if (xpEarned) award(req.user._id, xpEarned);
    }

    return res.status(201).json({ result, xpEarned });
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
    if (!['aptitude', 'subject', 'interview', 'ai_interview'].includes(module))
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

// GET /api/results/history?module=<optional>
exports.getHistory = async (req, res) => {
  try {
    const { module } = req.query;
    const allowed = ['aptitude', 'subject', 'interview', 'ai_interview'];
    if (module && !allowed.includes(module))
      return res.status(400).json({ message: 'Invalid module filter.' });

    const filter = { userId: req.user._id };
    if (module) filter.module = module;

    const results = await TestResult
      .find(filter)
      .sort({ takenAt: -1 })
      .limit(200)
      .select('module config totalQuestions correctCount wrongCount timedOutCount score totalTimeSec takenAt');

    return res.json({ results });
  } catch (err) {
    console.error('getHistory error:', err);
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
