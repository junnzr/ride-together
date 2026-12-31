import { wishFor, validFamily } from './halves.mjs';

export function familyEditor(get, onChoose) {
  const q = (s) => document.querySelector(s),
    editor = q('#cm-editor'),
    form = q('#real-family'),
    status = q('#family-status');
  let picks = [];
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
    const current = get();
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
    onChoose(family, [...picks]);
  });
  return edit;
}
