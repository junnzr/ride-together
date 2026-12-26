export const statusLabels = {
  pass: '키 기준 충족',
  guardian: '보호자 동반 조건',
  blocked: '키 기준 미충족',
  unknown: '추가 확인',
};
export function status(ride, child) {
  const h = Number(child.height),
    age = child.age === '' || child.age == null ? null : Number(child.age);
  if (!Number.isFinite(h) || h < 40 || h > 220) return 'unknown';
  if (h < ride.min || (ride.max !== null && h > ride.max)) return 'blocked';
  if (
    (age !== null && (!Number.isInteger(age) || age < 0 || age > 17)) ||
    (ride.checkBoundary && h === ride.solo)
  )
    return 'unknown';
  if ((age !== null && age < 3) || h < 80) return 'unknown';
  if (ride.ageMin !== null) {
    if (age === null) return 'unknown';
    if (age < ride.ageMin) return 'blocked';
  }
  if (ride.guardianBelowAge) {
    if (age === null) return 'unknown';
    if (age < ride.guardianBelowAge) return 'guardian';
  }
  if (h < ride.solo || (ride.guardianThrough && h === ride.solo)) return 'guardian';
  return 'pass';
}
export function evaluate(ride, children, guardians = 2) {
  const people = children.map((c) => status(ride, c));
  if (people.some((x) => x === 'blocked')) return { people, state: 'blocked' };
  if (people.some((x) => x === 'unknown')) return { people, state: 'unknown' };
  const need = people.filter((x) => x === 'guardian').length;
  if (!children.length || !Number.isInteger(guardians) || need > guardians)
    return { people, state: 'unknown', reason: '동반 보호자 수와 좌석 규정 확인' };
  return { people, state: need ? 'guardian' : 'pass' };
}
export function summarize(park, children, guardians) {
  const fits = park.rides.map((r) => ({ ...r, ...evaluate(r, children, guardians) }));
  return {
    fits,
    all: fits.filter((r) => r.state === 'pass').length,
    withAdult: fits.filter((r) => r.state === 'guardian').length,
    blocked: fits.filter((r) => r.state === 'blocked').length,
    unknown: fits.filter((r) => r.state === 'unknown').length,
  };
}
export function timeToMin(s) {
  const m = /^(\d{2}):(\d{2})$/.exec(s);
  if (!m) return NaN;
  let a = Number(m[1]),
    b = Number(m[2]);
  return a < 24 && b < 60 ? a * 60 + b : NaN;
}
export function minToTime(n) {
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
}
export function plan({
  park,
  children,
  guardians,
  selected,
  priority = [],
  closed = [],
  done = [],
  start,
  end,
  slot = 30,
  waits = {},
  boarding = 10,
  shortest = false,
  startZone = null,
  completed = 0,
  lastFinish,
  transfer = 15,
  breakTime = 45,
  pace = 8,
}) {
  const a = timeToMin(start),
    b = timeToMin(end);
  if (![slot, transfer, breakTime, pace].every((n) => Number.isFinite(n) && n >= 0) || slot === 0)
    return { error: '이용 시간을 확인해 주세요.', items: [], unscheduled: [] };
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a)
    return { error: '종료 시간은 시작 시간보다 뒤여야 합니다.', items: [], unscheduled: [] };
  const { fits } = summarize(park, children, guardians);
  const requested = new Set(selected);
  const unique = fits.filter(
    (r) =>
      requested.has(r.id) &&
      ['pass', 'guardian'].includes(r.state) &&
      !closed.includes(r.id) &&
      !done.includes(r.id),
  );
  const pins = new Set(priority);
  const priorityZones = new Set(unique.filter((r) => pins.has(r.id)).map((r) => r.zone));
  const zoneIndex = (z) => park.zones.indexOf(z);
  const duration = (id) => (waits[id] > 0 ? waits[id] + boarding : slot);
  unique.sort(
    (x, y) =>
      Number(pins.has(y.id)) - Number(pins.has(x.id)) ||
      (shortest ? duration(x.id) - duration(y.id) : 0) ||
      Number(priorityZones.has(y.zone)) - Number(priorityZones.has(x.zone)) ||
      zoneIndex(x.zone) - zoneIndex(y.zone) ||
      duration(x.id) - duration(y.id) ||
      Number(x.state === 'guardian') - Number(y.state === 'guardian'),
  );
  let t = a,
    zone = startZone,
    lunched = false,
    items = [],
    unscheduled = [];
  const add = (title, duration, type, extra = {}) => {
    if (t + duration > b) return false;
    items.push({ title, from: minToTime(t), to: minToTime(t + duration), type, ...extra });
    t += duration;
    return true;
  };
  // Replanning between rides must not restart the three-ride break counter.
  const last = timeToMin(lastFinish);
  if (pace > 0 && completed > 0 && completed % 3 === 0 && Number.isFinite(last) && a < last + pace) {
    add('물 마시기 · 잠깐 쉬기', Math.min(b - a, last + pace - a), 'break');
  }
  for (const ride of unique) {
    const minutes = duration(ride.id);
    let move = zone !== null && zone !== ride.zone ? transfer : 0;
    let lunchNeeded = !lunched && b - a >= 180 && a <= 750 && b >= 795 && t + move + minutes > 750;
    let cost = move + minutes + (lunchNeeded ? breakTime : 0);
    if (t + cost > b) {
      unscheduled.push(ride);
      continue;
    }
    if (lunchNeeded) {
      add('점심 · 휴식', breakTime, 'break');
      lunched = true;
    }
    if (move) add(ride.zone + ' 이동', move, 'walk');
    zone = ride.zone;
    add(ride.name, minutes, 'ride', { ride, ...(waits[ride.id] ? { wait: waits[ride.id] } : {}) });
    if (pace > 0 && (completed + items.filter((x) => x.type === 'ride').length) % 3 === 0 && t + pace <= b)
      add('물 마시기 · 잠깐 쉬기', pace, 'break');
  }
  for (const r of fits.filter(
    (r) => requested.has(r.id) && !unique.some((u) => u.id === r.id) && !done.includes(r.id),
  ))
    unscheduled.push(r);
  return {
    items,
    unscheduled,
    timeUsed: t - a,
    end: minToTime(t),
    rideCount: items.filter((x) => x.type === 'ride').length,
  };
}

// Only explicitly verified aliases belong to the same venue. Keep each source row.
export function rankRows(park, rows = []) {
  const names = new Set([park.name, park.genrankName, ...(park.rankAliases || [])]);
  const ids = new Set(park.genrankIds || []);
  names.delete(undefined);
  return rows
    .filter((row) => names.has(row.name) || ids.has(row.id))
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || b.mentions - a.mentions);
}
