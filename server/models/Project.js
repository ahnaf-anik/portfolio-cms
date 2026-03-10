const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    id: { type: String, unique: true, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    subtitle: String,
    tags: [String],
    coverImage: String,
    category: String,
    repoUrl: String,
    demoUrl: String,
    videoDemoUrl: String,
    analyticsLabel: String,
    status: {
        type: String,
        enum: ['draft', 'published'],
        default: 'published'
    },
    featured: {
        type: Boolean,
        default: false
    },
    results: {
        enabled: Boolean,
        title: String,
        directory: String,
    },
}, { timestamps: true });

projectSchema.index({ status: 1, featured: 1, createdAt: -1 });

module.exports = mongoose.model('Project', projectSchema);

