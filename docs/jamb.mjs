// A phone held beside two pencil marks becomes a movable ticket window.
// There is no camera, estimated child height or sensor access. A 5 cm check
// can set the tick spacing for the current viewport, never the admission rule.
import { brand, esc, icon } from './ui.mjs';
import { metric, resultSources } from './sources.mjs';
import { wishFor, brandOf, parkLabel } from './halves.mjs';
import { countLabel, nameLink, rabbit } from './ferris.mjs';

export const examplePitch = 46;
export const basePosition = (h) => Math.min(5, 220 - h);
export const markAt = (base, k) => base + basePosition(base) - k;
export const allowedPitch = (p) => Number.isFinite(p) && p >= 24 && p <= 69;
// Count responses whose single first eligible park really changed. Answers
// with ties or no qualifying park are deliberately not called transfers.
export function moved(before, after) {
  if (!before?.pick || !after?.pick || before.pick.id === after.pick.id) return 0;
  const a = before.result.votes.rows,
    b = after.result.votes.rows;
  return a.reduce((sum, r, i) => {
    const v = b[i];
    if (v?.week !== r.week || v.count !== r.count || v.positions.some((n, k) => n !== r.positions[k]))
      throw Error('Different answers');
    return (
      sum +
      (r.winners.length === 1 &&
      v.winners.length === 1 &&
      r.winners[0].pick.id === before.pick.id &&
      v.winners[0].pick.id === after.pick.id
        ? r.count
        : 0)
    );
  }, 0);
}
function strip(base, h) {
  const slots = Array.from({ length: 6 }, (_, i) => markAt(base, i));
  return slots
    .map(
      (
        n,
        i,
      ) => `<button type="button" class="wall-line" data-mark="${n}" aria-pressed="${n === h}" style="--ordinal:${i}">
   <span>${n}<small>cm</small></span> ${n === base ? '<b>기준</b>' : ''}</button>`,
    )
    .join('');
}
function stub(base, stop, rank) {
  const before = base.pick,
    now = stop.pick;
  const shift = stop.family.height - base.family.height;
  const count = moved(base, stop);
  const label = now ? nameLink(now) : stop.pair.pick ? '대안 부족' : '후보 없음';
  const mark = shift === 0 ? '기준 눈금' : shift > 0 ? shift + 'cm 더 크면' : -shift + 'cm 더 작으면';
  const direction = before ? brand(brandOf(before), parkLabel(before)) : '기존 대안 없음';
  const verdict =
    now && stop.count
      ? metric(rank, countLabel(stop.count) + '표') + ' / ' + metric(rank, stop.total + '개 답변')
      : now
        ? '코스로 선택'
        : stop.pair.pick
          ? '두 기구는 가능'
          : '조건을 바꿔 보세요.';
  const action = count
    ? `${direction}에서 이곳으로<br>${metric(rank, count + '개 답변')}의 표가 옮겨왔어요.`
    : shift && before && now && before.id === now.id
      ? '공원이 그대로예요.'
      : shift
        ? '바뀐 기구를 확인해 보세요.'
        : '왼쪽 눈금을 눌러 보세요.';
  return `<p>${mark}</p><h3>${label}</h3><div>${verdict}</div><p class="moved-votes">${action}</p>`;
}
const doorGuide = `<div class="beside">
<svg viewBox="0 0 130 102" fill="none" aria-hidden="true" stroke="#173b34" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
 <path d="M13 3h33v94H13M33 4v92" fill="#f4c487"/>
 <path d="M19 16v13m5 34v22M19 76v12m6-77v8" stroke="#bd8257"/>
 <rect x="47" y="9" width="48" height="85" rx="8" fill="#fff8e3"/>
 <path d="M54 17h34v67H54Z" fill="#bdecd3"/>
 <path d="M68 89h6M72 21h-5m9 0h1"/>
 <path d="M17 41h29m-23 24h23" stroke="#b03f19" stroke-width="3"/>
 <path d="M54 41h28M54 65h23M54 29h6M54 53h6M54 77h6"/>
 <circle cx="73" cy="41" r="7" fill="#ffd361"/>
 <path d="m109 88-10-8-11-15-18-21q-3-7 5-6l15 13q3-6 10-1 5-5 10 1 7-2 10 7l6 20" fill="#ffcab3"/>
 <path d="m90 51 5 5m5-6 5 4m5-3 3 3"/>
</svg><div><b>문틀에 두 줄을 그었나요?</b>
<p>화면 왼쪽을 문틀에 맞대세요. 아래 선은 지난 키에 맞추고 위 선을 따라 짚어요.</p></div></div>`;
const promptLine = '<p class="thin-note">실제 탑승은 현장 기준을 따라요. 소수점은 반올림하지 마세요.</p>';
const heading = `<header><h2 id="wall-title">문틀 매표소</h2><button type="button" data-close>닫기</button></header>`;
const rulerSize = () =>
  [devicePixelRatio, window.visualViewport?.scale || 1, screen.width, screen.height, innerWidth].join('/');
