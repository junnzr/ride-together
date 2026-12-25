// Public GET only. No caller-supplied URLs, cookies, IDs or family information.
function doGet() {
  const output = (value) => ContentService.createTextOutput(value)
    .setMimeType(ContentService.MimeType.JSON);
  const cache = CacheService.getScriptCache();
  const now = Date.now();
  const key = 'rides-v1-' + koreaDate(new Date(now));
  const empty = JSON.stringify({ version: 1, asOf: now, parks: {} });
  const hit = cache.get(key);
  if (hit) return output(hit);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return output(cache.get(key) || empty);
  try {
    const existing = cache.get(key);
    if (existing) return output(existing);
    const ids = Object.keys(providers);
    const requests = ids.map(id => ({
      url: 'https://queue-times.com/parks/' + providers[id] + '/queue_times.json',
      followRedirects: false, muteHttpExceptions: true,
    }));
    let replies;
    try {
      replies = UrlFetchApp.fetchAll(requests);
    } catch (error) {
      // fetchAll can fail on a single connection error. Isolate the three sources.
      replies = requests.map(({url, ...options}) => {
        try { return UrlFetchApp.fetch(url, options); } catch (offline) { return null; }
      });
    }
    const parks = {};
    let count = 0;
    ids.forEach((id, i) => {
      try {
        if (!replies[i] || replies[i].getResponseCode() !== 200) throw Error('HTTP');
        parks[id] = queueData(id, JSON.parse(replies[i].getContentText()), now);
        count++;
      } catch (invalid) {
        parks[id] = { kind: 'missing', checkedAt: now, rides: {} };
      }
    });
    const value = JSON.stringify({ version: 1, asOf: now, parks });
    cache.put(key, value, count ? 300 : 60);
    return output(value);
  } finally {
    lock.releaseLock();
  }
}
