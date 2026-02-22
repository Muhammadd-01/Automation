import asyncio
import json
import os
import sys
import io
import warnings

# Force UTF-8 encoding for stdout/stderr to prevent Unicode errors on Windows
if sys.stdout.encoding != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
if sys.stderr.encoding != 'utf-8':
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Suppress warnings
warnings.filterwarnings("ignore", category=FutureWarning)
warnings.filterwarnings("ignore", category=DeprecationWarning)

# Import our custom modules
from scrapers.maps_crawler import scrape_google_maps
from scrapers.web_auditor import analyze_website
from auditor.ai_engine import generate_ai_audit
from auditor.sentiment_analyzer import analyze_reviews, extract_service_gaps
from audits.report_generator import generate_report

async def process_lead(lead):
    """
    Worker function to process a single lead: Audit -> Sentiment -> AI -> Report
    """
    print(f"\n[Pipeline] Processing: {lead['name']}")
    
    # 1. WEB AUDIT
    if lead.get('website'):
        print(f"  [>] Auditing website: {lead['website']}...")
        tech_audit = analyze_website(lead['website'])
        lead['tech_audit'] = tech_audit
    else:
        print(f"  [!] No website found for {lead['name']}.")
        lead['tech_audit'] = {"reachable": False, "problems": ["Missing website"]}
    
    # 2. SENTIMENT ANALYSIS (NEW)
    if lead.get('recent_reviews') and len(lead['recent_reviews']) > 0:
        print(f"  [>] Analyzing customer sentiment for {lead['name']}...")
        sentiment_data = analyze_reviews(lead['recent_reviews'])
        service_gaps = extract_service_gaps(sentiment_data)
        lead['sentiment_analysis'] = sentiment_data
        lead['service_gaps'] = service_gaps
        print(f"  [✓] Sentiment: {sentiment_data['sentiment_label']} ({sentiment_data['sentiment_score']})")
    else:
        print(f"  [!] No reviews available for sentiment analysis.")
        lead['sentiment_analysis'] = None
        lead['service_gaps'] = []
        
    # 3. AI STRATEGY
    print(f"  [>] Generating AI strategy for {lead['name']}...")
    ai_audit = generate_ai_audit(lead)
    
    if "error" in ai_audit:
        print(f"  [X] AI Strategy failed for {lead['name']}: {ai_audit['error']}")
        return None
        
    # 4. GENERATE REPORTS
    print(f"  [>] Crafting visual reports for {lead['name']}...")
    report_file = generate_report(ai_audit, "html")
    
    # Try PDF as well if possible
    pdf_file = generate_report(ai_audit, "pdf")
    
    return {
        "business": lead['name'],
        "audit": ai_audit,
        "report_path": report_file,
        "pdf_path": pdf_file,
        "lead": lead # Include raw lead data for sync
    }

async def run_discovery_pipeline(niche, location, count=5):
    """
    The main engine: Scrape -> Parallel (Analyze -> AI Strategy -> Report)
    """
    print(f"[Manager] Starting discovery pipeline for {niche} in {location} (Max: {count})...")
    
    # 1. SCRAPE (Sequential, but faster now)
    leads = await scrape_google_maps(niche, location, int(count))
    
    if not leads:
        print("[Manager] No leads found. Exiting.")
        return []

    # 2. PARALLEL AUDITS with staggering to avoid 429
    print(f"[Manager] Found {len(leads)} leads. Starting parallel audits (staggered)...")
    results = []
    
    # We use a mix of parallel and staggering
    active_tasks = []
    for i, lead in enumerate(leads):
        if i > 0:
            await asyncio.sleep(5) # 5s gap to stay under 15 RPM (Free Tier)
        active_tasks.append(process_lead(lead))
        
    results = await asyncio.gather(*active_tasks)
    
    # Filter out failed audits
    final_reports = [r for r in results if r is not None]
        
    print(f"\n[Manager] Pipeline complete! Generated {len(final_reports)} audits.")
    
    # Save results to a sync file for Node.js to pick up
    sync_file = "data/discovery_results.json"
    os.makedirs(os.path.dirname(sync_file), exist_ok=True)
    with open(sync_file, "w", encoding="utf-8") as f:
        json.dump(final_reports, f, indent=4)
    print(f"[Manager] Results synced to {sync_file}")
    
    return final_reports

if __name__ == "__main__":
    niche = sys.argv[1] if len(sys.argv) > 1 else "Dental Clinic"
    location = sys.argv[2] if len(sys.argv) > 2 else "Miami"
    count = sys.argv[3] if len(sys.argv) > 3 else 3
    
    # Run the async pipeline
    results = asyncio.run(run_discovery_pipeline(niche, location, count))
    
    # Output the final JSON for the parent process if needed
    # (Node.js can also just read the file)

