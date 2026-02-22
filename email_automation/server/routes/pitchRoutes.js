const express = require('express');
const router = express.Router();
const PitchGenerator = require('../services/PitchGenerator');
const { protect, admin } = require('../middleware/authMiddleware');

// Get available services
router.get('/services', protect, admin, (req, res) => {
    try {
        const services = PitchGenerator.getServices();
        res.json(services);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get lead types
router.get('/lead-types', protect, admin, (req, res) => {
    try {
        const leadTypes = PitchGenerator.getLeadTypes();
        res.json(leadTypes);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Generate pitches
router.post('/generate', protect, admin, async (req, res) => {
    try {
        const { serviceType, leadType, businessName, name, industry, location, pain, auditData } = req.body;

        if (!serviceType) {
            return res.status(400).json({ error: 'Service type is required' });
        }

        const pitches = await PitchGenerator.generatePitches(serviceType, leadType, {
            businessName,
            name,
            industry,
            location,
            pain,
            auditData
        });

        res.json(pitches);
    } catch (error) {
        console.error("Pitch generation error:", error);
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;
