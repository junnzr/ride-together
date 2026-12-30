import { planSpares, spareMarkup, useSpare } from './spares.mjs';
import { crossing, exampleHash, readExample, savedTicket, limits } from './crossing.mjs';
import { experimentMain, condition, destination, dotSheet, trail } from './centimetre.mjs';
import { transferCourse } from './booking.mjs';
import { refreshRelease } from './load-release.mjs';
const one = (s) => document.querySelector(s);
let { parks, rank } = JSON.parse(one('#release').textContent);
let model = crossing(parks, rank),
  selected = 1,
  level = 0;
const scene = one('#cm-scene'),
  message = one('#cm-notice'),
  net = one('#cm-net');
function note(text = '') {
  message.textContent = text;
  message.hidden = !text;
}
function displaySaved() {
  const a = one('#cm-mine'),
    saved = savedTicket(parks, rank);
  a.hidden = !saved;
  a.textContent = saved ? (saved.change ? '내 표 · 새 측정 결과 보기' : '저장한 내 표 보기') : '';
}
function applyBookmark() {
  const state = readExample(location.hash);
  if (!state || !model) return;
  level = state.level;
  choose(state.selected, false);
}
function rememberExample() {
  history.replaceState(null, '', exampleHash(selected, level));
}
function setDepth(i) {
  if (!model || !Object.hasOwn(limits, i)) return;
  level = i;
  for (const button of scene.querySelectorAll('[data-limit]'))
    button.setAttribute('aria-pressed', String(+button.dataset.limit === level));
  one('#cm-dots').innerHTML = dotSheet(model, selected, limits[level]);
}
function choose(i, changeUrl = true) {
  if (!model || !Object.hasOwn(model.pairs, i)) return;
  selected = i;
  for (const b of scene.querySelectorAll('[data-scenario]'))
    b.setAttribute('aria-pressed', String(+b.dataset.scenario === selected));
  // Keep the reading limit when switching so the family can compare like for like.
  one('#cm-condition').innerHTML = condition(i, model);
  one('#cm-place').innerHTML = destination(model, i);
  one('#cm-spares').innerHTML = spareMarkup(planSpares(model.pairs[i], rank));
  setDepth(level);
  note();
  if (changeUrl) rememberExample();
}
scene.addEventListener('click', (event) => {
  const b = event.target.closest('button');
  if (!b || !model) return;
  if (b.dataset.scenario !== undefined) return choose(Number(b.dataset.scenario));
  if (b.dataset.limit !== undefined) {
    setDepth(Number(b.dataset.limit));
    rememberExample();
    return;
  }
  if (b.hasAttribute('data-answer')) {
    const n = +b.dataset.answer;
    if (!Number.isInteger(n) || !model.pairs[0].votes.rows[n]) return;
    for (const dot of scene.querySelectorAll('.cm-dot')) dot.removeAttribute('aria-current');
    b.setAttribute('aria-current', 'true');
    one('#cm-trace').innerHTML = trail(model, n);
    const title = one('#cm-trace h2');
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: 'center' });
  }
  if (b.hasAttribute('data-spare'))
    return useSpare(b, planSpares(model.pairs[selected], rank), '../plan.html');
  if (b.hasAttribute('data-take-course')) {
    if (!transferCourse(model.pairs[selected], [], '../plan.html')) {
      note('코스를 옮기려면 이 탭에 저장할 수 있어야 해요. ');
      const a = document.createElement('a');
      a.textContent = '가족 조건 직접 입력하기';
      a.href = '../plan.html#family';
      message.append(a);
      message.scrollIntoView({ block: 'center' });
    }
  }
});
one('#cm-share').onclick = async () => {
  // Share only one of the three public examples, never a child's measurements.
  const u = new URL('./', location.href);
  u.hash = exampleHash(selected, level);
  note();
  try {
    if (navigator.share)
      await navigator.share({
        url: u.href,
        title: '같이타 · 1cm가 바꾼 놀이공원',
        text: '롤러코스터와 자동차, 첫 추천만 봐도 둘 다 탈 수 있을까?',
      });
    else {
      await navigator.clipboard.writeText(u.href);
      note('비교 링크를 복사했어요. 가족에게 보내 보세요.');
    }
  } catch (e) {
    if (e.name === 'AbortError') return;
    note('아래 비교 링크를 복사하세요.');
    const field = document.createElement('input');
    field.value = u.href;
    field.readOnly = true;
    field.setAttribute('aria-label', '비교 링크');
    message.append(field);
    field.select();
  }
};
function openRoster() {
  if (location.hash === '#cm-choices' && one('#cm-choices')) one('#cm-choices').open = true;
}
// Reopening the list must also work if the user closed the disclosure while
// the URL still pointed to it (no second hashchange is fired).
one('a[href="#cm-choices"]').addEventListener('click', () => {
  const roster = one('#cm-choices');
  if (roster) roster.open = true;
});
openRoster();
addEventListener('hashchange', openRoster);
addEventListener('hashchange', applyBookmark);
applyBookmark();
displaySaved();
addEventListener('pageshow', displaySaved);
addEventListener('storage', displaySaved);

const retry = net.querySelector('button');
async function reload() {
  if (retry.disabled) return;
  retry.disabled = true;
  try {
    await refreshRelease({
      parks,
      snapshot: rank,
      base: '../',
      notice: (msg, again = false) => {
        net.hidden = !msg || (!again && msg.startsWith('새 자료'));
        retry.hidden = !again;
        net.querySelector('span').textContent = msg;
      },
      useRelease: (update) => {
        const fresh = crossing(update.parks, update.rank);
        if (!fresh) throw Error('empty');
        const html = experimentMain(fresh, selected, limits[level]);
        parks = update.parks;
        rank = update.rank;
        model = fresh;
        scene.innerHTML = html;
        displaySaved();
        openRoster();
        note('새 측정 주를 포함해 세 경우를 모두 다시 계산했어요.');
      },
    });
  } finally {
    retry.disabled = false;
  }
}
retry.onclick = reload;
addEventListener('online', () => {
  if (!retry.hidden) reload();
});
reload();
