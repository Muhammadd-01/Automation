"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailQueueProcessor = void 0;
exports.sendEmail = sendEmail;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const nodemailer_1 = __importDefault(require("nodemailer"));
const mail_1 = __importDefault(require("@sendgrid/mail"));
const db = admin.firestore();
// Configure email transport
// Uses SendGrid if SENDGRID_API_KEY is set, otherwise SMTP
function getTransport() {
    const sgKey = functions.config().sendgrid?.api_key || process.env.SENDGRID_API_KEY;
    if (sgKey) {
        mail_1.default.setApiKey(sgKey);
        return null; // Use sgMail directly
    }
    return nodemailer_1.default.createTransport({
        host: functions.config().smtp?.host || process.env.SMTP_HOST || "smtp.gmail.com",
        port: parseInt(functions.config().smtp?.port || process.env.SMTP_PORT || "587"),
        secure: false,
        auth: {
            user: functions.config().smtp?.user || process.env.SMTP_USER,
            pass: functions.config().smtp?.pass || process.env.SMTP_PASS,
        },
    });
}
function replacePlaceholders(content, contact) {
    return content
        .replace(/\{name\}/g, contact.name || "There")
        .replace(/\{email\}/g, contact.email || "")
        .replace(/\{businessName\}/g, contact.businessName || "your company")
        .replace(/\{category\}/g, contact.category || "");
}
async function sendEmail(params) {
    const fromEmail = params.from ||
        functions.config().smtp?.from ||
        process.env.FROM_EMAIL ||
        "nexovatedigital.co@gmail.com";
    const fromName = params.fromName ||
        functions.config().smtp?.from_name ||
        process.env.FROM_NAME ||
        "Nexovate Digital";
    const sgKey = functions.config().sendgrid?.api_key || process.env.SENDGRID_API_KEY;
    if (sgKey) {
        await mail_1.default.send({
            to: params.to,
            from: { email: fromEmail, name: fromName },
            subject: params.subject,
            html: params.html,
        });
    }
    else {
        const transport = getTransport();
        await transport.sendMail({
            from: `"${fromName}" <${fromEmail}>`,
            to: params.to,
            subject: params.subject,
            html: params.html,
        });
    }
}
/**
 * Process the email queue — triggered by Pub/Sub every minute (via Cloud Scheduler)
 * or called directly as an HTTPS function for testing.
 */
exports.emailQueueProcessor = {
    // Pub/Sub triggered queue processor (scheduled every minute)
    processQueue: functions.pubsub
        .schedule("every 1 minutes")
        .onRun(async () => {
        await processEmailQueue();
    }),
    // HTTPS trigger for manual invocation / testing
    processQueueHttp: functions.https.onRequest(async (req, res) => {
        try {
            const result = await processEmailQueue();
            res.json({ success: true, ...result });
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    }),
};
async function processEmailQueue() {
    const settingsDoc = await db.collection("settings").doc("system").get();
    const settings = settingsDoc.exists ? settingsDoc.data() : {};
    // Check work hours (stealth mode)
    if (settings.stealthMode !== false) {
        const now = new Date();
        const pkhour = now.getUTCHours() + 5; // PKT offset
        const workStart = parseInt((settings.workHours?.start || "10:00").split(":")[0]);
        const workEnd = parseInt((settings.workHours?.end || "21:00").split(":")[0]);
        if (pkhour < workStart || pkhour >= workEnd) {
            functions.logger.info(`Outside work hours (${pkhour}h PKT). Skipping queue.`);
            return { processed: 0, failed: 0 };
        }
    }
    const maxRetries = 3;
    let processed = 0;
    let failed = 0;
    // Fetch pending items
    const queueSnap = await db
        .collection("email_queue")
        .where("status", "==", "pending")
        .where("retryAttempt", "<", maxRetries)
        .orderBy("scheduledAt")
        .limit(50)
        .get();
    if (queueSnap.empty) {
        functions.logger.info("No pending emails in queue.");
        return { processed: 0, failed: 0 };
    }
    for (const queueDoc of queueSnap.docs) {
        const item = queueDoc.data();
        try {
            // Get contact
            const contactsSnap = await db
                .collection("contacts")
                .where("email", "==", item.contactEmail)
                .where("status", "==", "active")
                .limit(1)
                .get();
            if (contactsSnap.empty) {
                await queueDoc.ref.update({ status: "failed", error: "Contact not found or inactive" });
                failed++;
                continue;
            }
            const contact = contactsSnap.docs[0].data();
            // Get campaign
            const campaignDoc = await db.collection("campaigns").doc(item.campaignId).get();
            if (!campaignDoc.exists) {
                await queueDoc.ref.update({ status: "failed", error: "Campaign not found" });
                failed++;
                continue;
            }
            const campaign = campaignDoc.data();
            if (!campaign.active) {
                await queueDoc.ref.update({ status: "failed", error: "Campaign inactive" });
                failed++;
                continue;
            }
            // Get template if campaign uses one
            const htmlContent = replacePlaceholders(campaign.content, contact);
            const emailSubject = replacePlaceholders(campaign.subject || campaign.title || "Important Update", contact);
            // Send email
            await sendEmail({
                to: contact.email,
                subject: emailSubject,
                html: htmlContent,
            });
            // Mark queue item as sent
            await queueDoc.ref.update({
                status: "sent",
                sentAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            // Log the sent email
            await db.collection("email_logs").add({
                contactEmail: contact.email,
                campaignId: item.campaignId,
                campaignTitle: campaign.title,
                campaignCategory: campaign.category,
                status: "sent",
                retryAttempt: item.retryAttempt || 0,
                sentAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            // Update contact's follow-up count
            await db
                .collection("contacts")
                .where("email", "==", contact.email)
                .limit(1)
                .get()
                .then((snap) => {
                if (!snap.empty) {
                    snap.docs[0].ref.update({
                        followUpCount: admin.firestore.FieldValue.increment(1),
                        lastInteraction: admin.firestore.FieldValue.serverTimestamp(),
                        history: admin.firestore.FieldValue.arrayUnion({
                            type: "email_sent",
                            campaignId: item.campaignId,
                            campaignTitle: campaign.title,
                            timestamp: new Date().toISOString(),
                        }),
                    });
                }
            });
            // Stealth random delay between sends
            const minDelay = (settings.safety?.minDelaySeconds || 60) * 1000;
            const maxDelay = (settings.safety?.maxDelaySeconds || 300) * 1000;
            const delay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
            await new Promise((resolve) => setTimeout(resolve, Math.min(delay, 5000))); // cap at 5s in functions
            processed++;
        }
        catch (err) {
            functions.logger.error(`Failed to send to ${item.contactEmail}:`, err);
            const retryAttempt = (item.retryAttempt || 0) + 1;
            await queueDoc.ref.update({
                status: retryAttempt >= maxRetries ? "failed" : "pending",
                retryAttempt,
                error: err.message,
            });
            // Log failure
            await db.collection("email_logs").add({
                contactEmail: item.contactEmail,
                campaignId: item.campaignId,
                status: retryAttempt >= maxRetries ? "failed" : "pending",
                retryAttempt,
                error: err.message,
                sentAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            failed++;
        }
    }
    functions.logger.info(`Queue processed: ${processed} sent, ${failed} failed`);
    return { processed, failed };
}
//# sourceMappingURL=queue.js.map