const cron = require('node-cron');
const moment = require('moment');
const Log = require('../models/Log');
const WhatsAppLog = require('../models/WhatsAppLog');
const InstagramLog = require('../models/InstagramLog');
const User = require('../models/User');
const WhatsAppContact = require('../models/WhatsAppContact');
const InstagramContact = require('../models/InstagramContact');
const WeeklyReport = require('../models/WeeklyReport');
const SystemSettings = require('../models/SystemSettings');

/**
 * Weekly Report Aggregator
 * Runs every Sunday at 11:59 PM
 */
const generateWeeklyReport = async () => {
    console.log('[ReportScheduler] Starting weekly report generation...');

    try {
        const settings = await SystemSettings.getSettings();
        if (!settings.weeklyReports.enabled) {
            console.log('[ReportScheduler] Weekly reports are disabled in settings.');
            return;
        }

        const endDate = moment().endOf('day').toDate();
        const startDate = moment().subtract(7, 'days').startOf('day').toDate();

        // 1. Fetch Email Stats
        const emailSent = await Log.countDocuments({ status: 'sent', sentAt: { $gte: startDate, $lte: endDate } });
        const emailFailed = await Log.countDocuments({ status: 'failed', sentAt: { $gte: startDate, $lte: endDate } });
        const emailSeen = await Log.countDocuments({ status: 'sent', seen: true, sentAt: { $gte: startDate, $lte: endDate } });

        // Replies are tracked on users who interacted in the last week
        const emailReplied = await User.countDocuments({
            replyReceived: true,
            lastInteraction: { $gte: startDate, $lte: endDate }
        });

        // 2. Fetch WhatsApp Stats
        const waSent = await WhatsAppLog.countDocuments({ status: 'sent', sentAt: { $gte: startDate, $lte: endDate } });
        const waFailed = await WhatsAppLog.countDocuments({ status: 'failed', sentAt: { $gte: startDate, $lte: endDate } });
        const waSeen = await WhatsAppLog.countDocuments({ status: 'sent', seen: true, sentAt: { $gte: startDate, $lte: endDate } });
        const waReplied = await WhatsAppContact.countDocuments({
            replyReceived: true,
            lastInteraction: { $gte: startDate, $lte: endDate }
        });

        // 3. Fetch Instagram Stats
        const igSent = await InstagramLog.countDocuments({ status: 'sent', sentAt: { $gte: startDate, $lte: endDate } });
        const igFailed = await InstagramLog.countDocuments({ status: 'failed', sentAt: { $gte: startDate, $lte: endDate } });
        const igSeen = await InstagramLog.countDocuments({ status: 'sent', seen: true, sentAt: { $gte: startDate, $lte: endDate } });
        const igReplied = await InstagramContact.countDocuments({
            replyReceived: true,
            lastInteraction: { $gte: startDate, $lte: endDate }
        });

        // Calculate Ratios
        const totalSent = emailSent + waSent + igSent;
        const totalReplied = emailReplied + waReplied + igReplied;
        const totalRatio = totalSent > 0 ? ((totalReplied / totalSent) * 100).toFixed(2) : 0;

        // Create Report
        const report = await WeeklyReport.create({
            startDate,
            endDate,
            email: {
                sent: emailSent,
                failed: emailFailed,
                replied: emailReplied,
                seen: emailSeen,
                ignored: Math.max(0, emailSent - emailReplied)
            },
            whatsapp: {
                sent: waSent,
                failed: waFailed,
                replied: waReplied,
                seen: waSeen,
                ignored: Math.max(0, waSent - waReplied)
            },
            instagram: {
                sent: igSent,
                failed: igFailed,
                replied: igReplied,
                seen: igSeen,
                ignored: Math.max(0, igSent - igReplied)
            },
            totalRatio
        });

        console.log(`[ReportScheduler] ✅ Weekly report generated: ${report._id}`);

        // TODO: Implement auto-email if recipientEmail is set
        // if (settings.weeklyReports.recipientEmail) { ... }

    } catch (error) {
        console.error('[ReportScheduler] ❌ Error generating report:', error);
    }
};

const runReportScheduler = () => {
    // Schedule for Sunday at 23:59 (11:59 PM)
    cron.schedule('59 23 * * 0', generateWeeklyReport);
    console.log('[ReportScheduler] Weekly report job scheduled (Sundays at 11:59 PM)');
};

module.exports = { runReportScheduler, generateWeeklyReport };
