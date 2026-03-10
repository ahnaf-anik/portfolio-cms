const Education = require('../models/Education');
const { logAdminActivity } = require('../utils/activityLogger');

exports.getEducation = async (req, res) => {
    try {
        const items = await Education.find().sort({ createdAt: 1 });
        res.json(items);
    } catch (err) {
        console.error('Get education error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.createEducation = async (req, res) => {
    try {
        const item = new Education(req.body);
        await item.save();
        await logAdminActivity(req, {
            actionType: 'education_created',
            entityType: 'education',
            entityId: item._id,
            message: `Education created: ${item.institution || 'Untitled'}`
        });
        res.status(201).json(item);
    } catch (err) {
        console.error('Create education error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateEducation = async (req, res) => {
    try {
        const item = await Education.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Education not found' });
        Object.assign(item, req.body);
        await item.save();
        await logAdminActivity(req, {
            actionType: 'education_updated',
            entityType: 'education',
            entityId: item._id,
            message: `Education updated: ${item.institution || 'Untitled'}`
        });
        res.json(item);
    } catch (err) {
        console.error('Update education error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteEducation = async (req, res) => {
    try {
        const item = await Education.findByIdAndDelete(req.params.id);
        if (!item) return res.status(404).json({ message: 'Education not found' });

        await logAdminActivity(req, {
            actionType: 'education_deleted',
            entityType: 'education',
            entityId: item._id,
            message: `Education deleted: ${item.institution || 'Untitled'}`
        });

        res.json({ message: 'Education entry deleted' });
    } catch (err) {
        console.error('Delete education error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
