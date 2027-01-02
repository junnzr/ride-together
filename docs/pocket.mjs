import { dayPlan, saveDay } from './day-pass.mjs';
import { newPass, restorePass, turnStamp, changeOff, remaining, pocketKey } from './remaining.mjs';
import { currentFeed, localDate, localTime, linkOnly, liveLabel, sourceLinks, queueCredit } from './live.mjs';
import { metric, attribution } from './sources.mjs';
import { esc, icon, brand } from './ui.mjs';
import { brandOf, parkLabel, wishFor } from './halves.mjs';
import { picture } from './fair-art.mjs';
import { rule } from './compare.mjs';

const timeText = (min) =>
  [min >= 60 ? Math.floor(min / 60) + '시간' : '', min % 60 ? (min % 60) + '분' : '']
    .filter(Boolean)
    .join(' ') || '0분';
const itemLink = (item) =>
  `<a href="${esc(item.ride.source)}" rel="noopener noreferrer" target="_blank">${esc(item.title)}${icon('link')}</a>`;
function clockAdvice(calculation, end) {
  const { steps, missing, blocked, duration, slack, complete, latest } = calculation;
  if (complete) return `<div class="pocket-clear">${icon('check')} 두 가지 약속을 모두 지켰어요!</div>`;
  if (missing || blocked)
    return `<div class="clock-alert">${blocked ? '지금 운행하지 않는 기구가 있어요. 아래에서 대안을 확인하세요.' : '같은 공원에서 한 기구를 대체할 수 없어 두 기구의 시간을 계산할 수 없어요.'}</div>`;
  if (!latest)
    return '<div class="clock-alert">예상 소요 시간이 너무 길어요. 마칠 시각을 다시 선택하세요.</div>';
  const walking = steps[0].move > 0;
  return `<div class="back-clock"><p>${esc(end)}까지 남은 기구 ${steps.length}개를 타려면</p>
   <h3><strong>${latest}</strong> 까지 ${walking ? '이동 시작' : '줄 서기'}</h3>
   <p>예상 ${timeText(duration)} · ${steps.reduce((n, s) => n + s.move, 0) ? '이동 15분 포함' : '같은 구역'}</p>
   ${slack < 0 ? `<p class="late">지금 시작하면 약 ${timeText(-slack)} 늦어요.</p>` : ''}</div>`;
}
function rows(pass, result, plan, feed, calculation) {
  return plan.option.pick.items
    .map((original, i) => {
      const item = plan.slots[i];
      const done = item && pass.done.includes(item.ride.id);
      const switched = pass.off === i;
      const row = item && feed?.rides[item.ride.id];
      const step = calculation.steps.find((s) => s.item.ride.id === item?.ride.id);
      const kind = pass.choices.map(wishFor).find((w) => w.ids.includes(original.ride.id));
      const textId = 'field-ride-' + i;
      return `<div class="field-ride${done ? ' ridden' : ''}" style="--tint:${kind.tint}">
   <div class="near-info">${picture(kind)}<div><h3 id="${textId}">${item ? itemLink(item) : esc(original.title)}</h3>
   <p>${!item ? '이 공원에 수록된 대안이 없어요.' : done ? '탑승 완료' : (step?.latest ? step.latest + '까지 줄 서기 · ' : '') + esc(item.ride.zone)}</p>
   ${switched && item ? '<p>' + esc(original.title) + ' 대신</p>' : ''}
   ${item && !done && feed.parks[pass.park].kind === 'queue' ? `<p class="feed-kind">${row ? localTime(row.at) + ' · ' : ''}${esc(liveLabel(item.ride.id, feed))}${!row || (row.open && !row.wait) ? ' · 35분 예상' : ''}</p>` : ''}
   </div></div>
   ${item && !done ? `<p class="pass-safety">${esc(rule(item.ride))}</p>` : ''}
   <div class="field-ride-actions">
   ${item ? `<button type="button" data-stamped="${i}" aria-label="${esc(item.title)} ${done ? '도장 취소' : '탔어요'}" aria-pressed="${!!done}">${done ? '✓ 탔어요 · 취소' : '탔어요'}</button>` : ''}
   ${(pass.off === -1 || pass.off === i) && changeOff(pass, result, i) ? `<button type="button" data-unavailable="${i}" aria-pressed="${switched}" aria-label="${esc(original.title)} ${switched ? '원래대로' : '운휴'}">${switched ? '원래대로' : row?.open === false ? '대안 찾기' : '오늘 쉬어요'}</button>` : ''}
   </div></div>`;
    })
    .join('');
}

