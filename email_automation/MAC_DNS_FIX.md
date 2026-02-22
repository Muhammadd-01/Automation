# Fix MongoDB Atlas DNS Issue on macOS

## The Problem
You are seeing `querySrv ENODATA _mongodb._tcp...` because your Mac cannot resolve the specific DNS records used by MongoDB Atlas. This is common on some ISPs or network configurations.

## SOLUTION: Change DNS to Google DNS

### Step-by-Step Instructions

1.  **Open System Settings**
    *   Click the Apple menu  > **System Settings** (or System Preferences).

2.  **Go to Network**
    *   Click **Network** in the sidebar.
    *   Click on your active connection (e.g., **Wi-Fi** or **Ethernet**).

3.  **Open Details**
    *   Click the **Details...** button next to your connected network.

4.  **Configure DNS**
    *   Click **DNS** in the left sidebar of the details window.
    *   Under "DNS Servers", click the **+** button to add a new server.
    *   Enter: `8.8.8.8`
    *   Click **+** again and enter: `8.8.4.4`
    *   (Optional) You can also use Cloudflare DNS: `1.1.1.1` and `1.0.0.1`.
    *   Click **OK**.

5.  **Flush DNS Cache (Optional but Recommended)**
    *   Open **Terminal** (Cmd + Space, type "Terminal").
    *   Run this command:
        ```bash
        sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder
        ```
    *   Enter your Mac password if prompted.

6.  **Restart Node Server**
    *   Go back to your VS Code terminal.
    *   Stop the server (Ctrl + C).
    *   Run: `node --watch index.js` (or `npm run dev`).
    *   It should now say **"MongoDB Connected"**.

## Alternative: Use Standard Connection String

If you cannot change your DNS settings, you can use the standard connection string instead of the SRV one.

1.  **Get Connection String**:
    *   Go to MongoDB Atlas > Connect > Drivers.
    *   **IMPORTANT**: Uncheck "SRV" or select an older Node.js version (2.2.12 or later) to get the `mongodb://` string (not `mongodb+srv://`).

2.  **Update .env**:
    *   Replace your `MONGO_URI` in `.env` with the long standard string.
