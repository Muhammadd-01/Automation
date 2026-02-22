const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    businessName: {
        type: String, // Optional business name
    },
    category: {
        type: String, // e.g., 'software', 'graphics', 'marketing'
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    // --- Safe Messaging & Retry Fields ---
    status: {
        type: String,
        enum: ['active', 'paused', 'manual', 'completed', 'blocked'],
        default: 'active'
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
    // ------------------------------------
    // Track sent campaigns history
    history: [{
        service: String,
        date: { type: Date, default: Date.now }
    }]
});

module.exports = mongoose.model('User', userSchema);
