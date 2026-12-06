import { chromium } from 'playwright';

const MAX_ALLOWED_PAGES = 100;

function parseHttpUrl(input) {
  const url = new URL(input);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new TypeError('URL must use http or https.');
  }
  if (url.username || url.password) {
    throw new TypeError('URLs with embedded credentials are not allowed.');
  }
  return url;
}

export function normalizeInternalUrl(href, origin) {
  let url;
  try {
    url = new URL(href, origin);
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin) {
    return null;
  }
  url.hash = '';
  return url.href;
}

async function extractPage(page, url) {
  const response = await page.goto(url, {
    waitUntil: 'domcontentloaded',
    timeout: 30_000,
  });
  const data = await page.evaluate(() => ({
    title: document.title,
    bodyText: document.body.innerText.trim(),
    headings: [...document.querySelectorAll('h1, h2, h3')]
      .map((heading) => heading.innerText.trim())
      .filter(Boolean),
    links: [...document.querySelectorAll('a[href]')]
      .slice(0, 100)
      .map((link) => ({
        text: link.innerText.trim(),
        href: link.href,
      })),
  }));
  return {
    url: page.url(),
    status: response?.status() ?? null,
    ...data,
  };
}

export async function scrapeUrl(input) {
  const url = parseHttpUrl(input);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    return await extractPage(page, url.href);
  } finally {
    await browser.close();
  }
}

export async function scrapeSite(input, maxPages = 25) {
  const startUrl = parseHttpUrl(input);
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > MAX_ALLOWED_PAGES) {
    throw new RangeError(`maxPages must be an integer between 1 and ${MAX_ALLOWED_PAGES}.`);
  }

  const origin = startUrl.origin;
  const firstUrl = normalizeInternalUrl(startUrl.href, origin);
  const queue = [firstUrl];
  const queued = new Set(queue);
  const visited = new Set();
  const pages = [];

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    while (queue.length > 0 && pages.length < maxPages) {
      const currentUrl = queue.shift();
      queued.delete(currentUrl);
      if (visited.has(currentUrl)) continue;
      visited.add(currentUrl);

      const result = await extractPage(page, currentUrl);
      const finalUrl = new URL(result.url);
      if (finalUrl.origin !== origin) {
        throw new Error(`Page redirected outside the starting website: ${result.url}`);
      }
      visited.add(normalizeInternalUrl(result.url, origin));
      pages.push(result);

      for (const link of result.links) {
        const nextUrl = normalizeInternalUrl(link.href, origin);
        if (nextUrl && !visited.has(nextUrl) && !queued.has(nextUrl)) {
          queue.push(nextUrl);
          queued.add(nextUrl);
        }
      }
    }

    return {
      startUrl: startUrl.href,
      pagesScraped: pages.length,
      maxPages,
      pages,
    };
  } finally {
    await browser.close();
  }
}
