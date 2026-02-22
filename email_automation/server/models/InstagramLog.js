const mongoose = require('mongoose');

const instagramLogSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
    },
    templateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InstagramTemplate',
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
    isBulk: {
        type: Boolean,
        default: false  // false = single/immediate, true = bulk/scheduled
    },
    error: {
        type: String,
    },
    sentAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('InstagramLog', instagramLogSchema);
