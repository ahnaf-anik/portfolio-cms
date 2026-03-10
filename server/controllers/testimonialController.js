const Testimonial = require('../models/Testimonial');
const { logAdminActivity } = require('../utils/activityLogger');
const { createNotification } = require('../utils/notificationService');

const normalizeTestimonial = (doc) => {
    const t = doc.toObject ? doc.toObject() : doc;
    return {
        ...t,
        published: typeof t.published === 'boolean' ? t.published : true,
        avatar: t.avatar || ''
    };
};

const parsePublishedBoolean = (value) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value === 1;
    if (typeof value === 'string') {
        const v = value.trim().toLowerCase();
        if (['true', '1', 'yes', 'on'].includes(v)) return true;
        if (['false', '0', 'no', 'off', ''].includes(v)) return false;
    }
    return Boolean(value);
};

const sanitizeInput = (payload = {}) => {
    const body = { ...payload };

    if (Object.prototype.hasOwnProperty.call(body, 'name')) {
        body.name = String(body.name || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'role')) {
        body.role = String(body.role || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'company')) {
        body.company = String(body.company || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'text')) {
        body.text = String(body.text || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'avatar')) {
        body.avatar = String(body.avatar || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'published')) {
        body.published = parsePublishedBoolean(body.published);
    }

    return body;
};

exports.getTestimonials = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limitRaw = parseInt(req.query.limit, 10) || 20;
        const limit = Math.min(Math.max(limitRaw, 1), 100);

        const query = req.admin ? {} : {
            $or: [
                { published: true },
                { published: { $exists: false } },
                { published: null }
            ]
        };

        const skip = (page - 1) * limit;

        const [total, rows] = await Promise.all([
            Testimonial.countDocuments(query),
            Testimonial.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit)
        ]);

        res.json({
            items: rows.map(normalizeTestimonial),
            page,
            total,
            pages: Math.ceil(total / limit) || 1
        });
    } catch (err) {
        console.error('Get testimonials error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.createTestimonial = async (req, res) => {
    try {
        const payload = sanitizeInput(req.body);
        if (!payload.name || !payload.text) {
            return res.status(400).json({ message: 'Name and testimonial text are required' });
        }

        const row = new Testimonial(payload);
        await row.save();
        await createNotification({
            type: 'testimonial_added',
            title: 'New Testimonial Added',
            message: `Testimonial added by ${row.name || 'Unknown'}`,
            entityType: 'testimonial',
            entityId: row._id
        });
        await logAdminActivity(req, {
            actionType: 'testimonial_created',
            entityType: 'testimonial',
            entityId: row._id,
            message: `Testimonial created: ${row.name || 'Untitled'}`
        });
        res.status(201).json(normalizeTestimonial(row));
    } catch (err) {
        console.error('Create testimonial error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateTestimonial = async (req, res) => {
    try {
        const row = await Testimonial.findById(req.params.id);
        if (!row) return res.status(404).json({ message: 'Testimonial not found' });

        Object.assign(row, sanitizeInput(req.body));

        if (!row.name || !String(row.name).trim() || !row.text || !String(row.text).trim()) {
            return res.status(400).json({ message: 'Name and testimonial text are required' });
        }

        await row.save();
        await logAdminActivity(req, {
            actionType: 'testimonial_updated',
            entityType: 'testimonial',
            entityId: row._id,
            message: `Testimonial updated: ${row.name || 'Untitled'}`
        });
        res.json(normalizeTestimonial(row));
    } catch (err) {
        console.error('Update testimonial error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteTestimonial = async (req, res) => {
    try {
        const row = await Testimonial.findById(req.params.id);
        if (!row) return res.status(404).json({ message: 'Testimonial not found' });
        await row.deleteOne();
        await logAdminActivity(req, {
            actionType: 'testimonial_deleted',
            entityType: 'testimonial',
            entityId: row._id,
            message: `Testimonial deleted: ${row.name || 'Untitled'}`
        });
        res.json({ message: 'Testimonial deleted' });
    } catch (err) {
        console.error('Delete testimonial error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
