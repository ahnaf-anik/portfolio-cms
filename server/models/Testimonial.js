const mongoose = require('mongoose');

const testimonialSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    role: { type: String, default: '', trim: true },
    company: { type: String, default: '', trim: true },
    text: { type: String, required: true, trim: true },
    avatar: { type: String, default: '' },
    published: { type: Boolean, default: true }
}, { timestamps: true });

testimonialSchema.index({ published: 1, createdAt: -1 });

module.exports = mongoose.model('Testimonial', testimonialSchema);
