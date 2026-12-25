import { wishes } from './wish-types.mjs';
export const boarding = 10;
export const queueCredit = 'Powered by Queue-Times.com';
export const sourceLinks = {
  everland: 'https://queue-times.com/parks/125/queue_times',
  legoland: 'https://queue-times.com/parks/315/queue_times',
  lotte: 'https://queue-times.com/parks/333/queue_times',
  gyeongju: 'https://www.gjw.co.kr/Contents/contents.php?cmsNo=DA0200',
  seoulland: 'https://seoulland.co.kr/maintenance',
};
export const linkOnly = (id) => id === 'seoulland' || id === 'gyeongju';
const kst = (ts) => new Date(ts + 32400000).toISOString();
export const localTime = (ts) => kst(ts).slice(11, 16);
export const localDate = (ts) => kst(ts).slice(0, 10);

// Verify times on both sides of the relay, including after waking a sleeping tab.
const nightHours = (clock) => clock < '09:00' || clock >= '23:00';
export function currentFeed(data, parks, now = Date.now(), only = true) {
  const date = localDate(now);
  const clock = localTime(now);
  // A fresh queue timestamp is not evidence of park opening hours. The relay
  // can still mark rides open after midnight. Never use those flags for a trip.
  const night = nightHours(clock);
  const live = { date, clock, night, only, rides: {}, parks: {} };
  const fresh = (ts, limit) =>
    Number.isSafeInteger(ts) && ts <= now + 60000 && ts >= now - limit * 60000 && localDate(ts) === date;
  for (const park of parks) {
    const raw = data?.parks?.[park.id];
    const summary = { kind: 'missing', open: 0, closed: 0, waits: 0, total: park.rides.length };
    live.parks[park.id] = summary;
    if (linkOnly(park.id)) {
      summary.kind = 'link';
      continue;
    }
    if (night) {
      summary.kind = 'night';
      continue;
    }
    if (data?.version !== 1 || !fresh(data.asOf, 15) || raw?.kind !== 'queue' || !fresh(raw.checkedAt, 15))
      continue;
    for (const ride of park.rides) {
      const row = raw.rides?.[ride.id];
      if (!row || typeof row.open !== 'boolean' || !fresh(row.at, 15) || nightHours(localTime(row.at)))
        continue;
      const wait =
        row.open && Number.isInteger(row.wait) && row.wait > 0 && row.wait <= 360 ? row.wait : null;
      live.rides[ride.id] = { open: row.open, wait, at: row.at };
      if (wait) summary.waits++;
      if (row.open) summary.open++;
      else summary.closed++;
      summary.at = Math.max(summary.at || 0, row.at);
    }
    if (summary.at) summary.kind = 'queue';
  }
  return live;
}
export const forToday = (s) => (s.live && s.date === s.live.date ? s.live : null);
export function liveAllows(id, draft, live) {
  if (!live) return true;
  const row = live.rides[id];
  if (row) return row.open;
  return !live.only || draft.checked?.includes(id);
}
export function liveLabel(id, live, draft) {
  const row = live?.rides[id];
  if (!row) return draft?.checked?.includes(id) ? '직접 운행 확인' : '운행 미확인';
  if (!row.open) return '운행 안 함';
  return '운행 중 · ' + (row.wait ? '대기 ' + row.wait + '분' : '대기시간 미확인');
}
// A substituted favorite never modifies the saved star or overrides an exclusion.
export function substitute(eligible, all, draft, live, slot) {
  const original = draft.priority || [];
  const priority = original.filter((id) => eligible.some((r) => r.id === id));
  const swaps = [];
  const byId = (id) => all.find((r) => r.id === id);
  const duration = (id) => (live.rides[id]?.wait ? live.rides[id].wait + boarding : slot);
  for (const id of original) {
    const from = byId(id);
    if (
      !from ||
      draft.done.includes(id) ||
      draft.omit?.includes(id) ||
      !(live.rides[id]?.open === false || draft.closed.includes(id))
    )
      continue;
    const group = wishes.find((w) => w.ids.includes(id));
    const rank = (r) => [
      Number(!group?.ids.includes(r.id)),
      Number(!live.rides[r.id]?.open && !draft.checked?.includes(r.id)),
      duration(r.id) + (r.zone === from.zone ? 0 : 15),
    ];
    const options = eligible
      .filter((r) => !priority.includes(r.id))
      .sort((a, b) => {
        const x = rank(a),
          y = rank(b);
        return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
      });
    const to = options[0];
    if (to) priority.push(to.id);
    swaps.push({ from, to, same: group?.ids.includes(to?.id) ? group.title : null });
  }
  return { priority, swaps };
}

export function liveCredit(id) {
  return linkOnly(id) ? '운행 여부 직접 확인 ' + sourceLinks[id] : queueCredit + ' https://queue-times.com/';
}
