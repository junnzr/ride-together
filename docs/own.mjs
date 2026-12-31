import { oneCentimetre, holdMarkup } from './hold-one.mjs';
import { sideBySide, patternsAt, activeComparison, overlapChoice, windowEvidence } from './window.mjs';
import { dayPlan, saveDay, readDayLink } from './day-pass.mjs';
import { transferCourse } from './booking.mjs';
import { wishFor, validFamily } from './halves.mjs';

export function publicWindowLink(view) {
  if (!view?.special || view.index < 0 || view.index > 2 || ![-1, 0, 1].includes(view.off)) return '';
  return (
    '#only120' +
    (view.index === 0 ? '-below' : view.index === 2 ? '-above' : '') +
    (view.protect ? '' : '~base') +
    (view.off === -1 ? '' : '~off' + view.off)
  );
}
export function readWindowLink(hash) {
  const match = /^#only120(-below|-above)?(~base)?(?:~off(0|1))?$/.exec(hash);
  if (!match) return null;
  return {
    index: match[1] === '-below' ? 0 : match[1] === '-above' ? 2 : 1,
    protect: !match[2],
    off: match[3] === undefined ? -1 : Number(match[3]),
  };
}

export function customView(get, defaultState, restore, notify) {
  const q = (s) => document.querySelector(s),
    app = q('#cm-main'),
    area = q('#cm-custom'),
    common = q('#cm-scene');
  const header = q('#cm-profile'),
    sample = header.innerHTML;
  const start = q('#cm-start'),
    magic = q('#cm-magic'),
    share = q('#cm-share'),
    editor = q('#cm-editor'),
    form = q('#real-family'),
    status = q('#family-status');
  let state = null,
    picks = [],
    results = new Map(),
    evidence,
    prior;
  const replace = (hash) => {
    try {
      history.replaceState(null, '', hash);
    } catch {
      notify('이 창에서는 주소를 바꿀 수 없어요. 비교는 그대로 할 수 있어요.');
    }
  };
  const top = () => app.scrollIntoView({ block: 'start', behavior: 'instant' });
  function reset() {
    state = null;
    prior = null;
    area.replaceChildren();
    area.hidden = true;
    common.hidden = false;
    header.innerHTML = sample;
    start.setAttribute('aria-pressed', 'true');
    magic.setAttribute('aria-pressed', 'false');
    share.hidden = false;
  }
  function summary() {
    if (!state) return null;
    const here = state.scenes[state.index];
    return {
      plan: dayPlan(here.result, state.protect, state.off),
      choices: here.choices,
      sample: state.special,
      closed: false,
    };
  }
  function show(focus, scroll = false, change = true) {
    const { parks, rank } = get();
    const data = state.scenes[state.index];
    const family = data.family;
    function at(f) {
      const key = f.age + '-' + f.height;
      if (!results.has(key)) {
        if (results.size >= 5) results.delete(results.keys().next().value);
        results.set(key, patternsAt(parks, rank, f));
      }
      return results.get(key);
    }
    const all = at(family);
    const hold = holdMarkup(oneCentimetre(rank, family, at), data.choices);
    if (state.special && !evidence) evidence = windowEvidence(parks, rank);
    const content = activeComparison({ ...state, selected: state.index, rank, evidence, all, hold });
    const undo = prior
      ? '<div class="back-to-pair"><button type="button" data-previous-pair>↶ 이전 조합 보기 · ' +
        prior.choices.map((c) => wishFor(c).title).join(' + ') +
        '</button></div>'
      : '';
    area.innerHTML = undo + content;
    area.hidden = false;
    common.hidden = true;
    header.textContent = '만 ' + family.age + '세 · ' + family.height + 'cm · 보호자 한 명';
    start.setAttribute('aria-pressed', 'false');
    magic.setAttribute('aria-pressed', String(state.special));
    share.hidden = !state.special;
    if (change) replace(publicWindowLink(state) || '#family-comparison');
    if (scroll) top();
    if (focus) area.querySelector(focus)?.focus({ preventScroll: true });
    notify();
  }
  function select(family, choices, special, options = {}, change = true, scroll = true) {
    const { parks, rank } = get();
    const scenes = sideBySide(parks, rank, family, choices);
    prior = null;
    if (!scenes.length) return;
    state = {
      family,
      choices,
      special,
      scenes,
      index: scenes.findIndex((s) => s.family.height === family.height),
      protect: special,
      off: -1,
      ...options,
    };
    if (!scenes[state.index]) state.index = 0;
    if (!summary()?.plan) state.off = -1;
    show(null, scroll, change);
  }
  function openWindow(options = {}, change = true, scroll = true) {
    select({ age: 5, height: 120 }, overlapChoice, true, options, change, scroll);
  }
  function fromUrl(first = false) {
    const params = readWindowLink(location.hash);
    if (params) openWindow(params, false, !first);
    else if (state && readDayLink(location.hash)) reset();
    else if (first && location.hash === '#family-comparison')
      notify('직접 입력한 키와 그림은 주소에 저장하지 않아요. ‘키·그림 바꾸기’로 다시 선택하세요.');
  }
  function syncPicks() {
    for (const b of form.querySelectorAll('[data-kind]')) {
      const index = picks.indexOf(b.dataset.kind);
      b.setAttribute('aria-pressed', String(index >= 0));
      b.dataset.index = index >= 0 ? String(index + 1) : '';
    }
    status.textContent =
      picks.length === 2
        ? '고른 그림 · ' + picks.map((x) => wishFor(x).title).join(' + ')
        : '그림을 ' + (2 - picks.length) + '개 더 골라 주세요.';
  }
  function edit() {
    const current = state?.scenes[state.index] || defaultState();
    form.elements.stature.value = current.family.height;
    form.elements.years.value = current.family.age;
    picks = [...current.choices];
    syncPicks();
    editor.showModal();
  }
  form.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-dismiss')) editor.close();
    const id = b.dataset.kind;
    if (!id || !wishFor(id)) return;
    if (picks.includes(id)) picks = picks.filter((v) => v !== id);
    else {
      if (picks.length === 2) picks.shift();
      picks.push(id);
    }
    syncPicks();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const height = form.elements.stature,
      age = form.elements.years;
    const family = { height: height.valueAsNumber, age: age.valueAsNumber };
    if (!height.validity.valid || !age.validity.valid || !validFamily(family)) {
      const bad = !height.validity.valid ? height : age;
      status.textContent =
        bad === height
          ? '키는 40~220cm 사이의 정수로 입력하세요.'
          : '만 나이는 0~17세 사이의 정수로 입력하세요.';
      bad.focus();
      return;
    }
    if (picks.length !== 2) {
      syncPicks();
      form.querySelector('[data-kind]').focus();
      return;
    }
    editor.close();
    select(family, [...picks], false);
  });
  app.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-edit-family')) return edit();
    if (b.hasAttribute('data-previous-pair') && prior) {
      const old = prior;
      prior = null;
      if (!old.custom) {
        reset();
        restore(true);
        top();
        return;
      }
      return select(old.family, old.choices, old.special, {
        index: old.index,
        protect: old.protect,
        off: old.off,
      });
    }
    if (b.dataset.tryPair) {
      const before = state?.scenes[state.index] || defaultState();
      const old = {
        custom: !!state,
        family: state?.family,
        choices: before.choices,
        special: state?.special,
        index: state?.index,
        protect: state?.protect,
        off: state?.off,
      };
      const ids = b.dataset.tryPair.split('-');
      if (ids.length !== 2 || ids[0] === ids[1] || !ids.every(wishFor)) return;
      const { parks, rank } = get(),
        family = before.family;
      const scenes = sideBySide(parks, rank, family, ids);
      const index = scenes.findIndex((s) => s.family.height === family.height);
      if (index === -1 || !scenes[index].result?.chosen) return;
      state = { family, choices: ids, scenes, index, protect: true, off: -1, special: false };
      prior = old;
      return show(null, true);
    }
    if (b.hasAttribute('data-see-backup'))
      return b.closest('section').querySelector('[data-mode="backup"]').click();
    if (b === start) {
      if (state) {
        reset();
        restore();
        top();
      }
      return;
    }
    if (b === magic || b.hasAttribute('data-window-open')) return openWindow();
    if (!area.contains(b) || !state) return;
    const { mode, off, cmHeight, pair } = b.dataset;
    if (mode) {
      state.protect = mode === 'backup';
      state.off = -1;
      return show('[data-mode="' + mode + '"]');
    }
    if (off !== undefined) {
      state.off = state.off === Number(off) ? -1 : Number(off);
      return show('[data-off="' + off + '"]');
    }
    if (cmHeight !== undefined) {
      state.index = Number(cmHeight);
      state.off = -1;
      return show('[data-cm-height="' + cmHeight + '"]');
    }
    if (pair) {
      const here = state.scenes[state.index].family;
      const choices = pair.split('-');
      if (choices.length === 2 && choices.every(wishFor))
        select(here, choices, false, { protect: state.protect });
      return;
    }
    const { plan, sample } = summary();
    if (!plan) return;
    if (b.hasAttribute('data-save-day')) return saveDay(plan, area, sample);
    if (b.hasAttribute('data-day-route') && plan.current) {
      if (!transferCourse({ state: plan.result.state, pick: plan.current }, [], '../plan.html')) {
        const msg = area.querySelector('.day-response');
        msg.hidden = false;
        msg.textContent = '일정을 이 탭에 옮기지 못했어요. 접는 표로 저장할 수 있어요.';
      }
    }
  });
  addEventListener('hashchange', () => fromUrl(false));
  fromUrl(true);
  return {
    where: summary,
    publicLink: () => publicWindowLink(state),
    refresh() {
      results.clear();
      evidence = null;
      if (state)
        select(
          state.family,
          state.choices,
          state.special,
          { index: state.index, protect: state.protect },
          true,
          false,
        );
    },
  };
}
