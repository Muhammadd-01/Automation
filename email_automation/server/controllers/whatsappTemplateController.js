const WhatsAppTemplate = require('../models/WhatsAppTemplate');

exports.getTemplates = async (req, res) => {
    try {
        const templates = await WhatsAppTemplate.find().sort({ createdAt: -1 });
        res.json(templates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createTemplate = async (req, res) => {
    const { title, content, category, sequenceDay } = req.body;
    try {
        const newTemplate = await WhatsAppTemplate.create({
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
        const template = await WhatsAppTemplate.findByIdAndUpdate(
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
        await WhatsAppTemplate.findByIdAndDelete(req.params.id);
        res.json({ message: 'Template deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
