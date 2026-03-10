const Experience = require('../models/Experience');
const { logAdminActivity } = require('../utils/activityLogger');

exports.getExperience = async (req, res) => {
    try {
        const items = await Experience.find().sort({ createdAt: 1 });
        res.json(items);
    } catch (err) {
        console.error('Get experience error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.createExperience = async (req, res) => {
    try {
        const item = new Experience(req.body);
        await item.save();
        await logAdminActivity(req, {
            actionType: 'experience_created',
            entityType: 'experience',
            entityId: item._id,
            message: `Experience created: ${item.title || 'Untitled'}`
        });
        res.status(201).json(item);
    } catch (err) {
        console.error('Create experience error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateExperience = async (req, res) => {
    try {
        const item = await Experience.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Experience not found' });
        Object.assign(item, req.body);
        await item.save();
        await logAdminActivity(req, {
            actionType: 'experience_updated',
            entityType: 'experience',
            entityId: item._id,
            message: `Experience updated: ${item.title || 'Untitled'}`
        });
        res.json(item);
    } catch (err) {
        console.error('Update experience error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteExperience = async (req, res) => {
    try {
        const item = await Experience.findByIdAndDelete(req.params.id);
        if (!item) return res.status(404).json({ message: 'Experience not found' });

        await logAdminActivity(req, {
            actionType: 'experience_deleted',
            entityType: 'experience',
            entityId: item._id,
            message: `Experience deleted: ${item.title || 'Untitled'}`
        });

        res.json({ message: 'Experience entry deleted' });
    } catch (err) {
        console.error('Delete experience error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
