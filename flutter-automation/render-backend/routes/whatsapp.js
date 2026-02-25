const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const fetch = require("node-fetch");
const { replacePlaceholders } = require("../utils/templateEngine");

const db = admin.firestore();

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

// ── GET /api/whatsapp/logs ─────────────────────────────────────────────────
router.get("/logs", requireAdmin, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const snap = await db.collection("whatsapp_logs")
            .orderBy("sentAt", "desc")
            .limit(limit)
            .get();
        const logs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        res.json({ logs });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ── POST /api/whatsapp/send-bulk ───────────────────────────────────────────
// Body: { templateName, category?, message }
// Reads credentials from channel_credentials/whatsapp
// Calls WhatsApp Business Cloud API for each contact in the category
router.post("/send-bulk", requireAdmin, async (req, res) => {
    const { templateName, category, message } = req.body;
    if (!message && !templateName) {
        return res.status(400).json({ error: "message or templateName required" });
    }

    try {
        // Load WhatsApp credentials from Firestore
        const credDoc = await db.collection("channel_credentials").doc("whatsapp").get();
        if (!credDoc.exists) {
            return res.status(400).json({ error: "WhatsApp credentials not configured. Go to WhatsApp Hub → Credentials." });
        }
        const { phoneNumberId, accessToken } = credDoc.data();
        if (!phoneNumberId || !accessToken) {
            return res.status(400).json({ error: "Incomplete WhatsApp credentials (phoneNumberId + accessToken required)" });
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
            let query = db.collection("whatsapp_contacts").where("status", "==", "active");
            if (category && category !== "all") {
                query = query.where("category", "==", category);
            }
            const snap = await query.get();
            contactList = snap.docs.map(d => ({ id: d.id, ...d.data(), ref: d.ref }));
        }

        if (contactList.length === 0) {
            return res.json({ sent: 0, failed: 0, message: "No recipients found" });
        }

        let sent = 0, failed = 0;
        const errors = [];

        for (const contact of contactList) {
            const phone = contact.phone?.toString().replace(/\D/g, ""); // strip non-digits
            if (!phone) { failed++; continue; }

            try {
                // Build message payload
                let payload;
                if (templateName) {
                    payload = {
                        messaging_product: "whatsapp",
                        to: phone,
                        type: "template",
                        template: {
                            name: templateName,
                            language: { code: "en_US" },
                            components: [{
                                type: "body",
                                parameters: [{ type: "text", text: contact.name || "there" }]
                            }]
                        }
                    };
                } else {
                    // Plain text message (only works for 24h window contacts)
                    const personalised = replacePlaceholders(message || "", contact);
                    payload = {
                        messaging_product: "whatsapp",
                        to: phone,
                        type: "text",
                        text: { body: personalised }
                    };
                }

                const apiRes = await fetch(
                    `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${accessToken}`,
                        },
                        body: JSON.stringify(payload),
                    }
                );
                const apiData = await apiRes.json();

                if (apiRes.ok) {
                    sent++;
                    await db.collection("whatsapp_logs").add({
                        contactId: contact.id,
                        contactName: contact.name,
                        phone: contact.phone,
                        category: contact.category || "manual",
                        templateName: templateName || null,
                        message: message || null,
                        status: "sent",
                        waMessageId: apiData.messages?.[0]?.id,
                        sentAt: admin.firestore.FieldValue.serverTimestamp(),
                    });

                    // Increment follow-up count if it's a Firestore contact
                    if (contact.ref) {
                        await contact.ref.update({
                            followUpCount: admin.firestore.FieldValue.increment(1),
                            lastMessageAt: admin.firestore.FieldValue.serverTimestamp(),
                        });
                    }
                } else {
                    failed++;
                    errors.push({ phone, error: apiData.error?.message });
                    await db.collection("whatsapp_logs").add({
                        contactId: contact.id,
                        contactName: contact.name,
                        phone: contact.phone,
                        category: contact.category || "manual",
                        status: "failed",
                        error: apiData.error?.message,
                        sentAt: admin.firestore.FieldValue.serverTimestamp(),
                    });
                }
            } catch (sendErr) {
                failed++;
                errors.push({ phone, error: sendErr.message });
            }

            // Rate limit — 80 msgs/second for WhatsApp API
            await new Promise(r => setTimeout(r, 50));
        }

        res.json({ sent, failed, total: contactList.length, errors: errors.slice(0, 10) });
    } catch (e) {
        console.error("[WhatsApp Bulk Error]", e.message);
        res.status(500).json({ error: e.message });
    }
});

// ── POST /api/whatsapp/send-single ──────────────────────────────────────────
// Body: { to, templateName, templateId, message }
router.post("/send-single", requireAdmin, async (req, res) => {
    const { to, templateName, templateId, message } = req.body;
    if (!to) return res.status(400).json({ error: "Recipient 'to' is required" });
    if (!message && !templateName && !templateId) {
        return res.status(400).json({ error: "message or templateName/templateId required" });
    }

    try {
        const credDoc = await db.collection("channel_credentials").doc("whatsapp").get();
        if (!credDoc.exists) return res.status(400).json({ error: "WhatsApp credentials not configured" });
        const { phoneNumberId, accessToken } = credDoc.data();

        let finalTemplateName = templateName;
        if (templateId && !finalTemplateName) {
            const tDoc = await db.collection("whatsapp_templates").doc(templateId).get();
            if (tDoc.exists) finalTemplateName = tDoc.data().title;
        }

        const phone = to.replace(/\D/g, "");
        let payload;

        if (finalTemplateName) {
            payload = {
                messaging_product: "whatsapp",
                to: phone,
                type: "template",
                template: {
                    name: finalTemplateName,
                    language: { code: "en_US" },
                    components: [{
                        type: "body",
                        parameters: [{ type: "text", text: "there" }]
                    }]
                }
            };
        } else {
            // Tries to find contact for personalization
            let contactData = { phone: to };
            try {
                const contactSnap = await db.collection("whatsapp_contacts")
                    .where("phone", "==", to)
                    .limit(1)
                    .get();
                if (!contactSnap.empty) {
                    contactData = { id: contactSnap.docs[0].id, ...contactSnap.docs[0].data() };
                }
            } catch (err) {
                console.warn("[WhatsApp Single] Could not fetch contact data:", err.message);
            }

            const personalised = replacePlaceholders(message || "", contactData);
            payload = {
                messaging_product: "whatsapp",
                to: phone,
                type: "text",
                text: { body: personalised }
            };
        }

        const apiRes = await fetch(
            `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${accessToken}`,
                },
                body: JSON.stringify(payload),
            }
        );
        const apiData = await apiRes.json();

        if (apiRes.ok) {
            await db.collection("whatsapp_logs").add({
                phone: to,
                status: "sent",
                waMessageId: apiData.messages?.[0]?.id,
                sentAt: admin.firestore.FieldValue.serverTimestamp(),
                message: message || null,
                templateName: finalTemplateName || null
            });
            res.json({ success: true, messageId: apiData.messages?.[0]?.id });
        } else {
            res.status(apiRes.status).json({ error: apiData.error?.message || "Failed to send" });
        }
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
