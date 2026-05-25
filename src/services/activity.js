function startOfLocalDay(date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

function dayDiff(a, b) {
  const msPerDay = 24 * 60 * 60 * 1000;
  const startA = startOfLocalDay(a).getTime();
  const startB = startOfLocalDay(b).getTime();
  return Math.round((startA - startB) / msPerDay);
}

async function recordUserActivity(user, at = new Date()) {
  if (!user) return null;

  const lastActive = user.lastActiveDate ? new Date(user.lastActiveDate) : null;
  const diff = lastActive ? dayDiff(at, lastActive) : null;

  if (diff === 0) return user;

  user.lastActiveDate = at;
  if (diff === 1) {
    user.streak = (user.streak || 0) + 1;
  } else {
    user.streak = 1;
  }

  await user.save();
  return user;
}

module.exports = {
  dayDiff,
  recordUserActivity,
  startOfLocalDay,
};
