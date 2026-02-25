const axios = require('axios');

const sendEmail = async (to, subject, html, attachments = [], senderAuth = null) => {
    try {
        console.log('🔍 Checking Email Config...');

        // --- GMAIL REST API (Bypassing SMTP Blocks) ---
        if (process.env.GMAIL_REFRESH_TOKEN) {
            console.log(`🚀 Attempting Gmail REST API for: ${to}`);
            try {
                // 1. Get Access Token
                const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
                    client_id: process.env.GMAIL_CLIENT_ID,
                    client_secret: process.env.GMAIL_CLIENT_SECRET,
                    refresh_token: process.env.GMAIL_REFRESH_TOKEN,
                    grant_type: 'refresh_token',
                });
                const accessToken = tokenResponse.data.access_token;

                // 2. Construct Raw Email 
                const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
                const rawEmail =
                    'To: ' + to + '\r\n' +
                    'From: "Nexovate Digital" <nexovatedigital.co@gmail.com>\r\n' +
                    'Subject: ' + utf8Subject + '\r\n' +
                    'MIME-Version: 1.0\r\n' +
                    'Content-Type: text/html; charset=utf-8\r\n\r\n' +
                    html;

                // 3. Base64URL Encode (Standard Node.js way)
                const encodedMessage = Buffer.from(rawEmail).toString('base64url');

                // 4. Send via REST API (Port 443 - Works on Hugging Face!)
                await axios.post(
                    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
                    { raw: encodedMessage },
                    {
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                            'Content-Type': 'application/json',
                        },
                    }
                );

                console.log(`✅ SUCCESS: Sent via Gmail REST API to ${to}`);
                return true;
            } catch (gmailError) {
                console.error(`❌ Gmail REST API Error: ${gmailError.response?.data?.error?.message || gmailError.message}`);
                // Fallthrough
            }
        }

        // --- BREVO FALLBACK ---
        if (process.env.BREVO_API_KEY) {
            console.log(`🚀 Falling back to Brevo for: ${to}`);
            try {
                const response = await axios.post('https://api.brevo.com/v3/smtp/email', {
                    sender: { name: "Nexovate Digital", email: "nexovatedigital.co@gmail.com" },
                    to: [{ email: to }],
                    replyTo: { email: "nexovatedigital.co@gmail.com" },
                    subject: subject,
                    htmlContent: html,
                }, {
                    headers: { 'api-key': process.env.BREVO_API_KEY.trim(), 'Content-Type': 'application/json' }
                });
                return response.status === 201 || response.status === 200;
            } catch (brevoError) {
                console.error(`❌ Brevo Fallback Error: ${brevoError.message}`);
            }
        }

        return false;
    } catch (error) {
        console.error(`❌ SYSTEM ERROR: ${error}`);
        return false;
    }
};

module.exports = sendEmail;
