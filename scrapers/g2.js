
const BaseScraper = require('./base');

class G2Scraper extends BaseScraper {
    async scrape(company, startDate, endDate) {
        if (!this.page) await this.initialize();

        // Direct navigation is often blocked. Strategy: Search via Google.
        try {
            console.log('[G2] Enhancing stealth: Navigating via Google Search...');
            await this.page.goto('https://www.google.com/search?q=g2+' + encodeURIComponent(company) + '+reviews', { waitUntil: 'networkidle', timeout: 60000 });
            await this.simulateHumanBehavior();

            // Find and click the G2 link
            const link = await this.page.$('a[href*="g2.com/products"]');
            if (link) {
                console.log('[G2] Found G2 link on Google, clicking...');
                await Promise.all([
                    this.page.waitForNavigation({ waitUntil: 'networkidle', timeout: 60000 }),
                    link.click()
                ]);
            } else {
                console.log('[G2] Could not find G2 link on Google, trying direct...');
                const directUrl = `https://www.g2.com/products/${company.toLowerCase()}/reviews`;
                await this.page.goto(directUrl, { waitUntil: 'networkidle', timeout: 60000 });
            }

            console.log(`[G2] Page loaded successfully`);

            // Simulate human behavior to pass anti-bot checks
            await this.simulateHumanBehavior();
        } catch (e) {
            console.error("[G2] Navigation failed:", e.message);
            return [];
        }

        // Wait a bit for dynamic content
        await this.page.waitForTimeout(3000);

        // Check page title and content for blocking
        const title = await this.page.title();
        console.log(`[G2] Page title: ${title}`);

        if (title.includes('Access Denied') || title.includes('CAPTCHA') || title.includes('Just a moment')) {
            console.error('[G2] Blocked by anti-bot protections (Cloudflare/CAPTCHA)');
            return [];
        }

        let reviews = [];
        let pageCount = 0;
        let hasNext = true;

        while (hasNext && pageCount < 3) { // Limit to 3 pages for testing
            pageCount++;
            console.log(`[G2] Processing page ${pageCount}...`);

            // Try multiple selector strategies
            await this.page.waitForTimeout(2000);

            // Strategy 1: Schema.org markup
            let reviewElements = await this.page.$$('[itemprop="review"]');
            console.log(`[G2] Found ${reviewElements.length} reviews with [itemprop="review"]`);

            // Strategy 2: Common class-based selectors
            if (reviewElements.length === 0) {
                reviewElements = await this.page.$$('.paper.paper--white.paper--box, div[class*="review"]');
                console.log(`[G2] Found ${reviewElements.length} reviews with fallback selector`);
            }

            if (reviewElements.length === 0) {
                console.warn("[G2] No review elements found on page");
                break;
            }

            for (const el of reviewElements) {
                try {
                    // Try to extract data with multiple fallback strategies
                    let dateStr = null;
                    let title = 'No Title';
                    let description = 'No Content';
                    let rating = null;
                    let author = 'Anonymous';

                    // Date extraction
                    const dateEl = await el.$('[itemprop="datePublished"]');
                    if (dateEl) {
                        dateStr = await dateEl.getAttribute('content') || await dateEl.innerText();
                    } else {
                        const timeEl = await el.$('time');
                        if (timeEl) {
                            dateStr = await timeEl.getAttribute('datetime') || await timeEl.innerText();
                        }
                    }

                    if (!dateStr || !this.isDateInRange(dateStr, startDate, endDate)) {
                        continue;
                    }

                    // Title extraction
                    const titleEl = await el.$('[itemprop="headline"], h3, div[class*="title"]');
                    if (titleEl) {
                        title = await titleEl.innerText();
                    }

                    // Body extraction
                    const bodyEl = await el.$('[itemprop="reviewBody"], div[class*="body"], div[class*="content"]');
                    if (bodyEl) {
                        description = await bodyEl.innerText();
                    }

                    // Rating extraction
                    const ratingEl = await el.$('[itemprop="reviewRating"] [itemprop="ratingValue"], div[class*="rating"]');
                    if (ratingEl) {
                        rating = await ratingEl.getAttribute('content') || await ratingEl.innerText();
                    }

                    // Author extraction
                    const authorEl = await el.$('[itemprop="author"] [itemprop="name"], span[class*="author"]');
                    if (authorEl) {
                        author = await authorEl.innerText();
                    }

                    reviews.push({
                        title: title.trim(),
                        description: description.trim(),
                        date: dateStr,
                        rating: rating,
                        author: author.trim(),
                        source: 'G2'
                    });
                } catch (e) {
                    console.error("[G2] Error parsing a review:", e.message);
                }
            }

            console.log(`[G2] Extracted ${reviews.length} reviews so far`);

            // Pagination
            const nextButton = await this.page.$('a.next_page, a[rel="next"], button[aria-label*="Next"]');
            if (nextButton) {
                console.log('[G2] Clicking next page...');
                await nextButton.click();
                await this.page.waitForLoadState('networkidle');
            } else {
                hasNext = false;
            }
        }

        console.log(`[G2] Scraping complete. Total reviews: ${reviews.length}`);
        return reviews;
    }
}

module.exports = G2Scraper;
