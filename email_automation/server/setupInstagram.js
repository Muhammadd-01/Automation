/**
 * ONE-TIME INSTAGRAM LOGIN SETUP
 * 
 * Run this script MANUALLY to establish your Instagram session.
 * It will wait for you to approve the login on your mobile app.
 * 
 * Usage: node setupInstagram.js
 */

const { IgApiClient, IgCheckpointError, IgLoginTwoFactorRequiredError } = require('instagram-private-api');
const { TOTP } = require('otpauth');
const fs = require('fs');
const path = require('path');
const readline = require('readline');
require('dotenv').config();

const ig = new IgApiClient();
const SESSION_FILE = path.join(__dirname, '.instagram_session.json');
const COOLDOWN_FILE = path.join(__dirname, '.instagram_cooldown.json');

// Create readline interface for user input
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) => new Promise(resolve => rl.question(question, resolve));

const saveSession = async () => {
    const session = await ig.state.serialize();
    delete session.constants;
    delete session.supportedCapabilities;
    fs.writeFileSync(SESSION_FILE, JSON.stringify(session, null, 2));
    console.log('💾 Session saved to .instagram_session.json');
};

const clearOldFiles = () => {
    if (fs.existsSync(SESSION_FILE)) {
        fs.unlinkSync(SESSION_FILE);
        console.log('🗑️ Old session file deleted');
    }
    if (fs.existsSync(COOLDOWN_FILE)) {
        fs.unlinkSync(COOLDOWN_FILE);
        console.log('🗑️ Cooldown file deleted');
    }
};

const generateTOTPCode = (secret) => {
    if (!secret) return null;
    try {
        const totp = new TOTP({
            issuer: 'Instagram',
            label: process.env.INSTAGRAM_USERNAME,
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: secret.replace(/\s/g, '').toUpperCase()
        });
        return totp.generate();
    } catch (error) {
        return null;
    }
};

const setupInstagram = async () => {
    console.log('\n========================================');
    console.log('   INSTAGRAM ONE-TIME LOGIN SETUP');
    console.log('========================================\n');

    const username = process.env.INSTAGRAM_USERNAME;
    const password = process.env.INSTAGRAM_PASSWORD;
    const twoFASecret = process.env.INSTAGRAM_2FA_SECRET;

    if (!username || !password) {
        console.error('❌ Set INSTAGRAM_USERNAME and INSTAGRAM_PASSWORD in .env');
        process.exit(1);
    }

    console.log(`📱 Username: @${username}`);
    console.log(`🔐 2FA Secret: ${twoFASecret ? 'Configured' : 'Not configured'}\n`);

    // Clear old files
    clearOldFiles();

    // Ask user to prepare
    console.log('⚠️  IMPORTANT: Before continuing, please:');
    console.log('   1. Open Instagram on your phone');
    console.log('   2. Make sure you can see notifications');
    console.log('   3. Be ready to approve the login request\n');

    await ask('Press ENTER when you are ready...');

    console.log('\n📸 Starting login process...\n');

    try {
        ig.state.generateDevice(username);

        // Simulate pre-login
        console.log('   Simulating pre-login flow...');
        await ig.simulate.preLoginFlow();

        console.log('   Attempting login...');

        try {
            await ig.account.login(username, password);
            console.log('\n✅ Login successful! (No 2FA required)');
        } catch (loginError) {
            if (loginError instanceof IgLoginTwoFactorRequiredError) {
                console.log('\n🔐 2FA is required...\n');

                const twoFactorInfo = loginError.response.body.two_factor_info;
                const twoFactorIdentifier = twoFactorInfo.two_factor_identifier;

                let verificationCode;

                if (twoFASecret) {
                    verificationCode = generateTOTPCode(twoFASecret);
                    console.log(`   Auto-generated code: ${verificationCode}`);
                } else {
                    console.log('   No 2FA secret configured.');
                    verificationCode = await ask('   Enter the code from your authenticator app: ');
                }

                console.log('\n   ⏳ Waiting 5 seconds for Instagram to process...');
                await new Promise(r => setTimeout(r, 5000));

                console.log('   Submitting 2FA code...');

                await ig.account.twoFactorLogin({
                    username,
                    verificationCode: verificationCode.trim(),
                    twoFactorIdentifier,
                    verificationMethod: '0',
                    trustThisDevice: '1'
                });

                console.log('\n✅ 2FA verification successful!');

            } else if (loginError instanceof IgCheckpointError) {
                console.log('\n⚠️ Instagram checkpoint detected!\n');
                console.log('   Check your phone for a notification.');
                console.log('   You need to approve the login there.\n');

                await ask('   After approving on your phone, press ENTER...');

                // Retry after approval
                await ig.challenge.auto(true);
                console.log('   Retrying after checkpoint approval...');

            } else if (loginError.message && loginError.message.includes('wait')) {
                console.log('\n❌ Rate limited by Instagram.');
                console.log('   Please wait 10-15 minutes and try again.');
                rl.close();
                process.exit(1);
            } else {
                throw loginError;
            }
        }

        // Post-login
        console.log('\n   Running post-login flow...');
        await ig.simulate.postLoginFlow();

        // Save session
        await saveSession();

        // Verify session works
        console.log('\n   Verifying session...');
        const currentUser = await ig.account.currentUser();
        console.log(`   Logged in as: ${currentUser.username}\n`);

        console.log('========================================');
        console.log('   ✅ SETUP COMPLETE!');
        console.log('========================================');
        console.log('\nYour session is saved. The server will now use');
        console.log('this session instead of logging in each time.');
        console.log('\nYou can now start your server normally:');
        console.log('   npm run dev\n');

    } catch (error) {
        console.error('\n❌ Setup failed:', error.message);
        console.log('\nPossible solutions:');
        console.log('1. Wait 10-15 minutes and try again');
        console.log('2. Log into Instagram on your browser first');
        console.log('3. Check if your account needs verification');
    }

    rl.close();
    process.exit(0);
};

setupInstagram();
