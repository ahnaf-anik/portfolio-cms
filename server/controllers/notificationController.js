const Notification = require('../models/Notification');

exports.getNotifications = async (req, res) => {
    try {
        const limitRaw = parseInt(req.query.limit, 10) || 10;
        const limit = Math.min(Math.max(limitRaw, 1), 100);
        const includeDismissed = String(req.query.includeDismissed || '').toLowerCase() === 'true';

        const query = includeDismissed ? {} : { dismissed: false };

        const [items, unread] = await Promise.all([
            Notification.find(query).sort({ createdAt: -1 }).limit(limit),
            Notification.countDocuments({ dismissed: false })
        ]);

        res.json({ items, unread });
    } catch (err) {
        console.error('Get notifications error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.dismissNotification = async (req, res) => {
    try {
        const item = await Notification.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Notification not found' });

        item.dismissed = true;
        await item.save();

        const unread = await Notification.countDocuments({ dismissed: false });
        res.json({ message: 'Notification dismissed', unread });
    } catch (err) {
        console.error('Dismiss notification error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
