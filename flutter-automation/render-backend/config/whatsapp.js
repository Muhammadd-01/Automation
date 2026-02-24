const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const path = require('path');

let client = null;
let isReady = false;
let qrCodeDisplayed = false;
let lastQr = null;

const initializeWhatsApp = () => {
    return new Promise((resolve) => {
        console.log('📱 Initializing WhatsApp Web...');

        client = new Client({
            authStrategy: new LocalAuth({
                dataPath: path.join(__dirname, '../.wwebjs_auth')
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
                ],
            }
        });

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

        client.on('auth_failure', (msg) => {
            console.error('❌ WhatsApp authentication failed:', msg);
            isReady = false;
            resolve(false);
        });

        client.on('disconnected', (reason) => {
            console.log('🔌 WhatsApp disconnected:', reason);
            isReady = false;
            qrCodeDisplayed = false;
            lastQr = null;
        });

        // Add getter for QR
        client.getLatestQR = () => lastQr;

        client.initialize();
    });
};

const getWhatsAppStatus = () => {
    return {
        isReady,
        isLoggedIn: isReady,
        status: isReady ? 'CONNECTED' : (lastQr ? 'WAITING_FOR_SCAN' : 'INITIALIZING')
    };
};

module.exports = {
    initializeWhatsApp,
    getWhatsAppStatus,
    getClient: () => client
};
