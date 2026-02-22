const mongoose = require('mongoose');

const whatsappContactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    phoneNumber: {
        type: String,
        required: true,
        unique: true, // E.164 format: +923128538773
    },
    countryCode: {
        type: String,
        required: true, // e.g., '+92', '+1', '+44'
    },
    businessName: {
        type: String, // Optional business name
    },
    category: {
        type: String, // e.g., 'web_application', 'graphics', 'marketing'
        required: true,
    },

    // --- Safe Messaging Fields ---
    status: {
        type: String,
        enum: ['active', 'paused', 'manual', 'completed', 'blocked'],
        default: 'active'
    },
    warmupStartDate: {
        type: Date,
        default: Date.now
    },
    lastInteraction: {
        type: Date,
        default: null
    },
    replyReceived: {
        type: Boolean,
        default: false
    },
    followUpCount: {
        type: Number,
        default: 0
    },
    inRetryLoop: {
        type: Boolean,
        default: false
    },
    sentServices: [{
        type: String
    }],
    // -----------------------------

    createdAt: {
        type: Date,
        default: Date.now,
    },
    // Track sent messages history
    history: [{
        service: String,
        date: { type: Date, default: Date.now }
    }]
});

module.exports = mongoose.model('WhatsAppContact', whatsappContactSchema);
