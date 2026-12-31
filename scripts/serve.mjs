// Serve only public files inside docs, plus the same-origin live endpoint.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import live from '../api/live.mjs';

const base = await realpath(fileURLToPath(new URL('../docs/', import.meta.url)));
const types = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.vtt': 'text/vtt; charset=utf-8',
};
const port = Number(process.env.PORT || 8000);
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path === '/api/live') return await live(req, res);
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405);
      return res.end();
    }
    const file = await realpath(resolve(base, '.' + path + (path.endsWith('/') ? 'index.html' : '')));
    if (!file.startsWith(base + sep)) throw Error('path');
    const info = await stat(file);
    if (!info.isFile()) throw Error('not a file');
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Accept-Ranges', 'bytes');
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = range ? Number(range[1]) : 0;
    const end = Math.min(info.size - 1, range?.[2] ? Number(range[2]) : info.size - 1);
    if (range && (start > end || start < 0)) {
      res.writeHead(416);
      return res.end();
    }
    if (range) res.setHeader('Content-Range', `bytes ${start}-${end}/${info.size}`);
    res.setHeader('Content-Length', end - start + 1);
    res.writeHead(range ? 206 : 200);
    if (req.method === 'HEAD' || !info.size) return res.end();
    const stream = createReadStream(file, { start, end });
    stream.on('error', () => res.destroy());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(port, '127.0.0.1', () => console.log('같이타  http://127.0.0.1:' + port + '/'));
