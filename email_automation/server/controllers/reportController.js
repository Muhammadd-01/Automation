const WeeklyReport = require('../models/WeeklyReport');
const { generateWeeklyReport } = require('../cron/reportScheduler');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

exports.downloadReport = async (req, res) => {
    try {
        const reportId = req.params.id;
        let report;

        if (reportId === 'latest') {
            report = await WeeklyReport.findOne().sort({ startDate: -1 });
        } else {
            report = await WeeklyReport.findById(reportId);
        }

        if (!report) return res.status(404).json({ message: 'Report not found' });

        // Prepare data for Excel
        const data = [
            ['Weekly Performance Report'],
            ['Generated At', new Date(report.generatedAt).toLocaleString()],
            ['Period', `${new Date(report.startDate).toLocaleDateString()} - ${new Date(report.endDate).toLocaleDateString()}`],
            ['Response Rate', `${report.totalRatio}%`],
            [],
            ['Platform', 'Sent', 'Replied', 'Ignored', 'Seen', 'Failed'],
            ['Email', report.email.sent, report.email.replied, report.email.ignored, report.email.seen, report.email.failed],
            ['WhatsApp', report.whatsapp.sent, report.whatsapp.replied, report.whatsapp.ignored, report.whatsapp.seen, report.whatsapp.failed],
            ['Instagram', report.instagram.sent, report.instagram.replied, report.instagram.ignored, report.instagram.seen, report.instagram.failed],
        ];

        // Create workbook
        const ws = XLSX.utils.aoa_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Weekly Report');

        // Write to temp file
        const fileName = `report_${new Date().getTime()}.xlsx`;
        const uploadsDir = path.join(__dirname, '../uploads');
        if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

        const filePath = path.join(uploadsDir, fileName);
        XLSX.writeFile(wb, filePath);

        // Download
        res.download(filePath, fileName, (err) => {
            if (err) console.error(err);
            // Cleanup
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getReports = async (req, res) => {
    try {
        const reports = await WeeklyReport.find().sort({ startDate: -1 });
        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getLatestReport = async (req, res) => {
    try {
        const report = await WeeklyReport.findOne().sort({ startDate: -1 });
        res.json(report);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.triggerManualReport = async (req, res) => {
    try {
        await generateWeeklyReport();
        res.json({ message: 'Manual report generation triggered successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
