import requests
from bs4 import BeautifulSoup
import time
import re
import sys
import io
import json

# Force UTF-8 encoding for stdout/stderr to prevent Unicode errors on Windows
if sys.stdout.encoding != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
if sys.stderr.encoding != 'utf-8':
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

def analyze_website(url):
    """
    Performs comprehensive heuristic-based technical analysis of a business website.
    Enhanced with deep SEO, performance, content, and technical checks.
    """
    if not url.startswith('http'):
        url = 'https://' + url
        
    audit_data = {
        "url": url,
        "reachable": False,
        "responsive": False,
        "ssl": False,
        "load_time": 0,
        # SEO Metrics
        "seo_h1": False,
        "seo_h1_count": 0,
        "meta_desc": False,
        "meta_desc_length": 0,
        "title_tag": None,
        "title_length": 0,
        "has_sitemap": False,
        "has_robots_txt": False,
        "has_favicon": False,
        "has_schema_markup": False,
        "has_og_tags": False,
        "has_twitter_cards": False,
        "alt_text_coverage": 0,
        # Performance Metrics
        "page_size_kb": 0,
        "image_count": 0,
        "script_count": 0,
        "stylesheet_count": 0,
        # Content Metrics
        "word_count": 0,
        "has_cta": False,
        "has_testimonials": False,
        # Contact & Conversion
        "contact_email": None,
        "phone": None,
        "whatsapp_button": False,
        "booking_system": False,
        "live_chat": False,
        "contact_form": False,
        # Social Links
        "instagram_link": None,
        "facebook_link": None,
        "linkedin_link": None,
        "twitter_link": None,
        # Issues
        "errors": [],
        "warnings": []
    }
    
    try:
        start_time = time.time()
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        response = requests.get(url, timeout=15, verify=True, headers=headers)
        audit_data["load_time"] = round(time.time() - start_time, 2)
        audit_data["reachable"] = True
        audit_data["ssl"] = url.startswith('https')
        
        # Page size
        audit_data["page_size_kb"] = round(len(response.content) / 1024, 2)
        
        soup = BeautifulSoup(response.text, 'html.parser')
        html_content = response.text.lower()
        
        # ===== SEO ANALYSIS =====
        # Title tag
        title_tag = soup.find('title')
        if title_tag:
            audit_data["title_tag"] = title_tag.get_text().strip()
            audit_data["title_length"] = len(audit_data["title_tag"])
            if audit_data["title_length"] < 30 or audit_data["title_length"] > 60:
                audit_data["warnings"].append(f"Title length ({audit_data['title_length']}) not optimal (30-60 chars)")
        else:
            audit_data["errors"].append("Missing title tag")
        
        # H1 tags
        h1_tags = soup.find_all('h1')
        audit_data["seo_h1"] = len(h1_tags) > 0
        audit_data["seo_h1_count"] = len(h1_tags)
        if len(h1_tags) == 0:
            audit_data["errors"].append("No H1 tag found")
        elif len(h1_tags) > 1:
            audit_data["warnings"].append(f"Multiple H1 tags ({len(h1_tags)}) - should have only 1")
        
        # Meta description
        meta_desc = soup.find('meta', attrs={'name': 'description'})
        if meta_desc and meta_desc.get('content'):
            audit_data["meta_desc"] = True
            audit_data["meta_desc_length"] = len(meta_desc.get('content'))
            if audit_data["meta_desc_length"] < 120 or audit_data["meta_desc_length"] > 160:
                audit_data["warnings"].append(f"Meta description length ({audit_data['meta_desc_length']}) not optimal (120-160 chars)")
        else:
            audit_data["errors"].append("Missing meta description")
        
        # Viewport meta (responsiveness)
        audit_data["responsive"] = bool(soup.find('meta', attrs={'name': 'viewport'}))
        if not audit_data["responsive"]:
            audit_data["errors"].append("Missing viewport meta tag - not mobile-friendly")
        
        # Favicon
        audit_data["has_favicon"] = bool(soup.find('link', rel='icon') or soup.find('link', rel='shortcut icon'))
        
        # Schema markup (JSON-LD)
        audit_data["has_schema_markup"] = bool(soup.find('script', type='application/ld+json'))
        
        # Open Graph tags
        audit_data["has_og_tags"] = bool(soup.find('meta', property=re.compile(r'^og:')))
        
        # Twitter Cards
        audit_data["has_twitter_cards"] = bool(soup.find('meta', attrs={'name': re.compile(r'^twitter:')}))
        
        # Alt text coverage
        images = soup.find_all('img')
        audit_data["image_count"] = len(images)
        images_with_alt = len([img for img in images if img.get('alt')])
        audit_data["alt_text_coverage"] = round((images_with_alt / len(images) * 100) if len(images) > 0 else 0, 1)
        if audit_data["alt_text_coverage"] < 80:
            audit_data["warnings"].append(f"Only {audit_data['alt_text_coverage']}% images have alt text")
        
        # Check for sitemap and robots.txt
        try:
            sitemap_url = url.rstrip('/') + '/sitemap.xml'
            sitemap_resp = requests.head(sitemap_url, timeout=5)
            audit_data["has_sitemap"] = sitemap_resp.status_code == 200
        except:
            pass
        
        try:
            robots_url = url.rstrip('/') + '/robots.txt'
            robots_resp = requests.head(robots_url, timeout=5)
            audit_data["has_robots_txt"] = robots_resp.status_code == 200
        except:
            pass
        
        # ===== PERFORMANCE ANALYSIS =====
        audit_data["script_count"] = len(soup.find_all('script'))
        audit_data["stylesheet_count"] = len(soup.find_all('link', rel='stylesheet'))
        
        if audit_data["load_time"] > 3:
            audit_data["warnings"].append(f"Slow load time: {audit_data['load_time']}s (should be < 3s)")
        
        if audit_data["page_size_kb"] > 1000:
            audit_data["warnings"].append(f"Large page size: {audit_data['page_size_kb']}KB (should be < 1000KB)")
        
        # ===== CONTENT ANALYSIS =====
        # Word count (visible text only)
        text_content = soup.get_text()
        words = re.findall(r'\b\w+\b', text_content)
        audit_data["word_count"] = len(words)
        
        if audit_data["word_count"] < 300:
            audit_data["warnings"].append(f"Thin content: only {audit_data['word_count']} words")
        
        # Call-to-action detection
        cta_keywords = ['book now', 'contact us', 'get started', 'sign up', 'call now', 'schedule', 'buy now', 'learn more']
        audit_data["has_cta"] = any(kw in html_content for kw in cta_keywords)
        
        # Testimonials/reviews
        testimonial_keywords = ['testimonial', 'review', 'customer says', 'client feedback']
        audit_data["has_testimonials"] = any(kw in html_content for kw in testimonial_keywords)
        
        # ===== CONVERSION TOOLS =====
        audit_data["whatsapp_button"] = 'wa.me' in html_content or 'whatsapp' in html_content
        audit_data["booking_system"] = any(x in html_content for x in ['booking', 'appointment', 'calendly', 'reserve', 'schedule'])
        audit_data["live_chat"] = any(x in html_content for x in ['livechat', 'tawk.to', 'intercom', 'drift', 'crisp'])
        audit_data["contact_form"] = bool(soup.find('form')) and ('contact' in html_content or 'email' in html_content)
        
        # ===== SOCIAL LINKS =====
        ig_pattern = r'instagram\.com\/([a-zA-Z0-9_\.]+)'
        ig_match = re.search(ig_pattern, response.text)
        if ig_match:
            audit_data["instagram_link"] = ig_match.group(0)
        
        fb_pattern = r'facebook\.com\/([a-zA-Z0-9_\.]+)'
        fb_match = re.search(fb_pattern, response.text)
        if fb_match:
            audit_data["facebook_link"] = fb_match.group(0)
        
        li_pattern = r'linkedin\.com\/(company|in)\/([a-zA-Z0-9_\-]+)'
        li_match = re.search(li_pattern, response.text)
        if li_match:
            audit_data["linkedin_link"] = li_match.group(0)
        
        tw_pattern = r'twitter\.com\/([a-zA-Z0-9_]+)'
        tw_match = re.search(tw_pattern, response.text)
        if tw_match:
            audit_data["twitter_link"] = tw_match.group(0)
            
        # ===== CONTACT INFO EXTRACTION =====
        email_pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'
        emails = re.findall(email_pattern, response.text)
        if emails:
            # Filter common garbage emails
            valid_emails = [e for e in emails if not e.endswith(('.png', '.jpg', '.jpeg', 'example.com', 'sentry.io', 'w3.org'))]
            audit_data["contact_email"] = valid_emails[0] if valid_emails else None
        
        phone_pattern = r'\+?[1-9]\d{1,14}'
        phones = re.findall(phone_pattern, response.text)
        if phones:
            audit_data["phone"] = phones[0]
        
    except Exception as e:
        audit_data["errors"].append(str(e))
        
    return audit_data

if __name__ == "__main__":
    # Test
    import sys
    test_url = sys.argv[1] if len(sys.argv) > 1 else "https://wordpress.com"
    print(f"[WebAuditor] Analyzing {test_url}...")
    result = analyze_website(test_url)
    print(json.dumps(result, indent=2))
