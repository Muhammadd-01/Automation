const admin = require("firebase-admin");

/**
 * Middleware: verify Firebase ID token sent in Authorization header.
 * Attaches decoded token to req.user.
 */
async function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Unauthorized — no token" });
    }
    try {
        const token = header.split("Bearer ")[1];
        req.user = await admin.auth().verifyIdToken(token);
        // Check admin claim
        if (!req.user.isAdmin) {
            return res.status(403).json({ error: "Forbidden — admin only" });
        }
        next();
    } catch (err) {
        return res.status(401).json({ error: "Invalid token" });
    }
}

module.exports = { requireAuth };
