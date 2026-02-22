/**
 * seed_nexovate_all.js
 * -----------------------
 * Seeds everything for Nexovate Digital:
 *   1. Channel credentials (email, whatsapp, instagram)
 *   2. Service-based templates for all 3 channels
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
  if (fs.existsSync(saPath)) {
    serviceAccount = JSON.parse(fs.readFileSync(saPath, "utf8"));
  }
}

if (!serviceAccount) {
  console.error("❌ No service account found. Set FIREBASE_SERVICE_ACCOUNT_JSON or provide serviceAccount.json.");
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

// ── Footers ───────────────────────────────────────────────────────────────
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

// ── Channel Credentials ───────────────────────────────────────────────────
const CREDENTIALS = {
  email: {
    senderEmail: "nexovatedigital.co@gmail.com",
    appPassword: "Password123",
    businessName: "Nexovate Digital",
    smtpHost: "smtp.gmail.com",
    smtpPort: "587",
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  },
  whatsapp: {
    phoneNumberId: "",
    accessToken: "",
    verifyToken: "nexovate_verify",
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  },
  instagram: {
    igUserId: "",
    accessToken: "",
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  }
};

// ── Templates ─────────────────────────────────────────────────────────────
const SERVICE_CATEGORIES = [
  {
    id: 'software_development',
    name: 'Software Development',
    email: {
      subject: 'Scalable Software Solutions for {businessName}',
      content: `<p>Hi {name},</p><p>Looking for <strong>scalable and high-performance software solutions</strong>?</p><p>At <strong>Nexovate Digital</strong>, we build custom software systems using <em>Laravel, .NET, Node.js, and Python</em> — tailored for startups and enterprises at a fraction of global market rates.</p><p>From dashboards to automation tools, we code reliable solutions that grow with your business.</p><p><strong>Let's discuss your project!</strong></p>${emailFooter}`
    },
    whatsapp: `Hi {name}! 👋 Looking for *scalable software solutions*? At Nexovate Digital, we build custom systems using Laravel, .NET, Node.js & Python — at competitive rates! Interested? Reply YES for a free consultation!${waFooter}`,
    instagram: `Hey @{username}! 👋 We're Nexovate Digital — building scalable software with Laravel, .NET, Node.js & Python. Custom dashboards, automation tools, and more! 🚀 Interested in a free consultation?${igFooter}`
  },
  {
    id: 'web_development',
    name: 'Web Development',
    email: {
      subject: 'Transform Your Online Presence — {businessName}',
      content: `<p>Hi {name},</p><p>Need a <strong>modern, responsive, and SEO-friendly website</strong>?</p><p>Nexovate Digital specializes in cutting-edge web development using <em>React, Next.js, Angular, and TailwindCSS</em>.</p><p>Whether it's a landing page or a full enterprise system — we deliver <strong>fast, secure, and futuristic digital platforms</strong>.</p><p>Ready to elevate your online presence?</p>${emailFooter}`
    },
    whatsapp: `Hi {name}! 🌐 Need a *modern, responsive website*? We specialize in React, Next.js, Angular & TailwindCSS — delivering fast, secure, and SEO-friendly platforms. Let's chat about your project!${waFooter}`,
    instagram: `Hey @{username}! 🌐 Love your profile! We build modern websites using React, Next.js & TailwindCSS. Fast, secure, SEO-friendly platforms! DM us for a free consultation!${igFooter}`
  },
  {
    id: 'mobile_app_development',
    name: 'Mobile App Development',
    email: {
      subject: 'Your Business in Every Pocket — {businessName}',
      content: `<p>Hi {name},</p><p>Want to reach your customers on <strong>iOS & Android</strong>?</p><p>We design and develop mobile apps using <em>Flutter and React Native</em> — with seamless UI, smooth performance, and cloud-powered backends.</p><p>Let's turn your app idea into reality!</p>${emailFooter}`
    },
    whatsapp: `Hey {name}! 📱 Thinking about a *mobile app* for your business? We develop iOS & Android apps using Flutter & React Native — beautiful UI, smooth performance! Reply to get started!${waFooter}`,
    instagram: `Hey @{username}! 📱 Your brand would look amazing as a mobile app! We develop iOS & Android apps with Flutter & React Native. Let's chat about your app idea!${igFooter}`
  },
  {
    id: 'graphic_design',
    name: 'Graphic Design',
    email: {
      subject: 'Professional Branding for {businessName}',
      content: `<p>Hi {name},</p><p>Looking to <strong>define your brand identity</strong>?</p><p>From branding kits to vector illustrations, our designers craft visuals that make your business stand out.</p><ul><li>🎨 Logo Design & Branding</li><li>📦 Packaging Design</li><li>✨ Vector Illustrations</li><li>📱 Social Media Graphics</li></ul>${emailFooter}`
    },
    whatsapp: `Hi {name}! 🎨 Need *professional branding*? We create: Logo Design, Branding Kits, Vector Illustrations & Social Media Graphics. Let's define your brand identity!${waFooter}`,
    instagram: `Hey @{username}! 🎨 Need professional branding? We create logos, branding kits, and stunning visuals! Let's define your brand identity!${igFooter}`
  },
  {
    id: 'ui_ux_design',
    name: 'UI/UX Design',
    email: {
      subject: 'Optimize Your Conversions — {businessName}',
      content: `<p>Hi {name},</p><p>Is your website or app <strong>converting visitors into customers</strong>?</p><p>We design sleek, user-friendly interfaces backed by <em>user research and modern design principles</em>.</p>${emailFooter}`
    },
    whatsapp: `Hi {name}! 🎯 Is your app/website *converting visitors*? We design sleek, user-friendly interfaces: User Research, Wireframing, Visual Design & Usability Testing. Let's optimize!${waFooter}`,
    instagram: `Hey @{username}! 🎯 We design sleek, conversion-optimized interfaces! User research, wireframes, visual design — we do it all. Let's optimize your conversions!${igFooter}`
  },
  {
    id: 'seo',
    name: 'SEO Services',
    email: {
      subject: 'Rank on Page 1 of Google — {businessName}',
      content: `<p>Hi {name},</p><p>Want to <strong>rank higher on Google</strong>?</p><p>Our SEO services deliver real results: Keyword Research, Quality Backlinks, On-Page Optimization, and Analytics.</p>${emailFooter}`
    },
    whatsapp: `Hi {name}! 🔍 Want to *rank higher on Google*? Our SEO services: Keyword research, Quality backlinks, On-page optimization. Get found by your customers!${waFooter}`,
    instagram: `Hey @{username}! 🔍 Want to rank higher on Google? We do keyword research, backlinks, on-page SEO! Get found by your customers!${igFooter}`
  },
  {
    id: 'digital_marketing',
    name: 'Digital Marketing',
    email: {
      subject: 'Grow Your Brand Online — {businessName}',
      content: `<p>Hi {name},</p><p>Ready to <strong>grow your brand online</strong>?</p><p>We handle: Social media growth, Ad campaigns (Meta, Google), Content Marketing, and Brand Management.</p>${emailFooter}`
    },
    whatsapp: `Hi {name}! 📣 Ready to *grow your brand online*? We handle social media growth, ad campaigns, and content marketing. Let's build your presence!${waFooter}`,
    instagram: `Hey @{username}! 📣 Ready to grow your brand online? Social media, ads, content marketing — we handle it all! Let's build your presence!${igFooter}`
  },
  {
    id: 'shopify',
    name: 'Shopify Store Development',
    email: {
      subject: 'Premium Shopify Store for {businessName}',
      content: `<p>Hi {name},</p><p>Want a <strong>premium, high-converting Shopify store</strong>?</p><p>We build complete Shopify solutions: Custom Themes, Product Setup, Payment Integrations, and Apps.</p>${emailFooter}`
    },
    whatsapp: `Hi {name}! 🛒 Want a *high-converting Shopify store*? Custom themes, product setup, payment integration. Start selling online today!${waFooter}`,
    instagram: `Hey @{username}! 🛒 Want a high-converting Shopify store? Custom themes, product setup, full automation! Start selling online today!${igFooter}`
  }
];

async function seed() {
  console.log("🌱 Starting Nexovate All-in-One Seeding...");

  // 1. Credentials
  for (const [channel, cred] of Object.entries(CREDENTIALS)) {
    await db.collection("channel_credentials").doc(channel).set(cred, { merge: true });
    console.log(`✅ Seeded credentials for: ${channel}`);
  }

  // 1.5 System Settings
  await db.collection("settings").doc("system").set({
    backendUrl: "https://dying-anthiathia-nexovate-37c0a59c.koyeb.app/",
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });
  console.log("✅ Seeded system settings (Backend URL)");

  // 2. Templates
  const batch = db.batch();

  // Clear old templates first (optional but cleaner)
  console.log("🧹 Clearing existing templates...");
  const emailSnaps = await db.collection("email_templates").get();
  emailSnaps.forEach(doc => batch.delete(doc.ref));

  const waSnaps = await db.collection("whatsapp_templates").get();
  waSnaps.forEach(doc => batch.delete(doc.ref));

  const igSnaps = await db.collection("instagram_templates").get();
  igSnaps.forEach(doc => batch.delete(doc.ref));

  console.log("✍️ Writing new templates...");
  for (const cat of SERVICE_CATEGORIES) {
    // Email
    const emailRef = db.collection("email_templates").doc();
    batch.set(emailRef, {
      title: cat.name,
      subject: cat.email.subject,
      category: cat.id,
      content: cat.email.content,
      channel: "email",
      active: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // WhatsApp
    const waRef = db.collection("whatsapp_templates").doc();
    batch.set(waRef, {
      title: cat.name,
      category: cat.id,
      content: cat.whatsapp,
      channel: "whatsapp",
      active: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Instagram
    const igRef = db.collection("instagram_templates").doc();
    batch.set(igRef, {
      title: cat.name,
      category: cat.id,
      content: cat.instagram,
      channel: "instagram",
      active: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  await batch.commit();
  console.log(`\n✅ Successfully seeded ${SERVICE_CATEGORIES.length} templates across 3 channels!`);
  process.exit(0);
}

seed().catch(err => {
  console.error("❌ Seed failed:", err.message);
  process.exit(1);
});
