const admin = require("firebase-admin");

async function runDailyScheduler(db) {
    console.log("[Scheduler] Running daily follow-up scheduler...");
    const now = new Date();
    let queued = 0;

    const contactsSnap = await db.collection("contacts").where("status", "==", "active").get();

    for (const cDoc of contactsSnap.docs) {
        const contact = cDoc.data();
        const createdAt = contact.createdAt?.toDate ? contact.createdAt.toDate() : new Date(contact.createdAt);
        const daysSince = Math.floor((now - createdAt) / (1000 * 60 * 60 * 24));

        const campSnap = await db
            .collection("campaigns")
            .where("category", "==", contact.category)
            .where("sequenceDay", "==", daysSince)
            .where("active", "==", true)
            .get();

        for (const camp of campSnap.docs) {
            const exists = await db
                .collection("email_queue")
                .where("contactEmail", "==", contact.email)
                .where("campaignId", "==", camp.id)
                .where("status", "in", ["pending", "sent"])
                .limit(1)
                .get();

            if (!exists.empty) continue;

            await db.collection("email_queue").add({
                contactEmail: contact.email,
                campaignId: camp.id,
                status: "pending",
                retryAttempt: 0,
                scheduledAt: admin.firestore.FieldValue.serverTimestamp(),
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            queued++;
        }
    }

    console.log(`[Scheduler] Queued ${queued} follow-up emails`);
    return { queued };
}

async function queueDay0(db, email, category) {
    const campSnap = await db
        .collection("campaigns")
        .where("category", "==", category || "general")
        .where("sequenceDay", "==", 0)
        .where("active", "==", true)
        .get();

    const batch = db.batch();
    for (const camp of campSnap.docs) {
        const ref = db.collection("email_queue").doc();
        batch.set(ref, {
            contactEmail: email,
            campaignId: camp.id,
            status: "pending",
            retryAttempt: 0,
            scheduledAt: admin.firestore.FieldValue.serverTimestamp(),
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    await batch.commit();
}

module.exports = { runDailyScheduler, queueDay0 };
