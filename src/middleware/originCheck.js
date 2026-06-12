const maintenanceMode = require('./maintenanceMode');

const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

module.exports = async function originCheck(req, res, next) {
  try {
    await maintenanceMode(req, res, async () => {
      if (!unsafeMethods.has(req.method)) {
        return next();
      }

      const allowedOrigin = process.env.CLIENT_URL || '';
      const origin = req.headers.origin || '';

      if (allowedOrigin && origin && origin !== allowedOrigin) {
        return res.status(403).json({ message: 'Request origin not allowed.' });
      }

      return next();
    });
  } catch {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
};
