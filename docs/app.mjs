import { sourceLine } from './sources.mjs';
import { heightTicket, wallChart, wallStops } from './height.mjs';
import { dayDecision, dayPanel, nextVisit, nextPanel, newTrip } from './outings.mjs';
import { refreshRelease } from './load-release.mjs';
import { backupOptions, backupSelection, backupPanel, ticketLink } from './backup.mjs';
import { chooseExample, extraPark, extraPanel, extraLink } from './extra-park.mjs';
import { familyChoice } from './choice.mjs';
import { liveCredit, forToday } from './live.mjs';
import { connectBoard, courseNote, statusChip, liveLine } from './live-view.mjs';
import { routeRead } from './read.mjs';
import { opening, proof } from './answer.mjs';
import { splitVote, atExit, nextGain, exampleState } from './turn.mjs';
import { calendarFile, validDate, koreaDate, changes, recordVisit, readVisit } from './visits.mjs';
import { timeToMin } from './planner.mjs';
import {
  compare,
  available as allowed,
  tripFor,
  timedRows,
  timedInsight,
  eligible,
  growth,
  unanimous,
  winterReason,
  insight,
  rule,
  validateSnapshot,
} from './compare.mjs';
import { matchWishes, wishResult } from './wishes.mjs';
import { saveTicket, saveWish } from './ticket.mjs';
import { brand, esc, icon, stamp, credit, evidence, citation } from './ui.mjs';

const $ = (s) => document.querySelector(s);
let trying = false,
  board;
// A half-ticket opens a tab-local course without overwriting the family's saved trip.
const fromTicket = new URLSearchParams(location.search).get('ticket') === '1';
const storage = fromTicket ? 'ride-together-promise' : 'ride-together-draft';
const draftStorage = () => (fromTicket ? sessionStorage : localStorage);
const defaults = () => ({
  children: [{ height: 105, age: 5 }],
  guardians: 1,
  start: '10:00',
  end: '17:30',
  slot: 35,
  date: '',
  drafts: {},
  park: null,
});
const blank = () => ({ season: 'all', omit: [], priority: [], closed: [], checked: [], done: [] });
let state = defaults(),
  parks,
  snapshot,
  comparison,
  current,
  lastPlan,
  filter = 'all',
  order = 'family',
  preview = true;
const requestPark = new URLSearchParams(location.search).get('park');
const ageLabel = ['첫째', '둘째', '셋째', '넷째'];
const statusLabel = { pass: '키 충족', guardian: '동반 필요', blocked: '조건 제한', unknown: '확인 필요' };
const draft = () => (state.drafts[current.id] ??= blank());
const visitFields = ['guardians', 'date', 'start', 'end', 'slot'];

