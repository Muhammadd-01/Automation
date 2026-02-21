import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();

// Export all function groups
export { authFunctions } from "./auth";
export { contactFunctions } from "./contacts";
export { campaignFunctions } from "./campaigns";
export { emailQueueProcessor } from "./queue";
export { schedulerFunction } from "./scheduler";
export { analyticsFunctions } from "./analytics";
export { settingsFunctions } from "./settings";
export { trackingFunctions } from "./tracking";
export { reportFunctions } from "./reports";

// Health check
export const healthCheck = functions.https.onRequest((req, res) => {
    res.json({
        status: "ok",
        timestamp: new Date().toISOString(),
        service: "flutter-automation-functions",
    });
});
