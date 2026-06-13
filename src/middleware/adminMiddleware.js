const {
  clearAdminAuthCookie,
  getAdminTokenFromRequest,
  verifyAdminToken,
} = require('../services/adminService');

function authenticateAdmin(req, res, next) {
  const token = getAdminTokenFromRequest(req);

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }

  try {
    req.admin = verifyAdminToken(token);
    return next();
  } catch (error) {
    clearAdminAuthCookie(res);
    return res.status(401).json({ message: 'Unauthorized.' });
  }
}

function authorizeAdmin(req, res, next) {
  if (req.admin?.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  return next();
}

module.exports = { authenticateAdmin, authorizeAdmin };
