const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

const testEmail = async () => {
    console.log('--- Email Configuration Debug ---');
    console.log('EMAIL_USER:', process.env.EMAIL_USER);
    console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '****** (Present)' : '(Missing)');

    if (!process.env.EMAIL_PASS) {
        console.error('ERROR: EMAIL_PASS is missing in .env file!');
        return;
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    try {
        console.log('Attempting to verify transporter connection...');
        await transporter.verify();
        console.log('SUCCESS: Transporter connection verification successful.');

        console.log('Attempting to send test email...');
        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.EMAIL_USER, // Send to self
            subject: 'Test Email - Debug',
            text: 'If you see this, email sending is working correctly.',
        });
        console.log('SUCCESS: Email sent!', info.messageId);
    } catch (error) {
        console.error('FAILURE: Email sending failed.');
        console.error(error);
    }
};

testEmail();
