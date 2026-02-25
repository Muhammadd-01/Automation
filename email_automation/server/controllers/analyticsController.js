const User = require('../models/User');
const Campaign = require('../models/Campaign');
const Log = require('../models/Log');
const WhatsAppContact = require('../models/WhatsAppContact');
const InstagramContact = require('../models/InstagramContact');
const WhatsAppLog = require('../models/WhatsAppLog');
const InstagramLog = require('../models/InstagramLog');
const WhatsAppTemplate = require('../models/WhatsAppTemplate');
const InstagramTemplate = require('../models/InstagramTemplate');
const CvEmailLog = require('../models/CvEmailLog');
const CvWhatsAppLog = require('../models/CvWhatsAppLog');

exports.getAnalytics = async (req, res) => {
    try {
        // Email Stats
        const totalUsers = await User.countDocuments();
        const totalEmailsSent = await Log.countDocuments({ status: 'sent' });
        const totalEmailsFailed = await Log.countDocuments({ status: 'failed' });

        // Active Templates Count (All Platforms Combined)
        const activeEmailTemplates = await Campaign.countDocuments({ active: true });
        const activeWhatsAppTemplates = await WhatsAppTemplate.countDocuments({ active: true });
        const activeInstagramTemplates = await InstagramTemplate.countDocuments({ active: true });
        const activeCampaigns = activeEmailTemplates + activeWhatsAppTemplates + activeInstagramTemplates;

        // WhatsApp Stats
        const totalWhatsAppContacts = await WhatsAppContact.countDocuments();
        const totalWhatsAppSent = await WhatsAppLog.countDocuments({ status: 'sent' });
        const totalWhatsAppFailed = await WhatsAppLog.countDocuments({ status: 'failed' });

        // Instagram Stats
        const totalInstagramContacts = await InstagramContact.countDocuments();
        const totalInstagramSent = await InstagramLog.countDocuments({ status: 'sent' });
        const totalInstagramFailed = await InstagramLog.countDocuments({ status: 'failed' });

        // Total Aggregated Contacts
        const totalContacts = totalUsers + totalWhatsAppContacts + totalInstagramContacts;

        // Aggregate Success Rate
        const totalInteractions = totalEmailsSent + totalEmailsFailed + totalWhatsAppSent + totalWhatsAppFailed + totalInstagramSent + totalInstagramFailed;
        const totalSuccess = totalEmailsSent + totalWhatsAppSent + totalInstagramSent;
        const aggregateSuccessRate = totalInteractions > 0 ? ((totalSuccess / totalInteractions) * 100).toFixed(1) : 0;

        // Category breakdown (Email)
        const categoryBreakdown = await User.aggregate([
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        // Category breakdown (WhatsApp)
        const waCategoryBreakdown = await WhatsAppContact.aggregate([
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        // Category breakdown (Instagram)
        const igCategoryBreakdown = await InstagramContact.aggregate([
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        // Recent activity (last 5 from each source, then sorted)
        const emailLogs = await Log.find().populate('campaignId', 'title category').sort({ sentAt: -1 }).limit(5).lean();
        const waLogs = await WhatsAppLog.find().populate('templateId', 'title category').sort({ sentAt: -1 }).limit(5).lean();
        const igLogs = await InstagramLog.find().populate('templateId', 'title category').sort({ sentAt: -1 }).limit(5).lean();
        const cvEmailLogs = await CvEmailLog.find().sort({ sentAt: -1 }).limit(5).lean();
        const cvWaLogs = await CvWhatsAppLog.find().sort({ sentAt: -1 }).limit(5).lean();

        // Standardize logs for UI
        const combinedActivity = [
            ...emailLogs.map(l => ({ ...l, type: 'email', recipient: l.email })),
            ...waLogs.map(l => ({ ...l, type: 'whatsapp', recipient: l.phoneNumber })),
            ...igLogs.map(l => ({ ...l, type: 'instagram', recipient: l.username })),
            ...cvEmailLogs.map(l => ({
                ...l,
                type: 'email',
                recipient: l.recipientEmail,
                templateId: { title: 'Direct CV Blast', category: 'CV outreach' }
            })),
            ...cvWaLogs.map(l => ({
                ...l,
                type: 'whatsapp',
                recipient: l.recipientPhone,
                templateId: { title: 'CV WhatsApp Blast', category: 'CV outreach' }
            }))
        ].sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt)).slice(0, 10);

        // Sent today/week calculations (AGGREGATED ALL PLATFORMS)
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);

        const [
            emailToday, waToday, igToday,
            emailWeek, waWeek, igWeek
        ] = await Promise.all([
            Log.countDocuments({ status: 'sent', sentAt: { $gte: today } }),
            WhatsAppLog.countDocuments({ status: 'sent', sentAt: { $gte: today } }),
            InstagramLog.countDocuments({ status: 'sent', sentAt: { $gte: today } }),
            Log.countDocuments({ status: 'sent', sentAt: { $gte: weekAgo } }),
            WhatsAppLog.countDocuments({ status: 'sent', sentAt: { $gte: weekAgo } }),
            InstagramLog.countDocuments({ status: 'sent', sentAt: { $gte: weekAgo } })
        ]);

        const emailsSentToday = emailToday + waToday + igToday;
        const emailsSentThisWeek = emailWeek + waWeek + igWeek;

        // CV Outreach Stats
        const cvEmailsSent = await CvEmailLog.countDocuments({ status: 'sent' });
        const cvEmailsFailed = await CvEmailLog.countDocuments({ status: 'failed' });
        const cvWhatsAppSent = await CvWhatsAppLog.countDocuments({ status: 'sent' });
        const cvWhatsAppFailed = await CvWhatsAppLog.countDocuments({ status: 'failed' });

        res.json({
            totalContacts,
            emailContacts: totalUsers,
            totalUsers,
            totalEmailsSent,
            totalEmailsFailed,
            successRate: parseFloat(aggregateSuccessRate),
            activeCampaigns,
            categoryBreakdown,
            waCategoryBreakdown,
            igCategoryBreakdown,
            recentActivity: combinedActivity,
            emailsSentToday,
            emailsSentThisWeek,
            cvOutreach: {
                emailSent: cvEmailsSent,
                emailFailed: cvEmailsFailed,
                whatsappSent: cvWhatsAppSent,
                whatsappFailed: cvWhatsAppFailed,
                totalSent: cvEmailsSent + cvWhatsAppSent
            },
            platforms: {
                whatsapp: {
                    contacts: totalWhatsAppContacts,
                    sent: totalWhatsAppSent,
                    failed: totalWhatsAppFailed,
                    inRetryLoop: await WhatsAppContact.countDocuments({ inRetryLoop: true })
                },
                instagram: {
                    contacts: totalInstagramContacts,
                    sent: totalInstagramSent,
                    failed: totalInstagramFailed,
                    inRetryLoop: await InstagramContact.countDocuments({ inRetryLoop: true })
                },
                email: {
                    contacts: totalUsers,
                    sent: totalEmailsSent,
                    failed: totalEmailsFailed,
                    inRetryLoop: await User.countDocuments({ inRetryLoop: true })
                }
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = exports;
