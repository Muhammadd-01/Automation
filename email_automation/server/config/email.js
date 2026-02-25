const nodemailer = require('nodemailer');
const axios = require('axios');

const sendEmail = async (to, subject, html, attachments = [], senderAuth = null) => {
    try {
        console.log('🔍 Checking Email Config...');

        // --- GMAIL API OAUTH2 (Official Branding for Hugging Face) ---
        if (process.env.GMAIL_REFRESH_TOKEN) {
            console.log(`🚀 Attempting Gmail API for: ${to}`);
            try {
                // 1. Get Access Token using Refresh Token with timeout
                console.log('   - Requesting access token from Google...');
                const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
                    client_id: process.env.GMAIL_CLIENT_ID,
                    client_secret: process.env.GMAIL_CLIENT_SECRET,
                    refresh_token: process.env.GMAIL_REFRESH_TOKEN,
                    grant_type: 'refresh_token',
                }, { timeout: 10000 }); // 10 second timeout

                const accessToken = tokenResponse.data.access_token;
                console.log('   - Access token received.');

                // 2. Configure Transporter with OAuth2
                const transporter = nodemailer.createTransport({
                    service: 'gmail',
                    auth: {
                        type: 'OAuth2',
                        user: 'nexovatedigital.co@gmail.com',
                        clientId: process.env.GMAIL_CLIENT_ID,
                        clientSecret: process.env.GMAIL_CLIENT_SECRET,
                        refreshToken: process.env.GMAIL_REFRESH_TOKEN,
                        accessToken: accessToken,
                    },
                });

                console.log('   - Sending mail via Gmail API...');
                const info = await transporter.sendMail({
                    from: `"Nexovate Digital" <nexovatedigital.co@gmail.com>`,
                    to,
                    subject,
                    html,
                    attachments,
                });

                console.log(`✅ SUCCESS: Sent via Gmail API: ${info.response}`);
                return true;
            } catch (gmailError) {
                const errorDetail = gmailError.response?.data?.error_description || gmailError.message;
                console.error(`❌ Gmail API ERROR: ${errorDetail}`);
                if (gmailError.code === 'ECONNABORTED') {
                    console.error('   - Reason: Connection timed out (DNS or Network issue)');
                }
                // Fallthrough to Brevo or SMTP if Gmail fails
            }
        }

        // --- BREVO API (Second Fallback) ---
        if (process.env.BREVO_API_KEY) {
            const apiKey = process.env.BREVO_API_KEY.trim();
            console.log(`🚀 Using Brevo API fallback for: ${to}`);
            try {
                const response = await axios.post('https://api.brevo.com/v3/smtp/email', {
                    sender: { name: "Nexovate Digital", email: "nexovatedigital.co@gmail.com" },
                    to: [{ email: to }],
                    replyTo: { email: "nexovatedigital.co@gmail.com", name: "Nexovate Digital" },
                    subject: subject,
                    htmlContent: html,
                }, {
                    headers: { 'api-key': apiKey, 'Content-Type': 'application/json' }
                });

                if (response.status === 201 || response.status === 200) {
                    console.log(`✅ Email sent via Brevo: ${response.data.messageId}`);
                    return true;
                }
            } catch (brevoError) {
                console.error(`❌ Brevo API Error: ${brevoError.response?.data?.message || brevoError.message}`);
            }
        }

        // --- SMTP FALLBACK ---
        let transporterConfig;
        let fromAddress;

        if (senderAuth && senderAuth.user && senderAuth.pass) {
            transporterConfig = {
                service: 'gmail',
                auth: { user: senderAuth.user, pass: senderAuth.pass },
            };
            fromAddress = senderAuth.user;
        } else {
            transporterConfig = {
                service: 'gmail',
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASS,
                },
            };
            fromAddress = process.env.EMAIL_USER;
        }

        const transporter = nodemailer.createTransport(transporterConfig);
        const info = await transporter.sendMail({
            from: fromAddress,
            to,
            subject,
            html,
            attachments,
        });
        console.log(`✅ Email sent via SMTP: ${info.response}`);
        return true;
    } catch (error) {
        console.error(`❌ Error sending email: ${error}`);
        return false;
    }
};

module.exports = sendEmail;
