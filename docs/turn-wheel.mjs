import { squares, jumpLinks } from './vote-board.mjs';
import { receipt, readReceipt, compareReceipt } from './last-mark.mjs';
import { installJamb } from './jamb.mjs';
import {
  startingMark,
  markKey,
  readMark,
  roundTrip,
  ruler,
  difference,
  demoPair,
  samePair,
} from './ruler.mjs';
import { centre, carButtons, nameLink, weekLine } from './ferris.mjs';
import {
  profile,
  rulerLabels,
  legend,
  reason,
  reasonDialog,
  evidence,
  methods,
  routePanel,
} from './door.mjs';
import { familyEditor } from './edit-family.mjs';
import { transferCourse } from './booking.mjs';
import { dayPlan, saveDay } from './day-pass.mjs';
import { installPocket } from './pocket.mjs';
import { refreshRelease } from './load-release.mjs';
import { wishFor } from './halves.mjs';
import { esc, icon } from './ui.mjs';

const q = (s) => document.querySelector(s);
let { parks, rank } = JSON.parse(q('#release').textContent);
let mark = startingMark,
  tape = ruler(parks, rank, mark),
  row = tape.at(mark.height),
  trip = roundTrip(parks, rank);
let off = -1,
  protect = true,
  saved = null,
  pendingUpdate = null;
const main = q('#cm-main'),
  notice = q('#r-notice'),
  answer = q('#r-answer'),
  prompt = q('#r-prompt'),
  paper = q('#r-print');
const field = q('#r-height'),
  rim = q('.rim'),
  route = q('#itinerary'),
  net = q('#r-network');
const data = () => ({ parks, rank });
const active = () => ({
  plan: dayPlan(row.result, protect, off),
  choices: mark.choices,
  sample: false,
  closed: false,
});
const pocket = installPocket(data, active);

function inform(text = '', bring = false) {
  notice.textContent = text;
  notice.hidden = !text;
  if (text && bring) notice.scrollIntoView({ block: 'nearest' });
}
function backToBooth() {
  q('#ticket-office').scrollIntoView({ block: 'start', behavior: 'instant' });
}
function itinerary(focus, show = false) {
  const open = route.querySelector('.day-why')?.open;
  route.innerHTML = routePanel(row, mark, parks, rank, protect, off);
  if (open && route.querySelector('.day-why')) route.querySelector('.day-why').open = true;
  if (focus) route.querySelector(focus)?.focus({ preventScroll: true });
  if (show) route.scrollIntoView({ block: 'start' });
}
function repaint(updateTrip = true) {
  const { height } = mark;
  row = tape.at(height);
  field.value = height;
  field.setAttribute('aria-valuetext', height + 'cm');
  q('#r-plus').disabled = height >= 220;
  q('#r-minus').disabled = height <= 40;
  q('#r-profile').innerHTML = profile(mark);
  q('#r-ticks').innerHTML = rulerLabels(height);
  q('#r-reason').innerHTML = reason(row, mark, trip);
  q('#r-result').innerHTML = centre(row, rank);
  q('#r-result').classList.add('printed-result');
  q('.rim-key').innerHTML = legend(row, rank);
  const next = document.createElement('template');
  next.innerHTML = carButtons(row);
  const cars = Array.from(next.content.children);
  if (rim.children.length !== cars.length || rim.firstElementChild?.dataset.week !== cars[0]?.dataset.week) {
    rim.replaceChildren(next.content);
  } else {
    // Keep the actual nodes so a single answer can be followed as its vote flips.
    cars.forEach((child, i) => {
      const before = rim.children[i];
      if (
        before.dataset.state !== child.dataset.state &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        before
          .querySelector('svg')
          ?.animate?.(
            [
              { transform: 'translateY(-4px) rotate(-14deg)' },
              { transform: 'translateY(1px) rotate(10deg)' },
              { transform: 'none' },
            ],
            { duration: 380, delay: 5 * i, easing: 'ease-out' },
          );
      }
      for (const attr of ['aria-label', 'data-state', 'data-row', 'data-week'])
        if (before.getAttribute(attr) !== child.getAttribute(attr))
          before.setAttribute(attr, child.getAttribute(attr));
    });
  }
  q('.go-trip').innerHTML =
    (row.pick ? '일정과 대안 보기' : row.pair.pick ? '두 기구만 보기' : '다른 조건 찾기') + icon('arrow');
  off = -1;
  protect = !!row.pick;
  if (updateTrip) itinerary();
  updateSaved();
}

