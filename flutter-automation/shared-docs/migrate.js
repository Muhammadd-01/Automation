#!/usr/bin/env node
/**
 * MongoDB → Firestore Migration Script
 * ====================================
 * Migrates all data from the MERN email automation system
 * to Firebase Firestore for the Flutter app.
 * 
 * Usage:
 *   npm install mongodb firebase-admin dotenv
 *   node migrate.js
 * 
 * Requirements:
 *   - MONGODB_URI: MongoDB connection string
 *   - FIREBASE_SERVICE_ACCOUNT: path to Firebase service account JSON
 */

require("dotenv").config();
const { MongoClient } = require("mongodb");
const admin = require("firebase-admin");

// Init Firebase
const serviceAccount = require(process.env.FIREBASE_SERVICE_ACCOUNT || "./serviceAccount.json");
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

// Init MongoDB
const mongoClient = new MongoClient(process.env.MONGODB_URI || "mongodb://localhost:27017");

async function migrate() {
    console.log("🚀 Starting MongoDB → Firestore migration...\n");

    await mongoClient.connect();
    const mdb = mongoClient.db(process.env.MONGODB_DB || "email_automation");

    let totalMigrated = 0;

    // ── 1. Contacts (Users) ──────────────────────────────────────────────────
    console.log("📋 Migrating contacts (users)...");
    const users = await mdb.collection("users").find({}).toArray();
    let contactCount = 0;
    for (const user of users) {
        const contactData = {
            name: user.name || "There",
            email: user.email,
            businessName: user.businessName || "",
            category: user.category || "general",
            status: user.status === "paused" ? "paused" : user.status === "blocked" ? "blocked" : "active",
            followUpCount: user.followUpCount || 0,
            inRetryLoop: user.inRetryLoop || false,
            replyReceived: user.replyReceived || false,
            history: (user.history || []).map((h) => ({
                type: h.type || "email_sent",
                timestamp: h.timestamp ? new Date(h.timestamp).toISOString() : new Date().toISOString(),
            })),
            createdAt: user.createdAt ? admin.firestore.Timestamp.fromDate(new Date(user.createdAt)) : admin.firestore.FieldValue.serverTimestamp(),
        };
        await db.collection("contacts").add(contactData);
        contactCount++;
        if (contactCount % 50 === 0) console.log(`  ✓ ${contactCount} contacts migrated...`);
    }
    console.log(`  ✅ ${contactCount} contacts migrated\n`);
    totalMigrated += contactCount;

    // ── 2. Campaigns ─────────────────────────────────────────────────────────
    console.log("📧 Migrating campaigns...");
    const campaigns = await mdb.collection("campaigns").find({}).toArray();
    const campaignIdMap = {};
    for (const camp of campaigns) {
        const ref = await db.collection("campaigns").add({
            title: camp.title || "Untitled",
            content: camp.content || "",
            subject: camp.subject || camp.title || "Important Update",
            category: camp.category || "general",
            sequenceDay: camp.sequenceDay || 0,
            active: camp.active !== false,
            createdAt: camp.createdAt ? admin.firestore.Timestamp.fromDate(new Date(camp.createdAt)) : admin.firestore.FieldValue.serverTimestamp(),
        });
        campaignIdMap[camp._id.toString()] = ref.id;
    }
    console.log(`  ✅ ${campaigns.length} campaigns migrated\n`);
    totalMigrated += campaigns.length;

    // ── 3. Email Logs ─────────────────────────────────────────────────────────
    console.log("📜 Migrating email logs...");
    const logs = await mdb.collection("logs").find({}).toArray();
    let logCount = 0;
    const batchSize = 400;
    let batch = db.batch();
    for (const log of logs) {
        const ref = db.collection("email_logs").doc();
        batch.set(ref, {
            contactEmail: log.email || log.to || "",
            campaignId: log.campaign ? (campaignIdMap[log.campaign.toString()] || log.campaign.toString()) : "",
            campaignTitle: log.campaignTitle || "",
            campaignCategory: log.category || "general",
            status: log.status || "sent",
            retryAttempt: log.retryAttempt || 0,
            error: log.error || null,
            opened: log.opened || false,
            clicked: log.clicked || false,
            sentAt: log.sentAt ? admin.firestore.Timestamp.fromDate(new Date(log.sentAt)) : admin.firestore.FieldValue.serverTimestamp(),
        });
        logCount++;
        if (logCount % batchSize === 0) {
            await batch.commit();
            batch = db.batch();
            console.log(`  ✓ ${logCount} logs migrated...`);
        }
    }
    await batch.commit();
    console.log(`  ✅ ${logCount} email logs migrated\n`);
    totalMigrated += logCount;

    // ── 4. System Settings ───────────────────────────────────────────────────
    console.log("⚙️  Migrating system settings...");
    const settingsDoc = await mdb.collection("systemsettings").findOne({});
    if (settingsDoc) {
        await db.collection("settings").doc("system").set({
            stealthMode: settingsDoc.stealthMode !== false,
            workHours: {
                start: settingsDoc.workHours?.start || "10:00",
                end: settingsDoc.workHours?.end || "21:00",
            },
            dailyLimits: {
                whatsapp: settingsDoc.dailyLimits?.whatsapp || 50,
                instagram: settingsDoc.dailyLimits?.instagram || 20,
            },
            safety: {
                minDelaySeconds: settingsDoc.safety?.minDelaySeconds || 60,
                maxDelaySeconds: settingsDoc.safety?.maxDelaySeconds || 300,
                warmupEnabled: settingsDoc.safety?.warmupEnabled || false,
            },
            weeklyReports: {
                enabled: settingsDoc.weeklyReports?.enabled !== false,
                recipientEmail: settingsDoc.weeklyReports?.recipientEmail || "",
            },
            migratedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        console.log("  ✅ System settings migrated\n");
    } else {
        console.log("  ⚠️  No settings found in MongoDB — using defaults\n");
        await db.collection("settings").doc("system").set({
            stealthMode: true,
            workHours: { start: "10:00", end: "21:00" },
            dailyLimits: { whatsapp: 50, instagram: 20 },
            safety: { minDelaySeconds: 60, maxDelaySeconds: 300, warmupEnabled: false },
            weeklyReports: { enabled: true, recipientEmail: "" },
        });
    }

    // ── 5. Templates ──────────────────────────────────────────────────────────
    console.log("🗒️  Migrating email templates...");
    const templates = await mdb.collection("emailtemplates").find({}).toArray();
    for (const tmpl of templates) {
        await db.collection("email_templates").add({
            title: tmpl.title || "Untitled",
            subject: tmpl.subject || "Important Update",
            content: tmpl.content || "",
            category: tmpl.category || "general",
            active: tmpl.active !== false,
            createdAt: tmpl.createdAt ? admin.firestore.Timestamp.fromDate(new Date(tmpl.createdAt)) : admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    console.log(`  ✅ ${templates.length} email templates migrated\n`);
    totalMigrated += templates.length;

    // ── 6. Admin accounts ─────────────────────────────────────────────────────
    console.log("👤 Note: Admin accounts must be recreated in Firebase Auth manually.");
    console.log("   Use the Admin Management screen in the Flutter app to create them.\n");

    console.log(`\n🎉 Migration complete! ${totalMigrated} documents migrated to Firestore.`);
    console.log("📌 Next steps:");
    console.log("   1. Verify data in Firebase Console → Firestore");
    console.log("   2. Create admin accounts in the Flutter app");
    console.log("   3. Deploy Cloud Functions: cd firebase-backend && firebase deploy --only functions");
    console.log("   4. Deploy Firestore rules: firebase deploy --only firestore:rules,firestore:indexes");

    await mongoClient.close();
    process.exit(0);
}

migrate().catch((err) => {
    console.error("❌ Migration failed:", err);
    mongoClient.close();
    process.exit(1);
});
