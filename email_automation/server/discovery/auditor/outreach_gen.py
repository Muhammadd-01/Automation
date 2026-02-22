def generate_outreach_messages(audit_json):
    """
    Generates personalized outreach messages based on audit findings.
    """
    biz_name = audit_json['business_name']
    top_problem = audit_json['top_problems'][0] if audit_json['top_problems'] else "online visibility"
    
    # Email Template
    email = f"""
    Subject: Digital Audit for {biz_name}: Opportunities for growth

    Hi {biz_name} Team,

    I recently performed a quick digital audit of your online presence and noticed a few things that might be holding you back from capturing more leads—specifically related to {top_problem}.

    I've attached a detailed PDF audit report for you. It highlights:
    1. Technical performance gaps
    2. Recommendations to improve conversion
    3. Mobile responsiveness issues

    Would you be open to a quick 5-minute call to discuss how we can fix these issues for you?

    Best regards,
    Nexovate Digital Team
    """
    
    # WhatsApp Template
    whatsapp = f"Hi Team {biz_name}! 👋 I just finished a digital audit for your business and found some key areas for improvement, especially regarding {top_problem}. I've prepared a full report for you. Would you like me to share the link here? 😊"
    
    # Instagram DM Template
    instagram = f"Hey {biz_name}! 👋 Love your content. I actually noticed some quick technical fixes for your website that could help you convert more followers into customers. I have a 1-page audit ready if you want to see it! 🚀"
    
    return {
        "email": email.strip(),
        "whatsapp": whatsapp,
        "instagram": instagram
    }

if __name__ == "__main__":
    # Test
    sample = {"business_name": "Sparkle Dental", "top_problems": ["slow mobile loading speed"]}
    msgs = generate_outreach_messages(sample)
    print(json.dumps(msgs, indent=2))
