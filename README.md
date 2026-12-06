# Playwright website scraper

A small JavaScript starter for collecting visible page metadata with Playwright.

## Setup

Requires Node.js 18 or newer.

```sh
npm install
npx playwright install chromium
```

## Run

```sh
npm run scrape -- https://example.com
```

The script waits for network activity to settle, then saves the page title,
visible page text, headings, and up to 100 links as formatted JSON in
`scraped-data.json` in the project root. To choose another output file:

```sh
npm run scrape -- https://example.com ./data/example.json
```

Edit `src/scrape.js` to select the fields you need from a site's rendered page.

Only collect data you are authorized to access. Check the site's terms and
robots.txt, respect rate limits, and do not attempt to bypass logins, paywalls,
CAPTCHAs, or other access controls.
