
const BaseScraper = require('./base');

class TrustRadiusScraper extends BaseScraper {
    async scrape(company, startDate, endDate) {
        if (!this.page) await this.initialize();

        const url = `https://www.trustradius.com/products/${company.toLowerCase()}/reviews`;
        console.log(`[TrustRadius] Navigating to ${url}...`);

        try {
            await this.page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
            await this.simulateHumanBehavior();
            await this.page.waitForTimeout(3000);
            console.log('[TrustRadius] Page loaded successfully');
        } catch (e) {
            console.error("[TrustRadius] Navigation failed:", e.message);
            return [];
        }

        // Check for errors
        const title = await this.page.title();
        console.log(`[TrustRadius] Page title: ${title}`);

        if (title.includes('Page Not Found') || title.includes('404')) {
            console.error('[TrustRadius] Page not found - product may not exist');
            return [];
        }

        if (title.includes('Access Denied') || title.includes('CAPTCHA')) {
            console.error('[TrustRadius] Blocked by anti-bot protections');
            return [];
        }

        let reviews = [];
        let hasNext = true;
        let pageCount = 0;

        while (hasNext && pageCount < 3) { // Limit to 3 pages
            pageCount++;
            console.log(`[TrustRadius] Processing page ${pageCount}...`);

            await this.page.waitForTimeout(2000);

            // Try multiple selector strategies
            let cards = await this.page.$$('.serp-card, div[class*="review"], article');
            console.log(`[TrustRadius] Found ${cards.length} potential review cards`);

            if (cards.length === 0) {
                // Try alternative selectors
                cards = await this.page.$$('[data-testid*="review"], div[class*="Review"]');
                console.log(`[TrustRadius] Fallback found ${cards.length} cards`);
            }

            if (cards.length === 0) {
                console.warn("[TrustRadius] No review cards found");
                break;
            }

            for (const card of cards) {
                try {
                    let title = 'No Title';
                    let description = 'No Content';
                    let dateStr = null;
                    let rating = null;
                    let author = 'Anonymous';

                    // Extract title
                    const titleEl = await card.$('.review-title, h3, h4, strong, [class*="title"]');
                    if (titleEl) {
                        title = await titleEl.innerText();
                    }

                    // Extract date
                    const dateEl = await card.$('.review-date, time, span[class*="date"]');
                    if (dateEl) {
                        const dateText = await dateEl.innerText();
                        dateStr = dateText.trim();

                        // Try to parse relative dates like "2 months ago"
                        if (dateStr.includes('ago')) {
                            dateStr = new Date().toISOString().split('T')[0];
                        }
                    }

                    // Extract description
                    const bodyEl = await card.$('.review-summary, .review-content, p, div[class*="content"], div[class*="body"]');
                    if (bodyEl) {
                        description = await bodyEl.innerText();
                    }

                    // Extract rating
                    const ratingEl = await card.$('[class*="rating"], [class*="stars"]');
                    if (ratingEl) {
                        const ratingText = await ratingEl.innerText() || await ratingEl.getAttribute('aria-label') || '';
                        const match = ratingText.match(/(\d+(\.\d+)?)\s*(out of|\/)\s*(\d+)/);
                        rating = match ? match[1] : null;
                    }

                    // Extract author
                    const authorEl = await card.$('[class*="author"], [class*="reviewer"], [class*="user"]');
                    if (authorEl) {
                        author = await authorEl.innerText();
                    }

                    // Only add if we have some meaningful content
                    if (description !== 'No Content' || title !== 'No Title') {
                        reviews.push({
                            title: title.trim(),
                            description: description.trim(),
                            date: dateStr,
                            rating: rating,
                            author: author.trim(),
                            source: 'TrustRadius'
                        });
                    }
                } catch (e) {
                    console.error("[TrustRadius] Error parsing review:", e.message);
                }
            }

            console.log(`[TrustRadius] Extracted ${reviews.length} reviews so far`);

            // Pagination
            const nextButton = await this.page.$('a[aria-label*="Next"], button[aria-label*="Next"], a[rel="next"]');
            if (nextButton) {
                console.log('[TrustRadius] Clicking next page...');
                try {
                    await nextButton.click();
                    await this.page.waitForLoadState('networkidle');
                } catch (e) {
                    console.error('[TrustRadius] Pagination failed:', e.message);
                    hasNext = false;
                }
            } else {
                hasNext = false;
            }
        }

        console.log(`[TrustRadius] Scraping complete. Total reviews: ${reviews.length}`);
        return reviews;
    }
}

module.exports = TrustRadiusScraper;
