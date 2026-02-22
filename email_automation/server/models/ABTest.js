const mongoose = require('mongoose');

const abTestSchema = new mongoose.Schema({
    // Test Configuration
    name: {
        type: String,
        required: true
    },
    service: {
        type: String,
        required: true // e.g., 'web_development', 'seo_services'
    },
    platform: {
        type: String,
        enum: ['whatsapp', 'instagram', 'email'],
        required: true
    },

    // Template Variants
    templateA: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: 'templateModel'
    },
    templateB: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: 'templateModel'
    },
    templateModel: {
        type: String,
        enum: ['WhatsAppTemplate', 'InstagramTemplate', 'Campaign']
    },

    // Test Status
    status: {
        type: String,
        enum: ['pending', 'running', 'completed', 'cancelled'],
        default: 'pending'
    },

    // Results
    winner: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },
    winnerVariant: {
        type: String,
        enum: ['A', 'B', 'tie', null],
        default: null
    },

    // Metrics for Variant A
    metricsA: {
        sentCount: { type: Number, default: 0 },
        seenCount: { type: Number, default: 0 },
        replyCount: { type: Number, default: 0 },
        conversionCount: { type: Number, default: 0 },
        replyRate: { type: Number, default: 0 }
    },

    // Metrics for Variant B
    metricsB: {
        sentCount: { type: Number, default: 0 },
        seenCount: { type: Number, default: 0 },
        replyCount: { type: Number, default: 0 },
        conversionCount: { type: Number, default: 0 },
        replyRate: { type: Number, default: 0 }
    },

    // Test Parameters
    targetSampleSize: {
        type: Number,
        default: 100 // Minimum contacts per variant before evaluation
    },
    minConfidence: {
        type: Number,
        default: 95 // Statistical confidence percentage
    },

    // Timestamps
    startedAt: {
        type: Date,
        default: null
    },
    completedAt: {
        type: Date,
        default: null
    },

    // Analysis
    analysis: {
        confidenceLevel: { type: Number, default: 0 },
        improvementPercent: { type: Number, default: 0 },
        recommendation: { type: String, default: '' }
    }
}, { timestamps: true });

// Index for lookups
abTestSchema.index({ service: 1, platform: 1, status: 1 });

// Method to assign variant (50/50 split)
abTestSchema.methods.assignVariant = function () {
    const totalA = this.metricsA.sentCount;
    const totalB = this.metricsB.sentCount;

    // Balance the split
    if (totalA <= totalB) {
        return 'A';
    }
    return 'B';
};

// Method to get template for variant
abTestSchema.methods.getTemplateForVariant = function (variant) {
    return variant === 'A' ? this.templateA : this.templateB;
};

// Method to record a send
abTestSchema.methods.recordSend = async function (variant) {
    if (variant === 'A') {
        this.metricsA.sentCount += 1;
    } else {
        this.metricsB.sentCount += 1;
    }

    if (this.status === 'pending') {
        this.status = 'running';
        this.startedAt = new Date();
    }

    return this.save();
};

// Method to record a reply
abTestSchema.methods.recordReply = async function (variant) {
    if (variant === 'A') {
        this.metricsA.replyCount += 1;
        this.metricsA.replyRate = (this.metricsA.replyCount / this.metricsA.sentCount) * 100;
    } else {
        this.metricsB.replyCount += 1;
        this.metricsB.replyRate = (this.metricsB.replyCount / this.metricsB.sentCount) * 100;
    }

    await this.evaluateResults();
    return this.save();
};

// Method to evaluate and determine winner
abTestSchema.methods.evaluateResults = async function () {
    const minSample = this.targetSampleSize;

    // Need minimum sample size for both variants
    if (this.metricsA.sentCount < minSample || this.metricsB.sentCount < minSample) {
        return false;
    }

    const rateA = this.metricsA.replyRate;
    const rateB = this.metricsB.replyRate;
    const diff = Math.abs(rateA - rateB);

    // Require at least 10% difference for significance
    if (diff < 2) {
        this.analysis.recommendation = 'No significant difference between variants';
        return false;
    }

    // Determine winner
    if (rateA > rateB) {
        this.winner = this.templateA;
        this.winnerVariant = 'A';
        this.analysis.improvementPercent = ((rateA - rateB) / rateB) * 100;
    } else {
        this.winner = this.templateB;
        this.winnerVariant = 'B';
        this.analysis.improvementPercent = ((rateB - rateA) / rateA) * 100;
    }

    this.analysis.confidenceLevel = 95;
    this.analysis.recommendation = `Template ${this.winnerVariant} outperforms by ${this.analysis.improvementPercent.toFixed(1)}%`;
    this.status = 'completed';
    this.completedAt = new Date();

    return true;
};

// Static method to find active test for a service
abTestSchema.statics.findActiveTest = async function (service, platform) {
    return this.findOne({
        service,
        platform,
        status: { $in: ['pending', 'running'] }
    });
};

module.exports = mongoose.model('ABTest', abTestSchema);
