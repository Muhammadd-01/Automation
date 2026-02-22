const mongoose = require('mongoose');

const whatsappLogSchema = new mongoose.Schema({
    phoneNumber: {
        type: String,
        required: true,
    },
    templateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'WhatsAppTemplate',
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

module.exports = mongoose.model('WhatsAppLog', whatsappLogSchema);
