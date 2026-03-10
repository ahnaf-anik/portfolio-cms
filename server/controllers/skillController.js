const Skill = require('../models/Skill');
const { logAdminActivity } = require('../utils/activityLogger');

exports.getSkills = async (req, res) => {
    try {
        const skills = await Skill.find().sort({ createdAt: 1 });
        res.json(skills);
    } catch (err) {
        console.error('Get skills error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.createSkill = async (req, res) => {
    try {
        const skill = new Skill(req.body);
        await skill.save();
        await logAdminActivity(req, {
            actionType: 'skill_created',
            entityType: 'skill',
            entityId: skill._id,
            message: `Skill created: ${skill.category || 'Untitled'}`
        });
        res.status(201).json(skill);
    } catch (err) {
        console.error('Create skill error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateSkill = async (req, res) => {
    try {
        const skill = await Skill.findById(req.params.id);
        if (!skill) return res.status(404).json({ message: 'Skill not found' });
        Object.assign(skill, req.body);
        await skill.save();
        await logAdminActivity(req, {
            actionType: 'skill_updated',
            entityType: 'skill',
            entityId: skill._id,
            message: `Skill updated: ${skill.category || 'Untitled'}`
        });
        res.json(skill);
    } catch (err) {
        console.error('Update skill error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteSkill = async (req, res) => {
    try {
        const skill = await Skill.findById(req.params.id);
        if (!skill) return res.status(404).json({ message: 'Skill not found' });

        const deleteResult = await Skill.deleteOne({ _id: req.params.id });
        if (!deleteResult || deleteResult.deletedCount !== 1) {
            throw new Error('Failed to delete skill');
        }

        await logAdminActivity(req, {
            actionType: 'skill_deleted',
            entityType: 'skill',
            entityId: skill._id,
            message: `Skill deleted: ${skill.category || 'Untitled'}`
        });

        res.json({ message: 'Skill deleted' });
    } catch (err) {
        console.error('Delete skill error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
