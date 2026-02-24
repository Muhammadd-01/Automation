const { getWhatsAppStatus, getClient } = require('../config/whatsapp');
const { getInstagramStatus, triggerLogin, closeInstagram, clearSession: clearIgSession } = require('../config/instagram');

// WhatsApp Status
exports.getWhatsAppStatus = async (req, res) => {
    try {
        const status = getWhatsAppStatus();
        const client = getClient();
        const qr = client ? client.getLatestQR() : null;

        res.json({
            ...status,
            qr,
            needsScan: !status.isReady && !!qr
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Instagram Status
exports.getInstagramStatus = async (req, res) => {
    try {
        const status = getInstagramStatus();
        res.json(status);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Trigger Instagram Login
exports.loginInstagram = async (req, res) => {
    try {
        await closeInstagram(); // Close current browser if any
        triggerLogin();
        res.json({ message: 'Instagram login triggered. A browser should open on the server.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Logout Instagram
exports.logoutInstagram = async (req, res) => {
    try {
        await closeInstagram();
        clearIgSession();
        res.json({ message: 'Instagram session cleared' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Refresh Instagram Session
exports.refreshInstagramSession = async (req, res) => {
    try {
        const { refreshInstagramSession } = require('../config/instagram');
        const success = await refreshInstagramSession();
        res.json({ success, message: success ? 'Instagram session refreshed' : 'Failed to refresh session' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
