const TestResult = require('../models/TestResult');
const User = require('../models/User');
const { XP, award } = require('../services/xp');
const { recordUserActivity } = require('../services/activity');

exports.saveResult = async (req, res) => {
  try {
    const { module } = req.params;
    if (!['aptitude', 'subject', 'interview', 'ai_interview'].includes(module))
      return res.status(400).json({ message: 'Invalid module.' });

    const { config, totalQuestions, correctCount, score, totalTimeSec } = req.body;

    if (score == null || totalQuestions == null || correctCount == null)
      return res.status(400).json({ message: 'score, totalQuestions and correctCount are required.' });

    const result = await TestResult.create({
      userId: req.user._id,
      module,
      config,
      totalQuestions,
      correctCount,
      score,
      totalTimeSec,
    });

    const activityUser = await User.findById(req.user._id);
    await recordUserActivity(activityUser, result.takenAt || new Date());

    const base = XP[`${module}_quiz`] || 0;
    const bonus = score >= 90 ? XP.high_score : 0;
    const xpEarned = base + bonus;
    if (xpEarned) award(req.user._id, xpEarned);

    const totalResultsCount = await TestResult.countDocuments({ userId: req.user._id });
    let newStage = 1;
    if (totalResultsCount >= 15) newStage = 6;
    else if (totalResultsCount >= 12) newStage = 5;
    else if (totalResultsCount >= 8) newStage = 4;
    else if (totalResultsCount >= 5) newStage = 3;
    else if (totalResultsCount >= 2) newStage = 2;

    await User.findByIdAndUpdate(req.user._id, { currentStage: newStage });

    return res.status(201).json({ result, xpEarned });
  } catch (err) {
    console.error('saveResult error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.getResults = async (req, res) => {
  try {
    const { module } = req.params;
    if (!['aptitude', 'subject', 'interview', 'ai_interview'].includes(module))
      return res.status(400).json({ message: 'Invalid module.' });

    const results = await TestResult
      .find({ userId: req.user._id, module })
      .sort({ takenAt: -1 })
      .limit(100);

    return res.json({ results });
  } catch (err) {
    console.error('getResults error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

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
      .limit(200);

    return res.json({ results });
  } catch (err) {
    console.error('getHistory error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.getResultById = async (req, res) => {
  try {
    const { module, id } = req.params;
    const result = await TestResult.findOne({ _id: id, userId: req.user._id, module });
    if (!result) return res.status(404).json({ message: 'Result not found.' });
    return res.json({ result });
  } catch (err) {
    console.error('getResultById error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
