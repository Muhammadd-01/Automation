/**
 * General Service Templates Seeder
 * Run this script to create general-purpose templates for bulk sending
 * 
 * Usage: node seedGeneralTemplates.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

// Models
const WhatsAppTemplate = require('./models/WhatsAppTemplate');
const InstagramTemplate = require('./models/InstagramTemplate');
const Campaign = require('./models/Campaign');

const MONGO_URI = process.env.MONGO_URI;

// General service template content (covers all services)
const generalTemplateContent = `Hi {name}! 👋

I'm reaching out from *NexoVate Digital* — we're a full-service digital agency based in Pakistan 🇵🇰

We specialize in:
🖥️ Web & Software Development
📱 Mobile Apps (iOS & Android)
🎨 Graphic Design & UI/UX
🎬 Video & Photo Editing
📈 SEO & Digital Marketing
🛒 Shopify Store Development

I noticed your business {businessName} might benefit from our services.

Would you be open to a quick chat about how we can help you grow? We offer competitive rates with premium quality! 💪

Looking forward to connecting!

Best regards,
*NexoVate Digital*
nexovatedigital.co@gmail.com`;

const generalFollowUpContent = `Hi {name}! 👋

Just following up on my previous message. I hope it found you well!

At NexoVate, we've helped businesses like yours with:
✅ Custom websites & web apps
✅ Mobile app development
✅ Brand identity & design
✅ SEO & social media growth
✅ E-commerce solutions

Would love to discuss how we can help {businessName} achieve its goals.

Let me know if you'd like to schedule a quick call! 📞

Best,
*NexoVate Digital*`;

const seedTemplates = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');

        // Check if general templates already exist
        const existingWA = await WhatsAppTemplate.findOne({ category: 'general' });
        const existingIG = await InstagramTemplate.findOne({ category: 'general' });
        const existingEmail = await Campaign.findOne({ category: 'general' });

        if (!existingWA) {
            await WhatsAppTemplate.create([
                {
                    title: 'General Introduction',
                    content: generalTemplateContent,
                    category: 'general',
                    sequenceDay: 0,
                    active: true
                },
                {
                    title: 'General Follow-Up',
                    content: generalFollowUpContent,
                    category: 'general',
                    sequenceDay: 3,
                    active: true
                }
            ]);
            console.log('✅ WhatsApp general templates created');
        } else {
            console.log('⚠️ WhatsApp general templates already exist');
        }

        if (!existingIG) {
            await InstagramTemplate.create([
                {
                    title: 'General Introduction',
                    content: generalTemplateContent,
                    category: 'general',
                    sequenceDay: 0,
                    active: true
                },
                {
                    title: 'General Follow-Up',
                    content: generalFollowUpContent,
                    category: 'general',
                    sequenceDay: 3,
                    active: true
                }
            ]);
            console.log('✅ Instagram general templates created');
        } else {
            console.log('⚠️ Instagram general templates already exist');
        }

        if (!existingEmail) {
            await Campaign.create([
                {
                    title: 'NexoVate Digital Services',
                    content: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>Hi {name}! 👋</h2>
                        <p>I'm reaching out from <strong>NexoVate Digital</strong> — a full-service digital agency based in Pakistan.</p>
                        
                        <h3>Our Services Include:</h3>
                        <ul>
                            <li>🖥️ Web & Software Development</li>
                            <li>📱 Mobile Apps (iOS & Android)</li>
                            <li>🎨 Graphic Design & UI/UX</li>
                            <li>🎬 Video & Photo Editing</li>
                            <li>📈 SEO & Digital Marketing</li>
                            <li>🛒 Shopify Store Development</li>
                        </ul>
                        
                        <p>I noticed your business <strong>{businessName}</strong> might benefit from our services.</p>
                        <p>Would you be open to a quick chat about how we can help you grow?</p>
                        
                        <p>Best regards,<br><strong>NexoVate Digital</strong></p>
                    </div>`,
                    category: 'general',
                    sequenceDay: 0,
                    active: true
                },
                {
                    title: 'Following Up - NexoVate Digital',
                    content: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>Hi {name}! 👋</h2>
                        <p>Just following up on my previous email. I hope it found you well!</p>
                        
                        <p>At NexoVate, we've helped businesses like yours achieve their digital goals with:</p>
                        <ul>
                            <li>✅ Custom websites & web apps</li>
                            <li>✅ Mobile app development</li>
                            <li>✅ Brand identity & design</li>
                            <li>✅ SEO & social media growth</li>
                            <li>✅ E-commerce solutions</li>
                        </ul>
                        
                        <p>Would love to discuss how we can help <strong>{businessName}</strong> achieve its goals.</p>
                        
                        <p>Let me know if you'd like to schedule a quick call!</p>
                        
                        <p>Best,<br><strong>NexoVate Digital</strong></p>
                    </div>`,
                    category: 'general',
                    sequenceDay: 3,
                    active: true
                }
            ]);
            console.log('✅ Email general campaigns created');
        } else {
            console.log('⚠️ Email general campaigns already exist');
        }

        console.log('\n🎉 General templates seeding complete!');
        console.log('You can now use category "general" for bulk sending to any contact type.\n');

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding templates:', error);
        process.exit(1);
    }
};

seedTemplates();
