const admin = require("firebase-admin");
const { sendEmail, replacePlaceholders } = require("../utils/mailer");

const MAX_RETRIES = 3;
let isProcessing = false;

async function processEmailQueue(db) {
    if (isProcessing) {
        console.log("[Queue] Already processing, skipping this tick.");
        return { processed: 0, failed: 0, skipped: true };
    }
    isProcessing = true;

    try {
        // Check work hours (stealth mode)
        const settingsDoc = await db.collection("settings").doc("system").get();
        const settings = settingsDoc.exists ? settingsDoc.data() : {};

        if (settings.stealthMode !== false) {
            const pkhour = new Date().getUTCHours() + 5;
            const normalized = pkhour >= 24 ? pkhour - 24 : pkhour;
            const workStart = parseInt((settings.workHours?.start || "10:00").split(":")[0]);
            const workEnd = parseInt((settings.workHours?.end || "21:00").split(":")[0]);
            if (normalized < workStart || normalized >= workEnd) {
                console.log(`[Queue] Outside work hours (${normalized}h PKT). Skipping.`);
                return { processed: 0, failed: 0 };
            }
        }

        const queueSnap = await db
            .collection("email_queue")
            .where("status", "==", "pending")
            .where("retryAttempt", "<", MAX_RETRIES)
            .orderBy("scheduledAt")
            .limit(30)
            .get();

        if (queueSnap.empty) {
            return { processed: 0, failed: 0 };
        }

        console.log(`[Queue] Processing ${queueSnap.size} pending emails...`);
        let processed = 0;
        let failed = 0;

        for (const qDoc of queueSnap.docs) {
            const item = qDoc.data();
            try {
                // Get contact
                const contactsSnap = await db
                    .collection("contacts")
                    .where("email", "==", item.contactEmail)
                    .where("status", "==", "active")
                    .limit(1)
                    .get();

                if (contactsSnap.empty) {
                    await qDoc.ref.update({ status: "failed", error: "Contact not found or inactive" });
                    failed++;
                    continue;
                }

                const contact = contactsSnap.docs[0].data();

                // Get campaign
                const campDoc = await db.collection("campaigns").doc(item.campaignId).get();
                if (!campDoc.exists || !campDoc.data().active) {
                    await qDoc.ref.update({ status: "failed", error: "Campaign not found or inactive" });
                    failed++;
                    continue;
                }

                const campaign = campDoc.data();
                const html = replacePlaceholders(campaign.content, contact);
                const subject = replacePlaceholders(
                    campaign.subject || campaign.title || "Important Update",
                    contact
                );

                await sendEmail({ to: contact.email, subject, html });

                // Mark sent
                await qDoc.ref.update({
                    status: "sent",
                    sentAt: admin.firestore.FieldValue.serverTimestamp(),
                });

                // Log
                await db.collection("email_logs").add({
                    contactEmail: contact.email,
                    campaignId: item.campaignId,
                    campaignTitle: campaign.title,
                    campaignCategory: campaign.category,
                    status: "sent",
                    retryAttempt: item.retryAttempt || 0,
                    opened: false,
                    clicked: false,
                    sentAt: admin.firestore.FieldValue.serverTimestamp(),
                });

                // Update contact
                const contactRef = contactsSnap.docs[0].ref;
                await contactRef.update({
                    followUpCount: admin.firestore.FieldValue.increment(1),
                    lastInteraction: admin.firestore.FieldValue.serverTimestamp(),
                    history: admin.firestore.FieldValue.arrayUnion({
                        type: "email_sent",
                        campaignId: item.campaignId,
                        campaignTitle: campaign.title,
                        timestamp: new Date().toISOString(),
                    }),
                });

                processed++;
                console.log(`  ✅ Sent to ${contact.email}`);

                // Random delay between sends (stealth)
                const minMs = (settings.safety?.minDelaySeconds || 30) * 1000;
                const maxMs = (settings.safety?.maxDelaySeconds || 120) * 1000;
                const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
                await new Promise((r) => setTimeout(r, Math.min(delay, 3000))); // cap at 3s per tick
            } catch (err) {
                console.error(`  ❌ Failed for ${item.contactEmail}:`, err.message);
                const retry = (item.retryAttempt || 0) + 1;
                await qDoc.ref.update({
                    status: retry >= MAX_RETRIES ? "failed" : "pending",
                    retryAttempt: retry,
                    error: err.message,
                });
                await db.collection("email_logs").add({
                    contactEmail: item.contactEmail,
                    campaignId: item.campaignId,
                    status: retry >= MAX_RETRIES ? "failed" : "pending",
                    retryAttempt: retry,
                    error: err.message,
                    sentAt: admin.firestore.FieldValue.serverTimestamp(),
                });
                failed++;
            }
        }

        console.log(`[Queue] Done: ${processed} sent, ${failed} failed`);
        return { processed, failed };
    } finally {
        isProcessing = false;
    }
}

module.exports = { processEmailQueue };
