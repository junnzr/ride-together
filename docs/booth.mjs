import { dayPlan, saveDay } from './day-pass.mjs';
import { planSpares, spareMarkup, useSpare } from './spares.mjs';
import { transferCourse } from './booking.mjs';
import { closurePreview, recordMeasurement, savedTicket, storage } from './crossing.mjs';
import { alternative, revisit } from './rehearsal.mjs';
import { depths, punchStrip, answerDeck } from './punches.mjs';
import {
  cover,
  half,
  intro,
  board,
  familyText,
  flipText,
  slip,
  noMatch,
  resultTitle,
  evidenceFor,
  receipt,
} from './counter.mjs';
import {
  joinTickets,
  sampleFamily,
  readHalf,
  halfHash,
  parkLabel,
  wishFor,
  packTicket,
  validFamily,
  ticketKey,
} from './halves.mjs';
import { nextSheet } from './next-ticket.mjs';
import { sourceLine } from './sources.mjs';
import { icon } from './ui.mjs';
import { refreshRelease } from './load-release.mjs';

const $ = (s) => document.querySelector(s);
let simulation = null,
  choiceFromCm = false;
let { parks, rank } = JSON.parse($('#release').textContent);
let family = { ...sampleFamily },
  example = true,
  face = false,
  choices = [null, null],
  pair,
  done = [],
  stored;
const form = $('#family-form');
function tell(message = '') {
  const el = $('#message');
  el.textContent = message;
  el.hidden = !message;
}
function say(message) {
  $('#announce').textContent = message;
}
function focus(el) {
  if (!el) return;
  if (!el.matches('button,input,a,summary')) el.tabIndex = -1;
  el.focus({ preventScroll: true });
}
function top() {
  window.scrollTo({ top: 0, behavior: 'instant' });
  focus($('#intro h1'));
}
function refreshSaved() {
  stored = savedTicket(parks, rank);
  const key = $('#my-ticket');
  key.hidden = !stored;
  key.textContent = stored
    ? '내 표 · ' +
      (stored.change
        ? '새 소식'
        : stored.changed
          ? '다시 계산'
          : stored.done.length + '/' + stored.pair.pick.items.length)
    : '';
}
function currentSaved() {
  return !!(pair?.pick && stored && !stored.changed && stored.key === ticketKey(pair));
}
function save() {
  try {
    localStorage.setItem(
      storage,
      JSON.stringify({ ...packTicket(pair, done), measurement: recordMeasurement(pair, rank.week) }),
    );
    refreshSaved();
    return currentSaved();
  } catch {
    return false;
  }
}
function showSave() {
  if (!$('#keep')) return;
  const kept = currentSaved();
  $('#keep').innerHTML =
    icon('ticket') + (kept ? '저장한 표 지우기' : stored ? '내 표로 교체' : '이 기기에 저장');
}
function faceMode() {
  const press = $('.press');
  if (!press) return;
  press.classList.toggle('facing', face);
  $('#rotate').setAttribute('aria-pressed', String(face));
  $('#rotate').innerHTML = flipText(face);
}
function resetHash() {
  if (location.hash.startsWith('#half=')) history.replaceState(null, '', location.pathname + location.search);
}
function loadBoard(preselect = [null, null]) {
  pair = null;
  simulation = null;
  $('#new-week').hidden = true;
  $('#cm-teaser').hidden = !!preselect.some(Boolean);
  done = [];
  choices = preselect;
  face = false;
  document.body.classList.remove('show-ticket', 'cheer');
  $('#intro').innerHTML = intro;
  $('#family-key').innerHTML = familyText(family, example);
  $('#booth').innerHTML = board();
  $('#story').replaceChildren();
  $('#again').hidden = true;
  $('#rotate').hidden = false;
  $('#example').hidden = !!preselect.some(Boolean);
  $('#data').hidden = false;
  tell();
  faceMode();
  const ready = choices.findIndex(Boolean);
  if (ready !== -1) {
    foldHalf(ready);
    tell('반쪽 표가 왔어요. 남은 쪽에서 한 가지를 골라 보세요.');
  }
}
function foldHalf(side) {
  $('#cm-teaser').hidden = true;
  $('.stub-' + side).innerHTML = half(side, choices[side]);
  $('.stub-' + side).classList.add('shut');
  $('#example').hidden = true;
  say((side ? '어른' : '아이') + ' 표를 접었어요. 이제 ' + (side ? '아이' : '어른') + ' 차례예요.');
}
function ticket() {
  const full = pair.pick && pair.items.every((i) => done.includes(i.ride.id));
  document.body.classList.toggle('cheer', !!full);
  $('#intro').innerHTML = resultTitle(pair, done);
  $('#booth').innerHTML = pair.pick ? slip(pair, done, rank, face) : noMatch(pair);
  showSave();
}
let cardIndex = 0,
  depth = 3;
