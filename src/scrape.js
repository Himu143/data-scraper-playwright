import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const input = process.argv[2];
const outputPath = process.argv[3]
  ? resolve(process.argv[3])
  : fileURLToPath(new URL('../scraped-data.json', import.meta.url));

if (!input) {
  console.error('Usage: npm run scrape -- <https://dev.vitalss.org> [output.json]');
  process.exitCode = 2;
} else {
  const url = new URL(input);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('URL must use http or https.');
  }

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const response = await page.goto(url.href, { waitUntil: 'networkidle' });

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

    const result = {
      url: page.url(),
      status: response?.status() ?? null,
      ...data,
    };

    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
    console.log(`Saved scraped data to ${outputPath}`);
  } finally {
    await browser.close();
  }
}
