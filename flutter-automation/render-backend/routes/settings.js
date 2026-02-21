const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { requireAuth } = require("../middleware/auth");
const db = admin.firestore();

router.get("/", requireAuth, async (req, res) => {
    try {
        const doc = await db.collection("settings").doc("system").get();
        res.json(doc.exists ? doc.data() : {});
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put("/", requireAuth, async (req, res) => {
    try {
        await db.collection("settings").doc("system").set(req.body, { merge: true });
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
