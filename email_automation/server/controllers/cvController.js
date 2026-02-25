const RecruiterEmail = require('../models/RecruiterEmail');
const RecruiterWhatsApp = require('../models/RecruiterWhatsApp');
const sendEmail = require('../config/email');
const { sendWhatsAppMessage, formatPhoneNumber, validatePhoneNumber } = require('../config/whatsapp');
const CvEmailLog = require('../models/CvEmailLog');
const CvWhatsAppLog = require('../models/CvWhatsAppLog');
const SenderProfile = require('../models/SenderProfile');
const { replacePlaceholders } = require('../utils/templateEngine');
const fs = require('fs');

// =======================
// EMAIL RECRUITER DATA
// =======================
exports.getRecruiterEmails = async (req, res) => {
    try {
        const recruiters = await RecruiterEmail.find().sort({ createdAt: -1 });
        res.json(recruiters);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.addRecruiterEmail = async (req, res) => {
    try {
        const { name, email, company, jobRole } = req.body;
        const exists = await RecruiterEmail.findOne({ email });
        if (exists) return res.status(400).json({ message: 'Email already exists' });

        const newRecruiter = await RecruiterEmail.create({ name, email, company, jobRole });
        res.status(201).json(newRecruiter);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteRecruiterEmail = async (req, res) => {
    try {
        await RecruiterEmail.findByIdAndDelete(req.params.id);
        res.json({ message: 'Deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// =======================
// WHATSAPP RECRUITER DATA
// =======================
exports.getRecruiterWhatsApps = async (req, res) => {
    try {
        const recruiters = await RecruiterWhatsApp.find().sort({ createdAt: -1 });
        res.json(recruiters);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.addRecruiterWhatsApp = async (req, res) => {
    try {
        const { name, phoneNumber, company, jobRole } = req.body;

        let formattedNumber = phoneNumber.replace(/\s+/g, '');
        if (!validatePhoneNumber(formattedNumber) && !formattedNumber.startsWith('+')) {
            // Basic naive fix if user forgot +, try to prepend typical country code or just accept if valid otherwise
            // For now, let's rely on validation or formattedNumber
        }

        const exists = await RecruiterWhatsApp.findOne({ phoneNumber: formattedNumber });
        if (exists) return res.status(400).json({ message: 'Phone number already exists' });

        const newRecruiter = await RecruiterWhatsApp.create({ name, phoneNumber: formattedNumber, company, jobRole });
        res.status(201).json(newRecruiter);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteRecruiterWhatsApp = async (req, res) => {
    try {
        await RecruiterWhatsApp.findByIdAndDelete(req.params.id);
        res.json({ message: 'Deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// =======================
// SENDING ACTIONS (Direct Input)
// =======================

exports.sendCvEmail = async (req, res) => {
    try {
        const { subject, body, recipients, senderEmail, senderPassword } = req.body;
        // Access files from fields
        const cvFile = req.files['cv'] ? req.files['cv'][0] : null;
        const recipientsFile = req.files['recipientsFile'] ? req.files['recipientsFile'][0] : null;

        const filePath = cvFile ? cvFile.path : null;

        if (!filePath) return res.status(400).json({ message: 'CV file is required' });

        let recipientList = [];

        // 1. Add manual recipients
        if (recipients) {
            recipientList = recipients.split(/[\n,]+/).map(r => r.trim()).filter(r => r);
        }

        // 2. Parse recipients file if extracted
        if (recipientsFile) {
            try {
                const fileContent = fs.readFileSync(recipientsFile.path, 'utf8');
                // Regex to find things that look like emails
                const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
                const fileRecipients = fileContent.match(EMAIL_REGEX) || [];
                recipientList = [...recipientList, ...fileRecipients];
            } catch (err) {
                console.error("Error reading recipients file:", err);
            }
        }

        // Deduplicate
        recipientList = [...new Set(recipientList)];

        if (recipientList.length === 0) {
            return res.status(400).json({ message: 'No valid recipients found in list or file' });
        }

        let sentCount = 0;
        let failedCount = 0;

        const attachments = [{
            filename: cvFile.originalname,
            path: filePath
        }];

        const senderAuth = (senderEmail && senderPassword) ? { user: senderEmail.trim(), pass: senderPassword.trim() } : null;

        for (const email of recipientList) {
            // Check for valid email format roughly
            if (!email.includes('@')) continue;

            // Use the advanced TemplateEngine for full personalization support
            const personalizedBody = replacePlaceholders(body, { email });
            const personalizedSubject = replacePlaceholders(subject, { email });

            const success = await sendEmail(email, personalizedSubject, personalizedBody, attachments, senderAuth);

            // Log Result
            await CvEmailLog.create({
                sender: senderEmail || process.env.EMAIL_USER,
                recipient: email,
                subject: subject,
                status: success ? 'sent' : 'failed',
                error: success ? null : 'Failed to send via nodemailer'
            });

            if (success) {
                sentCount++;
            } else {
                failedCount++;
            }

            // Artificial delay
            await new Promise(r => setTimeout(r, 1000));
        }

        // Cleanup temporary recipient file
        if (recipientsFile) {
            try { fs.unlinkSync(recipientsFile.path); } catch (e) { }
        }

        res.json({ message: `Process complete. Sent: ${sentCount}, Failed: ${failedCount}` });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};

exports.sendCvWhatsApp = async (req, res) => {
    try {
        const { message, recipients } = req.body;
        // Access files from fields
        const cvFile = req.files['cv'] ? req.files['cv'][0] : null;
        const recipientsFile = req.files['recipientsFile'] ? req.files['recipientsFile'][0] : null;

        const filePath = cvFile ? cvFile.path : null;

        if (!filePath) return res.status(400).json({ message: 'CV file is required' });

        let recipientList = [];

        // 1. Add manual recipients
        if (recipients) {
            recipientList = recipients.split(/[\n,]+/).map(r => r.trim()).filter(r => r);
        }

        // 2. Parse recipients file if extracted
        if (recipientsFile) {
            try {
                const fileContent = fs.readFileSync(recipientsFile.path, 'utf8');
                // Naive regex for phone numbers (anything with 10-15 digits)
                // Or just splitting by non-digit characters might be safer if we assume typical CSV
                // Let's use a regex that looks for contiguous digits of reasonable length
                const PHONE_REGEX = /\+?[\d\s-]{10,20}/g;
                const matches = fileContent.match(PHONE_REGEX) || [];
                // Clean them up immediately
                const fileRecipients = matches.map(m => m.replace(/[^0-9]/g, '')).filter(n => n.length >= 10);
                recipientList = [...recipientList, ...fileRecipients];
            } catch (err) {
                console.error("Error reading recipients file:", err);
            }
        }

        // Deduplicate
        recipientList = [...new Set(recipientList)];

        if (recipientList.length === 0) {
            return res.status(400).json({ message: 'No valid phone numbers found in list or file' });
        }

        let sentCount = 0;
        let failedCount = 0;

        for (const number of recipientList) {
            let formattedNumber = number.replace(/[^0-9]/g, '');
            // Basic naive assumption: if length is 10/11 and starts with 0, user implies local. 
            // Try to handle +92 default if user didn't provide +
            // But robust way is user provides full number or we just try sending.
            // Let's assume user provides full number or we just try sending.
            if (!formattedNumber.startsWith('92') && formattedNumber.length === 11 && formattedNumber.startsWith('03')) {
                formattedNumber = '92' + formattedNumber.substring(1);
            }

            const personalizedMessage = replacePlaceholders(message, { phone: formattedNumber });
            const success = await sendWhatsAppMessage('+' + formattedNumber, personalizedMessage, filePath);

            await CvWhatsAppLog.create({
                recipient: number,
                messageSnippet: message.substring(0, 50) + '...',
                status: success ? 'sent' : 'failed',
                error: success ? null : 'Failed to send'
            });

            if (success) {
                sentCount++;
            } else {
                failedCount++;
            }

            // Random delay 5-10s
            const delay = Math.floor(Math.random() * 5000) + 5000;
            await new Promise(r => setTimeout(r, delay));
        }

        // Cleanup temporary recipient file
        if (recipientsFile) {
            try { fs.unlinkSync(recipientsFile.path); } catch (e) { }
        }

        res.json({ message: `Process complete. Sent: ${sentCount}, Failed: ${failedCount}` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};

exports.getEmailLogs = async (req, res) => {
    try {
        const logs = await CvEmailLog.find().sort({ sentAt: -1 }).limit(100);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getWhatsAppLogs = async (req, res) => {
    try {
        const logs = await CvWhatsAppLog.find().sort({ sentAt: -1 }).limit(100);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// =======================
// SENDER PROFILES
// =======================

exports.getSenderProfile = async (req, res) => {
    try {
        const { email } = req.query;
        if (!email) return res.status(400).json({ message: 'Email required' });

        const profile = await SenderProfile.findOne({ email: email.toLowerCase() });
        if (!profile) return res.status(404).json({ message: 'Profile not found' });

        // Simple encryption/obfuscation could be added here if needed, 
        // but for this level app, sending back the password to pre-fill is acceptable 
        // as it's an App Password, not main account password.
        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.saveSenderProfile = async (req, res) => {
    try {
        const { email, appPassword } = req.body;
        if (!email || !appPassword) return res.status(400).json({ message: 'Data missing' });

        const profile = await SenderProfile.findOneAndUpdate(
            { email: email.toLowerCase() },
            { appPassword, updatedAt: Date.now() },
            { new: true, upsert: true }
        );

        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// =======================
// DELETE LOGS
// =======================

exports.deleteEmailLog = async (req, res) => {
    try {
        await CvEmailLog.findByIdAndDelete(req.params.id);
        res.json({ message: 'Log deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteWhatsAppLog = async (req, res) => {
    try {
        await CvWhatsAppLog.findByIdAndDelete(req.params.id);
        res.json({ message: 'Log deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteMultipleEmailLogs = async (req, res) => {
    try {
        const { ids } = req.body;
        await CvEmailLog.deleteMany({ _id: { $in: ids } });
        res.json({ message: `${ids.length} logs deleted successfully` });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteMultipleWhatsAppLogs = async (req, res) => {
    try {
        const { ids } = req.body;
        await CvWhatsAppLog.deleteMany({ _id: { $in: ids } });
        res.json({ message: `${ids.length} logs deleted successfully` });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// =======================
// RESEND FUNCTIONALITY
// =======================

exports.resendEmail = async (req, res) => {
    try {
        const { logId } = req.params;
        const { customMessage } = req.body;
        const cvFile = req.files && req.files['cv'] ? req.files['cv'][0] : null;

        const log = await CvEmailLog.findById(logId);

        if (!log) return res.status(404).json({ message: 'Log not found' });

        // Get saved credentials for this sender
        const profile = await SenderProfile.findOne({ email: log.sender.toLowerCase() });
        if (!profile) {
            return res.status(400).json({ message: 'No saved credentials for this sender' });
        }

        const senderAuth = { user: profile.email, pass: profile.appPassword };

        // Use advanced TemplateEngine for resends
        const emailBody = replacePlaceholders(customMessage || 'This is a resend of a previous CV email.', { email: log.recipient });
        const emailSubject = replacePlaceholders(log.subject, { email: log.recipient });

        // Prepare attachments if CV provided
        const attachments = cvFile ? [{
            filename: cvFile.originalname,
            path: cvFile.path
        }] : [];

        const success = await sendEmail(
            log.recipient,
            emailSubject,
            emailBody,
            attachments,
            senderAuth
        );

        // Instead of creating new log, increment quantity on existing log
        if (success) {
            log.quantity = (log.quantity || 1) + 1;
            log.status = 'sent';
            log.sentAt = new Date();
            await log.save();
        }

        res.json({
            message: success ? 'Email resent successfully' : 'Failed to resend email',
            success
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};
