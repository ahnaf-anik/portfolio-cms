const mongoose = require('mongoose');

const visitorAnalyticsSchema = new mongoose.Schema(
    {
        ip: { type: String, trim: true, default: '' },
        country: { type: String, trim: true, default: 'Unknown' },
        page: { type: String, trim: true, required: true },
        projectId: { type: String, trim: true, default: '' },
        userAgent: { type: String, trim: true, default: '' },
        timestamp: { type: Date, default: Date.now, index: true }
    },
    { timestamps: true }
);

visitorAnalyticsSchema.index({ ip: 1, timestamp: -1 });
visitorAnalyticsSchema.index({ page: 1, timestamp: -1 });
visitorAnalyticsSchema.index({ projectId: 1, timestamp: -1 });
visitorAnalyticsSchema.index({ country: 1, timestamp: -1 });

module.exports = mongoose.model('VisitorAnalytics', visitorAnalyticsSchema);
