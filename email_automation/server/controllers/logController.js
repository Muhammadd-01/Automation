const Log = require('../models/Log');

exports.getLogs = async (req, res) => {
    try {
        const logs = await Log.find().populate('campaignId', 'title').sort({ sentAt: -1 });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getStats = async (req, res) => {
    try {
        const totalSent = await Log.countDocuments({ status: 'sent' });
        const totalFailed = await Log.countDocuments({ status: 'failed' });
        // Group by day or category could satisfy "charts" requirement

        res.json({
            totalSent,
            totalFailed
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
