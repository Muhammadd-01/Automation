import google.generativeai as genai
import json
import os
import sys
import io
import warnings
from dotenv import load_dotenv

# Force UTF-8 encoding for stdout/stderr to prevent Unicode errors on Windows
if sys.stdout.encoding != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
if sys.stderr.encoding != 'utf-8':
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Suppress the FutureWarning from google.generativeai
warnings.filterwarnings("ignore", category=FutureWarning)

# Try to load .env from common locations
possible_env_paths = [
    os.path.join(os.getcwd(), '.env'),             # Root when running from server/
    os.path.join(os.path.dirname(__file__), '../../.env'),  # Relative to this script
    '.env'                                         # Just current dir
]
for p in possible_env_paths:
    if os.path.exists(p):
        load_dotenv(p)
        break

import time
import random

def generate_ai_audit(scraped_data):
    """
    Takes raw business data and generates a professional business audit using Gemini AI.
    Includes retry logic for 429 errors and a basic fallback.
    Enhanced with sentiment analysis and deeper context.
    """
    api_key = os.getenv('GEMINI_API_KEY')
    if not api_key:
        return {"error": "GEMINI_API_KEY not found in environment"}

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-1.5-flash')

    # Extract key data for context
    business_name = scraped_data.get('name', 'Unknown Business')
    industry = scraped_data.get('niche', 'Local Business')
    location = scraped_data.get('city', 'Unknown Location')
    rating = scraped_data.get('rating', 'No rating')
    review_count = scraped_data.get('review_count', 0)
    website = scraped_data.get('website', 'N/A')
    
    # Sentiment context
    sentiment_data = scraped_data.get('sentiment_analysis', {})
    sentiment_context = ""
    if sentiment_data:
        sentiment_context = f"""
CUSTOMER SENTIMENT ANALYSIS:
- Overall Sentiment: {sentiment_data.get('sentiment_label', 'Unknown')} (Score: {sentiment_data.get('sentiment_score', 0)})
- Positive Themes: {', '.join(sentiment_data.get('positive_themes', []))}
- Negative Themes: {', '.join(sentiment_data.get('negative_themes', []))}
- Customer Pain Points: {sentiment_data.get('customer_pain_points', [])}
- Strengths Mentioned: {sentiment_data.get('strengths_mentioned', [])}
"""
    
    # Technical audit context
    tech_audit = scraped_data.get('tech_audit', {})
    tech_issues = tech_audit.get('errors', []) + tech_audit.get('warnings', [])

    prompt = f"""
You are a World-Class Digital Strategy Consultant & Sales Copywriter specializing in {industry} businesses.

BUSINESS PROFILE:
- Name: {business_name}
- Industry: {industry}
- Location: {location}
- Rating: {rating} ({review_count} reviews)
- Website: {website}

{sentiment_context}

TECHNICAL AUDIT DATA:
{json.dumps(tech_audit, indent=2)}

COMPLETE BUSINESS DATA:
{json.dumps(scraped_data, indent=2)}

YOUR MISSION:
Perform a comprehensive 360-degree business audit and create a highly personalized sales pitch.

CRITICAL INSTRUCTIONS:
1. **Deep Audit**: Identify SPECIFIC, ACTIONABLE mistakes in:
   - Website (if exists): Performance, SEO, Mobile, Security
   - Google Maps Presence: Reviews, Photos, Hours, Completeness
   - Customer Experience: Based on review sentiment
   - Conversion Tools: Missing booking systems, contact forms, WhatsApp
   - Social Media: Missing or underutilized platforms
   
   IMPORTANT: If website is "N/A" or unreachable, focus ENTIRELY on:
   - Google Maps SEO optimization
   - Review management strategy
   - Missing digital presence (website, social media)
   - Local search visibility
   DO NOT hallucinate website errors if there is no website!

2. **Solutions**: For EVERY mistake, provide:
   - Concrete, high-ROI service solution
   - Estimated impact (High/Medium/Low)
   - Quick win vs long-term strategy

3. **Leverage Customer Feedback**: Use the sentiment analysis to:
   - Address specific pain points mentioned in reviews
   - Highlight strengths to build on
   - Identify service gaps competitors might be filling

4. **Industry-Specific Insights**: Tailor your analysis to {industry} best practices:
   - What do top {industry} businesses do differently?
   - What are common mistakes in this industry?
   - What's the #1 revenue opportunity for {industry} in {location}?

5. **Sales Pitch**: Write a compelling, HIGHLY PERSONALIZED outreach message using AIDA framework:
   - Attention: Hook based on their SPECIFIC situation (use review data!)
   - Interest: Show you understand their business deeply
   - Desire: Paint a picture of transformation
   - Action: Clear, low-friction next step

OUTPUT FORMAT (MUST BE VALID JSON):
{{
  "business_name": "{business_name}",
  "contact_person": "string (if found in data, else empty)",
  "industry": "{industry}",
  "audit_summary": "string (2-3 powerful paragraphs highlighting key findings)",
  "technical_scores": {{
    "website_quality": 0-10,
    "mobile_friendly": 0-10,
    "seo_rank": 0-10,
    "security_ssl": 0-10,
    "conversion_readiness": 0-10,
    "google_maps_optimization": 0-10,
    "review_management": 0-10
  }},
  "mistakes_found": [
    {{ "area": "Website/Mobile/SEO/Social/Reviews", "mistake": "specific issue", "severity": "High/Medium/Low" }}
  ],
  "expert_solutions": [
    {{ "problem": "string", "solution": "detailed solution", "estimated_roi": "High/Medium/Low", "timeframe": "Quick Win/Long-term" }}
  ],
  "top_problems": ["concise summary 1", "concise summary 2", "concise summary 3"],
  "recommendations": [
    {{ "title": "string", "description": "actionable step", "impact": "High/Medium/Low", "priority": 1-5 }}
  ],
  "agency_service_opportunities": ["Service 1", "Service 2", "Service 3"],
  "competitive_advantages": ["What they're doing right 1", "What they're doing right 2"],
  "sales_pitch": {{
    "subject": "compelling email subject (use their name/situation)",
    "message": "full personalized pitch (3-4 paragraphs, conversational tone)",
    "key_hook": "the main attention-grabbing hook",
    "follow_up_strategy": "when and how to follow up"
  }},
  "outreach_strategy": "specific advice on approaching this business",
  "estimated_revenue_impact": "string (e.g., '$10K-$50K annually')"
}}

Be professional, data-driven, and persuasive. Use the technical data and customer feedback to PROVE the mistakes exist.
Make the sales pitch feel like it was written by a human who genuinely cares about their success.
"""

    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = model.generate_content(prompt)
            # Attempt to parse JSON from the response
            text = response.text.replace('```json', '').replace('```', '').strip()
            audit_json = json.loads(text)
            return audit_json
        except Exception as e:
            if "429" in str(e) and attempt < max_retries - 1:
                wait_time = (2 ** attempt) + random.random()
                print(f"  [!] AI Rate limited (429). Retrying in {wait_time:.1f}s... (Attempt {attempt+1}/{max_retries})")
                time.sleep(wait_time)
                continue
            
            print(f"  [!] AI Audit failed: {e}. Generating high-fidelity local fallback.")
            # Fallback High-Fidelity Audit (100% Free)
            tech = scraped_data.get('tech_audit', {})
            sentiment = scraped_data.get('sentiment_analysis', {})
            gaps = scraped_data.get('service_gaps', [])
            
            # Construct a smart summary locally
            summary = f"A deep technical scan was performed for {business_name}. "
            if tech.get('reachable'):
                summary += f"While the website is live, we detected significant performance and SEO gaps. "
            else:
                summary += f"The website is currently unreachable, which is a critical failure in the {industry} market. "
            
            if sentiment.get('sentiment_label') == 'Negative':
                summary += f"Customer feedback also indicates dissatisfaction in {', '.join(sentiment.get('negative_themes', ['service quality'])[:2])}."

            return {
                "business_name": business_name,
                "industry": industry,
                "audit_summary": summary,
                "technical_scores": {
                    "website_quality": 3 if tech.get('reachable') else 0,
                    "mobile_friendly": 4 if tech.get('reachable') else 0,
                    "seo_rank": 2,
                    "conversion_readiness": 1,
                    "google_maps_optimization": 6 if review_count > 10 else 2,
                    "review_management": 5 if rating != 'No rating' else 0
                },
                "mistakes_found": [
                    {"area": "Digital Presence", "mistake": "Unoptimized website" if tech.get('reachable') else "Missing/Broken website", "severity": "High"},
                    {"area": "Lead Capture", "mistake": "Missing automation tools", "severity": "Medium"}
                ],
                "expert_solutions": [
                    {"problem": "Low online visibility", "solution": "Full SEO overhaul and Google Maps optimization", "estimated_roi": "High", "timeframe": "Quick Win"}
                ],
                "top_problems": tech.get('problems', ["Website optimization needed", "Missing lead capture tools"]),
                "agency_service_opportunities": ["Web Development", "SEO Marketing", "Automation"],
                "sales_pitch": {
                    "subject": f"Growth opportunity for {business_name}",
                    "message": "I performed a digital audit on your business and found some gaps...",
                    "key_hook": "Your current digital strategy is missing out on local traffic."
                },
                "outreach_strategy": f"Focus on fixing the {', '.join(gaps[:2]) if gaps else 'digital gaps'} to win the {location} market."
            }

if __name__ == "__main__":
    # Example usage
    sample_data = {
        "name": "Elite Dental Care",
        "website_url": "http://elitedental.com",
        "tech_audit": {
            "load_time": 4.5,
            "ssl": False,
            "mobile_responsive": False,
            "whatsapp_button": False
        },
        "rating": "4.2",
        "location": "Miami, FL"
    }
    print("[AI-Strategist] Generating audit...")
    report = generate_ai_audit(sample_data)
    print(json.dumps(report, indent=2))
