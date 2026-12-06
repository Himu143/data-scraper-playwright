# Playwright Scraper ও n8n সংযোগ নির্দেশিকা

## প্রকল্পটি কী করে

এই project একটি website-এর শুরু URL নিয়ে একই origin-এর internal links অনুসরণ
করে একাধিক page scrape করে। প্রতিটি page থেকে page URL, HTTP status, title,
দৃশ্যমান body text, `h1`/`h2`/`h3` headings এবং সর্বোচ্চ 100টি link সংগ্রহ করে।

এটি external domain-এ crawl করে না। একই page-এ fragment (`#section`) থাকা
link-গুলোকে একই URL হিসেবে ধরে; `MAX_PAGES` সীমা পৌঁছালে crawl থেমে যায়।

## ব্যবহৃত technology

- **Node.js (ES modules):** CLI script, HTTP server এবং shared scraper code।
- **Playwright ও Chromium:** JavaScript-rendered webpage খুলে DOM থেকে data
  সংগ্রহ করে।
- **Express:** scraper-কে `POST /scrape` HTTP API হিসেবে প্রকাশ করে।
- **dotenv:** local development-এ `.env` file থেকে configuration নেয়।
- **Docker:** deployment image-এ Node.js, npm dependencies ও Chromium install
  করে।
- **n8n HTTP Request node:** public HTTPS API-তে request পাঠিয়ে response-কে
  workflow-এর পরের node-গুলোতে ব্যবহার করতে পারে।

প্রধান npm command:

| Command | কাজ |
| --- | --- |
| `npm run scrape` | `.env`-এর `TARGET_URL` scrape করে JSON file-এ লেখে |
| `npm run serve` | HTTP API চালু করে |
| `npm test` | URL normalization ও open-resource timeout regression test চালায় |

## Code flow

### CLI: `src/scrape.js`

1. `dotenv/config` দিয়ে `.env` load করে।
2. command line-এর URL থাকলে সেটি নেয়; না থাকলে `TARGET_URL` ব্যবহার করে।
3. `MAX_PAGES` পড়ে এবং `scrapeSite()`-কে call করে।
4. ফলাফল `OUTPUT_PATH`-এ লেখে। CLI-তে output path দিলে সেটি `.env`-এর
   `OUTPUT_PATH`-কে override করে।

### Crawler: `src/scraper.js`

1. শুরু URL-এ `http` বা `https` আছে কিনা যাচাই করে।
2. Playwright Chromium চালু করে এবং শুরু page-টি load করে।
3. `domcontentloaded` হওয়া পর্যন্ত অপেক্ষা করে; তারপর page data সংগ্রহ করে।
4. page-এর সর্বোচ্চ 100টি link থেকে একই origin-এর link queue-তে যোগ করে।
5. আগেই দেখা বা queue করা URL বাদ দিয়ে সর্বোচ্চ `MAX_PAGES` page scrape করে।
6. শেষে `pagesScraped`, `maxPages` এবং page-গুলোর data-সহ একটি object দেয়।
7. কাজ শেষে browser বন্ধ করে।

`MAX_PAGES` default `25`; `1` থেকে `100`-এর মধ্যে integer হতে হবে। Sitemap
parse করা বা “Next” button-এ click করা বর্তমানে implement করা নেই—crawler
page-এ থাকা anchor link অনুসরণ করে।

### HTTP API: `src/server.js`

- `GET /` health check response দেয়.
- `POST /scrape` JSON body-তে `{ "url": "https://example.com" }` নেয়.
- `Authorization: Bearer <SCRAPER_API_KEY>` header-এ সঠিক API key চাই।
- URL protocol যাচাই করে এবং `SCRAPER_ALLOWED_HOSTS`-এ hostname আছে কিনা
  দেখে।
- অনুমোদিত URL-তে crawler চালিয়ে JSON response ফেরত দেয়।
- API failure হলে `502` দেয় এবং বিস্তারিত error server log-এ লেখে।

API response-এর shape:

```json
{
  "startUrl": "https://example.com/",
  "pagesScraped": 2,
  "maxPages": 25,
  "pages": [
    {
      "url": "https://example.com/",
      "status": 200,
      "title": "Example",
      "bodyText": "Page text...",
      "headings": ["Example"],
      "links": [
        {
          "text": "About",
          "href": "https://example.com/about"
        }
      ]
    }
  ]
}
```

## `.env` configuration

`.env`-এ প্রতিটি setting `KEY=value` format-এ লিখতে হবে। শুধু URL লিখলে সেটি
`TARGET_URL` হিসেবে load হবে না। উদাহরণ:

```env
TARGET_URL=https://dev.translara.io
OUTPUT_PATH=./scraped-data.json
SCRAPER_API_KEY=replace_with_a_long_random_secret
SCRAPER_ALLOWED_HOSTS=dev.translara.io
MAX_PAGES=25
PORT=3000
```

- `TARGET_URL`: CLI-এর starting page; API request-এ URL JSON body থেকে আসে।
- `OUTPUT_PATH`: CLI output file-এর path।
- `SCRAPER_API_KEY`: API authentication secret।
- `SCRAPER_ALLOWED_HOSTS`: API-তে অনুমোদিত hostname-এর comma-separated list;
  এখানে `https://` বা path লিখবেন না।
- `MAX_PAGES`: প্রতি crawl-এর page cap।
- `PORT`: local API port; default `3000`। Hosting provider নিজস্ব `PORT` দিলে
  সেটিই ব্যবহার হবে।

`.env`-এ আসল secret রাখুন, কিন্তু সেটি GitHub-এ commit করবেন না। `.gitignore`
এবং `.dockerignore` `.env` file বাদ দেয়; `.env.example` কেবল placeholder
template।

