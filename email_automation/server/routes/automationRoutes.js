const express = require('express');
const router = express.Router();
const {
    getWhatsAppStatus,
    getInstagramStatus,
    loginInstagram,
    logoutInstagram,
    refreshInstagramSession
} = require('../controllers/automationController');
const { protect } = require('../middleware/authMiddleware');

router.get('/whatsapp/status', protect, getWhatsAppStatus);
router.get('/instagram/status', protect, getInstagramStatus);
router.post('/instagram/login', protect, loginInstagram);
router.post('/instagram/logout', protect, logoutInstagram);
router.post('/instagram/refresh', protect, refreshInstagramSession);

module.exports = router;
