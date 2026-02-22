const SystemSettings = require('../models/SystemSettings');

// @desc    Get system settings
// @route   GET /api/settings
// @access  Public (or Admin protected in future)
const getSettings = async (req, res) => {
    try {
        const settings = await SystemSettings.getSettings();
        res.json(settings);
    } catch (error) {
        console.error('Error fetching settings:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update system settings
// @route   PUT /api/settings
// @access  Public (or Admin protected in future)
const updateSettings = async (req, res) => {
    try {
        const { stealthMode, workHours, dailyLimits, safety } = req.body;

        const settings = await SystemSettings.getSettings();

        if (stealthMode !== undefined) settings.stealthMode = stealthMode;
        if (workHours) settings.workHours = workHours;
        if (dailyLimits) settings.dailyLimits = dailyLimits;
        if (safety) settings.safety = safety;

        const updatedSettings = await settings.save();
        res.json(updatedSettings);
    } catch (error) {
        console.error('Error updating settings:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getSettings,
    updateSettings
};
