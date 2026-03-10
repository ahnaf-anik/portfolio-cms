const Notification = require('../models/Notification');

const createNotification = async ({ type, title, message, entityType = '', entityId = '' }) => {
    try {
        return await Notification.create({
            type,
            title: String(title || '').trim() || 'Notification',
            message: String(message || '').trim() || 'New notification',
            entityType: String(entityType || '').trim(),
            entityId: String(entityId || '').trim()
        });
    } catch (err) {
        console.error('Create notification error', err);
        return null;
    }
};

module.exports = { createNotification };
