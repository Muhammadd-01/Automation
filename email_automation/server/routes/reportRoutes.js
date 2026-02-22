const express = require('express');
const router = express.Router();
const { getReports, getLatestReport, triggerManualReport, downloadReport } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getReports);
router.get('/latest', protect, getLatestReport);
router.get('/download/:id', protect, downloadReport);
router.post('/trigger', protect, triggerManualReport);

module.exports = router;
