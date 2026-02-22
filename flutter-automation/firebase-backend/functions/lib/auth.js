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
exports.authFunctions = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
const auth = admin.auth();
/**
 * Called when a new admin is created in Firestore.
 * Ensures the admin has the correct custom claims.
 */
exports.authFunctions = {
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
        }
        catch (err) {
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
        }
        catch (err) {
            throw new functions.https.HttpsError("internal", err.message);
        }
    }),
    // Delete admin via HTTPS callable (superadmin only)
    deleteAdmin: functions.https.onCall(async (data, context) => {
        if (context.auth?.token?.role !== "superadmin") {
            throw new functions.https.HttpsError("permission-denied", "Superadmin required");
        }
        const { uid } = data;
        if (!uid)
            throw new functions.https.HttpsError("invalid-argument", "uid required");
        try {
            await auth.deleteUser(uid);
            await db.collection("admins").doc(uid).delete();
            return { success: true };
        }
        catch (err) {
            throw new functions.https.HttpsError("internal", err.message);
        }
    }),
};
//# sourceMappingURL=auth.js.map