import { metric } from './sources.mjs';
// Evaluate different family decisions on the very same, unmodified API answers.
import { compare, timedRows, tripFor, available } from './compare.mjs';
import { firstAt, replay } from './positions.mjs';
import { changes, recordVisit } from './visits.mjs';
import { brand, stamp, esc, historyCredit, icon } from './ui.mjs';
import { ticketLink } from './backup.mjs';
import { forToday } from './live.mjs';
const title = (e) => e.park.shortName || e.park.name.replace('레고랜드 코리아', '레고랜드');
const link = (e) => brand(e.rows[0], title(e));
const total = (list, key) => list.reduce((n, r) => n + r[key].length, 0);
const short = (x) => (x ? x.found + '/' + x.total : '자료 없음');

export function dayDecision(entries, state, rank, broad = false) {
  const rows = timedRows(entries, { ...state, live: null });
  const top = rows.filter((e) => e.trip.rideCount > 0 && e.trip.rideCount === rows[0].trip.rideCount);
  const frequency = (e) => replay(rank.weeks, [{ id: e.id, score: 1 }], 3, broad)?.found || 0;
  // A tie in estimated rides is broken only among eligible itineraries.
  top.sort((a, b) => frequency(b) - frequency(a) || b.score - a.score || a.trip.timeUsed - b.trip.timeUsed);
  return {
    rows,
    top,
    first: top[0],
    slots: replay(rank.weeks, rows, 3, broad, true),
    candidates: replay(rank.weeks, rows, 3, broad),
  };
}

export function dayPanel(decision, state, rank, broad) {
  const { first: e, top, slots, candidates } = decision;
  if (!e)
    return '<p>시간 안에 탈 수 있는 놀이기구가 없어요. <a href="#course">시간과 제외한 시설 확인하기</a></p>';
  const start = e.trip.items
    .filter((i) => i.ride)
    .slice(0, 2)
    .map((i) => i.from + ' ' + esc(i.title))
    .join(' → ');
  const limit = state.start + '–' + state.end + ' · 시설당 ' + state.slot + '분';
  const hits = replay(rank.weeks, [{ id: e.id, score: 1 }], 3, broad);
  return `<div class="day-scope"><a href="#course">${esc(limit)} <u>바꾸기</u></a></div>
    <div class="best-park">${stamp(e.id)}<div><small>예상 탑승 수 ${top.length > 1 ? '공동 1위' : '1위'}</small><h2>${link(e)}</h2><p>${e.trip.end} 종료 예정 · 후보 ${e.score}개</p></div><strong>${e.trip.rideCount}<small>개</small></strong></div>
    <p class="day-route">${start}</p>
    <div class="backup-actions"><button id="day-open" type="button" class="primary">${esc(title(e))} 코스 열기 ${icon('arrow')}</button>${ticketLink(e)}</div>
    <p class="day-note">이동과 휴식을 포함한 예상 일정이에요. ${top.length > 1 && hits ? top.length + '곳이 동률이라 AI 추천 첫 세 곳에 가장 자주 나온 공원을 골랐어요. ' + esc(title(e)) + '는 ' + metric(rank, short(hits) + '개') + ' 답변에 나왔어요.' : ''}</p>
    ${
      slots && candidates
        ? `<details class="journey-proof"><summary>AI 추천 첫 세 곳에 1위 공원이 나온 답변 ${icon('down')}</summary>
    <div class="answer-shift"><span>탑승 후보 기준<b>${metric(rank, short(candidates) + '개')}</b></span>${icon('arrow')}<span>하루 일정 기준<b>${metric(rank, short(slots) + '개')}</b></span></div>
    <p>후보가 가장 많은 곳은 ${candidates.best.map(link).join(' · ')}예요. 시간 안에 가장 많이 탈 수 있는 곳은 ${top.map(link).join(' · ')}예요. 공동 1위가 여럿 나와도 한 답변은 한 번만 세요. ${broad ? '지역명 없는 레고랜드도 포함했어요.' : '지역명 없는 레고랜드는 제외했어요.'}</p></details><div class="choice-source">${historyCredit(rank)}</div>`
        : ''
    }`;
}

