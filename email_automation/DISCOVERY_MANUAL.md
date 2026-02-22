# 🚀 AI Business Discovery & Audit System - User Manual

This module is designed to find leads, audit their websites using AI, and generate professional reports—all for **FREE**.

## 📁 System Location
The system is located in: `server/discovery/`

## 🛠️ Step 1: Setup (Windows)
You need Python installed. Run these commands in your terminal:

```bash
cd server/discovery
pip install -r requirements.txt
playwright install chromium
```

## 🔍 Step 2: Running Discovery
To find businesses and generate reports automatically, run the manager:

```bash
python manager.py "Niche" "Location"
# Example:
python manager.py "Dental Clinic" "London"
```

## 📊 Step 3: View Reports
The system will:
1. Find businesses on Google Maps.
2. Analyze their websites.
3. Call Gemini AI to create a strategy.
4. Save reports in `server/discovery/audits/generated/`.

Reports are saved as **.html** files which you can open in any browser or save as PDF.

## 🤖 Outreach Generation
Once a report is generated, you can use the `outreach_gen.py` logic to create personalized messages. 
- **Email**: Includes the core problem found.
- **WhatsApp**: Short and consultative.
- **Instagram**: Engagement-focused.

## 🛡️ Safety & Rate Limits (FREE Rules)
To keep your accounts safe and respect free tiers:
- **Scraping**: The script has built-in random 2-5 second delays. Do not run more than 50 leads per day.
- **Gemini AI**: The free tier allows 15 requests per minute. `manager.py` respects this.
- **Outreach**: 
  - **WhatsApp**: Max 20-30 messages/day.
  - **Instagram**: Max 10-15 DMs/day.
  - **Email**: Max 50-100 emails/day via Gmail SMTP.

## 💡 Pro Tip
If a business has NO website, the AI will specifically suggest a "Web Development" landing page service in the report!