function restoreExample() {
  const params = new URLSearchParams(location.search);
  const sample = params.get('sample');
  if (params.get('example') !== '1' && !['long', 'base', 'tall'].includes(sample)) return false;
  try {
    const base = exampleState();
    const offset = sample === 'long' && nextGain(splitVote(compare(parks, snapshot, base.children, 1)), base);
    const [height, family, slot, end] = ['long', 'base', 'tall'].includes(sample)
      ? [sample === 'tall' ? 110 : 105, '11', 20, offset?.end || base.end]
      : JSON.parse(sessionStorage.getItem('ride-together-example'));
    if (
      !Number.isInteger(height) ||
      height < 80 ||
      height > 150 ||
      !['11', '21', '22'].includes(family) ||
      ![20, 35, 55].includes(slot) ||
      !(timeToMin(end) > 600)
    )
      return false;
    state = { ...defaults(), ...exampleState(height, +family[0], +family[1], slot, end) };
    trying = true;
    $('#example-note').hidden = false;
    $('#memory').hidden = true;
    order = 'time';
    document
      .querySelectorAll('[data-mode]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === order)));
    return true;
  } catch {
    return false;
  }
}
function restore() {
  try {
    const old = JSON.parse(draftStorage().getItem(storage));
    if (!old || !Array.isArray(old.children) || old.children.length < 1 || old.children.length > 4) return;
    state.children = old.children.map((c) => ({ height: c.height, age: c.age ?? '' }));
    for (const field of visitFields) if (old[field] != null) state[field] = old[field];
    state.park = old.park;
    for (const p of parks) {
      const saved = old.drafts?.[p.id] || (old.park === p.id ? old : null);
      if (!saved) continue;
      const d = blank();
      for (const k of Object.keys(d))
        if (Array.isArray(d[k]) && Array.isArray(saved[k]))
          d[k] = saved[k].filter((id) => p.rides.some((r) => r.id === id));
      if (Array.isArray(saved.selected))
        d.omit = p.rides.filter((r) => !saved.selected.includes(r.id)).map((r) => r.id);
      d.season = ['cold', 'mild'].includes(saved.season) ? saved.season : 'all';
      d.progress = Object.fromEntries(
        Object.entries(saved.progress || {}).filter(([key]) => d.done.includes(key)),
      );
      state.drafts[p.id] = d;
    }
    if (
      typeof old.backup?.pair === 'string' &&
      parks.some((p) => p.id === old.backup.park && state.drafts[p.id]?.priority?.length)
    ) {
      preferredPair = old.backup.pair;
      preferredPark = old.backup.park;
      state.backup = { pair: preferredPair, park: preferredPark };
    }
    preview = old.preview === true;
  } catch {
    state = defaults();
  }
}
function save() {
  if (trying) return;
  try {
    const { live, ...persistent } = state;
    draftStorage().setItem(storage, JSON.stringify({ ...persistent, preview }));
  } catch {
    $('#privacy').textContent = '이 브라우저에서는 가족 정보를 저장할 수 없어요.';
  }
}
function setFields() {
  for (const id of visitFields) $('#' + id).value = state[id];
  renderChildren();
}
function renderChildren() {
  $('#children').innerHTML = state.children
    .map((c, i) => {
      const who = state.children.length === 1 ? '아이' : ageLabel[i];
      return `<div class="child">
      <div class="height"><label for="h${i}">${icon('ruler')}${who} 키</label>
      <div class="stepper"><button type="button" data-step="-1" data-for="${i}" aria-label="${who} 키 1cm 줄이기">${icon('minus')}</button>
      <div class="measure"><input id="h${i}" type="number" step="0.1" inputmode="decimal" value="${esc(c.height)}" min="40" max="220" required data-height="${i}" aria-label="${who} 키 cm"><span>cm</span></div>
      <button type="button" data-step="1" data-for="${i}" aria-label="${who} 키 1cm 늘리기">${icon('plus')}</button></div></div>
      <label>${icon('cal')} 만 나이<select aria-label="${who} 만 나이" data-age="${i}"><option value="">미입력</option>${Array.from({ length: 18 }, (_, n) => '<option value="' + n + '" ' + (String(n) === String(c.age) ? 'selected' : '') + '>' + n + '세</option>').join('')}</select></label>
      ${state.children.length > 1 ? '<button class="remove" type="button" data-remove="' + i + '" aria-label="' + who + ' 삭제">' + icon('remove') + '</button>' : ''}</div>`;
    })
    .join('');
  $('#add').disabled = state.children.length >= 4;
  $('#sim-child').innerHTML = state.children
    .map(
      (_, i) =>
        '<option value="' + i + '">' + (state.children.length === 1 ? '아이' : ageLabel[i]) + '</option>',
    )
    .join('');
}
function timeBar(entry) {
  const { trip, score } = entry;
  const length = timeToMin(state.end) - timeToMin(state.start);
  const minutes = (item) => timeToMin(item.to) - timeToMin(item.from);
  const spans = trip.items
    .map((item) => '<i class="' + item.type + '" style="width:' + (100 * minutes(item)) / length + '%"></i>')
    .join('');
  const done = state.drafts[entry.id]?.done?.length;
  const progress =
    trip.live?.start ||
    Object.values(state.drafts[entry.id]?.progress || {})
      .sort()
      .at(-1);
  const elapsed =
    progress && progress > state.start && length > 0
      ? Math.min(100, (100 * (timeToMin(progress) - timeToMin(state.start))) / length)
      : 0;
  const caption =
    trip.live && !trip.rideCount
      ? trip.live.start >= state.end
        ? '남은 시간 없음'
        : trip.selectedCount
          ? '시간 부족'
          : '조건에 맞는 시설 없음'
      : trip.error
        ? done && state.start < state.end
          ? '남은 시간 없음'
          : '시간 확인 필요'
        : trip.rideCount
          ? trip.end +
            ' 종료 · ' +
            (trip.items.some((i) => i.type === 'walk')
              ? '구역 간 이동 ' +
                trip.items.filter((i) => i.type === 'walk').reduce((n, i) => n + minutes(i), 0) +
                '분'
              : '한 구역에서 이용')
          : '시간·선택 조건 확인';
  return `<span class="counts"><span class="segments day-track" aria-hidden="true">${elapsed ? `<i class="elapsed" style="width:${elapsed}%"></i>` : ''}${spans}</span>
    <span class="legend">${caption}</span>
    <span class="score">${trip.rideCount}<small> / ${score}개</small></span></span>`;
}
let choices = [],
  chosenPark,
  wishPick;
function renderWishes() {
  const panel = $('#wishes');
  panel.hidden = !$('#family-form').checkValidity();
  $('.wish-link').href = panel.hidden ? '#family' : '#wishes';
  if (panel.hidden) return;
  $('#wish-family').textContent =
    (trying || preview ? '예시 · ' : '') +
    state.children
      .map((c) => (c.age === '' ? '나이 미입력' : '만 ' + c.age + '세') + ' ' + c.height + 'cm')
      .join(' · ') +
    ' · 보호자 ' +
    state.guardians +
    '명';
  $('#wish-clock').textContent = forToday(state)
    ? '오늘 ' + [state.start, state.live.clock].sort().at(-1) + '–' + state.end + ' · 운행 정보 반영 중'
    : state.start && state.end
      ? state.start + '–' + state.end + ' · 대기와 탑승에 ' + state.slot + '분씩'
      : '입장과 퇴장 시간을 확인해 주세요.';
  $('#wish-reset').hidden = !choices.length;
  $('#wish-hint').textContent = [
    '그림을 두 개까지 골라 봐!',
    '하나 더 골라도 좋아!',
    '고른 그림을 다시 누르면 바꿀 수 있어!',
  ][choices.length];
  for (const b of document.querySelectorAll('[data-wish]')) {
    const active = choices.includes(b.dataset.wish);
    b.setAttribute('aria-pressed', String(active));
    b.disabled = !active && choices.length === 2;
  }
  const matches = matchWishes(comparison.byFamily, state, choices, snapshot.weeks, broad);
  wishPick = matches.find((m) => m.id === chosenPark) || matches[0];
  const result = $('#wish-result');
  result.innerHTML = choices.length
    ? wishResult(matches, wishPick, snapshot, broad)
    : `<div class="wish-invite">${stamp('gyeongju')}${stamp('lotte')}${stamp('everland')}<h3>물놀이도 하고 기차도 탈 수 있을까?</h3><p>타고 싶은 걸 고르면 어느 공원에서 몇 시에 탈 수 있을지 보여 드려요.</p><button type="button" class="small" id="wish-try">물놀이와 기차 골라 보기 ${icon('arrow')}</button></div>`;
}
$('#wishes').onclick = async (e) => {
  const b = e.target.closest('button');
  if (!b || !comparison) return;
  if (b.id === 'wish-add' && wishPick) return openPick(wishPick);
  if (b.id === 'wish-save' && wishPick) {
    const status = $('#wish-status');
    try {
      await saveWish(wishPick, snapshot, broad);
      status.textContent = '티켓에 아이의 키와 나이는 담지 않았어요.';
    } catch {
      status.textContent = '이미지를 만들지 못했어요. 다시 시도해 주세요.';
    }
    return;
  }
  chosenPark = b.dataset.showWish;
  if (b.dataset.wish) toggle(choices, b.dataset.wish);
  if (b.id === 'wish-try') choices = ['water', 'train'];
  if (b.id === 'wish-reset') choices = [];
  renderWishes();
  if (chosenPark) $('#wish-result [aria-pressed=true]')?.focus({ preventScroll: true });
  if (b.id === 'wish-try' || b.id === 'wish-reset')
    $('#wishes [data-wish]:enabled')?.focus({ preventScroll: true });
};
let homeDepth = 3;
let extra, extraId, pairKey, visiblePair;
function openPick(pick) {
  if (!$('#family-form').reportValidity()) return;
  state.drafts[pick.id] = { ...blank(), ...pick.draft };
  $('#unanimous').checked = false;
  setFilter('all');
  recalculate(pick.id);
  location.hash = 'course';
  $('#course').scrollIntoView();
}
function paintExtra() {
  const panel = $('#one-more');
  const expanded = $('.pair-math')?.open;
  const selection = chooseExample(extra, extraId, pairKey);
  visiblePair = selection.option?.pick;
  panel.innerHTML = extraPanel(extra, snapshot, state, selection);
  panel.hidden = !extra;
  if (expanded && $('.pair-math')) $('.pair-math').open = true;
}
let backups = [],
  routeChoice = {},
  preferredPair,
  preferredPark,
  rehearsal = -1;
function paintBackup() {
  const panel = $('#backup');
  const expanded = $('.backup-proof')?.open;
  routeChoice = backupSelection(backups, preferredPair, preferredPark, rehearsal);
  panel.innerHTML = backupPanel(backups, routeChoice, snapshot, state, preview || trying, broad);
  if (expanded && $('.backup-proof')) $('.backup-proof').open = true;
}
$('#backup').onchange = (e) => {
  if (!routeChoice.option) return;
  if (e.target.id === 'backup-pair') {
    preferredPair = e.target.value;
    preferredPark = null;
  } else if (e.target.id === 'backup-park') {
    preferredPair = routeChoice.option.key;
    preferredPark = e.target.value;
  } else return;
  rehearsal = -1;
  paintBackup();
  $('#' + e.target.id)?.focus({ preventScroll: true });
};
$('#backup').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button || !routeChoice.option) return;
  if (button.hasAttribute('data-swap')) {
    const index = Number(button.dataset.swap);
    rehearsal = routeChoice.which === index ? -1 : index;
    paintBackup();
    $('#backup [data-swap="' + index + '"]')?.focus({ preventScroll: true });
  } else if (button.id === 'backup-open') {
    choices = routeChoice.option.pair.map((w) => w.id);
    chosenPark = routeChoice.selected.id;
    preferredPair = routeChoice.option.key;
    preferredPark = chosenPark;
    state.backup = { pair: preferredPair, park: preferredPark };
    openPick(routeChoice.selected);
  }
};
function renderExtra() {
  extra = extraPark(comparison.byFamily, state, snapshot, broad, homeDepth);
  $('#extra-link').hidden = !extra?.possible;
  $('#extra-link').innerHTML = extraLink(extra);
  paintExtra();
  backups = backupOptions(extra, state, snapshot);
  rehearsal = -1;
  paintBackup();
  renderOutings();
  const d = state.drafts[state.park];
  const last = parks.find((p) => p.id === state.park);
  const resume = $('#continue-park');
  resume.hidden = trying || !last || !d?.priority?.length;
  if (!resume.hidden)
    resume.innerHTML = `<a href="#course">${icon('star')} ${esc(last.shortName || last.name)} · 찜한 코스 이어보기 ${icon('arrow')}</a>`;
}
$('#extra-link').onclick = () => {
  extraId = pairKey = null;
  paintExtra();
};
$('#one-more').onchange = (e) => {
  if (e.target.id !== 'pair-select') return;
  pairKey = e.target.value;
  paintExtra();
  $('#pair-select').focus({ preventScroll: true });
};
$('#one-more').onclick = async (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.extra) {
    extraId = button.dataset.extra;
    paintExtra();
    $('#one-more [aria-pressed=true]').focus({ preventScroll: true });
  } else if (button.id === 'pair-open' && visiblePair) {
    choices = chooseExample(extra, extraId, pairKey).option.pair.map((w) => w.id);
    chosenPark = visiblePair.id;
    openPick(visiblePair);
  } else if (button.id === 'pair-save' && visiblePair) {
    const status = $('#pair-status');
    try {
      await saveWish(visiblePair, snapshot, broad);
      status.textContent = '키와 나이를 뺀 티켓을 저장했어요.';
    } catch {
      status.textContent = '티켓을 저장하지 못했어요. 다시 시도해 주세요.';
    }
  }
};
let visitIndex = 0,
  nextView,
  dayView,
  visitStored = true;
