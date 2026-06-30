const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const TestResult = require('../models/TestResult');
const SupportTicket = require('../models/SupportTicket');
const AdminNotification = require('../models/AdminNotification');
const AdminSetting = require('../models/AdminSetting');
const AdminHistory = require('../models/AdminHistory');
const Notification = require('../models/Notification');
const { logAdminAction } = require('./auditService');
const { sendSupportReplyEmail, sendPlatformNotificationEmail } = require('./mailer');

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

function getAdminPasswordFingerprint() {
  const source = getAdminPasswordHash() || getAdminPassword();
  return crypto.createHash('sha256').update(source).digest('hex');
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
    { email: admin.email, role: 'admin', pwd: getAdminPasswordFingerprint() },
    config.secret,
    { expiresIn: config.expiresIn }
  );
}

function setAdminAuthCookie(res, token) {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
  });
}

function clearAdminAuthCookie(res) {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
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
  if (decoded.pwd !== getAdminPasswordFingerprint()) {
    const error = new Error('Unauthorized.');
    error.code = 'ADMIN_PASSWORD_CHANGED';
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

async function getAdminSettings() {
  const settings = await AdminSetting.findOne({ key: 'singleton' }).lean();
  if (settings) return settings;

  return {
    key: 'singleton',
    general: {
      platformName: 'PPP',
      supportEmail: '',
      contactEmail: '',
      footerText: '',
    },
    notification: {
      senderName: 'PPP Team',
      senderEmail: '',
      replyToEmail: '',
      emailFooter: '',
    },
    maintenance: {
      enabled: false,
      message: 'PPP is currently under maintenance. Please check back later.',
    },
  };
}

async function updateAdminSettings(section, payload, admin) {
  const settings = await AdminSetting.findOneAndUpdate(
    { key: 'singleton' },
    { $set: { [section]: payload } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();

  logAdminAction(
    section === 'general'
      ? 'GENERAL_SETTINGS_UPDATED'
      : section === 'notification'
        ? 'NOTIFICATION_SETTINGS_UPDATED'
        : 'MAINTENANCE_MODE_CHANGED',
    {
      adminId: admin.id,
      adminEmail: admin.email,
      section,
      payload,
    },
    'settings'
  );

  return settings;
}

async function resetAdminSettings(admin) {
  await AdminSetting.deleteOne({ key: 'singleton' });

  logAdminAction(
    'ADMIN_SETTINGS_RESET',
    {
      adminId: admin.id,
      adminEmail: admin.email,
    },
    'settings'
  );

  return getAdminSettings();
}

function buildRecipientFilter(recipientType) {
  if (recipientType === 'active_users') {
    return { $or: [{ accountStatus: 'active' }, { accountStatus: { $exists: false } }] };
  }
  return {};
}

async function countRecipients(recipientType, recipientUserId) {
  if (recipientType === 'specific_user') {
    return recipientUserId ? 1 : 0;
  }
  return User.countDocuments(buildRecipientFilter(recipientType));
}

async function fetchRecipients(recipientType, recipientUserId) {
  if (recipientType === 'specific_user') {
    const user = await User.findById(recipientUserId).select('name email accountStatus').lean();
    return user ? [user] : [];
  }

  return User.find(buildRecipientFilter(recipientType))
    .select('name email accountStatus')
    .lean();
}

async function createNotificationCampaign(data, admin, sendImmediately = false) {
  const settings = await getAdminSettings();
  const recipientCount = await countRecipients(data.recipientType, data.recipientUserId);
  const status = sendImmediately ? 'sent' : 'draft';
  const campaign = await AdminNotification.create({
    title: data.title,
    subject: data.subject,
    message: data.message,
    recipientType: data.recipientType,
    recipientUserId: data.recipientUserId || undefined,
    recipientCount,
    status,
    sentBy: admin.email,
    sentDate: sendImmediately ? new Date() : undefined,
    deliveryStatus: sendImmediately ? 'sent' : 'draft',
  });

  if (!sendImmediately) {
    logAdminAction('NOTIFICATION_DRAFT_SAVED', {
      adminId: admin.id,
      adminEmail: admin.email,
      notificationId: campaign._id.toString(),
      title: campaign.title,
      recipientType: campaign.recipientType,
      recipientCount,
    }, 'notifications');
    return { campaign, sentCount: 0, failedCount: 0, settings };
  }

  const recipients = await fetchRecipients(data.recipientType, data.recipientUserId);
  let sentCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    try {
      await sendPlatformNotificationEmail({
        to: recipient.email,
        title: campaign.title,
        subject: campaign.subject,
        message: campaign.message,
        platformName: settings.general?.platformName || 'PPP',
        footerText: settings.notification?.emailFooter || settings.general?.footerText || 'Generated Automatically By PPP',
        replyTo: settings.notification?.replyToEmail || undefined,
      });
      sentCount += 1;
    } catch {
      failedCount += 1;
    }
  }

  campaign.deliveryStatus = failedCount > 0 && sentCount === 0 ? 'failed' : 'sent';
  campaign.recipientCount = recipients.length;
  await campaign.save();

  logAdminAction('NOTIFICATION_SENT', {
    adminId: admin.id,
    adminEmail: admin.email,
    notificationId: campaign._id.toString(),
    title: campaign.title,
    recipientType: campaign.recipientType,
    recipientCount: recipients.length,
    sentCount,
    failedCount,
  }, 'notifications');

  return { campaign, sentCount, failedCount, settings };
}

async function listNotifications({ page, limit, search, status }) {
  const query = {};

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
      { sentBy: { $regex: search, $options: 'i' } },
    ];
  }

  if (status) {
    query.status = status;
  }

  const total = await AdminNotification.countDocuments(query);
  const notifications = await AdminNotification.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  const [sentCount, draftCount, failedCount, sentTodayCount, deliveryTotals] = await Promise.all([
    AdminNotification.countDocuments({ status: 'sent' }),
    AdminNotification.countDocuments({ status: 'draft' }),
    AdminNotification.countDocuments({ status: 'failed' }),
    AdminNotification.countDocuments({
      status: 'sent',
      sentDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    }),
    AdminNotification.aggregate([
      { $match: { status: { $in: ['sent', 'failed'] } } },
      {
        $group: {
          _id: null,
          sentRecipients: {
            $sum: { $cond: [{ $eq: ['$status', 'sent'] }, '$recipientCount', 0] },
          },
          attemptedRecipients: { $sum: '$recipientCount' },
        },
      },
    ]),
  ]);

  const totals = deliveryTotals[0] || { sentRecipients: 0, attemptedRecipients: 0 };
  const deliverySuccessRate = totals.attemptedRecipients > 0
    ? Math.round((totals.sentRecipients / totals.attemptedRecipients) * 100)
    : 100;

  return {
    notifications,
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
    stats: {
      totalNotificationsSent: sentCount,
      draftNotifications: draftCount,
      notificationsSentToday: sentTodayCount,
      deliverySuccessRate,
    },
  };
}

async function listAdminHistory({ page, limit, search, module }) {
  const query = {};
  if (search) {
    query.$or = [
      { adminEmail: { $regex: search, $options: 'i' } },
      { action: { $regex: search, $options: 'i' } },
      { module: { $regex: search, $options: 'i' } },
    ];
  }
  if (module) {
    query.module = module;
  }

  const total = await AdminHistory.countDocuments(query);
  const history = await AdminHistory.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return {
    history,
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  };
}

async function getNotificationById(notificationId) {
  return AdminNotification.findById(notificationId).lean();
}

async function getAnalyticsSummary() {
  const now = new Date();
  const lastSixMonths = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const lastFourteenDays = new Date(Date.now() - 13 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    testsAttempted,
    aiInterviewCount,
    resumeGenerationCount,
    roadmapCount,
    monthlyGrowthRaw,
    dailyActiveRaw,
    featureUsageRaw,
  ] = await Promise.all([
    User.countDocuments(),
    TestResult.countDocuments(),
    TestResult.countDocuments({ module: 'ai_interview' }),
    TestResult.countDocuments({ module: { $in: ['resume', 'resume_builder', 'resume_generator'] } }),
    TestResult.countDocuments({ module: { $in: ['roadmap', 'roadmap_generator'] } }),
    User.aggregate([
      { $match: { createdAt: { $gte: lastSixMonths } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    User.aggregate([
      {
        $project: {
          lastSeenAt: { $ifNull: ['$lastLoginAt', '$lastActiveDate'] },
        },
      },
      { $match: { lastSeenAt: { $gte: lastFourteenDays } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$lastSeenAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    TestResult.aggregate([
      { $group: { _id: '$module', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const monthlyGrowthMap = new Map(
    monthlyGrowthRaw.map((entry) => [
      `${entry._id.year}-${String(entry._id.month).padStart(2, '0')}`,
      entry.count,
    ])
  );

  const monthlyGrowth = Array.from({ length: 6 }).map((_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - offset), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return {
      label: date.toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
      count: monthlyGrowthMap.get(key) || 0,
    };
  });

  const dailyActiveMap = new Map(dailyActiveRaw.map((entry) => [entry._id, entry.count]));
  const activeUserTrend = Array.from({ length: 14 }).map((_, offset) => {
    const date = new Date(Date.now() - (13 - offset) * 24 * 60 * 60 * 1000);
    const key = date.toISOString().split('T')[0];
    return {
      date: key,
      count: dailyActiveMap.get(key) || 0,
    };
  });

  const featureUsage = featureUsageRaw.map((entry) => ({
    label: String(entry._id || 'unknown')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase()),
    count: entry.count,
  }));

  const previousMonthUsers = monthlyGrowth.slice(0, -1).reduce((sum, item) => sum + item.count, 0);
  const currentMonthUsers = monthlyGrowth[monthlyGrowth.length - 1]?.count || 0;

  return {
    metrics: {
      totalUsers,
      userGrowth: currentMonthUsers,
      dailyActiveUsers: activeUserTrend[activeUserTrend.length - 1]?.count || 0,
      resumeGenerationCount,
      aiInterviewCount,
      roadmapCount,
      testsAttempted,
      featureUsageCount: featureUsage.reduce((sum, item) => sum + item.count, 0),
      growthDelta: currentMonthUsers - Math.round(previousMonthUsers / Math.max(1, monthlyGrowth.length - 1)),
    },
    monthlyGrowth,
    activeUserTrend,
    featureUsage,
  };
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

async function getSupportTickets({ page, limit, search, status, category }) {
  const query = {};

  if (search) {
    query.$or = [
      { userName: { $regex: search, $options: 'i' } },
      { userEmail: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
    ];
  }

  if (status) {
    query.status = status;
  }

  if (category) {
    query.category = category;
  }

  const total = await SupportTicket.countDocuments(query);
  const tickets = await SupportTicket.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .select('userName userEmail category subject status createdAt')
    .lean();

  return {
    tickets,
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  };
}

async function getSupportTicketById(ticketId) {
  const ticket = await SupportTicket.findById(ticketId).lean();
  if (!ticket) return null;

  return {
    _id: ticket._id,
    userInformation: {
      name: ticket.userName,
      email: ticket.userEmail,
    },
    requestTitle: ticket.subject,
    fullMessage: ticket.message,
    category: ticket.category,
    createdDate: ticket.createdAt,
    status: ticket.status,
    adminNotes: ticket.adminNotes || '',
    responseHistory: ticket.replies || [],
  };
}

async function updateSupportTicket(ticketId, { status, adminNotes }, admin) {
  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) return null;

  ticket.status = status;
  ticket.adminNotes = adminNotes;
  ticket.statusHistory.push({
    status,
    changedBy: admin.email,
  });
  await ticket.save();

  logAdminAction('UPDATE_SUPPORT_TICKET', {
    adminEmail: admin.email,
    ticketId,
    status,
  });

  return ticket;
}

async function replyToSupportTicket(ticketId, { message, status }, admin) {
  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) return null;

  await sendSupportReplyEmail({
    name: ticket.userName,
    email: ticket.userEmail,
    requestTitle: ticket.subject,
    responseMessage: message,
  });

  ticket.replies.push({
    message,
    sentBy: admin.email,
  });

  if (status) {
    ticket.status = status;
    ticket.statusHistory.push({
      status,
      changedBy: admin.email,
    });
  }

  await ticket.save();

  // Notify user
  try {
    const notif = await Notification.create({
      userId: ticket.userId,
      kind: 'reply',
      title: 'Admin Replied to Support Ticket',
      body: 'Admin has replied. Please check your email.',
      targetUrl: '/app/settings?tab=support',
    });

    const socketIO = require('./socket').getIO();
    if (socketIO) {
      socketIO.to(`user:${ticket.userId}`).emit('notification:new', notif);
    }
  } catch (err) {
    console.warn('notification insert failed', err.message);
  }

  logAdminAction('REPLY_SUPPORT_TICKET', {
    adminEmail: admin.email,
    ticketId,
    status: ticket.status,
  });

  return ticket;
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
  getAnalyticsSummary,
  getAdminSettings,
  clearAdminAuthCookie,
  createAdminToken,
  createNotificationCampaign,
  ensureAdminConfig,
  getAdminTokenFromRequest,
  getDashboardMetrics,
  getRecentActivity,
  getNotificationById,
  getSupportTicketById,
  getSupportTickets,
  listAdminHistory,
  listNotifications,
  getUserDetails,
  getUsersList,
  replyToSupportTicket,
  saveAdminNotes,
  setAdminAuthCookie,
  resetAdminSettings,
  updateAdminSettings,
  updateSupportTicket,
  updateUserStatus,
  validateAdminCredentials,
  verifyAdminToken,
};
