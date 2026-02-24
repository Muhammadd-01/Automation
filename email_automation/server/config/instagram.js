// Instagram DM Configuration using Browser Cookies
// User logs in via browser once, then we use saved cookies for DMs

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

/**
 * Check if we have saved login session
 */
const hasValidSession = () => {
    return fs.existsSync(COOKIES_FILE) || fs.existsSync(SESSION_FILE);
};

/**
 * Initialize Instagram browser session using saved cookies
 */
const initializeInstagram = async () => {
    if (isLoggedIn && page) return true;

    // Check for saved session
    if (!hasValidSession()) {
        console.log('❌ No Instagram session found.');
        console.log('   Run: node loginInstagram.js');
        console.log('   to login via browser and save your session.');
        return false;
    }

    console.log('📸 Initializing Instagram with saved session...');

    try {
        // Launch headless browser
        browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-blink-features=AutomationControlled'
            ]
        });

        page = await browser.newPage();

        // Set realistic viewport and user agent
        await page.setViewport({ width: 1366, height: 768 });
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

        // Load saved cookies
        if (fs.existsSync(COOKIES_FILE)) {
            const cookies = JSON.parse(fs.readFileSync(COOKIES_FILE, 'utf8'));
            await page.setCookie(...cookies);
            console.log('   Loaded saved cookies');
        }

        // Load localStorage if available
        if (fs.existsSync(SESSION_FILE)) {
            const session = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
            if (session.localStorage) {
                await page.evaluateOnNewDocument((data) => {
                    for (const [key, value] of Object.entries(data)) {
                        localStorage.setItem(key, value);
                    }
                }, session.localStorage);
            }
        }

        // Go to Instagram to verify session
        await page.goto('https://www.instagram.com/', { waitUntil: 'networkidle2' });

        // Check if logged in
        const loggedIn = await page.evaluate(() => {
            return document.querySelector('svg[aria-label="Home"]') !== null ||
                document.querySelector('a[href="/direct/inbox/"]') !== null ||
                document.querySelector('img[alt*="profile picture"]') !== null;
        });

        if (!loggedIn) {
            console.log('❌ Session expired. Please run: node loginInstagram.js');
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
        if (browser) {
            await browser.close();
            browser = null;
        }
        page = null;
        isLoggedIn = false;
        return false;
    }
};

/**
 * Send Instagram DM using browser automation
 */
const sendInstagramDM = async (username, message) => {
    const rateLimitDelay = parseInt(process.env.INSTAGRAM_RATE_LIMIT_DELAY) || 10000;

    try {
        // Ensure logged in
        if (!isLoggedIn || !page) {
            console.log('🔄 Session not ready. Initializing...');
            const loginSuccess = await initializeInstagram();
            if (!loginSuccess) {
                console.error('❌ Failed to initialize Instagram session');
                return false;
            }
        }

        console.log(`📤 [IG] Attempting to send DM to @${username}...`);

        // Go to profile first to find the message button
        await page.goto(`https://www.instagram.com/${username}/`, { waitUntil: 'networkidle2' });
        await delay(3000);

        // Check if user exists
        const userExists = await page.evaluate(() => {
            return !document.body.textContent.includes("Sorry, this page isn't available") &&
                !document.body.textContent.includes("Page Not Found");
        });

        if (!userExists) {
            console.error(`❌ [IG] User @${username} not found or profile unavailable`);
            return false;
        }

        // Click Message button on profile
        // We look for any element that contains "Message" since IG uses multiple structures
        const messageButton = await page.evaluateHandle(() => {
            const buttons = Array.from(document.querySelectorAll('div[role="button"], button'));
            return buttons.find(btn => btn.textContent.trim() === 'Message' || btn.innerText.trim() === 'Message');
        });

        if (messageButton && messageButton.asElement()) {
            console.log('   Clicking Message button...');
            await messageButton.asElement().click();
        } else {
            console.log('   Message button not found on profile, attempting direct inbox...');
            await page.goto('https://www.instagram.com/direct/inbox/', { waitUntil: 'networkidle2' });
            await delay(3000);

            // Click new message button
            const newMsgBtn = await page.$('svg[aria-label="New message"], svg[aria-label="New Message"]');
            if (!newMsgBtn) {
                console.error('❌ [IG] Could not find Message Button or New Message icon');
                return false;
            }
            await newMsgBtn.click();
            await delay(2000);

            // Search for user
            await page.waitForSelector('input[placeholder*="Search"]');
            await page.type('input[placeholder*="Search"]', username, { delay: 100 });
            await delay(3000);

            // Select first result
            await page.keyboard.press('Tab');
            await page.keyboard.press('Space');
            await delay(1000);

            // Click Chat/Next
            const chatBtn = await page.evaluateHandle(() => {
                const elements = Array.from(document.querySelectorAll('div[role="button"], button'));
                return elements.find(el => ['Chat', 'Next'].includes(el.textContent.trim()));
            });
            if (chatBtn && chatBtn.asElement()) {
                await chatBtn.asElement().click();
            } else {
                await page.keyboard.press('Enter');
            }
        }

        // Wait for DM window to load
        await delay(5000);

        // Find message textarea
        // IG uses contenteditable or textarea
        await page.waitForSelector('div[role="textbox"], textarea[placeholder*="Message"]', { timeout: 10000 });

        const messageBox = await page.$('div[role="textbox"], textarea[placeholder*="Message"]');
        if (!messageBox) {
            console.error('❌ [IG] Could not find message input box');
            return false;
        }

        console.log('   Typing message...');
        await messageBox.click();
        await page.keyboard.type(message, { delay: 50 });
        await delay(1000);
        await page.keyboard.press('Enter');

        console.log(`✅ [IG] DM sent to @${username}`);

        // Rate limiting
        await delay(rateLimitDelay);
        return true;

    } catch (error) {
        console.error(`❌ [IG] Failed to send DM to @${username}:`, error.message);
        // Clear page if it's stuck
        try {
            if (page) await page.goto('about:blank');
        } catch (e) { }
        return false;
    }
};

/**
 * Validate Instagram username format  
 */
const validateUsername = (username) => {
    const usernameRegex = /^[a-zA-Z0-9._]{1,30}$/;
    return usernameRegex.test(username);
};

/**
 * Delay helper
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Close browser session
 */
const closeInstagram = async () => {
    if (browser) {
        await browser.close();
        browser = null;
    }
    page = null;
    isLoggedIn = false;
};

/**
 * Clear saved session
 */
const clearSession = () => {
    [COOKIES_FILE, SESSION_FILE].forEach(file => {
        if (fs.existsSync(file)) {
            fs.unlinkSync(file);
        }
    });
    console.log('🗑️ Instagram session cleared');
};

const refreshInstagramSession = async () => {
    console.log('🔄 Refreshing Instagram session...');
    await closeInstagram();
    return await initializeInstagram();
};

const getInstagramStatus = () => ({
    isLoggedIn,
    hasSession: hasValidSession()
});

/**
 * Trigger the manual login script
 * This will attempt to open a browser on the server
 */
const triggerLogin = () => {
    const { spawn } = require('child_process');
    const loginScript = path.join(__dirname, '../loginInstagram.js');

    console.log(`🚀 Triggering Instagram login script: ${loginScript}`);

    // Spawn a new process so it doesn't block the server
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
    sendInstagramDM,
    validateUsername,
    delay,
    closeInstagram,
    clearSession,
    hasValidSession,
    getInstagramStatus,
    triggerLogin,
    refreshInstagramSession
};
