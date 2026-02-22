const mongoose = require('mongoose');

const discoveryLeadSchema = new mongoose.Schema({
    businessName: {
        type: String,
        required: true
    },
    industry: {
        type: String
    },
    contactName: {
        type: String
    },
    location: {
        type: String
    },
    category: {
        type: String
    },
    yearsActive: {
        type: String
    },
    website: {
        type: String
    },
    phone: {
        type: String
    },
    email: {
        type: String
    },
    instagram: {
        type: String
    },
    rating: {
        type: String
    },
    // Audit Findings from AI
    auditSummary: {
        type: String
    },
    technicalScores: {
        website: Number,
        mobile: Number,
        seo: Number,
        security: Number,
        conversion: Number
    },
    topProblems: [String],
    mistakesFound: [{
        area: String,
        mistake: String,
        severity: String
    }],
    expertSolutions: [{
        problem: String,
        solution: String,
        estimatedRoi: String
    }],
    salesPitch: {
        subject: String,
        message: String,
        keyHook: String
    },
    reportPath: {
        type: String // Path to generated HTML report
    },
    pdfPath: {
        type: String // Path to generated PDF report
    },
    sessionId: {
        type: String // To track current search session
    },
    status: {
        type: String,
        enum: ['discovered', 'audited', 'outreached', 'interested', 'ignored'],
        default: 'discovered'
    },
    source: {
        type: String,
        default: 'google_maps'
    },
    discoveredAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model('DiscoveryLead', discoveryLeadSchema);
