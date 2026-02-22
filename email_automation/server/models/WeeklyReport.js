const mongoose = require('mongoose');

const WeeklyReportSchema = new mongoose.Schema({
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },
    email: {
        sent: { type: Number, default: 0 },
        failed: { type: Number, default: 0 },
        replied: { type: Number, default: 0 },
        ignored: { type: Number, default: 0 },
        seen: { type: Number, default: 0 }
    },
    whatsapp: {
        sent: { type: Number, default: 0 },
        failed: { type: Number, default: 0 },
        replied: { type: Number, default: 0 },
        ignored: { type: Number, default: 0 },
        seen: { type: Number, default: 0 }
    },
    instagram: {
        sent: { type: Number, default: 0 },
        failed: { type: Number, default: 0 },
        replied: { type: Number, default: 0 },
        ignored: { type: Number, default: 0 },
        seen: { type: Number, default: 0 }
    },
    totalRatio: {
        type: Number,
        default: 0
    },
    generatedAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model('WeeklyReport', WeeklyReportSchema);
