"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.settingsFunctions = exports.reportFunctions = exports.trackingFunctions = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
/** Tracking: open and click pixel endpoints */
exports.trackingFunctions = {
    // Email open tracking pixel
    trackOpen: functions.https.onRequest(async (req, res) => {
        const { logId } = req.query;
        if (logId && typeof logId === "string") {
            try {
                await db.collection("email_logs").doc(logId).update({
                    opened: true,
                    openedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            }
            catch {
                // Silently fail tracking
            }
        }
        // Return 1x1 transparent PNG
        const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");
        res.set("Content-Type", "image/png");
        res.set("Cache-Control", "no-cache, no-store, must-revalidate");
        res.end(pixel);
    }),
    // Click redirect tracking
    trackClick: functions.https.onRequest(async (req, res) => {
        const { logId, url } = req.query;
        if (logId && typeof logId === "string") {
            try {
                await db.collection("email_logs").doc(logId).update({
                    clicked: true,
                    clickedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            }
            catch {
                // Silently fail tracking
            }
        }
        const redirectTo = typeof url === "string" ? decodeURIComponent(url) : "https://nexovatedigital.co";
        res.redirect(302, redirectTo);
    }),
};
/** Reports: weekly summary emails */
exports.reportFunctions = {
    weeklyReport: functions.pubsub
        .schedule("every monday 08:00")
        .timeZone("Asia/Karachi")
        .onRun(async () => {
        await sendWeeklyReport();
    }),
    // Manual trigger for testing
    weeklyReportHttp: functions.https.onRequest(async (req, res) => {
        try {
            await sendWeeklyReport();
            res.json({ success: true });
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    }),
};
async function sendWeeklyReport() {
    const settingsDoc = await db.collection("settings").doc("system").get();
    const settings = settingsDoc.data() || {};
    if (!settings.weeklyReports?.enabled) {
        functions.logger.info("Weekly reports disabled. Skipping.");
        return;
    }
    const recipientEmail = settings.weeklyReports?.recipientEmail;
    if (!recipientEmail) {
        functions.logger.warn("No recipient email for weekly report.");
        return;
    }
    // Gather this week's stats
    const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [logsSnap, contactsSnap] = await Promise.all([
        db.collection("email_logs").where("sentAt", ">=", weekStart).get(),
        db.collection("contacts").where("createdAt", ">=", weekStart).get(),
    ]);
    const sent = logsSnap.docs.filter((d) => d.data().status === "sent").length;
    const failed = logsSnap.docs.filter((d) => d.data().status === "failed").length;
    const newContacts = contactsSnap.size;
    const html = `
    <div style="font-family: Arial,sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9;">
      <h2 style="color: #6C63FF;">📊 Weekly Automation Report</h2>
      <div style="background: white; border-radius: 10px; padding: 20px; margin: 20px 0;">
        <h3>This Week's Summary</h3>
        <table style="width:100%; border-collapse: collapse;">
          <tr><td style="padding:8px; border-bottom:1px solid #eee;"><strong>📨 Emails Sent</strong></td><td style="padding:8px; border-bottom:1px solid #eee; color:#10B981;">${sent}</td></tr>
          <tr><td style="padding:8px; border-bottom:1px solid #eee;"><strong>❌ Emails Failed</strong></td><td style="padding:8px; border-bottom:1px solid #eee; color:#EF4444;">${failed}</td></tr>
          <tr><td style="padding:8px; border-bottom:1px solid #eee;"><strong>👥 New Contacts</strong></td><td style="padding:8px; border-bottom:1px solid #eee; color:#3B82F6;">${newContacts}</td></tr>
          <tr><td style="padding:8px;"><strong>✅ Success Rate</strong></td><td style="padding:8px; color:#F59E0B;">${sent + failed > 0 ? ((sent / (sent + failed)) * 100).toFixed(1) : 0}%</td></tr>
        </table>
      </div>
      <p style="color: #666; font-size: 12px;">Generated by Flutter AutoSuite &bull; ${new Date().toLocaleDateString()}</p>
    </div>
  `;
    const { sendEmail } = await Promise.resolve().then(() => __importStar(require("./queue")));
    await sendEmail({
        to: recipientEmail,
        subject: `📊 Weekly Automation Report — ${new Date().toLocaleDateString()}`,
        html,
    });
    functions.logger.info(`Weekly report sent to ${recipientEmail}`);
}
/** Settings: callable to update system settings */
exports.settingsFunctions = {
    updateSettings: functions.https.onCall(async (data, context) => {
        if (!context.auth?.token?.isAdmin) {
            throw new functions.https.HttpsError("permission-denied", "Not authorized");
        }
        await db
            .collection("settings")
            .doc("system")
            .set(data, { merge: true });
        return { success: true };
    }),
};
//# sourceMappingURL=tracking.js.map