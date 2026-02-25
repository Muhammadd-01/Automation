const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");
const { replacePlaceholders } = require("../utils/templateEngine");

const db = admin.firestore();

// Debug Health Check
router.get("/health", (req, res) => res.json({ status: "email-router-loaded", timestamp: new Date().toISOString() }));

// ── Auth middleware ────────────────────────────────────────────────────────
async function requireAdmin(req, res, next) {
    try {
        const authHeader = req.headers.authorization || "";
        const token = authHeader.replace("Bearer ", "");
        if (!token) return res.status(401).json({ error: "Missing token" });
        const decoded = await admin.auth().verifyIdToken(token);
        if (!decoded.isAdmin) return res.status(403).json({ error: "Admin only" });
        req.uid = decoded.uid;
        next();
    } catch (e) {
        res.status(401).json({ error: "Invalid token" });
    }
}

// ── Build transporter from Firestore credentials ───────────────────────────
async function getTransporter() {
    const credDoc = await db.collection("channel_credentials").doc("email").get();
    if (!credDoc.exists) throw new Error("Email credentials not configured. Go to Email Hub → Credentials.");

    const creds = credDoc.data();
    const { senderEmail, appPassword, smtpHost, smtpPort } = creds;

    if (!senderEmail || !appPassword) {
        throw new Error("senderEmail and appPassword are required in Email Hub credentials.");
    }

    return nodemailer.createTransport({
        host: smtpHost || "smtp.gmail.com",
        port: parseInt(smtpPort || "587"),
        secure: false,
        auth: {
            user: senderEmail,
            pass: appPassword,
        },
    });
}

