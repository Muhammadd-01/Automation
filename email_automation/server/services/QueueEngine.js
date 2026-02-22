const SystemSettings = require('../models/SystemSettings');
const moment = require('moment');

/**
 * The "Human Engine" Queue Manager
 * Enforces safety rules before allowing a message to send.
 */
class QueueEngine {
    constructor(platform, LogModel, ContactModel) {
        this.platform = platform; // 'whatsapp' or 'instagram'
        this.LogModel = LogModel;
        this.ContactModel = ContactModel;
    }

    /**
     * Check if it's safe to send a message now.
     * @returns {Promise<{safe: boolean, reason: string}>}
     */
    async isSafeToSend() {
        const settings = await SystemSettings.getSettings();

        // 1. Check Stealth Mode
        // If stealth mode is OFF, we might skip some checks, but for now we enforce most safety anyway.
        // User requested "Safety > Speed at all times", so even if stealth is off, we don't spam.

        // 2. Check Work Hours (10 AM - 9 PM default)
        const now = moment();
        const start = moment(settings.workHours.start, 'HH:mm');
        const end = moment(settings.workHours.end, 'HH:mm');

        // Handle overnight windows (e.g. 22:00 to 06:00)
        let isWorkingHours = false;
        if (end.isBefore(start)) {
            isWorkingHours = now.isBetween(start, moment().endOf('day')) || now.isBetween(moment().startOf('day'), end);
        } else {
            isWorkingHours = now.isBetween(start, end);
        }

        if (!isWorkingHours) {
            return { safe: false, reason: `Outside work hours (${settings.workHours.start} - ${settings.workHours.end})` };
        }

        // 3. Check Daily Limits (Include pending logs as they count towards potential usage)
        const startOfDay = moment().startOf('day').toDate();
        const potentialUsage = await this.LogModel.countDocuments({
            $or: [
                { status: 'sent', sentAt: { $gte: startOfDay } },
                { status: 'pending', sentAt: { $gte: startOfDay } }
            ]
        });

        const limit = settings.dailyLimits[this.platform];
        if (potentialUsage >= limit) {
            return { safe: false, reason: `Daily limit reached (${potentialUsage}/${limit})` };
        }

        // 4. Concurrency check removed - pending logs are processed by scheduler before this check
        // The scheduler now handles pending logs FIRST, then calls isSafeToSend() for NEW messages only

        // 5. Check Random Delay (Anti-Spam)
        // Find last sent/pending attempt
        const lastLog = await this.LogModel.findOne({
            status: { $in: ['sent', 'pending'] }
        }).sort({ sentAt: -1 });

        if (lastLog) {
            const lastTime = lastLog.sentAt || lastLog.createdAt;
            const secondsSinceLast = now.diff(moment(lastTime), 'seconds');

            if (secondsSinceLast < settings.safety.minDelaySeconds) {
                return { safe: false, reason: `Too soon since last message (${secondsSinceLast}s < ${settings.safety.minDelaySeconds}s)` };
            }

            if (secondsSinceLast < settings.safety.maxDelaySeconds) {
                const shouldSkip = Math.random() > 0.3; // 70% chance to skip
                if (shouldSkip) {
                    return { safe: false, reason: 'Random pacing skip' };
                }
            }
        }

        return { safe: true, reason: 'Ready' };
    }

    /**
     * Mark a contact as paused/manual if they replied
     */
    async handleReply(phoneNumberOrUsername) {
        // Implementation for reply handling (to be called by webhooks/listeners)
    }
}

module.exports = QueueEngine;
