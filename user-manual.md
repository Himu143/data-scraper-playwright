# Playwright Website Scraper
## Complete Implementation & User Manual

**Project:** Website Scraping Automation  
**Technology:** JavaScript, Node.js, Playwright, Express.js, Docker, Render, n8n, Google Drive  
**Target Website:** https://dev.vitalss.org/

---

# 1. Project Overview

এই প্রজেক্টের মূল উদ্দেশ্য হলো Playwright ব্যবহার করে একটি website থেকে visible page metadata এবং content সংগ্রহ করা এবং n8n-এর মাধ্যমে সেই data Google Docs-এ সংরক্ষণ করা।

### Expected Features

1. Website URL থেকে page scraping।
2. HTTP status সংগ্রহ।
3. Page title সংগ্রহ।
4. Visible page text সংগ্রহ।
5. Page headings সংগ্রহ।
6. Website-এর links সংগ্রহ।
7. Scraped data JSON format-এ return।
8. n8n দিয়ে automated data processing।
9. Google Drive-এ Google Docs report তৈরি।

### System Architecture

```text
Target Website
     |
     v
Playwright Scraper
     |
     v
Express.js API Server
     |
     v
Docker Container
     |
     v
Render Cloud Hosting
     |
     v
HTTPS Scraper API
     |
     v
n8n HTTP Request
     |
     v
Code Node (Data Processing)
     |
     v
Google Drive
     |
     v
Google Docs Report
```

---

# 2. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript Runtime |
| Playwright | Browser Automation and Scraping |
| Chromium | Browser Engine |
| Express.js | REST API Server |
| Docker | Application Containerization |
| Render | Cloud Hosting |
| GitHub | Source Code Management |
| n8n | Workflow Automation |
| Google Drive | Report Storage |

---

# 3. Local Development Setup

## Step 1: Verify Node.js

Linux Terminal-এ নিচের commands চালাতে হবে।

```bash
node --version
npm --version
```

Node.js version 18 বা তার বেশি প্রয়োজন।

## Step 2: Project Setup

Project directory তৈরি করতে হবে।

```bash
mkdir playwright-scraper
cd playwright-scraper
```

GitHub থেকে existing project clone করার ক্ষেত্রেও এই ধাপ অনুসরণ করা যাবে।

## Step 3: Install Dependencies

```bash
npm install
```

Playwright Chromium install করতে হবে।

```bash
npx playwright install chromium
```

Linux browser dependencies প্রয়োজন হলে:

```bash
npx playwright install --with-deps chromium
```

## Step 4: Project Structure

প্রজেক্টের structure:

```text
data-scraper-playwright/
│
├── src/
│   ├── server.js
│   └── scraper.js
│
├── package.json
├── package-lock.json
├── Dockerfile
├── .gitignore
└── README.md
```

### Important Files

- server.js: Express API এবং authentication পরিচালনা করে।
- scraper.js: Playwright scraping logic পরিচালনা করে।
- package.json: Dependencies এবং execution scripts।
- Dockerfile: Deployment configuration।

---

# 4. Playwright Scraper Implementation

## Step 1: Scraping Logic

`src/scraper.js` ফাইলে `scrapeUrl()` function implement করতে হবে।

এটি নিচের information সংগ্রহ করবে:

| Field | Description |
|---|---|
| url | Target website URL |
| status | HTTP response status |
| title | Website page title |
| text | Visible page text |
| headings | H1 থেকে H6 পর্যন্ত headings |
| links | সর্বোচ্চ ১০০টি link |

উদাহরণ:

```javascript
const title = await page.title();

const text = await page.locator('body').innerText();

const headings = await page.locator(
  'h1, h2, h3, h4, h5, h6'
).allInnerTexts();

const links = await page.locator('a').evaluateAll(
  anchors => anchors.slice(0, 100).map(a => ({
    text: a.innerText.trim(),
    href: a.href
  }))
);
```

Collected data JSON format-এ return করতে হবে।

```javascript
return {
  url,
  status,
  title,
  text,
  headings,
  links
};
```

**Note:** উপরের snippets scraping logic-এর উদাহরণ। এগুলোকে existing `scrapeUrl()` implementation-এর সঙ্গে integrate করতে হবে।

## Step 2: Local Scraper Test

```bash
npm run scrape -- https://example.com
```

অথবা:

```bash
npm run scrape -- https://dev.vitalss.org
```

সফল হলে project root-এ `scraped-data.json` তৈরি হবে।

---

# 5. Express.js API Server

## Step 1: Server Configuration

`src/server.js` ফাইলে Express API তৈরি করতে হবে।

API-এর প্রধান দায়িত্ব:

