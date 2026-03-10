const ActivityLog = require('../models/ActivityLog');

exports.getRecentActivityLogs = async (req, res) => {
    try {
        const limitRaw = parseInt(req.query.limit, 10) || 50;
        const limit = Math.min(Math.max(limitRaw, 1), 100);

        const logs = await ActivityLog.find({}).sort({ createdAt: -1 }).limit(limit);
        res.json({ items: logs });
    } catch (err) {
        console.error('Get activity logs error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
