import {
  makeShow,
  controls,
  passView,
  forecast,
  lightbox,
  changeLight,
  thread,
  centimetres,
  lightPaper,
  omissionText,
} from './tear.mjs';
import { stubs } from './pinholes.mjs';
import { ruler, readMark, startingMark } from './ruler.mjs';
import { rememberMark } from './remember-mark.mjs';
import { methods, routePanel } from './door.mjs';
import { familyEditor } from './edit-family.mjs';
import { transferCourse } from './booking.mjs';
import { dayPlan, saveDay } from './day-pass.mjs';
import { installPocket } from './pocket.mjs';
import { refreshRelease } from './load-release.mjs';
import { parkLabel } from './halves.mjs';

const q = (s) => document.querySelector(s);
const main = q('#cm-main');
const machine = q('#ticket-machine');
const route = q('#itinerary');
const answer = q('#r-answer');
const voice = q('#t-voice');
const local = JSON.parse(q('#release').textContent);
let { parks, rank } = local;
let mark = startingMark;
let tape = ruler(parks, rank, mark);
let show = makeShow(tape, mark);
let custom = false;
let finalPark = false;
let torn = -1;
let protect = !!show.row.pick;
let off = -1;
let pattern = 0;
let drag = null;
let pending = null;
let printing = false;
let folding = null;
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const focus = (selector) => q(selector)?.focus({ preventScroll: true });
const go = (el) => el.scrollIntoView({ block: 'start', behavior: 'instant' });

function inform(msg = '', bring = false) {
  const el = q('#r-notice');
  el.textContent = msg;
  el.hidden = !msg;
  if (msg && bring) el.scrollIntoView({ block: 'nearest' });
  return el;
}
const memory = rememberMark(() => ({ rank, tape, mark, row: show.row, parks }), inform);
const active = () => ({
  plan: dayPlan(show.row.result, protect, off),
  choices: mark.choices,
  sample: false,
  closed: false,
});
const pocket = installPocket(() => ({ parks, rank }), active);

function itinerary(selector, open = false) {
  const expanded = route.querySelector('.day-why')?.open;
  route.innerHTML = routePanel(show.row, mark, parks, rank, protect, off);
  if (expanded && q('#itinerary .day-why')) q('#itinerary .day-why').open = true;
  if (selector) focus('#itinerary ' + selector);
  if (open) go(route);
}

// Carry a torn side into the itinerary only if that exact park and ride
// are selected. Different parks never inherit a simulated outage silently.
function matchPlan() {
  protect = !!show.row.pick;
  off = -1;
  const { report } = show;
  const viewing = finalPark ? report?.chosen : report?.opening;
  const plan = active().plan;
  if (torn >= 0 && plan && viewing?.pick.id === plan.option.pick.id)
    off = stubs(viewing, mark.choices)[torn].index;
}

function redraw(selector, turn = false) {
  machine.innerHTML = passView(show, finalPark, torn);
  if (selector) focus(selector);
  const face = q('.printed-park h2');
  if (face) voice.textContent = face.textContent + '. ' + q('#t-say').textContent;
  if (turn && motion())
    q('.tear-slip')?.animate(
      [
        { transform: 'translateY(-7px) rotate(-2deg)', opacity: 0.42 },
        { transform: 'translateY(2px) rotate(.6deg)' },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 290, easing: 'ease-out' },
    );
  matchPlan();
  itinerary();
}

function change(next, back = false, selector = '') {
  if (!readMark(JSON.stringify(next))) return;
  if (next.age !== mark.age || next.choices.join() !== mark.choices.join()) tape = ruler(parks, rank, next);
  mark = next;
  show = makeShow(tape, mark);
  finalPark = false;
  torn = -1;
  folding?.cancel();
  folding = null;
  inform();
  q('#t-controls').innerHTML = controls(mark, custom);
  q('#t-forecast').innerHTML = forecast(show);
  q('#light').innerHTML = lightbox(show);
  q('#t-cross').innerHTML = centimetres(show, parks);
  q('#light-print').innerHTML = lightPaper(show);
  redraw(selector, true);
  if (selector && !document.activeElement?.matches(selector)) focus('#t-controls [data-edit-family]');
  memory.updateSaved();
  voice.textContent =
    mark.height +
    'cm. ' +
    (show.row.pick
      ? '대안이 있는 공원 ' + parkLabel(show.row.pick)
      : show.row.pair.pick
        ? '두 쪽 모두 대안이 있는 공원이 없어요.'
        : '두 종류를 함께 탈 곳이 없어요.');
  if (back) go(q('#tear-box'));
}
const edit = familyEditor(
  () => show.row,
  (family, choices) => {
    custom = true;
    change({ ...family, choices }, true, '.edit-t');
  },
);

