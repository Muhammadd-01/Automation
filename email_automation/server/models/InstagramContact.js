const mongoose = require('mongoose');

const instagramContactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    username: {
        type: String,
        required: true,
        unique: true, // Instagram username without @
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
    // Track sent DMs history
    history: [{
        service: String,
        date: { type: Date, default: Date.now }
    }]
});

module.exports = mongoose.model('InstagramContact', instagramContactSchema);
