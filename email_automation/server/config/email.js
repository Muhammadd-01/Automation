const nodemailer = require('nodemailer');

const sendEmail = async (to, subject, html, attachments = [], senderAuth = null) => {
    try {
        let transporterConfig;
        let fromAddress;

        if (senderAuth && senderAuth.user && senderAuth.pass) {
            // Use custom credentials
            console.log(`📧 Using custom sender: ${senderAuth.user}`);
            transporterConfig = {
                service: 'gmail',
                auth: {
                    user: senderAuth.user,
                    pass: senderAuth.pass,
                },
            };
            fromAddress = senderAuth.user;
        } else {
            // Use default environment credentials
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

        const mailOptions = {
            from: fromAddress,
            to,
            subject,
            html,
            attachments,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`Email sent: ${info.response}`);
        return true;
    } catch (error) {
        console.error(`Error sending email: ${error}`);
        return false;
    }
};

module.exports = sendEmail;
