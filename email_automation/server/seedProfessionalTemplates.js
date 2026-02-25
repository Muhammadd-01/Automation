/**
 * Professional Hub Templates Seeder
 * This script seeds 33 service-specific templates (Email, WhatsApp, Instagram)
 * for the 11 major services offered by NexoVate Digital.
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const WhatsAppTemplate = require('./models/WhatsAppTemplate');
const InstagramTemplate = require('./models/InstagramTemplate');
const Campaign = require('./models/Campaign');

const MONGO_URI = process.env.MONGO_URI;

const contactInfo = {
    website: 'https://nexovate-digital.vercel.app/',
    email: 'contactnexovate@gmail.com',
    whatsapp: '+923128538773',
    phone: '+923128538773'
};

const services = [
    {
        id: 'software_development',
        name: 'Software Development',
        description: 'We build scalable and high-performance software systems using Laravel, .NET, Node.js, and Python — tailored for startups and enterprises at a fraction of global market rates.',
        keywords: 'Laravel, .NET, Node.js, Python, automation tools, dashboards'
    },
    {
        id: 'web_development',
        name: 'Full-Stack Web Development',
        description: 'Modern, responsive, and SEO-friendly websites using React, Next.js, Angular, and TailwindCSS. From landing pages to full enterprise systems.',
        keywords: 'React, Next.js, Angular, TailwindCSS, fast, secure, futuristic'
    },
    {
        id: 'mobile_dev',
        name: 'Mobile App Development',
        description: 'iOS & Android apps using Flutter and React Native — with seamless UI, smooth performance, and cloud-powered backends.',
        keywords: 'Flutter, React Native, iOS, Android, cross-platform'
    },
    {
        id: 'graphic_design',
        name: 'Graphic & Vector Design',
        description: 'Branding kits to vector illustrations, our designers craft visuals that define your brand identity.',
        keywords: 'Branding, logos, vector art, identity'
    },
    {
        id: 'uiux_design',
        name: 'UI/UX Design',
        description: 'Sleek, user-friendly, and conversion-optimized interfaces backed by user research.',
        keywords: 'User research, wireframing, conversion-optimized'
    },
    {
        id: 'photo_editing',
        name: 'Photo Editing',
        description: 'Professional retouching, lighting fixes, and color correction for clean & branded visuals.',
        keywords: 'Retouching, color correction, branded visuals'
    },
    {
        id: 'video_editing',
        name: 'Video Editing',
        description: 'Social media clips to cinematic edits — smooth transitions, effects, and full production.',
        keywords: 'Transitions, effects, cinematic, social media'
    },
    {
        id: 'seo_services',
        name: 'SEO Services',
        description: 'Keyword research, backlinks, on-page optimization, and strategies that deliver real ranking results.',
        keywords: 'Keywords, backlinks, ranking, optimization'
    },
    {
        id: 'digital_marketing',
        name: 'Digital Marketing',
        description: 'Social media growth, ad campaigns, content marketing, and brand management.',
        keywords: 'Ad campaigns, social growth, content strategy'
    },
    {
        id: 'site_maintenance',
        name: 'Website Maintenance & Support',
        description: 'Updates, security patches, and performance optimization to keep your site running smoothly.',
        keywords: 'Security, patches, optimization, updates'
    },
    {
        id: 'shopify_dev',
        name: 'Shopify Store Development',
        description: 'Premium, high-converting Shopify stores — custom themes, product setup, payment integrations, and automation.',
        keywords: 'High-converting, Shopify, e-commerce, custom themes'
    }
];

// Helper to generate professional HTML email
const generateEmail = (service) => {
    return `<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.6;">
        <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #000; font-size: 28px; margin-bottom: 10px;">Transform Your Digital Presence</h1>
            <p style="color: #666; font-size: 16px;">Expert ${service.name} by NexoVate Digital</p>
        </div>
        
        <p>Hi {name},</p>
        
        <p>I hope you're having an excellent week! I'm reaching out because I noticed the amazing work you're doing at <strong>{businessName}</strong>. 🚀</p>
        
        <p>At <strong>NexoVate Digital</strong>, we've helped dozens of businesses scale their digital footprint. Our <strong>${service.name}</strong> solutions are specifically designed to drive growth while keeping costs optimized.</p>
        
        <div style="background-color: #f9f9f9; border-left: 4px solid #000; padding: 20px; margin: 25px 0;">
            <p style="margin-top: 0;"><strong>What we offer:</strong></p>
            <p style="margin-bottom: 0;">${service.description}</p>
        </div>
        
        <p>Whether you need a full enterprise system or a specialized tool, we deliver <strong>fast, secure, and futuristic</strong> solutions using the latest tech stacks like ${service.keywords}.</p>
        
        <div style="margin: 35px 0; text-align: center;">
            <a href="${contactInfo.website}" style="background-color: #000; color: #fff; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">View Our Portfolio</a>
        </div>
        
        <p>Would you be open to a 5-minute chat to discuss how we can take <strong>{businessName}</strong> to the next level? No pressure, just a quick exploration of value.</p>
        
        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
        
        <div style="font-size: 14px; color: #888;">
            <p style="margin-bottom: 5px;"><strong>Let's Connect:</strong></p>
            <p style="margin: 2px 0;">🌐 Website: <a href="${contactInfo.website}" style="color: #000;">nexovate-digital.app</a></p>
            <p style="margin: 2px 0;">📧 Email: ${contactInfo.email}</p>
            <p style="margin: 2px 0;">📱 WhatsApp/Phone: ${contactInfo.whatsapp}</p>
        </div>
        
        <p style="font-size: 12px; color: #bbb; margin-top: 25px;">You're receiving this because of the great impact your business is making. We'd love to be part of your growth story!</p>
    </div>`;
};

// Helper to generate high-converting WhatsApp message
const generateWhatsApp = (service) => {
    return `Hi {name}! 👋 I noticed the great things you're doing with *{businessName}*. 🚀

I'm from *NexoVate Digital* 🇵🇰. We specialize in *${service.name}* and I'd love to help you scale!

💡 *Our Service:* ${service.description}
🛠️ *Tech:* ${service.keywords}

Why us? We deliver premium, enterprise-grade quality at a fraction of global rates. 💸💎

Check out our work: ${contactInfo.website}

Would you be open to a quick 2-minute chat? 📞

Best, 
*NexoVate Digital*
WhatsApp: ${contactInfo.whatsapp}`;
};

// Helper to generate engaging Instagram message
const generateInstagram = (service) => {
    return `Hi {name}! 👋 Love the content you're putting out with *{businessName}*! 🔥

I'm with **NexoVate Digital**. We build futuristic digital platforms and I think we could really level up your brand with our **${service.name}**.

✨ **Our Expertise:** ${service.description}
🚀 **Impact:** Specialized for startups & enterprises looking for high performance.

See what we've built: ${contactInfo.website} 🔗

Mind if I send over a quick proposal or we have a brief chat? 📥

Cheers,
**NexoVate Digital**
IG/WhatsApp: ${contactInfo.whatsapp}`;
};

const seedData = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');

        // Clear existing service-specific templates to avoid duplicates
        // But keep 'general' templates
        const categories = services.map(s => s.id);

        await WhatsAppTemplate.deleteMany({ category: { $in: categories } });
        await InstagramTemplate.deleteMany({ category: { $in: categories } });
        await Campaign.deleteMany({ category: { $in: categories } });

        console.log('🧹 Cleaned up old service-specific templates');

        const waTemplates = [];
        const igTemplates = [];
        const emailCampaigns = [];

        for (const service of services) {
            // WhatsApp
            waTemplates.push({
                title: `${service.name} Outreach`,
                content: generateWhatsApp(service),
                category: service.id,
                sequenceDay: 0,
                active: true
            });

            // Instagram
            igTemplates.push({
                title: `${service.name} Outreach`,
                content: generateInstagram(service),
                category: service.id,
                sequenceDay: 0,
                active: true
            });

            // Email (Campaign)
            emailCampaigns.push({
                title: `Premium ${service.name} for {businessName}`,
                content: generateEmail(service),
                category: service.id,
                sequenceDay: 0,
                active: true
            });
        }

        await WhatsAppTemplate.insertMany(waTemplates);
        await InstagramTemplate.insertMany(igTemplates);
        await Campaign.insertMany(emailCampaigns);

        console.log(`✅ Seeded ${services.length * 3} professional templates!`);
        console.log('🎉 Done.');

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding error:', error);
        process.exit(1);
    }
};

seedData();
