const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

const createNotification = async ({ user, title, message, type = 'system', relatedComplaint = null }) => {
  try {
    return await Notification.create({
      user,
      title,
      message,
      type,
      relatedComplaint,
    });
  } catch (error) {
    console.error('Notification create error:', error.message);
    return null;
  }
};

const logActivity = async ({ actor, action, entityType = 'system', entityId = null, details = '', metadata = {} }) => {
  try {
    return await ActivityLog.create({
      actor,
      action,
      entityType,
      entityId,
      details,
      metadata,
    });
  } catch (error) {
    console.error('Activity log error:', error.message);
    return null;
  }
};

const generateReferenceNumber = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `CGMS-${year}-${random}`;
};

module.exports = { createNotification, logActivity, generateReferenceNumber };
