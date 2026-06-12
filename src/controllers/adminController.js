const {
  getAnalyticsSummary,
  getDashboardMetrics,
  getRecentActivity,
  getSupportTicketById,
  getSupportTickets,
  getUserDetails,
  getUsersList,
  replyToSupportTicket,
  saveAdminNotes,
  updateSupportTicket,
  updateUserStatus,
} = require('../services/adminService');

exports.dashboard = async (req, res) => {
  try {
    const [metrics, recentActivity] = await Promise.all([
      getDashboardMetrics(),
      getRecentActivity(10),
    ]);

    return res.json({
      metrics,
      recentActivity,
      platformOverview: [
        { label: 'Total Users', value: metrics.totalUsers },
        { label: 'Active Users', value: metrics.activeUsers },
        { label: 'Suspended Users', value: metrics.suspendedUsers },
        { label: 'New Users This Week', value: metrics.newUsersThisWeek },
      ],
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load dashboard.' });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const data = await getUsersList(req.query);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load users.' });
  }
};

exports.analytics = async (req, res) => {
  try {
    const data = await getAnalyticsSummary();
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load analytics.' });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await getUserDetails(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load user.' });
  }
};

exports.suspendUser = async (req, res) => {
  try {
    const status = await updateUserStatus(req.params.id, 'suspended', req.admin);
    if (!status) {
      return res.status(404).json({ message: 'User not found.' });
    }
    return res.json({ message: 'User suspended successfully.', status });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to suspend user.' });
  }
};

exports.reactivateUser = async (req, res) => {
  try {
    const status = await updateUserStatus(req.params.id, 'active', req.admin);
    if (!status) {
      return res.status(404).json({ message: 'User not found.' });
    }
    return res.json({ message: 'User reactivated successfully.', status });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to reactivate user.' });
  }
};

exports.updateAdminNotes = async (req, res) => {
  try {
    const adminNotes = await saveAdminNotes(req.params.id, req.body.notes, req.admin);
    if (adminNotes === null) {
      return res.status(404).json({ message: 'User not found.' });
    }
    return res.json({ message: 'Notes saved.', adminNotes });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save notes.' });
  }
};

exports.getSupportTickets = async (req, res) => {
  try {
    const data = await getSupportTickets(req.query);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load support tickets.' });
  }
};

exports.getSupportTicketById = async (req, res) => {
  try {
    const ticket = await getSupportTicketById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Support ticket not found.' });
    }
    return res.json(ticket);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load support ticket.' });
  }
};

exports.updateSupportTicket = async (req, res) => {
  try {
    const ticket = await updateSupportTicket(req.params.id, req.body, req.admin);
    if (!ticket) {
      return res.status(404).json({ message: 'Support ticket not found.' });
    }
    return res.json({ message: 'Support ticket updated.', status: ticket.status, adminNotes: ticket.adminNotes });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update support ticket.' });
  }
};

exports.replyToSupportTicket = async (req, res) => {
  try {
    const ticket = await replyToSupportTicket(req.params.id, req.body, req.admin);
    if (!ticket) {
      return res.status(404).json({ message: 'Support ticket not found.' });
    }
    return res.json({
      message: 'Reply sent successfully.',
      status: ticket.status,
      replies: ticket.replies,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to send support reply.' });
  }
};
