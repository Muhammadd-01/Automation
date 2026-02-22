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
exports.campaignFunctions = exports.analyticsFunctions = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
exports.analyticsFunctions = {
    // Callable: get full analytics dashboard data
    getAnalytics: functions.https.onCall(async (data, context) => {
        if (!context.auth?.token?.isAdmin) {
            throw new functions.https.HttpsError("permission-denied", "Not authorized");
        }
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const [contactsSnap, logsSnap, todayLogsSnap, weekLogsSnap, campaignsSnap,] = await Promise.all([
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
        const categoryMap = {};
        for (const log of logs) {
            const cat = log.campaignCategory || "general";
            if (!categoryMap[cat])
                categoryMap[cat] = { sent: 0, failed: 0 };
            if (log.status === "sent")
                categoryMap[cat].sent++;
            if (log.status === "failed")
                categoryMap[cat].failed++;
        }
        // Recent activity (last 20 logs)
        const recentLogsSnap = await db
            .collection("email_logs")
            .orderBy("sentAt", "desc")
            .limit(20)
            .get();
        return {
            totalContacts: contactsSnap.data().count,
            totalCampaigns: campaignsSnap.data().count,
            totalEmailsSent: sent,
            totalEmailsFailed: failed,
            successRate: total > 0 ? ((sent / total) * 100).toFixed(1) : "0.0",
            sentToday: todayLogsSnap.size,
            sentWeek: weekLogsSnap.size,
            categoryBreakdown: categoryMap,
            recentActivity: recentLogsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        };
    }),
};
exports.campaignFunctions = {
    // Trigger: when a campaign is deactivated, cancel pending queue items
    onCampaignUpdated: functions.firestore
        .document("campaigns/{campaignId}")
        .onUpdate(async (change, context) => {
        const before = change.before.data();
        const after = change.after.data();
        if (before.active && !after.active) {
            const pendingSnap = await db
                .collection("email_queue")
                .where("campaignId", "==", context.params.campaignId)
                .where("status", "==", "pending")
                .get();
            const batch = db.batch();
            pendingSnap.docs.forEach((d) => batch.update(d.ref, { status: "cancelled" }));
            await batch.commit();
            functions.logger.info(`Cancelled ${pendingSnap.size} queue items for deactivated campaign ${context.params.campaignId}`);
        }
    }),
};
//# sourceMappingURL=analytics.js.map