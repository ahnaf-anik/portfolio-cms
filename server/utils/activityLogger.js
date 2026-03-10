const ActivityLog = require('../models/ActivityLog');

exports.logAdminActivity = async (req, data = {}) => {
    try {
        const admin = req && req.admin ? req.admin : {};
        const entry = new ActivityLog({
            actionType: String(data.actionType || '').trim(),
            entityType: String(data.entityType || '').trim(),
            entityId: data.entityId ? String(data.entityId).trim() : '',
            message: String(data.message || '').trim(),
            adminId: admin.id ? String(admin.id) : '',
            adminEmail: admin.email ? String(admin.email) : ''
        });

        if (!entry.actionType || !entry.entityType || !entry.message) return;
        await entry.save();
    } catch (err) {
        console.error('Activity log write error', err);
    }
};
