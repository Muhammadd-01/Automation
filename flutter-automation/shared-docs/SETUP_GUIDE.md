# Flutter Email AutoSuite — Setup & Deployment Guide

## Overview

This guide covers setting up the **Flutter Email AutoSuite** from scratch, including:
- Firebase project creation
- Flutter app configuration
- Cloud Functions deployment
- Email provider setup (SendGrid or SMTP)
- MongoDB migration (if migrating from MERN)

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Flutter | 3.x+ stable | [flutter.dev](https://flutter.dev) |
| Dart | 3.x+ | Bundled with Flutter |
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Firebase CLI | 13+ | `npm install -g firebase-tools` |
| Git | any | [git-scm.com](https://git-scm.com) |

---

## Step 1 — Create Firebase Project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it `flutter-autosuite`
3. Enable **Google Analytics** (optional)
4. In project settings, add:
   - An **Android app** (package: `com.nexovate.autosuite`)
   - A **Web app** (for Cloud Functions)

### Enable Firebase Services

In the Firebase Console:
- **Authentication** → Enable **Email/Password** sign-in
- **Firestore Database** → Create in **production mode** (Pakistan region: `asia-south1`)
- **Cloud Functions** → Upgrade to **Blaze plan** (required for scheduled functions)

---

## Step 2 — Configure Flutter App

### 2a. Download google-services.json

1. Firebase Console → Project Settings → Your apps → Android app
2. Download `google-services.json`
3. Place it at: `mobile-app/android/app/google-services.json`

### 2b. Update package name (if needed)

Edit `mobile-app/android/app/build.gradle`:
```gradle
applicationId "com.nexovate.autosuite"
```

Edit `mobile-app/android/app/src/main/AndroidManifest.xml`:
```xml
package="com.nexovate.autosuite"
```

### 2c. Install Flutter dependencies

```powershell
cd mobile-app
flutter pub get
```

### 2d. Run the app (development)

```powershell
# Connect an Android device or start emulator first
flutter run
```

---

## Step 3 — Create Initial Super Admin

Since no admin exists yet, create one directly:

1. Firebase Console → **Authentication** → **Add user**
   - Email: `superadmin@example.com`
   - Password: `[strong-password]`
   - Copy the UID shown after creation

2. Firebase Console → **Firestore** → Create collection `admins` → Add document
   - Document ID: `[UID from step above]`
   - Fields:
     ```
     name: "Super Admin"
     email: "superadmin@example.com"  
     role: "superadmin"
     phone: null
     image: null
     createdAt: [Timestamp → now]
     ```

3. Log in to the Flutter app with these credentials

---

## Step 4 — Deploy Cloud Functions

### 4a. Login to Firebase CLI

```powershell
firebase login
firebase use --add   # Select your project
```

### 4b. Configure email credentials

Choose **Option A** (SendGrid) or **Option B** (SMTP/Gmail):

**Option A — SendGrid (recommended)**
```powershell
cd firebase-backend
firebase functions:config:set sendgrid.api_key="SG.xxxx"
```

**Option B — SMTP/Gmail**
```powershell
firebase functions:config:set smtp.host="smtp.gmail.com" smtp.port="587" smtp.user="you@gmail.com" smtp.pass="your-app-password" smtp.from="you@gmail.com" smtp.from_name="Your Name"
```

> **Gmail App Password**: Go to Google Account → Security → 2-Step Verification → App Passwords

### 4c. Install and deploy

```powershell
cd firebase-backend/functions
npm install
cd ..
firebase deploy --only functions
firebase deploy --only firestore:rules,firestore:indexes
```

---

## Step 5 — Configure Firestore Indexes

The indexes are already defined in `firestore.indexes.json`. They deploy automatically with:
```powershell
firebase deploy --only firestore:indexes
```

Or create them manually in Firebase Console → Firestore → Indexes.

---

## Step 6 — MongoDB Migration (optional)

If you have existing data in MongoDB:

```powershell
cd shared-docs
npm install mongodb firebase-admin dotenv

# Create .env file:
# MONGODB_URI=mongodb://localhost:27017
# MONGODB_DB=email_automation
# FIREBASE_SERVICE_ACCOUNT=./serviceAccount.json

# Download serviceAccount.json from:
# Firebase Console → Project Settings → Service accounts → Generate new private key

node migrate.js
```

---

## Step 7 — System Settings

After logging in, navigate to **Settings** in the Flutter app:

| Setting | Recommended Value |
|---------|------------------|
| Stealth Mode | ✅ Enabled |
| Work Hours | 10:00 — 21:00 |
| WhatsApp Limit | 50/day |
| Instagram Limit | 20/day |
| Min Delay | 60 seconds |
| Max Delay | 300 seconds |
| Weekly Reports | ✅ Enabled → your@email.com |

---

## Step 8 — Add First Campaign

1. Navigate to **Campaigns** → **+ New Campaign**
2. Fill in:
   - Title: `Introduction Email`
   - Category: `general`
   - Sequence Day: `0` (sent immediately on contact add)
   - Content: HTML email body with `{name}`, `{businessName}` placeholders
3. Toggle **Active** → Save

---

## Step 9 — Add Contacts

**Single contact**: Contacts → + Add Contact

**Bulk CSV upload**: Contacts → Upload CSV

CSV format:
```csv
name,email,businessName,category
John Doe,john@example.com,Acme Inc,general
Jane Smith,jane@example.com,Globex,premium
```

---

## Email Placeholders

Use these in campaign content and subject lines:

| Placeholder | Replaced With |
|-------------|--------------|
| `{name}` | Contact's name |
| `{email}` | Contact's email |
| `{businessName}` | Contact's business name |
| `{category}` | Contact's category |

---

## Architecture Overview

```
Flutter App (mobile-app/)
    ↕ Firebase Auth (JWT)
    ↕ Firestore (real-time)
    
Firebase Cloud Functions (firebase-backend/)
    ├── Auth: createAdmin, deleteAdmin, setCustomClaims
    ├── Contacts: onCreated (queue day-0), onDeleted (cleanup), bulkUpload
    ├── Queue Processor: runs every minute, sends emails via SendGrid/SMTP
    ├── Scheduler: runs daily midnight PKT, queues sequence follow-ups
    ├── Analytics: aggregates stats across all collections
    ├── Tracking: open pixel, click redirect
    └── Reports: weekly email summary (Mondays 8am PKT)

Firestore Collections
    admins / contacts / campaigns / email_templates
    whatsapp_templates / instagram_templates
    whatsapp_contacts / instagram_contacts
    email_queue / email_logs / settings
```

---

## Local Development (Emulators)

```powershell
cd firebase-backend
firebase emulators:start
```

Emulator UI: [http://localhost:4000](http://localhost:4000)

In Flutter app, add to `main.dart` before `runApp()`:
```dart
// Uncomment for local emulator testing:
// FirebaseFirestore.instance.useFirestoreEmulator('localhost', 8080);
// FirebaseAuth.instance.useAuthEmulator('localhost', 9099);
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `PERMISSION_DENIED` on Firestore | Deploy Firestore rules first |
| Emails not sending | Check `firebase functions:log` for errors |
| `Admin record not found` on login | Create the admin Firestore document (Step 3) |
| Scheduled functions not running | Ensure Blaze billing plan is active |
| iOS build fails | Add `GoogleService-Info.plist` to `ios/Runner/` |

---

## Production Checklist

- [ ] Firebase project on Blaze plan
- [ ] `google-services.json` in place
- [ ] Firestore rules deployed
- [ ] Firestore indexes deployed  
- [ ] Cloud Functions deployed
- [ ] Email provider (SendGrid/SMTP) configured
- [ ] Super admin account created
- [ ] At least one campaign created (sequenceDay: 0)
- [ ] System settings configured
- [ ] Test email sent successfully from queue

---

*Flutter AutoSuite — Built for Nexovate Digital*
