const User = require('../models/User');
const Campaign = require('../models/Campaign');
const sendEmail = require('../config/email');
const Log = require('../models/Log');
const fs = require('fs');
const csv = require('csv-parser');
const XLSX = require('xlsx');

// Helper to process scheduled/immediate emails
const processImmediateEmails = async (user) => {
    console.log(`Processing immediate emails for ${user.email} in category ${user.category}`);
    // Find Day 0 campaigns for this category
    const campaigns = await Campaign.find({ category: user.category, sequenceDay: 0, active: true });

    for (const campaign of campaigns) {
        // ATOMIC LOGGING
        const log = await Log.create({
            email: user.email,
            campaignId: campaign._id,
            status: 'pending',
            retryAttempt: user.followUpCount || 0,
            sentAt: new Date()
        });

        let content = campaign.content
            .replace(/{name}/g, user.name)
            .replace(/{category}/g, user.category)
            .replace(/{businessName}/g, user.businessName || 'your company');

        try {
            const sent = await sendEmail(user.email, campaign.title, content);

            if (sent) {
                log.status = 'sent';
                await log.save();

                user.lastInteraction = new Date();
                user.followUpCount = (user.followUpCount || 0) + 1;
                user.history.push({
                    service: campaign.category,
                    date: new Date()
                });
                await user.save();
            } else {
                log.status = 'failed';
                log.error = 'Send returned false';
                await log.save();
            }
        } catch (error) {
            log.status = 'failed';
            log.error = error.message;
            await log.save();
        }
    }
};

