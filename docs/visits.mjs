import { liveCredit } from './live.mjs';
import { eligible } from './compare.mjs';

export function recordVisit(comparison, date) {
  // Never serialize a child, a free-text field or an input draft into a travel file.
  return {
    format: 'ride-together/1',
    date,
    parks: comparison.byFamily.map((e) => ({
      id: e.id,
      rides: e.fit.fits.filter(eligible).map((r) => r.id),
    })),
  };
}

export function readVisit(text, parks) {
  if (text.length > 16384) throw new Error('size');
  const data = JSON.parse(text);
  if (
    data?.format !== 'ride-together/1' ||
    !validDate(data.date) ||
    !Array.isArray(data.parks) ||
    new Set(data.parks.map((p) => p?.id)).size !== data.parks.length ||
    !(
      data.parks.length === parks.length ||
      (data.parks.length === 3 &&
        ['everland', 'legoland', 'seoulland'].every((id) => data.parks.some((p) => p?.id === id)))
    ) ||
    !data.parks.every((p) => parks.some((v) => v.id === p?.id))
  )
    throw new Error('format');
  return {
    format: data.format,
    date: data.date,
    parks: parks
      .filter((p) => data.parks.some((v) => v.id === p.id))
      .map((park) => {
        const ids = data.parks.find((p) => p?.id === park.id)?.rides;
        if (
          !Array.isArray(ids) ||
          new Set(ids).size !== ids.length ||
          !ids.every((id) => park.rides.some((r) => r.id === id))
        )
          throw new Error('ride');
        return { id: park.id, rides: ids };
      }),
  };
}

export function changes(visit, comparison) {
  return comparison.byFamily
    .filter((e) => visit.parks.some((p) => p.id === e.id))
    .map((e) => {
      const then = visit.parks.find((p) => p.id === e.id).rides;
      return {
        park: e.park,
        gained: e.fit.fits.filter((r) => eligible(r) && !then.includes(r.id)),
        lost: e.fit.fits.filter((r) => !eligible(r) && then.includes(r.id)),
      };
    });
}

export function validDate(date) {
  return (
    typeof date === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  );
}
export function koreaDate(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
}
const text = (t) =>
  t
    .replaceAll('\\', '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, (c) => '\\' + c);
const stamp = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
const bytes = new TextEncoder();
function fold(line) {
  let result = '',
    size = 0;
  for (const c of line) {
    const n = bytes.encode(c).length;
    if (size + n > 75) {
      result += '\r\n ';
      size = 1;
    }
    result += c;
    size += n;
  }
  return result;
}
// One family outing with the whole route in the notes. Use UTC for Korea times
// and fold on UTF-8 code point boundaries (RFC 5545 section 3.1).
export function calendarFile(date, entry, trip, home, now = new Date()) {
  if (!validDate(date) || !trip.rideCount) throw new Error('No dated itinerary');
  const utc = (clock) => stamp(new Date(date + 'T' + clock + ':00+09:00'));
  const url = new URL('./', home);
  url.searchParams.set('park', entry.id);
  url.hash = 'family';
  const notes = [
    '같이타에서 다시 계산하기 ' + url.href,
    ...(trip.live
      ? [
          trip.live.date +
            ' ' +
            trip.live.clock +
            ' 기준 · ' + liveCredit(entry.id),
        ]
      : []),
    ...trip.items.map(
      (i) =>
        i.from +
        '–' +
        i.to +
        ' ' +
        i.title +
        (i.ride ? ' · ' + i.ride.zone : '') +
        (i.wait ? ' · 대기 ' + i.wait + '분' : ''),
    ),
    '예상 일정이에요. 당일 운영과 탑승 조건은 현장에서 확인하세요.',
    entry.park.official,
  ].join('\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gachita//Family itinerary//KO',
    'BEGIN:VEVENT',
    'UID:' + entry.id + '-' + date + '-' + utc(trip.items[0].from) + '@junnzr.github.io',
    'DTSTAMP:' + stamp(now),
    'DTSTART:' + utc(trip.items[0].from),
    'DTEND:' + utc(trip.end),
    'SUMMARY:' + text(entry.park.name + ' 가족 나들이'),
    'DESCRIPTION:' + text(notes),
    'URL:' + url.href,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
