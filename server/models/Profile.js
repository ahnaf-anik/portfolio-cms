const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema({
    name: String,
    headline: String,
    tagline: String,
    bio: String,
    location: String,
    email: String,
    phone: String,
    linkedin: String,
    github: String,
    facebook: String,
    cvUrl: String,
    profileImage: String, // URL or path to profile image
}, { timestamps: true });

module.exports = mongoose.model('Profile', profileSchema);
