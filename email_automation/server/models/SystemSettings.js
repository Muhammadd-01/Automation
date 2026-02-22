const mongoose = require('mongoose');

const SystemSettingsSchema = new mongoose.Schema({
    stealthMode: {
        type: Boolean,
        default: true
    },
    workHours: {
        start: { type: String, default: '10:00' }, // 24h format
        end: { type: String, default: '21:00' }
    },
    dailyLimits: {
        whatsapp: { type: Number, default: 20 },
        instagram: { type: Number, default: 15 }
    },
    safety: {
        minDelaySeconds: { type: Number, default: 180 }, // 3 minutes
        maxDelaySeconds: { type: Number, default: 720 }, // 12 minutes
        warmupEnabled: { type: Boolean, default: true }
    },
    weeklyReports: {
        enabled: { type: Boolean, default: true },
        recipientEmail: { type: String, default: 'nexovatedigital.co@gmail.com' }
    },
    version: {
        type: Number,
        default: 1
    }
}, { timestamps: true });

// Ensure only one settings document exists
SystemSettingsSchema.statics.getSettings = async function () {
    const settings = await this.findOne();
    if (settings) return settings;
    return await this.create({});
};

module.exports = mongoose.model('SystemSettings', SystemSettingsSchema);
