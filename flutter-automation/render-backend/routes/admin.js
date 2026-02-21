const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { requireAuth } = require("../middleware/auth");
const db = admin.firestore();

/**
 * POST /api/admin/set-claims
 * Sets custom claims (isAdmin, role) on a Firebase Auth user.
 * Only callable from an already-authenticated admin who exists in the admins collection.
 * This is the free-tier replacement for the Cloud Function custom claims setter.
 */
router.post("/set-claims", requireAuth, async (req, res) => {
    try {
        const { uid, role } = req.body;
        if (!uid) return res.status(400).json({ error: "uid required" });

        // Verify the target UID exists in admins collection
        const adminDoc = await db.collection("admins").doc(uid).get();
        if (!adminDoc.exists) return res.status(404).json({ error: "Admin not found in Firestore" });

        const adminRole = role || adminDoc.data().role || "admin";
        await admin.auth().setCustomUserClaims(uid, {
            isAdmin: true,
            role: adminRole,
        });

        res.json({ success: true, uid, role: adminRole });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/admin/set-my-claims
 * Allows a user who exists in admins collection to bootstrap their own claims.
 * No isAdmin check — uses Firestore to verify identity instead.
 */
router.post("/set-my-claims", async (req, res) => {
    try {
        const header = req.headers.authorization;
        if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "No token" });

        const token = header.split("Bearer ")[1];
        const decoded = await admin.auth().verifyIdToken(token);
        const uid = decoded.uid;

        // Verify this UID exists in admins collection
        const adminDoc = await db.collection("admins").doc(uid).get();
        if (!adminDoc.exists) return res.status(403).json({ error: "Not an admin" });

        const role = adminDoc.data().role || "admin";
        await admin.auth().setCustomUserClaims(uid, { isAdmin: true, role });

        res.json({ success: true, message: "Claims set. Please sign out and sign in again.", role });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/admin/list
 * Returns all admins from Firestore.
 */
router.get("/list", requireAuth, async (req, res) => {
    try {
        const snap = await db.collection("admins").orderBy("createdAt").get();
        res.json(snap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
            createdAt: d.data().createdAt?.toDate?.()?.toISOString(),
        })));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
