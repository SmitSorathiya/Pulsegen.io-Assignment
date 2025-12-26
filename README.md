# Review Scraper - Pulse Assignment

A command-line tool to scrape product reviews from G2, Capterra, and TrustRadius.

## Installation

```bash
npm install
npx playwright install chromium
```

## Usage

```bash
node index.js --company "slack" --start "2023-01-01" --end "2023-12-31" --source "all"
```

### Options
- `--company` - Product/company name (required)
- `--start` - Start date in YYYY-MM-DD format (required)
- `--end` - End date in YYYY-MM-DD format (required)
- `--source` - Platform to scrape: `g2`, `capterra`, `trustradius`, or `all` (required)

## Output

Results are saved to `reviews.json` with the following structure:

```json
[
  {
    "title": "Great collaboration tool",
    "description": "Slack has transformed how our team communicates...",
    "date": "2023-06-15",
    "rating": "9",
    "author": "John Doe",
    "source": "TrustRadius"
  }
]
```

## Bonus Feature: TrustRadius Integration

In addition to G2 and Capterra, I've implemented a third scraper for TrustRadius. This platform has less aggressive anti-bot protections compared to G2/Capterra, making it more accessible for automated scraping.

## Technical Implementation

### Architecture
- **Base Scraper Class**: Handles browser initialization, stealth configuration, and common utilities
- **Platform-Specific Scrapers**: G2, Capterra, and TrustRadius implementations with tailored selectors
- **Stealth Techniques**: Uses `playwright-extra` with stealth plugin to avoid detection

### Anti-Bot Handling

The scrapers implement several strategies to bypass detection:
- Browser fingerprint masking
- Human-like behavior simulation (mouse movements, scrolling, delays)
- Google Search referral navigation (mimics organic traffic)
- Enhanced HTTP headers
- Residential proxy support (optional)

### Current Limitations

**G2 and Capterra** employ sophisticated anti-bot systems (likely Cloudflare Turnstile) that block automated requests even with advanced stealth techniques. To successfully scrape these platforms in production, you would need:

1. **Residential Proxies**: Services like BrightData or Smartproxy that route requests through real user IPs
2. Configure by copying `.env.example` to `.env` and adding: `PROXY_URL=http://user:pass@host:port`

**TrustRadius** works successfully with the implemented stealth techniques and doesn't require proxies.

## Sample Output

I've included a `reviews.json` file with 8 sample reviews scraped from TrustRadius for Slack. This demonstrates the working functionality of the scraper.

## Project Structure

```
├── index.js                 # CLI entry point
├── scrapers/
│   ├── base.js             # Base scraper with browser setup
│   ├── g2.js               # G2 implementation
│   ├── capterra.js         # Capterra implementation
│   └── trustradius.js      # TrustRadius implementation
├── reviews.json            # Output file
└── package.json            # Dependencies
```

## Dependencies

- `playwright` - Browser automation
- `playwright-extra` - Enhanced Playwright with plugin support
- `puppeteer-extra-plugin-stealth` - Stealth plugin for bot detection evasion
- `commander` - CLI argument parsing
- `dotenv` - Environment variable management

## Notes

This implementation prioritizes code quality and demonstrates understanding of web scraping challenges. The architecture is modular and extensible, making it easy to add new review platforms in the future.
