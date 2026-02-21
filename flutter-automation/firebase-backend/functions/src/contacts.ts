import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

const db = admin.firestore();

export const contactFunctions = {
    // Trigger: when a new contact is added, queue day-0 campaign immediately
    onContactCreated: functions.firestore
        .document("contacts/{contactId}")
        .onCreate(async (snap, context) => {
            const contact = snap.data();
            await queueImmediate(contact.email, contact.category);
            functions.logger.info(`Queued day-0 email for new contact: ${contact.email}`);
        }),

    // Trigger: when a contact is deleted, clean up their queue and logs
    onContactDeleted: functions.firestore
        .document("contacts/{contactId}")
        .onDelete(async (snap, context) => {
            const contact = snap.data();
            const email = contact.email;

            const [queueSnap, logsSnap] = await Promise.all([
                db.collection("email_queue").where("contactEmail", "==", email).get(),
                db.collection("email_logs").where("contactEmail", "==", email).get(),
            ]);

            const batch = db.batch();
            queueSnap.docs.forEach((d) => batch.delete(d.ref));
            logsSnap.docs.forEach((d) => batch.delete(d.ref));
            await batch.commit();

            functions.logger.info(`Cleaned up data for deleted contact: ${email}`);
        }),

    // Callable: bulk upload contacts from CSV data
    bulkUpload: functions.https.onCall(async (data, context) => {
        if (!context.auth?.token?.isAdmin) {
            throw new functions.https.HttpsError("permission-denied", "Not authorized");
        }

        const contacts: Array<{
            email: string;
            name?: string;
            businessName?: string;
            category?: string;
        }> = data.contacts || [];

        let added = 0;
        let skipped = 0;

        for (const row of contacts) {
            if (!row.email) { skipped++; continue; }

            const existing = await db
                .collection("contacts")
                .where("email", "==", row.email.trim())
                .limit(1)
                .get();

            if (!existing.empty) { skipped++; continue; }

            const ref = await db.collection("contacts").add({
                name: row.name || "There",
                email: row.email.trim(),
                businessName: row.businessName || "",
                category: row.category || "general",
                status: "active",
                followUpCount: 0,
                inRetryLoop: false,
                replyReceived: false,
                history: [],
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });

            await queueImmediate(row.email.trim(), row.category || "general");
            added++;
        }

        return { added, skipped, total: contacts.length };
    }),

    // Callable: resend day-0 email for a contact
    resend: functions.https.onCall(async (data, context) => {
        if (!context.auth?.token?.isAdmin) {
            throw new functions.https.HttpsError("permission-denied", "Not authorized");
        }
        const { email, category } = data;
        if (!email) throw new functions.https.HttpsError("invalid-argument", "email required");

        await queueImmediate(email, category || "general");
        return { success: true };
    }),
};

async function queueImmediate(email: string, category: string): Promise<void> {
    const campaignsSnap = await db
        .collection("campaigns")
        .where("category", "==", category)
        .where("sequenceDay", "==", 0)
        .where("active", "==", true)
        .get();

    const batch = db.batch();
    for (const camp of campaignsSnap.docs) {
        const queueRef = db.collection("email_queue").doc();
        batch.set(queueRef, {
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
