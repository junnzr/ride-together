import { customView } from './own.mjs';
import { installPocket } from './pocket.mjs';
import { dayMarkup, dayPlan, saveDay, readDayLink, dayLink } from './day-pass.mjs';
import { attribution, metric } from './sources.mjs';
import { planSpares, spareMarkup, useSpare } from './spares.mjs';
import { crossing, savedTicket, limits, countAt } from './crossing.mjs';
import { rescue, experimentMain, condition, destination, dotSheet, trail } from './centimetre.mjs';
import { transferCourse } from './booking.mjs';
import { refreshRelease } from './load-release.mjs';
const one = (s) => document.querySelector(s);
let { parks, rank } = JSON.parse(one('#release').textContent);
let model = crossing(parks, rank),
  selected = 1,
  level = 0,
  protect = false,
  off = -1;
let plans = model?.pairs.map((pair) => planSpares(pair, rank));
let result = plans?.[selected];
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
  const state = readDayLink(location.hash);
  if (!state || !model) return;
  level = state.level;
  protect = state.protect;
  off = state.off;
  choose(state.selected, false);
}
function rememberExample() {
  try {
    history.replaceState(null, '', dayLink(selected, level, protect, off));
  } catch {
    note('이 창에서 비교 주소를 바꾸지 못했어요. 화면에서 계속 비교하세요.');
  }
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
  if (changeUrl) off = -1;
  selected = i;
  for (const b of scene.querySelectorAll('[data-scenario]'))
    b.setAttribute('aria-pressed', String(+b.dataset.scenario === selected));
  // Keep the reading limit when switching so the family can compare like for like.
  one('#cm-condition').innerHTML = condition(i, model);
  one('#cm-place').innerHTML = destination(model, i);
  result = plans[i];
  one('#cm-hold').innerHTML = rescue(model, selected);
  one('#cm-spares').innerHTML = spareMarkup(result);
  paintDay();
  setDepth(level);
  note();
  if (changeUrl) rememberExample();
}
function paintDay(focus) {
  const area = one('#cm-day');
  area.innerHTML = dayMarkup(result, model.pairs[selected].choices, protect, off);
  // Each case keeps its denominator and original week. Only the condition
  // changes. The answer trail below is explicitly the two-rides baseline.
  const context = one('#cm-context');
  context.textContent = protect
    ? '첫 추천에서 운휴 대안까지 찾은 답변 수'
    : '첫 추천에서 두 기구를 다 탈 수 있는 답변 수';
  scene.querySelectorAll('.under-case').forEach((slot, i) => {
    const votes = protect && plans[i] ? plans[i].votes : model.pairs[i].votes;
    slot.innerHTML = metric(rank, countAt(votes, 1) + '/' + votes.total + '개');
  });
  if (focus) area.querySelector(focus)?.focus({ preventScroll: true });
}
scene.addEventListener('click', (event) => {
  const b = event.target.closest('button');
  if (!b || !model) return;
  if (b.dataset.mode || b.hasAttribute('data-off')) {
    const mode = b.dataset.mode;
    if (mode) {
      protect = mode === 'backup';
      off = -1;
    } else {
      const i = Number(b.dataset.off);
      off = off === i ? -1 : i;
    }
    paintDay(mode ? '[data-mode="' + mode + '"]' : '[data-off="' + b.dataset.off + '"]');
    rememberExample();
    return;
  }
  if (b.hasAttribute('data-save-day')) return saveDay(dayPlan(result, protect, off), one('#cm-day'), true);
  if (b.hasAttribute('data-day-route')) {
    const plan = dayPlan(result, protect, off);
    if (!plan?.current) return;
    if (!transferCourse({ state: result.state, pick: plan.current }, [], '../plan.html')) {
      const msg = one('#cm-day .day-response');
      msg.hidden = false;
      msg.textContent = '이 탭에서 저장할 수 없어요. 일정표를 내려받아 보세요.';
    }
    return;
  }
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
  u.hash = own.publicLink() || dayLink(selected, level, protect, off);
  note();
  try {
    if (navigator.share)
      await navigator.share({
        url: u.href,
        title: '같이타 · 한 대가 쉬어도 두 기구를 탈 수 있을까?',
        text: own.publicLink()
          ? '119cm도 121cm도 아닌 120cm에서만 두 대안이 겹치는 이유를 볼까요?'
          : '롤러코스터와 자동차, 한 대가 쉬어도 한곳에서 탈 수 있을까요?',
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
one('#cm-profile').addEventListener('click', (event) => {
  if (!event.target.closest('a[href="#cm-choices"]')) return;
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

const activeData = () => ({ parks, rank });
const own = customView(
  activeData,
  () => ({
    family: model?.pairs[selected].state.children[0] ?? { height: 120, age: 5 },
    choices: model?.pairs[selected].choices ?? ['coaster', 'car'],
  }),
  (previous = false) => {
    if (previous) {
      rememberExample();
      return;
    }
    level = 0;
    protect = false;
    choose(1);
  },
  note,
);
const pocket = installPocket(
  activeData,
  () =>
    own.where() || {
      plan: dayPlan(result, protect, off),
      choices: model?.pairs[selected].choices,
      sample: true,
      closed: selected === 2,
    },
);
const retry = net.querySelector('button'),
  check = one('#cm-check'),
  state = one('#cm-data-state'),
  last = one('#cm-last');
async function reload() {
  if (retry.disabled) return;
  retry.disabled = check.disabled = true;
  const start = performance.now();
  try {
    await refreshRelease({
      parks,
      snapshot: rank,
      base: '../',
      notice: (msg, again = false) => {
        const loading = msg && !again && msg.startsWith('새 자료');
        net.hidden = !msg || loading;
        state.textContent = loading
          ? '저장 자료로 계산 중'
          : again
            ? '저장 자료 사용 중'
            : msg
              ? '응답 지연'
              : rank.week.slice(5, 7) + '월 ' + rank.week.slice(8) + '일 시작 주까지';
        last.textContent =
          msg ||
          '이 기기에서 ' +
            new Date().toLocaleTimeString('ko-KR') +
            '에 공원과 주간 답변을 확인했어요. 응답 시간 ' +
            ((performance.now() - start) / 1000).toFixed(2) +
            '초';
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
        plans = model.pairs.map((pair) => planSpares(pair, rank));
        result = plans[selected];
        // Indices can refer to different rides in a later edition.
        off = -1;
        paintDay();
        if (readDayLink(location.hash)) rememberExample();
        one('#cm-snapshot').innerHTML = attribution(rank);
        own.refresh();
        pocket.refresh();
        displaySaved();
        openRoster();
        note('새 측정 주를 포함해 세 경우를 모두 다시 계산했어요.');
      },
    });
  } finally {
    retry.disabled = check.disabled = false;
  }
}
retry.onclick = check.onclick = reload;
addEventListener('online', () => {
  if (!retry.hidden) reload();
});
reload();
