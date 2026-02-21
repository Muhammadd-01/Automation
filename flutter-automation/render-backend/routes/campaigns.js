const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { requireAuth } = require("../middleware/auth");
const db = admin.firestore();

router.get("/", requireAuth, async (req, res) => {
    try {
        const snap = await db.collection("campaigns").orderBy("sequenceDay").get();
        res.json(snap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.()?.toISOString() })));
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
