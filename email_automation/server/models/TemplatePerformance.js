const mongoose = require('mongoose');

const templatePerformanceSchema = new mongoose.Schema({
    // Reference to the template
    templateId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: 'templateType'
    },
    templateType: {
        type: String,
        enum: ['WhatsAppTemplate', 'InstagramTemplate', 'Campaign'],
        required: true
    },

    // Performance Metrics
    sentCount: {
        type: Number,
        default: 0
    },
    deliveredCount: {
        type: Number,
        default: 0
    },
    seenCount: {
        type: Number,
        default: 0
    },
    replyCount: {
        type: Number,
        default: 0
    },
    conversionCount: {
        type: Number,
        default: 0 // Manually flagged conversions
    },

    // Calculated Rates (updated periodically)
    replyRate: {
        type: Number,
        default: 0 // (replyCount / sentCount) * 100
    },
    seenToReplyRate: {
        type: Number,
        default: 0 // (replyCount / seenCount) * 100
    },
    conversionRate: {
        type: Number,
        default: 0 // (conversionCount / replyCount) * 100
    },

    // Ranking
    rank: {
        type: String,
        enum: ['best', 'medium', 'normal', 'retired'],
        default: 'normal'
    },
    rankScore: {
        type: Number,
        default: 0 // Composite score for ranking
    },

    // A/B Testing
    abTestId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ABTest',
        default: null
    },
    abVariant: {
        type: String,
        enum: ['A', 'B', null],
        default: null
    },

    // Tracking
    lastUpdated: {
        type: Date,
        default: Date.now
    },
    retiredAt: {
        type: Date,
        default: null
    },
    retirementReason: {
        type: String,
        default: null
    }
}, { timestamps: true });

// Index for efficient lookups
templatePerformanceSchema.index({ templateId: 1, templateType: 1 }, { unique: true });
templatePerformanceSchema.index({ rank: 1 });
templatePerformanceSchema.index({ rankScore: -1 });

// Static method to get or create performance record
templatePerformanceSchema.statics.getOrCreate = async function (templateId, templateType) {
    let performance = await this.findOne({ templateId, templateType });
    if (!performance) {
        performance = await this.create({ templateId, templateType });
    }
    return performance;
};

// Method to increment a metric
templatePerformanceSchema.methods.incrementMetric = async function (metric) {
    const validMetrics = ['sentCount', 'deliveredCount', 'seenCount', 'replyCount', 'conversionCount'];
    if (!validMetrics.includes(metric)) return this;

    this[metric] += 1;
    this.lastUpdated = new Date();
    await this.recalculateRates();
    return this.save();
};

// Method to recalculate rates
templatePerformanceSchema.methods.recalculateRates = function () {
    if (this.sentCount > 0) {
        this.replyRate = (this.replyCount / this.sentCount) * 100;
    }
    if (this.seenCount > 0) {
        this.seenToReplyRate = (this.replyCount / this.seenCount) * 100;
    }
    if (this.replyCount > 0) {
        this.conversionRate = (this.conversionCount / this.replyCount) * 100;
    }

    // Calculate composite rank score
    // Weight: Reply Rate (50%) + Seen-to-Reply (30%) + Conversion (20%)
    this.rankScore = (this.replyRate * 0.5) + (this.seenToReplyRate * 0.3) + (this.conversionRate * 0.2);

    return this;
};

// Static method to update all rankings
templatePerformanceSchema.statics.updateAllRankings = async function (templateType) {
    const performances = await this.find({
        templateType,
        rank: { $ne: 'retired' }
    }).sort({ rankScore: -1 });

    const total = performances.length;
    if (total === 0) return;

    for (let i = 0; i < performances.length; i++) {
        const perf = performances[i];
        const percentile = ((total - i) / total) * 100;

        // Top 20% = best, Middle 50% = medium, Bottom 30% = normal
        if (percentile >= 80) {
            perf.rank = 'best';
        } else if (percentile >= 30) {
            perf.rank = 'medium';
        } else {
            perf.rank = 'normal';
        }

        // Auto-retire if consistently poor (< 1% reply rate after 50+ sends)
        if (perf.sentCount >= 50 && perf.replyRate < 1) {
            perf.rank = 'retired';
            perf.retiredAt = new Date();
            perf.retirementReason = 'Consistently low reply rate';
        }

        await perf.save();
    }
};

module.exports = mongoose.model('TemplatePerformance', templatePerformanceSchema);
