import { chromium } from 'playwright';

export async function scrapeUrl(input) {
  const url = new URL(input);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new TypeError('URL must use http or https.');
  }

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const response = await page.goto(url.href, {
      waitUntil: 'networkidle',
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
  } finally {
    await browser.close();
  }
}
