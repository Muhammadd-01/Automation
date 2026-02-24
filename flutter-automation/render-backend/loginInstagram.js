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

// Clean up old files
const cleanupOldFiles = () => {
    [COOKIES_FILE, SESSION_FILE].forEach(file => {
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
        headless: false,
        defaultViewport: null,
        args: [
            '--start-maximized',
            '--disable-blink-features=AutomationControlled'
        ]
    });

    const page = await browser.newPage();

    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    await page.goto('https://www.instagram.com/accounts/login/', {
        waitUntil: 'networkidle2'
    });

    console.log('========================================');
    console.log('   LOG IN TO YOUR INSTAGRAM ACCOUNT');
    console.log('========================================');
    console.log('\nWait for the home page to load...');
    console.log('⏳ Waiting for you to log in...\n');

    try {
        await page.waitForFunction(
            () => {
                return window.location.pathname === '/' ||
                    document.querySelector('svg[aria-label="Home"]') !== null ||
                    document.querySelector('a[href="/direct/inbox/"]') !== null;
            },
            { timeout: 300000 }
        );

        console.log('✅ Login detected!\n');
        console.log('💾 Saving session...');

        const cookies = await page.cookies();
        fs.writeFileSync(COOKIES_FILE, JSON.stringify(cookies, null, 2));

        const localStorageData = await page.evaluate(() => {
            let data = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                data[key] = localStorage.getItem(key);
            }
            return data;
        });

        const fullSession = {
            cookies,
            localStorage: localStorageData,
            savedAt: new Date().toISOString()
        };
        fs.writeFileSync(SESSION_FILE, JSON.stringify(fullSession, null, 2));

        console.log('\n✅ LOGIN SUCCESSFUL!');
        console.log('The browser will close in 5 seconds...\n');

        await new Promise(r => setTimeout(r, 5000));
        await browser.close();

    } catch (error) {
        console.log('\n⏱️ Timeout or error occurred.');
        await browser.close();
    }

    process.exit(0);
};

loginInstagram();