function tear(i, distance = 0) {
  if (!show.report) return;
  torn = torn === i ? -1 : i;
  const selector = '[data-strip="' + i + '"]';
  redraw(selector);
  const paper = q(selector + ' .paper-tab');
  if (!motion() || !paper) return;
  const tilt = i ? 8 : -8;
  const frames =
    torn === i
      ? [
          {
            transform: `translateY(${distance}px) rotate(${tilt / 3}deg)`,
            opacity: 1,
            visibility: 'visible',
          },
          {
            transform: `translateY(42%) rotate(${tilt}deg)`,
            opacity: 1,
            visibility: 'visible',
            offset: 0.55,
          },
          { transform: `translateY(111%) rotate(${tilt * 1.6}deg)`, opacity: 0, visibility: 'visible' },
        ]
      : [
          { transform: `translateY(24%) rotate(${tilt / 3}deg)`, opacity: 0.2 },
          { transform: 'translateY(-2%)', opacity: 1 },
          { transform: 'none', opacity: 1 },
        ];
  paper.animate(frames, { duration: torn === i ? 335 : 235, easing: 'ease-out' });
}

// The pull handle accepts vertical pulls. The whole stub accepts taps.
// Ordinary scrolling remains available over the rest of the phone.
machine.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-strip]');
  if (!el || drag || !e.isPrimary || e.button !== 0 || el.getAttribute('aria-pressed') === 'true') return;
  if (e.pointerType === 'touch' && !e.target.closest('.grip')) return;
  drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, dy: 0 };
  el.setPointerCapture(e.pointerId);
});
machine.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dy = e.clientY - drag.y;
  if (Math.abs(e.clientX - drag.x) > 65 && dy < 12) return endDrag(e);
  drag.dy = Math.max(0, Math.min(dy, 110));
  if (motion()) {
    const direction = drag.el.dataset.strip === '1' ? 1 : -1;
    drag.el.querySelector('.paper-tab').style.transform =
      `translateY(${drag.dy}px) rotate(${(direction * drag.dy) / 16}deg)`;
  }
  drag.el.classList.toggle('pulled', drag.dy >= 32);
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { el, dy, id, y } = drag;
  drag = null;
  if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
  el.classList.remove('pulled');
  el.querySelector('.paper-tab').style.transform = '';
  if (e.type === 'pointerup' && (dy >= 32 || e.clientY - y >= 32)) {
    // Replacing the old button makes the ensuing native click harmless.
    tear(Number(el.dataset.strip), dy);
  }
  applyPending();
}
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
  machine.addEventListener(name, endDrag);

function openAnswer(i, move = 0) {
  const html = thread(show, i, parks);
  if (!html) return;
  pattern = i;
  answer.innerHTML = html;
  if (!answer.open) answer.showModal();
  if (move) focus('[data-browse="' + move + '"]');
  answer.scrollTop = 0;
}
function project(layer) {
  for (const tab of main.querySelectorAll('[data-layer]'))
    tab.setAttribute('aria-pressed', String(tab.dataset.layer === layer));
  q('#light-window').innerHTML = changeLight(show, layer);
}
function fold() {
  const a = q('#two-films');
  if (folding || !a) return;
  const reveal = () => {
    folding = null;
    if (!a.isConnected) return;
    a.hidden = true;
    q('#after-fold').hidden = false;
    project('both');
    focus('[data-layer="both"]');
    q('#after-fold').scrollIntoView({ block: 'nearest' });
  };
  if (!motion()) return reveal();
  const [left, right] = a.querySelectorAll('.film-half');
  a.classList.add('is-folding');
  const delta = (right.getBoundingClientRect().left - left.getBoundingClientRect().left) / 2;
  const slide = (el, distance) =>
    el.animate(
      [
        { transform: 'none' },
        { transform: `translateX(${distance}px) rotate(${distance > 0 ? -3 : 3}deg)`, offset: 0.74 },
        { transform: `translateX(${distance}px)` },
      ],
      { duration: 680, easing: 'ease-in-out', fill: 'forwards' },
    );
  const l = slide(left, delta),
    r = slide(right, -delta);
  folding = {
    cancel: () => {
      l.cancel();
      r.cancel();
    },
  };
  Promise.all([l.finished, r.finished]).then(
    () => {
      l.cancel();
      r.cancel();
      a.classList.remove('is-folding');
      reveal();
    },
    () => {},
  );
}
function resetLayers() {
  q('#after-fold').hidden = true;
  q('#two-films').hidden = false;
  focus('[data-fold]');
}

