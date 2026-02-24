// WhatsApp Web Configuration using whatsapp-web.js (Unofficial)
// ⚠️ WARNING: This uses WhatsApp Web automation. Use responsibly.

const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

// WhatsApp Web client
let client = null;
let isReady = false;
let qrCodeDisplayed = false;

/**
 * Initialize WhatsApp Web client
 * This will display a QR code in the terminal for authentication
 */
const initializeWhatsApp = () => {
    return new Promise((resolve) => {
        if (client && isReady) {
            console.log('✅ WhatsApp client already ready');
            resolve(true);
            return;
        }

        console.log('📱 Initializing WhatsApp Web client...');

        client = new Client({
            authStrategy: new LocalAuth({
                dataPath: './.wwebjs_auth'
            }),
            puppeteer: {
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--disable-gpu'
                ]
            }
        });

        let lastQr = null;

        client.on('qr', (qr) => {
            lastQr = qr;
            if (!qrCodeDisplayed) {
                console.log('\n📲 SCAN THIS QR CODE WITH YOUR WHATSAPP:\n');
                qrcode.generate(qr, { small: true });
                console.log('\n⏳ Waiting for QR code scan...\n');
                qrCodeDisplayed = true;
            }
        });

        client.on('authenticated', () => {
            console.log('🔐 WhatsApp authentication successful!');
            lastQr = null;
        });

        client.on('ready', () => {
            console.log('✅ WhatsApp Web client is ready!');
            isReady = true;
            qrCodeDisplayed = false;
            lastQr = null;
            resolve(true);
        });

        // Add a getter for the QR code
        client.getLatestQR = () => lastQr;

        // 📩 LISTENER: AI Auto-Responder for Incoming Messages
        client.on('message', async (msg) => {
            try {
                // Ignore groups and status updates
                if (msg.fromMe || msg.isGroupMsg || msg.from === 'status@broadcast') return;

                console.log('📩 Incoming WhatsApp message from:', msg.from);

                // Format number to match DB (+cc...)
                const numberWithoutSuffix = msg.from.replace('@c.us', '');
                const formattedNumber = '+' + numberWithoutSuffix;

                // Lazy load models and services
                const WhatsAppContact = require('../models/WhatsAppContact');
                const AIResponder = require('../services/AIResponder');

                const contact = await WhatsAppContact.findOne({ phoneNumber: formattedNumber });

                if (contact) {
                    // Skip if already in manual mode or opted out
                    if (contact.status === 'manual' || contact.status === 'opted_out') {
                        console.log(`⏭️ Skipping ${contact.name} - already in ${contact.status} mode`);
                        return;
                    }

                    // Process message with AI
                    console.log(`🤖 Processing reply from ${contact.name} with AI...`);

                    const result = await AIResponder.processMessage(
                        formattedNumber,
                        'whatsapp',
                        msg.body,
                        'whatsapp'
                    );

                    // Handle result
                    if (result.action === 'hot_lead') {
                        // Hot lead detected - switch to manual
                        console.log(`🔥 HOT LEAD detected from ${contact.name}! Reason: ${result.reason}`);
                        console.log(`🛑 Switching to MANUAL mode for admin takeover.`);
                        contact.status = 'manual';
                        contact.replyReceived = true;
                        contact.lastInteraction = new Date();
                        await contact.save();
                    } else if (result.action === 'opted_out') {
                        // Opt-out requested
                        console.log(`🚫 ${contact.name} opted out. Sending goodbye...`);
                        contact.status = 'opted_out';
                        await contact.save();

                        // Send opt-out response after delay
                        setTimeout(async () => {
                            await sendWhatsAppMessage(formattedNumber, result.response);
                        }, result.delay);
                    } else if (result.action === 'respond') {
                        // AI response ready - send with human-like delay
                        console.log(`💬 AI responding to ${contact.name} in ${Math.round(result.delay / 1000)}s...`);
                        contact.replyReceived = true;
                        contact.lastInteraction = new Date();
                        await contact.save();

                        // Send response after human-like delay
                        setTimeout(async () => {
                            const sent = await sendWhatsAppMessage(formattedNumber, result.response);
                            if (sent) {
                                console.log(`✅ AI response sent to ${contact.name}`);
                            }
                        }, result.delay);
                    }
                } else {
                    console.log(`❓ Unknown contact: ${formattedNumber}`);
                }
            } catch (error) {
                console.error('Error processing incoming WhatsApp message:', error);
            }
        });

        client.on('disconnected', (reason) => {
            console.log('📴 WhatsApp disconnected:', reason);
            isReady = false;
            qrCodeDisplayed = false;
        });

        client.initialize().catch((err) => {
            console.error('❌ WhatsApp initialization error:', err.message);
            resolve(false);
        });

        // Timeout after 2 minutes if not authenticated
        setTimeout(() => {
            if (!isReady) {
                console.log('⏰ WhatsApp QR code timeout - will retry on next message');
                resolve(false);
            }
        }, 120000);
    });
};

