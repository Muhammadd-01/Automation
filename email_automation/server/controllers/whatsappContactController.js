const WhatsAppContact = require('../models/WhatsAppContact');
const WhatsAppTemplate = require('../models/WhatsAppTemplate');
const WhatsAppLog = require('../models/WhatsAppLog');
const { sendWhatsAppMessage, validatePhoneNumber, formatPhoneNumber, senderNumber } = require('../config/whatsapp');
const fs = require('fs');
const csv = require('csv-parser');
const XLSX = require('xlsx');

// Helper to process immediate messages
const processImmediateMessages = async (contact) => {
    // First try category-specific templates, then fall back to any active Day 0 template
    let templates = await WhatsAppTemplate.find({
        category: contact.category,
        sequenceDay: 0,
        active: true
    });

    // Fallback: If no category-specific template, use any active template
    if (templates.length === 0) {
        templates = await WhatsAppTemplate.find({
            sequenceDay: 0,
            active: true
        }).limit(1);
    }

    for (const template of templates) {
        // ATOMIC LOGGING
        const log = await WhatsAppLog.create({
            phoneNumber: contact.phoneNumber,
            templateId: template._id,
            status: 'pending',
            retryAttempt: contact.followUpCount || 0,
            sentAt: new Date()
        });

        let content = template.content
            .replace(/{name}/g, contact.name)
            .replace(/{businessName}/g, contact.businessName || 'your company')
            .replace(/{service}/g, contact.category?.replace(/_/g, ' ') || 'our services');

        try {
            const sent = await sendWhatsAppMessage(contact.phoneNumber, content);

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
        const contacts = await WhatsAppContact.find().sort({ createdAt: -1 }).lean();

        // Fetch all successful logs to show complete history
        const phoneNumbers = contacts.map(c => c.phoneNumber);
        const logs = await WhatsAppLog.find({
            phoneNumber: { $in: phoneNumbers },
            status: { $in: ['sent', 'pending'] }
        }).populate('templateId', 'category title').sort({ sentAt: -1 }).lean();

        // Create map of history
        const contactHistoryMap = {};

        logs.forEach(log => {
            if (log.templateId && log.templateId.category) {
                if (!contactHistoryMap[log.phoneNumber]) contactHistoryMap[log.phoneNumber] = [];

                contactHistoryMap[log.phoneNumber].push({
                    service: log.templateId.category,
                    date: log.sentAt,
                    title: log.templateId.title,
                    status: log.status
                });
            }
        });

        // Attach history
        const contactsWithHistory = contacts.map(contact => {
            let historyDetails = contactHistoryMap[contact.phoneNumber] || [];

            // Fallback to internal history if logs empty (legacy data)
            if (historyDetails.length === 0 && contact.history && contact.history.length > 0) {
                historyDetails = contact.history;
            }

            // Derive unique services list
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
    const { name, phoneNumber, countryCode, category, businessName } = req.body;

    try {
        const fullNumber = formatPhoneNumber(countryCode, phoneNumber);

        if (!validatePhoneNumber(fullNumber)) {
            return res.status(400).json({ message: 'Invalid phone number format' });
        }

        const existing = await WhatsAppContact.findOne({ phoneNumber: fullNumber });
        if (existing) {
            return res.status(400).json({ message: 'Contact already exists' });
        }

        const contact = await WhatsAppContact.create({
            name,
            phoneNumber: fullNumber,
            countryCode,
            category,
            businessName
        });

        // Trigger immediate messages
        await processImmediateMessages(contact);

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
            const phone = row.phone || row.Phone || row.PHONE || row['Mobile'] || row['Number'] || row.number || row.NUMBER || row['Phone Number'] || row['phone_number'] || row.cell || row.Cell || row.CELL || row.whatsapp || row.WhatsApp || row.WHATSAPP || row['Mobile Number'] || row['mobile_number'] || row.mobile || row.Mobile || row.MOBILE;
            const countryCode = row.countryCode || row.CountryCode || row['Country Code'] || row['country_code'] || row.code || row.Code || '+92'; // Default: Pakistan
            const category = row.category || row.Category || defaultCategory;
            const business = row.businessName || row.BusinessName || row.Company || row.company || row.COMPANY || row['Business Name'] || row['business_name'] || '';

            if (phone && name) {
                try {
                    const fullNumber = formatPhoneNumber(countryCode, phone.toString());

                    if (!validatePhoneNumber(fullNumber)) {
                        failed++;
                        continue;
                    }

                    const exists = await WhatsAppContact.findOne({ phoneNumber: fullNumber });
                    if (exists) {
                        skipped++;
                        continue;
                    }

                    const contact = await WhatsAppContact.create({
                        name,
                        phoneNumber: fullNumber,
                        countryCode,
                        category,
                        businessName: business
                    });

                    // --- SMART STAGGERING LOGIC ---
                    // Random delay between 2 to 4 minutes (120000ms to 240000ms)
                    const randomDelay = Math.floor(Math.random() * (240000 - 120000 + 1) + 120000);
                    lastScheduledTime += randomDelay;
                    const scheduledAt = new Date(lastScheduledTime);

                    // Find template (Day 0)
                    let templates = await WhatsAppTemplate.find({ category, sequenceDay: 0, active: true });
                    if (templates.length === 0) templates = await WhatsAppTemplate.find({ sequenceDay: 0, active: true }).limit(1);

                    // Schedule the message(s) by creating PENDING logs with future timestamp
                    for (const template of templates) {
                        await WhatsAppLog.create({
                            phoneNumber: contact.phoneNumber,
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
                        phone: contact.phoneNumber,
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
        const contact = await WhatsAppContact.findById(req.params.id);
        if (!contact) return res.status(404).json({ message: 'Contact not found' });

        await WhatsAppContact.deleteOne({ _id: contact._id });
        await WhatsAppLog.deleteMany({ phoneNumber: contact.phoneNumber });

        res.json({ message: 'Contact deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.bulkDelete = async (req, res) => {
    const { ids } = req.body;
    try {
        // Find contacts to get phone numbers for log deletion
        const contacts = await WhatsAppContact.find({ _id: { $in: ids } });
        const phoneNumbers = contacts.map(c => c.phoneNumber);

        await WhatsAppContact.deleteMany({ _id: { $in: ids } });
        await WhatsAppLog.deleteMany({ phoneNumber: { $in: phoneNumbers } });

        res.json({ message: 'Contacts deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.resendMessage = async (req, res) => {
    const { contactId, category } = req.body;
    try {
        const contact = await WhatsAppContact.findById(contactId);
        if (!contact) return res.status(404).json({ message: 'Contact not found' });

        const template = await WhatsAppTemplate.findOne({
            category: category,
            sequenceDay: 0,
            active: true
        });

        if (!template) return res.status(404).json({ message: 'No active Day 0 template for this category' });

        // ATOMIC LOGGING
        const log = await WhatsAppLog.create({
            phoneNumber: contact.phoneNumber,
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
            const sent = await sendWhatsAppMessage(contact.phoneNumber, content);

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

                res.json({ message: 'Message sent successfully' });
            } else {
                log.status = 'failed';
                log.error = 'Send returned false';
                await log.save();
                res.status(500).json({ message: 'Failed to send message' });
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
