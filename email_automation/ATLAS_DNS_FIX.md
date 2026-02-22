# MongoDB Atlas DNS Troubleshooting Guide

## The Problem
You're seeing: `querySrv ENODATA _mongodb._tcp.cluster0.avumeky.mongodb.net`

This is a **DNS resolution error** - your computer cannot resolve MongoDB's SRV records.

## Quick Fixes to Try

### Option 1: Use Standard Connection String (Recommended)

Instead of `mongodb+srv://`, use the standard format:

1. Go to MongoDB Atlas Dashboard
2. Click **"Connect"** on your cluster
3. Choose **"Connect your application"**
4. Click **"Show connection string options"**
5. Select **"Standard connection string"** (not SRV)
6. Copy the connection string that starts with `mongodb://` (not `mongodb+srv://`)

It will look like:
```
mongodb://nexovatedigitalco_db_user:H1V3PQKdvTI0zMZq@ac-xxxxx-shard-00-00.avumeky.mongodb.net:27017,ac-xxxxx-shard-00-01.avumeky.mongodb.net:27017,ac-xxxxx-shard-00-02.avumeky.mongodb.net:27017/email_automation?ssl=true&replicaSet=atlas-xxxxx-shard-0&authSource=admin&retryWrites=true&w=majority
```

### Option 2: Check Network Issues

1. **Disable VPN** if you're using one
2. **Check Firewall**: Make sure Node.js can access the internet
3. **Try different network**: Switch to mobile hotspot temporarily
4. **Flush DNS** (already done):
   ```powershell
   ipconfig /flushdns
   ```

### Option 3: Change DNS Server

1. Open **Network Settings**
2. Change DNS to Google DNS:
   - Primary: `8.8.8.8`
   - Secondary: `8.8.4.4`
3. Restart your computer

### Option 4: Use Local MongoDB (Temporary)

If you need to work now and fix Atlas later:

```env
MONGO_URI=mongodb://127.0.0.1:27017/emailautomation
```

Make sure MongoDB is running locally:
```powershell
mongod
```

## Why This Happens

- **Corporate/School Network**: Some networks block SRV DNS queries
- **ISP DNS Issues**: Your ISP's DNS might not support SRV records properly
- **Firewall/Antivirus**: Security software blocking DNS queries
- **VPN**: Some VPNs interfere with DNS resolution

## Recommended Solution

**Use the standard connection string** (Option 1) - it's more reliable and doesn't require SRV DNS lookups.
