const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
    },
    campaignId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Campaign',
    },
    status: {
        type: String,
        enum: ['sent', 'failed', 'pending'],
        required: true,
    },
    retryAttempt: {
        type: Number,
        default: 0
    },
    seen: {
        type: Boolean,
        default: false
    },
    error: {
        type: String,
    },
    sentAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Log', logSchema);
