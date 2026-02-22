# MongoDB Atlas Setup Guide

## Step 1: Create MongoDB Atlas Account

1. Go to https://www.mongodb.com/cloud/atlas/register
2. Sign up with your email or Google account
3. Complete the registration

## Step 2: Create a Free Cluster

1. After login, click **"Build a Database"**
2. Choose **"M0 FREE"** tier
   - Storage: 512 MB (plenty for this app)
   - Shared RAM
   - Cost: $0 forever
3. Select your preferred **Cloud Provider & Region**
   - Choose closest to your location for better speed
   - Recommended: AWS or Google Cloud
4. **Cluster Name**: Leave default or name it `EmailAutomation`
5. Click **"Create"** (takes 1-3 minutes)

## Step 3: Create Database User

1. Click **"Database Access"** in left sidebar
2. Click **"Add New Database User"**
3. Choose **"Password"** authentication
4. **Username**: `nexovate_admin` (or your choice)
5. **Password**: Generate a strong password (save it!)
   - ⚠️ **IMPORTANT**: Save this password - you'll need it for connection string
6. **Database User Privileges**: Select **"Read and write to any database"**
7. Click **"Add User"**

## Step 4: Configure Network Access

1. Click **"Network Access"** in left sidebar
2. Click **"Add IP Address"**
3. For development, click **"Allow Access from Anywhere"** (0.0.0.0/0)
   - ⚠️ For production, restrict to specific IPs
4. Click **"Confirm"**

## Step 5: Get Connection String

1. Click **"Database"** in left sidebar
2. Click **"Connect"** button on your cluster
3. Choose **"Connect your application"**
4. **Driver**: Node.js
5. **Version**: 4.1 or later
6. Copy the connection string - it looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

## Step 6: Update Your `.env` File

1. Open `server/.env`
2. Replace the `MONGO_URI` line with your Atlas connection string
3. **IMPORTANT**: Replace `<username>` and `<password>` with your actual credentials
4. Add database name after `.net/`:

```env
MONGO_URI=mongodb+srv://nexovate_admin:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/email_automation?retryWrites=true&w=majority
```

**Example:**
```env
MONGO_URI=mongodb+srv://nexovate_admin:MySecurePass123@cluster0.abc123.mongodb.net/email_automation?retryWrites=true&w=majority
EMAIL_USER=nexovatedigital.co@gmail.com
EMAIL_PASS=your_app_password
PORT=5000
JWT_SECRET=your_jwt_secret_key_here
```

## Step 7: Test Connection

1. Save the `.env` file
2. Restart your server:
   ```bash
   cd server
   npm run dev
   ```
3. You should see: `MongoDB Connected: cluster0.xxxxx.mongodb.net`

## ✅ You're Done!

Your data is now in the cloud and will sync across all devices using the same connection string.

---

## 🔒 Security Best Practices

1. **Never commit `.env` to Git** - it's already in `.gitignore`
2. **Use strong passwords** for database users
3. **Rotate passwords** periodically
4. **For production**: Restrict IP access to your server's IP only

## 📊 Free Tier Limits

- **Storage**: 512 MB
- **Connections**: 500 concurrent
- **Backup**: Manual only (use `mongodump` for backups)
- **Perfect for**: Small to medium apps with thousands of users

## 🆘 Troubleshooting

**Connection timeout?**
- Check Network Access allows your IP (0.0.0.0/0 for anywhere)
- Verify username/password in connection string

**Authentication failed?**
- Double-check password in `.env` matches Database User password
- Ensure no special characters are URL-encoded

**Database not found?**
- Database is auto-created on first connection
- Make sure database name is in connection string after `.net/`
