// Serves the site the way GitHub Pages does. Unlike Windows and macOS, GitHub Pages cares about
// upper and lower case in file names, so a wrong case is a 404 here too.
import { createServer } from 'node:http';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

async function find(parts) {
  let at = ROOT;
  for (const part of parts) {
    if (/^[._]|^node_modules$/.test(part) || !(await readdir(at)).includes(part)) return null;
    at = path.join(at, part);
  }
  return at;
}

createServer(async (req, res) => {
  try {
    const { pathname, search } = new URL(req.url, 'http://localhost');
    let file = await find(decodeURIComponent(pathname).split('/').filter(Boolean));
    if (file && (await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) return res.writeHead(301, { location: pathname + '/' + search }).end();
      file = await find([...path.relative(ROOT, file).split(path.sep).filter(Boolean), 'index.html']);
    }
    if (!file) return res.writeHead(404).end('Not found');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(await readFile(file));
  } catch { res.writeHead(404).end('Not found'); }
}).listen(+process.env.PORT || 4173, '127.0.0.1');
