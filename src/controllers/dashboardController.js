const TestResult = require('../models/TestResult');
const { XP } = require('../services/xp');
const { dayDiff, startOfLocalDay } = require('../services/activity');

const MODULE_META = {
  subject: {
    id: 'subject',
    label: 'Subjects',
    shortLabel: 'Subjects',
    route: '/app/subjects',
    accent: 'indigo',
  },
  aptitude: {
    id: 'aptitude',
    label: 'Aptitude',
    shortLabel: 'Aptitude',
    route: '/app/aptitude',
    accent: 'amber',
  },
  interview: {
    id: 'interview',
    label: 'Interview Prep',
    shortLabel: 'Interview',
    route: '/app/interview',
    accent: 'rose',
  },
  ai_interview: {
    id: 'ai_interview',
    label: 'AI Interview',
    shortLabel: 'AI Interview',
    route: '/app/ai-interview',
    accent: 'violet',
  },
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value) {
  return Math.round(Number(value) || 0);
}

function formatTopicLabel(attempt) {
  return attempt.topicLabel || attempt.topicId || 'Unknown topic';
}

function buildModuleMetrics(results) {
  const metrics = Object.values(MODULE_META).reduce((acc, moduleInfo) => {
    acc[moduleInfo.id] = {
      ...moduleInfo,
      sessions: 0,
      questions: 0,
      correct: 0,
      totalTimeSec: 0,
      avgScore: 0,
      bestScore: 0,
      lastTakenAt: null,
    };
    return acc;
  }, {});

  for (const result of results) {
    const bucket = metrics[result.module];
    if (!bucket) continue;
    bucket.sessions += 1;
    bucket.questions += result.totalQuestions || 0;
    bucket.correct += result.correctCount || 0;
    bucket.totalTimeSec += result.totalTimeSec || 0;
    bucket.avgScore += result.score || 0;
    bucket.bestScore = Math.max(bucket.bestScore, result.score || 0);
    bucket.lastTakenAt = bucket.lastTakenAt && bucket.lastTakenAt > result.takenAt
      ? bucket.lastTakenAt
      : result.takenAt;
  }

  return Object.values(metrics).map((item) => ({
    ...item,
    accuracy: item.questions ? round((item.correct / item.questions) * 100) : 0,
    avgScore: item.sessions ? round(item.avgScore / item.sessions) : 0,
  }));
}

function buildWeeklyTrend(results) {
  const today = startOfLocalDay(new Date());
  const days = [];
  const buckets = new Map();

  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    const label = date.toLocaleDateString('en-US', { weekday: 'short' });
    const bucket = {
      date: key,
      label,
      sessions: 0,
      questions: 0,
      correct: 0,
      minutes: 0,
    };
    buckets.set(key, bucket);
    days.push(bucket);
  }

  for (const result of results) {
    const key = startOfLocalDay(result.takenAt).toISOString().slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.sessions += 1;
    bucket.questions += result.totalQuestions || 0;
    bucket.correct += result.correctCount || 0;
    bucket.minutes += round((result.totalTimeSec || 0) / 60);
  }

  return days.map((day) => ({
    ...day,
    accuracy: day.questions ? round((day.correct / day.questions) * 100) : 0,
  }));
}

function buildWeakTopics(results) {
  const topicMap = new Map();

  for (const result of results) {
    for (const attempt of result.attempts || []) {
      const key = `${result.module}:${attempt.topicId}`;
      const existing = topicMap.get(key) || {
        key,
        module: result.module,
        topicId: attempt.topicId,
        label: formatTopicLabel(attempt),
        attempts: 0,
        correct: 0,
        avgTimeSec: 0,
        lastSeenAt: result.takenAt,
      };

      existing.attempts += 1;
      existing.correct += attempt.isCorrect ? 1 : 0;
      existing.avgTimeSec += attempt.timeTakenSec || 0;
      existing.lastSeenAt = existing.lastSeenAt > result.takenAt ? existing.lastSeenAt : result.takenAt;
      topicMap.set(key, existing);
    }
  }

  return [...topicMap.values()]
    .map((topic) => ({
      ...topic,
      accuracy: topic.attempts ? round((topic.correct / topic.attempts) * 100) : 0,
      avgTimeSec: topic.attempts ? round(topic.avgTimeSec / topic.attempts) : 0,
    }))
    .filter((topic) => topic.attempts >= 2)
    .sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      if (a.attempts !== b.attempts) return b.attempts - a.attempts;
      return new Date(b.lastSeenAt) - new Date(a.lastSeenAt);
    })
    .slice(0, 5);
}

