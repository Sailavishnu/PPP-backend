const AdminHistory = require('../models/AdminHistory');

function buildAuditEntry(action, details = {}, module = 'general') {
  return {
    timestamp: new Date().toISOString(),
    module,
    action,
    details,
  };
}

function resolveModule(action, moduleHint = 'general') {
  if (moduleHint && moduleHint !== 'general') return moduleHint;
  const upper = String(action || '').toUpperCase();
  if (upper.includes('LOGIN') || upper.includes('LOGOUT')) return 'authentication';
  if (upper.includes('USER')) return 'users';
  if (upper.includes('SUPPORT') || upper.includes('TICKET')) return 'support';
  if (upper.includes('NOTIFICATION') || upper.includes('DRAFT')) return 'notifications';
  if (upper.includes('SETTING') || upper.includes('MAINTENANCE')) return 'settings';
  return 'general';
}

function writeAuditEntry(entry) {
  console.log('[AUDIT]', JSON.stringify(entry));
}

function persistHistoryRecord(entry, details) {
  const adminEmail = details.adminEmail || details.email || 'system@ppp.local';
  const adminId = details.adminId || undefined;
  const metadata = { ...details };
  delete metadata.adminEmail;
  delete metadata.adminId;

  void AdminHistory.create({
    adminId,
    adminEmail,
    action: entry.action,
    module: entry.module,
    metadata,
  }).catch((error) => {
    console.warn('[AUDIT] Failed to persist admin history:', error.message);
  });
}

function logAdminAction(action, details = {}, moduleHint) {
  const module = resolveModule(action, moduleHint);
  const entry = buildAuditEntry(action, details, module);
  writeAuditEntry(entry);
  persistHistoryRecord(entry, details);
  return entry;
}

module.exports = { buildAuditEntry, logAdminAction, resolveModule, writeAuditEntry };
