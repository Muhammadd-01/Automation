const nodemailer = require('nodemailer');
const axios = require('axios');

const sendEmail = async (to, subject, html, attachments = [], senderAuth = null) => {
    try {
        console.log('🔍 Checking Email Config...');
        console.log('   BREVO_API_KEY exists:', !!process.env.BREVO_API_KEY);
        console.log('   EMAIL_USER exists:', !!process.env.EMAIL_USER);

        // --- BREVO API (Preferred for Hugging Face) ---
        if (process.env.BREVO_API_KEY) {
            const apiKey = process.env.BREVO_API_KEY.trim();
            console.log(`🚀 Using Brevo API for: ${to} (Key Length: ${apiKey.length})`);
            try {
                const response = await axios.post('https://api.brevo.com/v3/smtp/email', {
                    sender: { name: "Nexovate Digital", email: "nexovatedigital.co@gmail.com" },
                    to: [{ email: to }],
                    replyTo: { email: "nexovatedigital.co@gmail.com", name: "Nexovate Digital" },
                    subject: subject,
                    htmlContent: html,
                }, {
                    headers: {
                        'api-key': apiKey,
                        'Content-Type': 'application/json'
                    }
                });

                if (response.status === 201 || response.status === 200) {
                    console.log(`Email sent via Brevo: ${response.data.messageId}`);
                    return true;
                }
            } catch (brevoError) {
                console.error(`Brevo API Error: ${brevoError.response?.data?.message || brevoError.message}`);
                // Fallthrough to SMTP if Brevo fails
            }
        }

        // --- SMTP FALLBACK (Local Development / Gmail) ---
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
        console.log(`Email sent via SMTP: ${info.response}`);
        return true;
    } catch (error) {
        console.error(`Error sending email: ${error}`);
        return false;
    }
};

module.exports = sendEmail;
