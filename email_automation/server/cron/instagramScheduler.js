const cron = require('node-cron');
const InstagramContact = require('../models/InstagramContact');
const InstagramTemplate = require('../models/InstagramTemplate');
const InstagramLog = require('../models/InstagramLog');
const { sendInstagramDM } = require('../config/instagram');
const QueueEngine = require('../services/QueueEngine');

/**
 * ⚠️ SAFE SCHEDULER: 'The Human Engine'
 * Runs frequently but only sends ONE DM if safety rules permit.
 */
const processInstagramQueue = async () => {
    console.log('[SafeQueue/IG] Running Instagram scheduled check...');

    try {
        // 1. FIRST: Check for RESUMABLE messages (pending logs that are due NOW or PAST)
        // These have PRIORITY - no safety check needed since they were already scheduled
        // ONLY process BULK messages - single messages are sent immediately without scheduling
        const resumedLog = await InstagramLog.findOne({
            status: 'pending',
            isBulk: true,  // Only pick up bulk uploads, not single sends
            sentAt: { $lte: new Date() }
        }).sort({ sentAt: 1 });

        if (resumedLog) {
            console.log(`[SafeQueue/IG] Found pending log for ${resumedLog.username} scheduled at ${resumedLog.sentAt}. Sending now...`);
            const contact = await InstagramContact.findOne({ username: resumedLog.username });
            const template = await InstagramTemplate.findById(resumedLog.templateId);

            if (contact && template) {
                let content = template.content
                    .replace(/{name}/g, contact.name)
                    .replace(/{businessName}/g, contact.businessName || 'your company')
                    .replace(/{service}/g, contact.category.replace(/_/g, ' '));

                const sent = await sendInstagramDM(contact.username, content);
                if (sent) {
                    resumedLog.status = 'sent';
                    resumedLog.sentAt = new Date();
                    await resumedLog.save();

                    contact.followUpCount += 1;
                    contact.lastInteraction = new Date();
                    contact.inRetryLoop = true;
                    await contact.save();
                    console.log(`[SafeQueue/IG] ✅ Sent scheduled DM to @${contact.username}!`);
                    return; // Done for this cycle
                } else {
                    // AUTO-RETRY: Reschedule for 1 minute later if retries < 3
                    if ((resumedLog.retryAttempt || 0) < 3) {
                        resumedLog.status = 'pending';
                        resumedLog.retryAttempt = (resumedLog.retryAttempt || 0) + 1;
                        resumedLog.sentAt = new Date(Date.now() + 60000); // 1 minute later
                        resumedLog.error = `Retry ${resumedLog.retryAttempt}/3 - Send returned false`;
                        await resumedLog.save();
                        console.log(`[SafeQueue/IG] 🔄 Rescheduling @${resumedLog.username} for retry ${resumedLog.retryAttempt}/3 in 1 minute`);
                    } else {
                        resumedLog.status = 'failed';
                        resumedLog.error = 'Max retries (3) exceeded';
                        await resumedLog.save();
                        console.log(`[SafeQueue/IG] ❌ Permanently failed for @${resumedLog.username} after 3 retries`);
                    }
                }
            } else {
                // AUTO-RETRY for missing contact/template
                if ((resumedLog.retryAttempt || 0) < 3) {
                    resumedLog.status = 'pending';
                    resumedLog.retryAttempt = (resumedLog.retryAttempt || 0) + 1;
                    resumedLog.sentAt = new Date(Date.now() + 60000);
                    resumedLog.error = `Retry ${resumedLog.retryAttempt}/3 - Contact or Template missing`;
                    await resumedLog.save();
                    console.log(`[SafeQueue/IG] 🔄 Rescheduling @${resumedLog.username} for retry ${resumedLog.retryAttempt}/3`);
                } else {
                    resumedLog.status = 'failed';
                    resumedLog.error = 'Max retries (3) exceeded - Contact or Template missing';
                    await resumedLog.save();
                    console.log(`[SafeQueue/IG] ❌ Permanently failed for @${resumedLog.username}`);
                }
            }
            return; // Don't process new candidates this cycle
        }

        // 2. THEN: Safety Check for NEW messages only
        const engine = new QueueEngine('instagram', InstagramLog, InstagramContact);
        const safetyCheck = await engine.isSafeToSend();

        if (!safetyCheck.safe) {
            console.log(`[SafeQueue/IG] ⏳ Delaying new messages: ${safetyCheck.reason}`);
            return;
        }

        console.log('[SafeQueue/IG] ✅ Ready for new candidates...');

        // 2. Find ONE Eligible Candidate
        const contacts = await InstagramContact.find({
            status: 'active',
            replyReceived: false
        }).sort({ lastInteraction: 1 });

        const allTemplates = await InstagramTemplate.find({ active: true });

        let messageSent = false;

        for (const contact of contacts) {
            if (messageSent) break;

            const startDate = new Date(contact.warmupStartDate || contact.createdAt);
            const today = new Date();
            const diffTime = Math.abs(today - startDate);
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

            // Get category-specific templates, or fall back to 'general' templates
            let contactTemplates = allTemplates
                .filter(t => t.category === contact.category)
                .sort((a, b) => a.sequenceDay - b.sequenceDay);

            // FALLBACK: If no category-specific templates, use 'general' templates
            if (contactTemplates.length === 0) {
                contactTemplates = allTemplates
                    .filter(t => t.category === 'general')
                    .sort((a, b) => a.sequenceDay - b.sequenceDay);
            }

            for (const template of contactTemplates) {
                if (diffDays >= template.sequenceDay) {
                    const alreadySent = await InstagramLog.findOne({
                        username: contact.username,
                        templateId: template._id,
                        status: 'sent'
                    });

                    if (!alreadySent) {
                        const log = await InstagramLog.create({
                            username: contact.username,
                            templateId: template._id,
                            status: 'pending',
                            retryAttempt: contact.followUpCount,
                            sentAt: new Date()
                        });

                        let content = template.content
                            .replace(/{name}/g, contact.name)
                            .replace(/{businessName}/g, contact.businessName || 'your company')
                            .replace(/{service}/g, contact.category.replace(/_/g, ' '));

                        console.log(`[SafeQueue/IG] Sending Template "${template.title}" (Attempt ${contact.followUpCount}) to @${contact.username}...`);

                        try {
                            const sent = await sendInstagramDM(contact.username, content);

                            if (sent) {
                                log.status = 'sent';
                                log.sentAt = new Date();
                                await log.save();

                                contact.lastInteraction = new Date();
                                contact.followUpCount += 1;
                                contact.inRetryLoop = true;
                                contact.history.push({
                                    service: template.category,
                                    date: new Date()
                                });
                                await contact.save();

                                messageSent = true;
                                console.log(`[SafeQueue/IG] ✅ Sent safely!`);
                            } else {
                                log.status = 'failed';
                                log.error = 'Send returned false';
                                await log.save();
                            }
                        } catch (error) {
                            log.status = 'failed';
                            log.error = error.message;
                            await log.save();
                            console.error(`[SafeQueue/IG] Send error:`, error);
                        }

                        break;
                    }
                }
            }
        }

    } catch (error) {
        console.error('[SafeQueue/IG] Error:', error);
    }
};

const runInstagramScheduler = () => {
    console.log('[SafeQueue/IG] Instagram scheduler initialized (runs every minute)');

    // Initial Run on Boot
    processInstagramQueue();

    // Schedule every minute
    cron.schedule('* * * * *', processInstagramQueue);
};

module.exports = runInstagramScheduler;
