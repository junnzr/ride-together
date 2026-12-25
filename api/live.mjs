import { createFeed } from '../scripts/live-feed.mjs';

const snapshot = createFeed();
// Same handler for the local server and a Node HTTP function at /api/live.
export default async function live(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.writeHead(405);
    res.end('{}');
    return;
  }
  if (req.headers.origin === 'https://junnzr.github.io')
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
  res.end(JSON.stringify(await snapshot()));
}
