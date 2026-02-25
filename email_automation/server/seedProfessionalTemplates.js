/**
 * Professional Hub Templates Seeder v2
 * Premium pitch templates with social links for NexoVate Digital.
 * Includes: 11 service-specific + 1 general all-services template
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
    phone: '+923128538773',
    instagram: '@your_instagram_username',
    facebook: 'your_facebook_username',
    linkedin: 'your_linkedin_username'
};

const services = [
    {
        id: 'software_development',
        name: 'Software Development',
        tagline: 'Custom-Built Systems That Scale',
        description: 'We build scalable and high-performance software systems using Laravel, .NET, Node.js, and Python — tailored for startups and enterprises at a fraction of global market rates.',
        keywords: 'Laravel, .NET, Node.js, Python, automation tools, dashboards',
        emoji: '💻',
        benefits: ['Custom CRM & ERP Systems', 'Process Automation Tools', 'SaaS Product Development', 'API Integrations & Legacy Modernization'],
        hook: 'Off-the-shelf software forces you to change your business. Custom software changes the game.'
    },
    {
        id: 'web_development',
        name: 'Full-Stack Web Development',
        tagline: 'Websites That Convert Visitors Into Customers',
        description: 'Modern, responsive, and SEO-friendly websites using React, Next.js, Angular, and TailwindCSS. From landing pages to full enterprise systems.',
        keywords: 'React, Next.js, Angular, TailwindCSS, fast, secure, futuristic',
        emoji: '🌐',
        benefits: ['Lightning-Fast Performance (Sub-second loads)', 'Mobile-First Responsive Design', 'SEO-Optimized Architecture', 'Conversion-Focused UI/UX'],
        hook: 'Your website is your hardest-working employee. It works 24/7 and is often the first impression people have of your brand.'
    },
    {
        id: 'mobile_dev',
        name: 'Mobile App Development',
        tagline: 'Put Your Business In Every Pocket',
        description: 'iOS & Android apps using Flutter and React Native — with seamless UI, smooth performance, and cloud-powered backends.',
        keywords: 'Flutter, React Native, iOS, Android, cross-platform',
        emoji: '📱',
        benefits: ['Native & Cross-Platform (iOS + Android)', 'Award-Winning UI/UX Design', 'Cloud-Powered Scalable Backend', 'Offline-First Architecture'],
        hook: 'The average person checks their phone 96 times a day. Are you there when they do?'
    },
    {
        id: 'graphic_design',
        name: 'Graphic & Brand Design',
        tagline: 'Visual Identity That Commands Attention',
        description: 'Branding kits to vector illustrations, our designers craft visuals that define your brand identity.',
        keywords: 'Branding, logos, vector art, identity',
        emoji: '🎨',
        benefits: ['Complete Brand Identity Systems', 'Marketing Collateral & Sales Decks', 'Social Media Asset Libraries', 'Packaging & Merchandise Design'],
        hook: 'People decide if they trust your brand in 0.05 seconds. That decision is based entirely on design.'
    },
    {
        id: 'uiux_design',
        name: 'UI/UX Design',
        tagline: 'Interfaces Users Actually Love',
        description: 'Sleek, user-friendly, and conversion-optimized interfaces backed by user research.',
        keywords: 'User research, wireframing, conversion-optimized',
        emoji: '✨',
        benefits: ['User Research & Journey Mapping', 'Wireframing & Interactive Prototyping', 'Conversion Rate Optimization', 'Design System Architecture'],
        hook: 'Good design is invisible. Bad design is unforgettable — and not in a good way.'
    },
    {
        id: 'photo_editing',
        name: 'Photo Editing & Retouching',
        tagline: 'Pixel-Perfect Visuals For Your Brand',
        description: 'Professional retouching, lighting fixes, and color correction for clean & branded visuals.',
        keywords: 'Retouching, color correction, branded visuals',
        emoji: '📸',
        benefits: ['Professional Product Photography Editing', 'Real Estate Virtual Staging', 'Portrait & Fashion Retouching', 'Batch Processing for E-Commerce'],
        hook: 'A single high-quality image can increase conversion by 40%. How do your product photos look?'
    },
    {
        id: 'video_editing',
        name: 'Video Production & Editing',
        tagline: 'Stories That Move People (And Markets)',
        description: 'Social media clips to cinematic edits — smooth transitions, effects, and full production.',
        keywords: 'Transitions, effects, cinematic, social media',
        emoji: '🎬',
        benefits: ['Brand Films & Commercials', 'Social Short-Form Content (Reels/TikTok)', 'Motion Graphics & Animations', 'Product Explainer Videos'],
        hook: 'Video is the #1 content format on every platform. If a picture is worth 1,000 words, a video is worth 1,000 sales.'
    },
    {
        id: 'seo_services',
        name: 'SEO Services',
        tagline: 'Dominate Search Results. Dominate Your Market.',
        description: 'Keyword research, backlinks, on-page optimization, and strategies that deliver real ranking results.',
        keywords: 'Keywords, backlinks, ranking, optimization',
        emoji: '🔍',
        benefits: ['Deep Keyword & Competitor Analysis', 'Technical Site Optimization', 'High-Quality Backlink Building', 'Local SEO & Google Business Profile'],
        hook: 'The best place to hide a dead body is page 2 of Google. The best place to build a business is page 1.'
    },
    {
        id: 'digital_marketing',
        name: 'Digital Marketing',
        tagline: 'Data-Driven Growth, Not Guesswork',
        description: 'Social media growth, ad campaigns, content marketing, and brand management.',
        keywords: 'Ad campaigns, social growth, content strategy',
        emoji: '📈',
        benefits: ['ROI-Focused Paid Advertising', 'Social Media Management & Growth', 'Content Marketing Strategy', 'Email Marketing Automation'],
        hook: 'Marketing used to be an art. Now it is a science. And we have the formula.'
    },
    {
        id: 'site_maintenance',
        name: 'Website Maintenance & Support',
        tagline: 'Keep Your Site Running at Peak Performance',
        description: 'Updates, security patches, and performance optimization to keep your site running smoothly.',
        keywords: 'Security, patches, optimization, updates',
        emoji: '🛡️',
        benefits: ['24/7 Uptime Monitoring', 'Security Patches & SSL Management', 'Performance Speed Optimization', 'Content Updates & Bug Fixes'],
        hook: 'A website without maintenance is like a car without oil changes — it is only a matter of time before it breaks down.'
    },
    {
        id: 'shopify_dev',
        name: 'Shopify Store Development',
        tagline: 'E-Commerce Stores That Print Money',
        description: 'Premium, high-converting Shopify stores — custom themes, product setup, payment integrations, and automation.',
        keywords: 'High-converting, Shopify, e-commerce, custom themes',
        emoji: '🛒',
        benefits: ['Custom Shopify Theme Development', 'High-Conversion Product Pages', 'Automated Inventory & Fulfillment', 'Payment Gateway Integration'],
        hook: 'The difference between a store that sells and one that struggles? Strategy, design, and speed. We deliver all three.'
    }
];

// ═══════════════════════════════════════════
// EMAIL TEMPLATES (HTML)
// ═══════════════════════════════════════════

const emailWrapper = (content) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body { font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif; line-height: 1.7; color: #1e293b; margin: 0; padding: 0; background-color: #f1f5f9; }
        .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 36px 40px; text-align: left; }
        .logo { font-size: 26px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; }
        .logo-sub { font-size: 13px; color: #94a3b8; margin-top: 4px; letter-spacing: 1px; text-transform: uppercase; }
        .content { padding: 40px; color: #334155; font-size: 16px; }
        h2 { color: #0f172a; font-size: 22px; font-weight: 700; margin-top: 0; margin-bottom: 8px; }
        .subtitle { color: #64748b; font-size: 14px; margin-bottom: 24px; }
        p { margin-bottom: 20px; }
        .benefits { background: #f8fafc; border-radius: 12px; padding: 24px; margin: 24px 0; border: 1px solid #e2e8f0; }
        .benefits ul { margin: 0; padding-left: 0; list-style: none; }
        .benefits li { margin-bottom: 14px; padding-left: 28px; position: relative; color: #334155; font-size: 15px; }
        .benefits li:before { content: "✓"; position: absolute; left: 0; color: #10b981; font-weight: 700; font-size: 16px; }
        .benefits li:last-child { margin-bottom: 0; }
        .cta-container { margin: 32px 0; text-align: center; }
        .cta-button { display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff !important; padding: 16px 40px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.3); }
        .divider { border: 0; border-top: 1px solid #f1f5f9; margin: 28px 0; }
        .stats { display: flex; justify-content: space-around; text-align: center; margin: 28px 0; padding: 20px; background: #f8fafc; border-radius: 12px; }
        .stat-item { flex: 1; }
        .stat-number { font-size: 24px; font-weight: 800; color: #4f46e5; }
        .stat-label { font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; }
        .footer { background: #0f172a; padding: 36px 40px; color: #94a3b8; font-size: 13px; }
        .social-row { margin-bottom: 20px; }
        .social-row a { color: #e2e8f0; text-decoration: none; margin-right: 20px; font-weight: 600; font-size: 13px; }
        .footer-contact p { margin: 4px 0; color: #94a3b8; font-size: 13px; }
        .footer-bottom { margin-top: 20px; padding-top: 20px; border-top: 1px solid #1e293b; font-size: 12px; color: #64748b; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">NexoVate Digital</div>
            <div class="logo-sub">Innovation • Design • Growth</div>
        </div>
        <div class="content">
            ${content}
        </div>
        <div class="footer">
            <div class="social-row">
                <a href="https://wa.me/${contactInfo.whatsapp.replace('+', '')}">💬 WhatsApp</a>
                <a href="https://instagram.com/${contactInfo.instagram.replace('@', '')}">📸 Instagram</a>
                <a href="https://facebook.com/${contactInfo.facebook}">👍 Facebook</a>
                <a href="https://linkedin.com/in/${contactInfo.linkedin}">💼 LinkedIn</a>
            </div>
            <div class="footer-contact">
                <p>🌐 <a href="${contactInfo.website}" style="color: #94a3b8;">${contactInfo.website}</a></p>
                <p>📧 ${contactInfo.email} &nbsp;|&nbsp; 📱 ${contactInfo.whatsapp}</p>
            </div>
            <div class="footer-bottom">
                © 2025 NexoVate Digital. All rights reserved.<br>
                You received this email because we believe in the potential of your business.
                <br><a href="#" style="color: #64748b; text-decoration: underline;">Unsubscribe</a>
            </div>
        </div>
    </div>
</body>
</html>`;


// Generate service-specific email
const generateEmail = (service) => {
    return emailWrapper(`
        <h2>${service.tagline}</h2>
        <p class="subtitle">${service.emoji} Expert ${service.name} by NexoVate Digital</p>

        <p>Hi <strong>{name}</strong>,</p>

        <p>${service.hook}</p>

        <p>At <strong>NexoVate Digital</strong>, we have helped dozens of ambitious businesses transform their digital presence. Our <strong>${service.name}</strong> solutions are designed to deliver measurable results while keeping your investment optimized.</p>

        <div class="benefits">
            <p style="margin-top:0; font-weight: 700; color: #0f172a;">What We Deliver:</p>
            <ul>
                ${service.benefits.map(b => `<li>${b}</li>`).join('\n                ')}
            </ul>
        </div>

        <table width="100%" cellpadding="0" cellspacing="0" style="margin: 28px 0;">
            <tr>
                <td align="center" style="background: #f8fafc; border-radius: 8px; padding: 16px; width: 33%;">
                    <div style="font-size: 24px; font-weight: 800; color: #4f46e5;">50+</div>
                    <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Projects Delivered</div>
                </td>
                <td width="8"></td>
                <td align="center" style="background: #f8fafc; border-radius: 8px; padding: 16px; width: 33%;">
                    <div style="font-size: 24px; font-weight: 800; color: #4f46e5;">98%</div>
                    <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Client Satisfaction</div>
                </td>
                <td width="8"></td>
                <td align="center" style="background: #f8fafc; border-radius: 8px; padding: 16px; width: 33%;">
                    <div style="font-size: 24px; font-weight: 800; color: #4f46e5;">24/7</div>
                    <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Support Available</div>
                </td>
            </tr>
        </table>

        <p>Would love to share some specific ideas tailored for your business. Are you open to a quick 5-minute chat this week? No pressure — just a friendly exploration of value.</p>

        <div class="cta-container">
            <a href="${contactInfo.website}" class="cta-button">View Our Portfolio →</a>
        </div>

        <p>Looking forward to connecting,</p>
        <p><strong>The NexoVate Team</strong><br>
        <span style="font-size: 14px; color: #64748b;">Excellence in Digital Innovation</span></p>
    `);
};

// Generate GENERAL all-services email
const generateGeneralEmail = () => {
    return emailWrapper(`
        <h2>Your Complete Digital Partner</h2>
        <p class="subtitle">🚀 Full-Service Digital Agency — One Team, Every Solution</p>

        <p>Hi <strong>{name}</strong>,</p>

        <p>In today's digital-first world, your business needs more than one solution — it needs a <strong>complete digital ecosystem</strong>. That is exactly what NexoVate Digital provides.</p>

        <p>We are a full-service digital innovation agency that handles <strong>everything</strong> — from the first pixel to the final deployment, and every marketing campaign in between.</p>

        <hr class="divider">

        <h3 style="color: #0f172a; font-size: 18px;">💻 Development & Engineering</h3>
        <div class="benefits">
            <ul>
                <li><strong>Full-Stack Web Development</strong> — React, Next.js, Angular, Node.js</li>
                <li><strong>Mobile App Development</strong> — Flutter & React Native (iOS + Android)</li>
                <li><strong>Custom Software & SaaS</strong> — Laravel, .NET, Python, Node.js</li>
                <li><strong>Shopify & E-Commerce</strong> — High-converting online stores</li>
                <li><strong>Website Maintenance</strong> — 24/7 monitoring, updates & security</li>
            </ul>
        </div>

        <h3 style="color: #0f172a; font-size: 18px;">🎨 Design & Creative</h3>
        <div class="benefits">
            <ul>
                <li><strong>UI/UX Design</strong> — Research-backed, conversion-optimized interfaces</li>
                <li><strong>Brand & Graphic Design</strong> — Logos, identity systems, marketing collateral</li>
                <li><strong>Photo Editing & Retouching</strong> — Professional product & portrait editing</li>
                <li><strong>Video Production</strong> — Brand films, Reels/TikTok, motion graphics</li>
            </ul>
        </div>

        <h3 style="color: #0f172a; font-size: 18px;">📈 Marketing & Growth</h3>
        <div class="benefits">
            <ul>
                <li><strong>SEO Services</strong> — Keyword strategy, backlinks, technical optimization</li>
                <li><strong>Digital Marketing</strong> — Paid ads, social media, content strategy</li>
                <li><strong>Email Marketing Automation</strong> — Nurture sequences that convert</li>
            </ul>
        </div>

        <hr class="divider">

        <table width="100%" cellpadding="0" cellspacing="0" style="margin: 28px 0;">
            <tr>
                <td align="center" style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); border-radius: 12px; padding: 20px; width: 25%;">
                    <div style="font-size: 28px; font-weight: 800; color: #fff;">50+</div>
                    <div style="font-size: 11px; color: rgba(255,255,255,0.8); text-transform: uppercase;">Projects</div>
                </td>
                <td width="8"></td>
                <td align="center" style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); border-radius: 12px; padding: 20px; width: 25%;">
                    <div style="font-size: 28px; font-weight: 800; color: #fff;">11+</div>
                    <div style="font-size: 11px; color: rgba(255,255,255,0.8); text-transform: uppercase;">Services</div>
                </td>
                <td width="8"></td>
                <td align="center" style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); border-radius: 12px; padding: 20px; width: 25%;">
                    <div style="font-size: 28px; font-weight: 800; color: #fff;">98%</div>
                    <div style="font-size: 11px; color: rgba(255,255,255,0.8); text-transform: uppercase;">Satisfaction</div>
                </td>
                <td width="8"></td>
                <td align="center" style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); border-radius: 12px; padding: 20px; width: 25%;">
                    <div style="font-size: 28px; font-weight: 800; color: #fff;">24/7</div>
                    <div style="font-size: 11px; color: rgba(255,255,255,0.8); text-transform: uppercase;">Support</div>
                </td>
            </tr>
        </table>

        <p><strong>Why choose us?</strong> Because we are not just freelancers — we are your long-term digital partner. One team, one vision, zero coordination headaches.</p>

        <div class="cta-container">
            <a href="${contactInfo.website}" class="cta-button">Explore All Services →</a>
        </div>

        <p>I would love to learn about the challenges you are facing and show you exactly how we can help. Open to a quick call?</p>

        <p>To your success,</p>
        <p><strong>The NexoVate Team</strong><br>
        <span style="font-size: 14px; color: #64748b;">Your Complete Digital Partner</span></p>
    `);
};


// ═══════════════════════════════════════════
// WHATSAPP TEMPLATES
// ═══════════════════════════════════════════

const generateWhatsApp = (service) => {
    return `Hi {name}! 👋

I came across your business and I am genuinely impressed by the work you are doing. 🚀

I am from *NexoVate Digital* — a premium digital agency. We specialize in *${service.name}* and I think we could help you scale even faster.

${service.emoji} *${service.tagline}*

Here is what we deliver:
${service.benefits.map(b => `✅ ${b}`).join('\n')}

🔗 See our work: ${contactInfo.website}
📧 Email: ${contactInfo.email}
📸 Instagram: ${contactInfo.instagram}
👍 Facebook: facebook.com/${contactInfo.facebook}

Would you be open to a quick 2-minute chat? No pressure at all!

Best,
*NexoVate Digital* 💎`;
};

const generateGeneralWhatsApp = () => {
    return `Hi {name}! 👋

I am reaching out from *NexoVate Digital* — a full-service digital agency that handles everything from development to marketing. 🚀

Here is what we offer:

💻 *Development:*
• Web Development (React, Next.js, Angular)
• Mobile Apps (Flutter, React Native)
• Custom Software & SaaS
• Shopify E-Commerce Stores

🎨 *Design:*
• UI/UX Design
• Brand & Graphic Design
• Video Production
• Photo Editing

📈 *Marketing:*
• SEO Services
• Digital Marketing & Ads
• Email Automation

We deliver premium quality at competitive rates — trusted by 50+ businesses globally. 💎

🔗 Portfolio: ${contactInfo.website}
📧 Email: ${contactInfo.email}
📸 Instagram: ${contactInfo.instagram}
👍 Facebook: facebook.com/${contactInfo.facebook}

Would you like to see how we can help your business grow? Let's chat! 🤝

*NexoVate Digital*
Your Complete Digital Partner`;
};


// ═══════════════════════════════════════════
// INSTAGRAM TEMPLATES
// ═══════════════════════════════════════════

const generateInstagram = (service) => {
    return `Hey {name}! 👋 Love what you are building! 🔥

I am with NexoVate Digital — we specialize in **${service.name}** and I think we could really amplify your brand.

${service.emoji} **${service.tagline}**

What we deliver:
${service.benefits.map(b => `→ ${b}`).join('\n')}

See our portfolio: ${contactInfo.website} 🔗

Mind if I send over a quick custom proposal? We have helped 50+ brands level up their digital game. 💎

Cheers,
**NexoVate Digital**
📸 ${contactInfo.instagram} | 📧 ${contactInfo.email}`;
};

const generateGeneralInstagram = () => {
    return `Hey {name}! 👋

I am from **NexoVate Digital** — a full-service digital agency. We do it ALL:

💻 Web & Mobile Development
🎨 UI/UX & Graphic Design
📈 SEO & Digital Marketing
🎬 Video & Photo Production
🛒 Shopify & E-Commerce

50+ projects delivered | 98% satisfaction rate 💎

🔗 ${contactInfo.website}
📸 ${contactInfo.instagram}

Would love to help you scale! Open to a quick chat? 🚀

**NexoVate Digital** — Your Complete Digital Partner`;
};


// ═══════════════════════════════════════════
// SEED FUNCTION (run with: node seedProfessionalTemplates.js)
// ═══════════════════════════════════════════

const seedData = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');

        // Clear all existing templates
        await WhatsAppTemplate.deleteMany({});
        await InstagramTemplate.deleteMany({});
        await Campaign.deleteMany({});
        console.log('🧹 Cleared all existing templates');

        const waTemplates = [];
        const igTemplates = [];
        const emailCampaigns = [];

        // ── Service-Specific Templates ──
        for (const service of services) {
            waTemplates.push({
                title: `${service.name} Pitch`,
                content: generateWhatsApp(service),
                category: service.id,
                sequenceDay: 0,
                active: true
            });

            igTemplates.push({
                title: `${service.name} Pitch`,
                content: generateInstagram(service),
                category: service.id,
                sequenceDay: 0,
                active: true
            });

            // NOTE: Titles should NOT contain {businessName} — the subject is
            // the first thing the recipient sees and must ALWAYS be clean.
            emailCampaigns.push({
                title: `${service.tagline} — NexoVate Digital`,
                content: generateEmail(service),
                category: service.id,
                sequenceDay: 0,
                active: true
            });
        }

        // ── General All-Services Template ──
        waTemplates.push({
            title: 'Complete Digital Services — All In One',
            content: generateGeneralWhatsApp(),
            category: 'general_services',
            sequenceDay: 0,
            active: true
        });

        igTemplates.push({
            title: 'Complete Digital Services — All In One',
            content: generateGeneralInstagram(),
            category: 'general_services',
            sequenceDay: 0,
            active: true
        });

        emailCampaigns.push({
            title: 'Your Complete Digital Partner — NexoVate Digital',
            content: generateGeneralEmail(),
            category: 'general_services',
            sequenceDay: 0,
            active: true
        });

        // ── Insert all ──
        await WhatsAppTemplate.insertMany(waTemplates);
        await InstagramTemplate.insertMany(igTemplates);
        await Campaign.insertMany(emailCampaigns);

        const total = waTemplates.length + igTemplates.length + emailCampaigns.length;
        console.log(`\n✅ Seeded ${total} professional templates!`);
        console.log(`   📧 ${emailCampaigns.length} Email Campaigns`);
        console.log(`   💬 ${waTemplates.length} WhatsApp Templates`);
        console.log(`   📸 ${igTemplates.length} Instagram Templates`);
        console.log(`   🌐 Includes 1 General All-Services template per channel`);
        console.log('\n🎉 Done. All templates include social links (Instagram, Facebook, LinkedIn).');

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding error:', error);
        process.exit(1);
    }
};

seedData();
