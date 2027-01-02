// Opt-in memory shared by the physical ruler and the tearable ticket.
import { receipt, readReceipt, compareReceipt } from './last-mark.mjs';
import { markKey, samePair, difference } from './ruler.mjs';
import { nameLink, weekLine } from './ferris.mjs';
import { wishFor } from './halves.mjs';
import { esc, icon } from './ui.mjs';

export function rememberMark(current, inform) {
  const q = (s) => document.querySelector(s);
  const prompt = q('#r-prompt');
  let saved = null;
  function readSaved() {
    const { parks } = current();
    try {
      saved = readReceipt(localStorage.getItem(markKey), parks);
    } catch {
      saved = null;
    }
    updateSaved();
  }
  const wishes = (m) => m.choices.map((c) => wishFor(c).title).join(' + ');
  function updateSaved() {
    const { rank, tape, mark, row } = current();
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
    const { rank, mark, row, parks } = current();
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
          '이 브라우저에 저장할 수 없어요. 표를 인쇄하거나 파일로 보관하세요.';
      }
    };
    prompt.showModal();
  }
  if (q('#r-keep')) q('#r-keep').onclick = () => confirmMark(false);
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key === markKey) readSaved();
  });
  window.addEventListener('pageshow', readSaved);
  readSaved();
  return { updateSaved, confirmMark, get: () => saved };
}
