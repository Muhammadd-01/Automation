const express = require('express');
const router = express.Router();
const AIResponder = require('../services/AIResponder');
const ConversationLog = require('../models/ConversationLog');
const { protect, admin } = require('../middleware/authMiddleware');

// Get all active conversations
router.get('/conversations', protect, admin, async (req, res) => {
    try {
        const conversations = await AIResponder.getActiveConversations();
        res.json(conversations);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get hot leads
router.get('/hot-leads', protect, admin, async (req, res) => {
    try {
        const hotLeads = await AIResponder.getHotLeads();
        res.json(hotLeads);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single conversation
router.get('/conversation/:id', protect, admin, async (req, res) => {
    try {
        const conversation = await ConversationLog.findById(req.params.id);
        if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
        }
        res.json(conversation);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Pause auto-responder for a conversation
router.put('/pause/:id', protect, admin, async (req, res) => {
    try {
        const conversation = await AIResponder.pauseConversation(req.params.id);
        res.json({ success: true, conversation });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Resume auto-responder
router.put('/resume/:id', protect, admin, async (req, res) => {
    try {
        const conversation = await AIResponder.resumeConversation(req.params.id);
        res.json({ success: true, conversation });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Switch to manual mode
router.put('/manual/:id', protect, admin, async (req, res) => {
    try {
        const conversation = await AIResponder.switchToManual(req.params.id);
        res.json({ success: true, conversation });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Mark as hot lead
router.put('/hot-lead/:id', protect, admin, async (req, res) => {
    try {
        const { reason } = req.body;
        const conversation = await ConversationLog.findById(req.params.id);
        if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
        }
        await conversation.markAsHotLead(reason || 'Manually marked');
        res.json({ success: true, conversation });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Enable/disable review mode
router.put('/review-mode/:id', protect, admin, async (req, res) => {
    try {
        const { enabled } = req.body;
        const conversation = await ConversationLog.findById(req.params.id);
        if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
        }
        conversation.reviewModeEnabled = enabled;
        await conversation.save();
        res.json({ success: true, conversation });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Approve pending response (for review mode)
router.put('/approve/:id', protect, admin, async (req, res) => {
    try {
        const { messageIndex } = req.body;
        const conversation = await ConversationLog.findById(req.params.id);
        if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
        }

        if (conversation.messages[messageIndex]) {
            conversation.messages[messageIndex].reviewed = true;
            conversation.messages[messageIndex].reviewedBy = req.admin._id;
            await conversation.save();
        }

        res.json({ success: true, conversation });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Get dashboard stats
router.get('/stats', protect, admin, async (req, res) => {
    try {
        const total = await ConversationLog.countDocuments();
        const active = await ConversationLog.countDocuments({ status: 'active' });
        const hotLeads = await ConversationLog.countDocuments({ status: 'hot_lead' });
        const paused = await ConversationLog.countDocuments({ status: 'paused' });
        const manual = await ConversationLog.countDocuments({ status: 'manual' });

        res.json({
            total,
            active,
            hotLeads,
            paused,
            manual
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
