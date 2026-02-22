const express = require('express');
const router = express.Router();
const TemplateRanker = require('../services/TemplateRanker');
const TemplatePerformance = require('../models/TemplatePerformance');
const { protect, admin } = require('../middleware/authMiddleware');

// Get dashboard data
router.get('/dashboard', protect, admin, async (req, res) => {
    try {
        const data = await TemplateRanker.getDashboardData();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get templates with rankings
router.get('/templates/:type', protect, admin, async (req, res) => {
    try {
        const { type } = req.params; // 'whatsapp', 'instagram', 'email'

        let templateType;
        switch (type) {
            case 'whatsapp': templateType = 'WhatsAppTemplate'; break;
            case 'instagram': templateType = 'InstagramTemplate'; break;
            case 'email': templateType = 'Campaign'; break;
            default: return res.status(400).json({ error: 'Invalid type' });
        }

        const templates = await TemplateRanker.getTemplatesWithRankings(templateType);
        res.json(templates);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get retired templates
router.get('/retired/:type', protect, admin, async (req, res) => {
    try {
        const { type } = req.params;

        let templateType;
        switch (type) {
            case 'whatsapp': templateType = 'WhatsAppTemplate'; break;
            case 'instagram': templateType = 'InstagramTemplate'; break;
            case 'email': templateType = 'Campaign'; break;
            default: return res.status(400).json({ error: 'Invalid type' });
        }

        const retired = await TemplateRanker.getRetiredTemplates(templateType);
        res.json(retired);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Retire a template manually
router.put('/retire/:id', protect, admin, async (req, res) => {
    try {
        const { templateType, reason } = req.body;

        if (!templateType) {
            return res.status(400).json({ error: 'Template type is required' });
        }

        const performance = await TemplateRanker.retireTemplate(
            req.params.id,
            templateType,
            reason || 'Manually retired'
        );

        res.json({ success: true, performance });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Restore a retired template
router.put('/restore/:id', protect, admin, async (req, res) => {
    try {
        const { templateType } = req.body;

        if (!templateType) {
            return res.status(400).json({ error: 'Template type is required' });
        }

        const performance = await TemplateRanker.restoreTemplate(
            req.params.id,
            templateType
        );

        res.json({ success: true, performance });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Mark conversion manually
router.post('/conversion/:id', protect, admin, async (req, res) => {
    try {
        const { templateType } = req.body;

        if (!templateType) {
            return res.status(400).json({ error: 'Template type is required' });
        }

        const performance = await TemplateRanker.recordConversion(
            req.params.id,
            templateType
        );

        res.json({ success: true, performance });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Force recalculate rankings
router.post('/recalculate/:type', protect, admin, async (req, res) => {
    try {
        const { type } = req.params;

        let templateType;
        switch (type) {
            case 'whatsapp': templateType = 'WhatsAppTemplate'; break;
            case 'instagram': templateType = 'InstagramTemplate'; break;
            case 'email': templateType = 'Campaign'; break;
            default: return res.status(400).json({ error: 'Invalid type' });
        }

        await TemplatePerformance.updateAllRankings(templateType);
        res.json({ success: true, message: 'Rankings recalculated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
