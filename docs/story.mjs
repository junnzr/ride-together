import { sourceLine, metric } from './sources.mjs';
import { compare, eligible, timedRows } from './compare.mjs';
import { replay } from './positions.mjs';
import { brand, esc, icon, stamp, credit, citation } from './ui.mjs';
import { splitVote, sweep, intervals, atExit, nextGain, exampleState } from './turn.mjs';

const short = (e) => esc(e.park.shortName || e.park.name.replace('레고랜드 코리아', '레고랜드'));
const namesOf = (entries) => entries.map(short).join('·');
const label = (n) => (n > 0 ? '+' + n : String(n));
const which = (a) => (a > 0 ? '더 많아요' : a < 0 ? '적어요' : '같아요');
const gap = (a) => (a === 0 ? '같아요' : Math.abs(a) + '개 ' + which(a));
export function storyHeading(parks, rank) {
  const state = exampleState();
  const groups = splitVote(compare(parks, rank, state.children, state.guardians));
  const change = nextGain(groups, state);
  return change ? change.minutes + '분 더 놀면 하나 더 탈 수 있을까?' : '어디서 더 많이 탈 수 있을까?';
}

function chart(series, height, metric) {
  const cap = Math.max(...series.map((p) => Math.abs(p[metric])), 1);
  return (
    '<div class="meter" aria-hidden="true">' +
    series
      .map((p) => {
        const n = p[metric];
        return (
          '<i class="' +
          (n > 0 ? 'win' : n < 0 ? 'behind' : 'equal') +
          (height === p.height ? ' picked' : '') +
          '" style="--v:' +
          Math.abs((46 * n) / cap).toFixed(1) +
          '%"></i>'
        );
      })
      .join('') +
    '</div>'
  );
}
export function heightDiscovery(points, selected, rank, parks, state) {
  if (points.some((p) => !p.total)) return '';
  // Largest change in coverage between two neighboring integer heights.
  const changes = points.slice(1).map((p, i) => ({ a: points[i], b: p, delta: p.found - points[i].found }));
  const { a, b, delta } = changes.sort(
    (l, r) => Math.abs(r.delta) - Math.abs(l.delta) || r.delta - l.delta,
  )[0];
  const low = Math.min(...points.map((p) => p.found));
  const where = intervals(points.filter((p) => p.found === low));
  const pick = selected.height;
  let reason = '';
  if (delta > 0) {
    const at = (h) =>
      compare(
        parks,
        rank,
        state.children.map((c) => ({ ...c, height: h })),
        state.guardians,
      );
    const prev = at(a.height);
    const next = at(b.height);
    const additions = next.winners.filter((p) => !prev.winners.some((q) => p.id === q.id));
    const extra = additions[0];
    if (extra) {
      const old = prev.byFamily.find((p) => p.id === extra.id);
      const gained = extra.fit.fits.filter((r, i) => eligible(r) && !eligible(old.fit.fits[i]));
      const count = replay(rank.weeks, [extra]).found;
      if (gained.length && old.score + gained.length === extra.score)
        reason = `<p class="cause">${b.height}cm부터 ${brand(extra.rows[0], short(extra))}에서 ${gained.map((r) => esc(r.name)).join('·')}까지 후보에 들어요. 후보가 ${old.score}개에서 ${extra.score}개로 늘어 ${next.winners.length > 1 ? '공동 ' : ''}1위가 돼요. 처음 세 곳 안에 이 공원이 나온 답변은 ${metric(rank, count + '개')}예요.${additions.length > 1 ? ' ' + namesOf(additions.slice(1)) + '도 공동 1위에 올라요.' : ''}</p>`;
    }
  }
  return `<section class="height-discovery" id="one-cm">
 <h2>${delta ? `${a.height}cm와 ${b.height}cm, 왜 결과가 다를까요?` : '키가 달라도 결과가 같아요'}</h2>
 <p>AI 답변 ${metric(rank, a.total + '개')}는 그대로 두고 아이 키만 바꿨어요. 처음 세 곳 안에 탑승 후보가 가장 많은 공원이 나온 답변을 셌어요. 공동 1위도 포함해요.</p>
 ${delta ? `<div class="height-flip">${[a, b].map((p) => `<div class="flip-choice"><button type="button" data-cm="${p.height}" aria-pressed="${p.height === pick}"><span>${p.height}cm</span><small>${esc(p.best)} · ${p.max}개</small></button><b>${metric(rank, p.found + ' / ' + p.total + '개')}</b></div>`).join(icon('arrow'))}</div>` : ''}
 <div class="height-band" aria-hidden="true">${points.map((p) => `<i class="${p.height === pick ? 'selected' : ''}" style="height:${Math.max(2, (100 * p.found) / p.total)}%"></i>`).join('')}</div>
 <div class="scale-axis"><span>80cm</span><span>115cm</span><span>150cm</span></div>
 <p class="height-label" role="status"><b>${pick}cm · ${metric(rank, selected.found + '/' + a.total + '개')}</b> · ${esc(selected.best)} ${selected.max}개</p>
 <p>${where}에서 ${metric(rank, low + '개')}${delta ? '로 가장 적어요. 위의 두 키를 번갈아 눌러 보세요.' : '로 같아요.'}</p>
 ${reason}
 <p class="fine"><a href="${esc(rank.source)}" target="_blank" rel="noopener noreferrer">출처: GenRank.com ${icon('link')}</a> · <span style="white-space:nowrap">${rank.weeks.at(-1).week} ~ ${rank.week}</span> · <a href="../questions/domestic-parks/">공원별 집계</a></p></section>`;
}
export function heightReport(parks, rank, state) {
  const s = sweep(parks, rank, state);
  if (!s) {
    const independent = sweep(parks, rank, state, true);
    const height = state.children[0].height;
    return (
      heightDiscovery(independent.points, independent.points[height - 80], rank, parks, state) ||
      '<p>공원별 비교에 필요한 자료가 부족해요.</p>'
    );
  }
  const range = intervals(s.points.filter((p) => p.choices > 0));
  const height = state.children[0].height;
  const point = s.points[height - 80];
  const groups = splitVote(compare(parks, rank, state.children, state.guardians));
  const name = namesOf(groups.near);
  const ref = namesOf(groups.all);
  const where = (test) => intervals(s.points.filter((p) => p.choices > 0 && test(p.rides)));
  const ahead = where((n) => n > 0),
    tied = where((n) => n === 0),
    behind = where((n) => n < 0);
  const result = !s.more
    ? '아이 수나 보호자 수를 바꿔 비교해 보세요.'
    : [
        ahead && `${ahead}에서는 ${name} 일정에 더 많이 들어가요.`,
        tied && `${tied}에서는 일정에 담긴 개수가 같아요.`,
        behind && `${behind}에서는 오히려 ${name} 일정에 더 적게 들어가요.`,
      ]
        .filter(Boolean)
        .join(' ');
  return `${heightDiscovery(s.points, point, rank, parks, state)}<h2>키가 달라지면 어디가 유리할까요?</h2>
    <p>${range ? `키가 <b>${range}</b>일 때 ${name}에 탑승 후보가 더 많아요.` : `80~150cm에서는 ${name}에 탑승 후보가 더 많은 경우가 없어요.`}</p>
    <div class="scale-key">${ref} 중 탑승 후보와 일정에 담긴 개수가 각각 가장 많은 곳을 기준으로 삼았어요. 막대가 위로 뻗으면 ${name}에 더 많고, 아래로 뻗으면 더 적어요.</div>
    <div class="scale-title">탑승 후보 차이 <b>${height}cm &nbsp; ${label(point.choices)}개</b></div>${chart(s.points, height, 'choices')}
    <div class="scale-title">일정에 담긴 개수 차이 <b>${height}cm &nbsp; ${label(point.rides)}개</b></div>${chart(s.points, height, 'rides')}
    <div class="scale-axis"><span>80cm</span><span>115cm</span><span>150cm</span></div>
    <p class="readout">${result}</p>
    <details><summary>80~150cm 전체 비교표 ${icon('down')}</summary><table><thead><tr><th>키</th><th>탑승 후보 차이</th><th>일정 차이</th>${point.total ? '<th>첫 3곳에 등장</th>' : ''}</tr></thead><tbody>
    ${s.points.map((p) => '<tr><th scope="row">' + p.height + 'cm</th><td>' + label(p.choices) + '</td><td>' + label(p.rides) + '</td>' + (p.total ? '<td>' + metric(rank, p.found + ' / ' + p.total) + '</td>' : '') + '</tr>').join('')}</tbody></table></details>`;
}

