import os
import json
import sys
import io
from jinja2 import Environment, FileSystemLoader
from datetime import datetime

# Force UTF-8 encoding for stdout/stderr to prevent Unicode errors on Windows
if sys.stdout.encoding != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
if sys.stderr.encoding != 'utf-8':
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Optional: For PDF support install weasyprint
try:
    from weasyprint import HTML
    PDF_SUPPORT = True
except (ImportError, OSError, Exception) as e:
    PDF_SUPPORT = False
    print(f"[ReportGen] WARNING: weasyprint could not initialize ({e}). PDF generation will be skipped.")

def generate_report(audit_json, output_format="html"):
    """
    Generates an HTML or PDF report from the audit JSON.
    """
    # Use absolute paths to ensure templates are found regardless of CWD
    base_dir = os.path.dirname(os.path.abspath(__file__))
    templates_dir = os.path.join(base_dir, 'templates')
    generated_dir = os.path.join(base_dir, 'generated')
    
    # Ensure folders exist
    os.makedirs(generated_dir, exist_ok=True)
    
    file_loader = FileSystemLoader(templates_dir)
    env = Environment(loader=file_loader)
    template = env.get_template('business_audit.html')
    
    current_date = datetime.now().strftime("%B %d, %Y")
    output = template.render(audit=audit_json, date=current_date)
    
    safe_name = "".join([c if c.isalnum() else "_" for c in audit_json['business_name']])
    
    if output_format == "html":
        filename = os.path.join(generated_dir, f"{safe_name}_Audit.html")
        with open(filename, "w", encoding="utf-8") as f:
            f.write(output)
        
        # Return relative path for the crawler/manager to use
        rel_path = os.path.relpath(filename, os.path.dirname(base_dir))
        print(f"[ReportGen] HTML generated: {rel_path}")
        return rel_path.replace("\\", "/") # Use forward slashes for web compatibility
        
    elif output_format == "pdf" and PDF_SUPPORT:
        filename = os.path.join(generated_dir, f"{safe_name}_Audit.pdf")
        HTML(string=output).write_pdf(filename)
        rel_path = os.path.relpath(filename, os.path.dirname(base_dir))
        print(f"[ReportGen] PDF generated: {rel_path}")
        return rel_path.replace("\\", "/")
    else:
        return None

if __name__ == "__main__":
    # Test
    sample_audit = {
        "business_name": "Nexovate Test Clinic",
        "industry": "Healthcare",
        "audit_summary": "Overall technical health is poor with missing mobile optimization.",
        "technical_scores": {
            "website_quality": 4,
            "mobile_friendly": 2,
            "seo_rank": 5,
            "conversion_readiness": 3
        },
        "top_problems": ["No SSL", "Slow load time (8s)", "No WhatsApp button"],
        "recommendations": [
            { "title": "Speed Optimization", "description": "Compress images and use CDN.", "impact": "High" },
            { "title": "Lead Capturing", "description": "Add a floating WhatsApp button.", "impact": "High" }
        ],
        "agency_service_opportunities": ["Web Development", "Conversion Rate Optimization"]
    }
    
    # Ensure generated folder exists
    os.makedirs("generated", exist_ok=True)
    
    generate_report(sample_audit, "html")
    if PDF_SUPPORT:
        generate_report(sample_audit, "pdf")
