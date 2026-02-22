import sys
import io
from textblob import TextBlob
import re

# Force UTF-8 encoding for stdout/stderr to prevent Unicode errors on Windows
if sys.stdout.encoding != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
if sys.stderr.encoding != 'utf-8':
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

def analyze_reviews(reviews_list):
    """
    Analyzes a list of reviews and extracts sentiment, keywords, and themes.
    Uses TextBlob for sentiment analysis (100% free, no API needed).
    
    Args:
        reviews_list: List of review dicts with 'text' and 'rating' keys
        
    Returns:
        dict with sentiment analysis results
    """
    if not reviews_list or len(reviews_list) == 0:
        return {
            "sentiment_score": 0,
            "sentiment_label": "Neutral",
            "positive_themes": [],
            "negative_themes": [],
            "common_keywords": [],
            "customer_pain_points": [],
            "strengths_mentioned": []
        }
    
    # Combine all review texts
    all_text = " ".join([r.get('text', '') for r in reviews_list])
    
    # Sentiment Analysis using TextBlob
    blob = TextBlob(all_text)
    sentiment_score = blob.sentiment.polarity  # -1 to 1
    
    # Classify sentiment
    if sentiment_score > 0.1:
        sentiment_label = "Positive"
    elif sentiment_score < -0.1:
        sentiment_label = "Negative"
    else:
        sentiment_label = "Neutral"
    
    # Extract keywords (most common nouns and adjectives)
    words = blob.words.lower()
    word_freq = {}
    for word in words:
        if len(word) > 3:  # Filter short words
            word_freq[word] = word_freq.get(word, 0) + 1
    
    # Get top keywords
    common_keywords = sorted(word_freq.items(), key=lambda x: x[1], reverse=True)[:10]
    common_keywords = [word for word, freq in common_keywords]
    
    # Identify positive and negative themes
    positive_keywords = ['great', 'excellent', 'amazing', 'best', 'love', 'perfect', 'wonderful', 
                        'fantastic', 'professional', 'friendly', 'clean', 'recommend']
    negative_keywords = ['bad', 'worst', 'terrible', 'poor', 'slow', 'rude', 'expensive', 
                        'dirty', 'unprofessional', 'wait', 'disappointed', 'avoid']
    
    positive_themes = [kw for kw in positive_keywords if kw in all_text.lower()]
    negative_themes = [kw for kw in negative_keywords if kw in all_text.lower()]
    
    # Extract specific pain points (sentences with negative sentiment)
    pain_points = []
    strength_points = []
    
    for review in reviews_list:
        text = review.get('text', '')
        sentences = TextBlob(text).sentences
        
        for sentence in sentences:
            sent_score = sentence.sentiment.polarity
            sentence_text = str(sentence).strip()
            
            if sent_score < -0.2 and len(sentence_text) > 20:
                pain_points.append(sentence_text[:150])  # Limit length
            elif sent_score > 0.3 and len(sentence_text) > 20:
                strength_points.append(sentence_text[:150])
    
    return {
        "sentiment_score": round(sentiment_score, 2),
        "sentiment_label": sentiment_label,
        "positive_themes": positive_themes[:5],
        "negative_themes": negative_themes[:5],
        "common_keywords": common_keywords[:8],
        "customer_pain_points": pain_points[:3],
        "strengths_mentioned": strength_points[:3],
        "review_count": len(reviews_list)
    }

def extract_service_gaps(sentiment_data):
    """
    Identifies potential service gaps based on negative themes and pain points.
    """
    gaps = []
    
    negative_themes = sentiment_data.get('negative_themes', [])
    pain_points = sentiment_data.get('customer_pain_points', [])
    
    # Map negative themes to service opportunities
    theme_to_service = {
        'slow': 'Speed & Efficiency Improvement',
        'wait': 'Appointment Scheduling System',
        'expensive': 'Pricing Strategy Review',
        'rude': 'Customer Service Training',
        'unprofessional': 'Staff Training & Development',
        'dirty': 'Facility Maintenance & Cleanliness',
        'poor': 'Quality Control Implementation'
    }
    
    for theme in negative_themes:
        if theme in theme_to_service:
            gaps.append(theme_to_service[theme])
    
    # Add generic gaps if pain points exist
    if len(pain_points) > 0:
        gaps.append('Customer Experience Optimization')
    
    return list(set(gaps))  # Remove duplicates

if __name__ == "__main__":
    # Test with sample reviews
    sample_reviews = [
        {"text": "Great service! The staff was very professional and friendly. Highly recommend!", "rating": "5 stars"},
        {"text": "Long wait times and the place was dirty. Not impressed.", "rating": "2 stars"},
        {"text": "Amazing experience. Best dental clinic in the area!", "rating": "5 stars"}
    ]
    
    result = analyze_reviews(sample_reviews)
    print("Sentiment Analysis Result:")
    print(f"Score: {result['sentiment_score']} ({result['sentiment_label']})")
    print(f"Positive Themes: {result['positive_themes']}")
    print(f"Negative Themes: {result['negative_themes']}")
    print(f"Pain Points: {result['customer_pain_points']}")
    print(f"Strengths: {result['strengths_mentioned']}")
    
    gaps = extract_service_gaps(result)
    print(f"\nService Gaps Identified: {gaps}")
