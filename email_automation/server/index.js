const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const runScheduler = require('./cron/scheduler');
const runWhatsAppScheduler = require('./cron/whatsappScheduler');
const runInstagramScheduler = require('./cron/instagramScheduler');
const { runReportScheduler } = require('./cron/reportScheduler');
const { initializeInstagram } = require('./config/instagram');
const { initializeWhatsApp } = require('./config/whatsapp');

// Version: 1.0.2 (Debug Email)
dotenv.config();
console.log('🚀 Server Version: 1.0.3');
console.log('🔍 Environment Check:');
console.log('   - GMAIL_REFRESH_TOKEN:', !!process.env.GMAIL_REFRESH_TOKEN);
console.log('   - GMAIL_CLIENT_ID:', !!process.env.GMAIL_CLIENT_ID);
console.log('   - BREVO_API_KEY:', !!process.env.BREVO_API_KEY);

// Initialize Database and Super Admin
const initializeApp = async () => {
    try {
        // Connect to DB
        await connectDB();

        // Auto-create Super Admin if not exists
        const Admin = require('./models/Admin');
        const superAdminEmail = 'nexovatedigital.co@gmail.com';

        const existingAdmin = await Admin.findOne({ email: superAdminEmail });

        if (!existingAdmin) {
            await Admin.create({
                name: 'Nexovate Digital',
                email: superAdminEmail,
                password: 'password123',
                role: 'superadmin',
                phone: '+923128538773',
                image: ''
            });
            console.log('✅ Super Admin created successfully!');
            console.log('📧 Email:', superAdminEmail);
            console.log('🔑 Password: password123');
        } else {
            console.log('✅ Super Admin already exists');
        }

        // Auto-login to Instagram on server startup
        console.log('📸 Initializing Instagram session...');
        const igSuccess = await initializeInstagram();
        if (igSuccess) {
            console.log('✅ Instagram session ready!');
        } else {
            console.log('⚠️ Instagram login failed - DMs will retry on demand');
        }

        // Auto-login to WhatsApp on server startup
        console.log('📱 Initializing WhatsApp session...');
        // Initialize locally without blocking main thread excessively, 
        // but wait slightly to ensure logs don't clash
        initializeWhatsApp().then(waSuccess => {
            if (waSuccess) {
                console.log('✅ WhatsApp session ready!');
            } else {
                console.log('⚠️ WhatsApp initialization finished (may need QR scan)');
            }
        });

    } catch (error) {
        console.error('❌ Initialization Error:', error);
        process.exit(1);
    }
};

initializeApp();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/campaigns', require('./routes/campaignRoutes'));
app.use('/api/logs', require('./routes/logRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));

// WhatsApp Routes
app.use('/api/whatsapp/contacts', require('./routes/whatsappContactRoutes'));
app.use('/api/whatsapp/templates', require('./routes/whatsappTemplateRoutes'));

// Instagram Routes
app.use('/api/instagram/contacts', require('./routes/instagramContactRoutes'));
app.use('/api/instagram/templates', require('./routes/instagramTemplateRoutes'));

// Reporting Routes
app.use('/api/reports', require('./routes/reportRoutes'));

// System Settings
app.use('/api/settings', require('./routes/settingsRoutes'));

// CV Outreach Routes
app.use('/api/cv', require('./routes/cvRoutes'));

// Intelligent Marketing Automation Routes
app.use('/api/ab-tests', require('./routes/abTestRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/pitch', require('./routes/pitchRoutes'));
app.use('/api/template-performance', require('./routes/templatePerformanceRoutes'));
app.use('/api/discovery', require('./routes/discoveryRoutes'));
app.use('/api/automation', require('./routes/automationRoutes'));

// Start Server
const PORT = process.env.PORT || 7860;

app.listen(PORT, async () => {
    console.log(`🚀 Server running on port ${PORT}`);

    // Background Initialization
    console.log('⚡ Starting background services...');

    try {
        await initializeApp();

        // Start Schedulers with slight delays to prevent CPU spike
        setTimeout(() => runScheduler(), 5000);
        setTimeout(() => runWhatsAppScheduler(), 10000);
        setTimeout(() => runInstagramScheduler(), 15000);
        setTimeout(() => runReportScheduler(), 20000);

        console.log('✅ All background services scheduled');
    } catch (error) {
        console.error('❌ Background Initialization Error:', error);
        // We don't exit here so the server stays alive for Hugging Face health checks
    }
});