export function scoreboard(parks, rank, state) {
  const result = compare(parks, rank, state.children, state.guardians);
  const groups = splitVote(result);
  const now = atExit(groups, state);
  if (!now) {
    const rows = timedRows(result.byFamily, state);
    if (!rows.length) return '<p>퇴장 시간을 입장 시간보다 늦게 설정하세요.</p>';
    const winners = rows.filter((e) => e.trip.rideCount === rows[0].trip.rideCount);
    const score = replay(rank.weeks, rows, 3, false, true);
    return `<div class="scoreboard"><div class="match-label"><span>공원 · AI 언급</span><span>탑승 후보</span><span>${esc(state.end)}까지</span></div>
    ${rows.map((e) => `<div class="match-row"><div>${stamp(e.id)}<span>${brand(e.rows[0], short(e))}<small>${e.mentions ? citation(rank, e.mentions + '/' + result.trials + '회') : '미확인'}</small></span></div><b>${e.score}</b><b>${e.trip.rideCount}</b></div>`).join('')}</div>
    <p class="verdict">${score ? `${namesOf(winners)} · 최대 ${score.max}개. AI 답변 ${metric(rank, score.total + '개')} 중 ${metric(rank, score.found + '개')}는 첫 세 곳에 이 일정이 가능한 공원이 있어요.` : '현재 시간 안에 탈 수 있는 기구를 찾지 못했어요.'}</p>
    <p class="story-credit">${credit(rank)} · AI 언급은 한 주 기준이에요.</p>${sourceLine(rank)}`;
  }
  const next = nextGain(groups, state);
  const best = now.near[0];
  const last = best.trip.items.filter((i) => i.ride).at(-1);
  const high = groups.near[0],
    ref = groups.all[0];
  const equal = now.delta === 0;
  const who = short(best);
  const compareChoices =
    groups.delta === 0
      ? `${short(high)}와 ${short(ref)} 모두 탑승 후보가 ${high.score}개예요.`
      : `${short(high)}는 ${short(ref)}보다 탑승 후보가 ${gap(groups.delta)}.`;

  const pairName = namesOf([...now.all, ...now.near].filter((p) => p.trip.rideCount === best.trip.rideCount));
  const compareDay = equal
    ? best.trip.rideCount
      ? `${esc(state.end)}까지는 ${pairName} 모두 ${best.trip.rideCount}개씩 담겨요.`
      : '지금은 어느 공원도 시간이 충분하지 않아요.'
    : `${esc(state.end)}까지는 ${who} ${best.trip.rideCount}개, ${short(now.all[0])} ${now.all[0].trip.rideCount}개예요.`;
  const hit = replay(rank.weeks, [...now.all, ...now.near], 3, false, true);
  return `<div class="scoreboard"><div class="match-label"><span>공원 · AI 언급</span><span>탑승 후보</span><span>${esc(state.end)}까지</span></div>
  ${[...now.all, ...now.near]
    .map(
      (e) => `<div class="match-row ${e.mentions < result.trials ? 'challenger' : ''}">
    <div>${stamp(e.id)}<span>${brand(e.rows[0], short(e))}<small>${citation(rank, e.mentions + '/' + result.trials + '회')}</small></span></div><b>${e.score}</b><b>${e.trip.rideCount}</b>
  </div>`,
    )
    .join('')}</div>
  <p class="verdict">${compareChoices} <b>${compareDay}</b></p>
  ${next ? `<button type="button" id="turn-forward" data-exit="${next.end}" class="primary">${icon('clock')} ${next.minutes}분 더 놀기 · ${next.end} ${icon('arrow')}</button>` : ''}
  ${last ? `<p class="finish">${who} ${best.trip.rideCount}번째 · <b>${esc(last.title)}</b> · ${last.from}–${last.to}</p>` : ''}
  ${hit ? `<p class="story-hit">AI 답변 ${hit.total}개 중 <b>${hit.found}개</b>에서 일정에 가장 많이 담기는 공원이 처음 세 곳 안에 나와요. <a href="../questions/domestic-parks/">${rank.weeks.length}주 집계 보기</a></p>` : ''}
  <p class="story-credit">${credit(rank)}</p>`;
}