- Incoming HTTP request গ্রহণ।
- Bearer Token authentication।
- Allowed hostname validation।
- URL validation।
- Playwright scraping function execute।
- JSON response প্রদান।

## Step 2: API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | API Health Check |
| POST | `/scrape` | Website Scraping |

### Health Check

```javascript
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Playwright Scraper API is running',
    endpoints: {
      health: 'GET /',
      scrape: 'POST /scrape'
    }
  });
});
```

### Scraping Endpoint

```javascript
app.post('/scrape', async (req, res) => {
  const result = await scrapeUrl(req.body.url);
  return res.json(result);
});
```

এটি শুধু endpoint-এর basic illustration। Production implementation-এ তোমার existing authentication, input validation এবং error handling রাখতে হবে।

## Step 3: Environment Variables

API security-এর জন্য নিচের environment variables প্রয়োজন।

| Variable | Purpose |
|---|---|
| SCRAPER_API_KEY | API Authentication |
| SCRAPER_ALLOWED_HOSTS | Allowed website hostname |
| PORT | Server Port |

Example:

```text
SCRAPER_API_KEY=YOUR_SECRET_KEY
SCRAPER_ALLOWED_HOSTS=dev.vitalss.org
PORT=3000
```

API Key কখনো GitHub repository-তে commit করা যাবে না।

---

# 6. Docker Configuration

## Step 1: Dockerfile

Project root directory-তে `Dockerfile` তৈরি করতে হবে।

উদাহরণ:

```dockerfile
FROM mcr.microsoft.com/playwright:v1.57.0-noble

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

ENV NODE_ENV=production

EXPOSE 3000

CMD ["npm", "start"]
```

এই configuration-এর জন্য `package.json`-এ `start` script এবং `src/server.js` থাকতে হবে।

## Step 2: package.json

প্রয়োজনীয় scripts:

```json
{
  "scripts": {
    "scrape": "node src/scraper.js",
    "start": "node src/server.js"
  }
}
```

**Note:** তোমার actual scraper export structure অনুযায়ী scrape script configure করতে হবে।

---

# 7. GitHub Repository Setup

Project GitHub-এ push করতে হবে।

```bash
git init

git add .

git commit -m "Initial Playwright scraper implementation"

git branch -M main

git remote add origin YOUR_GITHUB_REPOSITORY_URL

git push -u origin main
```

Repository:

https://github.com/Himu143/data-scraper-playwright

### Expected Repository Structure

```text
data-scraper-playwright/
├── Dockerfile
├── package.json
├── package-lock.json
├── src/
│   ├── server.js
│   └── scraper.js
└── README.md
```

---

# 8. Render Deployment

## Step 1: Render Account

Render Dashboard:

https://dashboard.render.com/

1. Render account login করতে হবে।
2. New + নির্বাচন করতে হবে।
3. Web Service নির্বাচন করতে হবে।
4. GitHub repository connect করতে হবে।
5. `data-scraper-playwright` repository select করতে হবে।

## Step 2: Runtime Configuration

| Configuration | Value |
|---|---|
| Name | data-scraper-playwright |
| Runtime | Docker |
| Branch | main |
| Root Directory | Blank, যদি Dockerfile root-এ থাকে |
| Dockerfile Path | ./Dockerfile |

## Step 3: Environment Variables

Render-এর Environment tab-এ:

```text
SCRAPER_API_KEY=YOUR_SECRET_KEY
SCRAPER_ALLOWED_HOSTS=dev.vitalss.org
```

PORT সাধারণত Render নিজেই provide করে।

## Step 4: Deploy

Create Web Service অথবা Deploy Web Service ক্লিক করতে হবে।

Deployment successful হলে Render একটি HTTPS URL দেবে।

Project API URL:

https://data-scraper-playwright.onrender.com

## Step 5: Health Check

Browser-এ URL ওপেন করতে হবে:

https://data-scraper-playwright.onrender.com/

Expected response:

```json
{
  "success": true,
  "message": "Playwright Scraper API is running",
  "endpoints": {
    "health": "GET /",
    "scrape": "POST /scrape"
  }
}
```

এটি নিশ্চিত করে যে API server চালু আছে।

---

# 9. API Authentication and Testing

## Step 1: API Endpoint

```text
POST https://data-scraper-playwright.onrender.com/scrape
```

## Step 2: Authorization

Postman-এ:

1. POST method নির্বাচন করতে হবে।
2. Authorization tab ওপেন করতে হবে।
3. Auth Type: Bearer Token।
4. Token field-এ Render-এর `SCRAPER_API_KEY` দিতে হবে।

