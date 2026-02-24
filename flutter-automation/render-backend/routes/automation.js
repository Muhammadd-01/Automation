const express = require('express');
const router = express.Router();
const admin = require('firebase-admin');
const {
    getWhatsAppStatus,
    getInstagramStatus,
    loginInstagram,
    logoutInstagram,
    refreshInstagramSession
} = require('../controllers/automationController');

// Basic auth check for admin
async function requireAdmin(req, res, next) {
    try {
        const authHeader = req.headers.authorization || "";
        const token = authHeader.replace("Bearer ", "");
        if (!token) return res.status(401).json({ error: "Missing token" });
        const decoded = await admin.auth().verifyIdToken(token);
        if (!decoded.isAdmin) return res.status(403).json({ error: "Admin only" });
        next();
    } catch (e) {
        res.status(401).json({ error: "Invalid token" });
    }
}

router.get('/whatsapp/status', requireAdmin, getWhatsAppStatus);
router.get('/instagram/status', requireAdmin, getInstagramStatus);
router.post('/instagram/login', requireAdmin, loginInstagram);
router.post('/instagram/logout', requireAdmin, logoutInstagram);
router.post('/instagram/refresh', requireAdmin, refreshInstagramSession);

module.exports = router;