// A change of winner does not imply a change of coverage. Pair each original
// response with itself, keeping all tied winners and counting aliases once.
export function answerShift(rank, before, after, broad = false) {
  const best = (rows) => {
    const n = Math.max(...rows.map((e) => e.score));
    return n > 0 ? rows.filter((e) => e.score === n) : [];
  };
  const was = best(before),
    now = best(after);
  if (!rank.weeks?.length || !was.length || !now.length) return null;
  const series = rank.weeks.map(({ week, patterns }) => {
    const row = { week, kept: 0, added: 0, lost: 0, neither: 0, total: 0 };
    for (const { positions, count } of patterns) {
      const includes = (group) => group.some((e) => firstAt(positions, e.id, broad) <= 3);
      const a = includes(was),
        b = includes(now);
      row[a ? (b ? 'kept' : 'lost') : b ? 'added' : 'neither'] += count;
      row.total += count;
    }
    return row;
  });
  const sum = (key) => series.reduce((n, s) => n + s[key], 0);
  return {
    was,
    now,
    series,
    total: sum('total'),
    added: sum('added'),
    lost: sum('lost'),
    kept: sum('kept'),
    neither: sum('neither'),
  };
}

function difference(visit, comparison, rank, broad) {
  const same = comparison.byFamily.filter((e) => visit.parks.some((p) => p.id === e.id));
  const before = same.map((e) => ({ ...e, score: visit.parks.find((p) => p.id === e.id).rides.length }));
  const delta = changes(visit, comparison).map((d) => ({
    ...d,
    entry: same.find((e) => e.id === d.park.id),
  }));
  delta.sort((a, b) => b.gained.length - a.gained.length || b.lost.length - a.lost.length);
  return {
    delta,
    gained: total(delta, 'gained'),
    lost: total(delta, 'lost'),
    shift: answerShift(rank, before, same, broad),
  };
}

// Only heights where eligibility can change need evaluating. The "+0.1"
// handles upper bounds, exact-boundary checks and inclusive guardian rules.
export function nextVisit(comparison, rank, state, previous, index = 0, broad = false) {
  const parks = comparison.byFamily.map((e) => e.park);
  const recorded = previous ? difference(previous, comparison, rank, broad) : null;
  const from = Number(state.children[index].height);
  const cuts = new Set([80]);
  for (const p of parks)
    for (const r of p.rides) {
      for (const v of [r.min, r.max, r.solo])
        if (Number.isFinite(v)) {
          cuts.add(v);
          cuts.add(Math.round(v * 10 + 1) / 10);
        }
    }
  const base = recordVisit(comparison, '');
  for (const height of [...cuts].filter((h) => h > from && h <= 220).sort((a, b) => a - b)) {
    const children = state.children.map((c, i) => (i === index ? { ...c, height } : c));
    const future = compare(parks, rank, children, +state.guardians);
    const diff = difference(base, future, rank, broad);
    if (diff.gained) return { recorded, from, height, future: diff };
  }
  return { recorded, from };
}

// Offer a real itinerary only for current, newly eligible rides. Keep exclusions,
// completed rides, seasonal limits, earlier favorites and current wait times.
export function newTrip(row, state) {
  const e = row.entry;
  const d = {
    season: 'all',
    omit: [],
    priority: [],
    done: [],
    closed: [],
    checked: [],
    ...state.drafts[e.id],
  };
  const ids = row.gained
    .filter((r) => available(r, d, forToday(state)) && !d.omit.includes(r.id))
    .map((r) => r.id);
  if (!ids.length) return null;
  const draft = { ...d, priority: [...new Set([...d.priority, ...ids])] };
  const trip = tripFor(e, { ...state, drafts: { ...state.drafts, [e.id]: draft } });
  const fresh = trip.items.filter((i) => ids.includes(i.ride?.id));
  return fresh.length ? { ...e, draft, trip, fresh } : null;
}

