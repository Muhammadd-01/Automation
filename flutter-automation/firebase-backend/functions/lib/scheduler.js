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
exports.schedulerFunction = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
/**
 * Scheduler: runs every day at midnight to queue follow-up emails
 * based on how many days since the contact was created.
 * Mirrors the MERN cron/scheduler.js logic exactly.
 */
exports.schedulerFunction = {
    dailyScheduler: functions.pubsub
        .schedule("every 24 hours")
        .timeZone("Asia/Karachi")
        .onRun(async () => {
        await scheduleFollowUps();
    }),
};
async function scheduleFollowUps() {
    const now = new Date();
    const contactsSnap = await db
        .collection("contacts")
        .where("status", "==", "active")
        .get();
    let queued = 0;
    for (const contactDoc of contactsSnap.docs) {
        const contact = contactDoc.data();
        const createdAt = contact.createdAt.toDate();
        const daysSinceCreation = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
        // Find campaign for this day
        const campaignsSnap = await db
            .collection("campaigns")
            .where("category", "==", contact.category)
            .where("sequenceDay", "==", daysSinceCreation)
            .where("active", "==", true)
            .get();
        for (const campaignDoc of campaignsSnap.docs) {
            // Check if already queued for today
            const existing = await db
                .collection("email_queue")
                .where("contactEmail", "==", contact.email)
                .where("campaignId", "==", campaignDoc.id)
                .where("status", "in", ["pending", "sent"])
                .limit(1)
                .get();
            if (!existing.empty)
                continue;
            // Queue it
            await db.collection("email_queue").add({
                contactEmail: contact.email,
                campaignId: campaignDoc.id,
                status: "pending",
                retryAttempt: 0,
                scheduledAt: admin.firestore.FieldValue.serverTimestamp(),
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            queued++;
        }
    }
    functions.logger.info(`Daily scheduler queued ${queued} follow-up emails`);
}
//# sourceMappingURL=scheduler.js.map