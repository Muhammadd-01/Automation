require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cron = require("node-cron");
const admin = require("firebase-admin");

// ── Firebase Admin Init ────────────────────────────────────────────────────
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
    : require("./serviceAccount.json");

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

// ── Express App ────────────────────────────────────────────────────────────
const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "5mb" }));

// Debug: Request Logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Import routes
const analyticsRoutes = require("./routes/analytics");
const contactsRoutes = require("./routes/contacts");
const campaignsRoutes = require("./routes/campaigns");
const logsRoutes = require("./routes/logs");
const settingsRoutes = require("./routes/settings");
const adminRoutes = require("./routes/admin");
const whatsappRoutes = require("./routes/whatsapp");
const instagramRoutes = require("./routes/instagram");
const emailRoutes = require("./routes/email");
const automationRoutes = require("./routes/automation");
const { initializeWhatsApp } = require("./config/whatsapp");
const { initializeInstagram } = require("./config/instagram");

app.use("/api/analytics", analyticsRoutes);
app.use("/api/contacts", contactsRoutes);
app.use("/api/campaigns", campaignsRoutes);
app.use("/api/logs", logsRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/whatsapp", whatsappRoutes);
app.use("/api/instagram", instagramRoutes);
app.use("/api/email", emailRoutes);
app.use("/api/automation", automationRoutes);

// ── Health check ───────────────────────────────────────────────────────────
app.get("/", (req, res) => {
    res.json({
        status: "online",
        service: "Flutter AutoSuite Backend",
        timestamp: new Date().toISOString(),
    });
});

// ── Import queue & scheduler ───────────────────────────────────────────────
const { processEmailQueue } = require("./jobs/queueProcessor");
const { runDailyScheduler } = require("./jobs/dailyScheduler");
const { sendWeeklyReport } = require("./jobs/weeklyReport");

// ── CRON JOBS ──────────────────────────────────────────────────────────────
cron.schedule("* * * * *", async () => {
    try { await processEmailQueue(db); }
    catch (err) { console.error("[Queue Processor Error]", err.message); }
});

cron.schedule("0 19 * * *", async () => {
    try { await runDailyScheduler(db); }
    catch (err) { console.error("[Daily Scheduler Error]", err.message); }
});

cron.schedule("0 3 * * 1", async () => {
    try { await sendWeeklyReport(db); }
    catch (err) { console.error("[Weekly Report Error]", err.message); }
});

// ── Manual trigger endpoints ───────────────────────────────────────────────
app.post("/trigger/queue", async (req, res) => {
    try { const result = await processEmailQueue(db); res.json({ success: true, ...result }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/trigger/scheduler", async (req, res) => {
    try { await runDailyScheduler(db); res.json({ success: true }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/trigger/report", async (req, res) => {
    try { await sendWeeklyReport(db); res.json({ success: true }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Superadmin Bootstrap ───────────────────────────────────────────────────
// Runs once on every startup. Safe & idempotent — skips if any admin already exists.
// Set these in your .env / Render environment variables:
//   SUPERADMIN_EMAIL    — e.g. admin@nexovate.com
//   SUPERADMIN_PASSWORD — strong password
//   SUPERADMIN_NAME     — display name (optional, defaults to "Super Admin")
async function bootstrapSuperAdmin() {
    const email = process.env.SUPERADMIN_EMAIL || "nexovatedigital.co@gmail.com";
    const password = process.env.SUPERADMIN_PASSWORD || "NexovateDigital_2";
    const name = process.env.SUPERADMIN_NAME || "Nexovate Digital Admin";

    if (!email || !password) {
        console.log("⚠️  Superadmin bootstrap skipped — set SUPERADMIN_EMAIL & SUPERADMIN_PASSWORD in env.");
        return;
    }

    try {
        // 1. Get or create the Firebase Auth account
        let uid;
        try {
            const authUser = await admin.auth().getUserByEmail(email);
            uid = authUser.uid;
            console.log(`ℹ️  Firebase Auth user already exists for ${email}. Syncing password...`);
            await admin.auth().updateUser(uid, { password: password });
        } catch (_) {
            const newUser = await admin.auth().createUser({ email, password, displayName: name });
            uid = newUser.uid;
            console.log(`🆕 Firebase Auth user created for ${email}`);
        }

        // 2. Purge all other users from Firebase Auth & Firestore
        const listUsersResult = await admin.auth().listUsers(1000);
        let authPurgeCount = 0;
        for (const userRecord of listUsersResult.users) {
            if (userRecord.uid !== uid) {
                await admin.auth().deleteUser(userRecord.uid);
                authPurgeCount++;
            }
        }
        if (authPurgeCount > 0) {
            console.log(`🧹 Purged ${authPurgeCount} other user(s) from Firebase Auth.`);
        }

        const adminSnap = await db.collection("admins").get();
        const batch = db.batch();
        let firestorePurgeCount = 0;
        adminSnap.docs.forEach(doc => {
            if (doc.id !== uid) {
                batch.delete(doc.ref);
                firestorePurgeCount++;
            }
        });
        if (firestorePurgeCount > 0) {
            await batch.commit();
            console.log(`🧹 Purged ${firestorePurgeCount} other admin(s) from Firestore.`);
        }

        // 3. Write/Update admins/{uid} Firestore document
        await db.collection("admins").doc(uid).set({
            name,
            email,
            role: "superadmin",
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // 4. Set custom claims for instant admin access
        await admin.auth().setCustomUserClaims(uid, { isAdmin: true, role: "superadmin" });

        console.log("🔐 Superadmin force-bootstrapped successfully!");
        console.log(`   Email : ${email}`);
        console.log(`   Role  : superadmin`);
        console.log(`   UID   : ${uid}`);
    } catch (err) {
        console.error("❌ Superadmin bootstrap failed:", err.message);
    }
}

// ── Start Server ───────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
    console.log(`\n🚀 Flutter AutoSuite Backend running on port ${PORT}`);
    console.log(`📨 Email queue: processing every minute`);
    console.log(`📅 Scheduler: daily at midnight PKT`);
    console.log(`📊 Weekly report: Mondays 8am PKT\n`);

    // Auto-create first superadmin if admins collection is empty
    await bootstrapSuperAdmin();

    // Initialize Automation Engines
    initializeWhatsApp();
    initializeInstagram();
});
