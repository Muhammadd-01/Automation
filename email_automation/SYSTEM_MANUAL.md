# Nexovate Digital Automation System - Complete Manual

## 1. System Overview
This is a comprehensive Email Automation System built to streamline your cold outreach process.
*   **Frontend**: React (Vite) + Tailwind CSS + Framer Motion (Animations).
*   **Backend**: Node.js + Express.
*   **Database**: MongoDB.
*   **Email Engine**: Nodemailer (sending via Gmail).

---

## 2. Directory Structure (How to Understand the Code)
The project is split into two main folders: **Client** (what you see) and **Server** (logic).

### **Root Directory**
*   `/client`: The User Interface code.
*   `/server`: The API and Database code.

### **Server Folder (`/server`)**
*   `index.js`: The main entry point. Sets up the server and scheduling.
*   `scheduler.js`: The "Cron Job" that runs daily (10 AM) to automatically send follow-up emails.
*   `seedCampaigns.js`: **IMPORTANT**. This file contains your Email Templates.
*   `/controllers`:
    *   `userController.js`: Logic for adding users, bulk upload, and sending single emails.
*   `/routes`: Define the API endpoints (e.g., `/api/users`, `/api/auth`).
*   `/models`: Define how data is stored in MongoDB (User, Admin, Campaign).

### **Client Folder (`/client`)**
*   `/src/pages`:
    *   `Users.jsx`: The main dashboard page where you manage clients and upload CSVs.
    *   `Login.jsx`: The secure entry page.
    *   `Dashboard.jsx`: Analytics charts and logs.
*   `/src/context`:
    *   `AuthContext.jsx`: Handles logging in/out.
    *   `ToastContext.jsx`: Handles the popup notifications.

---

## 3. How to Manage Email Templates
This is the most common manual task. Templates are defined in code to ensure they stay secure and versioned.

**Location**: `server/seedCampaigns.js`

### **Steps to Edit:**
1.  Open `server/seedCampaigns.js` in VS Code.
2.  Scroll to the `campaigns` array.
3.  Each "Campaign" object looks like this:
    ```javascript
    {
        title: "Your Subject Line",
        content: `Your Email Body HTML`,
        sequenceDay: 0, // 0 = Immediate, 2 = 2 days after, etc.
        // ...
    }
    ```
4.  **Edit the Content**: Change the text inside the backticks (` `).
    *   Use `{name}` to insert the client's name.
    *   Use `{businessName}` to insert their company name.
5.  **Save the File**.
6.  **Apply Changes**:
    *   Open Terminal.
    *   Run: `cd server`
    *   Run: `npm run seed:campaigns` (This updates the database with your new text).

---

## 4. Bulk Uploading Process
1.  Navigate to the **User Management** page.
2.  Scroll to the **Bulk User Import** card.
3.  Select the **Category** for this batch (e.g., "Web Application").
    *   *Note: If your CSV has a "category" column, that will override this selection.*
4.  Click the Cloud/File icon.
5.  Select your **CSV File**.
    *   **Format**: Must have an `email` header. Optional headers: `name`, `businessName`.
6.  Click **"Start Automation"**.
    *   The system will process the file, create users, and **immediately send the Day 0 email**.

---

## 5. Troubleshooting & FAQ

**Q: Emails are showing a letter "N" instead of my logo.**
A: This is controlled by Google, not the code. You must log in to your Google Account (`nexovatedigital.co@gmail.com`) and change the Profile Picture there.

**Q: The page is white/blank.**
A: Check your terminal. If `localhost:5173` is busy, Vite might have moved to `localhost:5174`. Check the URL bar.

**Q: How do I stop an email sequence?**
A: Go to the User Management page and **Delete** the user. This removes them from the database, so no future emails will be sent.

**Q: How do I resend an email?**
A: On the User Management page, click the **Paper Plane** icon next to a user. You can choose which campaign to resend.
