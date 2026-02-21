import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

const db = admin.firestore();

/**
 * Scheduler: runs every day at midnight to queue follow-up emails
 * based on how many days since the contact was created.
 * Mirrors the MERN cron/scheduler.js logic exactly.
 */
export const schedulerFunction = {
    dailyScheduler: functions.pubsub
        .schedule("every 24 hours")
        .timeZone("Asia/Karachi")
        .onRun(async () => {
            await scheduleFollowUps();
        }),
};

async function scheduleFollowUps(): Promise<void> {
    const now = new Date();
    const contactsSnap = await db
        .collection("contacts")
        .where("status", "==", "active")
        .get();

    let queued = 0;

    for (const contactDoc of contactsSnap.docs) {
        const contact = contactDoc.data();
        const createdAt = (contact.createdAt as admin.firestore.Timestamp).toDate();
        const daysSinceCreation = Math.floor(
            (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
        );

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

            if (!existing.empty) continue;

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
