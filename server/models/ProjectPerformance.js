const mongoose = require('mongoose');

const projectPerformanceSchema = new mongoose.Schema(
    {
        projectId: { type: String, required: true, trim: true },
        projectTitle: { type: String, default: '', trim: true },
        eventType: { type: String, enum: ['view', 'click'], required: true },
        action: { type: String, default: '', trim: true },
        page: { type: String, default: '/', trim: true },
        ip: { type: String, default: '', trim: true },
        country: { type: String, default: 'Unknown', trim: true },
        userAgent: { type: String, default: '', trim: true },
        timestamp: { type: Date, default: Date.now, index: true }
    },
    { timestamps: true }
);

projectPerformanceSchema.index({ projectId: 1, eventType: 1, timestamp: -1 });
projectPerformanceSchema.index({ eventType: 1, timestamp: -1 });
projectPerformanceSchema.index({ timestamp: -1 });

module.exports = mongoose.model('ProjectPerformance', projectPerformanceSchema);
