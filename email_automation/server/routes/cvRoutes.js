const express = require('express');
const router = express.Router();
const cvController = require('../controllers/cvController');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure Multer
const uploadDir = 'uploads/cvs';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir)
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});

const upload = multer({ storage: storage });

// Email Data Routes
router.get('/emails', cvController.getRecruiterEmails);
router.post('/emails', cvController.addRecruiterEmail);
router.delete('/emails/:id', cvController.deleteRecruiterEmail);

// WhatsApp Data Routes
router.get('/whatsapps', cvController.getRecruiterWhatsApps);
router.post('/whatsapps', cvController.addRecruiterWhatsApp);
router.delete('/whatsapps/:id', cvController.deleteRecruiterWhatsApp);

// Sending Routes
const cpUpload = upload.fields([{ name: 'cv', maxCount: 1 }, { name: 'recipientsFile', maxCount: 1 }]);
router.post('/send-email', cpUpload, cvController.sendCvEmail);
router.post('/send-whatsapp', cpUpload, cvController.sendCvWhatsApp);

// Log Routes
router.get('/email-logs', cvController.getEmailLogs);
router.get('/whatsapp-logs', cvController.getWhatsAppLogs);
router.delete('/email-logs/:id', cvController.deleteEmailLog);
router.delete('/whatsapp-logs/:id', cvController.deleteWhatsAppLog);
router.post('/email-logs/delete-multiple', cvController.deleteMultipleEmailLogs);
router.post('/whatsapp-logs/delete-multiple', cvController.deleteMultipleWhatsAppLogs);
router.post('/email-logs/:logId/resend', cpUpload, cvController.resendEmail);

// Sender Profile Routes
router.get('/sender-profile', cvController.getSenderProfile);
router.post('/sender-profile', cpUpload, cvController.saveSenderProfile); // using cpUpload just because it handles parsing, or separate. actually separate is cleaner but cpUpload won't hurt if we don't send files. Better use express.json() which is default.
// Wait, router uses multer on all POSTs in previous code? No only specific ones.
// We need to parse JSON for this one. 
// Standard api/cv/sender-profile
router.post('/save-sender-profile', upload.none(), cvController.saveSenderProfile);

module.exports = router;
