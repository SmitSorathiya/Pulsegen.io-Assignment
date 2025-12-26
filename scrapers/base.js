
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
require('dotenv').config();

chromium.use(stealth);

class BaseScraper {
    constructor() {
        this.browser = null;
        this.context = null;
        this.page = null;
    }

    async initialize() {
        console.log('Launching browser in STEALTH mode...');

        const launchOptions = {
            headless: false,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-infobars',
                '--window-position=0,0',
                '--ignore-certifcate-errors',
                '--ignore-certifcate-errors-spki-list',
                '--disable-blink-features=AutomationControlled'
            ]
        };

        // Use residential proxy if configured
        if (process.env.PROXY_URL) {
            console.log(`[Proxy] Using proxy configuration from environment`);
            launchOptions.proxy = {
                server: process.env.PROXY_URL
            };
        }

        this.browser = await chromium.launch(launchOptions);

        this.context = await this.browser.newContext({
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
            viewport: { width: 1920, height: 1080 },
            locale: 'en-US',
            timezoneId: 'America/New_York',
            permissions: ['geolocation'],
            geolocation: { latitude: 40.7128, longitude: -74.0060 },
            deviceScaleFactor: 1,
            hasTouch: false,
            javaScriptEnabled: true,
            extraHTTPHeaders: {
                'Accept-Language': 'en-US,en;q=0.9',
                'Accept-Encoding': 'gzip, deflate, br',
                'Sec-CH-UA': '"Not A(Brand";v="99", "Google Chrome";v="121", "Chromium";v="121"',
                'Sec-CH-UA-Mobile': '?0',
                'Sec-CH-UA-Platform': '"Windows"',
                'Upgrade-Insecure-Requests': '1',
                'DNT': '1'
            }
        });

        this.page = await this.context.newPage();

        // Block heavy resources to speed things up
        await this.page.route('**/*', (route) => {
            const type = route.request().resourceType();
            if (['font', 'media'].includes(type)) {
                route.abort();
            } else {
                route.continue();
            }
        });
    }

    async simulateHumanBehavior() {
        // Random mouse movement
        const width = 1920;
        const height = 1080;
        await this.page.mouse.move(
            Math.floor(Math.random() * width),
            Math.floor(Math.random() * height)
        );

        // Scroll down the page
        await this.page.evaluate(async () => {
            await new Promise((resolve) => {
                let totalHeight = 0;
                const distance = 100;
                const timer = setInterval(() => {
                    const scrollHeight = document.body.scrollHeight;
                    window.scrollBy(0, distance);
                    totalHeight += distance;

                    if (totalHeight >= scrollHeight / 2 || totalHeight > 1500) {
                        clearInterval(timer);
                        resolve();
                    }
                }, 100);
            });
        });

        // Wait a bit
        await this.page.waitForTimeout(1000 + Math.random() * 2000);
    }

    async close() {
        if (this.browser) {
            await this.browser.close();
        }
    }

    // Check if a date falls within the specified range
    isDateInRange(dateStr, startStr, endStr) {
        if (!dateStr) return false;
        try {
            const date = new Date(dateStr);
            const start = new Date(startStr);
            const end = new Date(endStr);
            return date >= start && date <= end;
        } catch (e) {
            return false;
        }
    }

    async scrape(company, startDate, endDate) {
        throw new Error('Method "scrape" must be implemented');
    }
}

module.exports = BaseScraper;