function setDepth(value) {
  depth = value;
  const section = $('#punch-strip');
  const next = document.createElement('div');
  next.innerHTML = punchStrip(pair, rank, depth, cardIndex);
  const holes = section.querySelectorAll('.tear-dots i');
  const dots = next.querySelectorAll('.tear-dots i');
  if (!dots.length || dots.length !== holes.length) {
    section.replaceChildren(...next.childNodes);
    return;
  }
  dots.forEach((d, i) => (holes[i].className = d.className));
  section.querySelector('.tear-legend b').innerHTML = next.querySelector('.tear-legend b').innerHTML;
  section.querySelector('.reader').textContent = next.querySelector('.reader').textContent;
  section
    .querySelectorAll('[data-reach]')
    .forEach((b, i) => b.setAttribute('aria-pressed', String(depths[i] === depth)));
}
function reveal(jump = true) {
  cardIndex = 0;
  simulation = null;
  $('#cm-teaser').hidden = true;
  $('#new-week').hidden = true;
  depth = 3;
  const before = pair?.pick && ticketKey(pair);
  pair = joinTickets(parks, rank, family, choices);
  if (!pair) return;
  if (!pair.pick || before !== ticketKey(pair)) done = currentSaved() ? [...stored.done] : [];
  document.body.classList.add('show-ticket');
  $('#family-key').innerHTML = familyText(family, example);
  $('#again').hidden = false;
  $('#rotate').hidden = true;
  $('#example').hidden = true;
  $('#data').hidden = !!pair.pick;
  ticket();
  $('#story').innerHTML = evidenceFor(pair, rank);
  // Paint the actual ticket first. Discard a stale preview after a redraw.
  const slot = $('#growth-preview');
  if (slot)
    requestAnimationFrame(() =>
      setTimeout(() => {
        if (!slot.isConnected) return;
        slot.innerHTML = nextSheet(pair, parks, rank);
        const spare = planSpares(pair, rank);
        const area = $('#spare-slot');
        if (spare && area)
          area.innerHTML =
            '<div class="day-file"><button type="button" data-own-day>내 일정과 운휴 대안 저장</button><p>인터넷 없이 열 수 있는 HTML 파일이에요.</p><p role="status" hidden class="day-response"></p></div>';
        if (spare?.chosen && area)
          area.innerHTML +=
            '<details class="spare-toggle"><summary>한 공원에서 두 기구 모두 바꿔 탈 곳 찾기</summary>' +
            spareMarkup(spare) +
            '</details>';
      }, 0),
    );
  tell();
  say(
    pair.pick
      ? parkLabel(pair.pick) + ' · ' + pair.pick.items.map((i) => i.from + ' ' + i.title).join(', ')
      : '한 공원에서 두 가지를 찾지 못했어요.',
  );
  if (jump) top();
}
function selectChoice(button, keyboard = false) {
  const { side, choice } = button.dataset;
  if (choices[side] || pair || !wishFor(choice)) return;
  choices[side] = choice;
  tell();
  if (choices.every(Boolean)) {
    resetHash();
    reveal();
  } else {
    foldHalf(Number(side));
    if (keyboard) focus($('[data-side="' + (1 - Number(side)) + '"]'));
  }
}
// Two real fingers can release in either order. Only redraw the folded half,
// so the other finger keeps its original target. A vertical swipe can cancel.
const pointers = new Map();
$('#booth').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-choice]');
  if (b && e.pointerType === 'touch') pointers.set(e.pointerId, b);
});
$('#booth').addEventListener('pointercancel', (e) => pointers.delete(e.pointerId));
$('#booth').addEventListener('pointerup', (e) => {
  const b = pointers.get(e.pointerId);
  pointers.delete(e.pointerId);
  if (b && b.contains(document.elementFromPoint(e.clientX, e.clientY))) {
    e.preventDefault();
    selectChoice(b);
  }
});
async function invite() {
  const hash = halfHash(choices);
  if (!hash) return;
  const u = new URL('./', location.href);
  u.hash = hash;
  const text = '우리, 어디로 갈까? 남은 반쪽을 골라 줘!';
  try {
    if (navigator.share) await navigator.share({ title: '같이타 · 반쪽 표', text, url: u.href });
    else {
      await navigator.clipboard.writeText(u.href);
      tell('반쪽 표 링크를 복사했어요. 상대방에게 붙여넣어 주세요.');
    }
  } catch (e) {
    if (e.name === 'AbortError') return;
    tell('이 링크를 복사해서 보내 주세요. ');
    const field = document.createElement('input');
    field.readOnly = true;
    field.value = u.href;
    field.setAttribute('aria-label', '반쪽 표 링크');
    $('#message').append(field);
    field.select();
  }
}
function openCourse() {
  // The ticket planner has its own draft and never overwrites a family's existing plan.
  if (!transferCourse(pair, done, 'plan.html')) {
    tell('이 브라우저에서는 표를 넘길 수 없어요. ');
    const a = document.createElement('a');
    a.href = 'plan.html#family';
    a.textContent = '가족 조건 직접 입력하기';
    $('#message').append(a);
  }
}

