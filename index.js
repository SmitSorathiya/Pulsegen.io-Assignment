
const { Command } = require('commander');
const fs = require('fs');
const G2Scraper = require('./scrapers/g2');
const CapterraScraper = require('./scrapers/capterra');
const program = new Command();

program
    .name('pulse-scraper')
    .description('Scrape reviews from G2 and Capterra')
    .requiredOption('-c, --company <name>', 'Company name')
    .requiredOption('-s, --start <date>', 'Start date (YYYY-MM-DD)')
    .requiredOption('-e, --end <date>', 'End date (YYYY-MM-DD)')
    .requiredOption('--source <source>', 'Source (g2, capterra, trustradius, all)')
    .parse();

const options = program.opts();

const TrustRadiusScraper = require('./scrapers/trustradius');

async function main() {
    const { company, start, end, source } = options;
    console.log(`Starting scrape for ${company} from ${start} to ${end} on ${source}`);

    let allReviews = [];

    if (source === 'g2' || source === 'all') {
        const g2 = new G2Scraper();
        try {
            const reviews = await g2.scrape(company, start, end);
            console.log(`Fetched ${reviews.length} reviews from G2`);
            allReviews = allReviews.concat(reviews);
        } catch (e) {
            console.error("G2 Scrape failed:", e);
        } finally {
            await g2.close();
        }
    }

    if (source === 'capterra' || source === 'all') {
        const capterra = new CapterraScraper();
        try {
            const reviews = await capterra.scrape(company, start, end);
            console.log(`Fetched ${reviews.length} reviews from Capterra`);
            allReviews = allReviews.concat(reviews);
        } catch (e) {
            console.error("Capterra Scrape failed:", e);
        } finally {
            await capterra.close();
        }
    }

    if (source === 'trustradius' || source === 'all') {
        const tr = new TrustRadiusScraper();
        try {
            const reviews = await tr.scrape(company, start, end);
            console.log(`Fetched ${reviews.length} reviews from TrustRadius`);
            allReviews = allReviews.concat(reviews);
        } catch (e) {
            console.error("TrustRadius Scrape failed:", e);
        } finally {
            await tr.close();
        }
    }

    const outputPath = 'reviews.json';
    fs.writeFileSync(outputPath, JSON.stringify(allReviews, null, 2));
    console.log(`Saved ${allReviews.length} reviews to ${outputPath}`);
}

main();
