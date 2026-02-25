const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const DiscoveryLead = require('../models/DiscoveryLead');

/**
 * @desc    Trigger discovery pipeline (Python)
 * @route   POST /api/discovery/search
 */
exports.triggerDiscovery = async (req, res) => {
    const { niche, location, count = 3 } = req.body;

    if (!niche || !location) {
        return res.status(400).json({ message: 'Niche and Location are required' });
    }

    const sessionId = `sess_${Date.now()}`;
    const dataDir = path.join(__dirname, '../discovery/data');

    // Ensure data directory exists
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }

    try {
        console.log(`🚀 [Discovery] Starting SESSION ${sessionId}: "${niche}" in "${location}"...`);

        // Log to history file
        const historyPath = path.join(__dirname, '../discovery/data/discovery_history.json');
        const historyEntry = {
            sessionId,
            niche,
            location,
            count,
            timestamp: new Date().toISOString(),
            status: 'pending'
        };

        let history = [];
        if (fs.existsSync(historyPath)) {
            try {
                const data = fs.readFileSync(historyPath, 'utf8');
                history = data.trim() ? JSON.parse(data) : [];
            } catch (e) {
                console.warn('[Discovery] Failed to parse history file, starting fresh');
                history = [];
            }
        }
        history.unshift(historyEntry);
        fs.writeFileSync(historyPath, JSON.stringify(history.slice(0, 50), null, 2));

        // Path to Python manager script
        const pythonScript = path.join(__dirname, '../discovery/manager.py');

        if (!fs.existsSync(pythonScript)) {
            return res.status(500).json({ message: 'Discovery engine manager.py not found on server' });
        }

        // Try 'python3' first on Linux (HF), fallback to 'python'
        const pythonExecutable = process.platform === 'win32' ? 'python' : 'python3';

        // Spawn process
        console.log(`[Discovery] Spawning: ${pythonExecutable} ${pythonScript}`);
        const child = spawn(pythonExecutable, [
            pythonScript,
            niche,
            location,
            count.toString()
        ], {
            cwd: path.join(__dirname, '../discovery'),
            env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
        });

        child.on('error', (err) => {
            console.error('[Discovery] Failed to start Python process:', err);
            if (!res.headersSent) {
                res.status(500).json({
                    message: 'Failed to start Discovery engine. Is Python installed?',
                    error: err.message
                });
            }
        });

        let output = '';
        let errorOutput = '';

        child.stdout.on('data', (data) => {
            output += data.toString();
            console.log(`[Python Stdout]: ${data.toString()}`);
        });

        child.stderr.on('data', (data) => {
            errorOutput += data.toString();
            console.error(`[Python Stderr]: ${data.toString()}`);
        });

        child.on('close', async (code) => {
            console.log(`[Python] Process exited with code ${code}`);

            if (code === 0) {
                try {
                    // Sync with DB
                    const resultsPath = path.join(__dirname, '../discovery/data/discovery_results.json');
                    if (fs.existsSync(resultsPath)) {
                        const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));

                        for (const item of results) {
                            const audit = item.audit;
                            const lead = item.lead || {};

                            await DiscoveryLead.findOneAndUpdate(
                                { businessName: audit.business_name },
                                {
                                    businessName: audit.business_name,
                                    industry: audit.industry,
                                    location: location,
                                    category: lead.category || '',
                                    yearsActive: lead.years_active || '',
                                    website: audit.website_url || lead.website || '',
                                    contactName: audit.contact_person || '',
                                    phone: lead.phone || '',
                                    email: lead.tech_audit ? lead.tech_audit.contact_email : '',
                                    instagram: lead.tech_audit ? lead.tech_audit.instagram_link : '',
                                    rating: lead.rating || '',
                                    auditSummary: audit.audit_summary,
                                    technicalScores: {
                                        website: audit.technical_scores.website_quality,
                                        mobile: audit.technical_scores.mobile_friendly,
                                        seo: audit.technical_scores.seo_rank,
                                        security: audit.technical_scores.security_ssl || 0,
                                        conversion: audit.technical_scores.conversion_readiness
                                    },
                                    topProblems: audit.top_problems,
                                    mistakesFound: audit.mistakes_found || [],
                                    expertSolutions: audit.expert_solutions || [],
                                    salesPitch: audit.sales_pitch || {},
                                    reportPath: item.report_path || '',
                                    pdfPath: item.pdf_path || '',
                                    sessionId: sessionId,
                                    discoveredAt: new Date(),
                                    status: 'audited'
                                },
                                { upsert: true, new: true }
                            );
                        }

                        // Update history status
                        const history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
                        const entryIndex = history.findIndex(h => h.sessionId === sessionId);
                        if (entryIndex !== -1) {
                            history[entryIndex].status = 'completed';
                            history[entryIndex].leadCount = results.length;
                            fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));
                        }

                        console.log(`✅ [Discovery] Synced ${results.length} leads to MongoDB for Session ${sessionId}`);
                    }
                } catch (err) {
                    console.error('[Discovery] Sync failed:', err);
                }
            }

            if (!res.headersSent) {
                res.status(code === 0 ? 200 : 500).json({
                    message: code === 0 ? 'Discovery Complete' : 'Discovery Failed',
                    sessionId: sessionId,
                    resultsSynced: code === 0
                });
            }
        });

    } catch (error) {
        console.error('❌ [Discovery Search Error]:', error);
        res.status(500).json({
            message: 'Internal Server Error during search initiation',
            error: error.message
        });
    }
};

