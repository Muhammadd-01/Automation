const mongoose = require('mongoose');

const recruiterWhatsAppSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    phoneNumber: {
        type: String,
        required: true,
        unique: true
    },
    company: String,
    jobRole: String,
    status: {
        type: String,
        enum: ['pending', 'sent', 'failed'],
        default: 'pending'
    },
    lastSentAt: Date,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('RecruiterWhatsApp', recruiterWhatsAppSchema);