function buildRecentActivity(results) {
  return results.slice(0, 6).map((result) => ({
    id: String(result._id),
    module: result.module,
    label: MODULE_META[result.module]?.label || result.module,
    score: result.score || 0,
    correctCount: result.correctCount || 0,
    totalQuestions: result.totalQuestions || 0,
    totalTimeSec: result.totalTimeSec || 0,
    takenAt: result.takenAt,
    topicLabels: result.config?.topicLabels || [],
  }));
}

function buildActionItems({ moduleMetrics, weakTopics, todayStats }) {
  const items = [];
  const weakestModule = [...moduleMetrics]
    .filter((module) => module.sessions > 0)
    .sort((a, b) => a.avgScore - b.avgScore)[0];

  const untouchedModule = moduleMetrics.find((module) => module.sessions === 0);

  items.push({
    id: 'daily-session',
    title: todayStats.sessions > 0 ? 'You already studied today' : 'Complete one practice session today',
    detail: todayStats.sessions > 0
      ? `${todayStats.sessions} session${todayStats.sessions > 1 ? 's' : ''} logged today`
      : 'A single focused session keeps your streak alive',
    route: weakestModule?.route || '/app/subjects',
    done: todayStats.sessions > 0,
    kind: todayStats.sessions > 0 ? 'success' : 'primary',
  });

  if (weakTopics[0]) {
    items.push({
      id: 'weak-topic',
      title: `Revisit ${weakTopics[0].label}`,
      detail: `${weakTopics[0].accuracy}% accuracy across ${weakTopics[0].attempts} attempts`,
      route: MODULE_META[weakTopics[0].module]?.route || '/app/subjects',
      done: false,
      kind: 'warning',
    });
  }

  if (untouchedModule) {
    items.push({
      id: `start-${untouchedModule.id}`,
      title: `Start ${untouchedModule.label}`,
      detail: `No ${untouchedModule.shortLabel.toLowerCase()} sessions recorded yet`,
      route: untouchedModule.route,
      done: false,
      kind: 'primary',
    });
  } else if (weakestModule) {
    items.push({
      id: `improve-${weakestModule.id}`,
      title: `Improve ${weakestModule.label}`,
      detail: `${weakestModule.avgScore}% average score right now`,
      route: weakestModule.route,
      done: false,
      kind: 'warning',
    });
  }

  return items.slice(0, 3);
}

function buildInsights({ moduleMetrics, weakTopics, readinessScore, todayStats, daysToTarget }) {
  const strongestModule = [...moduleMetrics].sort((a, b) => b.avgScore - a.avgScore)[0];
  const weakestModule = [...moduleMetrics].filter((module) => module.sessions > 0).sort((a, b) => a.avgScore - b.avgScore)[0];
  const insights = [];

  if (strongestModule?.sessions) {
    insights.push({
      id: 'strongest',
      tone: 'positive',
      text: `${strongestModule.label} is your strongest area at ${strongestModule.avgScore}% average.`,
    });
  }

  if (weakestModule && weakestModule !== strongestModule) {
    insights.push({
      id: 'weakest',
      tone: 'warning',
      text: `${weakestModule.label} needs attention. Its average is ${weakestModule.avgScore}%.`,
    });
  }

  if (weakTopics[0]) {
    insights.push({
      id: 'topic-risk',
      tone: 'warning',
      text: `${weakTopics[0].label} is your current weakest tracked topic.`,
    });
  }

  if (daysToTarget != null) {
    insights.push({
      id: 'target-date',
      tone: daysToTarget <= 30 ? 'warning' : 'neutral',
      text: daysToTarget <= 0
        ? 'Your target date is here. Focus on high-frequency practice and revision.'
        : `${daysToTarget} days remain until your target date.`,
    });
  }

  if (!todayStats.sessions) {
    insights.push({
      id: 'today-gap',
      tone: 'neutral',
      text: 'No study activity logged today yet.',
    });
  }

  if (readinessScore >= 75) {
    insights.push({
      id: 'readiness-high',
      tone: 'positive',
      text: 'Your dashboard shows a strong readiness trend. Keep consistency high.',
    });
  }

  return insights.slice(0, 4);
}

