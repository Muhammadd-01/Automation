const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { requireAuth } = require("../middleware/auth");
const db = admin.firestore();

// GET /api/analytics — full dashboard stats
router.get("/", requireAuth, async (req, res) => {
    try {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const [contactsSnap, logsSnap, todaySnap, weekSnap, campaignsSnap] = await Promise.all([
            db.collection("contacts").count().get(),
            db.collection("email_logs").get(),
            db.collection("email_logs").where("sentAt", ">=", todayStart).get(),
            db.collection("email_logs").where("sentAt", ">=", weekStart).get(),
            db.collection("campaigns").count().get(),
        ]);

        const logs = logsSnap.docs.map((d) => d.data());
        const sent = logs.filter((l) => l.status === "sent").length;
        const failed = logs.filter((l) => l.status === "failed").length;
        const total = sent + failed;

        // Category breakdown
        const categories = {};
        logs.forEach((l) => {
            const c = l.campaignCategory || "general";
            if (!categories[c]) categories[c] = { sent: 0, failed: 0 };
            if (l.status === "sent") categories[c].sent++;
            if (l.status === "failed") categories[c].failed++;
        });

        const recentSnap = await db.collection("email_logs").orderBy("sentAt", "desc").limit(15).get();

        res.json({
            totalContacts: contactsSnap.data().count,
            totalCampaigns: campaignsSnap.data().count,
            totalEmailsSent: sent,
            totalEmailsFailed: failed,
            successRate: total > 0 ? ((sent / total) * 100).toFixed(1) : "0.0",
            sentToday: todaySnap.size,
            sentWeek: weekSnap.size,
            categoryBreakdown: categories,
            recentActivity: recentSnap.docs.map((d) => ({ id: d.id, ...d.data(), sentAt: d.data().sentAt?.toDate?.()?.toISOString() })),
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