export function discovery(parks, rank) {
  const state = exampleState(),
    result = compare(parks, rank, state.children, state.guardians);
  const n = result.trials;
  const group = splitVote(result);
  const turn = nextGain(group, state);
  const scene = turn && turn.after.near[0];
  const lastRide = scene?.trip.items.filter((i) => i.ride).at(-1);
  const usual = sweep(parks, rank, exampleState(105, 2, 2, 35));
  const two = sweep(parks, rank, exampleState(105, 2, 1, 35));
  const near = group ? namesOf(group.near) : '';
  const all = group ? namesOf(group.all) : '';

  const example = compare(parks, rank, exampleState(105, 2, 1).children, 1);
  const pair = splitVote(example);
  const names = result.byAI
    .map((e) =>
      e.rows[0]
        ? `${brand(e.rows[0])} ${citation(rank, e.mentions + '/' + n + '회')}`
        : esc(e.park.name) + ' 미확인',
    )
    .join(' · ');
  return `<main class="lab wrap">
    <div class="lab-top"><a class="plain" href="../">← 우리 가족 플래너</a><button id="send-story" class="plain">${icon('share')} 예시 공유</button></div>
    <p id="sent-story" role="status"></p>
    <div class="lab-title">
    <h1><em>${turn ? turn.minutes + '분 더 놀면' : '어느 공원에서'}</em><br>${turn ? '하나 더 탈 수 있을까?' : '더 많이 탈 수 있을까?'}</h1>
    <svg class="lab-clock" viewBox="0 0 270 145" aria-hidden="true" fill="none" stroke="#103e32" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 130Q48 130 70 78T132 36" stroke-width="12"/><path d="M6 130Q48 130 70 78T132 36" stroke="#fff9ec" stroke-dasharray="4 7" stroke-width="6"/>
    <g transform="translate(56 65) rotate(-54)"><path d="M-32-17h61l-6 16h-48Z" fill="#f65b30"/><path d="M-21-17v-8q7-8 14 0v8m14 0v-8q7-8 14 0v8" fill="#fec743"/><circle cx="-17" r="5" fill="white"/><circle cx="16" r="5" fill="white"/></g>
    <g transform="translate(165 74) rotate(12)"><rect x="-7" y="-61" width="14" height="15" fill="#fff"/><rect x="-16" y="-70" width="32" height="11" rx="4" fill="#f65b30"/><circle r="56" cy="5" fill="#103e32"/><circle r="56" fill="#ffc944"/><circle r="44" fill="#fff9ec"/><path d="M0-35v5M35 0h-5M0 35v-5M-35 0h5M0-21V0l21 12" stroke-width="5"/><circle r="5" fill="#fa5729"/></g>
    <path d="M235 51l17-7m-13 26 23 1m-29 16 16 8M91 10l5 12" stroke="#f65b30" stroke-width="6"/>
    </svg></div>
    <p>${group ? `대표 이름으로 세면 AI 답변 ${n}개에 ${all} 모두 ${n}번, ${near}는 ${n - 1}번 나왔어요. ` : ''}만 5세 아이와 오전 10시에 입장한다고 가정했어요.</p>
    <div class="lab-paper">
    <div id="match" tabindex="-1" aria-live="polite">${scoreboard(parks, rank, state)}</div>
    <div class="lab-controls">
    <div class="slide-caption"><label for="lab-height">${icon('ruler')} 아이 키</label><output for="lab-height" id="lab-cm">105cm</output></div>
    <input id="lab-height" disabled type="range" min="80" max="150" step="1" value="105">
    <div class="scale-axis"><span>80cm</span><span>115cm</span><span>150cm</span></div>
    <label>아이와 보호자<select id="lab-family" disabled><option value="11">아이 1명 · 보호자 1명</option><option value="21">아이 2명 · 보호자 1명</option><option value="22">아이 2명 · 보호자 2명</option></select></label>
    <div class="lab-pair"><label>대기·탑승 시간<select id="lab-slot" disabled><option>20분</option><option>35분</option><option>55분</option></select></label>
    <label>퇴장 시각<input id="lab-end" disabled type="time" value="17:30" min="10:01" required></label></div>
    <button class="plain" id="lab-reset">${icon('reset')} 105cm 예시로 돌아가기</button>
    </div>
    </div>
    <div class="lab-actions"><button class="small" id="try-plan">${icon('flag')} 이 조건으로 일정 열기 ${icon('arrow')}</button>
    <p class="fine" id="try-info">저장해 둔 가족 정보는 바뀌지 않아요.</p></div>
    <div class="ruler-adjust"><label for="chart-height">${icon('ruler')} 키를 바꿔 차이 보기</label><input type="range" id="chart-height" disabled min="80" max="150" value="105"></div>
    <div id="atlas">${heightReport(parks, rank, state)}</div>
    <div class="lab-method">
    ${turn ? `<h2>왜 ${turn.minutes}분이 더 필요할까요?</h2><p>키 105cm인 아이와 보호자 한 명의 ${short(scene)} 코스를 보면, ${lastRide.from}에 ‘${esc(lastRide.title)}’에 줄을 서요. 대기와 탑승에 20분이 걸리면 ${turn.end}에 끝나요. 퇴장 시간을 ${turn.minutes}분 늦추면 이 놀이기구까지 ${scene.trip.rideCount}개를 일정에 담을 수 있어요.</p>` : ''}
    ${
      usual
        ? `<h2>아이 둘과 어른 한 명이 간다면?</h2>
    <p>두 아이 모두 만 5세이고 키는 105cm예요. 보호자 한 명이 가면 ${short(pair.near[0])}의 탑승 후보는 ${pair.near[0].score}개, 두 명이 가면 ${group.near[0].score}개예요. 보호자 동반이 필요한 아이 한 명당 어른 한 명이 함께 탄다고 보기 때문이에요.</p>
    <p>두 아이의 키를 80cm부터 150cm까지 1cm씩 바꿔 총 71번 비교했어요. ${near}의 탑승 후보가 ${all}보다 많았던 횟수는 보호자가 한 명일 때 ${two.more}번, 두 명일 때 ${usual.more}번이에요.</p>`
        : ''
    }
    <details><summary>시간 계산과 AI 답변 집계 방법 ${icon('down')}</summary>
    <p>구역을 옮길 때마다 15분을 더하고 점심과 휴식도 반영해요. 아이가 둘이면 키가 같다고 가정해요. 개장 시간과 당일 운행 여부는 공원에 확인해 주세요.</p>
    ${group ? `<p>퇴장 시각을 1분씩 최대 한 시간 늦춰 봐요. ${near} 일정에 한 개 이상 더 담고 최다 개수에 도달하면 ‘더 놀기’ 버튼에 필요한 시간을 표시해요.</p>` : ''}
    <p>“${esc(rank.question)}”에 대한 AI 답변에서 각 이름이 나온 횟수예요. ${names}. 한 주의 언급 횟수는 대표 이름으로 세고, 여러 주의 등장 순서는 같은 공원의 다른 표기까지 확인해요.</p></details>
    <p>${credit(rank)} · <a href="../questions/domestic-parks/">집계와 근거 보기</a></p>
    <a class="primary" href="../plan.html#family">우리 가족 조건으로 코스 짜기 ${icon('arrow')}</a></div></main>`;
}
