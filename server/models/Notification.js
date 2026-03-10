const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['new_message', 'testimonial_added', 'blog_published', 'project_updated'],
            required: true
        },
        title: { type: String, required: true, trim: true },
        message: { type: String, required: true, trim: true },
        entityType: { type: String, default: '', trim: true },
        entityId: { type: String, default: '', trim: true },
        dismissed: { type: Boolean, default: false }
    },
    { timestamps: true }
);

notificationSchema.index({ dismissed: 1, createdAt: -1 });
notificationSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
