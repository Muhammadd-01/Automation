/**
 * INSTAGRAM BROWSER LOGIN
 * 
 * This script opens a real browser where YOU log in manually.
 * Just like WhatsApp - you log in yourself, we capture the session.
 * 
 * Usage: node loginInstagram.js
 */

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

const COOKIES_FILE = path.join(__dirname, '.instagram_cookies.json');
const SESSION_FILE = path.join(__dirname, '.instagram_session.json');
const COOLDOWN_FILE = path.join(__dirname, '.instagram_cooldown.json');

// Clean up old files
const cleanupOldFiles = () => {
    [COOKIES_FILE, SESSION_FILE, COOLDOWN_FILE].forEach(file => {
        if (fs.existsSync(file)) {
            fs.unlinkSync(file);
            console.log(`🗑️ Deleted: ${path.basename(file)}`);
        }
    });
};

const loginInstagram = async () => {
    console.log('\n========================================');
    console.log('   INSTAGRAM BROWSER LOGIN');
    console.log('========================================\n');
    console.log('A browser window will open.');
    console.log('Log into your Instagram account manually.');
    console.log('Once logged in, the session will be saved.\n');

    // Clean up
    cleanupOldFiles();

    console.log('🌐 Opening browser...\n');

    const browser = await puppeteer.launch({
        headless: false, // Show the browser so user can interact
        defaultViewport: null,
        args: [
            '--start-maximized',
            '--disable-blink-features=AutomationControlled'
        ]
    });

    const page = await browser.newPage();

    // Set user agent to look like a real browser
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Go to Instagram
    await page.goto('https://www.instagram.com/accounts/login/', {
        waitUntil: 'networkidle2'
    });

    console.log('========================================');
    console.log('   LOG IN TO YOUR INSTAGRAM ACCOUNT');
    console.log('========================================');
    console.log('\n1. Enter your username and password');
    console.log('2. Complete 2FA if prompted');
    console.log('3. Wait for the home page to load');
    console.log('4. The script will save your session automatically\n');
    console.log('⏳ Waiting for you to log in...\n');

    // Wait for login to complete by checking for the home page or profile icon
    try {
        await page.waitForFunction(
            () => {
                // Check if we're on the home page (logged in)
                return window.location.pathname === '/' ||
                    document.querySelector('svg[aria-label="Home"]') !== null ||
                    document.querySelector('a[href="/direct/inbox/"]') !== null;
            },
            { timeout: 300000 } // 5 minute timeout
        );

        console.log('✅ Login detected!\n');
        console.log('💾 Saving session...');

        // Get cookies
        const cookies = await page.cookies();
        fs.writeFileSync(COOKIES_FILE, JSON.stringify(cookies, null, 2));
        console.log('   Cookies saved to .instagram_cookies.json');

        // Get localStorage data
        const localStorageData = await page.evaluate(() => {
            let data = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                data[key] = localStorage.getItem(key);
            }
            return data;
        });

        // Get session storage
        const sessionStorageData = await page.evaluate(() => {
            let data = {};
            for (let i = 0; i < sessionStorage.length; i++) {
                const key = sessionStorage.key(i);
                data[key] = sessionStorage.getItem(key);
            }
            return data;
        });

        // Save all session data
        const fullSession = {
            cookies,
            localStorage: localStorageData,
            sessionStorage: sessionStorageData,
            savedAt: new Date().toISOString()
        };
        fs.writeFileSync(SESSION_FILE, JSON.stringify(fullSession, null, 2));
        console.log('   Full session saved to .instagram_session.json');

        console.log('\n========================================');
        console.log('   ✅ LOGIN SUCCESSFUL!');
        console.log('========================================');
        console.log('\nYour Instagram session is now saved.');
        console.log('The browser will close in 5 seconds...\n');

        await new Promise(r => setTimeout(r, 5000));
        await browser.close();

        console.log('You can now start your server:');
        console.log('   npm run dev\n');

    } catch (error) {
        console.log('\n⏱️ Timeout or error occurred.');
        console.log('Browser will close. Please try again.\n');
        await browser.close();
    }

    process.exit(0);
};

loginInstagram();
