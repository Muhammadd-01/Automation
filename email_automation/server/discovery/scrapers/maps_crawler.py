import asyncio
import random
import json
import os
import sys
import io
from playwright.async_api import async_playwright

# Force UTF-8 encoding for stdout/stderr to prevent Unicode errors on Windows
if sys.stdout.encoding != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
if sys.stderr.encoding != 'utf-8':
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# from playwright_stealth import stealth # Temporarily disabled due to version compatibility issues

async def scrape_google_maps(keyword, location, max_results=20):
    """
    Scrapes Google Maps for businesses based on keyword and location.
    Uses Playwright for browser automation.
    """
    search_query = f"{keyword} in {location}"
    url = f"https://www.google.com/maps/search/{search_query.replace(' ', '+')}"
    
    results = []
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        )
        page = await context.new_page()
        # await stealth(page) # Temporarily disabled
        
        print(f"[MapsHunter] Searching for: {search_query}...")
        await page.goto(url)
        
        # Reduced wait time: wait for result container instead of static 5s
        try:
            await page.wait_for_selector('div[role="feed"]', timeout=5000)
        except:
            await page.wait_for_timeout(2000)
        
        # Scrolling logic to load more results
        while len(results) < max_results:
            # More robust selector: all links pointing to a place
            entries = await page.query_selector_all('a[href*="/maps/place/"]')
            
            if not entries:
                # Try fallback for cards
                entries = await page.query_selector_all('div[role="feed"] > div > div[jsaction]')
            
            if not entries:
                break

            for entry in entries:
                if len(results) >= max_results:
                    break
                    
                try:
                    # Generic data extraction
                    name = await entry.get_attribute('aria-label')
                    if not name:
                        # Try to get text content if aria-label is missing
                        name = await entry.inner_text()
                        name = name.split('\n')[0] # Usually first line is business name

                    if not name or name in [r['name'] for r in results]:
                        continue
                        
                    # Click to load details
                    await entry.click()
                    # Reduced wait time for details
                    await page.wait_for_timeout(random.randint(500, 1500))
                    
                    # Extract detailed info from the sidebar
                    website = await page.query_selector('a[data-item-id="authority"]')
                    website_url = await website.get_attribute('href') if website else None
                    
                    phone = await page.query_selector('button[data-item-id^="phone:tel:"]')
                    phone_val = await phone.get_attribute('data-item-id') if phone else None
                    phone_val = phone_val.replace('phone:tel:', '') if phone_val else None
                    
                    address = await page.query_selector('button[data-item-id="address"]')
                    address_val = await address.get_attribute('aria-label') if address else None
                    
                    # Enhanced: Extract rating AND review count
                    rating_elem = await page.query_selector('span[role="img"]')
                    rating_val = await rating_elem.get_attribute('aria-label') if rating_elem else None
                    
                    # Extract review count separately
                    review_count_elem = await page.query_selector('button[aria-label*="reviews"]')
                    review_count = None
                    if review_count_elem:
                        review_text = await review_count_elem.get_attribute('aria-label')
                        # Extract number from text like "123 reviews"
                        import re
                        match = re.search(r'(\d+)', review_text)
                        review_count = int(match.group(1)) if match else 0

                    # Category
                    category = await page.query_selector('button[jsaction*="category"]')
                    category_val = await category.inner_text() if category else None

                    # Years in business
                    years = await page.query_selector('span:has-text("years in business")')
                    years_val = await years.inner_text() if years else None
                    
                    # NEW: Extract business hours
                    hours_button = await page.query_selector('button[data-item-id="oh"]')
                    business_hours = None
                    is_open_now = None
                    if hours_button:
                        hours_text = await hours_button.get_attribute('aria-label')
                        business_hours = hours_text
                        # Check if currently open
                        is_open_now = 'Open' in hours_text if hours_text else None
                    
                    # NEW: Extract photos count
                    photos_button = await page.query_selector('button[aria-label*="photos"]')
                    photos_count = 0
                    if photos_button:
                        photos_text = await photos_button.get_attribute('aria-label')
                        match = re.search(r'(\d+)', photos_text)
                        photos_count = int(match.group(1)) if match else 0
                    
                    # NEW: Extract recent reviews (top 3)
                    recent_reviews = []
                    try:
                        # Try to find and click reviews tab
                        reviews_tab = await page.query_selector('button[aria-label*="Reviews"]')
                        if reviews_tab:
                            await reviews_tab.click()
                            await page.wait_for_timeout(1000)
                            
                            # Extract review snippets
                            review_elements = await page.query_selector_all('div[data-review-id]')
                            for rev_elem in review_elements[:3]:  # Top 3 reviews
                                try:
                                    review_text_elem = await rev_elem.query_selector('span[class*="review-text"]')
                                    review_text = await review_text_elem.inner_text() if review_text_elem else ""
                                    
                                    review_rating_elem = await rev_elem.query_selector('span[role="img"]')
                                    review_rating = await review_rating_elem.get_attribute('aria-label') if review_rating_elem else ""
                                    
                                    if review_text:
                                        recent_reviews.append({
                                            'rating': review_rating,
                                            'text': review_text[:200]  # Limit to 200 chars
                                        })
                                except:
                                    continue
                    except:
                        pass  # Reviews extraction is optional
                    
                    business_info = {
                        "name": name,
                        "website": website_url,
                        "phone": phone_val,
                        "address": address_val,
                        "rating": rating_val,
                        "review_count": review_count,
                        "category": category_val,
                        "years_active": years_val,
                        "business_hours": business_hours,
                        "is_open_now": is_open_now,
                        "photos_count": photos_count,
                        "recent_reviews": recent_reviews,
                        "niche": keyword,
                        "city": location
                    }
                    
                    results.append(business_info)
                    print(f"  [+] Found: {name} | Reviews: {review_count} | Photos: {photos_count} | Website: {website_url}")
                    
                except Exception as e:
                    continue
            
            # Scroll down the feed
            feed = await page.query_selector('div[role="feed"]')
            if feed:
                await feed.evaluate('(el) => el.scrollTop += 500')
                await page.wait_for_timeout(2000)
            else:
                break # Feed not found or reached end
        
        await browser.close()
        
    return results

if __name__ == "__main__":
    # Test run
    # Usage: python maps_crawler.py "Dentist" "London"
    import sys
    if len(sys.argv) < 3:
        print("Usage: python maps_crawler.py <niche> <location>")
        sys.exit(1)
        
    keyword = sys.argv[1]
    location = sys.argv[2]
    
    data = asyncio.run(scrape_google_maps(keyword, location, 5))
    
    # Save results to local JSON
    output_path = "../data/raw_leads.json"
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w") as f:
        json.dump(data, f, indent=4)
        
    print(f"\n[MapsHunter] Successfully found {len(data)} leads. Saved to {output_path}")
