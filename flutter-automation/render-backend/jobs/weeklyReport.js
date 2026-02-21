const { sendEmail } = require("../utils/mailer");

async function sendWeeklyReport(db) {
    const settingsDoc = await db.collection("settings").doc("system").get();
    const settings = settingsDoc.data() || {};

    if (!settings.weeklyReports?.enabled) {
        console.log("[Report] Weekly reports disabled.");
        return;
    }
    const recipient = settings.weeklyReports?.recipientEmail;
    if (!recipient) {
        console.log("[Report] No recipient email configured.");
        return;
    }

    const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [logsSnap, contactsSnap] = await Promise.all([
        db.collection("email_logs").where("sentAt", ">=", weekStart).get(),
        db.collection("contacts").where("createdAt", ">=", weekStart).get(),
    ]);

    const sent = logsSnap.docs.filter((d) => d.data().status === "sent").length;
    const failed = logsSnap.docs.filter((d) => d.data().status === "failed").length;
    const rate = sent + failed > 0 ? ((sent / (sent + failed)) * 100).toFixed(1) : "0.0";

    const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#0d0f1a;color:#f1f5f9;padding:30px;border-radius:16px;">
      <h2 style="color:#6C63FF;margin-bottom:4px;">📊 Weekly Automation Report</h2>
      <p style="color:#64748b;margin-top:0;">${new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <div style="background:#1a1f2e;border-radius:12px;padding:20px;margin:20px 0;">
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="padding:10px;border-bottom:1px solid #252d3d;"><b>📨 Emails Sent</b></td><td style="padding:10px;border-bottom:1px solid #252d3d;color:#10B981;font-size:20px;font-weight:bold;">${sent}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #252d3d;"><b>❌ Emails Failed</b></td><td style="padding:10px;border-bottom:1px solid #252d3d;color:#EF4444;font-size:20px;font-weight:bold;">${failed}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #252d3d;"><b>👥 New Contacts</b></td><td style="padding:10px;border-bottom:1px solid #252d3d;color:#3B82F6;font-size:20px;font-weight:bold;">${contactsSnap.size}</td></tr>
          <tr><td style="padding:10px;"><b>✅ Success Rate</b></td><td style="padding:10px;color:#F59E0B;font-size:20px;font-weight:bold;">${rate}%</td></tr>
        </table>
      </div>
      <p style="color:#64748b;font-size:12px;text-align:center;">Flutter AutoSuite — Nexovate Digital</p>
    </div>`;

    await sendEmail({
        to: recipient,
        subject: `📊 Weekly Report — ${new Date().toLocaleDateString()}`,
        html,
    });
    console.log(`[Report] Weekly report sent to ${recipient}`);
}

module.exports = { sendWeeklyReport };
