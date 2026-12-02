// Offline local static HTTP server for KOMOREBI TERRACE (Node 22 standard library only).
// Usage: node serve.ts [--port 8080]

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_DIR = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const args = process.argv.slice(2);
const portIdx = args.indexOf('--port');
const parsedPort = portIdx >= 0 ? Number(args[portIdx + 1]) : 8080;
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536 ? parsedPort : 8080;

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = createServer((req, res) => {
  const urlObj = new URL(req.url ?? '/', 'http://127.0.0.1');
  let cleanPath: string;
  try {
    cleanPath = decodeURIComponent(urlObj.pathname);
  } catch {
    res.writeHead(400).end('Bad Request');
    return;
  }
  if (cleanPath === '/' || cleanPath.endsWith('/')) {
    cleanPath += 'index.html';
  }
  const absPath = resolve(join(GAME_DIR, normalize(cleanPath)));
  if (absPath !== GAME_DIR && !absPath.startsWith(GAME_DIR + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const stats = statSync(absPath);
    if (!stats.isFile()) throw new Error('Not a file');
    const ext = extname(absPath).toLowerCase();
    res.writeHead(200, {
      'content-type': CONTENT_TYPES[ext] ?? 'application/octet-stream',
      'content-length': stats.size,
      'cache-control': 'no-store',
    });
    createReadStream(absPath).pipe(res);
  } catch {
    res.writeHead(404).end('Not Found');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`KOMOREBI TERRACE listening at http://127.0.0.1:${PORT}`);
});