function renderOutings() {
  if (!comparison || !$('#family-form').checkValidity()) return;
  const dayOpen = $('#day details')?.open;
  dayView = dayDecision(comparison.byFamily, state, snapshot, broad);
  $('#day').innerHTML = dayPanel(dayView, state, snapshot, broad);
  if (dayOpen && $('#day details')) $('#day details').open = true;
  const later = $('#next .later')?.open;
  const evidence = $('.first-proof')?.open;
  if (visitIndex >= state.children.length) visitIndex = 0;
  nextView = nextVisit(comparison, snapshot, state, previous, visitIndex, broad);
  $('#height').innerHTML = heightTicket(comparison, snapshot, nextView, previous, broad, trying, visitStored);
  if (evidence && $('.first-proof')) $('.first-proof').open = true;
  $('#next').innerHTML = nextPanel(nextView, state, snapshot, previous, visitIndex, broad, trying);
  if (later && $('#next .later')) $('#next .later').open = true;
  if (!visitStored && $('#next .memory-hint'))
    $('#next .memory-hint').textContent =
      '기기에 저장하지 못했어요. 저장 목록 관리에서 비교 파일을 받아 주세요.';
}
$('#height').onclick = (e) => {
  const target = e.target.closest('button');
  if (!target || !$('#family-form').reportValidity()) return;
  if (target.id === 'ride-here') openJourney(target.dataset.destination, 'course');
  if (target.id === 'mark-height' && !trying && !previous) {
    remember(recordVisit(comparison, koreaDate()));
    $('.revisit')?.focus({ preventScroll: true });
  }
  if (target.id === 'unfold') {
    const view = wallStops(parks, snapshot, state, visitIndex, broad);
    $('#wall-sheet').innerHTML = wallChart(view, snapshot, visitIndex, state.children.length > 1);
    $('#wall').showModal();
    $('#wall').scrollTop = 0;
  }
};
$('#print-wall').onclick = () => window.print();
$('#close-wall').onclick = () => $('#wall').close();
$('#go-next').onclick = () => {
  $('#wall').close();
  location.hash = 'next';
};
$('#wall').onclose = () => {
  $('#wall-sheet').replaceChildren();
};
$('#next').onchange = (e) => {
  if (e.target.id === 'next-child') {
    visitIndex = Number(e.target.value);
    renderOutings();
    $('#next-child')?.focus({ preventScroll: true });
  }
};
$('#next').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || !$('#family-form').reportValidity()) return;
  if (b.id === 'keep-list' && !trying) {
    remember(recordVisit(comparison, koreaDate()));
    $('#next .memory-actions a')?.focus({ preventScroll: true });
  }
  if (b.dataset.fresh) {
    const row = nextView?.recorded?.delta.find((d) => d.entry.id === b.dataset.fresh);
    const pick = row && newTrip(row, state);
    if (pick) openPick(pick);
  }
};
$('#day').onclick = (e) => {
  if (e.target.closest('#day-open') && dayView?.first) openJourney(dayView.first.id, 'course');
};
function renderHome() {
  renderExtra();
  const expanded = $('#family-choice details')?.open;
  const how = $('#family-choice details details')?.open;
  $('#family-choice').innerHTML = familyChoice(comparison, snapshot, homeDepth, broad);
  const details = $('#family-choice details');
  if (expanded && details) details.open = true;
  if (how && $('#family-choice details details')) $('#family-choice details details').open = true;
}
function renderComparison() {
  renderHome();
  board?.render();
  renderWishes();
  const vote = unanimous(comparison);
  const strict = $('#unanimous').checked;
  const timed = order === 'time';
  const visible = strict ? vote.included : order === 'ai' ? comparison.byAI : comparison.byFamily;
  const rows = timed ? timedRows(visible, state) : visible;
  $('#time-panel').hidden = !timed;
  if (timed) for (const id of ['start', 'end', 'slot']) $('#compare-' + id).value = state[id];
  $('#ticket').hidden = timed;
  const { trials, winners, leaders } = comparison;
  const best = winners[0],
    ref = leaders[0];
  $('#vote-label').textContent = 'AI 답변 ' + trials + '개 모두에 대표 이름이 나온 공원만 보기';
  $('#ticket').disabled = !best;
  $('#growth').hidden = strict;
  $('#planning').hidden = strict && !vote.best;
  $('#ticket').innerHTML = icon('ticket') + (strict ? '전체 비교 티켓 저장' : '비교 티켓 저장');
  const gap = best?.mentions && ref && best.mentions < ref.mentions ? best.score - ref.score : 0;
  const headline =
    gap && ref.mentions === trials
      ? 'AI 답변 ' + trials + '개에 모두 나온 공원은 ' + leaders.length + '곳이에요.'
      : '';
  const decision = timed
    ? forToday(state) && state.live.clock >= state.end
      ? '퇴장 예정 시각이 지났어요. 시간을 늦춰 주세요.'
      : timedInsight(rows, state)
    : strict
      ? !vote.best
        ? '이번 주에는 대표 이름이 모든 답변에 나온 공원이 없어요. 체크를 풀면 모든 공원을 볼 수 있어요.'
        : vote.lost
          ? `${vote.alternative.park.name}를 빼면 탑승 후보가 가장 많은 곳은 ${vote.best.park.name}예요. 후보는 ${vote.alternative.score}개에서 ${vote.best.score}개로 줄어요.`
          : `대표 이름이 모든 답변에 나온 공원은 ${vote.included.length}곳이에요. ` +
            (vote.best.score
              ? `${vote.best.park.name}에서 최대 ${vote.best.score}개를 고를 수 있어요.`
              : '지금 조건에 맞는 탑승 후보는 없어요.')
      : insight(comparison);
  $('#comparison-content').innerHTML = `
    <div class="insight" role="status">${icon('spark')}<div>${headline && !strict && !timed ? '<strong>' + esc(headline) + '</strong> ' : ''}${esc(decision)}</div></div>
    ${timed && rows.length ? '<div class="track-key"><span>대기·탑승</span><span>구역 이동</span><span>휴식</span><span>여유</span>' + (forToday(state) || rows.some((p) => state.drafts[p.id]?.done?.length) ? '<span>지난 일정</span>' : '') + '</div>' : ''}
    <div class="row-label" ${rows.length ? '' : 'hidden'}><span>놀이공원</span><span>AI 언급</span><span>${timed ? '일정에 담긴 수 / 탑승 후보' : '탑승 후보 / 비교한 시설'}</span><span></span></div>
    ${rows
      .map((p) => {
        const { park, fit, score, mentions } = p;
        const top = timed
          ? p.trip.rideCount && p.trip.rideCount === rows[0].trip.rideCount
          : p.score && p.score === (strict ? vote.best : best)?.score;
        const bar = (name, n) => '<i class="' + name + '" style="flex:' + n + '"></i>';
        return `<div class="park-row" data-park="${p.id}">
        <span class="name">${stamp(p.id)}<span><b>${brand(p.rows[0], park.shortName || park.name)}</b><small>${icon('pin')}${park.region}${top ? (timed ? ' · 일정 최다' : ' · 후보 최다') : ''}</small></span></span>
        <span class="mentions">${mentions ? `<b><small class="mobile-ai">AI 언급 </small>${citation(snapshot, mentions + ' / ' + trials + '회')}</b><span class="dots" aria-hidden="true">${trials <= 12 ? Array.from({ length: trials }, (_, i) => '<i class="' + (i < mentions ? 'solid' : '') + '"></i>').join('') : ''}</span>` : '미확인'}</span>
        ${
          timed
            ? timeBar(p)
            : `<span class="counts"><span class="segments">${bar('pass', fit.all) + bar('guardian', fit.withAdult) + bar('other', fit.unknown + fit.blocked)}</span>
        <span class="legend">키 충족 ${fit.all} · 동반 ${fit.withAdult} · 제한·확인 ${fit.unknown + fit.blocked}</span>
        <span class="score">${score}<small> / ${park.rides.length}개</small></span></span>`
        }
        <button class="choose" aria-label="${esc(park.name)} ${!score ? '제한 확인' : timed ? '코스 보기' : '코스 짜기'}" aria-pressed="${p.id === current.id}">${!score ? '제한 확인' : timed ? '코스 보기' : '코스 짜기'} ${icon('arrow')}</button></div>`;
      })
      .join('')}
    <p class="fine">${
      timed
        ? '막대는 왼쪽부터 시간순이에요. 선택한 놀이기구와 이동, 휴식을 반영한 예상 일정이에요.'
        : '아이들의 키와 나이, 보호자 수에 맞는 놀이기구를 후보로 골랐어요. 당일 운행 여부는 현장에서 확인해 주세요.'
    }</p>
    ${
      rows.some((r) => r.park.winterGuide)
        ? winterTip(
            rows.find((r) => r.park.winterGuide),
            timed,
          )
        : ''
    }`;
  renderRead();
  $('#alias-proof').innerHTML = proof(comparison, snapshot);
  $('#credit').innerHTML = credit(snapshot);
  $('#plan-sources').innerHTML = sourceLine(snapshot);
  $('#evidence-body').innerHTML =
    evidence(snapshot, comparison) +
    '<a href="questions/domestic-parks/">질문별 집계 보기 ' +
    icon('link') +
    '</a>';
  renderGrowth();
  showTurn();
  renderVisit();
}
function winterTip(entry, timed) {
  const mode = state.drafts[entry.id]?.season || 'all';
  const count = (weather) => entry.fit.fits.filter((r) => eligible(r) && !winterReason(r, weather)).length;
  const detail =
    mode === 'all'
      ? '기온을 모르면 ' + count('cold') + '개, 0℃ 이상이면 ' + count('mild') + '개가 후보예요.'
      : '겨울에 운영하는 시설 중 ' +
        count(mode) +
        '개가 후보예요. ' +
        (timed ? '일정에 반영했어요.' : '하루 코스에만 반영했어요.');
  return (
    '<button class="plain winter-tip" data-winter="' +
    entry.id +
    '">레고랜드 겨울 방문 · ' +
    detail +
    ' ' +
    icon('arrow') +
    '</button>'
  );
}
function renderGrowth() {
  if (!comparison) return;
  const i = Number($('#sim-child').value) || 0,
    delta = Number($('#delta').value),
    h = +state.children[i].height;
  const rows = growth(comparison.byFamily, state.children, +state.guardians, i, delta);
  const simulated = state.children.map((c, j) => (i === j ? { ...c, height: h + delta } : c));
  const after = compare(parks, snapshot, simulated, +state.guardians);
  $('#growth summary b').textContent = '키가 ' + delta + 'cm 더 자라면?';
  const list = (title, items) =>
    items.length
      ? '<p><b>' + title + ' ' + items.length + '개</b> ' + items.map((r) => esc(r.name)).join(', ') + '</p>'
      : '';
  $('#growth-results').innerHTML =
    h + delta > 220
      ? '220cm까지만 계산할 수 있어요.'
      : '<h3>' +
        h +
        'cm → ' +
        Math.round((h + delta) * 10) / 10 +
        'cm</h3><p>' +
        esc(insight(after)) +
        '</p>' +
        rows
          .map(
            (r) =>
              '<div class="changes"><b>' +
              r.park.name +
              '</b><div>' +
              (list('새 후보', r.gained) + list('동반 기준 통과', r.freed) + list('제외된 후보', r.lost) ||
                '변화 없음') +
              '</div></div>',
          )
          .join('');
}
function parkLinks(p) {
  const links = [
    [p.source, '공식 가이드'],
    [p.rideGuide, '어트랙션 안내'],
    [p.calendar, '운영일'],
    [p.winterGuide, '겨울 운영 안내'],
    ['parks/' + p.id + '/', '상세 기준'],
  ];
  return links
    .filter(([url]) => url)
    .map(
      ([url, name]) =>
        '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + name + icon('link') + '</a>',
    )
    .join(' ');
}
function renderPark() {
  const p = current.park;
  $('#park-heading').textContent = p.name + ' 놀이기구';
  $('#park-note').innerHTML =
    '<span>' + p.rides.length + '개 선별 · ' + p.sourceDate + ' 자료</span> ' + parkLinks(p);
  $('#winter').hidden = !p.winterGuide;
  if (p.winterGuide) {
    const mode = draft().season;
    $('#season').value = mode;
    const n = current.fit.fits.filter((r) => eligible(r) && !winterReason(r, mode)).length;
    $('#winter-caption').innerHTML =
      (mode === 'all'
        ? '겨울에 간다면 예상 기온을 선택해 주세요. '
        : '탑승 후보 ' + current.score + '개 중 <b>' + n + '개</b>가 선택한 조건에 맞아요. ') +
      '겨울 운영 시설 7개 중 4개는 0℃ 이상일 때만 운행해요. ' +
      '<a href="' +
      esc(p.winterGuide) +
      '" target="_blank" rel="noopener">겨울 운영일과 당일 공지 확인 ' +
      icon('link') +
      '</a>';
  }
  renderRides();
  schedule();
}
function recalculate(preferred = state.park) {
  comparison = compare(parks, snapshot, state.children, +state.guardians);
  current =
    ($('#unanimous').checked ? unanimous(comparison).included : comparison.byFamily).find(
      (p) => p.id === preferred,
    ) ||
    ($('#unanimous').checked && unanimous(comparison).best) ||
    comparison.byFamily[0];
  state.park = current.id;
  $('#privacy').textContent = (preview ? '105cm는 예시예요. ' : '') + '가족 정보는 이 기기에만 저장해요.';
  if (fromTicket)
    $('#privacy').textContent = '반쪽 표로 연 코스예요. 이 탭에서만 편집하며 기존 가족 일정은 그대로예요.';
  if (trying) $('#privacy').innerHTML = '예시에서 바꾼 내용은 저장되지 않아요.';
  renderComparison();
  renderPark();
  save();
}
function setFilter(value) {
  filter = value;
  document
    .querySelectorAll('[data-filter]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === value)));
}
function renderRides() {
  const d = draft(),
    p = current.park;
  const enabled = current.fit.fits.filter((r) => allowed(r, d, forToday(state)));
  $('#select-all').textContent =
    enabled.length && enabled.every((r) => !d.omit.includes(r.id)) ? '선택 해제' : '후보 전체 선택';
  const show = (r) =>
    filter === 'all' || (filter === 'fit' ? allowed(r, d, forToday(state)) : !allowed(r, d, forToday(state)));
  const render = (r) => {
    const usable = allowed(r, d, forToday(state)),
      id = esc(r.id),
      marked = d.priority.includes(r.id);
    const action = (key, label) =>
      '<button class="plain" data-' + key + '="' + id + '">' + label + '</button>';
    const reason = r.people
      .map((v, i) => {
        const child = state.children[i];
        const diff = Math.round((r.min - Number(child.height)) * 10) / 10;
        const note =
          v === 'blocked' && diff > 0
            ? ' · ' + diff + 'cm 부족'
            : v === 'unknown' && (r.ageMin || r.guardianBelowAge) && child.age === ''
              ? ' · 나이 입력'
              : '';
        return (
          '<span class="tag ' +
          v +
          '">' +
          (state.children.length > 1 ? ageLabel[i] + ' ' : '') +
          statusLabel[v] +
          note +
          '</span>'
        );
      })
      .join('');
    return `<article class="ride ${usable ? '' : 'unavailable'}">
       <label><input type="checkbox" data-ride="${id}" ${usable && !d.omit.includes(r.id) ? 'checked' : ''} ${usable ? '' : 'disabled'}><b>${esc(r.name)}</b></label>
       <div class="person">${statusChip(r, forToday(state), d)}${reason}${r.reason ? '<span class="tag unknown">' + esc(r.reason) + '</span>' : ''}</div>
       <p>${esc(rule(r))}${winterReason(r, d.season) ? ' · <b>' + winterReason(r, d.season) + '</b>' : r.winter === 'weather' ? ' · 겨울 0℃ 이상' : ''}</p>
       ${usable ? `<button class="pin" data-priority="${id}" aria-label="${esc(r.name)} 꼭 타기" title="꼭 타기" aria-pressed="${marked}">${icon('star')}</button>` : ''}
       <div class="actions">${usable || (forToday(state) && allowed(r, d) && !state.live.rides[r.id]) ? action('checked', d.checked.includes(r.id) ? '운행 확인 취소' : '운행 확인했어요') : ''}
       ${d.done.includes(r.id) ? action('undo', '탑승 완료 · 취소') : action('close', d.closed.includes(r.id) ? '오늘 제외함 · 다시 포함' : '오늘 제외')}
       <a href="${esc(r.source)}" target="_blank" rel="noopener">공식 안내 ${icon('link')}</a></div>
      </article>`;
  };
  $('#ride-list').innerHTML =
    p.zones
      .map((zone) => {
        const rides = current.fit.fits.filter((r) => r.zone === zone && show(r));
        return rides.length
          ? '<h3>' + esc(zone) + ' <small>' + rides.length + '</small></h3>' + rides.map(render).join('')
          : '';
      })
      .join('') || '<p class="empty">이 조건에 해당하는 시설이 없어요.</p>';
}
function schedule() {
  const d = draft();
  const live = forToday(state);
  const previous = lastPlan;
  lastPlan = tripFor(current, state);
  const p = lastPlan;
  const updates = [];
  if (live && previous?.live && previous.parkId === current.id) {
    const past = previous.items.filter(
      (i) => i.ride && live.rides[i.ride.id]?.open === false && !d.priority.includes(i.ride.id),
    );
    const fresh = p.items.filter((i) => i.ride && !previous.items.some((j) => j.ride?.id === i.ride.id));
    if (past.length)
      updates.push(
        '운행 중단으로 제외 · ' +
          past.map((i) => i.title).join(', ') +
          (fresh.length ? ' / 새로 담은 시설 · ' + fresh.map((i) => i.title).join(', ') : ''),
      );
  }
  p.parkId = current.id;
  $('#course-links').innerHTML =
    ticketLink(current) +
    '<a href="' +
    esc(current.park.calendar || current.park.official) +
    '" target="_blank" rel="noopener noreferrer">운영 안내 ' +
    icon('link') +
    '</a>';
  $('#course-live').innerHTML = courseNote(current.park, state, p, updates);
  $('#slot-note').textContent = live
    ? '대기시간에 탑승·승하차 10분을 더해요. 대기시간이 없으면 설정 시간을 써요. 구역 이동은 15분이에요.'
    : '놀이기구 한 곳당 대기·탑승 시간을 정해 주세요. 구역을 옮길 때는 15분을 더해요.';
  document
    .querySelectorAll('.slot-label')
    .forEach((el) => (el.textContent = live ? '대기 미확인 시' : '대기·탑승 시간'));
  const zones = p.items
    .filter((i) => i.ride)
    .map((i) => i.ride.zone)
    .filter((zone, i, all) => zone !== all[i - 1]);
  const done = d.done.map((id) => current.park.rides.find((r) => r.id === id)?.name).filter(Boolean);
  const intro = done.length ? '<p class="fine">이미 탔어요 · ' + esc(done.join(', ')) + '</p>' : '';
  $('#timeline').innerHTML =
    intro +
    (live && p.live.start >= state.end
      ? '<p class="empty">남은 시간이 없어요. 퇴장 예정 시각을 확인해 주세요.</p>'
      : p.error &&
          done.length &&
          state.start < state.end &&
          Object.values(d.progress || {}).includes(state.end)
        ? '<p class="empty">계획한 방문 시간이 끝났어요.</p>'
        : p.error
          ? '<p class="empty" role="alert">' + p.error + '</p>'
          : p.rideCount
            ? '<h3>놀이기구 ' +
              p.rideCount +
              '개 · ' +
              p.end +
              ' 종료 예정</h3><p class="route">' +
              esc(zones.join(' → ')) +
              '</p>' +
              p.items
                .map(
                  (i) => `<div class="item ${i.type}"><time>${i.from}<small>${i.to}</small></time>
      <div><b>${esc(i.title)}</b>${
        i.ride
          ? `<small>${esc(i.ride.zone)}${d.priority.includes(i.ride.id) ? ' · 꼭 타기' : ''}${i.ride.winter === 'weather' ? ' · 겨울 0℃ 이상' : ''} · ${i.ride.state === 'guardian' ? '동반 필요' : '키 충족'} · ${live ? liveLine(i, live, d) : d.checked.includes(i.ride.id) ? '운행 확인' : '운행 미확인'}</small>
        <div class="actions"><button data-done="${esc(i.ride.id)}">탔어요</button><button data-skip="${esc(i.ride.id)}">오늘 못 타요</button></div>`
          : ''
      }</div></div>`,
                )
                .join('')
            : '<p class="empty">' +
              (p.selectedCount
                ? '이 시간 안에 마칠 수 있는 시설이 없어요. 시간을 늘려 보세요.'
                : '코스에 담을 놀이기구를 골라 주세요.') +
              '</p>');
  $('#overflow').innerHTML = p.unscheduled.length
    ? '<details><summary>시간이 부족해 뺀 놀이기구 ' +
      p.unscheduled.length +
      '개 ' +
      icon('down') +
      '</summary><p>' +
      p.unscheduled.map((r) => esc(r.name)).join(' · ') +
      '</p></details>'
    : '';
  $('#calendar').disabled = !p.rideCount;
  $('#calendar-hint').textContent = !p.rideCount
    ? '먼저 코스에 시설을 담아 주세요.'
    : !state.date
      ? '방문일을 고르면 캘린더 파일(.ics)을 받을 수 있어요.'
      : '일정과 같이타 링크가 담긴 캘린더 파일(.ics)을 받아요.';
  $('#share-status').textContent = '';
  for (const b of document.querySelectorAll('.share-actions button')) b.disabled = !p.rideCount;
  $('#print-head').textContent =
    (state.date || '방문일 미정') +
    (current.park.winterGuide ? ' · ' + $('#season').selectedOptions[0].text : '') +
    ' · 출처: GenRank.com · ' +
    snapshot.week +
    ' 측정 주';
  $('#mobile-course').innerHTML = '코스 보기 · ' + (p.rideCount || 0) + '개 ' + icon('arrow');
  $('#mobile-course').hidden = false;
}
function shareText() {
  const d = draft();
  return [
    '같이타 · ' + current.park.name + ' 가족 코스',
    state.date || '방문일 미정',
    ...(current.park.winterGuide
      ? [$('#season').selectedOptions[0].text + ' · ' + current.park.winterGuide]
      : []),
    ...lastPlan.items.map(
      (i) =>
        i.from +
        '–' +
        i.to +
        ' ' +
        i.title +
        (i.ride
          ? ' · ' +
            i.ride.zone +
            (i.ride.winter === 'weather' ? ' · 겨울 0℃ 이상' : '') +
            (i.ride.state === 'guardian' ? ' · 동반 필요' : '') +
            (forToday(state)
              ? ' · ' + liveLine(i, state.live, d)
              : d.checked.includes(i.ride.id)
                ? ' · 운행 확인'
                : ' · 운행 미확인')
          : ''),
    ),
    ...(forToday(state) ? ['오늘 ' + state.live.clock + ' 기준 · ' + liveCredit(current.id)] : []),
    '예상 일정입니다. 운영·탑승 조건은 방문 당일 현장에서 확인하세요.',
    '출처: GenRank.com ' + snapshot.week + ' 측정 주 ' + snapshot.source,
    '공식 안내 ' + current.park.source,
  ].join('\n');
}

function familyChange() {
  if (!parks) return;
  const invalid = !$('#family-form').checkValidity();
  $('#one-more').hidden =
    $('#extra-link').hidden =
    $('#wishes').hidden =
    $('#comparison').hidden =
    $('#planning').hidden =
    $('#family-choice').hidden =
      invalid;
  if (invalid) {
    $('#continue-park').hidden = true;
    $('#backup').innerHTML = '<p class="backup-empty">아이 키를 확인하면 코스를 다시 찾아 드려요.</p>';
    $('#height').innerHTML = $('#next').innerHTML = $('#day').innerHTML = $('#backup').innerHTML;
    nextView = dayView = null;
    routeChoice = {};
    board?.render();
    $('.wish-link').href = '#family';
    $('#privacy').textContent = '아이 키를 40~220cm 범위에서 소수점 한 자리까지 입력해 주세요.';
    return;
  }
  preview = false;
  setFilter('all');
  recalculate($('#unanimous').checked ? unanimous(comparison).best?.id : state.park);
}
$('#children').addEventListener('input', (e) => {
  const { height, age } = e.target.dataset;
  if (height !== undefined) state.children[+height].height = e.target.value;
  if (age !== undefined) state.children[+age].age = e.target.value;
  familyChange();
});
$('#children').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.remove !== undefined) {
    state.children.splice(+t.dataset.remove, 1);
    renderChildren();
  } else {
    const i = +t.dataset.for,
      c = state.children[i];
    c.height = Math.min(
      220,
      Math.max(40, Math.round(((+c.height || 105) + Number(t.dataset.step)) * 10) / 10),
    );
    $('#h' + i).value = c.height;
  }
  familyChange();
});
$('#add').onclick = () => {
  if (state.children.length >= 4) return;
  state.children.push({ height: 110, age: '' });
  renderChildren();
  familyChange();
  $('#h' + (state.children.length - 1)).focus();
};
$('#guardians').onchange = (e) => {
  state.guardians = +e.target.value;
  familyChange();
};
function openJourney(id, target, mode = 'family') {
  if (!$('#family-form').reportValidity()) return;
  $('#unanimous').checked = false;
  if (target !== 'our-read') delete state.live;
  order = mode;
  document
    .querySelectorAll('[data-mode]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === order)));
  setFilter('all');
  recalculate(id);
  location.hash = target;
  $('#' + target).scrollIntoView();
}
$('#family-choice').onclick = (e) => {
  if (e.target.closest('#open-best')) {
    const best = comparison.winners;
    if (best.length === 1) openJourney(best[0].id, 'course');
    else if (best.length)
      openJourney(timedRows(comparison.byFamily, { ...state, live: null })[0].id, 'comparison', 'time');
    return;
  }
  const button = e.target.closest('[data-limit]');
  if (button) {
    homeDepth = personalDepth = Number(button.dataset.limit);
    renderHome();
    $('#family-choice [aria-pressed=true]').focus({ preventScroll: true });
    renderRead();
  } else if (e.target.closest('a[href="#our-read"]')) {
    e.preventDefault();
    personalDepth = homeDepth;
    openJourney(state.park, 'our-read');
    $('#our-read details').open = true;
    $('#our-read details').scrollIntoView({ block: 'center' });
  }
};
$('#family-form').onsubmit = (e) => {
  e.preventDefault();
  if (!comparison) return;
  if (!$('#height').hidden) return $('#ride-here')?.focus();
  if (!$('#next').hidden) return;
  if (!$('#day').hidden) return $('#day-open')?.focus();
  if (!$('#backup').hidden) return $('#backup-open')?.focus();
  if (!$('#now').hidden) return $('#next-ride [data-next]')?.click();
  openJourney(requestPark || comparison.byFamily[0].id, 'comparison');
};
$('#reset').onclick = () => {
  choices = [];
  preferredPair = preferredPark = null;
  extraId = pairKey = null;
  chosenPark = null;
  if (!trying) remember(null);
  $('#visit-state').textContent = '';
  visitIndex = 0;
  board?.reset();
  state = defaults();
  $('#include-unknown').checked = false;
  preview = true;
  setFilter('all');
  setFields();
  $('#unanimous').checked = false;
  $('#comparison').hidden = $('#planning').hidden = $('#family-choice').hidden = false;
  broad = false;
  personalDepth = homeDepth = 3;
  $('#delta').value = '5';
  $('#growth').open = false;
  $('#evidence').open = false;
  $('#metric button').click();
  if (parks) recalculate();
  try {
    if (!trying) draftStorage().removeItem(storage);
  } catch {}
};
$('#comparison-content').onclick = (e) => {
  if (e.target.closest('a')) return;
  const t = e.target.closest('[data-park], [data-winter]');
  if (!t) return;
  setFilter('all');
  const target = t.dataset.winter
    ? 'winter'
    : order === 'time' && comparison.byFamily.find((p) => p.id === t.dataset.park)?.score
      ? 'course'
      : 'planning';
  recalculate(t.dataset.park || t.dataset.winter);
  location.hash = target;
  $('#' + target).scrollIntoView();
};
$('#metric').onclick = (e) => {
  const t = e.target.closest('button');
  if (!t || !comparison) return;
  order = t.dataset.mode;
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
  renderComparison();
};
$('#unanimous').onchange = () => {
  if (!comparison) return;
  const vote = unanimous(comparison);
  if ($('#unanimous').checked && vote.best) recalculate(vote.best.id);
  else if (!$('#unanimous').checked) recalculate(comparison.byFamily[0].id);
  else renderComparison();
};
$('#ticket').onclick = async () => {
  $('#ticket-error').textContent = '';
  try {
    await saveTicket(comparison, snapshot);
  } catch {
    $('#ticket-error').textContent = '티켓을 저장할 수 없어요. 브라우저의 다운로드 설정을 확인하세요.';
  }
};
$('#sim-child').onchange = $('#delta').onchange = renderGrowth;
$('.toolbar').onclick = (e) => {
  const t = e.target.closest('[data-filter]');
  if (t && current) {
    setFilter(t.dataset.filter);
    renderRides();
  }
};
function toggle(list, id) {
  if (list.includes(id)) list.splice(list.indexOf(id), 1);
  else list.push(id);
}
function update() {
  renderRides();
  schedule();
  if (order === 'time' || state.live) renderComparison();
  else {
    renderExtra();
    renderWishes();
    board?.render();
  }
  save();
}
$('#ride-list').onchange = (e) => {
  const id = e.target.dataset.ride;
  if (!id) return;
  const d = draft();
  toggle(d.omit, id);
  if (d.omit.includes(id)) d.priority = d.priority.filter((r) => r !== id);
  update();
  document.querySelector('[data-ride="' + id + '"]')?.focus({ preventScroll: true });
};
function exclude(id) {
  const d = draft();
  toggle(d.closed, id);
  d.checked = d.checked.filter((r) => r !== id);
}
$('#ride-list').onclick = (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const { checked, priority, close, undo } = t.dataset,
    d = draft();
  if (checked) toggle(d.checked, checked);
  if (priority) {
    toggle(d.priority, priority);
    d.omit = d.omit.filter((x) => x !== priority);
  }
  if (close) exclude(close);
  if (undo) {
    toggle(d.done, undo);
    if (d.progress) delete d.progress[undo];
  }
  update();
};
$('#timeline').onclick = (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const { skip, done } = t.dataset,
    d = draft();
  if (skip) exclude(skip);
  if (done) {
    const item = lastPlan.items.find((i) => i.ride?.id === done);
    d.progress ??= {};
    d.progress[done] = forToday(state)?.clock || item.to;
    d.done.push(done);
  }
  update();
};
$('#select-all').onclick = () => {
  if (!current) return;
  const d = draft(),
    enabled = current.fit.fits.filter((r) => allowed(r, d, forToday(state)));
  d.omit = enabled.some((r) => d.omit.includes(r.id)) ? [] : enabled.map((r) => r.id);
  if (d.omit.length) d.priority = [];
  update();
};
for (const id of ['date', 'start', 'end', 'slot'])
  $('#' + id).onchange = (e) => {
    state[id] = e.target.value;
    if (id === 'date') {
      delete state.live;
      for (const d of Object.values(state.drafts)) {
        d.closed = [];
        d.done = [];
        d.checked = [];
        d.progress = {};
      }
    }
    if (current) {
      update();
    }
  };
for (const id of ['start', 'end', 'slot']) {
  $('#compare-' + id).onchange = (e) => {
    $('#' + id).value = e.target.value;
    $('#' + id).dispatchEvent(new Event('change'));
  };
}
$('#season').onchange = (e) => {
  draft().season = e.target.value;
  setFilter('all');
  renderPark();
  renderComparison();
  save();
};
$('#replan').onclick = () => {
  if (current) update();
};
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(shareText());
    $('#share-status').textContent = '일정을 복사했어요. 아이의 키와 나이는 포함되지 않아요.';
  } catch {
    $('#share-status').textContent = '복사 권한을 확인하거나 파일로 저장하세요.';
  }
};
$('#download').onclick = () => downloadFile(shareText(), 'text/plain', '같이타-가족일정.txt');
$('#print').onclick = () => window.print();

