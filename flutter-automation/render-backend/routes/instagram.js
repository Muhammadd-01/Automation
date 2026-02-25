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

// ── GET /api/instagram/logs ────────────────────────────────────────────────
router.get("/logs", requireAdmin, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const snap = await db.collection("instagram_logs")
            .orderBy("sentAt", "desc")
            .limit(limit)
            .get();
        const logs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        res.json({ logs });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ── POST /api/instagram/send-bulk ─────────────────────────────────────────
// Body: { message, category? }
// Reads credentials from channel_credentials/instagram
// Calls Instagram Graph API to send DMs to contacts in category
router.post("/send-bulk", requireAdmin, async (req, res) => {
    const { message, category } = req.body;
    if (!message) return res.status(400).json({ error: "message is required" });

    try {
        // Load Instagram credentials from Firestore
        const credDoc = await db.collection("channel_credentials").doc("instagram").get();
        if (!credDoc.exists) {
            return res.status(400).json({ error: "Instagram credentials not configured. Go to Instagram Hub → Credentials." });
        }
        const { igUserId, accessToken } = credDoc.data();
        if (!igUserId || !accessToken) {
            return res.status(400).json({ error: "Incomplete Instagram credentials (igUserId + accessToken required)" });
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
            let query = db.collection("instagram_contacts").where("status", "==", "active");
            if (category && category !== "all") {
                query = query.where("category", "==", category);
            }
            const snap = await query.get();
            contactList = snap.docs.map(d => ({ id: d.id, ...d.data(), ref: d.ref }));
        }

        if (contactList.length === 0) {
            return res.json({ sent: 0, failed: 0, message: "No active Instagram recipients found" });
        }

        let sent = 0, failed = 0;
        const errors = [];

        for (const contact of contactList) {
            const recipientId = contact.instagramId; // Must be IG user ID, not username
            if (!recipientId) {
                // Log as skipped — username-only contacts can't receive DMs via API
                failed++;
                errors.push({ username: contact.username || contact.name, error: "No instagramId (numeric ID) stored" });
                continue;
            }

            try {
                const personalised = replacePlaceholders(message, contact);

                const apiRes = await fetch(
                    `https://graph.facebook.com/v18.0/${igUserId}/messages`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${accessToken}`,
                        },
                        body: JSON.stringify({
                            recipient: { id: recipientId },
                            message: { text: personalised },
                            messaging_type: "MESSAGE_TAG",
                            tag: "ACCOUNT_UPDATE",
                        }),
                    }
                );
                const apiData = await apiRes.json();

                if (apiRes.ok) {
                    sent++;
                    await db.collection("instagram_logs").add({
                        contactId: contact.id,
                        contactName: contact.name,
                        username: contact.username,
                        instagramId: recipientId,
                        category: contact.category || "manual",
                        message: personalised,
                        status: "sent",
                        igMessageId: apiData.message_id,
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
                    const errMsg = apiData.error?.message || JSON.stringify(apiData);
                    errors.push({ username: contact.username || contact.name, error: errMsg });
                    await db.collection("instagram_logs").add({
                        contactId: contact.id,
                        contactName: contact.name,
                        username: contact.username,
                        category: contact.category || "manual",
                        status: "failed",
                        error: errMsg,
                        sentAt: admin.firestore.FieldValue.serverTimestamp(),
                    });
                }
            } catch (sendErr) {
                failed++;
                errors.push({ username: contact.username || contact.name, error: sendErr.message });
            }

            // Throttle — Instagram API: ~200 req/hour limit
            await new Promise(r => setTimeout(r, 300));
        }

        res.json({ sent, failed, total: contactList.length, errors: errors.slice(0, 10) });
    } catch (e) {
        console.error("[Instagram Bulk Error]", e.message);
        res.status(500).json({ error: e.message });
    }
});

// ── POST /api/instagram/send-single ────────────────────────────────────────
// Body: { igUserId, templateId, message }
router.post("/send-single", requireAdmin, async (req, res) => {
    const { igUserId, templateId, message } = req.body;
    if (!igUserId) return res.status(400).json({ error: "igUserId is required" });

    try {
        const credDoc = await db.collection("channel_credentials").doc("instagram").get();
        if (!credDoc.exists) return res.status(400).json({ error: "Instagram credentials not configured" });
        const { igUserId: senderIgId, accessToken } = credDoc.data();

        let finalMessage = message || "";
        if (templateId) {
            const tmplDoc = await db.collection("instagram_templates").doc(templateId).get();
            if (tmplDoc.exists) finalMessage = message || tmplDoc.data().content;
        }

        // Personalize (try to find contact data)
        let contactData = { instagramId: igUserId };
        try {
            const contactSnap = await db.collection("instagram_contacts")
                .where("instagramId", "==", igUserId)
                .limit(1)
                .get();
            if (!contactSnap.empty) {
                contactData = { id: contactSnap.docs[0].id, ...contactSnap.docs[0].data() };
            }
        } catch (err) {
            console.warn("[Instagram Single] Could not fetch contact data:", err.message);
        }

        const personalised = replacePlaceholders(finalMessage, contactData);

        const apiRes = await fetch(
            `https://graph.facebook.com/v18.0/${senderIgId}/messages`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${accessToken}`,
                },
                body: JSON.stringify({
                    recipient: { id: igUserId },
                    message: { text: personalised },
                    messaging_type: "MESSAGE_TAG",
                    tag: "ACCOUNT_UPDATE",
                }),
            }
        );
        const apiData = await apiRes.json();

        if (apiRes.ok) {
            await db.collection("instagram_logs").add({
                instagramId: igUserId,
                message: finalMessage,
                status: "sent",
                sentAt: admin.firestore.FieldValue.serverTimestamp(),
                templateId: templateId || null
            });
            res.json({ success: true, messageId: apiData.message_id });
        } else {
            res.status(apiRes.status).json({ error: apiData.error?.message || "Failed to send" });
        }
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