অথবা Header ব্যবহার করতে হবে:

```text
Name: Authorization
Value: Bearer YOUR_SCRAPER_API_KEY
```

## Step 3: Request Body

Body → raw → JSON:

```json
{
  "url": "https://dev.vitalss.org"
}
```

## Step 4: Test Request

Postman অথবা Terminal থেকে request পাঠাতে হবে।

```bash
curl -X POST \
  https://data-scraper-playwright.onrender.com/scrape \
  -H "Authorization: Bearer YOUR_SCRAPER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://dev.vitalss.org"}'
```

## Expected Response

```json
{
  "url": "https://dev.vitalss.org/",
  "status": 200,
  "title": "VitalSS",
  "text": "Website content...",
  "headings": [],
  "links": []
}
```

Actual website content অনুযায়ী fields-এর values পরিবর্তিত হবে।

---

# 10. n8n Workflow Implementation

## Step 1: Create Workflow

n8n Dashboard:

https://app.n8n.cloud/

1. Create Workflow নির্বাচন করতে হবে।
2. Workflow Name দিতে হবে:

```text
Playwright Website Scraper
```

3. Manual Trigger Node যোগ করতে হবে।

## Step 2: HTTP Request Node

Manual Trigger-এর পর HTTP Request Node যোগ করতে হবে।

Configuration:

| Field | Value |
|---|---|
| Method | POST |
| URL | https://data-scraper-playwright.onrender.com/scrape |
| Authentication | Generic Credential Type |
| Generic Auth Type | Header Auth |

## Step 3: Header Auth Credential

Create New Credential নির্বাচন করতে হবে।

```text
Name: Authorization

Value: Bearer YOUR_SCRAPER_API_KEY
```

Credential Save করতে হবে।

API Key নিরাপদ রাখতে n8n Credential ব্যবহার করতে হবে।

## Step 4: Request Body

HTTP Request Node-এ:

- Send Body: Enabled
- Body Content Type: JSON
- Specify Body: Using JSON

Request:

```json
{
  "url": "https://dev.vitalss.org"
}
```

## Step 5: Execute HTTP Request

Execute Step ক্লিক করতে হবে।

সফল হলে HTTP Request Node-এর Output → JSON-এ scraped data দেখা যাবে।

Expected fields:

```json
{
  "url": "...",
  "status": 200,
  "title": "...",
  "text": "...",
  "headings": [],
  "links": []
}
```

---

# 11. n8n Data Processing

HTTP Request Node-এর পর Code Node যোগ করতে হবে।

Configuration:

```text
Mode: Run Once for All Items
```

JavaScript:

```javascript
const data = $input.first().json;

const content = `
WEBSITE SCRAPING REPORT

URL: ${data.url}
HTTP Status: ${data.status}
Title: ${data.title}

========================
PAGE CONTENT
========================

${data.text || ''}

========================
HEADINGS
========================

${(data.headings || []).join('\n')}

========================
LINKS
========================

${(data.links || []).map(link =>
  typeof link === 'string'
    ? link
    : `${link.text || ''} - ${link.href || link.url || ''}`
).join('\n')}
`;

return [{
  json: {
    title: `Scraping Report - ${data.title || 'Website'}`,
    content
  }
}];
```

### Important Data Mapping

HTTP Request Node-এর Output এবং Code Node-এর Input structure একই হতে হবে।

যদি HTTP Request-এর Output-এ data থাকে কিন্তু Code Node-এ না আসে, তাহলে:

1. Code Node-এর Input JSON check করতে হবে।
2. `$input.first().json` সঠিক data return করছে কি না দেখতে হবে।
3. API response nested হলে সঠিক nested property থেকে data নিতে হবে।

উদাহরণ:

```javascript
const response = $input.first().json;

console.log(response);

const data = response.data || response;
```

এটি শুধু তখনই ব্যবহার করতে হবে যখন actual API response-এ `data` property রয়েছে।

---

# 12. Google Drive and Google Docs Integration

## Step 1: Add Google Drive Node

Code Node-এর পর Google Drive Node যোগ করতে হবে।

Google Account connect করতে হবে।

## Step 2: Configure Google Drive

যদি Create From Text operation available থাকে:

| Field | Value |
|---|---|
| Resource | File |
| Operation | Create From Text |
| File Name | `{{$json.title}}` |
| File Content | `{{$json.content}}` |

Options থেকে Convert to Google Document enable করতে হবে।

## Step 3: Execute Google Drive Node

Execute Step ক্লিক করতে হবে।

Successful হলে Google Drive একটি File ID return করবে।

উদাহরণ:

