/**
 * Nexovate Digital – Reply-Based Human Conversation Engine
 * AI Sales Conversation Assistant for Email, WhatsApp, Instagram DMs
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const ConversationLog = require('../models/ConversationLog');

class AIResponder {
    constructor() {
        this.genAI = null;
        this.model = null;

        // Initialize Gemini if API key is available
        if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here') {
            this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
            console.log('✅ Gemini AI initialized for intelligent responses');
        } else {
            console.log('⚠️ Using rule-based responses. Add GEMINI_API_KEY for AI responses.');
        }
    }

    // System prompt for Gemini
    getSystemPrompt() {
        return `You are an AI Sales Conversation Assistant for Nexovate Digital.

CORE RULES:
1. Reply in the SAME language the client uses (English, Urdu, Roman Urdu, Hindi, etc.)
2. Keep messages SHORT (1-3 lines max)
3. Be polite, friendly, professional, NON-ROBOTIC
4. NO emojis unless client uses them first
5. Do NOT oversell or spam
6. Give high-level info, then ask simple questions to qualify

CONVERSATION FLOW:
- If client asks "Price?" or "Details?" → Give brief info, ask about their business
- If client shows interest → Warm up, guide toward a call
- If client is unsure → Be respectful, offer follow-up later

IMPORTANT:
- Never promise guaranteed results
- Never change company name, website, or contact info
- The goal is to BUILD TRUST and QUALIFY leads, not close deals in chat

Services Nexovate Digital offers:
- Website Development
- Mobile App Development
- SEO Optimization
- Graphic Design
- UI/UX Design
- Social Media Marketing
- Digital Strategy`;
    }

    // Hot lead detection keywords - STOP immediately if detected
    static HOT_LEAD_TRIGGERS = [
        // Call/Meeting requests
        'call me', 'give me a call', 'let\'s call', 'phone call', 'video call',
        'meeting', 'schedule', 'appointment', 'zoom', 'google meet',
        'mujhe call karo', 'call karo', 'baat karni hai',

        // Sharing contact
        'my number is', 'here is my number', 'contact me at', 'reach me at',
        'mera number', 'ye mera number',

        // Serious negotiation
        'final price', 'best price', 'discount', 'deal', 'negotiate',
        'contract', 'agreement', 'sign up', 'start project',
        'kitne mein', 'final batao',

        // Negative/Confused
        'confused', 'don\'t understand', 'stop', 'leave me alone', 'spam',
        'samajh nahi aaya', 'kya hai ye'
    ];

    // Opt-out keywords - Stop immediately
    static OPT_OUT_KEYWORDS = [
        'unsubscribe', 'stop', 'remove me', 'don\'t contact',
        'leave me alone', 'not interested anymore', 'spam',
        'band karo', 'mat karo', 'nahi chahiye'
    ];

    // Interest level keywords
    static INTEREST_SIGNALS = {
        high: ['interested', 'tell me more', 'sounds good', 'let\'s do it', 'perfect',
            'dil chahta', 'karna hai', 'karwana hai', 'interested hun'],
        medium: ['maybe', 'thinking', 'possibly', 'consider', 'soch raha', 'dekhte hain'],
        low: ['not now', 'later', 'just checking', 'looking around', 'abhi nahi', 'baad mein']
    };

    /**
     * Detect language from message text
     */
    static detectLanguage(text) {
        const urduPattern = /[\u0600-\u06FF]/;
        const hindiPattern = /[\u0900-\u097F]/;

        if (urduPattern.test(text)) return 'urdu';
        if (hindiPattern.test(text)) return 'hindi';

        // Roman Urdu detection
        const romanUrduWords = ['kya', 'hai', 'mujhe', 'chahiye', 'kaise', 'kitna',
            'acha', 'theek', 'haan', 'nahi', 'kar', 'karo',
            'batao', 'bhai', 'yaar', 'apka', 'mera', 'karna'];
        const words = text.toLowerCase().split(/\s+/);
        const matchCount = words.filter(w => romanUrduWords.includes(w)).length;

        if (matchCount >= 2 || matchCount / words.length > 0.3) {
            return 'roman_urdu';
        }

        return 'english';
    }

    /**
     * Check if message contains hot lead triggers
     */
    static checkHotLead(message) {
        const lowerMessage = message.toLowerCase();

        for (const trigger of this.HOT_LEAD_TRIGGERS) {
            if (lowerMessage.includes(trigger)) {
                return { isHotLead: true, trigger };
            }
        }
        return { isHotLead: false };
    }

    /**
     * Check for opt-out request
     */
    static checkOptOut(message) {
        const lowerMessage = message.toLowerCase();
        return this.OPT_OUT_KEYWORDS.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Detect interest level
     */
    static detectInterestLevel(message) {
        const lowerMessage = message.toLowerCase();

        for (const signal of this.INTEREST_SIGNALS.high) {
            if (lowerMessage.includes(signal)) return 'high';
        }
        for (const signal of this.INTEREST_SIGNALS.medium) {
            if (lowerMessage.includes(signal)) return 'medium';
        }
        for (const signal of this.INTEREST_SIGNALS.low) {
            if (lowerMessage.includes(signal)) return 'low';
        }
        return 'unknown';
    }

    /**
     * Calculate human-like delay (30 seconds to 3 minutes)
     */
    static calculateDelay() {
        const baseDelay = 30000; // 30 seconds minimum
        const randomExtra = Math.floor(Math.random() * 150000); // Up to 2.5 more minutes
        return baseDelay + randomExtra;
    }

    /**
     * Generate AI response using Gemini or fallback to rules
     */
    async generateResponse(conversation, incomingMessage, language) {
        // Check for hot lead first
        const hotLeadCheck = AIResponder.checkHotLead(incomingMessage);
        if (hotLeadCheck.isHotLead) {
            return {
                response: null,
                action: 'hot_lead',
                reason: hotLeadCheck.trigger
            };
        }

        // Check for opt-out
        if (AIResponder.checkOptOut(incomingMessage)) {
            return {
                response: this.getOptOutResponse(language),
                action: 'opted_out'
            };
        }

        // Try Gemini AI first
        if (this.model) {
            try {
                const response = await this.generateGeminiResponse(conversation, incomingMessage, language);
                return { response, action: 'continue' };
            } catch (error) {
                console.error('Gemini API error, falling back to rules:', error.message);
            }
        }

        // Fallback to rule-based responses
        const response = this.generateRuleBasedResponse(incomingMessage, language, conversation);
        return { response, action: 'continue' };
    }

    /**
     * Generate response using Gemini AI
     */
    async generateGeminiResponse(conversation, incomingMessage, language) {
        const conversationHistory = conversation.messages?.slice(-6) || [];

        const prompt = `${this.getSystemPrompt()}

CONVERSATION HISTORY:
${conversationHistory.map(m => `${m.role}: ${m.content}`).join('\n')}

CLIENT'S NEW MESSAGE: "${incomingMessage}"
DETECTED LANGUAGE: ${language}

Generate a SHORT, NATURAL response (1-3 lines). Reply in ${language === 'roman_urdu' ? 'Roman Urdu' : language === 'urdu' ? 'Urdu script' : 'the same language as the client'}.`;

        const result = await this.model.generateContent(prompt);
        const response = await result.response;
        return response.text().trim();
    }

    /**
     * Rule-based response generation (fallback)
     */
    generateRuleBasedResponse(message, language, conversation) {
        const interestLevel = AIResponder.detectInterestLevel(message);
        const lowerMessage = message.toLowerCase();

        // Response templates by language
        const responses = {
            english: {
                price: "Our pricing depends on your requirements. Can I ask what kind of project you're looking for?",
                details: "Sure! Could you tell me a bit about your business so I can share relevant details?",
                high_interest: "Great! This would be easier to discuss on a quick call. When would work for you?",
                medium_interest: "Sounds good! What specific aspect would you like to know more about?",
                low_interest: "No worries at all. Feel free to reach out whenever you're ready.",
                default: "Thanks for your message! What kind of service are you interested in?"
            },
            roman_urdu: {
                price: "Price project ki requirements pe depend karti hai. Apka kya project hai?",
                details: "Bilkul! Apka business kis type ka hai? Main relevant info share karun.",
                high_interest: "Zabardast! Ek quick call pe baat karte hain. Kab free ho aap?",
                medium_interest: "Acha. Kis cheez ke baare mein zyada janna chahte ho?",
                low_interest: "Koi baat nahi. Jab bhi ready ho, message kar dena.",
                default: "Message ke liye shukriya! Kis service mein interest hai apko?"
            },
            urdu: {
                price: "قیمت پروجیکٹ کی ضروریات پر منحصر ہے۔ آپکا کیا پروجیکٹ ہے؟",
                details: "بالکل! آپکا کاروبار کس قسم کا ہے؟",
                high_interest: "بہت اچھا! ایک مختصر کال پر بات کرتے ہیں۔",
                medium_interest: "ٹھیک ہے۔ کس چیز کے بارے میں جاننا چاہتے ہو؟",
                low_interest: "کوئی بات نہیں۔ جب بھی تیار ہو، رابطہ کرنا۔",
                default: "پیغام کا شکریہ! کس سروس میں دلچسپی ہے؟"
            }
        };

        const langResponses = responses[language] || responses.english;

        // Select response based on message content
        if (lowerMessage.includes('price') || lowerMessage.includes('cost') ||
            lowerMessage.includes('kitna') || lowerMessage.includes('rate')) {
            return langResponses.price;
        }

        if (lowerMessage.includes('detail') || lowerMessage.includes('how') ||
            lowerMessage.includes('kaise') || lowerMessage.includes('batao')) {
            return langResponses.details;
        }

        // Based on interest level
        switch (interestLevel) {
            case 'high':
                return langResponses.high_interest;
            case 'medium':
                return langResponses.medium_interest;
            case 'low':
                return langResponses.low_interest;
            default:
                return langResponses.default;
        }
    }

    /**
     * Opt-out response
     */
    getOptOutResponse(language) {
        const responses = {
            english: "Understood. We've removed you from our list. Have a great day!",
            roman_urdu: "Samajh gaya. Aapko list se remove kar diya. Acha din guzrain!",
            urdu: "سمجھ گیا۔ آپکو لسٹ سے ہٹا دیا۔ اچھا دن گزاریں!"
        };
        return responses[language] || responses.english;
    }

    /**
     * Process incoming message and generate response
     */
    async processMessage(contactId, contactType, incomingMessage, platform) {
        // Find or create conversation
        let conversation = await ConversationLog.findOne({
            contactIdentifier: contactId,
            contactType: contactType
        });

        if (!conversation) {
            conversation = new ConversationLog({
                contactIdentifier: contactId,
                contactType: contactType,
                platform: platform,
                status: 'active',
                messages: []
            });
        }

        // Check if auto-responder is enabled
        if (!conversation.autoResponderEnabled) {
            return { action: 'manual', reason: 'Auto-responder disabled' };
        }

        // Detect language
        const language = AIResponder.detectLanguage(incomingMessage);

        // Add client message to log
        conversation.messages.push({
            role: 'client',
            content: incomingMessage,
            language: language,
            sentAt: new Date()
        });

        // Generate response
        const result = await this.generateResponse(conversation, incomingMessage, language);

        // Handle hot lead
        if (result.action === 'hot_lead') {
            conversation.status = 'hot_lead';
            conversation.hotLeadReason = result.reason;
            conversation.autoResponderEnabled = false;
            await conversation.save();

            return {
                action: 'hot_lead',
                reason: result.reason,
                message: 'Flagged for manual handling'
            };
        }

        // Handle opt-out
        if (result.action === 'opted_out') {
            conversation.status = 'opted_out';
            conversation.autoResponderEnabled = false;
            conversation.messages.push({
                role: 'ai',
                content: result.response,
                language: language,
                sentAt: new Date()
            });
            await conversation.save();

            return {
                action: 'opted_out',
                response: result.response,
                delay: 5000 // Quick response for opt-out
            };
        }

        // Normal response
        conversation.messages.push({
            role: 'ai',
            content: result.response,
            language: language,
            sentAt: new Date()
        });

        conversation.lastActivity = new Date();
        await conversation.save();

        return {
            action: 'respond',
            response: result.response,
            delay: AIResponder.calculateDelay(),
            language: language
        };
    }
}

// Export singleton instance
module.exports = new AIResponder();
module.exports.AIResponder = AIResponder;
