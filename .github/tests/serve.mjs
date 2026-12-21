// Minimal static server for the smoke tests (the repo root, as deployed). Usage: node serve.mjs [port]
import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { resolve, extname, normalize } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..');
const PORT = +(process.argv[2] || process.env.PORT || 8765);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.png': 'image/png', '.ico': 'image/x-icon', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = resolve(ROOT, '.' + (path === '/' ? '/index.html' : path));
  if (!file.startsWith(ROOT) || file.includes('/.github/') || file.includes('/.git/')) { res.writeHead(404).end(); return; }
  try {
    // Test hook: with the cookie sw_version=N the worker is served under cache name coc-bible-vN,
    // as the next deploy would serve it (Playwright cannot intercept the browser's worker update check)
    const swVersion = /(?:^|;\s*)sw_version=(\d+)/.exec(req.headers.cookie || '');
    if (swVersion && path === '/service-worker.js') {
      const body = readFileSync(file, 'utf8').replace(/coc-bible-v\d+/, 'coc-bible-v' + swVersion[1]);
      res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-cache' }).end(body);
      return;
    }
    const st = statSync(file);
    if (!st.isFile()) throw new Error('not a file');
    // Validators like Apache's, so conditional requests (the worker's daily data check) get a 304
    const etag = `"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    const modified = new Date(Math.floor(st.mtimeMs / 1000) * 1000).toUTCString();
    const validators = { etag, 'last-modified': modified, 'cache-control': 'no-cache' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, validators).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'content-length': st.size, ...validators });
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
}).listen(PORT, () => console.log(`serving ${ROOT} on http://localhost:${PORT}`));
