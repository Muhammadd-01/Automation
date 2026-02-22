const mongoose = require('mongoose');

const cvWhatsAppLogSchema = new mongoose.Schema({
    recipient: { type: String, required: true },
    messageSnippet: { type: String },
    status: { type: String, enum: ['sent', 'failed'], required: true },
    error: { type: String },
    quantity: { type: Number, default: 1 },
    sentAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CvWhatsAppLog', cvWhatsAppLogSchema);
