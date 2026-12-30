import { metric } from './sources.mjs';
// Keep the other promised ride, not just the other category. Replan twice,
// removing exactly one original ride each time. Neither trial edits the trip.
import { available, tripFor } from './compare.mjs';
import { forToday, queueCredit } from './live.mjs';
import { replay } from './positions.mjs';
import { brand, esc, historyCredit, icon, stamp } from './ui.mjs';

const tickets = {
  everland: 'https://reservation.everland.com/',
  seoulland: 'https://seoulland.co.kr/promotions?reservationType=ONLINE',
  gyeongju: 'https://smart.gjw.co.kr/',
  legoland: 'https://legoland.kr/티켓요금할인/이용요금/1일-이용권/',
};
const name = (p) => p.park.shortName || p.park.name.replace('레고랜드 코리아', '레고랜드');
export function ticketLink(entry) {
  const url = tickets[entry.id];
  return `<a class="book-park" href="${esc(url || entry.park.official)}" target="_blank" rel="noopener noreferrer">${esc(name(entry))} ${url ? '공식 예매' : '공식 홈페이지'} ${icon('link')}</a>`;
}

function replaceOne(pick, item, pair, state) {
  const other = pick.items.find((i) => i !== item);
  const kind = pair.find((w) => w.ids.includes(item.ride.id));
  const d = pick.draft;
  const without = item.ride.id;
  let best;
  for (const ride of pick.fit.fits) {
    if (
      ride.id === without ||
      !kind.ids.includes(ride.id) ||
      d.omit.includes(ride.id) ||
      !available(ride, d, forToday(state))
    )
      continue;
    const draft = {
      ...d,
      omit: [...d.omit, without],
      priority: [...new Set([...d.priority.filter((id) => id !== without), ride.id])],
    };
    const trip = tripFor(pick, { ...state, drafts: { ...state.drafts, [pick.id]: draft } });
    const items = trip.items.filter((i) => i.ride && (i.ride.id === ride.id || i.ride.id === other.ride.id));
    if (items.length !== 2 || (best && best.trip.rideCount >= trip.rideCount)) continue;
    best = {
      ...pick,
      draft,
      trip,
      items,
      without: item,
      replacement: items.find((i) => i.ride.id === ride.id),
    };
  }
  return best;
}

export function backupOptions(extra, state, rank) {
  if (!extra?.possible) return [];
  return extra.examples
    .map((ex) => {
      const choices = ex.coverage.complete.map((pick) => {
        const trials = pick.items.map((item) => replaceOne(pick, item, ex.pair, state));
        return { pick, trials, passes: trials.filter(Boolean).length };
      });
      choices.sort(
        (a, b) =>
          b.passes - a.passes ||
          b.pick.trip.rideCount - a.pick.trip.rideCount ||
          b.pick.reading.found - a.pick.reading.found,
      );
      const covered = choices.filter((c) => c.passes === 2);
      // Count the union of eligible parks in the unmodified first three
      // positions of each actual answer. Never sum per-park frequencies.
      const safe = replay(
        rank.weeks,
        covered.map((c) => ({ id: c.pick.id, score: 1 })),
        3,
        extra.broad,
      );
      const ordinary = ex.coverage;
      return {
        key: ex.key,
        pair: ex.pair,
        choices,
        covered,
        ordinary,
        safe,
        drop: ordinary.found - (safe?.found || 0),
      };
    })
    .sort(
      (a, b) =>
        b.choices[0].passes - a.choices[0].passes || b.drop - a.drop || b.ordinary.found - a.ordinary.found,
    );
}

export function backupSelection(options, key, park, which = -1) {
  const option = options.find((o) => o.key === key) || options[0];
  if (!option) return {};
  const choice = option.choices.find((c) => c.pick.id === park) || option.choices[0];
  const selected = choice.trials[which] || choice.pick;
  return { option, choice, selected, which: selected === choice.pick ? -1 : which };
}
function art(w) {
  return `<svg viewBox="0 0 64 64" aria-hidden="true" stroke="#103e32" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" fill="none" style="background:${w.tint}">${w.art}</svg>`;
}

