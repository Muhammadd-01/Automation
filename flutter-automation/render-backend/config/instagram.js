const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

let browser = null;
let page = null;
let isLoggedIn = false;

const COOKIES_FILE = path.join(__dirname, '../.instagram_cookies.json');
const SESSION_FILE = path.join(__dirname, '../.instagram_session.json');

const hasValidSession = () => {
    return fs.existsSync(COOKIES_FILE) || fs.existsSync(SESSION_FILE);
};

const initializeInstagram = async () => {
    if (isLoggedIn && page) return true;
    if (!hasValidSession()) return false;

    console.log('📸 Initializing Instagram with saved session...');

    try {
        browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-blink-features=AutomationControlled'
            ]
        });

        page = await browser.newPage();
        await page.setViewport({ width: 1366, height: 768 });
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

        if (fs.existsSync(COOKIES_FILE)) {
            const cookies = JSON.parse(fs.readFileSync(COOKIES_FILE, 'utf8'));
            await page.setCookie(...cookies);
        }

        await page.goto('https://www.instagram.com/', { waitUntil: 'networkidle2' });

        const loggedIn = await page.evaluate(() => {
            return document.querySelector('svg[aria-label="Home"]') !== null ||
                document.querySelector('a[href="/direct/inbox/"]') !== null;
        });

        if (!loggedIn) {
            console.log('❌ Instagram Session expired.');
            await browser.close();
            browser = null;
            page = null;
            return false;
        }

        isLoggedIn = true;
        console.log('✅ Instagram session restored successfully!');
        return true;
    } catch (error) {
        console.error('❌ Instagram initialization failed:', error.message);
        return false;
    }
};

const closeInstagram = async () => {
    if (browser) {
        await browser.close();
        browser = null;
        page = null;
        isLoggedIn = false;
    }
};

const triggerLogin = () => {
    const { spawn } = require('child_process');
    // Assuming loginInstagram.js will be moved/created in the root of render-backend
    const loginScript = path.join(__dirname, '../loginInstagram.js');

    const child = spawn('node', [loginScript], {
        detached: true,
        stdio: 'ignore',
        cwd: path.join(__dirname, '..')
    });

    child.unref();
    return true;
};

module.exports = {
    initializeInstagram,
    closeInstagram,
    triggerLogin,
    getInstagramStatus: () => ({
        isLoggedIn,
        hasSession: hasValidSession()
    }),
    refreshInstagramSession: async () => {
        await closeInstagram();
        return await initializeInstagram();
    }
};
