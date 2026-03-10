const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    summary: { type: String, default: '' },
    content: { type: String, default: '' },
    status: {
        type: String,
        enum: ['draft', 'published'],
        default: 'draft'
    },
    coverImage: { type: String, default: '' }
}, { timestamps: true });

blogSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Blog', blogSchema);