function proof(option, rank, options, broad) {
  const { ordinary, safe, covered } = option;
  const label = covered.map((c) => brand(c.pick.rows[0], name(c.pick))).join(' · ');
  const rows = ordinary.series
    .map(
      (s, i) =>
        `<tr><th scope="row">${metric(rank, s.week, s.week)}</th><td>${metric(rank, String(s.total), s.week)}</td><td>${metric(rank, String(s.found), s.week)}</td><td>${metric(rank, String(safe?.series[i].found || 0), s.week)}</td></tr>`,
    )
    .join('');
  return `<details class="backup-proof"><summary><span>AI 답변 ${ordinary.total}개에서 처음 세 곳만 보면<span class="standby-metric"><span>둘 다 가능 <b>${ordinary.found}개</b></span>${icon('arrow')}<span>대안까지 있음 <b>${safe?.found || 0}개</b></span></span></span>${icon('down')}</summary>
  <p>‘${metric(rank, rank.question)}’의 각 답변에서 처음 세 곳만 봤어요. 두 가지를 모두 탈 수 있는 공원이 한 곳이라도 있으면 한 번만 세요. ${broad ? '지역명 없는 레고랜드도 춘천으로 봤어요.' : '지역명 없는 레고랜드는 제외했어요.'}</p>
  <table><thead><tr><th>측정 주</th><th>답변</th><th>둘 다 가능</th><th>대안도 있음</th></tr></thead><tbody>${rows}</tbody></table>
  <p>${label ? '두 시설 중 어느 하나가 쉬어도 둘 다 탈 수 있는 곳은 ' + label + '입니다.' : '수록한 공원에서는 두 시설에 각각 대안이 있는 곳을 찾지 못했어요.'} 한 번에 하나만 빼고, 나머지 하나는 그대로 두고 일정을 두 번 다시 짰어요. 동시에 두 곳이 쉬는 경우는 제외했어요. 실제 운휴 확률을 뜻하지 않아요.</p>
  <p>지금 가능한 ${options.length}가지 조합을 비교했어요. 대안이 있는 시설이 많은 조합을 먼저 보여 드려요. 동점이면 대안까지 따졌을 때 답변 수가 가장 많이 줄어드는 조합이 먼저예요. <a href="questions/domestic-parks/">집계 방법 보기</a></p></details>`;
}

export function backupPanel(options, selection, rank, state, example = false, broad = false) {
  const { option, choice, selected, which } = selection;
  if (!option)
    return `<div class="backup-empty"><h2>두 가지를 담을 코스가 없어요</h2><p>${rank.weeks?.length ? '가족 조건과 남은 시간을 확인하거나 하나만 골라 보세요.' : 'AI 추천 순서가 없어 대체 코스 비교는 쉬고 있어요.'}</p><a href="#wishes">놀이기구 하나 고르기</a> · <a href="#course">시간 바꾸기</a></div>`;
  const { pair, choices, covered } = option;
  const { pick, trials, passes } = choice;
  const family = state.children
    .map((c) => (c.age !== '' ? '만 ' + c.age + '세 ' : '') + c.height + 'cm')
    .join(' · ');
  const change = which >= 0;
  const status =
    passes === 2
      ? covered.length === 1
        ? '여기서만 둘 다 바꿔 탈 수 있어요'
        : '두 시설 모두 대안이 있어요'
      : passes === 1
        ? '한 시설만 바꿔 탈 수 있어요'
        : '같은 종류의 대안 없음';
  const live = selected.trip.live;
  return `<div class="backup-settings"><a href="#family-editor">${example ? '예시 · ' : ''}${esc(family)} · 보호자 ${esc(state.guardians)}명 <u>바꾸기</u></a></div>
  <label class="backup-pair">${pair.map(art).join('')}<select id="backup-pair" aria-label="타고 싶은 두 가지">${options.map((o) => `<option value="${o.key}" ${o === option ? 'selected' : ''}>${o.pair.map((w) => w.title).join(' + ')}</option>`).join('')}</select></label>
  <div class="standby">
    <div class="standby-head">${stamp(pick.id)}<div><h2>${brand(pick.rows[0], name(pick))}</h2><p>${status}</p></div>
    ${choices.length > 1 ? `<label class="change-park">다른 공원 ${icon('down')}<select aria-label="대체 코스 공원" id="backup-park">${choices.map((c) => `<option value="${c.pick.id}" ${pick.id === c.pick.id ? 'selected' : ''}>${esc(name(c.pick))} · 대안 ${c.passes}/2</option>`).join('')}</select></label>` : ''}</div>
    <div class="standby-rides" aria-live="polite">${selected.items
      .map((ride) => {
        const j =
          ride === selected.replacement
            ? which
            : pick.items.findIndex((item) => item.ride.id === ride.ride.id);
        const i = pick.items[j];
        return `<div class="standby-item ${j === which ? 'swapped' : ''}"><time>${ride.from}</time><div>${j === which ? `<small>${esc(i.title)} 대신</small>` : ''}<b>${esc(ride.title)}</b><small>${esc(i.wish)} · ${ride.ride.state === 'guardian' ? '보호자 동반' : '조건 충족'}${ride.wait ? ' · 대기 ' + ride.wait + '분' : ''}</small></div>${trials[j] ? `<button type="button" data-swap="${j}" aria-pressed="${which === j}" aria-label="${esc(i.title)} ${which === j ? '되돌리기' : '운휴 가정'}">${j === which ? '되돌리기' : '쉬면?'}</button>` : '<small>대안 없음</small>'}</div>`;
      })
      .join('')}</div>
    <p class="standby-hint">${change ? '코스를 열면 원래 시설은 빠져요.' : passes ? '‘쉬면?’을 눌러 하나씩 바꿔 보세요.' : '다른 조합을 골라 보세요.'} ${live ? esc(live.clock) + ' 운행 반영 · <a href="https://queue-times.com/">' + queueCredit + '</a>' : '예상 코스예요.'}</p>
  </div>
  <div class="backup-actions"><button class="primary" type="button" id="backup-open">${change ? '바꾼 코스 열기' : '찜하고 코스 열기'} ${icon('arrow')}</button>${ticketLink(pick)}</div>
  <div class="backup-evidence">
    ${proof(option, rank, options, broad)}
    <div class="choice-source">${historyCredit(rank)}</div>
  </div>`;
}