function adjust(value, show = true) {
  if (!Number.isInteger(value)) return;
  const height = Math.max(40, Math.min(220, value));
  if (mark.height === height) return;
  mark = { ...mark, height };
  inform();
  repaint(show);
}
function change(next, scroll = true) {
  if (!readMark(JSON.stringify(next))) return;
  if (next.age !== mark.age || mark.choices.join('/') !== next.choices.join('/'))
    tape = ruler(parks, rank, next);
  mark = next;
  inform();
  repaint();
  if (scroll) backToBooth();
}
const wall = q('#r-wall');
const bringWall = installJamb(wall, (height) => {
  adjust(height);
  itinerary('#plan-title', true);
});
q('#r-jamb').onclick = () => bringWall(row, tape);
const edit = familyEditor(
  () => ({ family: mark, choices: mark.choices }),
  (family, choices) => change({ ...family, choices }),
);
q('#r-plus').onclick = () => adjust(mark.height + 1);
q('#r-minus').onclick = () => adjust(mark.height - 1);
field.addEventListener('input', () => adjust(Number(field.value)));

// Relative dragging: one printed tick is one cm, even with the full 40–220
// accessible range. Tapping a neighbouring label selects that exact mark.
// WebKit can run the native full-range touch action after pointerup. Let
// the tape own pointer events and the native range own keyboard/AT input.
const pad = q('.tape');
let drag = null;
pad.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  e.preventDefault();
  const chosen = q('.tape-selected').getBoundingClientRect();
  const step = q('.tape-selected + span').getBoundingClientRect().width;
  drag = { id: e.pointerId, start: e.clientX, height: mark.height, step, chosen, moved: false };
  pad.setPointerCapture(e.pointerId);
});
pad.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const delta = drag.start - e.clientX;
  if (!drag.moved && Math.abs(delta) < 6) return;
  drag.moved = true;
  adjust(drag.height + Math.round(delta / drag.step), false);
});
function endDrag(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const { chosen, moved, height, step } = drag;
  drag = null;
  if (!moved && e.type === 'pointerup') {
    const x = e.clientX;
    if (x < chosen.left) adjust(height - Math.ceil((chosen.left - x) / step));
    else if (x > chosen.right) adjust(height + Math.ceil((x - chosen.right) / step));
    else edit();
  }
  if (moved) itinerary();
}
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(name, endDrag);

function readSaved() {
  try {
    saved = readReceipt(localStorage.getItem(markKey), parks);
  } catch {
    saved = null;
  }
  updateSaved();
}
const wishes = (m) => m.choices.map((c) => wishFor(c).title).join(' + ');
function updateSaved() {
  const el = q('#r-saved'),
    compare = q('#r-change');
  const qr = location.hash === '#paper';
  el.hidden = !saved && !qr;
  el.innerHTML = saved
    ? `<button type="button" data-restore>${icon('flag')} ${saved.height}cm · ${saved.result?.week < rank.week ? '새 측정 주와 비교' : '지난 눈금 열기'}</button><button data-forget type="button">지우기</button>`
    : qr
      ? '종이에서 찾은 키를 골라 보세요. <button type="button" data-edit-family>키와 그림 입력</button>'
      : '';
  compare.replaceChildren();
  if (!saved || saved.age !== mark.age || !samePair(saved.choices, mark.choices)) return;
  const then = tape.at(saved.height);
  const delta = difference(then, row);
  if (!delta) return;
  const park = (p) => (p ? nameLink(p) : '대안 없음');
  const before = `${saved.height}cm ${park(delta.before)}`;
  compare.innerHTML =
    compareReceipt(saved, then, rank) +
    (delta.shift
      ? `<p>키만 바꾸면 · ${before} → ${mark.height}cm ${park(delta.after)}</p>
    ${weekLine(rank)}`
      : '');
}
function confirmMark(removing = false) {
  const before = JSON.stringify(saved);
  prompt.innerHTML = `<div class="fold-head"><h2 id="save-title">${removing ? '저장한 눈금 지우기' : '다음에 잴 키와 비교하기'}</h2><button type="button" data-close>닫기</button></div>
  <div class="dialog-paper"><p><strong>${removing ? saved.height : mark.height}cm · 만 ${removing ? saved.age : mark.age}세 · ${esc(wishes(removing ? saved : mark))}</strong></p>
   <p>${
     removing
       ? '이 기기의 눈금만 지워요. 입장 후 사용하는 표는 그대로 남아요.'
       : '키, 만 나이, 그림 두 개와 이번 추천 결과를 이 브라우저에만 저장해요. 나중에 QR로 다시 열면 새로 잰 키나 새 측정 주의 결과와 비교할 수 있어요.'
   }</p>
   ${saved && !removing ? `<p>저장했던 ${saved.height}cm 눈금 한 개를 바꿔요.</p>` : ''}
   <button type="button" class="r-confirm" id="confirm-mark">${removing ? '이 눈금 지우기' : saved ? '새 눈금으로 바꾸기' : '이 기기에 눈금 저장'}</button>
   <p role="status" id="r-save-status"></p></div>`;
  q('#confirm-mark').onclick = () => {
    try {
      const current = readReceipt(localStorage.getItem(markKey), parks);
      if (JSON.stringify(current) !== before) {
        readSaved();
        q('#r-save-status').textContent = '다른 창에서 눈금이 바뀌었어요. 닫고 다시 확인하세요.';
        return;
      }
      const raw = removing ? null : JSON.stringify(receipt(row, rank));
      if (removing) localStorage.removeItem(markKey);
      else localStorage.setItem(markKey, raw);
      if (localStorage.getItem(markKey) !== raw) throw Error('blocked');
      readSaved();
      prompt.close();
      inform(
        removing ? '저장한 눈금을 지웠어요.' : '저장했어요. 다음에 ‘지난 눈금 열기’를 눌러 비교하세요.',
        true,
      );
    } catch {
      q('#r-save-status').textContent =
        '이 브라우저에 저장할 수 없어요. 종이 매표소를 인쇄하거나 파일로 보관하세요.';
    }
  };
  prompt.showModal();
}
q('#r-keep').onclick = () => confirmMark(false);
window.addEventListener('storage', (e) => {
  if (!e.key || e.key === markKey) readSaved();
});
window.addEventListener('pageshow', readSaved);

