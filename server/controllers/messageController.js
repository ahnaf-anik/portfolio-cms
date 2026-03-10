const ContactMessage = require('../models/ContactMessage');
const { logAdminActivity } = require('../utils/activityLogger');

exports.getMessages = async (req, res) => {
    try {
        const { search, filter, page = 1, limit = 20 } = req.query;
        let query = {};

        if (filter === 'unread') {
            query.read = false;
        } else if (filter === 'read') {
            query.read = true;
        }

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { subject: { $regex: search, $options: 'i' } }
            ];
        }

        const skip = (page - 1) * limit;
        const messages = await ContactMessage.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit, 10));

        const total = await ContactMessage.countDocuments(query);

        res.json({
            messages,
            total,
            page: parseInt(page, 10),
            pages: Math.ceil(total / limit)
        });
    } catch (err) {
        console.error('Get messages error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const { read } = req.body;
        const message = await ContactMessage.findByIdAndUpdate(id, { read }, { new: true });
        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        await logAdminActivity(req, {
            actionType: read ? 'message_marked_read' : 'message_marked_unread',
            entityType: 'message',
            entityId: message._id,
            message: read ? `Message marked read: ${message.subject || 'No subject'}` : `Message marked unread: ${message.subject || 'No subject'}`
        });

        res.json(message);
    } catch (err) {
        console.error('Mark as read error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await ContactMessage.findByIdAndDelete(id);

        await logAdminActivity(req, {
            actionType: 'message_deleted',
            entityType: 'message',
            entityId: deleted ? deleted._id : id,
            message: `Message deleted: ${(deleted && deleted.subject) || 'No subject'}`
        });

        res.json({ message: 'Message deleted' });
    } catch (err) {
        console.error('Delete message error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
