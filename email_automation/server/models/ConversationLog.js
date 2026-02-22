const mongoose = require('mongoose');

const conversationLogSchema = new mongoose.Schema({
    // Contact Reference
    contactType: {
        type: String,
        enum: ['whatsapp', 'instagram', 'email'],
        required: true
    },
    contactId: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'contactModel',
        required: false  // Optional - can lookup by identifier
    },
    contactModel: {
        type: String,
        enum: ['WhatsAppContact', 'InstagramContact', 'User']
    },
    contactIdentifier: {
        type: String, // Phone number, username, or email
        required: true
    },

    // Conversation Status
    status: {
        type: String,
        enum: ['active', 'paused', 'hot_lead', 'manual', 'completed', 'opted_out'],
        default: 'active'
    },

    // Hot Lead Info
    hotLeadReason: {
        type: String,
        default: null
    },
    hotLeadDetectedAt: {
        type: Date,
        default: null
    },

    // Messages
    messages: [{
        role: {
            type: String,
            enum: ['client', 'system', 'admin', 'ai'],
            required: true
        },
        content: {
            type: String,
            required: true
        },
        language: {
            type: String,
            default: 'en'
        },
        sentAt: {
            type: Date,
            default: Date.now
        },
        delay: {
            type: Number, // Delay in ms before sending (for system messages)
            default: 0
        },
        reviewed: {
            type: Boolean, // For review mode
            default: false
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin',
            default: null
        }
    }],

    // Auto-responder Settings
    autoResponderEnabled: {
        type: Boolean,
        default: true
    },
    reviewModeEnabled: {
        type: Boolean,
        default: false // If true, AI responses need admin approval
    },

    // Analytics
    totalClientMessages: {
        type: Number,
        default: 0
    },
    totalSystemMessages: {
        type: Number,
        default: 0
    },
    averageResponseTime: {
        type: Number, // in ms
        default: 0
    },

    // Last Activity
    lastClientMessageAt: {
        type: Date,
        default: null
    },
    lastSystemMessageAt: {
        type: Date,
        default: null
    }
}, { timestamps: true });

// Indexes
conversationLogSchema.index({ contactType: 1, contactIdentifier: 1 }, { unique: true });
conversationLogSchema.index({ status: 1 });
conversationLogSchema.index({ 'messages.sentAt': -1 });

// Static: Get or create conversation
conversationLogSchema.statics.getOrCreate = async function (contactType, contactId, contactIdentifier) {
    let conversation = await this.findOne({ contactType, contactId });

    if (!conversation) {
        let contactModel;
        switch (contactType) {
            case 'whatsapp': contactModel = 'WhatsAppContact'; break;
            case 'instagram': contactModel = 'InstagramContact'; break;
            case 'email': contactModel = 'User'; break;
        }

        conversation = await this.create({
            contactType,
            contactId,
            contactIdentifier,
            contactModel
        });
    }

    return conversation;
};

// Method: Add message
conversationLogSchema.methods.addMessage = async function (role, content, language = 'en', delay = 0) {
    this.messages.push({
        role,
        content,
        language,
        delay,
        sentAt: new Date()
    });

    if (role === 'client') {
        this.totalClientMessages += 1;
        this.lastClientMessageAt = new Date();
    } else if (role === 'system') {
        this.totalSystemMessages += 1;
        this.lastSystemMessageAt = new Date();
    }

    return this.save();
};

// Method: Check for hot lead keywords
conversationLogSchema.methods.checkHotLead = function (message) {
    const hotKeywords = [
        'call me', 'call now', 'phone call',
        'meeting', 'schedule', 'appointment',
        'urgent', 'asap', 'immediately',
        'interested', 'want to proceed', 'let\'s do it',
        'price', 'quote', 'cost', 'how much',
        'hire you', 'work with you', 'start project'
    ];

    const lowerMessage = message.toLowerCase();

    for (const keyword of hotKeywords) {
        if (lowerMessage.includes(keyword)) {
            return keyword;
        }
    }

    return null;
};

// Method: Mark as hot lead
conversationLogSchema.methods.markAsHotLead = async function (reason) {
    this.status = 'hot_lead';
    this.hotLeadReason = reason;
    this.hotLeadDetectedAt = new Date();
    this.autoResponderEnabled = false;
    return this.save();
};

// Method: Pause auto-responder
conversationLogSchema.methods.pause = async function () {
    this.status = 'paused';
    this.autoResponderEnabled = false;
    return this.save();
};

// Method: Resume auto-responder
conversationLogSchema.methods.resume = async function () {
    this.status = 'active';
    this.autoResponderEnabled = true;
    return this.save();
};

// Method: Switch to manual
conversationLogSchema.methods.switchToManual = async function () {
    this.status = 'manual';
    this.autoResponderEnabled = false;
    return this.save();
};

// Method: Get last N messages for context
conversationLogSchema.methods.getContext = function (n = 10) {
    return this.messages.slice(-n);
};

module.exports = mongoose.model('ConversationLog', conversationLogSchema);