/**
 * @desc    Get discovery leads (filtered by session or recent)
 * @route   GET /api/discovery/leads
 */
exports.getDiscoveryLeads = async (req, res) => {
    try {
        const { sessionId } = req.query;
        let query = {};

        if (sessionId) {
            query.sessionId = sessionId;
        } else {
            // Default: Show nothing until a search is run (fulfillment of "disappear on refresh")
            return res.status(200).json([]);
        }

        const leads = await DiscoveryLead.find(query).sort({ createdAt: -1 });
        res.status(200).json(leads);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * @desc    Get Discovery History logs
 * @route   GET /api/discovery/history
 */
exports.getDiscoveryHistory = async (req, res) => {
    try {
        const historyPath = path.join(__dirname, '../discovery/data/discovery_history.json');
        if (!fs.existsSync(historyPath)) return res.json([]);

        const history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
        res.json(history);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * @desc    Export leads to CSV
 * @route   GET /api/discovery/export
 */
exports.exportLeadsToCSV = async (req, res) => {
    try {
        const leads = await DiscoveryLead.find().sort({ createdAt: -1 });

        if (!leads || leads.length === 0) {
            return res.status(404).json({ message: 'No leads found to export' });
        }

        // Simple CSV construction
        const headers = ['Business Name', 'Industry', 'Location', 'Website', 'Phone', 'Email', 'Rating', 'Status', 'SEO Score', 'Audit Summary'];
        const rows = leads.map(l => [
            `"${l.businessName}"`,
            `"${l.industry || ''}"`,
            `"${l.location || ''}"`,
            `"${l.website || ''}"`,
            `"${l.phone || ''}"`,
            `"${l.email || ''}"`,
            `"${l.rating || ''}"`,
            `"${l.status}"`,
            l.technicalScores ? l.technicalScores.seo : '0',
            `"${(l.auditSummary || '').replace(/"/g, '""')}"`
        ]);

        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=discovery_leads_export.csv');
        res.send(csvContent);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * @desc    Get audit report content or download
 * @route   GET /api/discovery/report/:filename
 */
exports.getAuditReport = async (req, res) => {
    try {
        const { filename } = req.params;
        const { download } = req.query;
        const filePath = path.join(__dirname, '../discovery/', filename); // filename is relative like audits/generated/file.html

        if (!fs.existsSync(filePath)) {
            // Try fallback to generated folder if not absolute
            const fallbackPath = path.join(__dirname, '../discovery/audits/generated', filename);
            if (!fs.existsSync(fallbackPath)) {
                return res.status(404).json({ message: 'Report not found' });
            }
            if (download) return res.download(fallbackPath);
            return res.send(fs.readFileSync(fallbackPath, 'utf8'));
        }

        if (download) {
            return res.download(filePath);
        }

        const content = fs.readFileSync(filePath, 'utf8');
        res.send(content);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * @desc    Delete Discovery History entry and associated leads
 * @route   DELETE /api/discovery/history/:sessionId
 */
exports.deleteDiscoveryHistory = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const historyPath = path.join(__dirname, '../discovery/data/discovery_history.json');

        if (!fs.existsSync(historyPath)) {
            return res.status(404).json({ message: 'History file not found' });
        }

        let history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
        const newHistory = history.filter(h => h.sessionId !== sessionId);

        if (history.length === newHistory.length) {
            return res.status(404).json({ message: 'Session not found in history' });
        }

        // Update JSON file
        fs.writeFileSync(historyPath, JSON.stringify(newHistory, null, 2));

        // Delete associated leads from MongoDB
        const deleteResult = await DiscoveryLead.deleteMany({ sessionId });

        res.json({
            message: 'Session deleted successfully',
            leadsDeleted: deleteResult.deletedCount
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
