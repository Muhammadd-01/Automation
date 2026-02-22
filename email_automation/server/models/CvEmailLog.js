
const mongoose = require('mongoose');

const cvEmailLogSchema = new mongoose.Schema({
    sender: { type: String, required: true },
    recipient: { type: String, required: true },
    subject: { type: String, required: true },
    status: { type: String, enum: ['sent', 'failed'], required: true },
    error: { type: String },
    quantity: { type: Number, default: 1 },
    sentAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CvEmailLog', cvEmailLogSchema);
