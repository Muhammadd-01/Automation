const mongoose = require('mongoose');
const dotenv = require('dotenv');
const WhatsAppTemplate = require('./models/WhatsAppTemplate');
const InstagramTemplate = require('./models/InstagramTemplate');
const Campaign = require('./models/Campaign');

dotenv.config();

// Contact Footer for templates
const emailFooter = `
<hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
<p style="font-size: 14px; color: #6b7280;">
<strong>Nexovate Digital</strong> — Your Digital Growth Partner<br>
🌐 <a href="https://nexovate-digital.vercel.app/" style="color: #3b82f6;">nexovate-digital.vercel.app</a><br>
📱 WhatsApp: <a href="https://wa.me/923128538773" style="color: #22c55e;">+92 312 8538773</a><br>
📸 Instagram: <a href="https://instagram.com/affann_.12" style="color: #ec4899;">@affann_.12</a><br>
💼 LinkedIn: <a href="https://linkedin.com/company/nexovate-digital" style="color: #0077b5;">Nexovate Digital</a><br>
📘 Facebook: <a href="https://facebook.com/nexovatedigital" style="color: #1877f2;">Nexovate Digital</a>
</p>`;

const waFooter = `
---
🌐 nexovate-digital.vercel.app
📱 +92 312 8538773
📸 @affann_.12
💼 LinkedIn: Nexovate Digital
📘 Facebook: Nexovate Digital`;

