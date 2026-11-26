// Local preview only (not deployed). Serves the static files, runs api/price.js, and applies the
// headers from vercel.json so the Content-Security-Policy is tested too.
// /download and /changelog answer 204 here, so testing never starts a real download.
// Pretend to be in another country with: http://localhost:4173/?country=IN (sets a cookie-free override for /api/price).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import priceHandler from './api/price.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const PRIVATE = ['/api/', '/dev-server.mjs', '/.', '/package.json', '/vercel.json', '/README.md'];
const config = JSON.parse(readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const extraHeaders = (config.headers || []).flatMap((rule) => rule.headers);
let country = process.env.COUNTRY || '';

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  extraHeaders.forEach((h) => res.setHeader(h.key, h.value));
  if (url.searchParams.has('country')) country = url.searchParams.get('country');
  if (config.redirects.some((r) => r.source === url.pathname)) { res.statusCode = 204; res.end(); return; }
  if (url.pathname === '/api/price') {
    if (country) req.headers['x-vercel-ip-country'] = country;
    priceHandler(req, res);
    return;
  }
  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  const hidden = PRIVATE.some((p) => url.pathname.startsWith(p));
  if (!file.startsWith(ROOT) || hidden) { res.statusCode = 404; res.end('Not found'); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  try {
    const data = await readFile(file);
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(data);
  } catch {
    res.statusCode = 404;
    res.end('Not found');
  }
}).listen(PORT, () => process.stdout.write(`Plico website on http://localhost:${PORT}\n`));
