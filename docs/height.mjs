import { metric } from './sources.mjs';
// One original #1 slot per response. Never promote another park when the
// first is unknown. Keep all ties and count each answer at most once.
import { firstAt } from './positions.mjs';
import { compare } from './compare.mjs';
import { changes, recordVisit } from './visits.mjs';
import { brand, esc, icon, historyCredit, stamp, category } from './ui.mjs';
const short = (e) => e.park.shortName || e.park.name.replace('레고랜드 코리아', '레고랜드');
const linked = (e) => brand(e.rows[0], short(e));
const join = (list) => list.map(linked).join(' · ');
export function firstChoices(rank, entries, broad = false) {
  const results = entries.map((entry) => ({ entry, count: 0 }));
  const answers = (rank.weeks || []).flatMap(({ week, patterns }) =>
    patterns.map(({ positions, count }) => {
      const first = results.filter((r) => firstAt(positions, r.entry.id, broad) === 1);
      for (const r of first) r.count += count;
      return { week, count, ids: first.map((r) => r.entry.id) };
    }),
  );
  return { answers, results: results.sort((a, b) => b.count - a.count), broad };
}
export function matchFirst(data, comparison) {
  const freq = (e) => data.results.find((r) => e.id === r.entry.id)?.count || 0;
  const top = [...comparison.winners].sort((a, b) => freq(b) - freq(a));
  const series = new Map();
  for (const { week, count, ids } of data.answers) {
    const row = series.get(week) || { week, total: 0, hit: 0, unmatched: 0 };
    row.total += count;
    if (!ids.length) row.unmatched += count;
    else if (top.some((e) => ids.includes(e.id))) row.hit += count;
    series.set(week, row);
  }
  const rows = [...series.values()];
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  return { top, first: top[0], total: sum('total'), hit: sum('hit'), unmatched: sum('unmatched'), rows };
}
function familyAt(parks, rank, state, index, height) {
  return compare(
    parks,
    rank,
    state.children.map((child, i) => (i === index ? { ...child, height } : child)),
    +state.guardians,
  );
}
// Each wall mark compares against the actual family. No writes to the trip.
export function wallStops(parks, rank, state, index = 0, broad = false) {
  const height = Number(state.children[index].height),
    base = Math.min(200, Math.floor(height / 5) * 5);
  const current = familyAt(parks, rank, state, index, height);
  const previous = recordVisit(current, '');
  const data = firstChoices(rank, current.byFamily, broad);
  const stops = Array.from({ length: 5 }, (_, i) => {
    const cm = base + i * 5;
    const comparison = familyAt(parks, rank, state, index, cm);
    const delta = changes(previous, comparison);
    const gained = delta.flatMap((r) => r.gained);
    const lost = delta.flatMap((r) => r.lost);
    return { cm, ...matchFirst(data, comparison), delta, gained, lost };
  });
  return { height, base, stops, now: matchFirst(data, current), data };
}
function firstEvidence(data, result, rank, next) {
  if (!result.total) return '<p>이번 자료에는 AI 추천 순서가 없어요. 시설별 탑승 조건으로 비교해요.</p>';
  const future = next.future?.shift && matchFirst(data, { winners: next.future.shift.now });
  const change = future && future.hit !== result.hit;
  return `<div class="score-links height-agreement"><span>AI 첫 추천과 일치 <b>${metric(rank, ratio(result))}</b></span>${change ? `<span class="to-mark">${icon('arrow')} ${next.height}cm에선 <b>${metric(rank, ratio(future))}</b></span>` : ''}</div>
  <details class="first-proof"><summary>주별 결과와 계산 방법${icon('down')}</summary>
  ${change ? `<p>같은 AI 답변에서 키만 ${next.height}cm로 바꿔 비교했어요. 탑승 후보 1위는 ${join(future.top)}입니다.</p>` : ''}
  <p>‘${esc(rank.question)}’에 대한 답변마다 첫 번째 공원이 우리 가족의 탑승 후보 1위인지 확인했어요. 공동 1위가 여럿이어도 한 답변은 한 번만 세요.</p>
  ${data.results
    .filter((r) => r.count)
    .map(
      ({ entry, count }) =>
        `<p>${linked(entry)} · 첫 추천 ${metric(rank, count + '회')} · 후보 ${entry.score}개</p>`,
    )
    .join('')}
  <p>가족 기준 1위는 ${join(result.top)}입니다. ${result.top.length > 1 ? '동률일 때는 첫 추천이 가장 잦은 곳부터 보여 드려요. ' : ''}${data.broad ? '지역명 없는 레고랜드도 포함했어요.' : '지역명 없는 레고랜드는 제외했어요.'} 첫 추천을 수록 공원과 연결할 수 없는 답변은 ${metric(rank, result.unmatched + '개')}예요.</p>
  <table><thead><tr><th>측정 주</th><th>성공 답변</th><th>첫 추천 일치</th></tr></thead><tbody>${result.rows.map((r) => `<tr><th>${metric(rank, r.week, r.week)}</th><td>${metric(rank, String(r.total), r.week)}</td><td>${metric(rank, String(r.hit), r.week)}</td></tr>`).join('')}</tbody></table>
  <a href="categories/theme-parks/">1cm 차이로 결과가 바뀌는 이유</a></details>`;
}
export function heightTicket(comparison, rank, next, previous, broad = false, trying = false, stored = true) {
  const data = firstChoices(rank, comparison.byFamily, broad),
    result = matchFirst(data, comparison),
    e = result.first;
  if (!e)
    return '<p class="no-rides">지금 조건으로는 탈 수 있다고 확인한 기구가 없어요. 키와 만 나이, 보호자 수를 확인해 주세요. <a href="#comparison">공원별 제한 보기</a></p>';
  const ref = data.results[0],
    difference = e.score - ref.entry.score;
  const tip =
    ref.count && difference > 0
      ? `AI가 ${ref.count}번 먼저 꼽은 ${linked(ref.entry)}보다 <b>${difference}개</b> 많아요.`
      : result.top.length > 1
        ? `${join(result.top.slice(1))}도 ${e.score}개로 같아요.`
        : ref.count
          ? 'AI가 가장 자주 첫 번째로 추천한 공원이에요.'
          : '수록한 놀이기구 중 가족 모두가 탈 수 있는 후보예요.';
  const save = trying
    ? ''
    : previous
      ? `<a class="revisit" href="#next">${stored ? esc(previous.date) : '임시'} 기록 · 새 후보 ${next.recorded?.gained || 0}개 보기 ${icon('arrow')}</a>`
      : `<button type="button" id="mark-height">${icon('star')} 다음에 비교할 목록 저장</button>`;
  return `<div class="admit">
    <div class="admit-top">${stamp(e.id)}<div><small>탑승 후보 ${result.top.length > 1 ? '공동 ' : ''}1위</small><h2>${linked(e)}</h2></div><strong>${e.score}<small>개</small></strong></div>
    <p>${tip}</p>
    <button id="ride-here" class="primary" type="button" data-destination="${esc(e.id)}">${esc(short(e))} 코스 열기 ${icon('arrow')}</button></div>
    <div class="first-info">${firstEvidence(data, result, rank, next)}
    <div class="choice-source">${historyCredit(rank)}</div></div>
    <button type="button" id="unfold" aria-haspopup="dialog">${icon('ruler')}<span><b>벽에 붙이는 키재기 표</b><small>${next.future ? next.height + 'cm부터 새 후보 ' + next.future.gained + '개' : '키에 따라 달라지는 공원 보기'} · A4 인쇄</small></span>${icon('arrow')}</button>
    <div class="keep-mark">${save}<a href="#family">5곳 비교</a></div>
    ${stored ? '' : '<p role="alert">이 기기에 저장할 수 없어요. <a href="#memory">비교 파일 받기</a></p>'}`;
}

