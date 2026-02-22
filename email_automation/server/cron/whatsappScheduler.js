const cron = require('node-cron');
const WhatsAppContact = require('../models/WhatsAppContact');
const WhatsAppTemplate = require('../models/WhatsAppTemplate');
const WhatsAppLog = require('../models/WhatsAppLog');
const { sendWhatsAppMessage } = require('../config/whatsapp');
const QueueEngine = require('../services/QueueEngine');

/**
 * ⚠️ SAFE SCHEDULER: 'The Human Engine'
 * Runs frequently but only sends ONE message if safety rules permit.
 */
const processWhatsAppQueue = async () => {
    console.log('[SafeQueue/WA] Running WhatsApp scheduled check...');

    try {
        // 1. FIRST: Check for RESUMABLE messages (pending logs that are due NOW or PAST)
        // These have PRIORITY - no safety check needed since they were already scheduled
        // ONLY process BULK messages - single messages are sent immediately without scheduling
        const resumedLog = await WhatsAppLog.findOne({
            status: 'pending',
            isBulk: true,  // Only pick up bulk uploads, not single sends
            sentAt: { $lte: new Date() }
        }).sort({ sentAt: 1 });

        if (resumedLog) {
            console.log(`[SafeQueue/WA] Found pending log for ${resumedLog.phoneNumber} scheduled at ${resumedLog.sentAt}. Sending now...`);
            const contact = await WhatsAppContact.findOne({ phoneNumber: resumedLog.phoneNumber });
            const template = await WhatsAppTemplate.findById(resumedLog.templateId);

            if (contact && template) {
                let content = template.content
                    .replace(/{{name}}/g, contact.name)
                    .replace(/{{businessName}}/g, contact.businessName || 'your business')
                    .replace(/{name}/g, contact.name)
                    .replace(/{businessName}/g, contact.businessName || 'your business')
                    .replace(/{service}/g, contact.category.replace(/_/g, ' '));

                const sent = await sendWhatsAppMessage(contact.phoneNumber, content);
                if (sent) {
                    resumedLog.status = 'sent';
                    resumedLog.sentAt = new Date();
                    await resumedLog.save();

                    contact.followUpCount += 1;
                    contact.lastInteraction = new Date();
                    contact.inRetryLoop = true;
                    await contact.save();
                    console.log(`[SafeQueue/WA] ✅ Sent scheduled message to ${contact.phoneNumber}!`);
                    return; // Done for this cycle
                } else {
                    // AUTO-RETRY: Reschedule for 1 minute later if retries < 3
                    if ((resumedLog.retryAttempt || 0) < 3) {
                        resumedLog.status = 'pending';
                        resumedLog.retryAttempt = (resumedLog.retryAttempt || 0) + 1;
                        resumedLog.sentAt = new Date(Date.now() + 60000); // 1 minute later
                        resumedLog.error = `Retry ${resumedLog.retryAttempt}/3 - Send returned false`;
                        await resumedLog.save();
                        console.log(`[SafeQueue/WA] 🔄 Rescheduling ${resumedLog.phoneNumber} for retry ${resumedLog.retryAttempt}/3 in 1 minute`);
                    } else {
                        resumedLog.status = 'failed';
                        resumedLog.error = 'Max retries (3) exceeded';
                        await resumedLog.save();
                        console.log(`[SafeQueue/WA] ❌ Permanently failed for ${resumedLog.phoneNumber} after 3 retries`);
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
                    console.log(`[SafeQueue/WA] 🔄 Rescheduling ${resumedLog.phoneNumber} for retry ${resumedLog.retryAttempt}/3`);
                } else {
                    resumedLog.status = 'failed';
                    resumedLog.error = 'Max retries (3) exceeded - Contact or Template missing';
                    await resumedLog.save();
                    console.log(`[SafeQueue/WA] ❌ Permanently failed for ${resumedLog.phoneNumber}`);
                }
            }
            return; // Don't process new candidates this cycle
        }

        // 2. THEN: Safety Check for NEW messages only
        const engine = new QueueEngine('whatsapp', WhatsAppLog, WhatsAppContact);
        const safetyCheck = await engine.isSafeToSend();

        if (!safetyCheck.safe) {
            console.log(`[SafeQueue/WA] ⏳ Delaying new messages: ${safetyCheck.reason}`);
            return;
        }

        console.log('[SafeQueue/WA] ✅ Ready for new candidates...');

        // 2. Find ONE Eligible Candidate
        const contacts = await WhatsAppContact.find({
            status: 'active',
            replyReceived: false
        }).sort({ lastInteraction: 1 });

        const allTemplates = await WhatsAppTemplate.find({ active: true });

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
                    const alreadySent = await WhatsAppLog.findOne({
                        phoneNumber: contact.phoneNumber,
                        templateId: template._id,
                        status: 'sent'
                    });

                    if (!alreadySent) {
                        const log = await WhatsAppLog.create({
                            phoneNumber: contact.phoneNumber,
                            templateId: template._id,
                            status: 'pending',
                            retryAttempt: contact.followUpCount,
                            sentAt: new Date()
                        });

                        let content = template.content
                            .replace(/{{name}}/g, contact.name)
                            .replace(/{{businessName}}/g, contact.businessName || 'your business')
                            .replace(/{name}/g, contact.name)
                            .replace(/{businessName}/g, contact.businessName || 'your business')
                            .replace(/{service}/g, contact.category.replace(/_/g, ' '));

                        console.log(`[SafeQueue/WA] Sending Template "${template.title}" (Attempt ${contact.followUpCount}) to ${contact.name}...`);

                        try {
                            const sent = await sendWhatsAppMessage(contact.phoneNumber, content);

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
                                console.log(`[SafeQueue/WA] ✅ Sent safely!`);
                            } else {
                                log.status = 'failed';
                                log.error = 'Send returned false';
                                await log.save();
                            }
                        } catch (error) {
                            log.status = 'failed';
                            log.error = error.message;
                            await log.save();
                            console.error(`[SafeQueue/WA] Send error:`, error);
                        }

                        break;
                    }
                }
            }
        }

    } catch (error) {
        console.error('[SafeQueue/WA] Error:', error);
    }
};

const runWhatsAppScheduler = () => {
    console.log('[SafeQueue/WA] WhatsApp scheduler initialized (runs every minute)');

    // Initial Run on Boot
    processWhatsAppQueue();

    // Schedule every minute
    cron.schedule('* * * * *', processWhatsAppQueue);
};

module.exports = runWhatsAppScheduler;