exports.getUsers = async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 }).lean();

        // Improve service history tracking
        // Fetch ALL logs (sent and pending) for these users to show complete history
        const emails = users.map(u => u.email);
        const logs = await Log.find({
            email: { $in: emails },
            status: { $in: ['sent', 'pending'] }
        }).populate('campaignId', 'category title').sort({ sentAt: -1 }).lean();

        // Create a map of email -> all history entries
        const userHistoryMap = {};
        const userServicesSetMap = {};

        logs.forEach(log => {
            if (log.campaignId && log.campaignId.category) {
                if (!userHistoryMap[log.email]) userHistoryMap[log.email] = [];
                if (!userServicesSetMap[log.email]) userServicesSetMap[log.email] = new Set();

                // Add to detailed history with status
                userHistoryMap[log.email].push({
                    service: log.campaignId.category,
                    date: log.sentAt,
                    title: log.campaignId.title,
                    status: log.status
                });

                // Add to unique set for tags (only for sent)
                if (log.status === 'sent') {
                    userServicesSetMap[log.email].add(log.campaignId.category);
                }
            }
        });

        // Attach history to users
        const usersWithServices = users.map(user => {
            // Get history from logs (primary source for sent emails)
            let historyDetails = userHistoryMap[user.email] || [];

            // If logs are missing but user.history exists (legacy or manual), mege them
            if (user.history && user.history.length > 0) {
                // You might want to dedup or just append if logs are empty. 
                // For now, let's prioritize Logs as they are the source of truth for "Sent".
                // If logs are empty, use user.history
                if (historyDetails.length === 0) {
                    historyDetails = user.history;
                }
            }

            const sentServicesSet = userServicesSetMap[user.email] || new Set();
            if (user.category) sentServicesSet.add(user.category);

            return {
                ...user,
                sentServices: Array.from(sentServicesSet).sort(),
                historyDetails: historyDetails, // Contains all sends including duplicates
                formattedDate: user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric', month: 'short', day: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                    })
                    : 'Just now'
            };
        });

        res.json(usersWithServices);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.addUser = async (req, res) => {
    const { name, email, category, businessName } = req.body;

    try {
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({ name, email, category, businessName });

        // Trigger immediate automation
        await processImmediateEmails(user);

        res.status(201).json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.uploadUsers = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }

    const defaultCategory = req.body.defaultCategory || 'general_services';
    const filePath = req.file.path;
    const fileExt = req.file.originalname.split('.').pop().toLowerCase();

    try {
        let results = [];

        // Parse different file types
        if (fileExt === 'csv' || fileExt === 'txt') {
            // CSV/TXT parsing
            await new Promise((resolve, reject) => {
                fs.createReadStream(filePath)
                    .pipe(csv())
                    .on('data', (data) => results.push(data))
                    .on('end', resolve)
                    .on('error', reject);
            });
        } else if (fileExt === 'xlsx' || fileExt === 'xls') {
            // Excel parsing
            const workbook = XLSX.readFile(filePath);
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            results = XLSX.utils.sheet_to_json(worksheet);
        } else {
            fs.unlinkSync(filePath);
            return res.status(400).json({ message: 'Unsupported file format. Please upload CSV, Excel (.xlsx, .xls), or TXT file.' });
        }

        let addedCount = 0;
        let emailCount = 0;

        // Intelligent column detection
        const detectColumn = (row, possibleNames) => {
            for (const name of possibleNames) {
                if (row[name] !== undefined && row[name] !== null && row[name] !== '') {
                    return row[name];
                }
            }
            return null;
        };

        // Process each row
        for (const row of results) {
            // Detect name column
            const name = detectColumn(row, ['name', 'Name', 'NAME', 'full_name', 'Full Name', 'fullName', 'customer_name', 'Customer Name']) || 'There';

            // Detect email column (required)
            const email = detectColumn(row, ['email', 'Email', 'EMAIL', 'e-mail', 'E-mail', 'mail', 'Mail', 'email_address', 'Email Address']);

            // Detect business name column (optional)
            const businessName = detectColumn(row, ['businessName', 'business_name', 'Business Name', 'BUSINESS NAME', 'company', 'Company', 'COMPANY', 'business', 'Business']) || '';

            // Category from file or use default
            const category = detectColumn(row, ['category', 'Category', 'CATEGORY', 'service', 'Service']) || defaultCategory;

            if (email) {
                try {
                    const userExists = await User.findOne({ email: email.trim() });
                    if (!userExists) {
                        const user = await User.create({
                            name: name,
                            email: email.trim(),
                            category: category,
                            businessName: businessName
                        });

                        // Trigger automation immediately
                        try {
                            await processImmediateEmails(user);
                            emailCount++;
                        } catch (emailErr) {
                            console.error(`Failed to send email to ${email}:`, emailErr);
                        }

                        addedCount++;
                    }
                } catch (dbErr) {
                    console.error('Error adding user:', dbErr);
                }
            }
        }

        // Cleanup file
        try {
            fs.unlinkSync(filePath);
        } catch (e) {
            console.error('Error deleting temp file', e);
        }

        res.json({
            message: `✅ Processed ${results.length} rows. Added ${addedCount} new users. Sent ${emailCount} emails.`,
            details: {
                totalRows: results.length,
                newUsers: addedCount,
                emailsSent: emailCount,
                fileType: fileExt.toUpperCase()
            }
        });
    } catch (error) {
        // Cleanup on error
        try {
            fs.unlinkSync(filePath);
        } catch (e) { }

        res.status(500).json({ message: `Upload failed: ${error.message}` });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        await User.deleteOne({ _id: user._id });
        await Log.deleteMany({ email: user.email }); // Optional: clean up logs
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.bulkDelete = async (req, res) => {
    const { ids } = req.body;
    try {
        const users = await User.find({ _id: { $in: ids } });
        const emails = users.map(u => u.email);

        await User.deleteMany({ _id: { $in: ids } });
        await Log.deleteMany({ email: { $in: emails } });

        res.json({ message: 'Users and associated logs deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.resendEmail = async (req, res) => {
    const { userId, category } = req.body;
    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const campaign = await Campaign.findOne({ category: category, sequenceDay: 0, active: true });

        if (!campaign) {
            return res.status(404).json({ message: 'No active campaign found for this category' });
        }

        // ATOMIC LOGGING
        const log = await Log.create({
            email: user.email,
            campaignId: campaign._id,
            status: 'pending',
            retryAttempt: user.followUpCount || 0,
            sentAt: new Date()
        });

        let content = campaign.content
            .replace(/{name}/g, user.name)
            .replace(/{category}/g, user.category)
            .replace(/{businessName}/g, user.businessName || 'your company');

        try {
            const sent = await sendEmail(user.email, campaign.title, content);

            if (sent) {
                log.status = 'sent';
                await log.save();

                user.lastInteraction = new Date();
                user.followUpCount = (user.followUpCount || 0) + 1;
                user.history.push({
                    service: category,
                    date: new Date()
                });
                await user.save();

                res.json({ message: 'Email resent successfully' });
            } else {
                log.status = 'failed';
                log.error = 'Send returned false';
                await log.save();
                res.status(500).json({ message: 'Failed to send email' });
            }
        } catch (error) {
            log.status = 'failed';
            log.error = error.message;
            await log.save();
            res.status(500).json({ message: error.message });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
