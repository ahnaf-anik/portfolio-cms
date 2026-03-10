const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
    {
        actionType: { type: String, required: true, trim: true },
        entityType: { type: String, required: true, trim: true },
        entityId: { type: String, default: '' },
        message: { type: String, required: true, trim: true },
        adminId: { type: String, default: '' },
        adminEmail: { type: String, default: '' }
    },
    { timestamps: { createdAt: true, updatedAt: false } }
);

activityLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
