function buildAuditEntry(action, details = {}, scope = 'admin') {
  return {
    timestamp: new Date().toISOString(),
    scope,
    action,
    details,
  };
}

function writeAuditEntry(entry) {
  console.log('[AUDIT]', JSON.stringify(entry));
}

function logAdminAction(action, details = {}) {
  const entry = buildAuditEntry(action, details, 'admin');
  writeAuditEntry(entry);
  return entry;
}

module.exports = { buildAuditEntry, logAdminAction, writeAuditEntry };
