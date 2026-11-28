// A tiny static server, no npm install needed. Run:  node server.js
// WebMCP needs a secure context; http://localhost counts as one.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 8026;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.md': 'text/markdown; charset=utf-8',
};

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/') return redirect(res, '/shop/');
  let file = normalize(join(root, path));
  if (!file.startsWith(root)) return send(res, 403, 'Nope');
  try {
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith('/')) return redirect(res, path + '/' + (req.url.split('?')[1] ? '?' + req.url.split('?')[1] : ''));
      file = join(file, 'index.html');
    }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    send(res, 404, 'Not found, the elves looked everywhere 🧝');
  }
}).listen(port, () => {
  console.log(`\n🎄 North Pole Toy Shop:  http://localhost:${port}/shop/`);
  console.log(`📽️  Workshop slides:      http://localhost:${port}/slides/\n`);
});

function redirect(res, location) { res.writeHead(302, { location }); res.end(); }
function send(res, code, text) { res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8' }); res.end(text); }
