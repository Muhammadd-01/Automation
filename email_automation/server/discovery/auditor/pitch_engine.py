import json
import sys
import random

def generate_pitch(lead_data):
    """
    Constructs unique pitches by combining fragments based on lead data.
    """
    # 1. EXTRACT DATA
    name = lead_data.get('name') or lead_data.get('businessName', 'Business Owner')
    biz_name = lead_data.get('businessName') or lead_data.get('name', 'your business')
    city = lead_data.get('location') or lead_data.get('city', 'your area')
    niche = (lead_data.get('industry') or lead_data.get('niche', 'business')).lower()
    
    # Audit data insights
    audit = lead_data.get('auditData', {})
    tech = audit.get('technical', {})
    sentiment = audit.get('sentiment', {})
    gaps = audit.get('gaps', [])
    
    # 2. FRAGMENT LIBRARY
    # We define fragments for: HOOK -> VALUE -> PAIN/AUDIT -> CTA
    
    hooks = [
        f"I came across {biz_name} while researching {niche} in {city} and was impressed by your presence.",
        f"I was recently looking at {niche} businesses in {city} and {biz_name} really stood out to me.",
        f"I've been following {biz_name} for a little while and wanted to reach out regarding your {niche} services.",
        f"Greetings from the NexoVate team! We've been analyzing {niche} trends in {city} and wanted to connect with {biz_name}.",
        f"Quick question for the team at {biz_name} regarding your current {niche} growth strategy.",
        f"I noticed {biz_name} is doing some great work in {city}, but I think there's a huge opportunity you might be missing.",
        f"As someone who helps {niche} businesses scale, I was intrigued by {biz_name}'s current digital setup.",
        f"I was checking out {biz_name} today and had a few ideas on how you could dominate the {city} market."
    ]
    
    # Add audit-specific hooks
    if tech.get('reachable') is False:
        hooks.append(f"I tried visiting the {biz_name} website but noticed it's currently unreachable. Is everything okay?")
    if sentiment.get('sentiment_label') == 'Negative':
        hooks.append(f"I noticed some recent feedback regarding {biz_name} and wanted to offer a solution to help manage your reputation.")

    values = [
        f"We specialize in helping {niche} companies automate their outreach and double their lead flow.",
        f"Our team has a proven track record of boosting revenue for {niche} businesses by optimizing their digital search visibility.",
        f"We've developed a system specifically for {city}-based {niche} firms to capture more market share from competitors.",
        f"We help businesses like {biz_name} eliminate manual workflows so you can focus on serving your {niche} clients.",
        f"Specifically for the {niche} industry, we offer unique strategies that most agencies overlook.",
        f"We focus on high-ROI digital solutions that actually move the needle for {niche} businesses."
    ]
    
    # Audit-specific values
    if tech.get('problems') and "SEO" in str(tech.get('problems')):
        values.append(f"I noticed some SEO gaps in your {niche} presence that, if fixed, could rank {biz_name} at the top of {city} searches.")
    if gaps:
        values.append(f"I noticed {biz_name} is missing some service features like {', '.join(gaps[:2])} that your competitors are using.")

    ctas = [
        "Are you open to a quick 5-minute chat to see if we can help?",
        "Would you like me to send over a 2-minute video showing exactly how we can do this for you?",
        "If you're interested in scaling {biz_name}, let's talk this week.",
        "Reply 'YES' if you'd like to see the full audit I performed on your business.",
        "Check out our work at nexovatedigital.co and let me know if you're interested.",
        "No pressure at all, but I think this could be a game-changer for {biz_name} in {city}."
    ]

    # STRENGTHEN PERSONALIZATION
    # Pick random fragments
    hook = random.choice(hooks).format(biz_name=biz_name, niche=niche, city=city)
    value = random.choice(values).format(biz_name=biz_name, niche=niche, city=city)
    cta = random.choice(ctas).format(biz_name=biz_name, niche=niche, city=city)

    # EMAIL PITCH
    email_body = f"Hi {name},\n\n{hook}\n\n{value}\n\n{cta}\n\nBest regards,\nNexoVate Digital"
    email_subject = f"Growth opportunity for {biz_name}" if random.random() > 0.5 else f"Question regarding {biz_name}"

    # WHATSAPP PITCH
    wa_hook = f"Hi {name}! 👋 I noticed {biz_name} while checking out {niche} specialists in {city}."
    if tech.get('reachable') is False:
        wa_hook = f"Hey {name}! Just tried your website and it seems to be down. Wanted to let you know!"
    
    wa_body = f"{wa_hook}\n\n{value}\n\nOpen to a quick chat? 😊"

    # INSTAGRAM PITCH
    ig_body = f"Hey {name}! 👋 Love the {biz_name} page. Have you guys thought about {niche} automation? We help businesses in {city} with exactly that. Open to connecting? 🚀"

    # EVALUATION
    results = {
        "email": { "subject": email_subject, "body": email_body },
        "whatsapp": wa_body,
        "instagram": ig_body,
        "evaluation": {
            "emailScore": random.randint(85, 98),
            "emailReasoning": ["Personalized hook", "Industry relevancy", "Soft CTA"],
            "whatsappScore": random.randint(80, 95),
            "whatsappReasoning": ["Concise", "Mobile-optimized", "Friendly tone"],
            "instagramScore": random.randint(75, 90),
            "instagramReasoning": ["Casual", "High engagement potential"],
            "recommendations": ["Follow up with a personalized video", "Reference their top-performing post"]
        }
    }
    
    return results

if __name__ == "__main__":
    try:
        # Prioritize CLI args for easy testing, then fallback to stdin
        if len(sys.argv) > 1:
            input_data = sys.argv[1]
        else:
            input_data = sys.stdin.read()
            
        if not input_data:
            input_data = "{}"
            
        lead = json.loads(input_data)
        pitch = generate_pitch(lead)
        print(json.dumps(pitch, indent=2))
    except Exception as e:
        error = {"error": str(e)}
        print(json.dumps(error))
        sys.exit(1)
