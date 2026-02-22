# Fix MongoDB Atlas DNS Issue on Windows

## The Problem
Your Windows computer cannot resolve MongoDB Atlas SRV DNS records due to DNS server limitations.

## SOLUTION: Change DNS to Google DNS

### Step-by-Step Instructions:

1. **Open Network Settings**
   - Press `Windows + R`
   - Type: `ncpa.cpl`
   - Press Enter

2. **Configure DNS**
   - Right-click your active network connection (WiFi or Ethernet)
   - Click **Properties**
   - Double-click **Internet Protocol Version 4 (TCP/IPv4)**
   - Select **"Use the following DNS server addresses"**
   - Enter:
     - **Preferred DNS server**: `8.8.8.8`
     - **Alternate DNS server**: `8.8.4.4`
   - Click **OK** → **OK**

3. **Flush DNS Cache**
   - Open PowerShell as Administrator
   - Run: `ipconfig /flushdns`
   - Run: `ipconfig /registerdns`

4. **Restart Your Computer**
   - This is IMPORTANT - restart Windows

5. **Test Connection**
   - After restart, run: `npm run dev` in server folder
   - Should connect successfully!

## Alternative: Use Cloudflare DNS (Faster in Pakistan)

Instead of Google DNS, use Cloudflare:
- **Preferred DNS**: `1.1.1.1`
- **Alternate DNS**: `1.0.0.1`

## Why This Works

- Your ISP's DNS doesn't support SRV records (needed for `mongodb+srv://`)
- Google/Cloudflare DNS fully supports SRV records
- This is a common issue in Pakistan with some ISPs

## After DNS Change

Your `.env` should have:
```env
MONGO_URI=mongodb+srv://nexovatedigitalco_db_user:H1V3PQKdvTI0zMZq@cluster0.avumeky.mongodb.net/email_automation?retryWrites=true&w=majority
```

## This Will Enable:
✅ Cloud database sync between Windows & Mac
✅ Free MongoDB Atlas (512 MB)
✅ Data accessible from anywhere
✅ No local MongoDB needed