exports.getDashboard = async (req, res) => {
  try {
    const user = req.user;
    const results = await TestResult.find({ userId: user._id })
      .select('module config attempts totalQuestions correctCount score totalTimeSec takenAt')
      .sort({ takenAt: -1 })
      .lean();

    const moduleMetrics = buildModuleMetrics(results);
    const weeklyTrend = buildWeeklyTrend(results);
    const weakTopics = buildWeakTopics(results);
    const recentActivity = buildRecentActivity(results);

    const totalSessions = results.length;
    const totalQuestions = results.reduce((sum, result) => sum + (result.totalQuestions || 0), 0);
    const totalCorrect = results.reduce((sum, result) => sum + (result.correctCount || 0), 0);
    const totalMinutes = results.reduce((sum, result) => sum + round((result.totalTimeSec || 0) / 60), 0);
    const overallAccuracy = totalQuestions ? round((totalCorrect / totalQuestions) * 100) : 0;
    const avgScore = totalSessions ? round(results.reduce((sum, result) => sum + (result.score || 0), 0) / totalSessions) : 0;
    const modulesStarted = moduleMetrics.filter((module) => module.sessions > 0).length;
    const coverageScore = round((modulesStarted / moduleMetrics.length) * 100);
    const readinessScore = clamp(round((overallAccuracy * 0.75) + (coverageScore * 0.25)), 0, 100);

    const todayKey = startOfLocalDay(new Date()).toISOString().slice(0, 10);
    const todayStats = weeklyTrend.find((day) => day.date === todayKey) || {
      sessions: 0,
      questions: 0,
      correct: 0,
      accuracy: 0,
      minutes: 0,
    };

    const daysToTarget = user.targetDate
      ? dayDiff(new Date(user.targetDate), new Date())
      : null;

    const xpToNextMilestone = user.xp < 500 ? 500 - user.xp
      : user.xp < 1000 ? 1000 - user.xp
      : user.xp < 2000 ? 2000 - user.xp
      : user.xp < 3500 ? 3500 - user.xp
      : 0;

    return res.json({
      user: {
        name: user.name,
        xp: user.xp || 0,
        streak: user.streak || 0,
        currentStage: user.currentStage || 1,
        targetDate: user.targetDate || null,
        targetCompanies: user.targetCompanies || [],
        dailyHours: user.dailyHours || 0,
        skillVector: user.skillVector || {},
      },
      summary: {
        readinessScore,
        overallAccuracy,
        avgScore,
        totalSessions,
        totalQuestions,
        totalMinutes,
        todaySessions: todayStats.sessions,
        todayMinutes: todayStats.minutes,
        todayAccuracy: todayStats.accuracy,
        modulesStarted,
        moduleCount: moduleMetrics.length,
        daysToTarget,
        xpToNextMilestone,
      },
      moduleMetrics,
      weeklyTrend,
      weakTopics,
      recentActivity,
      actionItems: buildActionItems({ moduleMetrics, weakTopics, todayStats }),
      insights: buildInsights({ moduleMetrics, weakTopics, readinessScore, todayStats, daysToTarget }),
      xpActions: [
        { id: 'aptitude_quiz', label: 'Complete aptitude quiz', xp: XP.aptitude_quiz },
        { id: 'subject_quiz', label: 'Complete subject quiz', xp: XP.subject_quiz },
        { id: 'interview_quiz', label: 'Complete interview practice', xp: XP.interview_quiz },
        { id: 'high_score', label: 'Score 90%+ bonus', xp: XP.high_score },
      ],
    });
  } catch (err) {
    console.error('getDashboard error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
