import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scrapeSite } from './scraper.js';

const input = process.argv[2] ?? process.env.TARGET_URL;
const maxPages = Number(process.env.MAX_PAGES ?? 25);
const outputPath = process.argv[3]
  ? resolve(process.argv[3])
  : resolve(
      process.env.OUTPUT_PATH ??
        fileURLToPath(new URL('../scraped-data.json', import.meta.url)),
    );

if (!input) {
  console.error(
    'Set TARGET_URL in .env or run: npm run scrape -- <https://example.com> [output.json]',
  );
  process.exitCode = 2;
} else {
  const result = await scrapeSite(input, maxPages);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(`Saved scraped data to ${outputPath}`);
}
