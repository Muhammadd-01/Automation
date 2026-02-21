/**
 * seed_email_templates.js
 * -----------------------
 * Run once to seed:
 *   1. Admin email credentials into Firestore (channel_credentials/email)
 *   2. Pre-built professional email templates (email_templates collection)
 *
 * Usage:
 *   node seed_email_templates.js
 *
 * Requires FIREBASE_SERVICE_ACCOUNT_JSON env var or serviceAccount.json in same dir.
 */

const admin = require("firebase-admin");
const path = require("path");
const fs = require("fs");

// ── Init Firebase ─────────────────────────────────────────────────────────
let serviceAccount;
if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
} else {
    const saPath = path.join(__dirname, "serviceAccount.json");
    serviceAccount = JSON.parse(fs.readFileSync(saPath, "utf8"));
}

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

// ── Admin Email Credentials ───────────────────────────────────────────────
const EMAIL_CREDENTIALS = {
    senderEmail: "nexovatedigital.co@gmail.com",
    appPassword: "Password123",               // Gmail App Password (not regular password)
    businessName: "Nexovate Digital",
    smtpHost: "smtp.gmail.com",
    smtpPort: "587",
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
};

// ── Pre-built Service Templates ───────────────────────────────────────────
const TEMPLATES = [
    // ── Web Development ───────────────────────────────────────────────────
    {
        title: "Web Development Outreach",
        subject: "Transform Your Online Presence — {businessName}",
        category: "web-dev",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:32px;text-align:center">
    <h1 style="color:#fff;font-size:24px;margin:0">🚀 Let's Build Something Amazing</h1>
    <p style="color:rgba(255,255,255,.85);margin:8px 0 0">Custom Web Solutions for Growing Businesses</p>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">I noticed {businessName} could benefit from a modern, high-converting website. In today's digital world, your website is your #1 sales tool.</p>
    <p style="color:#374151;font-size:15px">We specialize in:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>⚡ Lightning-fast websites (Core Web Vitals optimized)</li>
      <li>📱 Mobile-first responsive design</li>
      <li>🔍 SEO-ready structure from day one</li>
      <li>🛒 E-commerce & booking integrations</li>
    </ul>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#6366f1;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Book a Free Consultation →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital Team</strong><br>nexovatedigital.co@gmail.com</p>
  </div>
</div>`,
    },

    // ── Digital Marketing ─────────────────────────────────────────────────
    {
        title: "Digital Marketing Proposal",
        subject: "Grow {businessName}'s Revenue with Proven Digital Marketing",
        category: "marketing",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#f59e0b,#ef4444);padding:32px;text-align:center">
    <h1 style="color:#fff;font-size:24px;margin:0">📈 Scale Your Business Digitally</h1>
    <p style="color:rgba(255,255,255,.85);margin:8px 0 0">Data-Driven Marketing That Delivers ROI</p>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">Is {businessName} getting the leads and sales it deserves online? Most businesses leave thousands of dollars on the table with ineffective digital marketing.</p>
    <p style="color:#374151;font-size:15px">Our marketing services include:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>🎯 Google & Meta Ads Management</li>
      <li>📧 Email marketing automation</li>
      <li>📱 Social media growth strategy</li>
      <li>📊 Monthly analytics & reporting</li>
    </ul>
    <p style="color:#374151;font-size:15px"><strong>Average client result: 3x ROI within 90 days.</strong></p>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#f59e0b;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Get My Free Audit →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital</strong></p>
  </div>
</div>`,
    },

    // ── SEO Services ──────────────────────────────────────────────────────
    {
        title: "SEO Services Pitch",
        subject: "Is {businessName} Showing Up on Google? Let's Fix That.",
        category: "seo",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#10b981,#065f46);padding:32px;text-align:center">
    <h1 style="color:#fff;font-size:24px;margin:0">🔍 Dominate Google Search Results</h1>
    <p style="color:rgba(255,255,255,.85);margin:8px 0 0">SEO That Drives Real Organic Traffic</p>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">Did you know that 93% of online experiences begin with a search engine? If {businessName} isn't ranking on page 1, your competitors are getting your customers.</p>
    <p style="color:#374151;font-size:15px">Our SEO package includes:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>🔎 Full technical SEO audit</li>
      <li>📝 Content strategy & keyword optimization</li>
      <li>🔗 High-quality backlink building</li>
      <li>📍 Local SEO & Google Business optimization</li>
      <li>📈 Monthly ranking reports</li>
    </ul>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#10b981;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Check My Rankings for Free →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital</strong></p>
  </div>
</div>`,
    },

    // ── E-Commerce ────────────────────────────────────────────────────────
    {
        title: "E-Commerce Store Development",
        subject: "Launch {businessName}'s Online Store — We'll Build It for You",
        category: "ecommerce",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#3b82f6,#1d4ed8);padding:32px;text-align:center">
    <h1 style="color:#fff;font-size:24px;margin:0">🛍️ Sell Online — 24/7, Automatically</h1>
    <p style="color:rgba(255,255,255,.85);margin:8px 0 0">Professional E-Commerce Stores That Convert</p>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">Ready to take {businessName} online and start selling to customers around the clock? We build high-converting e-commerce stores that make buying effortless.</p>
    <p style="color:#374151;font-size:15px">What's included:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>🛒 Shopify / WooCommerce setup</li>
      <li>💳 Secure payment gateway integration</li>
      <li>📦 Inventory management system</li>
      <li>📱 Mobile-optimized product pages</li>
      <li>🚀 Launch in 2 weeks guaranteed</li>
    </ul>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#3b82f6;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Start Selling Online →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital</strong></p>
  </div>
</div>`,
    },

    // ── Social Media Management ───────────────────────────────────────────
    {
        title: "Social Media Management",
        subject: "Let Us Handle {businessName}'s Social Media — You Focus on Business",
        category: "social-media",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#e1306c,#833ab4,#f77737);padding:32px;text-align:center">
    <h1 style="color:#fff;font-size:24px;margin:0">📱 Build Your Brand on Social Media</h1>
    <p style="color:rgba(255,255,255,.85);margin:8px 0 0">Consistent, Engaging Content — Done For You</p>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">Managing social media for {businessName} while running a business is exhausting. We handle everything — strategy, content creation, posting, and engagement.</p>
    <p style="color:#374151;font-size:15px">Our social media service:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>🎨 Custom branded graphics & reels</li>
      <li>📅 30-post monthly content calendar</li>
      <li>💬 Comment & DM management</li>
      <li>📊 Weekly performance analytics</li>
      <li>🎯 Hashtag & audience strategy</li>
    </ul>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#e1306c;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Grow My Social Media →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital</strong></p>
  </div>
</div>`,
    },

    // ── Follow-Up Email ───────────────────────────────────────────────────
    {
        title: "Follow-Up — Check In",
        subject: "Quick Follow-Up — {businessName}",
        category: "follow-up",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:#f8fafc;padding:24px;border-bottom:1px solid #e5e7eb;text-align:center">
    <h2 style="color:#1f2937;margin:0;font-size:20px">👋 Still Thinking About It?</h2>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">I wanted to follow up on my previous message. I understand you're busy running {businessName}, so I'll keep this brief.</p>
    <p style="color:#374151;font-size:15px">We've recently helped similar businesses achieve:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>✅ 40% increase in online leads within 60 days</li>
      <li>✅ Professional digital presence that builds trust</li>
      <li>✅ More time to focus on what they do best</li>
    </ul>
    <p style="color:#374151;font-size:15px">Would you be open to a quick 15-minute call this week? No pressure, just a conversation to see if we'd be a good fit.</p>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#6366f1;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Schedule 15-Min Call →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital Team</strong></p>
  </div>
</div>`,
    },

    // ── Branding & Logo ───────────────────────────────────────────────────
    {
        title: "Branding & Logo Design",
        subject: "Does {businessName}'s Brand Make the Right First Impression?",
        category: "branding",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#ec4899,#8b5cf6);padding:32px;text-align:center">
    <h1 style="color:#fff;font-size:24px;margin:0">✨ Brand Identity That Stands Out</h1>
    <p style="color:rgba(255,255,255,.85);margin:8px 0 0">Professional Branding That Builds Trust Instantly</p>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">Your brand is the first thing potential customers see. A professional, consistent brand identity for {businessName} can mean the difference between getting the call or being ignored.</p>
    <p style="color:#374151;font-size:15px">Our branding package includes:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>🎨 Custom logo design (3 concepts)</li>
      <li>🎨 Brand color palette & typography</li>
      <li>📄 Business card & letterhead design</li>
      <li>📱 Social media profile kit</li>
      <li>📖 Brand style guide document</li>
    </ul>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#ec4899;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Rebrand My Business →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital</strong></p>
  </div>
</div>`,
    },

    // ── Mobile App Development ────────────────────────────────────────────
    {
        title: "Mobile App Development",
        subject: "Turn {businessName} into an App — iOS & Android",
        category: "mobile-app",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#06b6d4,#0891b2);padding:32px;text-align:center">
    <h1 style="color:#fff;font-size:24px;margin:0">📲 Your Business in Every Customer's Pocket</h1>
    <p style="color:rgba(255,255,255,.85);margin:8px 0 0">Custom iOS & Android Apps That Engage</p>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">Imagine {businessName} being just a tap away for every customer. A mobile app is the most powerful engagement tool available today.</p>
    <p style="color:#374151;font-size:15px">We build apps with:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>📱 Native iOS & Android (Flutter/React Native)</li>
      <li>🔔 Push notification & loyalty systems</li>
      <li>🛒 In-app purchases & subscriptions</li>
      <li>📊 Analytics & user tracking dashboards</li>
      <li>🚀 App Store & Play Store submission</li>
    </ul>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#06b6d4;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Build My App →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital</strong></p>
  </div>
</div>`,
    },

    // ── General Introduction ──────────────────────────────────────────────
    {
        title: "General Introduction / Cold Outreach",
        subject: "Hi {name} — Helping {businessName} Grow Online",
        category: "general",
        content: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#1f2937,#374151);padding:32px;text-align:center">
    <h1 style="color:#fff;font-size:24px;margin:0">Welcome from Nexovate Digital</h1>
    <p style="color:rgba(255,255,255,.7);margin:8px 0 0">Your Partner in Digital Growth</p>
  </div>
  <div style="padding:32px">
    <p style="color:#374151;font-size:15px">Hi {name},</p>
    <p style="color:#374151;font-size:15px">My name is from Nexovate Digital, and I came across {businessName} — I was really impressed by what you do.</p>
    <p style="color:#374151;font-size:15px">We're a digital services agency that helps businesses like yours grow online through:</p>
    <ul style="color:#374151;font-size:15px;line-height:1.8">
      <li>🌐 Professional website design &amp; development</li>
      <li>📈 Digital marketing &amp; SEO</li>
      <li>📱 Mobile app development</li>
      <li>🎨 Branding &amp; graphic design</li>
      <li>📧 Marketing automation</li>
    </ul>
    <p style="color:#374151;font-size:15px">I'd love to explore how we can help {businessName} reach more customers and increase revenue.</p>
    <div style="text-align:center;margin:24px 0">
      <a href="#" style="background:#1f2937;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Let's Talk →</a>
    </div>
    <p style="color:#6b7280;font-size:13px">Best regards,<br><strong>Nexovate Digital Team</strong><br>nexovatedigital.co@gmail.com</p>
  </div>
</div>`,
    },
];

// ── Seed function ──────────────────────────────────────────────────────────
async function seed() {
    console.log("🌱 Seeding Email Hub credentials...");
    await db.collection("channel_credentials").doc("email").set(EMAIL_CREDENTIALS, { merge: true });
    console.log("✅ Admin email credentials saved: nexovatedigital.co@gmail.com");

    console.log("\n🌱 Seeding email templates...");
    const batch = db.batch();
    let count = 0;
    for (const tpl of TEMPLATES) {
        const ref = db.collection("email_templates").doc();
        batch.set(ref, {
            ...tpl,
            active: true,
            channel: "email",
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        console.log(`  ✍️  ${tpl.title} [${tpl.category}]`);
        count++;
    }
    await batch.commit();
    console.log(`\n✅ Seeded ${count} email templates successfully!`);
    process.exit(0);
}

seed().catch(err => {
    console.error("❌ Seed failed:", err.message);
    process.exit(1);
});
