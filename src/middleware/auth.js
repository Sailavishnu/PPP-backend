const jwt  = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
  const header = req.headers.authorization;
  const bearer = header && header.startsWith('Bearer ') ? header.split(' ')[1] : null;
  const token = req.cookies?.ppp_token || bearer;
  if (!token) return res.status(401).json({ message: 'No token. Access denied.' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    if (!req.user) return res.status(401).json({ message: 'User not found.' });
    next();
  } catch {
    return res.status(401).json({ message: 'Token expired or invalid.' });
  }
};