main.addEventListener('click', (e) => {
  if (e.target.closest('[data-plan]')) {
    e.preventDefault();
    matchPlan();
    return itinerary('#plan-title', true);
  }
  if (e.composedPath().includes(q('#field-dialog')) || e.composedPath().includes(q('#cm-editor'))) return;
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if ('close' in d) return b.closest('dialog').close();
  if ('editFamily' in d) return edit();
  if ('cm' in d)
    return change({ ...mark, height: mark.height + Number(d.cm) }, false, '[data-cm="' + d.cm + '"]');
  if ('height' in d)
    return change({ ...mark, height: Number(d.height) }, true, '#t-controls [data-edit-family]');
  if ('pair' in d) {
    custom = true;
    return change({ ...mark, choices: d.pair.split('-') }, true, '.edit-t');
  }
  if ('strip' in d) return tear(Number(d.strip));
  if ('recommend' in d || 'openFirst' in d) {
    finalPark = 'recommend' in d && !!show.report?.chosen;
    redraw(finalPark ? '[data-open-first]' : '[data-recommend]', true);
    if (machine.getBoundingClientRect().top < 0) go(machine);
    return;
  }
  if ('pattern' in d) return openAnswer(Number(d.pattern));
  if ('browse' in d) {
    const len = show.row.pair.votes.rows.length;
    const move = Number(d.browse);
    return openAnswer((len + pattern + move) % len, move);
  }
  if ('omit' in d) {
    for (const tab of main.querySelectorAll('[data-omit]'))
      tab.setAttribute('aria-pressed', String(tab === b));
    q('#week-result').innerHTML = omissionText(show, Number(d.omit));
    return;
  }
  if ('lightHeight' in d) {
    const h = Number(d.lightHeight);
    const stage = !q('#after-fold')?.hidden && q('[data-layer][aria-pressed="true"]')?.dataset.layer;
    change({ ...mark, height: h });
    if (!show.report) {
      go(q('#tear-box'));
      focus('.edit-t');
      return;
    }
    if (stage) {
      if (q('#two-films')) q('#two-films').hidden = true;
      q('#after-fold').hidden = false;
      project(stage);
    }
    focus('[data-light-height="' + h + '"]');
    q('.light-table')?.scrollIntoView({ block: 'nearest' });
    return;
  }
  if ('fold' in d) return fold();
  if ('unfold' in d) return resetLayers();
  if ('layer' in d) return project(d.layer);
  if ('sendLight' in d) return shareExample(true);
  if ('printLamp' in d) {
    if (!window.print) return inform('인쇄 기능이 없어요. 아래의 접어 보는 예시 PDF를 열어 보세요.', true);
    return window.print();
  }
  const saved = memory.get();
  if ('saveMark' in d) return memory.confirmMark(false);
  if ('forget' in d && saved) return memory.confirmMark(true);
  if ('restore' in d && saved) {
    custom = true;
    change({ age: saved.age, height: saved.height, choices: saved.choices }, true, '.edit-t');
    if (saved.result?.week < rank.week) q('#r-change').scrollIntoView({ block: 'center' });
    return;
  }
  if (!route.contains(b)) return;
  if (d.mode || 'seeBackup' in d) {
    protect = d.mode !== 'base';
    off = -1;
    return itinerary('[data-mode="' + (protect ? 'backup' : 'base') + '"]');
  }
  if ('off' in d) {
    const i = Number(d.off);
    off = off === i ? -1 : i;
    return itinerary('[data-off="' + i + '"]');
  }
  if ('dayRoute' in d) {
    const plan = active().plan;
    if (!plan?.current) return;
    if (!transferCourse({ state: show.row.result.state, pick: plan.current }, [], '../plan.html')) {
      const response = route.querySelector('.day-response');
      response.hidden = false;
      response.textContent = '이 탭에서 일정을 옮길 수 없어요. 접는 표를 저장해 보세요.';
    }
  }
  if ('saveDay' in d) saveDay(active().plan, route, false);
});

