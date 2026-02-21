const nodemailer = require("nodemailer");
const sgMail = require("@sendgrid/mail");

let transport = null;
let usingSendGrid = false;

function getMailer() {
    if (process.env.SENDGRID_API_KEY) {
        if (!usingSendGrid) {
            sgMail.setApiKey(process.env.SENDGRID_API_KEY);
            usingSendGrid = true;
            console.log("[Mailer] Using SendGrid");
        }
        return null;
    }
    if (!transport) {
        transport = nodemailer.createTransport({
            host: process.env.SMTP_HOST || "smtp.gmail.com",
            port: parseInt(process.env.SMTP_PORT || "587"),
            secure: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
        console.log("[Mailer] Using SMTP:", process.env.SMTP_HOST);
    }
    return transport;
}

async function sendEmail({ to, subject, html, from, fromName }) {
    const fromEmail = from || process.env.FROM_EMAIL || "noreply@autosuite.app";
    const displayName = fromName || process.env.FROM_NAME || "AutoSuite";

    if (process.env.SENDGRID_API_KEY) {
        getMailer();
        await sgMail.send({
            to,
            from: { email: fromEmail, name: displayName },
            subject,
            html,
        });
    } else {
        const t = getMailer();
        await t.sendMail({
            from: `"${displayName}" <${fromEmail}>`,
            to,
            subject,
            html,
        });
    }
}

function replacePlaceholders(content, contact) {
    return content
        .replace(/\{name\}/g, contact.name || "There")
        .replace(/\{email\}/g, contact.email || "")
        .replace(/\{businessName\}/g, contact.businessName || "your company")
        .replace(/\{category\}/g, contact.category || "");
}

module.exports = { sendEmail, replacePlaceholders };
