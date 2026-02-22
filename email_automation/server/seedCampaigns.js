const mongoose = require('mongoose');
const Campaign = require('./models/Campaign');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

// Premium Letterhead Style Template
const emailWrapper = (content) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        body { font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 0; background-color: #f1f5f9; }
        .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; }
        .header { background: #ffffff; padding: 32px 40px; border-bottom: 1px solid #f1f5f9; text-align: left; display: flex; align-items: center; justify-content: space-between; }
        .logo { font-size: 24px; font-weight: 800; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; letter-spacing: -0.5px; }
        .content { padding: 40px; color: #334155; font-size: 16px; }
        h2 { color: #0f172a; font-size: 20px; font-weight: 700; margin-top: 0; }
        p { margin-bottom: 24px; }
        ul { margin-bottom: 24px; padding-left: 20px; }
        li { margin-bottom: 12px; color: #475569; position: relative; }
        .button-container { margin: 32px 0; text-align: left; }
        .cta-button { display: inline-block; background: #0f172a; color: #ffffff !important; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.15); transition: all 0.2s; }
        .cta-button:hover { background: #1e293b; transform: translateY(-2px); box-shadow: 0 6px 16px rgba(15, 23, 42, 0.2); }
        .footer { background: #f8fafc; padding: 32px 40px; text-align: left; border-top: 1px solid #f1f5f9; }
        .footer-text { font-size: 13px; color: #94a3b8; line-height: 1.5; margin-bottom: 16px; }
        .social-links a { color: #64748b; text-decoration: none; margin-right: 16px; font-size: 13px; font-weight: 500; }
        .tagline { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; font-weight: 700; margin-bottom: 8px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">Nexovate Digital</div>
        </div>
        <div class="content">
            ${content}
        </div>
        <div class="footer">
            <div class="tagline">Connect With Us</div>
            <div class="social-links">
                <a href="https://wa.me/923128538773">WhatsApp</a>
                <a href="https://instagram.com/nexovatedigital">Instagram</a>
                <a href="https://nexovatedigital.com">Website</a>
            </div>
            <p class="footer-text" style="margin-top: 24px;">
                © 2025 Nexovate Digital. Transforming businesses globally.<br>
                You received this email because you connected with our team.
            </p>
            <p class="footer-text">
                <a href="#" style="color: #cbd5e1; text-decoration: underline;">Unsubscribe</a>
            </p>
        </div>
    </div>
</body>
</html>
`;

const campaigns = [
    // 1. WEB DEVELOPMENT - "The Digital First Impression"
    {
        title: "Is {businessName}'s Website Driving Growth?",
        category: "web_development",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hi <strong>{name}</strong>,</p>
            <p>Your website is your hardest-working employee. It operates 24/7/365, never takes a vacation, and is often the very first interaction a potential client has with <strong>{businessName}</strong>.</p>
            
            <p>But does it truly reflect the quality of your business?</p>

            <p>At <strong>Nexovate Digital</strong>, we don't just build websites; we build digital growth engines. Our bespoke development approach ensures:</p>
            
            <ul>
                <li>✨ <strong>Distinctive Brand Identity</strong> - Stand out in a crowded market</li>
                <li>⚡ <strong>Elite Performance</strong> - Sub-second load times that Google loves</li>
                <li>📱 <strong>Seamless Experience</strong> - Flawless functionality on every device</li>
                <li>🎯 <strong>Conversion Focus</strong> - Design psychology that turns visitors into buyers</li>
            </ul>
            
            <p>We've helped businesses like yours transform their online presence from a simple brochure to a powerful revenue generator.</p>

            <div class="button-container">
                <a href="https://nexovatedigital.com/web-development" class="cta-button">Review Our Portfolio</a>
            </div>

            <p>I'd love to share some specific ideas for {businessName}. Are you open to a brief conversation this week?</p>
            
            <p>Best regards,</p>
            <p><strong>The Nexovate Team</strong><br>
            <span style="font-size: 14px; color: #64748b;">Excellence in Digital Innovation</span></p>
        `)
    },

    // 2. MOBILE APPLICATIONS - "The Pocket Revolution"
    {
        title: "Putting {businessName} in Your Customer's Pocket",
        category: "mobile_application",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hello <strong>{name}</strong>,</p>
            <p>The average person spends over 4 hours a day on their mobile device. If you're not there, you're missing the conversation.</p>
            
            <p>A custom mobile application isn't just a trend—it's a direct channel to your customer's loyalty. Whether you need a customer-facing marketplace or an internal efficiency tool, <strong>Nexovate Digital</strong> delivers engineering excellence.</p>

            <p><strong>Why top brands choose us for mobile:</strong></p>
            <ul>
                <li>🚀 <strong>Native & Cross-Platform Mastery</strong> (iOS, Android, React Native)</li>
                <li>💎 <strong>Award-Winning UI/UX</strong> that users intuitively understand</li>
                <li>🔒 <strong>Bank-Grade Security</strong> to protect your data</li>
                <li>📈 <strong>Scalable Architecture</strong> ready for millions of users</li>
            </ul>
            
            <div class="button-container">
                <a href="https://wa.me/923128538773" class="cta-button">Discuss Your App Idea</a>
            </div>

            <p>Let's turn your vision into a product that users love.</p>
            
            <p>Warmly,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 3. DIGITAL MARKETING - "The Growth Catalyst"
    {
        title: "Stop Guessing. Start Growing.",
        category: "digital_marketing",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hi <strong>{name}</strong>,</p>
            <p>Marketing used to be an art. Now, it's a science. And for <strong>{businessName}</strong>, the formula for growth is waiting to be unlocked.</p>
            
            <p>At Nexovate Digital, we reject "spray and pray" tactics. We engineer data-driven campaigns that target your ideal customer with laser precision.</p>

            <p><strong>Our Full-Stack Growth Strategy:</strong></p>
            <ul>
                <li>🎯 <strong>Precision PPC</strong> - Ad spend that actually returns profit</li>
                <li>🔍 <strong>Technical SEO</strong> - Dominating search results organically</li>
                <li>📊 <strong>Analytics & Insights</strong> - Decisions based on data, not gut feeling</li>
                <li>🤝 <strong>Social Strategy</strong> - Building communities, not just follower counts</li>
            </ul>

            <p>Our clients typically see a <strong>3x ROI within the first 90 days</strong>. Ready to see what we can do for you?</p>

            <div class="button-container">
                <a href="https://nexovatedigital.com/strategy-call" class="cta-button">Get Your Free Growth Audit</a>
            </div>

            <p>To your success,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 4. E-COMMERCE - "The Storefront of the Future"
    {
        title: "Is {businessName} ready for the future of retail?",
        category: "ecommerce",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Dear <strong>{name}</strong>,</p>
            <p>The rules of retail have changed forever. Your digital storefront is now your flagship store.</p>
            
            <p>For <strong>{businessName}</strong>, a generic template store creates a generic customer experience. You need a commerce platform that sells as hard as your best salesperson.</p>

            <p><strong>We build e-commerce experiences that convert:</strong></p>
            <ul>
                <li>🛒 <strong>High-Conversion Funnels</strong> optimizing every click</li>
                <li>💳 <strong>Frictionless Checkout</strong> reducing cart abandonment</li>
                <li>📦 <strong>Smart Inventory Systems</strong> automating your operations</li>
                <li>🎨 <strong>Bespoke Design</strong> reflecting your brand's unique value</li>
            </ul>

            <div class="button-container">
                <a href="https://nexovatedigital.com/ecommerce" class="cta-button">Scale Your Sales Today</a>
            </div>

            <p>Let's build a store that never sleeps.</p>
            
            <p>Best,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 5. GRAPHIC DESIGN - "Visual Brilliance"
    {
        title: "Design That Speaks Louder Than Words",
        category: "graphic_design",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hi <strong>{name}</strong>,</p>
            <p>In a split second, your customer decides if they trust <strong>{businessName}</strong>. That decision isn't based on your product—it's based on your design.</p>
            
            <p>Great design isn't just decoration. It's communication. It's credibility. It's value.</p>

            <p><strong>Elevate your brand with Nexovate:</strong></p>
            <ul>
                <li>🎨 <strong>Brand Identity Systems</strong> - Logos, typography, and color palettes that tell a story</li>
                <li>📄 <strong>Marketing Collateral</strong> - Brochures and decks that close deals</li>
                <li>📱 <strong>Social Assets</strong> - Scroll-stopping visuals for every platform</li>
                <li>📦 <strong>Packaging Design</strong> - Unboxing experiences customers share</li>
            </ul>

            <div class="button-container">
                <a href="https://nexovatedigital.com/portfolio" class="cta-button">View Our Creative Work</a>
            </div>

            <p>Let's make {businessName} unforgettable.</p>
            
            <p>Creatively yours,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 6. VIDEO PRODUCTION
    {
        title: "Tell {businessName}'s Story in Motion",
        category: "video_production",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hello <strong>{name}</strong>,</p>
            <p>If a picture is worth a thousand words, a video is worth a thousand sales.</p>
            
            <p>Video is the language of the modern internet. It builds trust faster than any other medium. Is <strong>{businessName}</strong> part of the conversation?</p>

            <p><strong>From concept to final cut, we deliver:</strong></p>
            <ul>
                <li>🎬 <strong>Brand Films</strong> that articulate your vision</li>
                <li>📱 <strong>Social Shorts</strong> optimized for viral reach (Reels/TikTok)</li>
                <li>🎓 <strong>Product Explainers</strong> that simplify the complex</li>
                <li>🎞️ <strong>Motion Graphics</strong> that captivate and inform</li>
            </ul>

            <div class="button-container">
                <a href="https://nexovatedigital.com/video" class="cta-button">See Our Showreel</a>
            </div>

            <p>Let's create content that moves people.</p>
            
            <p>Best,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 7. CONTENT WRITING
    {
        title: "Words That Work for {businessName}",
        category: "content_writing",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hi <strong>{name}</strong>,</p>
            <p>You have a great product. But are you telling the right story?</p>
            
            <p>In the digital noise, clarity is power. At Nexovate Digital, we craft copy that doesn't just fill space—it drives action.</p>

            <p><strong>Our Content Expertise:</strong></p>
            <ul>
                <li>✍️ <strong>Thought Leadership</strong> articles that build authority</li>
                <li>🎯 <strong>Sales Copy</strong> that addresses pain points and closes deals</li>
                <li>📧 <strong>Email Sequences</strong> that nurture leads on autopilot</li>
                <li>🌐 <strong>Website Content</strong> optimized for both humans and search engines</li>
            </ul>

            <div class="button-container">
                <a href="https://nexovatedigital.com/content" class="cta-button">Get a Content Strategy</a>
            </div>

            <p>Let's find the right words for {businessName}.</p>
            
            <p>Sincerely,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 8. SEO SERVICES
    {
        title: "Ranking #1 Matters.",
        category: "seo_services",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hi <strong>{name}</strong>,</p>
            <p>The best place to hide a dead body is the second page of Google. The best place to build a business is the first.</p>
            
            <p>Is <strong>{businessName}</strong> invisible to the customers searching for you right now?</p>

            <p><strong>Our SEO Methodology:</strong></p>
            <ul>
                <li>🔍 <strong>Deep Keyword Strategy</strong> - Targeting high-intent buyers, not just traffic</li>
                <li>🔧 <strong>Technical Optimization</strong> - Creating a foundation Google trusts</li>
                <li>🔗 <strong>Authority Building</strong> - High-quality backlinks from reputable sources</li>
                <li>📍 <strong>Local Domination</strong> - Owning your geographic market</li>
            </ul>

            <div class="button-container">
                <a href="https://nexovatedigital.com/seo-audit" class="cta-button">Get Your Free SEO Audit</a>
            </div>

            <p>Let's verify your visibility.</p>
            
            <p>Best,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 9. SOFTWARE DEVELOPMENT
    {
        title: "Custom Software Built for {businessName}",
        category: "software_development",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Dear <strong>{name}</strong>,</p>
            <p>Off-the-shelf software forces you to change your business. <strong>Custom software changes the game.</strong></p>
            
            <p>For <strong>{businessName}</strong>, efficiency isn't just about saving time—it's about competitive advantage. Nexovate Digital engineers bespoke solutions that fit your operations like a glove.</p>

            <p><strong>Enterprise-Grade Solutions:</strong></p>
            <ul>
                <li>💻 <strong>Internal Dashboards</strong> & CRM Systems</li>
                <li>🤖 <strong>Process Automation</strong> Tools</li>
                <li>☁️ <strong>SaaS Product Development</strong></li>
                <li>🔌 <strong>API Integrations</strong> & Legacy Modernization</li>
            </ul>

            <div class="button-container">
                <a href="https://nexovatedigital.com/contact" class="cta-button">Consult Our Architects</a>
            </div>

            <p>Let's build the infrastructure for your next stage of growth.</p>
            
            <p>Regards,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 10. VECTOR ART & ILLUSTRATION
    {
        title: "Stunning Illustration & Vector Art for {businessName}",
        category: "vector_art",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hi <strong>{name}</strong>,</p>
            <p>Stock photos are forgettable. Custom art is iconic.</p>
            
            <p>Is <strong>{businessName}</strong> blending in when you should be standing out? Our studio creates bespoke vector art and illustrations that give your brand a unique visual voice.</p>

            <p><strong>Our Artistic Services:</strong></p>
            <ul>
                <li>🎨 <strong>Custom Illustrations</strong> for web & print</li>
                <li>📦 <strong>Product Visualization</strong></li>
                <li>🖼️ <strong>Infographics</strong> that explain complex data simply</li>
                <li>👕 <strong>Merchandise Design</strong> people actually want to wear</li>
            </ul>

            <div class="button-container">
                <a href="https://nexovatedigital.com/illustration" class="cta-button">View Art Guidelines</a>
            </div>

            <p>Let's draw some attention to your brand.</p>
            
            <p>Creatively,</p>
            <p><strong>The Nexovate Design Studio</strong></p>
        `)
    },

    // 11. VIRTUAL ASSISTANT
    {
        title: "Reclaim Your Time, {name}",
        category: "virtual_assistant",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hello <strong>{name}</strong>,</p>
            <p>As a business leader, your time is $500/hour. Why are you spending it on $20/hour tasks?</p>
            
            <p><strong>Nexovate Virtual Assistants</strong> are elite, managed professionals who handle the noise so you can focus on the signal.</p>

            <p><strong>What we handle for you:</strong></p>
            <ul>
                <li>📧 <strong>Inbox Management</strong> - Inbox Zero, every day</li>
                <li>📅 <strong>Calendar Scheduling</strong> - No more back-and-forth emails</li>
                <li>📊 <strong>Data Entry & Research</strong> - Accurate and fast</li>
                <li>📞 <strong>Customer Support</strong> - 24/7 coverage</li>
            </ul>

            <div class="button-container">
                <a href="https://nexovatedigital.com/va" class="cta-button">Meet Your New Assistant</a>
            </div>

            <p>Let's get you back to leading <strong>{businessName}</strong>.</p>
            
            <p>Best,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    },

    // 12. GENERAL SERVICES (Fallback)
    {
        title: "Partnering for {businessName}'s Success",
        category: "general_services",
        sequenceDay: 0,
        active: true,
        content: emailWrapper(`
            <p>Hi <strong>{name}</strong>,</p>
            <p>Thank you for connecting with <strong>Nexovate Digital</strong>. We admire what you're building at <strong>{businessName}</strong>.</p>
            
            <p>Digital transformation is a journey, and you shouldn't walk it alone. As a full-service innovation agency, we align technology, design, and strategy to drive measurable business results.</p>

            <p><strong>How we can help you today:</strong></p>
            <ul>
                <li>🌐 <strong>Web & Mobile Development</strong></li>
                <li>📈 <strong>Digital Growth Marketing</strong></li>
                <li>🎨 <strong>World-Class Design</strong></li>
                <li>🎥 <strong>Content Production</strong></li>
            </ul>

            <p>We work with visionaries who are ready to scale. Are you ready?</p>

            <div class="button-container">
                <a href="https://nexovatedigital.com/services" class="cta-button">Explore Our Services</a>
            </div>

            <p>Let's create something extraordinary.</p>
            
            <p>With appreciation,</p>
            <p><strong>The Nexovate Team</strong></p>
        `)
    }
];

const seedCampaigns = async () => {
    try {
        await Campaign.deleteMany({});
        await Campaign.insertMany(campaigns);
        console.log('✅ Premium Campaign Templates Imported Successfully!');
        console.log('✨ Designs: Letterhead Style');
        console.log('📝 Copy: Pitch Perfect & Persuasive');
        console.log(`📂 Categories: ${campaigns.length} High-Value Services`);
        process.exit();
    } catch (error) {
        console.error('Error seeding campaigns:', error);
        process.exit(1);
    }
};

seedCampaigns();