/**
 * Send WhatsApp message
 * @param {string} to - Phone number in format: +923001234567
 * @param {string} message - Message content
 * @returns {Promise<boolean>}
 */
const sendWhatsAppMessage = async (to, message, mediaPath = null) => {
    try {
        if (!client || !isReady) {
            console.log('⏳ WhatsApp not ready, initializing...');
            const success = await initializeWhatsApp();
            if (!success) {
                console.error('❌ Cannot send WhatsApp: Client not ready');
                return false;
            }
        }

        // Format phone number for WhatsApp (remove + and add @c.us)
        let formattedNumber = to.replace(/[^0-9]/g, '');
        if (!formattedNumber.endsWith('@c.us')) {
            formattedNumber = formattedNumber + '@c.us';
        }

        console.log(`📤 Sending WhatsApp to ${to}...`);

        // Check if number is registered on WhatsApp
        const isRegistered = await client.isRegisteredUser(formattedNumber);
        if (!isRegistered) {
            console.error(`❌ Number ${to} is not registered on WhatsApp`);
            return false;
        }

        if (mediaPath) {
            const media = MessageMedia.fromFilePath(mediaPath);
            await client.sendMessage(formattedNumber, media, { caption: message });
        } else {
            await client.sendMessage(formattedNumber, message);
        }

        console.log(`✅ WhatsApp sent to ${to}`);

        // Rate limiting - wait 5 seconds between messages
        await new Promise(resolve => setTimeout(resolve, 5000));

        return true;
    } catch (error) {
        console.error(`❌ Failed to send WhatsApp to ${to}:`, error.message);
        return false;
    }
};

/**
 * Validate phone number format
 * @param {string} phoneNumber - Phone number to validate
 * @returns {boolean}
 */
const validatePhoneNumber = (phoneNumber) => {
    const e164Regex = /^\+[1-9]\d{1,14}$/;
    return e164Regex.test(phoneNumber);
};

/**
 * Format phone number to E.164
 * @param {string} countryCode - Country code with + (e.g., +92)
 * @param {string} phoneNumber - Phone number without country code
 * @returns {string} - Formatted phone number
 */
const formatPhoneNumber = (countryCode, phoneNumber) => {
    const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    const withoutLeadingZero = cleaned.startsWith('0') ? cleaned.substring(1) : cleaned;
    return `${countryCode}${withoutLeadingZero}`;
};

/**
 * Get WhatsApp client status
 */
const getWhatsAppStatus = () => ({
    isReady,
    isConnected: client ? client.info?.connected : false
});

/**
 * Disconnect WhatsApp client
 */
const disconnectWhatsApp = async () => {
    if (client) {
        try {
            await client.destroy();
            console.log('📴 WhatsApp client disconnected');
        } catch (err) {
            console.error('Error disconnecting WhatsApp:', err.message);
        }
        client = null;
        isReady = false;
    }
};

module.exports = {
    initializeWhatsApp,
    sendWhatsAppMessage,
    validatePhoneNumber,
    formatPhoneNumber,
    getWhatsAppStatus,
    disconnectWhatsApp,
    getClient: () => client
};
