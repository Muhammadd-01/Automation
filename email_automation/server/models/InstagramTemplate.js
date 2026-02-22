const mongoose = require('mongoose');

const instagramTemplateSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
    },
    content: {
        type: String, // Plain text with {{variables}}
        required: true,
    },
    category: {
        type: String,
        required: true,
    },
    sequenceDay: {
        type: Number, // 0 for immediate, 1 for next day, etc.
        required: true,
    },
    active: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('InstagramTemplate', instagramTemplateSchema);
