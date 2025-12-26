
const BaseScraper = require('./base');

class CapterraScraper extends BaseScraper {
    async scrape(company, startDate, endDate) {
        if (!this.page) await this.initialize();

        // Strategy: Search via Google to appear organic
        try {
            console.log('[Capterra] Enhancing stealth: Navigating via Google Search...');
            await this.page.goto('https://www.google.com/search?q=capterra+' + encodeURIComponent(company) + '+reviews', { waitUntil: 'networkidle', timeout: 60000 });
            await this.simulateHumanBehavior();

            // Find and click the Capterra link
            const link = await this.page.$('a[href*="capterra.com/p/"]');
            if (link) {
                console.log('[Capterra] Found Capterra link on Google, clicking...');
                await Promise.all([
                    this.page.waitForNavigation({ waitUntil: 'networkidle', timeout: 60000 }),
                    link.click()
                ]);
            }
        } catch (e) {
            console.log('[Capterra] Google Search navigation failed, falling back to direct...');
        }

        // Try direct product page first
        const directUrl = `https://www.capterra.com/p/${company.toLowerCase()}/`;
        console.log(`[Capterra] Trying direct URL: ${directUrl}`);

        try {
            await this.page.goto(directUrl, { waitUntil: 'networkidle', timeout: 60000 });
            await this.page.waitForTimeout(3000);

            // Simulate human behavior
            await this.simulateHumanBehavior();

            const title = await this.page.title();
            console.log(`[Capterra] Page title: ${title}`);

            if (!title.includes('404') && !title.includes('Not Found')) {
                console.log('[Capterra] Direct URL worked, proceeding...');
                return await this.extractReviews(startDate, endDate);
            }
        } catch (e) {
            console.log('[Capterra] Direct URL failed, trying search...');
        }

        // Fallback to search
        const searchUrl = `https://www.capterra.com/search-results?keyword=${encodeURIComponent(company)}`;
        console.log(`[Capterra] Navigating to search: ${searchUrl}`);

        try {
            await this.page.goto(searchUrl, { waitUntil: 'networkidle', timeout: 60000 });
            await this.simulateHumanBehavior();
            await this.page.waitForTimeout(5000);

            // Try to find the first search result
            const firstResult = await this.page.$('a[href*="/p/"]');
            if (firstResult) {
                const href = await firstResult.getAttribute('href');
                console.log(`[Capterra] Found product link: ${href}`);

                const fullUrl = href.startsWith('http') ? href : `https://www.capterra.com${href}`;
                await this.page.goto(fullUrl, { waitUntil: 'networkidle', timeout: 60000 });
                await this.page.waitForTimeout(3000);

                return await this.extractReviews(startDate, endDate);
            } else {
                console.error("[Capterra] No search results found");
                return [];
            }
        } catch (e) {
            console.error("[Capterra] Search navigation failed:", e.message);
            return [];
        }
    }

    async extractReviews(startDate, endDate) {
        let reviews = [];

        // Try to navigate to reviews page if not already there
        const currentUrl = this.page.url();
        if (!currentUrl.includes('/reviews')) {
            const reviewsLink = await this.page.$('a[href*="/reviews"]');
            if (reviewsLink) {
                console.log('[Capterra] Navigating to reviews page...');
                await reviewsLink.click();
                await this.page.waitForLoadState('networkidle');
                await this.page.waitForTimeout(3000);
            }
        }

        console.log('[Capterra] Looking for review elements...');

        // Try multiple selector strategies
        let reviewCards = await this.page.$$('div[data-testid*="review"], div[class*="ReviewCard"], div[class*="review-card"]');
        console.log(`[Capterra] Found ${reviewCards.length} review cards`);

        if (reviewCards.length === 0) {
            // Fallback: try generic article or div with review-like structure
            reviewCards = await this.page.$$('article, div[class*="review"]');
            console.log(`[Capterra] Fallback found ${reviewCards.length} potential review elements`);
        }

        for (const card of reviewCards) {
            try {
                let title = 'No Title';
                let description = 'No Content';
                let dateStr = null;
                let rating = null;
                let author = 'Anonymous';

                // Extract title
                const titleEl = await card.$('h3, h4, strong, [class*="title"]');
                if (titleEl) {
                    title = await titleEl.innerText();
                }

                // Extract description
                const bodyEl = await card.$('p, div[class*="content"], div[class*="body"]');
                if (bodyEl) {
                    description = await bodyEl.innerText();
                }

                // Extract date
                const dateEl = await card.$('time, span[class*="date"]');
                if (dateEl) {
                    dateStr = await dateEl.getAttribute('datetime') || await dateEl.innerText();
                }

                // Extract rating
                const ratingEl = await card.$('[class*="rating"], [class*="stars"]');
                if (ratingEl) {
                    const ratingText = await ratingEl.innerText();
                    rating = ratingText.match(/\d+(\.\d+)?/)?.[0] || null;
                }

                // Extract author
                const authorEl = await card.$('[class*="author"], [class*="reviewer"]');
                if (authorEl) {
                    author = await authorEl.innerText();
                }

                // Only add if we have at least some content
                if (description !== 'No Content' || title !== 'No Title') {
                    reviews.push({
                        title: title.trim(),
                        description: description.trim(),
                        date: dateStr,
                        rating: rating,
                        author: author.trim(),
                        source: 'Capterra'
                    });
                }
            } catch (e) {
                console.error("[Capterra] Error parsing review:", e.message);
            }
        }

        console.log(`[Capterra] Scraping complete. Total reviews: ${reviews.length}`);
        return reviews;
    }
}

module.exports = CapterraScraper;
