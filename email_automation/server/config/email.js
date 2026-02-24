const nodemailer = require('nodemailer');
const axios = require('axios'); // Used for Resend API fallback if we don't want to add SDK

const sendEmail = async (to, subject, html, attachments = [], senderAuth = null) => {
    try {
        // --- RESEND API (Preferred for Hugging Face) ---
        if (process.env.RESEND_API_KEY) {
            console.log(`🚀 Using Resend API for: ${to}`);
            try {
                const response = await axios.post('https://api.resend.com/emails', {
                    from: 'Nexovate <onboarding@resend.dev>', // You can change this after verifying domain
                    to: [to],
                    subject: subject,
                    html: html,
                }, {
                    headers: {
                        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
                        'Content-Type': 'application/json'
                    }
                });

                if (response.status === 200 || response.status === 201) {
                    console.log(`Email sent via Resend: ${response.data.id}`);
                    return true;
                }
            } catch (resendError) {
                console.error(`Resend API Error: ${resendError.response?.data?.message || resendError.message}`);
                // Fallthrough to SMTP if Resend fails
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
