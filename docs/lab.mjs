import { exampleState } from './turn.mjs';
import { scoreboard, heightReport } from './story.mjs';
const $ = (s) => document.querySelector(s);
const { parks, rank } = JSON.parse($('#release').textContent);
const controls = ['#lab-height', '#lab-family', '#lab-slot', '#lab-end'].map($);
function show() {
  const [height, family, slot, end] = controls;
  const cm = Number(height.value);
  $('#chart-height').value = height.value;
  $('#try-plan').disabled = $('.ruler-adjust').hidden = !end.validity.valid;
  $('#lab-cm').textContent = cm + 'cm';
  if (!end.validity.valid) {
    $('#match').textContent = '퇴장 시각을 오전 10시 이후로 정해 주세요.';
    $('#atlas').hidden = true;
    return;
  }
  const state = exampleState(cm, +family.value[0], +family.value[1], parseInt(slot.value), end.value);
  $('#match').innerHTML = scoreboard(parks, rank, state);
  $('#atlas').hidden = false;
  $('#atlas').innerHTML = heightReport(parks, rank, state);
}
for (const c of controls) c.addEventListener('input', show);
$('#match').onclick = (e) => {
  const button = e.target.closest('[data-exit]');
  if (!button) return;
  $('#lab-end').value = button.dataset.exit;
  show();
  $('#match').focus({ preventScroll: true });
};
$('#lab-reset').onclick = () => {
  controls.forEach((c, i) => (c.value = ['105', '11', '20분', '17:30'][i]));
  show();
};
$('#send-story').onclick = async () => {
  const url = new URL('./', location.href).href;
  const msg = $('#sent-story');
  try {
    if (navigator.share) await navigator.share({ title: document.title, url });
    else {
      await navigator.clipboard.writeText(url);
      msg.textContent = '105cm 예시 링크를 복사했어요.';
    }
  } catch (err) {
    if (err.name !== 'AbortError') msg.textContent = '이 예시 주소를 공유해 주세요. ' + url;
  }
};

$('#chart-height').oninput = (e) => {
  $('#lab-height').value = e.target.value;
  show();
};
$('#try-plan').onclick = () => {
  const [height, family, slot, end] = controls;
  if (!end.validity.valid) return;
  try {
    sessionStorage.setItem(
      'ride-together-example',
      JSON.stringify([+height.value, family.value, parseInt(slot.value), end.value]),
    );
    location.assign('../plan.html?example=1#comparison');
  } catch {
    $('#try-info').textContent = '예시를 옮길 수 없어요. 플래너에서 직접 조건을 골라 주세요.';
  }
};

$('#atlas').onclick = (e) => {
  const b = e.target.closest('[data-cm]');
  if (!b) return;
  const height = b.dataset.cm;
  $('#lab-height').value = height;
  show();
  $('[data-cm="' + height + '"]')?.focus({ preventScroll: true });
};

// Keep both controls in sync even if the user is ready before the module loads.
for (const field of [...controls, $('#chart-height')]) field.disabled = false;
