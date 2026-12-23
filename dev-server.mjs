// Runs the pages and the comparison function on this computer: node dev-server.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
if (existsSync(join(root, '.env'))) for (const line of readFileSync(join(root, '.env'), 'utf8').split('\n')) {
  const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
}
const { default: compare } = await import('./netlify/functions/compare.mjs');
// Use the same headers as the live site, so a blocked resource shows up here first
const headers = Object.fromEntries([...readFileSync(join(root, 'netlify.toml'), 'utf8').matchAll(/^\s+([A-Z][\w-]+) = "(.*)"$/gm)].map((m) => [m[1], m[2]]));
headers['Cache-Control'] = 'no-store'; // always show the latest edit
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webp': 'image/webp', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const port = Number(process.env.PORT || 7880);

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === '/api/compare') {
      const chunks = []; let size = 0;
      for await (const c of req) { if ((size += c.length) > 5000) { res.writeHead(413).end(); return; } chunks.push(c); }
      const out = await compare(new Request(url, { method: req.method, headers: req.headers, ...(chunks.length && { body: Buffer.concat(chunks) }) }));
      res.writeHead(out.status, Object.fromEntries(out.headers)).end(await out.text());
      return;
    }
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^\/+/, '') || 'firstaid';
    if (!extname(path)) path += '.html';
    const file = join(root, 'site', path);
    if (!file.startsWith(join(root, 'site') + '/')) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { ...headers, 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': body.length }).end(body);
  } catch { if (!res.headersSent) res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/firstaid  and  /trials`));
