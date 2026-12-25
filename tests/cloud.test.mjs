import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { cloudCode } from '../scripts/bundle-cloud.mjs';
import { createFeed } from '../scripts/live-feed.mjs';

test('public Apps Script and Node adapters agree on the data and only request fixed public feeds', async () => {
  const cache = new Map(),
    calls = [],
    ttls = [];
  let requests,
    now = Date.parse('2026-12-25T06:04:00Z');
  const ride = { id: 14205, is_open: true, wait_time: 7, last_updated: new Date(now).toISOString() };
  const source = { rides: [ride], lands: [] };
  const reply = { getResponseCode: () => 200, getContentText: () => JSON.stringify(source) };
  const context = {
    Date: class extends Date {
      static now() {
        return now;
      }
    },
    UrlFetchApp: {
      fetchAll(args) {
        requests = args;
        calls.push('batch');
        if (calls.length > 1) throw Error('offline');
        return [reply, null, { getResponseCode: () => 503 }];
      },
      fetch(url) {
        calls.push(url);
        throw Error('offline');
      },
    },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (text) => ({ setMimeType: () => text }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    CacheService: {
      getScriptCache: () => ({
        get: (key) => cache.get(key),
        put(key, data, ttl) {
          ttls.push(ttl);
          cache.set(key, data);
        },
      }),
    },
  };
  const serve = vm.runInNewContext(cloudCode + '\ndoGet', context);
  const first = serve({ parameter: { url: 'https://example.org', height: 105 } });
  const node = createFeed(
    async (url) => (url.includes('/125/') ? Response.json(source) : new Response('', { status: 503 })),
    () => now,
  );
  assert.deepEqual(JSON.parse(first), await node());
  assert.equal(requests.length, 3);
  assert(
    requests.every(
      (r) =>
        /^https:\/\/queue-times\.com\/parks\/(125|315|333)\/queue_times\.json$/.test(r.url) &&
        !r.followRedirects,
    ),
  );
  assert.equal(serve(), first);
  assert.equal(calls.length, 1);
  now += 86400000;
  assert.equal(JSON.parse(serve()).parks.everland.kind, 'missing');
  assert.deepEqual(ttls, [300, 60]);
});

test('live release uses a public endpoint with a separate dated, offline comparison', () => {
  const html = readFileSync('docs/index.html', 'utf8');
  assert.match(
    html,
    /id="live" data-url="(?:https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec|(?:\.|https:\/\/[^/?#@]+)\/api\/live)"/,
  );
  assert.match(html, /href="https:\/\/queue-times\.com\/"[^>]*>Powered by Queue-Times.com/);
  assert.match(html, /지난 운행 기록으로 비교하기 · 2026-12-25 16:25/);
  assert.match(html, /id="record-1"[^]*?예상 3개[^]*?디스코 스핀 \(대기 5분\)/);
  assert.doesNotMatch(cloudCode, /seoulland|gjw\.co\.kr|genrank|PropertiesService|DriveApp|GmailApp/i);
  assert.deepEqual(
    [
      ...new Set(Array.from(html.matchAll(/https:\/\/www\.genrank\.com\/ko-kr\/(e|q|c)\//g), (m) => m[1])),
    ].sort(),
    ['c', 'e', 'q'],
  );
});
