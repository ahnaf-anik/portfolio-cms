const mongoose = require('mongoose');

const experienceSchema = new mongoose.Schema({
    title: String,
    company: String,
    period: String,
    description: String,
}, { timestamps: true });

module.exports = mongoose.model('Experience', experienceSchema);