let selection = null;
function showRow(source, index, move = false) {
  const html = reasonDialog(source, index, parks, rank, trip);
  if (!html) return;
  selection = { source, index };
  answer.innerHTML = html;
  if (!answer.open) answer.showModal();
  if (move) answer.querySelector('[data-browse="' + move + '"]')?.focus({ preventScroll: true });
  answer.scrollTop = 0;
}
function setTab(car) {
  for (const el of rim.children) el.tabIndex = el === car ? 0 : -1;
}
rim.addEventListener('keydown', (e) => {
  const i = Array.from(rim.children).indexOf(e.target);
  const n = rim.children.length;
  const j = { ArrowLeft: i - 1, ArrowUp: i - 1, ArrowRight: i + 1, ArrowDown: i + 1, Home: 0, End: n - 1 }[
    e.key
  ];
  if (i === -1 || !Number.isInteger(j)) return;
  e.preventDefault();
  const el = rim.children[(j + n) % n];
  setTab(el);
  el.focus({ preventScroll: true });
});

async function makeSheet() {
  const capturedRank = rank,
    capturedMark = mark,
    capturedTape = tape;
  paper.innerHTML = `<div class="fold-head"><h2 id="print-title">문틀에 붙이는 종이 매표소</h2><button type="button" data-close>닫기</button></div>
  <div class="dialog-paper" id="sheet-body"><p role="status">한 장에 넣을 21개 눈금을 계산하고 있어요.</p></div>`;
  paper.showModal();
  const body = q('#sheet-body');
  const fail = () => {
    if (!body.isConnected) return;
    body.innerHTML = `<p role="status">종이 매표소를 준비하지 못했어요. 이 창을 닫고 다시 시도하거나 <a href="booth-20261227.pdf">만 5세 예시 PDF</a>를 열어 보세요.</p>`;
  };
  try {
    const { paperPreview } = await import('./sleeve.mjs');
    if (!paper.open || !body.isConnected) return;
    paperPreview(body, capturedTape.sheet(capturedMark.height), capturedRank, capturedMark);
  } catch {
    fail();
  }
}
main.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) {
    if (e.target.closest('.go-trip')) {
      e.preventDefault();
      if (row.pick) {
        protect = true;
        off = -1;
        itinerary('#plan-title', true);
      } else if (row.pair.pick) {
        protect = false;
        off = -1;
        itinerary('#plan-title', true);
      } else itinerary('#plan-title', true);
    }
    return;
  }
  const d = b.dataset;
  if ('close' in d) return b.closest('dialog').close();
  if ('editFamily' in d) return edit();
  if ('restore' in d && saved) {
    change({ age: saved.age, height: saved.height, choices: saved.choices });
    if (saved.result?.week < rank.week) q('#r-change').scrollIntoView({ block: 'center' });
    return;
  }
  if ('forget' in d && saved) return confirmMark(true);
  if ('make' in d || b.id === 'r-paper') return makeSheet();
  if ('go' in d) return adjust(Number(d.go));
  if ('demo' in d) return change({ ...startingMark, height: Number(d.demo) });
  if ('pair' in d) return change({ ...mark, choices: d.pair.split('-') });
  if ('row' in d) {
    setTab(b);
    return showRow(row, Number(d.row));
  }
  if ('explore' in d) {
    const n = demoPair(mark) && trip ? trip.rows.findIndex((r) => r.back) : -1;
    return showRow(row, Math.max(0, n));
  }
  if ('reading' in d && trip) {
    const mode = Number(d.reading);
    for (const tab of main.querySelectorAll('[data-reading]'))
      tab.setAttribute('aria-pressed', String(tab === b));
    q('#seat-body').innerHTML = squares(trip, rank, mode);
    return;
  }
  if ('square' in d && trip) {
    const mode = Number(q('[data-reading][aria-pressed="true"]').dataset.reading);
    return showRow(trip.marks[mode === 2 ? 3 : 2], Number(d.square));
  }
  if ('witness' in d && trip) return showRow(trip.marks[2], Number(d.witness));
  if ('browse' in d && selection) {
    const { source, index } = selection,
      move = Number(d.browse),
      n = source.pair.votes.rows.length;
    return showRow(source, (index + n + move) % n, move);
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
    const { plan } = active();
    if (!plan?.current) return;
    if (!transferCourse({ state: row.result.state, pick: plan.current }, [], '../plan.html')) {
      const target = route.querySelector('.day-response');
      target.hidden = false;
      target.textContent = '이 탭으로 일정을 옮길 수 없어요. 접는 표를 저장해 보세요.';
    }
  }
  if ('saveDay' in d) saveDay(active().plan, route, false);
});
q('#r-share').onclick = async () => {
  // Always publish a known example. No location.search, hash from the current
  // visit, measurements, family attributes, bookmarks or ride history.
  const url = new URL('./', location.href);
  url.hash = 'again';
  const title = '같이타 · 키로 뽑는 놀이공원';
  const text = '키만 1cm 바꾸면 놀이공원이 바뀔까요? 관람차의 노란 칸을 따라가 보세요.';
  try {
    if (navigator.share) await navigator.share({ title, url: url.href, text });
    else {
      await navigator.clipboard.writeText(url.href);
      inform('만 5세 예시 주소를 복사했어요. 입력한 조건은 들어 있지 않아요.', true);
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    inform('만 5세 예시 주소를 복사하세요. ', true);
    const copy = document.createElement('input');
    copy.value = url.href;
    copy.readOnly = true;
    copy.setAttribute('aria-label', '공유할 예시 주소');
    notice.append(copy);
    copy.select();
  }
};
function fromHash() {
  if (location.hash === '#again' && trip) {
    change({ ...startingMark, height: trip.stops[0] }, false);
    inform('만 5세 예시예요. +1cm를 눌러 관람차가 어디로 가는지 보세요.');
  }
  updateSaved();
}
window.addEventListener('hashchange', fromHash);
readSaved();
fromHash();

const retry = net.querySelector('button'),
  check = q('#r-retry');
function replaceEdition(update) {
  // Avoid changing an open comparison or an in-progress printed sheet.
  if (wall.open || answer.open || paper.open || prompt.open || drag) {
    pendingUpdate = update;
    return;
  }
  const next = ruler(update.parks, update.rank, mark);
  const proof = roundTrip(update.parks, update.rank);
  if (!next.at(mark.height)?.total) throw Error('empty');
  pendingUpdate = null;
  parks = update.parks;
  rank = update.rank;
  tape = next;
  trip = proof;
  repaint();
  q('#r-proof').innerHTML = evidence(trip, parks, rank);
  q('.r-shortcuts').innerHTML = jumpLinks(trip);
  q('#r-details').innerHTML = methods(rank, parks);
  pocket.refresh();
  q('#r-fresh').textContent = rank.week + ' 시작 주까지';
  inform('새 측정 자료로 이 눈금을 다시 계산했어요. 운휴 가정은 초기화했어요.');
}
function applyPending() {
  if (pendingUpdate) replaceEdition(pendingUpdate);
}
for (const modal of [answer, paper, prompt, wall]) modal.addEventListener('close', applyPending);
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
  pad.addEventListener(name, applyPending);

async function reload() {
  if (check.disabled) return;
  retry.disabled = check.disabled = true;
  try {
    await refreshRelease({
      parks,
      snapshot: rank,
      base: '../',
      useRelease: replaceEdition,
      notice: (msg, again = false) => {
        const loading = msg.startsWith('새 자료');
        net.hidden = !msg || loading;
        net.querySelector('span').textContent = msg;
        retry.hidden = !again;
        q('#r-fresh').textContent = loading
          ? '저장 자료로 계산 중'
          : again
            ? '저장 자료 사용 중'
            : msg
              ? '응답 지연'
              : pendingUpdate
                ? '창을 닫으면 새 자료 반영'
                : rank.week + ' 시작 주까지';
        q('#r-last').textContent =
          msg || '공원과 주간 답변을 확인했어요. ' + new Date().toLocaleTimeString('ko-KR');
      },
    });
  } finally {
    retry.disabled = check.disabled = false;
  }
}
retry.onclick = check.onclick = reload;
window.addEventListener('online', () => {
  if (!retry.hidden) reload();
});
reload();
