// Basic CSRF mitigation: for state-changing requests, enforce Origin matches CLIENT_URL.
// Allows same-site requests without Origin (e.g., curl) and in dev.
module.exports = function originCheck(req, res, next) {
  const method = req.method.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return next();

  const origin = req.headers.origin;
  const allowed = process.env.CLIENT_URL;
  if (!origin || !allowed) return next();

  if (origin !== allowed) {
    return res.status(403).json({ message: 'Invalid origin.' });
  }

  return next();
};