function shiftProof(x, rank, broad, from = '저장한 목록', to = '지금') {
  if (!x) return '<p>두 조건 모두에 비교할 공원과 추천 답변이 있어야 순위를 비교할 수 있어요.</p>';
  return `<div class="answer-shift"><span>${from}<b>${metric(rank, x.kept + x.lost + '/' + x.total + '개')}</b></span>${icon('arrow')}<span>${to}<b>${metric(rank, x.kept + x.added + '/' + x.total + '개')}</b></span></div>
    <details class="journey-proof"><summary>AI 추천 첫 세 곳에 탑승 후보 1위가 나온 답변 ${icon('down')}</summary>
    <p>이전 조건에서는 ${x.was.map(link).join(' · ')}, 새 조건에서는 ${x.now.map(link).join(' · ')}의 탑승 후보가 가장 많아요.</p>
    <p>같은 답변에서 처음 세 곳만 봤어요. 공동 1위가 한 곳이라도 나오면 한 번만 세요. ${broad ? '지역명 없는 레고랜드도 포함했어요.' : '지역명 없는 레고랜드는 제외했어요.'}</p>
    <table><thead><tr><th>측정 주</th><th>전</th><th>후</th><th>새로 포함</th><th>빠짐</th></tr></thead><tbody>${x.series.map((s) => `<tr><th scope="row">${metric(rank, s.week.slice(5), s.week)}</th><td>${metric(rank, String(s.kept + s.lost), s.week)}</td><td>${metric(rank, String(s.kept + s.added), s.week)}</td><td>${metric(rank, String(s.added), s.week)}</td><td>${metric(rank, String(s.lost), s.week)}</td></tr>`).join('')}</tbody></table>
    <p>두 조건 모두 포함 ${x.kept}개 · 새로 포함 ${x.added}개 · 빠짐 ${x.lost}개 · 둘 다 없음 ${x.neither}개</p></details><div class="choice-source">${historyCredit(rank)}</div>`;
}
function listChanges(diff, state, real) {
  return diff.delta
    .filter((d) => d.gained.length || d.lost.length)
    .map((r, i) => {
      const trip = real && newTrip(r, state);
      const fresh = r.gained
        .map((v) => esc(v.name) + (v.state === 'guardian' ? ' (보호자 동반)' : ''))
        .join(' · ');
      return `<details class="fresh-list" ${i === 0 ? 'open' : ''}><summary><span>${esc(title(r.entry))}</span> ${r.gained.length ? '새 후보 ' + r.gained.length + '개' : ''}${r.lost.length ? ' 제외 ' + r.lost.length + '개' : ''} ${icon('down')}</summary>
      ${fresh ? '<p>' + fresh + '</p>' : ''}${r.lost.length ? '<p>제외 · ' + r.lost.map((v) => esc(v.name)).join(' · ') + '</p>' : ''}
      ${trip ? `<button type="button" class="small" data-fresh="${r.entry.id}">새 후보 ${trip.fresh.length}개 담은 코스 열기 ${icon('arrow')}</button>` : real && fresh ? '<p>현재 시간과 제외 조건으로는 새 후보를 일정에 담기 어려워요.</p>' : ''}</details>`;
    })
    .join('');
}
export function nextPanel(view, state, rank, previous, index, broad, trying = false) {
  const { recorded, from, height, future } = view;
  const current = recorded && (recorded.gained || recorded.lost);
  const who = state.children.length === 1 ? '아이' : ['첫째', '둘째', '셋째', '넷째'][index];
  const controls =
    state.children.length > 1
      ? `<label class="child-switch">키를 바꿔 볼 아이<select id="next-child">${state.children.map((c, i) => `<option value="${i}" ${index === i ? 'selected' : ''}>${['첫째', '둘째', '셋째', '넷째'][i]} · ${Number(c.height)}cm</option>`).join('')}</select></label>`
      : '';
  const later = `${controls}${
    future
      ? `<div class="growth-mark"><div><small>${who} 키 · 나이와 보호자 수는 그대로</small><h2>${from}cm → ${height}cm라면</h2></div><strong>+${future.gained}<small>개</small></strong></div>
  <p>이 키부터 새로 탈 수 있는 놀이기구가 생겨요. 지금 일정은 그대로예요.</p>
  ${listChanges(future, state, false)}${shiftProof(future.shift, rank, broad, from + 'cm', height + 'cm')}`
      : '<p>지금 가족 조건에서 이 아이의 키만 커질 때 새로 생기는 후보가 없어요. 나이와 동반 인원도 확인해 보세요.</p>'
  }`;
  return `${
    current
      ? `<div class="growth-mark"><div><small>${previous.date} 저장 목록과 비교</small><h2>새 후보 ${recorded.gained}개 · 제외 ${recorded.lost}개</h2></div></div>
    <p>지난번에도 비교한 공원만 봤어요. 나이와 보호자 수에 따라서도 후보가 바뀌어요.</p>
    ${listChanges(recorded, state, true)}${shiftProof(recorded.shift, rank, broad)}<details class="later"><summary>키가 더 크면? ${icon('down')}</summary>${later}</details>`
      : (previous
          ? '<p>' +
            previous.date +
            '에 저장한 목록과 같아요. <a href="#family-editor">현재 키 입력하기</a></p>'
          : '') + later
  }
    ${
      trying
        ? ''
        : `<div class="memory-actions">${previous ? '<a href="#memory">저장 목록 관리</a>' : '<button type="button" id="keep-list" class="primary">지금 목록 저장 ' + icon('ticket') + '</button>'}<a href="#family-editor">키·나이 바꾸기</a></div>
    <p class="memory-hint" role="status">${previous ? '다음에도 이 기기에서 새 후보를 확인할 수 있어요.' : '지금 후보를 저장하고 다음에 키를 바꾸면 새로 탈 수 있는 놀이기구를 알려 드려요.'}</p>`
    }`;
}