```json
{
  "id": "YOUR_GOOGLE_DRIVE_FILE_ID"
}
```

File ID পাওয়া মানেই content সঠিকভাবে save হয়েছে এমন নয়।

Google Drive-এ document খুলে content verify করতে হবে।

---

# 13. Complete Workflow

Final n8n Workflow:

```text
Manual Trigger
      |
      v
HTTP Request
      |
      v
Code Node
      |
      v
Google Drive
      |
      v
Google Docs Report
```

### Node Responsibilities

| Node | Responsibility |
|---|---|
| Manual Trigger | Workflow start |
| HTTP Request | Playwright API call |
| Code | Format scraped data |
| Google Drive | Create report file |
| Google Docs | Readable report storage |

---

# 14. Troubleshooting Guide

| Problem | Possible Cause | Solution |
|---|---|---|
| Cannot GET / | Root route missing | GET `/` health route add |
| Cannot GET /scrape | GET method unsupported | POST method ব্যবহার |
| 401 Unauthorized | Invalid API key | Bearer Token verify |
| 403 Forbidden | Host not allowed | Allowed hostname check |
| 400 Bad Request | Invalid request body | JSON URL check |
| 502 Scrape Failed | Playwright execution error | Render logs check |
| Dockerfile not found | Dockerfile missing | Root directory-তে Dockerfile add |
| Empty Title | Scraper extraction issue | Page title extraction verify |
| Empty Page Content | Wrong selector or page loading | Browser rendering এবং body text check |
| Empty Headings | No matching headings or extraction issue | Heading selectors check |
| Google Drive blank file | Wrong data mapping | Code Node output verify |

### Important Debugging Rule

HTTP Status 200 মানেই scraping সফল হয়েছে এমন নয়।

নিচের সবগুলো যাচাই করতে হবে:

- Page title পাওয়া যাচ্ছে কি না।
- Visible text পাওয়া যাচ্ছে কি না।
- Headings পাওয়া যাচ্ছে কি না।
- Links পাওয়া যাচ্ছে কি না।
- Google Drive-এ সঠিক content save হচ্ছে কি না।

---

# 15. Security and Best Practices

1. API Key কখনো GitHub-এ commit করা যাবে না।
2. n8n-এ API Key Credential হিসেবে রাখতে হবে।
3. Allowed hostname সীমিত রাখতে হবে।
4. শুধুমাত্র authorized website scrape করতে হবে।
5. Website-এর Terms এবং robots.txt মেনে চলতে হবে।
6. Rate limit এবং request timeout configure করতে হবে।
7. Login, CAPTCHA বা paywall bypass করা যাবে না।
8. API server-এ URL এবং network access validation রাখতে হবে।
9. Public API-তে SSRF প্রতিরোধের জন্য private/internal IP destination block করতে হবে।
10. Scraping failure হলে error logging রাখতে হবে।

---

# 16. Future Improvements

পরবর্তী পর্যায়ে নিচের features implement করা যেতে পারে:

- Schedule Trigger দিয়ে automatic scraping।
- Multiple URL scraping।
- Website sitemap extraction।
- Dynamic content extraction।
- Screenshot capture।
- Metadata extraction।
- Structured JSON output।
- AI-based content classification।
- Duplicate content detection।
- Database storage।
- Automated website change detection।
- Email notification।
- Scraping history এবং monitoring dashboard।

---

# 17. Final Implementation Checklist

| Task | Status |
|---|---|
| Node.js setup | Implemented |
| Playwright installation | Implemented |
| Local scraping setup | Started |
| Express API implementation | Implemented |
| Docker configuration | Implemented |
| GitHub repository | Implemented |
| Render deployment | Successful |
| API Health Check | Successful |
| Bearer Authentication | Configured |
| POST Scraping API | Testing |
| n8n HTTP Request | Implemented |
| Code Node data formatting | Debugging |
| Google Drive integration | Tested |
| Final content validation | Pending |

---

# 18. Conclusion

এই implementation-এর মাধ্যমে Playwright-কে একটি standalone scraping service হিসেবে deploy করা হয়েছে। Express.js API server scraping request গ্রহণ করে, Docker application containerize করে এবং Render cloud hosting service API-কে HTTPS endpoint হিসেবে প্রকাশ করে।

n8n workflow API থেকে data সংগ্রহ করে, JavaScript Code Node-এর মাধ্যমে format করে এবং Google Drive-এ report হিসেবে সংরক্ষণ করে।

**Final Objective:** একটি reusable website scraping automation system তৈরি করা, যা পরবর্তীতে multiple websites, scheduled scraping এবং AI-based data extraction-এর জন্য সম্প্রসারণ করা যাবে।