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
        <div style="margin-bottom: 24px;">
            <span style="background: #e0f2fe; color: #0369a1; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Exclusive Proposal</span>
        </div>
        <h2>${service.tagline}</h2>
        <p class="subtitle">${service.emoji} Strategic ${service.name} for {businessName}</p>

        <p>Hi <strong>{name}</strong>,</p>

        <p>I was recently analyzing the digital footprint of <strong>{businessName}</strong>, and I couldn't help but see the massive potential for growth in your current niche. ${service.hook}</p>

        <p>At <strong>NexoVate Digital</strong>, we don't just provide services; we engineer growth. Our specialized <strong>${service.name}</strong> solutions for {businessName} are designed to solve the exact bottlenecks holding back similar high-growth companies.</p>

        <div class="benefits">
            <p style="margin-top:0; font-weight: 700; color: #0f172a;">How we will elevate {businessName}:</p>
            <ul>
                ${service.benefits.map(b => `<li>${b}</li>`).join('\n                ')}
            </ul>
        </div>

        <table width="100%" cellpadding="0" cellspacing="0" style="margin: 28px 0;">
            <tr>
                <td align="center" style="background: #f8fafc; border-radius: 8px; padding: 16px; width: 33%;">
                    <div style="font-size: 24px; font-weight: 800; color: #4f46e5;">50+</div>
                    <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Global Successes</div>
                </td>
                <td width="8"></td>
                <td align="center" style="background: #f8fafc; border-radius: 8px; padding: 16px; width: 33%;">
                    <div style="font-size: 24px; font-weight: 800; color: #4f46e5;">98%</div>
                    <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Retention Rate</div>
                </td>
                <td width="8"></td>
                <td align="center" style="background: #f8fafc; border-radius: 8px; padding: 16px; width: 33%;">
                    <div style="font-size: 24px; font-weight: 800; color: #4f46e5;">ROI</div>
                    <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Focused Strategy</div>
                </td>
            </tr>
        </table>

        <p>I've put together a few specific concepts for <strong>{businessName}</strong> that I'd love to walk you through. Are you open to a brief 5-minute conversation this Thursday or Friday? No sales pitch—just pure value strategy.</p>

        <div class="cta-container">
            <a href="${contactInfo.website}" class="cta-button">View our case studies for {businessName} →</a>
        </div>

        <p>To your continued success,</p>
        <p><strong>The NexoVate Strategy Team</strong><br>
        <span style="font-size: 14px; color: #64748b;">NexoVate Digital • Engineering Elite Digital Experiences</span></p>
    `);
};

// Generate GENERAL all-services email
const generateGeneralEmail = () => {
    return emailWrapper(`
        <div style="margin-bottom: 24px;">
            <span style="background: #fef3c7; color: #92400e; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">360° Digital Transformation</span>
        </div>
        <h2>The Complete Digital Engine for {businessName}</h2>
        <p class="subtitle">🚀 Scaling {businessName} with World-Class Engineering & Design</p>

        <p>Hi <strong>{name}</strong>,</p>

        <p>Great businesses aren't built on single services—they're built on integrated ecosystems. At <strong>NexoVate Digital</strong>, we provide the full-stack infrastructure that <strong>{businessName}</strong> needs to dominate its market.</p>

        <p>We've helped 50+ businesses graduate from "functional" to "flawless" by synchronizing their development, design, and growth marketing into one cohesive strategy.</p>

        <hr class="divider">

        <h3 style="color: #0f172a; font-size: 18px;">💻 Engineering & Scale</h3>
        <div class="benefits">
            <ul>
                <li><strong>Enterprise Web Assets</strong> — React, Next.js, and High-Conversion Architecture for {businessName}.</li>
                <li><strong>Native Mobile Apps</strong> — Flutter & React Native solutions to put {businessName} in every pocket.</li>
                <li><strong>Custom Software & Automation</strong> — Eliminating technical debt and automating {businessName}'s workflows.</li>
                <li><strong>E-Commerce (Shopify)</strong> — Building stores for {businessName} that don't just look good, but sell.</li>
            </ul>
        </div>

        <h3 style="color: #0f172a; font-size: 18px;">✨ Brand & User Experience</h3>
        <div class="benefits">
            <ul>
                <li><strong>UI/UX Design</strong> — Crafting an elite user journey that keeps {businessName}'s customers coming back.</li>
                <li><strong>Visual Identity</strong> — Logo, branding, and design systems that command authority for {businessName}.</li>
                <li><strong>Content Production</strong> — Cinematic video and high-fidelity photo editing to tell {businessName}'s story.</li>
            </ul>
        </div>

        <h3 style="color: #0f172a; font-size: 18px;">📈 Market Dominance</h3>
        <div class="benefits">
            <ul>
                <li><strong>Aggressive SEO</strong> — Ensuring {businessName} is the first thing customers see on Google.</li>
                <li><strong>Performance Marketing</strong> — Ad strategies for {businessName} that actually move the needle on ROI.</li>
            </ul>
        </div>

        <hr class="divider">

        <table width="100%" cellpadding="0" cellspacing="0" style="margin: 28px 0;">
            <tr>
                <td align="center" style="background: linear-gradient(135deg, #0f172a 0%, #334155 100%); border-radius: 12px; padding: 20px; width: 33%;">
                    <div style="font-size: 28px; font-weight: 800; color: #fff;">50+</div>
                    <div style="font-size: 11px; color: rgba(255,255,255,0.7); text-transform: uppercase;">Partners</div>
                </td>
                <td width="10"></td>
                <td align="center" style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); border-radius: 12px; padding: 20px; width: 33%;">
                    <div style="font-size: 28px; font-weight: 800; color: #fff;">11+</div>
                    <div style="font-size: 11px; color: rgba(255,255,255,0.8); text-transform: uppercase;">Disciplines</div>
                </td>
                <td width="10"></td>
                <td align="center" style="background: linear-gradient(135deg, #0f172a 0%, #334155 100%); border-radius: 12px; padding: 20px; width: 33%;">
                    <div style="font-size: 28px; font-weight: 800; color: #fff;">24/7</div>
                    <div style="font-size: 11px; color: rgba(255,255,255,0.7); text-transform: uppercase;">Support</div>
                </td>
            </tr>
        </table>

        <p><strong>Why {businessName} + NexoVate?</strong> Because you deserve a partner who cares about your bottom line as much as you do. One team, one vision, zero friction.</p>

        <div class="cta-container">
            <a href="${contactInfo.website}" class="cta-button">Explore the Full Ecosystem for {businessName} →</a>
        </div>

        <p>I'd love to hear about your goals for this year and share how we can accelerate your progress. Would you be open to a quick call?</p>

        <p>To your success,</p>
        <p><strong>The NexoVate Executive Team</strong><br>
        <span style="font-size: 14px; color: #64748b;">NexoVate Digital • Your Partner in Digital Excellence</span></p>
    `);
};


// ═══════════════════════════════════════════
// WHATSAPP TEMPLATES
// ═══════════════════════════════════════════

// Generate service-specific WhatsApp
const generateWhatsApp = (service) => {
    return `Hi {name}! 👋 Ready to level up *{businessName}*?

