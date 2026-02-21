const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { requireAuth } = require("../middleware/auth");
const { queueDay0 } = require("../jobs/dailyScheduler");
const db = admin.firestore();

// GET /api/contacts?status=&category=&search=
router.get("/", requireAuth, async (req, res) => {
    try {
        let query = db.collection("contacts");
        if (req.query.status) query = query.where("status", "==", req.query.status);
        if (req.query.category) query = query.where("category", "==", req.query.category);
        const snap = await query.orderBy("createdAt", "desc").limit(200).get();
        let contacts = snap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.()?.toISOString() }));
        if (req.query.search) {
            const s = req.query.search.toLowerCase();
            contacts = contacts.filter((c) => c.name?.toLowerCase().includes(s) || c.email?.toLowerCase().includes(s));
        }
        res.json(contacts);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/contacts — add single contact
router.post("/", requireAuth, async (req, res) => {
    try {
        const { name, email, businessName, category } = req.body;
        if (!email) return res.status(400).json({ error: "email required" });

        const existing = await db.collection("contacts").where("email", "==", email).limit(1).get();
        if (!existing.empty) return res.status(409).json({ error: "Contact already exists" });

        const ref = await db.collection("contacts").add({
            name: name || "There",
            email,
            businessName: businessName || "",
            category: category || "general",
            status: "active",
            followUpCount: 0,
            inRetryLoop: false,
            replyReceived: false,
            history: [],
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        await queueDay0(db, email, category || "general");
        res.json({ id: ref.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/contacts/:id
router.delete("/:id", requireAuth, async (req, res) => {
    try {
        const contactDoc = await db.collection("contacts").doc(req.params.id).get();
        if (!contactDoc.exists) return res.status(404).json({ error: "Not found" });
        const email = contactDoc.data().email;

        const [qSnap, lSnap] = await Promise.all([
            db.collection("email_queue").where("contactEmail", "==", email).get(),
            db.collection("email_logs").where("contactEmail", "==", email).get(),
        ]);
        const batch = db.batch();
        qSnap.docs.forEach((d) => batch.delete(d.ref));
        lSnap.docs.forEach((d) => batch.delete(d.ref));
        batch.delete(contactDoc.ref);
        await batch.commit();
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/contacts/:id/status
router.patch("/:id/status", requireAuth, async (req, res) => {
    try {
        await db.collection("contacts").doc(req.params.id).update({ status: req.body.status });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/contacts/:id/resend
router.post("/:id/resend", requireAuth, async (req, res) => {
    try {
        const doc = await db.collection("contacts").doc(req.params.id).get();
        if (!doc.exists) return res.status(404).json({ error: "Not found" });
        const { email, category } = doc.data();
        await queueDay0(db, email, category);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/contacts/count — quick stat
router.get("/count", requireAuth, async (req, res) => {
    try {
        const snap = await db.collection("contacts").count().get();
        res.json({ count: snap.data().count });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
