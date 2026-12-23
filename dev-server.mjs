// Runs the pages on this computer: node dev-server.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
// Use the same headers as the live site, so a blocked resource shows up here first
const headers = Object.fromEntries([...readFileSync(join(root, 'netlify.toml'), 'utf8').matchAll(/^\s+([A-Z][\w-]+) = "(.*)"$/gm)].map((m) => [m[1], m[2]]));
headers['Cache-Control'] = 'no-store'; // always show the latest edit
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webp': 'image/webp', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const APIS = new Map([...readFileSync(join(root, 'netlify.toml'), 'utf8').matchAll(/from = "(\/api\/\w+)"\s+to = "(.*)"/g)].map((m) => [m[1], m[2]]));
const port = Number(process.env.PORT || 7880);

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    const passOn = APIS.get(url.pathname);
    if (passOn) { const r = await fetch(passOn + url.search, { signal: AbortSignal.timeout(15000) }); return res.writeHead(r.status, { ...headers, 'content-type': r.headers.get('content-type') }).end(Buffer.from(await r.arrayBuffer())); }
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^\/+/, '') || 'firstaid';
    if (!extname(path)) path += '.html';
    const file = join(root, 'site', path);
    if (!file.startsWith(join(root, 'site') + '/')) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { ...headers, 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': body.length }).end(body);
  } catch { if (!res.headersSent) res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/firstaid, /trials, /leads, /movies, /nozama, /enter, /canine and /cpu`));
