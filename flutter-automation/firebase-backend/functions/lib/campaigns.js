"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportFunctions = exports.reportFunctions_ = exports.settingsFunctions = exports.campaignFunctions = void 0;
// Re-export from analytics.ts and tracking.ts to satisfy index.ts imports
var analytics_1 = require("./analytics");
Object.defineProperty(exports, "campaignFunctions", { enumerable: true, get: function () { return analytics_1.campaignFunctions; } });
var tracking_1 = require("./tracking");
Object.defineProperty(exports, "settingsFunctions", { enumerable: true, get: function () { return tracking_1.settingsFunctions; } });
Object.defineProperty(exports, "reportFunctions_", { enumerable: true, get: function () { return tracking_1.reportFunctions; } });
var tracking_2 = require("./tracking");
Object.defineProperty(exports, "reportFunctions", { enumerable: true, get: function () { return tracking_2.reportFunctions; } });
//# sourceMappingURL=campaigns.js.map