$('#send-site').onclick = async () => {
  // Do not include a visitor's draft, query parameters or URL fragment.
  const url = new URL('./', location.href).href;
  const output = $('#site-status');
  output.textContent = '';
  try {
    if (navigator.share) {
      await navigator.share({ title: '같이타 · 아빠, 나도 탈 수 있어?', url });
    } else {
      await navigator.clipboard.writeText(url);
      output.textContent = '같이타 첫 화면 주소를 복사했어요.';
    }
  } catch (error) {
    if (error.name !== 'AbortError') output.textContent = '주소를 직접 복사해 주세요. ' + url;
  }
};

const historyKey = 'ride-together-visit';
let previous;
function loadVisit() {
  try {
    previous = readVisit(localStorage.getItem(historyKey) || '', parks);
  } catch {
    previous = null;
  }
}
$('#family').addEventListener('click', (e) => {
  if (e.target.closest('a[href="#family-editor"]')) {
    e.preventDefault();
    $('#family-editor').scrollIntoView({ block: 'center' });
    $('#h0').focus({ preventScroll: true });
    $('#h0').select();
  }
});
function renderVisit() {
  $('#memory h3 + p').hidden = !!previous;
  $('#last-link').hidden = $('#export-visit').hidden = $('#forget').hidden = !previous;
  $('#remember').textContent = previous ? '지금 목록으로 교체' : '지금 목록 저장';
  if (!previous) {
    $('#changes').textContent = '';
    return;
  }
  const delta = changes(previous, comparison);
  const total = delta.reduce((n, d) => n + d.gained.length, 0);
  $('#last-link').textContent = previous.date + ' 기록과 비교 · 새 후보 ' + total + '개 ↓';
  $('#changes').innerHTML =
    '<b>' +
    previous.date +
    ' 저장 목록과 비교</b>' +
    (delta.length < parks.length ? '<p>이전 기록에 있는 공원만 비교했어요.</p>' : '') +
    (delta.some((d) => d.gained.length || d.lost.length)
      ? delta
          .map((d) => {
            const line = (title, rides) =>
              rides.length
                ? '<p>' +
                  title +
                  ' ' +
                  rides.length +
                  '개 · ' +
                  rides.map((r) => esc(r.name)).join(', ') +
                  '</p>'
                : '';
            return d.gained.length || d.lost.length
              ? '<div><strong>' +
                  esc(d.park.name) +
                  '</strong>' +
                  line('새 후보', d.gained) +
                  line('제외된 후보', d.lost) +
                  '</div>'
              : '';
          })
          .join('')
      : '<p>지난번과 같아요. 아이 키나 보호자 수를 바꿔 보세요.</p>');
}
function remember(data) {
  previous = data;
  renderVisit();
  try {
    if (!data) localStorage.removeItem(historyKey);
    else localStorage.setItem(historyKey, JSON.stringify(data));
    visitStored = true;
    $('#visit-state').textContent = data ? '' : '비교 기록을 지웠어요.';
  } catch {
    visitStored = false;
    $('#visit-state').textContent = '이 기기에 저장할 수 없어요. 비교 파일을 받아 주세요.';
  }
  renderOutings();
}
function downloadFile(body, type, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], { type: type + ';charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$('#remember').onclick = () => remember(recordVisit(comparison, koreaDate()));
$('#forget').onclick = () => remember(null);
$('#export-visit').onclick = () =>
  downloadFile(JSON.stringify(previous), 'application/json', '같이타-후보-' + previous.date + '.json');
$('#import-visit').onclick = () => $('#visit-file').click();
$('#visit-file').onchange = async (e) => {
  const input = e.target,
    file = input.files[0];
  if (!file) return;
  try {
    if (file.size > 16384) throw new Error('size');
    remember(readVisit(await file.text(), parks));
  } catch {
    $('#visit-state').textContent = '같이타 비교 파일을 확인해 주세요. 기존 기록은 그대로예요.';
  }
  input.value = '';
};
$('#calendar').onclick = () => {
  if (!validDate(state.date)) {
    $('#calendar-hint').textContent = '먼저 방문일을 골라 주세요.';
    $('#date').focus();
    return;
  }
  try {
    const content = calendarFile(state.date, current, lastPlan, location.href);
    downloadFile(content, 'text/calendar', '같이타-' + state.date + '.ics');
    $('#calendar-hint').textContent = '받은 파일을 캘린더에서 열어 주세요. 일정 메모에 같이타 링크가 있어요.';
  } catch {
    $('#calendar-hint').textContent = '방문일과 일정을 확인한 뒤 다시 시도해 주세요.';
  }
};
function showTurn() {
  const el = $('#personal-turn');
  el.hidden = true;
  if (order !== 'time' || $('#unanimous').checked || forToday(state)) return;
  const groups = splitVote(comparison);
  const now = atExit(groups, state);
  if (!now) return;
  const next = nextGain(groups, state);
  if (!next) return;
  const a = now.near[0],
    b = now.all[0];
  el.hidden = false;
  const name = esc(a.park.shortName || a.park.name),
    ref = esc(b.park.shortName || b.park.name);
  const tied = timedRows(comparison.byAI, { ...state, end: next.end }).filter(
    (e) => e.trip.rideCount === next.after.near[0].trip.rideCount,
  );
  const line = tied
    .map((e) => esc(e.park.shortName || e.park.name.replace('레고랜드 코리아', '레고랜드')))
    .join('·');
  el.innerHTML =
    `<h3>${icon('clock')} 퇴장 시간을 늦춘다면?</h3>
  <p>${esc(state.end)}까지 ${name} ${a.trip.rideCount}개 · ${ref} ${b.trip.rideCount}개</p>` +
    `<p>${next.minutes}분 더 있으면 ${line}에서 ${tied.length > 1 ? '각각 ' : ''}${next.after.near[0].trip.rideCount}개를 일정에 담을 수 있어요.</p><button class="small" data-more="${next.end}">퇴장 시간을 ${next.end}로 변경 ${icon('arrow')}</button>` +
    '<p class="fine">폐장 시각과 운행 여부는 공원에 확인해 주세요.</p>';
}
$('#personal-turn').onclick = (e) => {
  const b = e.target.closest('[data-more]');
  if (!b) return;
  $('#compare-end').value = b.dataset.more;
  $('#compare-end').dispatchEvent(new Event('change'));
  $('#time-panel').scrollIntoView();
};
let sampleDepth = 3,
  sampleHeight = 105,
  extended = false,
  personalDepth = 3,
  broad = false;
function renderRead() {
  const panel = $('#our-read');
  const timed = order === 'time';
  const rows = timed ? timedRows(comparison.byFamily, state) : comparison.byFamily;
  panel.innerHTML = $('#unanimous').checked ? '' : routeRead(snapshot, rows, personalDepth, broad, timed);
  panel.hidden = !panel.innerHTML;
}
$('#our-read').onclick = (e) => {
  const b = e.target.closest('[data-depth],[data-open-route]');
  if (!b) return;
  if (b.dataset.openRoute) {
    setFilter('all');
    recalculate(b.dataset.openRoute);
    const target = order === 'time' ? '#course' : '#planning';
    location.hash = target;
    $(target).scrollIntoView();
  } else {
    personalDepth = homeDepth = Number(b.dataset.depth);
    renderHome();
    const open = $('#our-read details').open;
    renderRead();
    $('#our-read details').open = open;
    $('#our-read [aria-pressed=true]').focus({ preventScroll: true });
  }
};
$('#our-read').onchange = (e) => {
  if (e.target.id !== 'include-bare') return;
  broad = e.target.checked;
  renderHome();
  board?.render();
  renderWishes();
  const open = $('#our-read details').open;
  renderRead();
  $('#our-read details').open = open;
  $('#include-bare').focus({ preventScroll: true });
};
$('#quick').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.id === 'quick-time') extended = !extended;
  if (button.id === 'quick-grow') {
    sampleHeight = sampleHeight === 105 ? 110 : 105;
    extended = false;
  }
  if (button.dataset.depth) sampleDepth = Number(button.dataset.depth);
  $('#quick').innerHTML = opening(parks, snapshot, extended, sampleDepth, sampleHeight);
  $(button.id ? '#' + button.id : '#quick .cuts [aria-pressed=true]')?.focus({ preventScroll: true });
};
function notice(message, retry = false) {
  $('#data-state').textContent = message;
  $('#load-note').hidden = !message;
  $('#retry').hidden = !retry;
}
function useRelease({ parks: venues, rank }) {
  validateSnapshot(rank);
  const first = !parks;
  parks = venues;
  snapshot = rank;
  $('#quick').innerHTML = opening(parks, snapshot, extended, sampleDepth, sampleHeight);
  if (first) {
    if (!restoreExample()) {
      restore();
      loadVisit();
    }
    setFields();
    if (!$('#family-form').checkValidity()) {
      state = defaults();
      setFields();
    }
  }
  if (!$('#family-form').checkValidity()) return;
  recalculate(first && requestPark ? requestPark : state.park);
  if (trying && first) {
    const winners = timedRows(comparison.byAI, state);
    const fromQuick = new URLSearchParams(location.search).get('sample') === 'long';
    const next = splitVote(comparison)?.near[0];
    recalculate(
      fromQuick && winners.some((w) => w.id === next?.id && w.trip.rideCount === winners[0].trip.rideCount)
        ? next.id
        : winners[0].id,
    );
  }
  if (
    first &&
    [
      '#family',
      '#one-more',
      '#live',
      '#wishes',
      '#planning',
      '#course',
      '#sources',
      '#comparison',
      '#memory',
      '#our-read',
      '#quick',
      '#alias-proof',
    ].includes(location.hash)
  )
    $(location.hash).scrollIntoView();
}

