const AdminSetting = require('../models/AdminSetting');

let cachedState = {
  enabled: false,
  message: 'PPP is currently under maintenance. Please check back later.',
  refreshedAt: 0,
};

async function loadMaintenanceState() {
  const record = await AdminSetting.findOne({ key: 'singleton' }).select('maintenance').lean();
  const maintenance = record?.maintenance || {};

  cachedState = {
    enabled: Boolean(maintenance.enabled),
    message: maintenance.message || cachedState.message,
    refreshedAt: Date.now(),
  };

  return cachedState;
}

module.exports = async function maintenanceMode(req, res, next) {
  const path = req.originalUrl || req.url || '';

  if (
    path.startsWith('/api/admin') ||
    path === '/api/health' ||
    path.startsWith('/api/health/') ||
    path.startsWith('/api/admin/auth')
  ) {
    return next();
  }

  const stale = Date.now() - cachedState.refreshedAt > 15_000;
  const state = stale ? await loadMaintenanceState() : cachedState;

  if (!state.enabled) {
    return next();
  }

  return res.status(503).json({
    message: state.message || 'PPP is currently under maintenance. Please check back later.',
  });
};