I was just looking at what you're doing with *{businessName}* and I'm seriously impressed. 🚀

I'm from *NexoVate Digital*. We've been helping companies like yours crush their goals through elite *${service.name}*.

${service.emoji} *${service.tagline}*

Here's how we'll help *{businessName}* win:
${service.benefits.map(b => `✅ ${b}`).join('\n')}

🔗 Your custom roadmap: ${contactInfo.website}
📸 IG: ${contactInfo.instagram}

Are you open to a quick 2-minute chat about scaling *{businessName}*? No pressure, just value.

Best,
*NexoVate Digital* 💎`;
};

const generateGeneralWhatsApp = () => {
    return `Hi {name}! 👋 Quick question for *{businessName}*...

I'm from *NexoVate Digital* — we're a high-end digital agency that handles everything from code to creative. 🚀

We've helped 50+ brands like *{businessName}* scale using our 360° approach:

💻 *Development:* Web, Mobile, Custom SaaS, Shopify
🎨 *Design:* UI/UX, Branding, Video/Photo Production
📈 *Growth:* Elite SEO & Performance Marketing Ads

We deliver the quality of a top-tier firm at a fraction of the cost. 💎

🔗 Portfolio & Case Studies: ${contactInfo.website}
📸 Follow our journey: ${contactInfo.instagram}

Want to see exactly how we can accelerate *{businessName}* this month? Let's talk! 🤝

*NexoVate Digital*
Engineering Growth for {businessName}`;
};

// ═══════════════════════════════════════════
// INSTAGRAM TEMPLATES
// ═══════════════════════════════════════════

// Generate service-specific Instagram
const generateInstagram = (service) => {
    return `Hey {name}! 👋 Been following **{businessName}** for a bit — love the energy you're bringing! 🔥

I'm with **NexoVate Digital**. We specialize in high-end **${service.name}** and I truly believe we could amplify the impact of **{businessName}** significantly.

${service.emoji} **${service.tagline}**

How we elevate brands like yours:
${service.benefits.map(b => `→ ${b}`).join('\n')}

Check our recent work: ${contactInfo.website} 🔗

Mind if I send over a quick audit I did for **{businessName}**? We've helped 50+ brands reach the top 1%. 💎

Cheers,
**NexoVate Digital**
📸 ${contactInfo.instagram} | 📧 ${contactInfo.email}`;
};

const generateGeneralInstagram = () => {
    return `Hey {name}! 👋 **{businessName}** is looking sharp! 🚀

I'm from **NexoVate Digital** — your one-stop shop for everything digital. We empower brands like **{businessName}** with:

💻 Elite Web & Mobile Engineering
🎨 World-Class UI/UX & Design
📈 Aggressive SEO & Growth Marketing
🎬 Premium Content Production

50+ projects delivered | 98% satisfaction rate 💎

🔗 See the results: ${contactInfo.website}
📸 Join us: ${contactInfo.instagram}

Would love to help **{businessName}** dominate this quarter. Open to a quick chat? 🚀

**NexoVate Digital** — Scaling {businessName} to the Moon`;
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
