const User = require('../models/User');

// Centralized XP table. Keep in sync with the frontend XP_ACTIONS list.
const XP = {
  aptitude_quiz: 15,
  subject_quiz:  15,
  interview_quiz: 25,
  ai_interview_quiz: 40,
  post_create:   30,
  reply_create:  5,
  // Bonus for a perfect score (>= 90%)
  high_score:    25,
};

async function award(userId, amount) {
  if (!userId || !amount) return;
  try {
    await User.findByIdAndUpdate(userId, { $inc: { xp: amount } });
  } catch (err) {
    console.warn('xp award failed', err.message);
  }
}

module.exports = { XP, award };
