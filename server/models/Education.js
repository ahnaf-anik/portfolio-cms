const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema({
    institution: String,
    degree: String,
    period: String,
}, { timestamps: true });

module.exports = mongoose.model('Education', educationSchema);