async function loadData() {
  if ($('#refresh').disabled) return;
  $('#refresh').disabled = true;
  try {
    await refreshRelease({ parks, snapshot, notice, useRelease });
  } finally {
    $('#refresh').disabled = false;
  }
}

// The page always starts from the bundled, validated release. No spinner lock.
useRelease(JSON.parse($('#release').textContent));
board = connectBoard({
  get: () => ({ parks, snapshot, state, comparison, broad, trying }),
  manual: (id) => openJourney(id, 'planning'),
  applyStop: (id, draft, feed) => {
    if (!$('#family-form').checkValidity() || trying) return;
    if (!state.date) $('#date').value = state.date = feed.date;
    state.drafts[id] = draft;
    if (feed.parks[id]?.open) state.live = feed;
    else delete state.live;
    $('#include-unknown').checked = false;
    $('#unanimous').checked = false;
    recalculate(id);
  },
  onChange: (feed, park, action) => {
    if (feed && (trying || (state.date && state.date !== feed.date))) return;
    if (feed) {
      if (!state.date) $('#date').value = state.date = feed.date;
      state.live = feed;
    } else delete state.live;
    if (!$('#family-form').checkValidity()) return;
    if (action === 'switch' || action === 'course') {
      order = 'time';
      $('#unanimous').checked = false;
      document
        .querySelectorAll('[data-mode]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === order)));
    }
    if (park) setFilter('all');
    recalculate(park || state.park);
    if (park) {
      location.hash = 'course';
      $('#course').scrollIntoView();
    }
  },
});
$('#retry').onclick = $('#refresh').onclick = loadData;
window.addEventListener('online', () => {
  if (!$('#retry').hidden) loadData();
});
loadData();
