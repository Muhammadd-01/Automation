const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { requireAuth } = require("../middleware/auth");
const db = admin.firestore();

router.get("/", requireAuth, async (req, res) => {
    try {
        let query = db.collection("email_logs");
        if (req.query.status) query = query.where("status", "==", req.query.status);
        const snap = await query.orderBy("sentAt", "desc").limit(100).get();
        res.json(snap.docs.map((d) => ({ id: d.id, ...d.data(), sentAt: d.data().sentAt?.toDate?.()?.toISOString() })));
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