export function installPocket(get, active) {
  const one = (s) => document.querySelector(s);
  // A dismissed dialog keeps unsaved progress only for the life of this page.
  // Saving on the device is an explicit and separate action.
  let pending = null,
    edited = false;
  function sameTicket(a, b) {
    return (
      !!a &&
      !!b &&
      a.park === b.park &&
      a.family.height === b.family.height &&
      a.family.age === b.family.age &&
      a.closed === b.closed &&
      a.protect === b.protect &&
      a.sample === b.sample &&
      a.choices.join('/') === b.choices.join('/') &&
      a.original.join('/') === b.original.join('/')
    );
  }
  const dialog = one('#field-dialog'),
    resume = one('#field-return');
  let pass,
    result,
    saved,
    recordError = false,
    autosave = false,
    feedData,
    network = '',
    controller,
    timer,
    overwrite = false,
    forget = false;
  function read() {
    const { parks, rank } = get();
    saved = null;
    recordError = false;
    try {
      const text = localStorage.getItem(pocketKey);
      if (text) {
        saved = restorePass(text, parks, rank);
        recordError = !saved;
      }
    } catch {}
    const resumeSource = saved || pending;
    resume.hidden = !resumeSource && !recordError;
    if (resumeSource) {
      const { pass: p } = resumeSource;
      const park = resumeSource.result.options.find((o) => o.pick.id === p.park).pick;
      resume.textContent =
        parkLabel(park) + ' · ' + p.done.length + '/2개 탑승 · 내 표 이어보기' + (saved ? '' : ' (이 창)');
    } else if (recordError) resume.textContent = '저장한 표 다시 확인';
  }
  function store() {
    const value = JSON.stringify(pass);
    try {
      localStorage.setItem(pocketKey, value);
      if (localStorage.getItem(pocketKey) !== value) throw Error('not saved');
      autosave = true;
      edited = false;
      pending = null;
      read();
      return true;
    } catch {
      autosave = false;
      return false;
    }
  }
  function draw(focus, msg = '') {
    const plan = dayPlan(result, pass.protect, pass.off, pass.park);
    const pick = plan.option.pick;
    const now = Date.now(),
      feed = currentFeed(feedData, get().parks, now);
    const reading = feed.parks[pass.park],
      linked = linkOnly(pass.park);
    const estimate = remaining(plan, pass.done, pass.end, feed, feed.clock);
    const old = pass.date !== feed.date;
    const updated = result.rank.week !== pass.week;
    const current = reading.kind === 'queue';
    const unknown = current && estimate.steps.some((s) => !feed.rides[s.item.ride.id]);
    const stale = feedData && !current && !feed.night;
    const label =
      network ||
      (linked
        ? '공원 공식 운행 안내에서 확인하세요.'
        : feed.night
          ? '오전 9시부터 밤 11시 전까지 조회할 수 있어요.'
          : current
            ? unknown
              ? '일부 기구는 운행 미확인이에요. 공원에서 확인하세요.'
              : '최근 15분 안에 받은 기구별 기록만 반영했어요.'
            : stale
              ? '최근 15분 이내의 기록이 없어요. 예상 시간으로 계산해요.'
              : '운행 여부를 확인하기 전까지는 예상 시각만 표시해요.');
    const tally = plan.votes.selected.votes;
    const html = `<div class="fold-head"><div><small>입장 후 · 이 공원 안에서만 바꿔요</small>
   <h2 id="field-heading">${brand(brandOf(pick), parkLabel(pick))} · 내 표</h2></div><button type="button" data-dismiss>닫기</button></div>
   <div class="field-inner">
   ${old ? `<p class="clock-alert">${esc(pass.date)}에 만든 표예요. 키와 운행을 다시 확인하세요. <button type="button" data-reset-day>오늘 날짜로 도장 초기화</button></p>` : ''}
   ${updated ? `<p>새 주의 측정이 반영됐어요. 먼저 정한 공원은 그대로예요.</p>` : ''}
   ${pass.closed ? '<p>에버랜드 범퍼카를 뺀 예시에서 골랐어요.</p>' : ''}
   <label class="field-finish" for="end-visit">다 타고 싶은 시각 <input id="end-visit" type="time" value="${esc(pass.end)}" required></label>
   <div id="field-calculation" role="status">${clockAdvice(estimate, pass.end)}</div>
   <div class="field-slots">${rows(pass, result, plan, feed, estimate)}</div>
   <div class="check-live"><p role="status">${esc(label)}</p>
   <div>${linked ? '' : `<button type="button" data-query ${feed.night || controller ? 'disabled' : ''}>${feedData || network ? '운행 다시 확인' : '지금 운행·대기 확인'}</button>`}
    <a href="${sourceLinks[pass.park]}" rel="noopener noreferrer" target="_blank">${linked ? '공식 운행 안내' : queueCredit}${icon('link')}</a></div>
   <p>대기시간을 알면 10분을 더하고, 모르면 기구당 35분을 잡아요. 구역을 옮기면 15분을 더해요. 한 대씩 운휴를 가정하며 식사와 입·퇴장, 줄 마감은 포함하지 않아요. 현장 안내가 우선이에요.</p></div>
   <div class="pocket-file">
   <div class="store-actions">${autosave ? `<button type="button" data-forget>${forget ? '저장한 표 삭제 확인' : '기기에서 지우기'}</button>` : `<button type="button" data-keep>${overwrite ? '이전 표 대신 저장' : '이 기기에 저장'}</button>`}
    <button type="button" data-paper>접는 표 저장</button></div>
   <p class="day-response" role="status">${esc(msg)}</p>
   <p>${autosave ? '저장한 표에 도장과 마칠 시각을 자동으로 기록해요.' : '저장하지 않으면 새로고침할 때 사라져요. 저장하면 이 기기에만 키·만 나이·기구와 도장이 남아요.'} 접는 표에는 첫 계획과 두 운휴 상황이 담겨요.</p>
   </div>
   <div class="pocket-source">${brand(brandOf(pick), parkLabel(pick))} · ${metric(result.rank, Number(tally.toFixed(2)) + '표')}${attribution(result.rank)}</div>
   </div>`;
    const scroll = dialog.scrollTop;
    dialog.innerHTML = html;
    dialog.scrollTop = scroll;
    dialog.classList.toggle('after-hours', feed.night);
    dialog.dataset.record = Object.keys(feed.rides).join(',');
    if (focus) dialog.querySelector(focus)?.focus({ preventScroll: true });
  }
  function set(next, focus, msg = '') {
    if (!next) return;
    pass = next;
    forget = false;
    overwrite = false;
    edited = true;
    if (autosave && !store()) msg = '저장되지 않았어요. 지금 표는 이 창에서 계속 사용할 수 있어요.';
    draw(focus, msg);
  }
  function show(source, restore = false) {
    if (!source) return;
    read();
    const fresh = restore ? null : newPass(source, localDate(Date.now()));
    let previous = restore ? source : null;
    if (fresh) {
      // An explicit what-if choice must still open that particular variation.
      previous = [pending, saved].find(
        (v) => sameTicket(fresh, v?.pass) && (fresh.off === -1 || fresh.off === v.pass.off),
      );
    }
    if (previous) {
      pass = { ...previous.pass, done: [...previous.pass.done] };
      result = previous.result;
      autosave = !!saved && JSON.stringify(pass) === JSON.stringify(saved.pass);
      edited = !autosave;
    } else {
      if (!fresh) return;
      pass = fresh;
      result = source.plan.result;
      autosave = false;
      edited = false;
    }
    overwrite = forget = false;
    feedData = null;
    network = '';
    draw();
    dialog.showModal();
    dialog.scrollTop = 0;
    timer = setInterval(() => {
      if (!dialog.open || !pass) return;
      const plan = dayPlan(result, pass.protect, pass.off, pass.park);
      const feed = currentFeed(feedData, get().parks);
      const old = pass.date !== feed.date;
      const changed =
        old !== !!dialog.querySelector('[data-reset-day]') ||
        feed.night !== dialog.classList.contains('after-hours') ||
        dialog.dataset.record !== [...Object.keys(feed.rides)].join(',');
      if (changed) {
        // The displayed per-ride waits must expire even when the input has focus.
        const current = document.activeElement;
        const id = current?.id === 'end-visit' ? '#end-visit' : null;
        const focus =
          id ||
          ['stamped', 'unavailable', 'query', 'keep', 'forget', 'paper', 'dismiss']
            .map((key) =>
              current?.dataset?.[key] !== undefined
                ? '[data-' + key + '="' + current.dataset[key] + '"]'
                : null,
            )
            .find(Boolean);
        draw(focus);
      } else {
        const estimate = remaining(plan, pass.done, pass.end, feed, feed.clock);
        const previous = dialog.querySelector('#field-calculation');
        const output = clockAdvice(estimate, pass.end);
        if (previous.innerHTML !== output) previous.innerHTML = output;
      }
    }, 30000);
  }
  function forgetStored() {
    try {
      localStorage.removeItem(pocketKey);
      autosave = false;
      pending = null;
      edited = false;
      read();
      return true;
    } catch {
      return false;
    }
  }
  async function request() {
    if (controller || linkOnly(pass.park)) return;
    const current = new AbortController();
    controller = current;
    network = '운행과 대기시간을 확인하고 있어요.';
    feedData = null;
    draw();
    const abort = setTimeout(() => current.abort(), 10000);
    const slow = setTimeout(() => {
      if (controller === current) {
        network = '응답이 느려요. 기존 시간으로 계속 계산할 수 있어요.';
        draw();
      }
    }, 2500);
    try {
      const endpoint = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
        ? '../api/live'
        : one('#cm-main').dataset.liveEndpoint;
      const response = await fetch(endpoint, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        signal: current.signal,
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const text = await response.text();
      if (!text.trim()) throw Error('empty');
      const data = JSON.parse(text);
      if (data?.version !== 1 || !data.parks || !Object.keys(data.parks).length) throw Error('empty');
      if (controller === current) {
        feedData = data;
        network = '';
      }
    } catch (e) {
      if (controller === current) {
        network =
          (current.signal.aborted
            ? '10초 안에 응답을 받지 못했어요.'
            : e.message === 'empty'
              ? '운행 목록이 비어 있어요.'
              : /^HTTP \d{3}$/.test(e.message)
                ? '서버 오류 ' + e.message + '.'
                : '운행 정보를 받지 못했어요.') + ' 저장한 기구로 예상 시간을 계산해요.';
      }
    } finally {
      clearTimeout(abort);
      clearTimeout(slow);
      if (controller === current) {
        controller = null;
        draw('[data-query]');
      }
    }
  }
  dialog.addEventListener('change', (event) => {
    if (event.target.id !== 'end-visit') return;
    if (!event.target.validity.valid || !/^\d\d:\d\d$/.test(event.target.value))
      return draw('#end-visit', '마칠 시각을 다시 입력해 주세요.');
    set({ ...pass, end: event.target.value }, '#end-visit');
  });
  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const key = b.dataset;
    if ('dismiss' in key) return dialog.close();
    if ('removeBroken' in key) {
      if (!recordError) return dialog.close();
      if (key.removeBroken !== 'yes') {
        b.dataset.removeBroken = 'yes';
        b.textContent = '읽을 수 없는 표 삭제 확인';
        return;
      }
      read();
      if (!recordError) return dialog.close();
      if (forgetStored()) return dialog.close();
      dialog.querySelector('[role=status]').textContent =
        '저장한 표를 지우지 못했어요. 기기 저장 설정을 확인하세요.';
      return;
    }
    if ('stamped' in key)
      return set(turnStamp(pass, result, +key.stamped), '[data-stamped="' + key.stamped + '"]');
    if ('unavailable' in key)
      return set(changeOff(pass, result, +key.unavailable), '[data-unavailable="' + key.unavailable + '"]');
    if ('query' in key) return request();
    if ('paper' in key)
      return saveDay(dayPlan(result, pass.protect, pass.off, pass.park), dialog, pass.sample);
    if ('keep' in key) {
      read();
      if ((recordError || saved) && !overwrite) {
        overwrite = true;
        return draw('[data-keep]', '기존에 저장한 표가 있어요. 다시 누르면 지금 표로 바뀌어요.');
      }
      const ok = store();
      overwrite = false;
      return draw(
        ok ? '[data-forget]' : '[data-keep]',
        ok
          ? '저장했어요. 첫 화면의 ‘내 표 이어보기’로 돌아오세요.'
          : '저장할 수 없어요. 접는 표를 파일로 받아 두세요.',
      );
    }
    if ('forget' in key) {
      if (!forget) {
        forget = true;
        return draw('[data-forget]', '다시 누르면 기기에서 이 표와 도장을 지워요.');
      }
      const ok = forgetStored();
      if (!pass) return dialog.close();
      forget = false;
      return draw(
        ok ? '[data-keep]' : '[data-forget]',
        ok ? '이 기기에서 지웠어요.' : '저장한 표를 지우지 못했어요.',
      );
    }
    if ('resetDay' in key) {
      if (pass.done.length && key.resetDay !== 'yes') {
        b.dataset.resetDay = 'yes';
        b.textContent = '이전 도장 지우고 시작';
        return;
      }
      return set({ ...pass, done: [], off: -1, date: localDate(Date.now()) }, '#end-visit');
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    clearInterval(timer);
    controller?.abort();
    controller = null;
    feedData = null;
    if (pass && edited && !autosave) pending = { pass, result };
    pass = null;
    read();
  });
  resume.addEventListener('click', () => {
    read();
    if (saved || pending) return show(saved || pending, true);
    if (recordError) {
      dialog.innerHTML =
        '<div class="fold-head"><h2 id="field-heading">저장한 표를 열 수 없어요</h2><button type="button" data-dismiss>닫기</button></div><div class="field-inner"><p>기구 목록이나 탑승 조건이 바뀌었을 수 있어요. 키와 기구를 다시 확인한 뒤 새 표를 저장하세요.</p><button type="button" class="set-pair" data-remove-broken>읽을 수 없는 표 지우기</button><p role="status"></p></div>';
      dialog.showModal();
    }
  });
  one('#cm-main').addEventListener('click', (e) => {
    if (e.target.closest('[data-pocket]')) show(active());
  });
  addEventListener('pageshow', read);
  addEventListener('storage', (e) => {
    if (e.key === pocketKey || e.key === null) {
      read();
      if (dialog.open && pass) {
        autosave = false;
        overwrite = false;
        draw(null, '다른 탭에서 저장한 표가 바뀌어 자동 저장을 멈췄어요.');
      }
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && dialog.open && pass) draw();
  });
  read();
  return { refresh: read };
}