const rulerNote = '화면 왼쪽 기준선을 지난 키에 대고, 오늘 키에 해당하는 눈금을 짚으세요.';
export function installJamb(dialog, select) {
  let basis,
    at,
    rank,
    selected,
    ratio,
    view,
    draft,
    touch,
    dragged = false;
  const q = (s) => dialog.querySelector(s);
  const calibrated = () => ratio && view === rulerSize();
  function keepVisible() {
    const region = q('.jamb-body');
    if (!region) return;
    if (region.getBoundingClientRect().bottom > window.innerHeight)
      region.scrollIntoView({ block: 'center' });
  }
  function print() {
    const ok = calibrated();
    const highest = basis.family.height === 220;
    const pitch = ok ? ratio : examplePitch;
    dialog.innerHTML = `${heading}
    <p class="wall-message">${ok ? rulerNote : highest ? '왼쪽에서 키를 짚어 보세요.' : '왼쪽에서 1cm 위 눈금을 짚어 보세요.'}</p>
    <div class="wall-adjust"><span>${ok ? '5cm에 맞춘 눈금' : '체험 눈금 · 실제 크기와 달라요'}</span><button type="button" data-set-scale>${ok ? '간격 다시 맞추기' : '자로 5cm 맞추기'}</button></div>
    <div class="jamb-body" style="--pitch:${pitch}px">
    <div class="edge-ruler" role="group" aria-label="문틀에 대는 키 눈금">${strip(basis.family.height, selected)}</div>
    <div class="wall-ride">
      ${rabbit}
      <div class="wall-stub" aria-live="polite" aria-atomic="true">${stub(basis, at(selected), rank)}</div>
    </div></div>
    <p class="wall-family">만 ${basis.family.age}세 · ${basis.choices.map((c) => esc(wishFor(c).title)).join(' + ')} · 보호자 한 명</p>
    ${resultSources(rank, undefined, 'inline-source')}
    <button type="button" id="wall-use">${selected}cm로 일정 보기 ${icon('arrow')}</button>
    ${promptLine}${doorGuide}`;
    dialog.scrollTop = 0;
  }
  function move(n) {
    if (n === selected || !q('[data-mark="' + n + '"]')) return;
    selected = n;
    for (const el of dialog.querySelectorAll('[data-mark]'))
      el.setAttribute('aria-pressed', String(Number(el.dataset.mark) === n));
    q('.wall-stub').innerHTML = stub(basis, at(n), rank);
    q('#wall-use').innerHTML = n + 'cm로 일정 보기 ' + icon('arrow');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      q('.wall-stub').animate?.([{ transform: 'translateY(-5px)' }, { transform: 'none' }], {
        duration: 190,
      });
  }
  function calibrate() {
    draft = calibrated() ? ratio : 38;
    dialog.innerHTML = `${heading}
    <p class="wall-message">실제 자 또는 종이 매표소의 5cm 선을 화면 왼쪽에 대세요. 위 선을 움직여 두 선 사이를 5cm에 맞추세요.</p>
    <div class="scale-stage" style="--length:${draft * 5}px">
     <button class="scale-top" type="button" aria-label="5cm 선 끌어서 맞추기"><span>5cm</span><b>위아래로 끌기</b></button>
     <div class="scale-bottom"><span>0</span><b>여기에 자의 0을 맞춰요</b></div>
    </div>
    <div class="scale-controls"><button type="button" data-step="-1">간격 줄이기</button><button data-step="1" type="button">간격 늘리기</button></div>
    <p class="thin-note" role="status" id="ruler-bound">이 화면에서만 간격을 유지해요. 확대하거나 돌리면 다시 맞춰요.</p>
    <button class="cal-ok" type="button" data-calibrated>5cm 확인했어요</button>
    <button type="button" data-cancel-scale>체험으로 돌아가기</button>`;
    dialog.scrollTop = 0;
  }
  function setLength(px) {
    const limit = px < 120 || px > 345;
    draft = Math.max(120, Math.min(345, Math.round(px))) / 5;
    q('.scale-stage').style.setProperty('--length', draft * 5 + 'px');
    q('#ruler-bound').textContent = limit
      ? '조절 범위를 벗어났어요. 자와 맞지 않으면 체험 눈금을 이용하세요.'
      : '자의 0과 5cm가 선에 맞는지 확인하세요.';
    q('[data-calibrated]').disabled = limit;
  }
  dialog.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if ('mark' in d && (!dragged || e.detail === 0)) move(+d.mark);
    if ('setScale' in d) calibrate();
    if ('step' in d) setLength(draft * 5 + Number(d.step));
    if ('cancelScale' in d) {
      ratio = null;
      print();
    }
    if ('calibrated' in d && allowedPitch(draft)) {
      ratio = draft;
      view = rulerSize();
      print();
      keepVisible();
    }
    if (button.id === 'wall-use') {
      dialog.close();
      select(selected);
    }
  });
  dialog.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('.scale-top,.wall-line');
    if (!handle || !e.isPrimary || e.button !== 0) return;
    dragged = false;
    touch = {
      id: e.pointerId,
      scale: handle.classList.contains('scale-top'),
      y: e.clientY,
      start: draft * 5,
    };
    handle.setPointerCapture(e.pointerId);
  });
  dialog.addEventListener('pointermove', (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    if (touch.scale) return setLength(touch.start + touch.y - e.clientY);
    const list = [...dialog.querySelectorAll('[data-mark]')];
    const distance = (el) => {
      const r = el.getBoundingClientRect();
      return Math.abs(e.clientY - r.y - r.height / 2);
    };
    const near = list.sort((a, b) => distance(a) - distance(b))[0];
    if (near) {
      dragged = true;
      move(Number(near.dataset.mark));
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    dialog.addEventListener(type, () => (touch = null));
  function check() {
    if (!ratio || calibrated()) return;
    ratio = null;
    if (dialog.open && q('.jamb-body')) print();
  }
  window.addEventListener('resize', check);
  window.visualViewport?.addEventListener('resize', check);
  return (base, tape) => {
    basis = base;
    selected = base.family.height;
    at = tape.at;
    rank = tape.rank;
    if (!calibrated()) ratio = null;
    print();
    dialog.showModal();
    keepVisible();
  };
}
