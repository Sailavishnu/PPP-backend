const {
  createNotificationCampaign,
  getAnalyticsSummary,
  getAdminSettings,
  getDashboardMetrics,
  getRecentActivity,
  getNotificationById: getNotificationByIdService,
  getSupportTicketById,
  getSupportTickets,
  getUserDetails,
  getUsersList,
  listAdminHistory,
  listNotifications,
  resetAdminSettings,
  replyToSupportTicket,
  saveAdminNotes,
  updateAdminSettings,
  updateSupportTicket,
  updateUserStatus,
} = require('../services/adminService');

function getAdminContext(req) {
  return req.admin || req.user || { email: 'admin@localhost' };
}

function sendError(res) {
  return res.status(500).json({ message: 'Something went wrong.' });
}

exports.dashboard = async (req, res) => {
  try {
    const metrics = await getDashboardMetrics();
    const [recentActivity, analytics] = await Promise.all([getRecentActivity(8), getAnalyticsSummary()]);

    res.json({
      metrics,
      recentActivity,
      platformOverview: [
        { label: 'Total Users', value: metrics.totalUsers },
        { label: 'Active Users', value: metrics.activeUsers },
        { label: 'Suspended Users', value: metrics.suspendedUsers },
        { label: 'New Users This Week', value: metrics.newUsersThisWeek },
        { label: 'Monthly Growth', value: analytics.metrics.growthDelta },
      ],
    });
  } catch {
    sendError(res);
  }
};

exports.analytics = async (req, res) => {
  try {
    const summary = await getAnalyticsSummary();
    res.json(summary);
  } catch {
    sendError(res);
  }
};

exports.getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', status = '' } = req.query;
    const data = await getUsersList({
      page: Number(page) || 1,
      limit: Math.min(Number(limit) || 20, 100),
      search: String(search).trim(),
      status: String(status).trim(),
    });
    res.json(data);
  } catch {
    sendError(res);
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await getUserDetails(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json(user);
  } catch {
    sendError(res);
  }
};

exports.suspendUser = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const status = await updateUserStatus(req.params.id, 'suspended', admin);
    if (!status) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({ message: 'User suspended successfully.', status });
  } catch {
    sendError(res);
  }
};

exports.reactivateUser = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const status = await updateUserStatus(req.params.id, 'active', admin);
    if (!status) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({ message: 'User reactivated successfully.', status });
  } catch {
    sendError(res);
  }
};

exports.updateAdminNotes = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const notes = await saveAdminNotes(req.params.id, req.body.notes || '', admin);
    if (notes === null) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({ message: 'Admin notes saved successfully.', adminNotes: notes });
  } catch {
    sendError(res);
  }
};

exports.getSupportTickets = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', status = '', category = '' } = req.query;
    const data = await getSupportTickets({
      page: Number(page) || 1,
      limit: Math.min(Number(limit) || 20, 100),
      search: String(search).trim(),
      status: String(status).trim(),
      category: String(category).trim(),
    });
    res.json(data);
  } catch {
    sendError(res);
  }
};

exports.getSupportTicketById = async (req, res) => {
  try {
    const ticket = await getSupportTicketById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Support ticket not found.' });
    }
    res.json(ticket);
  } catch {
    sendError(res);
  }
};

exports.updateSupportTicket = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const ticket = await updateSupportTicket(req.params.id, req.body, admin);
    if (!ticket) {
      return res.status(404).json({ message: 'Support ticket not found.' });
    }
    res.json({ message: 'Support ticket updated successfully.' });
  } catch {
    sendError(res);
  }
};

exports.replyToSupportTicket = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const ticket = await replyToSupportTicket(req.params.id, req.body, admin);
    if (!ticket) {
      return res.status(404).json({ message: 'Support ticket not found.' });
    }
    res.json({ message: 'Reply sent successfully.' });
  } catch {
    sendError(res);
  }
};

exports.getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    const data = await listNotifications({
      page: Number(page) || 1,
      limit: Math.min(Number(limit) || 10, 100),
      search: String(search).trim(),
      status: String(status).trim(),
    });
    res.json(data);
  } catch {
    sendError(res);
  }
};

exports.getNotificationById = async (req, res) => {
  try {
    const notification = await getNotificationByIdService(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }
    res.json(notification);
  } catch {
    sendError(res);
  }
};

exports.saveNotificationDraft = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const result = await createNotificationCampaign(req.body, admin, false);
    res.status(201).json({
      message: 'Draft saved successfully.',
      notification: result.campaign,
      recipientCount: result.campaign.recipientCount,
    });
  } catch {
    sendError(res);
  }
};

exports.sendNotification = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const result = await createNotificationCampaign(req.body, admin, true);
    res.status(201).json({
      message: 'Notification sent successfully.',
      notification: result.campaign,
      sentCount: result.sentCount,
      failedCount: result.failedCount,
      recipientCount: result.campaign.recipientCount,
    });
  } catch {
    sendError(res);
  }
};

exports.getSettings = async (req, res) => {
  try {
    res.json(await getAdminSettings());
  } catch {
    sendError(res);
  }
};

exports.updateGeneralSettings = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const settings = await updateAdminSettings('general', req.body, admin);
    res.json({ message: 'General settings updated successfully.', settings });
  } catch {
    sendError(res);
  }
};

exports.updateNotificationSettings = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const settings = await updateAdminSettings('notification', req.body, admin);
    res.json({ message: 'Notification settings updated successfully.', settings });
  } catch {
    sendError(res);
  }
};

exports.updateMaintenanceSettings = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const settings = await updateAdminSettings('maintenance', req.body, admin);
    res.json({ message: 'Maintenance settings updated successfully.', settings });
  } catch {
    sendError(res);
  }
};

exports.resetSettings = async (req, res) => {
  try {
    const admin = getAdminContext(req);
    const settings = await resetAdminSettings(admin);
    res.json({ message: 'Settings reset successfully.', settings });
  } catch {
    sendError(res);
  }
};

exports.getHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', module = '' } = req.query;
    const data = await listAdminHistory({
      page: Number(page) || 1,
      limit: Math.min(Number(limit) || 20, 100),
      search: String(search).trim(),
      module: String(module).trim(),
    });
    res.json(data);
  } catch {
    sendError(res);
  }
};
