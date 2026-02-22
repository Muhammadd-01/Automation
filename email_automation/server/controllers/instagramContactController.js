const InstagramContact = require('../models/InstagramContact');
const InstagramTemplate = require('../models/InstagramTemplate');
const InstagramLog = require('../models/InstagramLog');
const { sendInstagramDM, validateUsername } = require('../config/instagram');
const fs = require('fs');
const csv = require('csv-parser');
const XLSX = require('xlsx');

// Helper to process immediate DMs
const processImmediateDMs = async (contact) => {
    // First try category-specific templates, then fall back to any active Day 0 template
    let templates = await InstagramTemplate.find({
        category: contact.category,
        sequenceDay: 0,
        active: true
    });

    // Fallback: If no category-specific template, use any active template
    if (templates.length === 0) {
        templates = await InstagramTemplate.find({
            sequenceDay: 0,
            active: true
        }).limit(1);
    }

    for (const template of templates) {
        // ATOMIC LOGGING
        const log = await InstagramLog.create({
            username: contact.username,
            templateId: template._id,
            status: 'pending',
            retryAttempt: contact.followUpCount || 0,
            sentAt: new Date()
        });

        let content = template.content
            .replace(/{name}/g, contact.name)
            .replace(/{username}/g, contact.username)
            .replace(/{businessName}/g, contact.businessName || 'your company')
            .replace(/{service}/g, contact.category?.replace(/_/g, ' ') || 'our services');

        try {
            const sent = await sendInstagramDM(contact.username, content);

            if (sent) {
                log.status = 'sent';
                await log.save();

                contact.lastInteraction = new Date();
                contact.followUpCount = (contact.followUpCount || 0) + 1;
                contact.history.push({
                    service: template.category,
                    date: new Date()
                });
                await contact.save();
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

exports.getContacts = async (req, res) => {
    try {
        const contacts = await InstagramContact.find().sort({ createdAt: -1 }).lean();

        const usernames = contacts.map(c => c.username);
        const logs = await InstagramLog.find({
            username: { $in: usernames },
            status: { $in: ['sent', 'pending'] }
        }).populate('templateId', 'category title').sort({ sentAt: -1 }).lean();

        const contactHistoryMap = {};

        logs.forEach(log => {
            if (log.templateId && log.templateId.category) {
                if (!contactHistoryMap[log.username]) contactHistoryMap[log.username] = [];

                contactHistoryMap[log.username].push({
                    service: log.templateId.category,
                    date: log.sentAt,
                    title: log.templateId.title,
                    status: log.status
                });
            }
        });

        const contactsWithHistory = contacts.map(contact => {
            let historyDetails = contactHistoryMap[contact.username] || [];

            if (historyDetails.length === 0 && contact.history && contact.history.length > 0) {
                historyDetails = contact.history;
            }

            const serviceSet = new Set();
            if (contact.category) serviceSet.add(contact.category);
            historyDetails.forEach(h => serviceSet.add(h.service));

            return {
                ...contact,
                historyDetails: historyDetails,
                sentServices: Array.from(serviceSet).sort(),
                formattedDate: contact.createdAt ? new Date(contact.createdAt).toLocaleDateString() : 'Just now'
            };
        });

        res.json(contactsWithHistory);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.addContact = async (req, res) => {
    const { name, username, category, businessName } = req.body;

    try {
        if (!validateUsername(username)) {
            return res.status(400).json({ message: 'Invalid Instagram username format' });
        }

        const existing = await InstagramContact.findOne({ username });
        if (existing) {
            return res.status(400).json({ message: 'Contact already exists' });
        }

        const contact = await InstagramContact.create({
            name,
            username,
            category,
            businessName
        });

        await processImmediateDMs(contact);

        res.status(201).json(contact);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.uploadContacts = async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const filePath = req.file.path;
    const fileExt = req.file.originalname.split('.').pop().toLowerCase();
    const defaultCategory = req.body.defaultCategory || 'general';

    try {
        let results = [];
        if (fileExt === 'csv' || fileExt === 'txt') {
            await new Promise((resolve, reject) => {
                fs.createReadStream(filePath)
                    .pipe(csv())
                    .on('data', (data) => results.push(data))
                    .on('end', resolve)
                    .on('error', reject);
            });
        } else if (fileExt === 'xlsx' || fileExt === 'xls') {
            const workbook = XLSX.readFile(filePath);
            const sheetName = workbook.SheetNames[0];
            results = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
        }

        let added = 0;
        let failed = 0;
        let skipped = 0;
        let lastScheduledTime = Date.now(); // Start scheduling from 'now'
        const scheduleDetails = []; // Track schedule for each contact

        for (const row of results) {
            const name = row.name || row.Name || row.NAME || row['Full Name'] || row['full_name'] || row['FullName'];
            const username = row.username || row.Username || row.USERNAME || row['Instagram'] || row['handle'] || row.Handle || row.HANDLE || row.account || row.Account || row.ACCOUNT || row['IG Username'] || row['ig_username'] || row['instagram_username'] || row['Instagram Username'] || row.ig || row.IG || row['@username'];
            const category = row.category || row.Category || defaultCategory;
            const business = row.businessName || row.BusinessName || row.Company || row.company || row.COMPANY || row['Business Name'] || row['business_name'] || '';

            if (username && name) {
                try {
                    const cleanUsername = username.replace('@', '').trim();
                    if (!validateUsername(cleanUsername)) {
                        failed++;
                        continue;
                    }

                    const exists = await InstagramContact.findOne({ username: cleanUsername });
                    if (exists) {
                        skipped++;
                        continue;
                    }

                    const contact = await InstagramContact.create({
                        name,
                        username: cleanUsername,
                        category,
                        businessName: business
                    });

                    // --- SMART STAGGERING LOGIC ---
                    // Random delay between 2 to 4 minutes (120000ms to 240000ms)
                    const randomDelay = Math.floor(Math.random() * (240000 - 120000 + 1) + 120000);
                    lastScheduledTime += randomDelay;
                    const scheduledAt = new Date(lastScheduledTime);

                    // Find template (Day 0)
                    let templates = await InstagramTemplate.find({ category, sequenceDay: 0, active: true });
                    if (templates.length === 0) templates = await InstagramTemplate.find({ sequenceDay: 0, active: true }).limit(1);

                    // Schedule the DM by creating PENDING log with future timestamp
                    for (const template of templates) {
                        await InstagramLog.create({
                            username: contact.username,
                            templateId: template._id,
                            status: 'pending',
                            retryAttempt: 0,
                            isBulk: true,  // Mark as bulk upload for scheduler to pick up
                            sentAt: scheduledAt // Future timestamp!
                        });
                    }

                    // Track schedule details
                    scheduleDetails.push({
                        name: contact.name,
                        username: '@' + contact.username,
                        scheduledAt: scheduledAt.toISOString(),
                        delayMinutes: Math.round(randomDelay / 60000)
                    });

                    added++;
                } catch (e) {
                    console.error(`Error adding contact ${name}:`, e.message);
                    failed++;
                }
            } else {
                failed++;
            }
        }

        fs.unlinkSync(filePath);
        res.json({
            message: `✅ Processed ${results.length} rows. Added ${added} new contacts, Skipped ${skipped} duplicates, Failed ${failed}.`,
            scheduleDetails,
            summary: {
                total: results.length,
                added,
                skipped,
                failed,
                firstMessageAt: scheduleDetails.length > 0 ? scheduleDetails[0].scheduledAt : null,
                lastMessageAt: scheduleDetails.length > 0 ? scheduleDetails[scheduleDetails.length - 1].scheduledAt : null
            }
        });

    } catch (error) {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        res.status(500).json({ message: error.message });
    }
};

exports.deleteContact = async (req, res) => {
    try {
        const contact = await InstagramContact.findById(req.params.id);
        if (!contact) return res.status(404).json({ message: 'Contact not found' });

        await InstagramContact.deleteOne({ _id: contact._id });
        await InstagramLog.deleteMany({ username: contact.username });

        res.json({ message: 'Contact deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.bulkDelete = async (req, res) => {
    const { ids } = req.body;
    try {
        const contacts = await InstagramContact.find({ _id: { $in: ids } });
        const usernames = contacts.map(c => c.username);

        await InstagramContact.deleteMany({ _id: { $in: ids } });
        await InstagramLog.deleteMany({ username: { $in: usernames } });

        res.json({ message: 'Contacts deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.resendDM = async (req, res) => {
    const { contactId, category } = req.body;
    try {
        const contact = await InstagramContact.findById(contactId);
        if (!contact) return res.status(404).json({ message: 'Contact not found' });

        const template = await InstagramTemplate.findOne({
            category: category,
            sequenceDay: 0,
            active: true
        });

        if (!template) return res.status(404).json({ message: 'No active Day 0 template for this category' });

        // ATOMIC LOGGING
        const log = await InstagramLog.create({
            username: contact.username,
            templateId: template._id,
            status: 'pending',
            retryAttempt: contact.followUpCount || 0,
            sentAt: new Date()
        });

        let content = template.content
            .replace(/{name}/g, contact.name)
            .replace(/{businessName}/g, contact.businessName || 'your company')
            .replace(/{service}/g, category.replace(/_/g, ' '));

        try {
            const sent = await sendInstagramDM(contact.username, content);

            if (sent) {
                log.status = 'sent';
                await log.save();

                contact.lastInteraction = new Date();
                contact.followUpCount = (contact.followUpCount || 0) + 1;
                contact.history.push({
                    service: category,
                    date: new Date()
                });
                await contact.save();

                res.json({ message: 'DM sent successfully' });
            } else {
                log.status = 'failed';
                log.error = 'Send returned false';
                await log.save();
                res.status(500).json({ message: 'Failed to send DM' });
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
