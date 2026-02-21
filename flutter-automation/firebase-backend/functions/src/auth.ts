import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

const db = admin.firestore();
const auth = admin.auth();

/**
 * Called when a new admin is created in Firestore.
 * Ensures the admin has the correct custom claims.
 */
export const authFunctions = {
    // Set custom claims on admin user creation
    onAdminCreated: functions.firestore
        .document("admins/{adminId}")
        .onCreate(async (snap, context) => {
            const data = snap.data();
            const uid = context.params.adminId;
            try {
                await auth.setCustomUserClaims(uid, {
                    role: data.role || "admin",
                    isAdmin: true,
                });
                functions.logger.info(`Set claims for admin ${uid} (${data.role})`);
            } catch (err) {
                functions.logger.error("Failed to set custom claims:", err);
            }
        }),

    // Create admin via HTTPS callable (superadmin only)
    createAdmin: functions.https.onCall(async (data, context) => {
        // Verify caller is superadmin
        if (!context.auth?.token?.isAdmin) {
            throw new functions.https.HttpsError("permission-denied", "Not authorized");
        }
        if (context.auth.token.role !== "superadmin") {
            throw new functions.https.HttpsError("permission-denied", "Superadmin required");
        }

        const { name, email, password, role = "admin", phone } = data;
        if (!name || !email || !password) {
            throw new functions.https.HttpsError("invalid-argument", "name, email, password required");
        }

        try {
            const userRecord = await auth.createUser({ email, password, displayName: name });
            await db.collection("admins").doc(userRecord.uid).set({
                name,
                email,
                role,
                phone: phone || null,
                image: null,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            return { uid: userRecord.uid };
        } catch (err: any) {
            throw new functions.https.HttpsError("internal", err.message);
        }
    }),

    // Delete admin via HTTPS callable (superadmin only)
    deleteAdmin: functions.https.onCall(async (data, context) => {
        if (context.auth?.token?.role !== "superadmin") {
            throw new functions.https.HttpsError("permission-denied", "Superadmin required");
        }
        const { uid } = data;
        if (!uid) throw new functions.https.HttpsError("invalid-argument", "uid required");

        try {
            await auth.deleteUser(uid);
            await db.collection("admins").doc(uid).delete();
            return { success: true };
        } catch (err: any) {
            throw new functions.https.HttpsError("internal", err.message);
        }
    }),
};
