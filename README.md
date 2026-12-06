# Playwright website scraper

A small JavaScript starter for collecting visible page metadata with Playwright.

## Setup

Requires Node.js 18 or newer.

```sh
npm install
npx playwright install chromium
cp .env.example .env
```

Edit `.env` and set your target website in `TARGET_URL`, and set the page cap
in `MAX_PAGES` (default 25, maximum 100). The scraper follows same-origin
internal links only. Keep `.env` private: it is excluded from Git and Docker
images. `.env.example` is only a template.

## Run

```sh
npm run scrape
```

The script starts at `TARGET_URL`, follows internal links up to `MAX_PAGES`,
and saves each page's title, visible text, headings, and up to 100 links as
formatted JSON. It waits for the page's DOM to load rather than waiting for all
network requests to stop. Set `OUTPUT_PATH` in `.env` to choose the output
file. Command-line values override the `.env` URL and output path:

```sh
npm run scrape -- https://example.com ./data/example.json
```

Edit `src/scrape.js` to select the fields you need from a site's rendered page.

To run the HTTP API locally, set `SCRAPER_API_KEY` and
`SCRAPER_ALLOWED_HOSTS` in `.env`, then run:

```sh
npm run serve
```

Keep this terminal open while the API is running. It listens at
`http://localhost:3000` by default. From another terminal, test it with:

```sh
curl -X POST http://localhost:3000/scrape \
  -H "Authorization: Bearer YOUR_SCRAPER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://dev.vitalss.org"}'
```

Replace `YOUR_SCRAPER_API_KEY` with the value from `.env`. The API returns an
object with `pagesScraped` and a `pages` array. It requires the starting URL in
its JSON body, follows same-origin links up to `MAX_PAGES`, and
`SCRAPER_ALLOWED_HOSTS` limits the allowed starting hostnames. Press `Ctrl+C`
in the server terminal to stop it.

`localhost` is only reachable from your own computer. n8n Cloud cannot call
this local address; deploy the API and use its public HTTPS URL instead.

## Deploy for n8n Cloud with Docker

n8n Cloud cannot run this project from your computer. Deploy it as a web
service with HTTPS. The included `Dockerfile` installs Node.js, Playwright,
and Chromium.

For example, to deploy on Render:

1. Push this project to a GitHub repository.
2. In Render, create a **Web Service** and connect that repository.
3. Select **Docker** as the runtime and deploy.
4. In the service's environment settings, add the variables below and redeploy.

For deployment, set these values in the hosting service's environment settings.
Do not upload your local `.env` or commit the API key:

- `SCRAPER_API_KEY`: a long, random secret shared with n8n.
- `SCRAPER_ALLOWED_HOSTS`: comma-separated exact hostnames the API may scrape,
  for example `dev.vitalss.org`.
- `MAX_PAGES`: maximum same-origin pages per request; defaults to `25` and is
  capped at `100`.
- `PORT`: supplied by the hosting service; defaults to `3000`.

After deployment, the host gives you a base HTTPS URL. The API endpoint is that
URL followed by `/scrape`. It expects a JSON body like
`{"url":"https://dev.vitalss.org"}` and responds with the scraped pages.

In n8n, use an **HTTP Request** node with method `POST`, the deployed
`https://<your-host>/scrape` URL, and that JSON body. Configure Header Auth
with header name `Authorization` and value `Bearer <SCRAPER_API_KEY>`. Store
the token in an n8n credential rather than hard-coding it in the workflow.

Only collect data you are authorized to access. Check the site's terms and
robots.txt, respect rate limits, and do not attempt to bypass logins, paywalls,
CAPTCHAs, or other access controls.
