const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const TestResult = require('../models/TestResult');
const { logAdminAction } = require('./auditService');

const isProd = process.env.NODE_ENV === 'production';
const ADMIN_COOKIE_NAME = 'ppp_admin_token';

function getAdminEmail() {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

function getAdminPasswordHash() {
  return (process.env.ADMIN_PASSWORD_HASH || '').trim();
}

function getAdminPassword() {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function ensureAdminConfig() {
  const email = getAdminEmail();
  const secret = process.env.ADMIN_JWT_SECRET;
  const passwordHash = getAdminPasswordHash();
  const password = getAdminPassword();

  if (!email || !secret || (!passwordHash && !password)) {
    const error = new Error('Admin authentication is not configured.');
    error.code = 'ADMIN_CONFIG_MISSING';
    throw error;
  }

  return {
    email,
    secret,
    expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '8h',
    passwordHash,
    password,
  };
}

function timingSafeEqual(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

async function validateAdminCredentials(email, password) {
  const config = ensureAdminConfig();
  const normalizedEmail = email.trim().toLowerCase();
  const emailMatches = timingSafeEqual(normalizedEmail, config.email);

  let passwordMatches = false;
  if (config.passwordHash) {
    passwordMatches = await bcrypt.compare(password, config.passwordHash);
  } else if (config.password) {
    passwordMatches = timingSafeEqual(password, config.password);
  }

  return emailMatches && passwordMatches
    ? { email: config.email, role: 'admin' }
    : null;
}

function createAdminToken(admin) {
  const config = ensureAdminConfig();
  return jwt.sign(
    { email: admin.email, role: 'admin' },
    config.secret,
    { expiresIn: config.expiresIn }
  );
}

function setAdminAuthCookie(res, token) {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 8 * 60 * 60 * 1000,
  });
}

function clearAdminAuthCookie(res) {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
  });
}

function getAdminTokenFromRequest(req) {
  const header = req.headers.authorization;
  const bearer = header && header.startsWith('Bearer ') ? header.split(' ')[1] : null;
  return req.cookies?.[ADMIN_COOKIE_NAME] || bearer || null;
}

function verifyAdminToken(token) {
  const config = ensureAdminConfig();
  const decoded = jwt.verify(token, config.secret);
  if (decoded.role !== 'admin') {
    const error = new Error('Forbidden.');
    error.code = 'ADMIN_ROLE_REQUIRED';
    throw error;
  }
  if (decoded.email?.toLowerCase() !== config.email) {
    const error = new Error('Unauthorized.');
    error.code = 'ADMIN_IDENTITY_MISMATCH';
    throw error;
  }
  return { email: decoded.email, role: decoded.role };
}

async function getDashboardMetrics() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [totalUsers, activeUsers, suspendedUsers, newUsersThisWeek] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ $or: [{ accountStatus: 'active' }, { accountStatus: { $exists: false } }] }),
    User.countDocuments({ accountStatus: 'suspended' }),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
  ]);

  return { totalUsers, activeUsers, suspendedUsers, newUsersThisWeek };
}

async function getRecentActivity(limit = 10) {
  const [signups, tests] = await Promise.all([
    User.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('name createdAt')
      .lean(),
    TestResult.find()
      .sort({ takenAt: -1 })
      .limit(limit)
      .select('userId module score takenAt')
      .populate('userId', 'name')
      .lean(),
  ]);

  return [
    ...signups.map((signup) => ({
      type: 'signup',
      text: `${signup.name || 'User'} registered on PPP.`,
      date: signup.createdAt,
    })),
    ...tests.map((test) => ({
      type: 'test',
      text: `${test.userId?.name || 'User'} completed ${String(test.module || 'a test').replace(/_/g, ' ')} with score ${test.score}.`,
      date: test.takenAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, limit);
}

async function getUsersList({ page, limit, search, status }) {
  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  if (status === 'active') {
    query.$and = [
      ...(query.$and || []),
      { $or: [{ accountStatus: 'active' }, { accountStatus: { $exists: false } }] },
    ];
  } else if (status === 'suspended') {
    query.accountStatus = 'suspended';
  }

  const total = await User.countDocuments(query);
  const users = await User.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .select('name email accountStatus createdAt')
    .lean();

  return {
    users,
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  };
}

function deriveSkills(skillVector = {}) {
  return Object.entries(skillVector)
    .filter(([, score]) => typeof score === 'number' && score > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key.toUpperCase());
}

async function getUserDetails(userId) {
  const user = await User.findById(userId)
    .select('name email phone college branch currentYear skillVector accountStatus adminNotes createdAt lastLoginAt lastActiveDate')
    .lean();

  if (!user) return null;

  const [testsAttempted, aiInterviewsTaken, resumeGeneratedCount, roadmapGeneratedCount] = await Promise.all([
    TestResult.countDocuments({ userId: user._id }),
    TestResult.countDocuments({ userId: user._id, module: 'ai_interview' }),
    TestResult.countDocuments({
      userId: user._id,
      module: { $in: ['resume', 'resume_builder', 'resume_generator'] },
    }),
    TestResult.countDocuments({
      userId: user._id,
      module: { $in: ['roadmap', 'roadmap_generator'] },
    }),
  ]);

  return {
    _id: user._id,
    basicInformation: {
      name: user.name,
      email: user.email,
      phone: user.phone || '',
    },
    education: {
      college: user.college || '',
      degree: user.branch || '',
      year: user.currentYear || '',
    },
    profile: {
      skills: deriveSkills(user.skillVector),
      interests: [],
    },
    activity: {
      testsAttempted,
      aiInterviewsTaken,
      resumeGenerated: resumeGeneratedCount,
      roadmapsGenerated: roadmapGeneratedCount,
    },
    account: {
      registrationDate: user.createdAt,
      lastLogin: user.lastLoginAt || user.lastActiveDate || null,
      status: user.accountStatus || 'active',
    },
    adminNotes: user.adminNotes || '',
  };
}

async function updateUserStatus(userId, nextStatus, admin) {
  const user = await User.findById(userId);
  if (!user) return null;

  user.accountStatus = nextStatus;
  await user.save();

  logAdminAction(nextStatus === 'suspended' ? 'SUSPEND_USER' : 'REACTIVATE_USER', {
    adminEmail: admin.email,
    targetUserId: user._id.toString(),
    status: nextStatus,
  });

  return user.accountStatus;
}

async function saveAdminNotes(userId, notes, admin) {
  const user = await User.findByIdAndUpdate(
    userId,
    { adminNotes: notes },
    { new: true, select: 'adminNotes' }
  );

  if (!user) return null;

  logAdminAction('UPDATE_ADMIN_NOTE', {
    adminEmail: admin.email,
    targetUserId: userId,
  });

  return user.adminNotes || '';
}

module.exports = {
  ADMIN_COOKIE_NAME,
  clearAdminAuthCookie,
  createAdminToken,
  ensureAdminConfig,
  getAdminTokenFromRequest,
  getDashboardMetrics,
  getRecentActivity,
  getUserDetails,
  getUsersList,
  saveAdminNotes,
  setAdminAuthCookie,
  updateUserStatus,
  validateAdminCredentials,
  verifyAdminToken,
};
