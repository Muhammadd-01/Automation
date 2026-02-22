const express = require('express');
const router = express.Router();
const ABTestEngine = require('../services/ABTestEngine');
const { protect, admin } = require('../middleware/authMiddleware');

// Get all A/B tests
router.get('/', protect, admin, async (req, res) => {
    try {
        const { status } = req.query;
        const tests = await ABTestEngine.getAllTests(status);
        res.json(tests);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get dashboard summary
router.get('/summary', protect, admin, async (req, res) => {
    try {
        const summary = await ABTestEngine.getDashboardSummary();
        res.json(summary);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new A/B test
router.post('/', protect, admin, async (req, res) => {
    try {
        const { name, service, platform, templateAId, templateBId } = req.body;

        if (!name || !service || !platform || !templateAId || !templateBId) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        const test = await ABTestEngine.createTest({
            name,
            service,
            platform,
            templateAId,
            templateBId
        });

        res.status(201).json(test);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Get test results
router.get('/:id/results', protect, admin, async (req, res) => {
    try {
        const results = await ABTestEngine.getTestResults(req.params.id);
        res.json(results);
    } catch (error) {
        res.status(404).json({ error: error.message });
    }
});

// Complete test manually
router.put('/:id/complete', protect, admin, async (req, res) => {
    try {
        const test = await ABTestEngine.completeTest(req.params.id);
        res.json(test);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Cancel test
router.put('/:id/cancel', protect, admin, async (req, res) => {
    try {
        const test = await ABTestEngine.cancelTest(req.params.id);
        res.json(test);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;
