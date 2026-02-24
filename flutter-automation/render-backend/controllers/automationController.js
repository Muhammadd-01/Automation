const { getWhatsAppStatus, getClient } = require('../config/whatsapp');
const { getInstagramStatus, triggerLogin, closeInstagram, refreshInstagramSession } = require('../config/instagram');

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
        await closeInstagram();
        triggerLogin();
        res.json({ message: 'Instagram login triggered on server.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Logout Instagram
exports.logoutInstagram = async (req, res) => {
    try {
        await closeInstagram();
        // Option: clear files if needed
        res.json({ message: 'Instagram browser closed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Refresh Instagram Session
exports.refreshInstagramSession = async (req, res) => {
    try {
        const success = await refreshInstagramSession();
        res.json({ success, message: success ? 'Instagram session refreshed' : 'Failed to refresh session' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
