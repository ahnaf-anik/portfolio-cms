const Profile = require('../models/Profile');
const { logAdminActivity } = require('../utils/activityLogger');

exports.getProfile = async (req, res) => {
    try {
        const profile = await Profile.findOne();
        res.json(profile);
    } catch (err) {
        console.error('Get profile error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const data = req.body;
        let profile = await Profile.findOne();
        if (!profile) {
            profile = new Profile(data);
        } else {
            Object.assign(profile, data);
        }
        await profile.save();
        await logAdminActivity(req, {
            actionType: 'profile_updated',
            entityType: 'profile',
            entityId: profile._id,
            message: 'Profile updated'
        });
        res.json(profile);
    } catch (err) {
        console.error('Update profile error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