$('#booth').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { choice, undo, invite: send, fix, stamp } = b.dataset;
  if (choice) return selectChoice(b, e.detail === 0);
  if (undo != null) {
    choices[undo] = null;
    resetHash();
    loadBoard();
    focus($('[data-side="' + undo + '"]'));
    return;
  }
  if (send != null) return invite();
  if (fix) {
    choices[b.dataset.for] = fix;
    reveal();
    return;
  }
  if (stamp != null) {
    const id = pair.items[stamp].ride.id;
    const had = done.includes(id);
    done = had ? done.filter((x) => x !== id) : [...done, id];
    const kept = currentSaved();
    const ok = kept && save();
    ticket();
    const btn = $('[data-stamp="' + stamp + '"]');
    focus(btn);
    if (!had) btn.classList.add('punched');
    say((had ? '도장을 지웠어요. ' : '도장을 찍었어요. ') + $('.prompt').textContent);
    tell(
      kept
        ? ok
          ? ''
          : '저장하지 못했어요. 창을 닫으면 새 도장이 사라져요.'
        : done.length
          ? '도장을 다음에도 보려면 이 기기에 표를 저장하세요.'
          : '',
    );
    return;
  }
  if (b.id === 'keep') {
    if (currentSaved()) {
      try {
        localStorage.removeItem(storage);
        refreshSaved();
        tell('이 기기에서 저장한 표를 지웠어요.');
      } catch {
        tell('저장한 표를 지우지 못했어요.');
      }
    } else
      tell(
        save()
          ? '이 기기에 표 한 장을 저장했어요. 다음에 ‘내 표’를 열면 도장이 남아 있어요.'
          : '저장 공간을 쓸 수 없어요. 두 장 인쇄로 간직해 주세요.',
      );
    showSave();
  }
  if (b.id === 'straight') {
    face = false;
    ticket();
    focus($('[data-stamp="0"]'));
  }
  if (b.id === 'course') openCourse();
  if (b.id === 'print-ticket') window.print();
  if (b.id === 'back-pair') restart();
});
function reviewCard(next) {
  const deck = answerDeck(pair.votes);
  const r = deck[next];
  if (!r) return;
  cardIndex = next;
  const input = $('#look-at');
  if (input) {
    input.value = String(cardIndex);
    input.setAttribute(
      'aria-valuetext',
      cardIndex +
        1 +
        '번 답변 · ' +
        r.week +
        ' 측정 주 · ' +
        (Number.isFinite(r.earliest) ? r.earliest + '번째 공원에서 만나요' : '한곳에서 못 만나요'),
    );
    $('.tear-paper').style.setProperty('--spot', cardIndex);
  }
  $('#journey-panel').innerHTML = receipt(
    pair,
    rank,
    depth >= r.earliest && Number.isFinite(r.earliest),
    cardIndex,
  );
}
$('#story').addEventListener('input', (e) => {
  if (e.target.id === 'look-at') reviewCard(Number(e.target.value));
});
$('#story').onclick = (e) => {
  const target = e.target.closest('button');
  const id = target?.id;
  if (target?.hasAttribute('data-own-day'))
    return saveDay(dayPlan(planSpares(pair, rank)), target.closest('.day-file'));
  if (target?.hasAttribute('data-spare')) return useSpare(target, planSpares(pair, rank), 'plan.html');
  if (target?.dataset.drop != null) {
    const where = $('#re-route');
    const active = target.getAttribute('aria-pressed') !== 'true';
    for (const b of document.querySelectorAll('[data-drop]'))
      b.setAttribute('aria-pressed', String(b === target && active));
    const item = pair.pick.items[Number(target.dataset.drop)];
    simulation = active ? closurePreview(parks, rank, pair, item.ride.id) : null;
    where.hidden = !simulation;
    where.innerHTML = simulation ? alternative(simulation, pair, rank, item) : '';
    if (simulation) where.scrollIntoView({ block: 'nearest' });
    return;
  }
  if (target?.hasAttribute('data-reset-pair')) return restart();
  if (target?.hasAttribute('data-alt-course') && simulation?.pick) {
    if (!transferCourse(simulation, [], 'plan.html')) {
      const route = $('#re-route');
      if (!route.querySelector('.fallback-course'))
        route.insertAdjacentHTML(
          'beforeend',
          '<p class="fallback-course">코스를 옮기지 못했어요. <a href="plan.html#family">가족 조건 직접 입력하기</a></p>',
        );
    }
    return;
  }
  if (target?.dataset.reach != null) {
    setDepth(depths[Number(target.dataset.reach)]);
    reviewCard(cardIndex);
    return;
  }
  if (target?.dataset.card != null) {
    const label = target.getAttribute('aria-label');
    reviewCard(Number(target.dataset.card));
    focus($('#journey-panel [aria-label="' + label + '"]'));
    $('#journey-panel').scrollIntoView({ block: 'nearest' });
    return;
  }
  if (!['extend', 'fold'].includes(id)) return;
  const rankOfPark = answerDeck(pair.votes)[cardIndex].earliest;
  setDepth(id === 'extend' ? depths.find((d) => d >= rankOfPark) : 3);
  reviewCard(cardIndex);
  focus($('#journey-panel .station') || $('#extend'));
  $('#journey-panel').scrollIntoView({ block: 'nearest' });
};
function restart() {
  resetHash();
  loadBoard();
  top();
}
$('#again').onclick = restart;
$('#rotate').onclick = () => {
  face = !face;
  faceMode();
};
$('#family-key').onclick = () => {
  form.elements.height.value = family.height;
  form.elements.age.value = family.age;
  $('#settings').showModal();
  form.elements.height.select();
};
$('#dismiss').onclick = () => $('#settings').close();
$('#settings').addEventListener('close', () => {
  choiceFromCm = false;
  $('#pair-label').hidden = true;
  if (location.hash === '#my-pair') history.replaceState(null, '', location.pathname + location.search);
});
form.onsubmit = (e) => {
  e.preventDefault();
  const value = { height: form.elements.height.valueAsNumber, age: form.elements.age.valueAsNumber };
  if (!validFamily(value)) return;
  family = value;
  example = false;
  const acceptPair = choiceFromCm;
  $('#settings').close();
  if (acceptPair) {
    choices = ['coaster', 'car'];
    face = false;
    resetHash();
    reveal();
    return;
  }
  $('#family-key').innerHTML = familyText(family, false);
  if (pair) reveal();
};
$('#sample').onclick = () => {
  choices = ['coaster', 'car'];
  resetHash();
  reveal();
};
$('#my-ticket').onclick = () => {
  refreshSaved();
  if (!stored) return;
  const s = stored;
  family = { height: s.height, age: s.age };
  example = false;
  choices = s.choices;
  pair = s.pair;
  done = [...s.done];
  face = false;
  resetHash();
  reveal();
  if (s.change) {
    $('#new-week').innerHTML = revisit(s.change, pair, rank);
    $('#new-week').hidden = false;
  }
  if (s.changed) tell('공원이나 코스가 바뀌어 다시 계산했어요. 이전 도장은 새 시설로 옮기지 않았어요.');
};
function notice(message, retry = false) {
  $('#network span').textContent = message;
  $('#network').hidden = !message || (!retry && message.startsWith('새 자료'));
  $('#retry').hidden = !retry;
}
async function reload() {
  if ($('#retry').disabled) return;
  $('#retry').disabled = true;
  try {
    await refreshRelease({
      parks,
      snapshot: rank,
      notice,
      useRelease: (update) => {
        if (!update.rank.weeks?.length) throw Error('empty');
        parks = update.parks;
        rank = update.rank;
        $('#main-source').innerHTML = sourceLine(rank);
        // A release can arrive during selection. Rebuild the dated example too.
        const template = document.createElement('template');
        template.innerHTML = cover(rank, parks);
        $('#cm-teaser').innerHTML = template.content.querySelector('#cm-teaser').innerHTML;
        $('#example-proof').innerHTML = template.content.querySelector('#example-proof').innerHTML;
        refreshSaved();
        if (pair) {
          reveal(false);
          tell('새 측정 자료로 표를 다시 계산했어요.');
        }
      },
    });
  } finally {
    $('#retry').disabled = false;
  }
}
$('#retry').onclick = reload;
addEventListener('online', () => {
  if (!$('#retry').hidden) reload();
});
function openPair() {
  if (location.hash === '#my-saved') {
    history.replaceState(null, '', location.pathname + location.search);
    refreshSaved();
    if (stored) $('#my-ticket').click();
    else tell('이 기기에 저장한 표가 없어요. 그림 두 개를 골라 새 표를 만들어 보세요.');
    return;
  }
  if (location.hash !== '#my-pair' || $('#settings').open) return;
  choiceFromCm = true;
  $('#pair-label').hidden = false;
  $('#family-key').click();
}
openPair();
addEventListener('hashchange', () => {
  openPair();
  if (location.hash.startsWith('#half=')) loadBoard(readHalf(location.hash));
});
addEventListener('pageshow', () => {
  refreshSaved();
  showSave();
});
addEventListener('storage', () => {
  refreshSaved();
  showSave();
});
refreshSaved();
if (location.hash.startsWith('#half=')) loadBoard(readHalf(location.hash));
reload();
