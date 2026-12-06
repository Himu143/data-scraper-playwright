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

## Deploy for n8n Cloud with Docker

n8n Cloud cannot run this project from your computer. Deploy it as a web
service with HTTPS. The included `Dockerfile` installs Node.js, Playwright,
and Chromium.

For example, to deploy on Render:

1. Push this project to a GitHub repository.
2. In Render, create a **Web Service** and connect that repository.
3. Select **Docker** as the runtime and deploy.
4. In the service's environment settings, add the variables below and redeploy.

Do not commit the API key:

- `SCRAPER_API_KEY`: a long, random secret shared with n8n.
- `SCRAPER_ALLOWED_HOSTS`: comma-separated exact hostnames the API may scrape,
  for example `dev.vitalss.org`.
- `PORT`: supplied by the hosting service; defaults to `3000`.

After deployment, the host gives you a base HTTPS URL. The API endpoint is that
URL followed by `/scrape`. It expects a JSON body like
`{"url":"https://dev.vitalss.org"}` and responds with the scraped JSON.

In n8n, use an **HTTP Request** node with method `POST`, the deployed
`https://<your-host>/scrape` URL, and that JSON body. Configure Header Auth
with header name `Authorization` and value `Bearer <SCRAPER_API_KEY>`. Store
the token in an n8n credential rather than hard-coding it in the workflow.

Only collect data you are authorized to access. Check the site's terms and
robots.txt, respect rate limits, and do not attempt to bypass logins, paywalls,
CAPTCHAs, or other access controls.