// ── GET /api/email/logs ────────────────────────────────────────────────────
router.get("/logs", requireAdmin, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const snap = await db.collection("email_logs")
            .orderBy("sentAt", "desc")
            .limit(limit)
            .get();
        const logs = snap.docs.map(d => ({
            id: d.id,
            ...d.data(),
            sentAt: d.data().sentAt?.toDate?.()?.toISOString(),
        }));
        res.json({ logs });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ── GET /api/email/credentials ─────────────────────────────────────────────
router.get("/credentials", requireAdmin, async (req, res) => {
    try {
        const doc = await db.collection("channel_credentials").doc("email").get();
        if (!doc.exists) return res.json({ exists: false });
        const { senderEmail, businessName, smtpHost, smtpPort } = doc.data();
        res.json({ exists: true, senderEmail, businessName, smtpHost, smtpPort });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ── POST /api/email/test ───────────────────────────────────────────────────
router.post("/test", requireAdmin, async (req, res) => {
    try {
        const transporter = await getTransporter();
        const credDoc = await db.collection("channel_credentials").doc("email").get();
        const { senderEmail, businessName } = credDoc.data();

        await transporter.sendMail({
            from: `"${businessName || "AutoSuite"}" <${senderEmail}>`,
            to: req.body.testEmail || senderEmail,
            subject: "✅ Email Hub Test — AutoSuite",
            html: `<p>This is a test email from your <strong>Email Hub</strong>. Your SMTP credentials are working correctly!</p>`,
        });

        res.json({ success: true, message: "Test email sent successfully!" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ── POST /api/email/send-bulk ──────────────────────────────────────────────
// Body: { templateId?, subject?, htmlBody?, category?, testMode }
router.post("/send-bulk", requireAdmin, async (req, res) => {
    const { templateId, subject, htmlBody, category, testMode } = req.body;

    if (!subject && !templateId) {
        return res.status(400).json({ error: "Provide either a templateId or a subject + htmlBody" });
    }

    try {
        const credDoc = await db.collection("channel_credentials").doc("email").get();
        if (!credDoc.exists) {
            return res.status(400).json({ error: "Email credentials not configured. Go to Email Hub → Credentials." });
        }
        const { senderEmail, businessName } = credDoc.data();

        // Load template if templateId provided
        let emailSubject = subject || "";
        let emailBody = htmlBody || "";
        if (templateId) {
            const tmplDoc = await db.collection("email_templates").doc(templateId).get();
            if (!tmplDoc.exists) return res.status(404).json({ error: "Template not found" });
            const tmpl = tmplDoc.data();
            emailSubject = subject || tmpl.subject || tmpl.title;
            emailBody = htmlBody || tmpl.content;
        }

        let contactList = [];
        const { recipients } = req.body;

        if (recipients && Array.isArray(recipients) && recipients.length > 0) {
            // Use direct recipients list (from file upload or manual input)
            contactList = recipients.map(r => ({
                id: null, // no firestore id
                ...r
            }));
        } else {
            // Fetch contacts from Firestore
            let query = db.collection("contacts").where("status", "==", "active");
            if (category && category !== "all") {
                query = query.where("category", "==", category);
            }
            const snap = await query.get();
            contactList = snap.docs.map(d => ({ id: d.id, ...d.data(), ref: d.ref }));
        }

        if (contactList.length === 0) {
            return res.json({ sent: 0, failed: 0, message: "No recipients found" });
        }

        const transporter = await getTransporter();
        let sent = 0, failed = 0;
        const errors = [];

        for (const contact of contactList) {
            const to = contact.email;
            if (!to) { failed++; continue; }

            try {
                // Personalise
                const personalBody = replacePlaceholders(emailBody, { ...contact, businessName: contact.businessName || businessName });
                const personalSubject = replacePlaceholders(emailSubject, contact);

                if (!testMode) {
                    await transporter.sendMail({
                        from: `"${businessName || "AutoSuite"}" <${senderEmail}>`,
                        to,
                        subject: personalSubject,
                        html: personalBody,
                    });
                }

                sent++;
                await db.collection("email_logs").add({
                    contactId: contact.id,
                    contactName: contact.name,
                    contactEmail: to,
                    category: contact.category || "manual",
                    subject: personalSubject,
                    templateId: templateId || null,
                    status: testMode ? "test" : "sent",
                    sentAt: admin.firestore.FieldValue.serverTimestamp(),
                });

                // Increment follow-up count if it's a Firestore contact
                if (contact.ref) {
                    await contact.ref.update({
                        followUpCount: admin.firestore.FieldValue.increment(1),
                        lastEmailAt: admin.firestore.FieldValue.serverTimestamp(),
                    });
                }

            } catch (sendErr) {
                failed++;
                errors.push({ email: to, error: sendErr.message });
                await db.collection("email_logs").add({
                    contactId: contact.id,
                    contactEmail: to,
                    status: "failed",
                    error: sendErr.message,
                    sentAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            }

            // Throttle: ~2 emails/sec to stay within Gmail limits
            await new Promise(r => setTimeout(r, 500));
        }

        res.json({
            sent,
            failed,
            total: contactList.length,
            testMode: !!testMode,
            errors: errors.slice(0, 10),
        });
    } catch (e) {
        console.error("[Email Bulk Error]", e.message);
        res.status(500).json({ error: e.message });
    }
});

// ── POST /api/email/send-single ───────────────────────────────────────────
// Body: { to, templateId, subject, content }
router.post("/send-single", requireAdmin, async (req, res) => {
    const { to, templateId, subject, content } = req.body;
    if (!to) return res.status(400).json({ error: "Recipient 'to' is required" });

    try {
        const credDoc = await db.collection("channel_credentials").doc("email").get();
        if (!credDoc.exists) return res.status(400).json({ error: "Email credentials not configured" });
        const { senderEmail, businessName } = credDoc.data();

        let emailSubject = subject || "";
        let emailBody = content || "";

        if (templateId) {
            const tmplDoc = await db.collection("email_templates").doc(templateId).get();
            if (tmplDoc.exists) {
                const tmpl = tmplDoc.data();
                emailSubject = subject || tmpl.subject || tmpl.title;
                emailBody = content || tmpl.content;
            }
        }

        // Personalize (try to find contact data)
        let contactData = { email: to };
        try {
            const contactSnap = await db.collection("contacts").where("email", "==", to).limit(1).get();
            if (!contactSnap.empty) {
                contactData = { id: contactSnap.docs[0].id, ...contactSnap.docs[0].data() };
            }
        } catch (err) {
            console.warn("[Email Single] Could not fetch contact data for personalization:", err.message);
        }

        const transporter = await getTransporter();
        const personalSubject = replacePlaceholders(emailSubject, contactData);
        const personalBody = replacePlaceholders(emailBody, { ...contactData, businessName: contactData.businessName || businessName });

        await transporter.sendMail({
            from: `"${businessName || "AutoSuite"}" <${senderEmail}>`,
            to,
            subject: personalSubject,
            html: personalBody,
        });

        await db.collection("email_logs").add({
            contactEmail: to,
            contactName: contactData.name || null,
            subject: personalSubject,
            status: "sent",
            sentAt: admin.firestore.FieldValue.serverTimestamp(),
            templateId: templateId || null
        });

        res.json({ success: true, message: "Email sent successfully" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
