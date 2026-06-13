const {
  clearAdminAuthCookie,
  createAdminToken,
  ensureAdminConfig,
  getAdminTokenFromRequest,
  setAdminAuthCookie,
  validateAdminCredentials,
  verifyAdminToken,
} = require('../services/adminService');
const { logAdminAction } = require('../services/auditService');

exports.login = async (req, res) => {
  try {
    ensureAdminConfig();
    const admin = await validateAdminCredentials(req.body.email, req.body.password);

    if (!admin) {
      return res.status(401).json({ message: 'Invalid email or pass' });
    }

    const token = createAdminToken(admin);
    setAdminAuthCookie(res, token);
    logAdminAction('ADMIN_LOGIN', { adminEmail: admin.email });

    return res.json({
      admin: {
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    if (error.code === 'ADMIN_CONFIG_MISSING') {
      return res.status(500).json({ message: 'Admin authentication is unavailable.' });
    }

    return res.status(500).json({ message: 'Unable to sign in.' });
  }
};

exports.logout = async (req, res) => {
  clearAdminAuthCookie(res);
  return res.json({ message: 'Logged out successfully.' });
};

exports.session = async (req, res) => {
  const token = getAdminTokenFromRequest(req);

  if (!token) {
    return res.json({ authenticated: false, admin: null });
  }

  try {
    const admin = verifyAdminToken(token);
    return res.json({
      authenticated: true,
      admin: {
        email: admin.email,
        role: admin.role,
      },
    });
  } catch {
    clearAdminAuthCookie(res);
    return res.json({ authenticated: false, admin: null });
  }
};
