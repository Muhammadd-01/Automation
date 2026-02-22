const Campaign = require('../models/Campaign');

exports.getCampaigns = async (req, res) => {
    try {
        const campaigns = await Campaign.find().sort({ createdAt: -1 });
        res.json(campaigns);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createCampaign = async (req, res) => {
    const { title, content, category, sequenceDay } = req.body;

    try {
        const campaign = await Campaign.create({
            title,
            content,
            category,
            sequenceDay
        });
        res.status(201).json(campaign);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteCampaign = async (req, res) => {
    try {
        const campaign = await Campaign.findById(req.params.id);
        if (campaign) {
            await campaign.deleteOne();
            res.json({ message: 'Campaign removed' });
        } else {
            res.status(404).json({ message: 'Campaign not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateCampaign = async (req, res) => {
    try {
        const campaign = await Campaign.findById(req.params.id);

        if (!campaign) {
            return res.status(404).json({ message: 'Campaign not found' });
        }

        // Update fields
        campaign.title = req.body.title || campaign.title;
        campaign.content = req.body.content || campaign.content;
        campaign.category = req.body.category || campaign.category;
        campaign.sequenceDay = req.body.sequenceDay !== undefined ? req.body.sequenceDay : campaign.sequenceDay;
        campaign.active = req.body.active !== undefined ? req.body.active : campaign.active;

        const updatedCampaign = await campaign.save();
        res.json(updatedCampaign);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
