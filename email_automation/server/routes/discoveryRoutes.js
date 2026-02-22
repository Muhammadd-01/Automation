const express = require('express');
const router = express.Router();
const { triggerDiscovery, getDiscoveryLeads, getAuditReport, exportLeadsToCSV, getDiscoveryHistory, deleteDiscoveryHistory } = require('../controllers/discoveryController');
const { protect, admin } = require('../middleware/authMiddleware');

// @desc    Trigger a new business discovery search
// @route   POST /api/discovery/search
// @access  Private/Admin
router.post('/search', protect, admin, triggerDiscovery);

// @desc    Get discovery history logs
// @route   GET /api/discovery/history
// @access  Private/Admin
router.get('/history', protect, admin, getDiscoveryHistory);

// @desc    Delete discovery history log
// @route   DELETE /api/discovery/history/:sessionId
// @access  Private/Admin
router.delete('/history/:sessionId', protect, admin, deleteDiscoveryHistory);

// @desc    Export all leads to CSV
// @route   GET /api/discovery/export
// @access  Private/Admin
router.get('/export', protect, admin, exportLeadsToCSV);

// @desc    Get all discovered leads/reports
// @route   GET /api/discovery/leads
// @access  Private/Admin
router.get('/leads', protect, admin, getDiscoveryLeads);

// @desc    Get a specific audit report (HTML content)
// @route   GET /api/discovery/report/:filename
// @access  Private/Admin
router.get('/report/:filename', protect, admin, getAuditReport);

module.exports = router;
