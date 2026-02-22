/**
 * Template Ranker Service
 * Ranks templates based on performance metrics and auto-retires poor performers
 */

const TemplatePerformance = require('../models/TemplatePerformance');
const WhatsAppTemplate = require('../models/WhatsAppTemplate');
const InstagramTemplate = require('../models/InstagramTemplate');
const Campaign = require('../models/Campaign');

class TemplateRanker {
    /**
     * Get or create performance record for a template
     */
    static async getPerformance(templateId, templateType) {
        return TemplatePerformance.getOrCreate(templateId, templateType);
    }

    /**
     * Record a template send
     */
    static async recordSend(templateId, templateType) {
        const performance = await this.getPerformance(templateId, templateType);
        return performance.incrementMetric('sentCount');
    }

    /**
     * Record a message seen
     */
    static async recordSeen(templateId, templateType) {
        const performance = await this.getPerformance(templateId, templateType);
        return performance.incrementMetric('seenCount');
    }

    /**
     * Record a reply received
     */
    static async recordReply(templateId, templateType) {
        const performance = await this.getPerformance(templateId, templateType);
        await performance.incrementMetric('replyCount');

        // Check if rankings need update (every 10 replies)
        if (performance.replyCount % 10 === 0) {
            await TemplatePerformance.updateAllRankings(templateType);
        }

        return performance;
    }

    /**
     * Record a conversion (manual flag)
     */
    static async recordConversion(templateId, templateType) {
        const performance = await this.getPerformance(templateId, templateType);
        return performance.incrementMetric('conversionCount');
    }

    /**
     * Get best template for a service
     */
    static async getBestTemplate(service, templateType) {
        let TemplateModel;
        switch (templateType) {
            case 'WhatsAppTemplate': TemplateModel = WhatsAppTemplate; break;
            case 'InstagramTemplate': TemplateModel = InstagramTemplate; break;
            case 'Campaign': TemplateModel = Campaign; break;
        }

        // Find templates for this service
        const templates = await TemplateModel.find({
            category: service,
            active: true
        });

        if (templates.length === 0) {
            // Fallback to general templates
            return TemplateModel.findOne({
                category: 'general',
                active: true
            });
        }

        if (templates.length === 1) {
            return templates[0];
        }

        // Get performance records
        const performances = await TemplatePerformance.find({
            templateId: { $in: templates.map(t => t._id) },
            templateType,
            rank: { $ne: 'retired' }
        }).sort({ rankScore: -1 });

        // Return best performer, or first template if no performance data
        if (performances.length > 0) {
            return TemplateModel.findById(performances[0].templateId);
        }

        return templates[0];
    }

    /**
     * Get all templates with their rankings
     */
    static async getTemplatesWithRankings(templateType) {
        let TemplateModel;
        switch (templateType) {
            case 'WhatsAppTemplate': TemplateModel = WhatsAppTemplate; break;
            case 'InstagramTemplate': TemplateModel = InstagramTemplate; break;
            case 'Campaign': TemplateModel = Campaign; break;
        }

        const templates = await TemplateModel.find({ active: true });
        const performances = await TemplatePerformance.find({ templateType });

        const performanceMap = {};
        performances.forEach(p => {
            performanceMap[p.templateId.toString()] = p;
        });

        return templates.map(template => ({
            template,
            performance: performanceMap[template._id.toString()] || {
                sentCount: 0,
                replyCount: 0,
                replyRate: 0,
                rank: 'normal'
            }
        }));
    }

    /**
     * Get retired templates
     */
    static async getRetiredTemplates(templateType) {
        return TemplatePerformance.find({
            templateType,
            rank: 'retired'
        }).populate('templateId');
    }

    /**
     * Manually retire a template
     */
    static async retireTemplate(templateId, templateType, reason) {
        const performance = await this.getPerformance(templateId, templateType);
        performance.rank = 'retired';
        performance.retiredAt = new Date();
        performance.retirementReason = reason;
        return performance.save();
    }

    /**
     * Restore a retired template
     */
    static async restoreTemplate(templateId, templateType) {
        const performance = await this.getPerformance(templateId, templateType);
        performance.rank = 'normal';
        performance.retiredAt = null;
        performance.retirementReason = null;
        return performance.save();
    }

    /**
     * Get performance dashboard data
     */
    static async getDashboardData() {
        const whatsappPerformances = await TemplatePerformance.find({
            templateType: 'WhatsAppTemplate'
        }).sort({ rankScore: -1 });

        const instagramPerformances = await TemplatePerformance.find({
            templateType: 'InstagramTemplate'
        }).sort({ rankScore: -1 });

        const emailPerformances = await TemplatePerformance.find({
            templateType: 'Campaign'
        }).sort({ rankScore: -1 });

        return {
            whatsapp: {
                total: whatsappPerformances.length,
                best: whatsappPerformances.filter(p => p.rank === 'best').length,
                medium: whatsappPerformances.filter(p => p.rank === 'medium').length,
                normal: whatsappPerformances.filter(p => p.rank === 'normal').length,
                retired: whatsappPerformances.filter(p => p.rank === 'retired').length,
                topPerformers: whatsappPerformances.slice(0, 5)
            },
            instagram: {
                total: instagramPerformances.length,
                best: instagramPerformances.filter(p => p.rank === 'best').length,
                medium: instagramPerformances.filter(p => p.rank === 'medium').length,
                normal: instagramPerformances.filter(p => p.rank === 'normal').length,
                retired: instagramPerformances.filter(p => p.rank === 'retired').length,
                topPerformers: instagramPerformances.slice(0, 5)
            },
            email: {
                total: emailPerformances.length,
                best: emailPerformances.filter(p => p.rank === 'best').length,
                medium: emailPerformances.filter(p => p.rank === 'medium').length,
                normal: emailPerformances.filter(p => p.rank === 'normal').length,
                retired: emailPerformances.filter(p => p.rank === 'retired').length,
                topPerformers: emailPerformances.slice(0, 5)
            }
        };
    }
}

module.exports = TemplateRanker;
