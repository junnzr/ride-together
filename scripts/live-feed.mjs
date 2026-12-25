import { koreaDate } from '../docs/visits.mjs';

export const providers = { everland: 125, legoland: 315, lotte: 333 };
const minute = 60000;
// Reviewed against the provider's attraction IDs. Never join on list position,
// translated name similarity, or the order of the current API response.
export const rideIds = {
  everland: {
    14201: 'ev-콜럼버스대탐험',
    14207: 'ev-롤링엑스트레인',
    14184: 'ev-허리케인',
    14193: 'ev-더블락스핀',
    14185: 'ev-레이싱코스터',
    14235: 'ev-릴리댄스',
    14245: 'ev-비룡열차',
    14213: 'ev-피터팬',
    14205: 'ev-나는코끼리',
    14182: 'ev-스카이댄싱',
    14237: 'ev-범퍼카',
    14180: 'ev-매직스윙',
    14170: 'ev-썬더폴스',
    14209: 'ev-플래쉬팡팡',
    14186: 'ev-슈팅고스트',
    14176: 'ev-스페이스투어',
    14219: 'ev-로얄쥬빌리캐로셀',
    14183: 'ev-레니의마법학교',
    14169: 'ev-모니모RUSH',
    14203: 'ev-아마존익스프레스',
    14211: 'ev-사파리월드',
    14189: 'ev-로스트밸리',
  },
  legoland: {
    11207: 'll-팩토리-어드벤처-라이드',
    11223: 'll-멍키-클라임',
    11218: 'll-브릭파티-회전목마',
    11219: 'll-디스코-스핀',
    11209: 'll-레고랜드-전망대',
    11210: 'll-드래곤-코스터',
    11211: 'll-닌자고-더-라이드',
    14622: 'll-스핀짓주-마스터',
    11221: 'll-앵커스-어웨이',
    11216: 'll-레고-시티-공항',
    11226: 'll-레고랜드-익스프레스',
  },
  lotte: {
    14426: 'lotte-1189',
    14445: 'lotte-1188',
    14432: 'lotte-1193',
    14434: 'lotte-4731',
    14433: 'lotte-4154',
    14431: 'lotte-1192',
    14449: 'lotte-5962',
    14429: 'lotte-2146',
    14458: 'lotte-4161',
    14427: 'lotte-4116',
    14459: 'lotte-4613',
    14438: 'lotte-4162',
    14428: 'lotte-5029',
    14422: 'lotte-1198',
    14441: 'lotte-1201',
    14456: 'lotte-1199',
    14446: 'lotte-2444',
    14439: 'lotte-1209',
    14436: 'lotte-4470',
    16462: 'lotte-6313',
    14435: 'lotte-2286',
    14421: 'lotte-1214',
    14447: 'lotte-1206',
    14460: 'lotte-1204',
    14454: 'lotte-4735',
  },
};
export function queueData(id, data, now) {
  const rows = [...data.rides, ...data.lands.flatMap((group) => group.rides)];
  const rides = {};
  for (const row of rows) {
    if (!Number.isSafeInteger(row?.id)) continue;
    const key = rideIds[id][row.id];
    if (!key || typeof row.is_open !== 'boolean') continue;
    const at = Date.parse(row.last_updated);
    if (
      !Number.isFinite(at) ||
      !String(row.last_updated).endsWith('Z') ||
      at > now + minute ||
      now - at > 15 * minute ||
      koreaDate(new Date(at)) !== koreaDate(new Date(now))
    )
      continue;
    if (rides[key]) throw Error('duplicate');
    // Some entire feeds report zero while open. A missing wait is not a zero-minute queue.
    const wait =
      row.is_open && Number.isInteger(row.wait_time) && row.wait_time > 0 && row.wait_time <= 360
        ? row.wait_time
        : null;
    rides[key] = { open: row.is_open, wait, at };
  }
  if (!Object.keys(rides).length) throw Error('no fresh records');
  return { kind: 'queue', checkedAt: now, rides };
}

async function readSource(id, now, request) {
  const res = await request('https://queue-times.com/parks/' + providers[id] + '/queue_times.json', {
    signal: AbortSignal.timeout(7000), redirect: 'error',
  });
  if (!res.ok) throw Error('HTTP');
  return queueData(id, await res.json(), now);
}

// Fixed, anonymous requests. One failing source must not cancel the others.
export function createFeed(request = fetch, clock = Date.now) {
  const cache = new Map();
  async function park(id, now) {
    const cached = cache.get(id);
    const date = koreaDate(new Date(now));
    if (cached?.date === date && cached.expiry > now) return cached.promise;
    const entry = { date, expiry: now + 5 * minute };
    entry.promise = readSource(id, now, request).catch(() => {
      entry.expiry = now + minute;
      return { kind: 'missing', checkedAt: now, rides: {} };
    });
    cache.set(id, entry);
    return entry.promise;
  }
  return async () => {
    const now = clock();
    const pairs = await Promise.all(Object.keys(providers).map(async (id) => [id, await park(id, now)]));
    return { version: 1, asOf: now, parks: Object.fromEntries(pairs) };
  };
}
