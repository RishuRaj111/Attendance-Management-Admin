const { AuditLog } = require('../models');

/**
 * Log an audit event
 * @param {Object} params
 * @param {string} params.action - Action name (e.g. 'ATTENDANCE_MODIFY')
 * @param {number} params.performedBy - User ID of performer
 * @param {number} [params.targetUserId] - User ID of target (optional)
 * @param {Object|string} [params.details] - Additional details (optional)
 * @param {Object} [req] - Express request object to extract IP (optional)
 */
const logAudit = async ({ action, performedBy, targetUserId, details, req }) => {
  try {
    let detailsStr = details;
    if (typeof details === 'object') {
      detailsStr = JSON.stringify(details);
    }

    let ipParams = null;
    if (req) {
      ipParams = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    }

    await AuditLog.create({
      action,
      performed_by: performedBy,
      target_user_id: targetUserId,
      details: detailsStr,
      ip_address: ipParams
    });
  } catch (error) {
    // We don't want audit logging failure to crash the main flow, but we should log it
    console.error('Audit Logging Failed:', error);
  }
};

module.exports = logAudit;
