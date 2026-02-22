require('dotenv').config();
const path = require('path');
const fs = require('fs');
const sendEmail = require('./config/email');
const { sendWhatsAppMessage, initializeWhatsApp } = require('./config/whatsapp');

// ==========================================
// 📝 INPUTS - CONFIGURE THESE BEFORE RUNNING
// ==========================================

const JOB_ROLE = "Flutter Developer"; // e.g. "Software Engineer"
const MY_NAME = "Muhammad"; // Your Name
const MY_PHONE = "+92 300 1234567"; // Your basic contact info
const LINKEDIN_URL = "https://linkedin.com/in/yourprofile";

// Path to your CV file (PDF or DOCX)
// Ensure this file exists!
const CV_PATH = path.join(__dirname, 'my_cv.pdf');

// LIST OF CONTACTS
const CONTACTS = [
    {
        name: "Hiring Manager",
        company: "Tech Corp",
        email: "recruiter@example.com",
        phone: "+923000000000", // International format without spaces/dashes if possible
        method: "both" // 'email', 'whatsapp', or 'both'
    },
    // Add more contacts here...
];

// ==========================================
// 📧 EMAIL TEMPLATE
// ==========================================
const generateEmailSubject = (role, company) => `Job Application – ${role} – ${MY_NAME}`;

const generateEmailBody = (contact, role, company) => `
<p>Dear ${contact.name || 'Hiring Manager'},</p>

<p>I hope you are having a productive week.</p>

<p>I am writing to express my interest in the <strong>${role}</strong> position${company ? ` at <strong>${company}</strong>` : ''}. 
With a strong background in <strong>Flutter, Firebase, and Clean Architecture</strong>, I am confident in my ability to contribute effectively to your engineering team.</p>

<p>Please find my CV attached for your review. I would welcome the opportunity to discuss how my skills align with your team's needs.</p>

<p>Best regards,</p>

<p><strong>${MY_NAME}</strong><br>
${MY_PHONE}<br>
<a href="${LINKEDIN_URL}">${LINKEDIN_URL}</a></p>
`;

// ==========================================
// 📱 WHATSAPP TEMPLATE
// ==========================================
const generateWhatsAppMessage = (contact, role, company) => {
    return `Hello ${contact.name || 'there'} 👋,

I hope you're doing well.

I’m reaching out regarding the *${role}* opportunity${company ? ` at *${company}*` : ''}. I have attached my CV for your consideration—I specialize in Flutter, Supabase, and scalable app development.

Thank you for your time!

Best,
${MY_NAME}`;
};


// ==========================================
// 🚀 MAIN SCRIPT
// ==========================================

const main = async () => {
    console.log('🚀 Starting Outreach Script...');

    // Validate CV existence
    if (!fs.existsSync(CV_PATH)) {
        console.error(`❌ CV file not found at: ${CV_PATH}`);
        console.error('   Please place your CV file there or update CV_PATH in the script.');
        process.exit(1);
    }

    // Initialize WhatsApp if needed
    const hasWhatsApp = CONTACTS.some(c => c.method === 'whatsapp' || c.method === 'both');
    if (hasWhatsApp) {
        console.log('📱 Initializing WhatsApp...');
        await initializeWhatsApp();
    }

    // Process Contacts
    for (const [index, contact] of CONTACTS.entries()) {
        console.log(`\n--------------------------------------------`);
        console.log(`👤 Processing Contact ${index + 1}/${CONTACTS.length}: ${contact.name} (${contact.company})`);

        // 1. Send Email
        if ((contact.method === 'email' || contact.method === 'both') && contact.email) {
            console.log(`📧 Sending Email to ${contact.email}...`);
            const subject = generateEmailSubject(JOB_ROLE, contact.company);
            const html = generateEmailBody(contact, JOB_ROLE, contact.company);

            const attachments = [{
                filename: `${MY_NAME.replace(/\s+/g, '_')}_CV.pdf`,
                path: CV_PATH
            }];

            await sendEmail(contact.email, subject, html, attachments);
            // Add a small delay for polite email server behavior
            await new Promise(r => setTimeout(r, 2000));
        }

        // 2. Send WhatsApp
        if ((contact.method === 'whatsapp' || contact.method === 'both') && contact.phone) {
            console.log(`📱 Sending WhatsApp to ${contact.phone}...`);
            const message = generateWhatsAppMessage(contact, JOB_ROLE, contact.company);

            await sendWhatsAppMessage(contact.phone, message, CV_PATH);
            // Random delay between 10-20 seconds to be safe (human behavior)
            const delay = Math.floor(Math.random() * 10000) + 10000;
            console.log(`⏳ Waiting ${delay / 1000}s before next action...`);
            await new Promise(r => setTimeout(r, delay));
        }
    }

    console.log('\n✅ Outreach Complete!');
    process.exit(0);
};

main().catch(err => {
    console.error('Fatal Error:', err);
    process.exit(1);
});
