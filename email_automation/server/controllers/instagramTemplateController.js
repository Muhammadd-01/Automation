const InstagramTemplate = require('../models/InstagramTemplate');

exports.getTemplates = async (req, res) => {
    try {
        const templates = await InstagramTemplate.find().sort({ createdAt: -1 });
        res.json(templates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createTemplate = async (req, res) => {
    const { title, content, category, sequenceDay } = req.body;
    try {
        const newTemplate = await InstagramTemplate.create({
            title,
            content,
            category,
            sequenceDay
        });
        res.status(201).json(newTemplate);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.updateTemplate = async (req, res) => {
    try {
        const template = await InstagramTemplate.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        res.json(template);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.deleteTemplate = async (req, res) => {
    try {
        await InstagramTemplate.findByIdAndDelete(req.params.id);
        res.json({ message: 'Template deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
