import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scrapeUrl } from './scraper.js';

const input = process.argv[2];
const outputPath = process.argv[3]
  ? resolve(process.argv[3])
  : fileURLToPath(new URL('../scraped-data.json', import.meta.url));

if (!input) {
  console.error('Usage: npm run scrape -- <https://dev.vitalss.org> [output.json]');
  process.exitCode = 2;
} else {
  const result = await scrapeUrl(input);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(`Saved scraped data to ${outputPath}`);
}