const igFooter = `

🌐 nexovate-digital.vercel.app
📱 WhatsApp: +923128538773
💼 LinkedIn & FB: Nexovate Digital`;

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected for Seeding');

        // Clear existing templates for fresh import
        await Campaign.deleteMany({});
        await WhatsAppTemplate.deleteMany({});
        await InstagramTemplate.deleteMany({});
        console.log('Cleared existing templates');

        // ========== EMAIL TEMPLATES ==========
        const emailTemplates = [
            {
                title: 'Software Development',
                content: `<p>Hi {name},</p>
<p>Looking for <strong>scalable and high-performance software solutions</strong>?</p>
<p>At <strong>Nexovate Digital</strong>, we build custom software systems using <em>Laravel, .NET, Node.js, and Python</em> — tailored for startups and enterprises at a fraction of global market rates.</p>
<p>From dashboards to automation tools, we code reliable solutions that grow with your business.</p>
<p><strong>Let's discuss your project!</strong></p>
${emailFooter}`,
                category: 'software_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Full-Stack Web Development',
                content: `<p>Hi {name},</p>
<p>Need a <strong>modern, responsive, and SEO-friendly website</strong>?</p>
<p>Nexovate Digital specializes in cutting-edge web development using <em>React, Next.js, Angular, and TailwindCSS</em>.</p>
<p>Whether it's a landing page or a full enterprise system — we deliver <strong>fast, secure, and futuristic digital platforms</strong>.</p>
<p><img src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80" alt="Web Development" style="width:100%; max-width:600px; border-radius: 8px; margin: 20px 0;" /></p>
<p>Ready to elevate your online presence?</p>
${emailFooter}`,
                category: 'web_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Mobile App Development',
                content: `<p>Hi {name},</p>
<p>Want to reach your customers on <strong>iOS & Android</strong>?</p>
<p>We design and develop mobile apps using <em>Flutter and React Native</em> — with seamless UI, smooth performance, and cloud-powered backends.</p>
<p><img src="https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=600&q=80" alt="Mobile App" style="width:100%; max-width:600px; border-radius: 8px; margin: 20px 0;" /></p>
<p>Let's turn your app idea into reality!</p>
${emailFooter}`,
                category: 'mobile_app_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Graphic & Vector Design',
                content: `<p>Hi {name},</p>
<p>Looking to <strong>define your brand identity</strong>?</p>
<p>From branding kits to vector illustrations, our designers craft visuals that make your business stand out.</p>
<p>We create:</p>
<ul>
<li>🎨 Logo Design & Branding</li>
<li>📦 Packaging Design</li>
<li>✨ Vector Illustrations</li>
<li>📱 Social Media Graphics</li>
</ul>
<p>Let's create something beautiful together!</p>
${emailFooter}`,
                category: 'graphic_design',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'UI/UX Design',
                content: `<p>Hi {name},</p>
<p>Is your website or app <strong>converting visitors into customers</strong>?</p>
<p>We design sleek, user-friendly, and conversion-optimized interfaces backed by <em>user research and modern design principles</em>.</p>
<p>Our UI/UX services include:</p>
<ul>
<li>🔍 User Research & Analysis</li>
<li>📐 Wireframing & Prototyping</li>
<li>🎨 Visual Design</li>
<li>🧪 Usability Testing</li>
</ul>
${emailFooter}`,
                category: 'ui_ux_design',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Photo Editing Services',
                content: `<p>Hi {name},</p>
<p>Need <strong>professional photo editing</strong> for your brand?</p>
<p>We offer:</p>
<ul>
<li>✨ Professional Retouching</li>
<li>💡 Lighting Fixes</li>
<li>🎨 Color Correction</li>
<li>🏷️ Product Photo Editing</li>
</ul>
<p>Clean, branded visuals that elevate your image!</p>
${emailFooter}`,
                category: 'photo_editing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Video Editing Services',
                content: `<p>Hi {name},</p>
<p>From <strong>social media clips to cinematic edits</strong> — we've got you covered!</p>
<p>Our video editing services include:</p>
<ul>
<li>🎬 Smooth Transitions & Effects</li>
<li>🎵 Audio Sync & Enhancement</li>
<li>📱 Social Media Optimization</li>
<li>🎥 Full Production Support</li>
</ul>
<p>Let's make your content go viral!</p>
${emailFooter}`,
                category: 'video_editing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'SEO Services',
                content: `<p>Hi {name},</p>
<p>Want to <strong>rank higher on Google</strong>?</p>
<p>Our SEO services deliver real ranking results:</p>
<ul>
<li>🔑 Keyword Research</li>
<li>🔗 Quality Backlinks</li>
<li>📄 On-Page Optimization</li>
<li>📊 Analytics & Reporting</li>
</ul>
<p>Get found by your customers organically!</p>
${emailFooter}`,
                category: 'seo',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Digital Marketing',
                content: `<p>Hi {name},</p>
<p>Ready to <strong>grow your brand online</strong>?</p>
<p>We handle:</p>
<ul>
<li>📱 Social Media Growth</li>
<li>📣 Ad Campaigns (Meta, Google)</li>
<li>✍️ Content Marketing</li>
<li>🏷️ Brand Management</li>
</ul>
<p>Let's build your digital presence together!</p>
${emailFooter}`,
                category: 'digital_marketing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Website Maintenance & Support',
                content: `<p>Hi {name},</p>
<p>Is your website <strong>running smoothly</strong>?</p>
<p>We offer comprehensive maintenance:</p>
<ul>
<li>🔄 Regular Updates</li>
<li>🛡️ Security Patches</li>
<li>⚡ Performance Optimization</li>
<li>🆘 24/7 Support</li>
</ul>
<p>Keep your site secure and fast!</p>
${emailFooter}`,
                category: 'website_maintenance',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Shopify Store Development',
                content: `<p>Hi {name},</p>
<p>Want a <strong>premium, high-converting Shopify store</strong>?</p>
<p>We build complete Shopify solutions:</p>
<ul>
<li>🎨 Custom Themes</li>
<li>📦 Product Setup</li>
<li>💳 Payment Integrations</li>
<li>🔌 Shopify Apps</li>
<li>🤖 Full Store Automation</li>
</ul>
<p>Start selling online today!</p>
${emailFooter}`,
                category: 'shopify',
                sequenceDay: 0,
                active: true
            }
        ];

        for (const t of emailTemplates) {
            await Campaign.create(t);
            console.log(`Created Email: ${t.title}`);
        }

        // ========== WHATSAPP TEMPLATES ==========
        const waTemplates = [
            {
                title: 'Software Development',
                content: `Hi {name}! 👋

Looking for *scalable software solutions*?

At Nexovate Digital, we build custom systems using Laravel, .NET, Node.js & Python — at competitive rates!

From dashboards to automation tools, we code solutions that grow with your business. 🚀

Interested? Reply YES for a free consultation!
${waFooter}`,
                category: 'software_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Full-Stack Web Development',
                content: `Hi {name}! 🌐

Need a *modern, responsive website*?

We specialize in React, Next.js, Angular & TailwindCSS — delivering fast, secure, and SEO-friendly platforms.

Whether it's a landing page or enterprise system, we've got you covered!

Let's chat about your project!
${waFooter}`,
                category: 'web_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Mobile App Development',
                content: `Hey {name}! 📱

Thinking about a *mobile app* for your business?

We develop iOS & Android apps using Flutter & React Native — beautiful UI, smooth performance!

Let's turn your app idea into reality! 🚀

Reply to get started!
${waFooter}`,
                category: 'mobile_app_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Graphic & Vector Design',
                content: `Hi {name}! 🎨

Need *professional branding*?

We create:
• Logo Design
• Branding Kits
• Vector Illustrations
• Social Media Graphics

Let's define your brand identity!
${waFooter}`,
                category: 'graphic_design',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'UI/UX Design',
                content: `Hi {name}! 🎯

Is your app/website *converting visitors*?

We design sleek, user-friendly interfaces backed by research:
• User Research
• Wireframing
• Visual Design
• Usability Testing

Let's optimize your conversions!
${waFooter}`,
                category: 'ui_ux_design',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Photo Editing',
                content: `Hi {name}! 📸

Need *professional photo editing*?

We offer:
• Retouching
• Lightning fixes
• Color correction
• Product photos

Clean visuals that elevate your brand!
${waFooter}`,
                category: 'photo_editing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Video Editing',
                content: `Hi {name}! 🎬

Need *video editing* for your content?

From social clips to cinematic edits:
• Smooth transitions
• Effects & audio
• Social optimization

Let's make your content viral!
${waFooter}`,
                category: 'video_editing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'SEO Services',
                content: `Hi {name}! 🔍

Want to *rank higher on Google*?

Our SEO services:
• Keyword research
• Quality backlinks
• On-page optimization
• Analytics & reporting

Get found by your customers!
${waFooter}`,
                category: 'seo',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Digital Marketing',
                content: `Hi {name}! 📣

Ready to *grow your brand online*?

We handle:
• Social media growth
• Ad campaigns
• Content marketing
• Brand management

Let's build your presence!
${waFooter}`,
                category: 'digital_marketing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Website Maintenance',
                content: `Hi {name}! 🛡️

Is your website *secure & optimized*?

We offer:
• Regular updates
• Security patches
• Performance boosts
• 24/7 support

Keep your site running smoothly!
${waFooter}`,
                category: 'website_maintenance',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Shopify Store Development',
                content: `Hi {name}! 🛒

Want a *high-converting Shopify store*?

We build:
• Custom themes
• Product setup
• Payment integration
• Store automation

Start selling online today!
${waFooter}`,
                category: 'shopify',
                sequenceDay: 0,
                active: true
            }
        ];

        for (const t of waTemplates) {
            await WhatsAppTemplate.create(t);
            console.log(`Created WhatsApp: ${t.title}`);
        }

        // ========== INSTAGRAM TEMPLATES ==========
        const igTemplates = [
            {
                title: 'Software Development DM',
                content: `Hey @{username}! 👋

We're Nexovate Digital — building scalable software with Laravel, .NET, Node.js & Python.

Custom dashboards, automation tools, and more! 🚀

Interested in a free consultation?
${igFooter}`,
                category: 'software_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Web Development DM',
                content: `Hey @{username}! 🌐

Love your profile! We build modern websites using React, Next.js & TailwindCSS.

Fast, secure, SEO-friendly platforms!

DM us for a free consultation!
${igFooter}`,
                category: 'web_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Mobile App DM',
                content: `Hey @{username}! 📱

Your brand would look amazing as a mobile app!

We develop iOS & Android apps with Flutter & React Native.

Let's chat about your app idea!
${igFooter}`,
                category: 'mobile_app_development',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Graphic Design DM',
                content: `Hey @{username}! 🎨

Need professional branding?

We create logos, branding kits, and stunning visuals!

Let's define your brand identity!
${igFooter}`,
                category: 'graphic_design',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'UI/UX Design DM',
                content: `Hey @{username}! 🎯

We design sleek, conversion-optimized interfaces!

User research, wireframes, visual design — we do it all.

Let's optimize your conversions!
${igFooter}`,
                category: 'ui_ux_design',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Photo Editing DM',
                content: `Hey @{username}! 📸

Need professional photo editing?

Retouching, color correction, product photos — we've got you!

Clean visuals that elevate your brand!
${igFooter}`,
                category: 'photo_editing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Video Editing DM',
                content: `Hey @{username}! 🎬

Your content could be next level!

We do cinematic edits, transitions, effects — everything viral!

Let's make magic together!
${igFooter}`,
                category: 'video_editing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'SEO Services DM',
                content: `Hey @{username}! 🔍

Want to rank higher on Google?

We do keyword research, backlinks, on-page SEO!

Get found by your customers!
${igFooter}`,
                category: 'seo',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Digital Marketing DM',
                content: `Hey @{username}! 📣

Ready to grow your brand online?

Social media, ads, content marketing — we handle it all!

Let's build your presence!
${igFooter}`,
                category: 'digital_marketing',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Website Maintenance DM',
                content: `Hey @{username}! 🛡️

Is your website running smoothly?

Updates, security, performance — we've got you covered!

24/7 support available!
${igFooter}`,
                category: 'website_maintenance',
                sequenceDay: 0,
                active: true
            },
            {
                title: 'Shopify Store DM',
                content: `Hey @{username}! 🛒

Want a high-converting Shopify store?

Custom themes, product setup, full automation!

Start selling online today!
${igFooter}`,
                category: 'shopify',
                sequenceDay: 0,
                active: true
            }
        ];

        for (const t of igTemplates) {
            await InstagramTemplate.create(t);
            console.log(`Created Instagram: ${t.title}`);
        }

        console.log('✅ All templates created successfully!');
        process.exit();
    } catch (error) {
        console.error('Seeding Error:', error);
        process.exit(1);
    }
};

seedData();