q('#t-send').onclick = () => shareExample(false);
async function shareExample(light) {
  // Always share the public example, even from a saved child's result.
  const url = new URL('./', location.href);
  if (light) url.hash = 'light';
  const title = light ? '같이타 · 겹쳐 보는 별표' : '같이타 · 표 사기 전에 한쪽씩 뜯어 보세요';
  const text = light
    ? '같은 AI 답변에 비행과 자동차 대안이 둘 다 있을까? 두 장을 겹쳐서 별이 몇 개 남는지 맞혀 봐요.'
    : '아이와 약속한 두 가지, 한 대가 쉬어도 다 탈 수 있을까? 표 한쪽을 뜯어 봐요.';
  try {
    if (navigator.share) await navigator.share({ title, text, url: url.href });
    else {
      await navigator.clipboard.writeText(url.href);
      inform('120cm 예시 주소를 복사했어요. 아이 정보는 들어 있지 않아요.', true);
    }
  } catch (err) {
    if (err.name === 'AbortError') return;
    const box = inform('이 주소를 복사하면 아이 정보 없이 120cm 예시가 열려요. ', true);
    const input = document.createElement('input');
    input.value = url.href;
    input.readOnly = true;
    input.setAttribute('aria-label', '공유할 예시 주소');
    box.append(input);
    input.select();
  }
}

const net = q('#r-network');
const again = net.querySelector('button');
const check = q('#r-retry');
function replaceEdition(update) {
  // Recompute before switching. Hold an incoming release during physical
  // interaction, printing and open dialogs so each cohort remains intact.
  if (drag || printing || q('dialog[open]')) {
    pending = update;
    return;
  }
  const next = ruler(update.parks, update.rank, mark);
  if (!next.at(mark.height)?.total) throw Error('empty');
  parks = update.parks;
  rank = update.rank;
  tape = next;
  pending = null;
  change(mark);
  q('#t-methods').innerHTML = methods(rank, parks);
  pocket.refresh();
  q('#r-fresh').textContent = rank.week + ' 시작 주까지';
  inform('새로 배포된 측정 자료로 표를 다시 만들었어요. 아이 조건은 그대로예요.');
}
function applyPending() {
  if (pending) replaceEdition(pending);
}
for (const dialog of main.querySelectorAll('dialog')) dialog.addEventListener('close', applyPending);
addEventListener('beforeprint', () => {
  printing = true;
});
addEventListener('afterprint', () => {
  printing = false;
  applyPending();
});
async function reload() {
  if (check.disabled) return;
  again.disabled = check.disabled = true;
  try {
    await refreshRelease({
      parks,
      snapshot: rank,
      base: '../',
      useRelease: replaceEdition,
      notice(msg, retry = false) {
        const waiting = msg.startsWith('새 자료');
        net.hidden = !msg || waiting;
        net.querySelector('span').textContent = msg;
        again.hidden = !retry;
        q('#r-fresh').textContent = waiting
          ? '저장 자료로 계산 중'
          : retry
            ? '저장 자료 사용 중'
            : msg
              ? '응답 지연'
              : pending
                ? '닫으면 새 자료 반영'
                : rank.week + ' 시작 주까지';
        q('#r-last').textContent =
          msg || '공원과 주간 답변을 확인했어요. ' + new Date().toLocaleTimeString('ko-KR');
      },
    });
  } finally {
    again.disabled = check.disabled = false;
  }
}
again.onclick = check.onclick = reload;
window.addEventListener('online', () => {
  if (!again.hidden) reload();
});
reload();
