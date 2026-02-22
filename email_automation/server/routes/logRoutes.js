const express = require('express');
const router = express.Router();
const { getLogs, getStats } = require('../controllers/logController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(protect, getLogs);
router.route('/stats').get(protect, getStats);

module.exports = router;
