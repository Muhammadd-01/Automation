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
exports.healthCheck = exports.reportFunctions = exports.trackingFunctions = exports.settingsFunctions = exports.analyticsFunctions = exports.schedulerFunction = exports.emailQueueProcessor = exports.campaignFunctions = exports.contactFunctions = exports.authFunctions = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
admin.initializeApp();
// Export all function groups
var auth_1 = require("./auth");
Object.defineProperty(exports, "authFunctions", { enumerable: true, get: function () { return auth_1.authFunctions; } });
var contacts_1 = require("./contacts");
Object.defineProperty(exports, "contactFunctions", { enumerable: true, get: function () { return contacts_1.contactFunctions; } });
var campaigns_1 = require("./campaigns");
Object.defineProperty(exports, "campaignFunctions", { enumerable: true, get: function () { return campaigns_1.campaignFunctions; } });
var queue_1 = require("./queue");
Object.defineProperty(exports, "emailQueueProcessor", { enumerable: true, get: function () { return queue_1.emailQueueProcessor; } });
var scheduler_1 = require("./scheduler");
Object.defineProperty(exports, "schedulerFunction", { enumerable: true, get: function () { return scheduler_1.schedulerFunction; } });
var analytics_1 = require("./analytics");
Object.defineProperty(exports, "analyticsFunctions", { enumerable: true, get: function () { return analytics_1.analyticsFunctions; } });
var settings_1 = require("./settings");
Object.defineProperty(exports, "settingsFunctions", { enumerable: true, get: function () { return settings_1.settingsFunctions; } });
var tracking_1 = require("./tracking");
Object.defineProperty(exports, "trackingFunctions", { enumerable: true, get: function () { return tracking_1.trackingFunctions; } });
var reports_1 = require("./reports");
Object.defineProperty(exports, "reportFunctions", { enumerable: true, get: function () { return reports_1.reportFunctions; } });
// Health check
exports.healthCheck = functions.https.onRequest((req, res) => {
    res.json({
        status: "ok",
        timestamp: new Date().toISOString(),
        service: "flutter-automation-functions",
    });
});
//# sourceMappingURL=index.js.map