const ratio = (x) => (x.first && x.total ? x.hit + '/' + x.total : '—');
export function wallChart(view, rank, index = 0, multiple = false) {
  const { height, base, stops, now } = view;
  const child = multiple ? ['첫째', '둘째', '셋째', '넷째'][index] + '의 ' : '';
  const marks = Array.from(
    { length: 21 },
    (_, i) => `<path d="M0 ${i * 10}h${i % 5 ? 7 : 14}" stroke-width="${i % 5 ? 0.42 : 0.9}"/>`,
  ).join('');
  const point = (base + 20 - height) * 10;
  const faces = stops
    .slice()
    .reverse()
    .map((s) => {
      const entry = s.first;
      const additions = s.delta.find((r) => r.park.id === entry?.id)?.gained || [];
      const delta =
        s.cm === height
          ? '현재 키'
          : s.cm < height
            ? '이전 눈금'
            : `5곳 새 후보 ${s.gained.length}개${s.lost.length ? ' · 제외 ' + s.lost.length + '개' : ''}`;
      return `<div class="wall-mark"><b>${s.cm}<small>cm</small></b><div>
    ${entry ? `<strong>${linked(entry)} · ${entry.score}개${s.top.length > 1 ? ' (공동)' : ''}</strong>` : '<strong>탑승 후보 없음</strong>'}
    <span>첫 추천 일치 ${metric(rank, ratio(s))} · ${delta}</span>
    ${s.cm > height && entry ? `<small>${additions.length ? '새로 탈 기구 · ' + esc(additions[0].name) + (additions.length > 1 ? ' 외 ' + (additions.length - 1) + '개' : '') : '이 공원에 새 후보는 없어요'}</small>` : ''}
    </div></div>`;
    })
    .join('');
  return `<header><span>${icon('ticket')} 같이타</span><b>${child}놀이공원 키재기 표</b></header>
   <p>${height}cm 기준 · ${now.first ? '탑승 후보 1위 ' + join(now.top) + ' · 첫 추천 일치 ' + metric(rank, ratio(now)) : '확인된 후보 없음'}</p>
   <div class="wall-track"><svg viewBox="0 0 24 200" preserveAspectRatio="none" aria-hidden="true" stroke="currentColor">${marks}<path d="M0 ${point}h22" stroke="#d54015" stroke-width="1"/><path fill="#d54015" stroke="none" d="M14 ${point}l8 -3v6Z"/></svg>
   <div class="wall-captions">${faces}</div></div>
   <p>새 후보와 제외 수는 지금과 비교한 다섯 공원의 합계예요. 나이와 다른 가족의 조건은 그대로예요. 공동 1위는 AI가 가장 자주 먼저 추천한 한 곳을 표시해요.</p>
   <p>첫 추천 일치 = 탑승 후보 1위가 맨 처음 나온 답변 수 / 전체 답변 수. ${view.data.broad ? '지역명 없는 레고랜드 포함.' : ''}수록 시설 기준이며 실제 탑승은 현장에서 확인하세요.</p>
   <div class="choice-source">${historyCredit(rank)}</div>
   <p class="cut-note">A4 세로 · 100% 실제 크기로 인쇄한 뒤 이 선이 5cm인지 확인하세요. <i></i> 빨간 표시를 현재 키에 맞춰 벽에 붙이세요. · junnzr.github.io/ride-together/</p>`;
}

