# 📘 Nexovate Automation System - User Manual

## Welcome to Nexovate Digital Automation
This system automates your email outreach, WhatsApp messaging, and Instagram DMs, managing contacts and providing real-time analytics.

---

## 1. Dashboard
**What it shows:**
- **Unified Analytics**: See "Total Interactions" for the day and week, combining emails, WhatsApp messages, and Instagram DMs.
- **Platform Stats**: Dedicated cards for WhatsApp and Instagram message counts.
- **Recent Activity**: A real-time feed of all outgoing communications. Icons differentiate the source (📧 Email, 💬 WhatsApp, 📸 Instagram).

## 2. Platform Guides

### 📧 Email Automation
- **Templates**: Go to **Email Templates**.
    - **Active/Inactive**: controlled by the Eye icon (Open = Active, Slash = Inactive).
    - **Content**: Supports HTML and Images. Use the built-in editor.
- **Sending**: Upload contacts via **User Management**. Emails for Day 0 send immediately.

### 💬 WhatsApp Automation
- **Setup**: Go to **WhatsApp Templates** to define your scripts.
    - **Variables**: Use `{name}` and `{businessName}`.
- **Sending Messages**:
    1. Go to **WhatsApp Contacts**.
    2. Click **Create New** or **Upload File**.
    3. Ensure phone numbers are in international format (e.g., +1234567890).
    4. Upon adding, the "Day 0" template is **sent immediately** automatically.
    5. Follow-ups (Day 1, 2, etc.) are sent automatically by the system background scheduler.

### 📸 Instagram Automation
- **Setup**: Go to **Instagram Templates**.
    - **Variables**: Use `@{username}` to mention them.
- **Sending DMs**:
    1. Go to **Instagram Contacts**.
    2. Add contacts by Username (e.g., `creative_agency_1`).
    3. Like WhatsApp, the "Day 0" DM is **sent immediately**.
    4. **Note**: Instagram has strict rate limits. The system sends DMs slowly to prevent bans.

## 3. Data & Export
Each platform has a dedicated "Data" page (`/whatsapp/data`, `/instagram/data`) where you can:
- View full chat logs.
- See delivery status (Sent/Failed).
- **Export to Excel**: Download your entire contact list and history for offline use.

## 4. FAQs

**Q: How do I stop a campaign?**
A: Go to the Templates page for that platform and click the **Eye Icon** to make it "Inactive". No new messages will be sent using that template.

**Q: Can I send to the same person again?**
A: Yes! Go to the Contacts page, find the user, and click the **Resend** icon. You can manually trigger any template.

**Q: Do I need to keep the window open?**
A: No. The backend server handles the scheduling. As long as the server is running, messages will go out.

---

## Technical Support
**Version**: 2.0 (Multi-Channel Update)
**Developer**: Antigravity (Google DeepMind)