## Local run

```sh
npm install
npx playwright install chromium
cp .env.example .env
```

`.env`-এর values ঠিক করে CLI scrape চালান:

```sh
npm run scrape
```

অথবা URL/output path সরাসরি দিন:

```sh
npm run scrape -- https://dev.translara.io ./data/example.json
```

API local-এ চালাতে:

```sh
npm run serve
```

Default local endpoint `http://localhost:3000/scrape`। অন্য terminal থেকে
request পরীক্ষা:

```sh
curl -X POST http://localhost:3000/scrape \
  -H "Authorization: Bearer YOUR_SCRAPER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://dev.translara.io"}'
```

`YOUR_SCRAPER_API_KEY`-এর জায়গায় নিজের `.env` key দিন। Local API terminal-এ
`Ctrl+C` চাপলে server বন্ধ হবে।

## n8n-এর সাথে সংযোগ

n8n workflow-তে **HTTP Request** node API-র সাথে যুক্ত হওয়ার bridge হিসেবে
কাজ করে:

1. **Manual Trigger** বা **Schedule Trigger** যোগ করুন।
2. **HTTP Request** node যোগ করে method `POST` দিন।
3. URL দিন deployed service URL-এর শেষে `/scrape` যোগ করে, যেমন
   `https://<deployed-host>/scrape`।
4. Authentication হিসেবে Header Auth / Authorization header ব্যবহার করুন:
   `Authorization: Bearer <SCRAPER_API_KEY>`। API key n8n credential-এ রাখুন,
   workflow body বা source code-এ নয়।
5. Body type `JSON` দিয়ে starting URL পাঠান:
   ```json
   {
     "url": "https://dev.translara.io"
   }
   ```
6. পরের node-এ HTTP Request response-এর `pages` array ব্যবহার করুন। Page-গুলো
   আলাদা item করতে চাইলে n8n-এ **Split Out** node দিয়ে `pages` field split
   করুন।

### n8n Cloud-এর গুরুত্বপূর্ণ সীমা

n8n Cloud আপনার computer-এর `localhost`, local script বা local output file
পড়তে পারে না। তাই API-টি আগে HTTPS সমর্থিত host-এ deploy করতে হবে। Project-এ
Dockerfile আছে; README-তে Render-কে উদাহরণ হিসেবে দেখানো হয়েছে। Host-এর
dashboard-এ `SCRAPER_API_KEY`, `SCRAPER_ALLOWED_HOSTS`, এবং `MAX_PAGES`
configure করতে হবে। Host deploy হওয়ার পর পাওয়া public HTTPS URL-টাই n8n-এ
ব্যবহার করতে হবে।

এই codebase-এ API implementation আছে, কিন্তু কোনো deployed public URL বা
export করা n8n workflow নেই। তাই n8n Cloud connection সম্পূর্ণ করতে hosting
এ deploy এবং n8n-এ HTTP Request node configure করা এখনও আলাদা কাজ।

## কাজের সময় দেখা সমস্যাগুলো ও সমাধান

1. **Playwright package install বনাম browser install:** `npm install` library
   install করে; Chromium আলাদাভাবে `npx playwright install chromium` দিয়ে
   install করতে হয়। Dockerfile-এ Chromium ও Linux dependencies install করা
   আছে।
2. **n8n Cloud থেকে local script চালানো যায় না:** Cloud runtime local project
   বা `localhost` দেখতে পায় না। সমাধান হিসেবে Express API যোগ করা হয়েছে; Cloud
   workflow সেটিকে HTTP Request দিয়ে call করে।
3. **CLI file output n8n-এ সরাসরি যায় না:** CLI `scraped-data.json` লেখে।
   API route একই crawler ব্যবহার করে JSON response ফেরত দেয়, যাতে n8n সেই
   response পায়।
4. **`networkidle` timeout:** কিছু site background request চালু রাখে, তাই
   `/contact-us/` page-এ `networkidle` 30 সেকেন্ডে timeout করেছিল। Navigation
   এখন `domcontentloaded`-এ অপেক্ষা করে। Open resource চলার সময় scraper কাজ
   করছে কিনা তা regression test দিয়ে যাচাই করা হয়েছে।
5. **একাধিক page বেশি crawl হয়ে যাওয়ার ঝুঁকি:** একই origin-এর link-ই follow
   হয়, duplicate/fragment URL বাদ যায় এবং configurable `MAX_PAGES` cap আছে।
6. **`.env`-এ URL format:** `.env`-এ bare URL নয়, `TARGET_URL=https://...`
   format দিতে হয়। API call-এর URL আলাদা করে JSON body-তে পাঠাতে হয়।
7. **JSON output file দুটির ভূমিকা:** `scraped-data.json` default output;
   `data/example.json` কেবল custom output path হিসেবে দিলে ব্যবহৃত হয়। পুরনো
   file-এ আগের scrape-এর schema/data থাকতে পারে; নতুন crawl-এর output-এ
   `pages` array থাকে।
8. **Docker image build network dependency:** Docker build-এ Debian package
   mirror থেকে browser system dependencies download হয়। একবার local build
   network fetch-এ আটকে গিয়েছিল, তাই ওই run-এ build সম্পন্ন হয়নি।

## Test

```sh
npm test
```

বর্তমান tests same-origin URL normalize করা, external link বাদ দেওয়া এবং
background resource request চললেও page scrape করা যাচাই করে।

শুধু আপনি অনুমোদিত website scrape করুন; target site-এর terms, robots.txt ও
rate limit মানুন। Login, paywall, CAPTCHA বা অন্য access control bypass করার
জন্য scraper ব্যবহার করবেন না।
