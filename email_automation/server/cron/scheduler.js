const cron = require('node-cron');
const User = require('../models/User');
const Campaign = require('../models/Campaign');
const Log = require('../models/Log');
const sendEmail = require('../config/email');

const checkAndSendEmails = async () => {
    console.log('Running scheduled email check...');

    try {
        // 1. Check for RESUMABLE messages (Unfinished 'pending' logs that are scheduled for NOW or PAST)
        const pendingLogs = await Log.find({
            status: 'pending',
            sentAt: { $lte: new Date() } // Only pick up logs scheduled for now or in the past
        }).sort({ sentAt: 1 });
        if (pendingLogs.length > 0) {
            console.log(`[Scheduler/Email] Found ${pendingLogs.length} pending logs. Resuming...`);
            for (const resumedLog of pendingLogs) {
                const user = await User.findOne({ email: resumedLog.email });
                const campaign = await Campaign.findById(resumedLog.campaignId);

                if (user && campaign) {
                    let content = campaign.content
                        .replace(/{name}/g, user.name)
                        .replace(/{category}/g, user.category)
                        .replace(/{businessName}/g, user.businessName || '')
                        .replace(/{bussiness name}/g, user.businessName || '')
                        .replace(/{business name}/g, user.businessName || '');

                    const sent = await sendEmail(user.email, campaign.title, content);
                    if (sent) {
                        resumedLog.status = 'sent';
                        resumedLog.sentAt = new Date();
                        await resumedLog.save();

                        user.followUpCount += 1;
                        user.lastInteraction = new Date();
                        user.inRetryLoop = true;
                        await user.save();
                        console.log(`[Scheduler/Email] ✅ Sent to ${user.email}`);
                    } else {
                        // AUTO-RETRY: Reschedule for 1 minute later if retries < 3
                        if ((resumedLog.retryAttempt || 0) < 3) {
                            resumedLog.status = 'pending';
                            resumedLog.retryAttempt = (resumedLog.retryAttempt || 0) + 1;
                            resumedLog.sentAt = new Date(Date.now() + 60000);
                            resumedLog.error = `Retry ${resumedLog.retryAttempt}/3 - Send failed`;
                            await resumedLog.save();
                            console.log(`[Scheduler/Email] 🔄 Rescheduling ${user.email} for retry ${resumedLog.retryAttempt}/3`);
                        } else {
                            resumedLog.status = 'failed';
                            resumedLog.error = 'Max retries (3) exceeded';
                            await resumedLog.save();
                            console.log(`[Scheduler/Email] ❌ Permanently failed for ${user.email}`);
                        }
                    }
                } else {
                    // AUTO-RETRY for missing user/campaign
                    if ((resumedLog.retryAttempt || 0) < 3) {
                        resumedLog.status = 'pending';
                        resumedLog.retryAttempt = (resumedLog.retryAttempt || 0) + 1;
                        resumedLog.sentAt = new Date(Date.now() + 60000);
                        resumedLog.error = `Retry ${resumedLog.retryAttempt}/3 - User or Campaign missing`;
                        await resumedLog.save();
                        console.log(`[Scheduler/Email] 🔄 Rescheduling for retry ${resumedLog.retryAttempt}/3`);
                    } else {
                        resumedLog.status = 'failed';
                        resumedLog.error = 'Max retries (3) exceeded - User or Campaign missing';
                        await resumedLog.save();
                        console.log(`[Scheduler/Email] ❌ Permanently failed after 3 retries`);
                    }
                }
            }
        }

        // 2. Process All Users
        const users = await User.find({
            status: 'active',
            replyReceived: false
        });
        const allCampaigns = await Campaign.find({ active: true });

        for (const user of users) {
            const startDate = new Date(user.createdAt);
            const today = new Date();
            const diffTime = Math.abs(today - startDate);
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

            // Get category-specific campaigns, or fall back to 'general' campaigns
            let userCampaigns = allCampaigns
                .filter(c => c.category === user.category)
                .sort((a, b) => a.sequenceDay - b.sequenceDay);

            // FALLBACK: If no category-specific campaigns, use 'general' campaigns
            if (userCampaigns.length === 0) {
                userCampaigns = allCampaigns
                    .filter(c => c.category === 'general')
                    .sort((a, b) => a.sequenceDay - b.sequenceDay);
            }

            for (const campaign of userCampaigns) {
                if (diffDays >= campaign.sequenceDay) {
                    const alreadySentRequest = await Log.findOne({
                        email: user.email,
                        campaignId: campaign._id,
                        status: 'sent'
                    });

                    if (!alreadySentRequest) {
                        // ATOMIC LOGGING
                        const log = await Log.create({
                            email: user.email,
                            campaignId: campaign._id,
                            status: 'pending',
                            retryAttempt: user.followUpCount,
                            sentAt: new Date()
                        });

                        let content = campaign.content
                            .replace(/{name}/g, user.name)
                            .replace(/{category}/g, user.category)
                            .replace(/{businessName}/g, user.businessName || '')
                            .replace(/{bussiness name}/g, user.businessName || '')
                            .replace(/{business name}/g, user.businessName || '');

                        console.log(`[Scheduler/Email] Sending "${campaign.title}" to ${user.email}...`);

                        try {
                            const sent = await sendEmail(user.email, campaign.title, content);
                            if (sent) {
                                log.status = 'sent';
                                log.sentAt = new Date();
                                await log.save();

                                user.lastInteraction = new Date();
                                user.followUpCount += 1;
                                user.inRetryLoop = true;
                                user.history.push({
                                    service: campaign.category,
                                    date: new Date()
                                });
                                await user.save();
                                console.log(`[Scheduler/Email] ✅ Sent to ${user.email}`);
                            } else {
                                log.status = 'failed';
                                log.error = 'Nodemailer returned false';
                                await log.save();
                            }
                        } catch (e) {
                            log.status = 'failed';
                            log.error = e.message;
                            await log.save();
                        }

                        break;
                    }
                }
            }
        }
    } catch (error) {
        console.error('Scheduler error:', error);
    }
};

const runScheduler = () => {
    // Initial Run on Boot
    checkAndSendEmails();

    // Run every minute to check for scheduled emails
    cron.schedule('* * * * *', checkAndSendEmails);
    console.log('[Scheduler/Email] Email check job scheduled (every minute)');
};

module.exports = runScheduler;