// Coalesce adjacent heights only while the set of winners and the number of
// matching answers are both unchanged. No assumption that agreement rises.
export function heightBands(parks, rank, children = [{ height: 105, age: 5 }], guardians = 1, broad = false) {
  const state = { children, guardians };
  const data = firstChoices(rank, familyAt(parks, rank, state, 0, 80).byFamily, broad);
  const bands = [];
  for (let cm = 80; cm <= 150; cm++) {
    const result = matchFirst(data, familyAt(parks, rank, state, 0, cm));
    const key =
      result.top
        .map((e) => e.id)
        .sort()
        .join('/') +
      '-' +
      result.hit;
    if (bands.at(-1)?.key === key) bands.at(-1).end = cm;
    else bands.push({ ...result, key, start: cm, end: cm });
  }
  return bands;
}
export function categoryPage(parks, rank) {
  const bands = heightBands(parks, rank);
  const jump = bands.find((x, i) => i > 0 && x.total && x.hit === x.total && bands[i - 1].hit === 0);
  const fall = jump && bands.find((x) => x.start > jump.start && x.hit < x.total);
  const story = jump
    ? `<p>${jump.start - 1}cm에서는 AI가 맨 처음 꼽은 공원이 탑승 후보 1위인 답변이 한 개도 없었어요. <b>${jump.start}cm가 되면 ${jump.total}개 모두 일치해요.</b>${fall ? ' 그런데 ' + fall.start + 'cm부터는 ' + fall.hit + '개로 다시 줄어요.' : ''}</p>`
    : '';
  const pivot = fall && findPivot(parks, rank, fall.start);
  const cause = pivot
    ? `<section class="pivot"><h2>한 대가 쉬면 일치하는 답변이 ${metric(rank, pivot.swings + '개')} 늘어요</h2>
    <p>${pivot.height}cm부터 ${linked(pivot.park)}에서 <b>${esc(pivot.ride.name)}</b>도 탈 수 있어요. 후보가 ${pivot.park.score}개가 돼 단독 1위에 올라요. 이 기구만 점검 중이라면 어떨까요?</p>
    <button id="toggle-pivot" aria-pressed="false" type="button" class="primary">${esc(pivot.ride.name)} 운휴 가정</button>
    <div aria-live="polite">${[pivot.normal, pivot.excluded].map((x, i) => `<div class="pivot-view" ${i ? 'hidden' : ''}><b>첫 추천 일치 ${metric(rank, ratio(x))}</b><p>탑승 후보 ${x.top.length > 1 ? '공동 ' : ''}1위 · ${join(x.top)} (${x.first.score}개)</p></div>`).join('')}</div>
    <p>키와 나이, AI 답변은 그대로 두고 이 기구 한 대만 빼 봐요. 실제 운행 정보와 내 일정에는 영향을 주지 않아요.</p>
    <p>${historyCredit(rank)} · <a href="../../parks/${pivot.park.id}/">탑승 기준 확인</a></p>
    </section>`
    : '';
  const details = jump
    ? [jump.start - 1, jump.start, ...(fall ? [fall.start] : [])]
        .map((cm) => {
          const c = compare(parks, rank, [{ height: cm, age: 5 }], 1);
          const data = firstChoices(rank, c.byFamily);
          const result = matchFirst(data, c);
          return `<details><summary>${cm}cm · 첫 추천과 일치한 이유</summary><p>첫 추천 일치 ${metric(rank, ratio(result))}</p>
    <p>${c.byFamily.map((e) => linked(e) + ' ' + e.score + '개').join(' · ')}</p>
    <p>${data.results
      .filter((r) => r.count)
      .map((r) => linked(r.entry) + ' 첫 추천 ' + metric(rank, r.count + '회'))
      .join(' · ')}</p>
    <p>${result.rows.map((r) => metric(rank, r.week + ' 주 ' + r.hit + '/' + r.total + '개', r.week)).join(' · ')}</p>
    <p>${historyCredit(rank)}</p></details>`;
        })
        .join('')
    : '';
  return `<main class="wrap detail bands">
    <a href="../../">같이타로 돌아가기</a><p>${category} / 국내 테마파크</p>
    <h1>키가 1cm 크면 AI 첫 추천이 더 잘 맞을까요?</h1>
    <p>만 5세 아이 한 명과 보호자 한 명이 공원을 고릅니다. 국내 놀이공원 ${parks.length}곳의 선별 시설 ${parks.reduce((s, p) => s + p.rides.length, 0)}개 중 탑승 후보가 가장 많은 공원을 찾았어요.</p>
    ${story}
    <p>${historyCredit(rank)}</p>
    <a class="primary" href="../../plan.html#height">우리 아이 키로 보기 ${icon('arrow')}</a>
    ${cause}
    <h2>키만 바꾼 71번의 비교</h2>
    <p>같은 ‘${esc(rank.question)}’ 답변에서 맨 처음 추천한 곳이 탑승 후보 1위에 들면 한 번만 세요. 공동 1위도 포함해요. 실제 탑승 횟수나 공원의 품질을 평가한 결과는 아니에요.</p>
    <table><thead><tr><th>키(cm)</th><th>탑승 후보 1위</th><th>첫 추천 일치</th></tr></thead><tbody>${bands.map((x) => `<tr><th>${x.start}${x.end !== x.start ? '–' + x.end : ''}</th><td>${join(x.top) || '후보 없음'}</td><td>${metric(rank, ratio(x))}</td></tr>`).join('')}</tbody></table>
    <p>${historyCredit(rank)} · <a href="../../questions/domestic-parks/">질문과 집계 방법</a></p>
    ${details}
    <p>80~150cm에서 1cm 간격으로 살펴봤어요. 탑승 후보 1위 공원과 일치한 답변 수가 같으면 한 구간으로 묶었어요. 지역이 불분명한 레고랜드나 미수록 공원이 맨 앞이면 불일치로 세고 뒷순위를 당겨 쓰지 않아요. 공원 이름이 중복돼도 한 번만 셉니다.</p>
    <div class="links">${parks.map((p) => `<a href="../../parks/${p.id}/">${esc(p.name)} 탑승 기준</a>`).join('')}</div>
    <button id="copy-band" class="small" type="button">이 비교 주소 복사</button><p id="copy-status" role="status"></p>
    <script type="module" src="../../copy-band.mjs"></script></main>`;
}

// Counterfactual: remove each newly admissible ride separately and rerun the
// same family. Show an example only if the top set and actual answer count move.
export function findPivot(parks, rank, height) {
  const family = [{ height, age: 5 }];
  const before = compare(parks, rank, [{ height: height - 1, age: 5 }], 1);
  const now = compare(parks, rank, family, 1);
  const data = firstChoices(rank, now.byFamily);
  const normal = matchFirst(data, now);
  if (normal.top.length !== 1) return null;
  const park = normal.first;
  const gained = changes(recordVisit(before, ''), now).find((row) => row.park.id === park.id).gained;
  for (const ride of gained) {
    const modified = parks.map((p) =>
      p.id === park.id ? { ...p, rides: p.rides.filter((r) => r.id !== ride.id) } : p,
    );
    const excluded = matchFirst(data, compare(modified, rank, family, 1));
    if (excluded.first && excluded.hit > normal.hit && excluded.top.length > 1)
      return { height, park, ride, normal, excluded, swings: excluded.hit - normal.hit };
  }
  return null;
}
