import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { normalizeInternalUrl, scrapeSite } from './scraper.js';

test('normalizes same-origin links and strips fragments', () => {
  assert.equal(
    normalizeInternalUrl('/about#team', 'https://example.com'),
    'https://example.com/about',
  );
});

test('does not follow links outside the starting origin', () => {
  assert.equal(
    normalizeInternalUrl('https://other.example/about', 'https://example.com'),
    null,
  );
  assert.equal(
    normalizeInternalUrl('mailto:hello@example.com', 'https://example.com'),
    null,
  );
});

test('scrapes a page while a resource request remains open', async () => {
  const server = createServer((request, response) => {
    if (request.url === '/stream') {
      response.writeHead(200, { 'content-type': 'image/png' });
      response.write(Buffer.from([137, 80, 78, 71]));
      return;
    }
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<title>Home</title><h1>Home</h1><img src="/stream">');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const result = await scrapeSite(`http://127.0.0.1:${port}/`, 1);
    assert.equal(result.pagesScraped, 1);
    assert.equal(result.pages[0].title, 'Home');
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
