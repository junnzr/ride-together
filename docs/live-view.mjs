import { metric } from './sources.mjs';
import { practiceRound, stopDraft } from './on-site.mjs';
import { parkNow } from './choice.mjs';
import {
  currentFeed,
  forToday,
  linkOnly,
  localTime,
  liveLabel,
  sourceLinks,
  queueCredit,
  boarding,
} from './live.mjs';
import { brand, esc, icon, stamp } from './ui.mjs';
import { timedRows } from './compare.mjs';
import { replay } from './positions.mjs';

const short = (p) => p.shortName || p.name.replace('레고랜드 코리아', '레고랜드');
const tag = (row) => (row?.open ? 'running' : row ? 'stopped' : 'uncertain');
const source = (id) => (linkOnly(id) ? '공식 운휴 안내' : 'Queue-Times.com');
export const sourceCredit = `<a href="https://queue-times.com/" target="_blank" rel="noopener noreferrer">${queueCredit} ${icon('link')}</a>`;

export function statusChip(ride, live, draft) {
  if (!live) return '';
  const record = live.rides[ride.id];
  return `<span class="running-label ${tag(record)}">${liveLabel(ride.id, live, draft)}${record ? ' · ' + localTime(record.at) : ''}</span>`;
}
export function parkStrip(parks, feed, selected) {
  return parks
    .map((p) => {
      const m = feed.parks[p.id];
      const status =
        m.kind === 'night'
          ? '운영시간 안내'
          : m.kind === 'missing'
            ? '자료 미확인'
            : m.kind === 'link'
              ? '공식 안내 보기'
              : '운행 ' + m.open + ' · 중단 ' + m.closed;
      return `<button type="button" data-board="${p.id}" aria-pressed="${selected === p.id}" aria-controls="live-detail">${stamp(p.id)}<span><b>${esc(short(p))}</b><small>${status}</small></span></button>`;
    })
    .join('');
}
export function parkDetail(park, feed, open) {
  const m = feed.parks[park.id];
  if (linkOnly(park.id))
    return `<div class="feed-title"><b>${esc(short(park))}</b>
      <span>이 공원의 운행 정보는 자동으로 가져오지 않아요. 공식 안내를 확인한 뒤 놀이기구 목록에서 운휴 시설을 빼 주세요.</span>
      <a href="${sourceLinks[park.id]}" target="_blank" rel="noopener noreferrer">${source(park.id)} ${icon('link')}</a></div>`;
  if (m.kind === 'night')
    return `<div class="feed-title"><b>${esc(short(park))}</b><span>방문일의 운영시간은 공원에서 확인하세요.</span><a href="${esc(park.calendar || park.official)}" target="_blank" rel="noopener noreferrer">공식 안내 ${icon('link')}</a></div>`;
  const rows = park.rides
    .map((r) => ({ r, v: feed.rides[r.id] }))
    .sort(
      (a, b) =>
        Number(!a.v) - Number(!b.v) ||
        Number(!a.v?.open) - Number(!b.v?.open) ||
        (a.v?.wait || 999) - (b.v?.wait || 999),
    );
  const note =
    m.kind === 'queue'
      ? `운행 상태 ${m.open + m.closed}/${m.total}개 · 대기시간 ${m.waits}개 · 최근 갱신 ${localTime(m.at)}`
      : '현재 운행 정보를 확인할 수 없어요. 링크에서 다시 확인해 주세요.';
  return `<div class="feed-title"><b>${esc(short(park))}</b> <span>${note}</span> <a href="${sourceLinks[park.id]}" target="_blank" rel="noopener noreferrer">${source(park.id)} ${icon('link')}</a></div>
 <details ${open ? 'open' : ''}><summary>놀이기구별 운행 정보 ${icon('down')}</summary><div class="wait-list">${rows.map(({ r, v }) => `<div><span>${esc(r.name)}</span><span class="${tag(v)}">${v?.open && v.wait ? '대기 ' + v.wait + '분' : liveLabel(r.id, feed)}${v ? ' · ' + localTime(v.at) : ''}</span></div>`).join('')}</div></details>`;
}
export function contrast(entries, rank, state, feed, broad) {
  const s = { ...state, live: feed, date: feed.date };
  const rows = timedRows(entries, s);
  const n = rows[0]?.trip.rideCount;
  if (!s.start || !s.end || s.start >= s.end || feed.clock >= s.end)
    return '<p>입장과 퇴장 시각을 확인해 주세요. 지금부터 계산하려면 퇴장 시각이 현재보다 늦어야 해요.</p>';
  if (!n)
    return '<p>지금 조건에 맞는 코스가 없어요. 퇴장 시각을 늦추거나, 미확인 시설을 포함해 예상 일정을 비교해 보세요.</p>';
  const top = rows.filter((e) => e.trip.rideCount === n);
  const first = top[0];
  const count = (e) => replay(rank.weeks, [{ ...e, score: 1 }], 3, broad);
  const ranked = rows
    .map((e) => ({ e, x: count(e) }))
    .filter((v) => v.x)
    .sort((a, b) => b.x.found - a.x.found);
  const popular = ranked[0];
  const hit = replay(rank.weeks, rows, 3, broad, true);
  const lead = top.map((e) => esc(short(e.park))).join(' · ');
  const leaders = ranked.filter((v) => v.x.found > 0 && v.x.found === popular.x.found);
  const difference = leaders.length ? n - Math.max(...leaders.map((v) => v.e.trip.rideCount)) : 0;
  const line =
    leaders.length && hit
      ? `<div class="now-comparison">
 <div><small>AI 추천 첫 세 곳에 가장 자주 등장</small>
 <b>${leaders.map((v) => brand(v.e.rows[0], short(v.e.park))).join(' · ')}</b>
 <p>답변 ${metric(rank, popular.x.found + '/' + hit.total + '개')} · 지금 일정 ${leaders.length > 1 ? '최대 ' : ''}${n - difference}개</p></div>
 <div><small>지금 일정에 가장 많이 담기는 곳</small>
 <b>${top.map((v) => brand(v.rows[0], short(v.park))).join(' · ')}</b><p>답변 ${metric(rank, hit.found + '/' + hit.total + '개')} · 지금 일정 ${n}개</p></div></div>
 <p class="now-foot">${difference ? 'AI 추천에 가장 자주 나온 공원보다 ' + difference + '개 더 담겨요. ' : ''}AI가 처음 세 곳 안에 이 공원을 추천한 답변을 셌어요. 공원마다 운행 정보를 제공하는 시설 수가 달라요.${top.length > 1 || leaders.length > 1 ? ' 공동 1위는 한 곳만 나와도 한 번으로 세요.' : ''}${broad ? ' 지역 표시 없는 레고랜드도 포함했어요.' : ''} <a href="${esc(rank.source)}" target="_blank" rel="noopener noreferrer">출처: GenRank.com · ${rank.weeks.at(-1).week}~${rank.week} 측정 주 ${icon('link')}</a></p>`
      : '';
  const waits = first.trip.live.measured;
  return `<div class="now-verdict"><div><small>${feed.only ? '운행 확인 시설 기준' : '미확인 시설 포함 예상'} · ${first.trip.live.start}–${s.end}</small><h3>${lead} ${top.length > 1 ? '각 ' : ''}<em>${n}개</em></h3>
 <p>${esc(short(first.park))} · 대기시간 반영 ${waits}개 · 설정 시간 적용 ${n - waits}개</p></div><button type="button" class="small" data-live-course="${first.id}">${esc(short(first.park))} 코스 열기 ${icon('arrow')}</button></div>${line}`;
}
export function courseNote(park, state, trip, changes = []) {
  const live = forToday(state);
  if (!live && linkOnly(park.id))
    return `<a href="${sourceLinks[park.id]}" target="_blank" rel="noopener noreferrer">${esc(short(park))} 공식 운휴 안내 ${icon('link')}</a><p>운휴 중인 시설은 ‘오늘 못 타요’를 눌러 빼 주세요.</p>`;
  if (!live) return '<a href="#live">운행 정보와 지난 기록 보기 ' + icon('arrow') + '</a>';
  const m = live.parks[park.id];
  const swaps = (trip.swaps || [])
    .map(
      ({ from, to, same }) =>
        `<p><b>${esc(from.name)}</b> 제외 · ${to ? (same ? esc(same) + ' 대신 타기' : '다른 후보') + ' → <b>' + esc(to.name) + '</b>' : '시간 안에 담을 대체 시설이 없어요.'}</p>`,
    )
    .join('');
  return `<b>오늘 ${live.clock} 기준 · ${live.only ? '운행 확인 시설만' : '미확인 시설 포함'}</b>
 <p>${m.at ? source(park.id) + ' ' + localTime(m.at) + ' 갱신' : '운행 자료 미확인'} · 대기시간 반영 ${trip.live.measured}개</p>
 ${swaps}${changes.length ? '<p>' + esc(changes.join(' · ')) + '</p>' : ''}
 <a href="#live">운행 정보와 계산 방식 보기 ${icon('arrow')}</a>${linkOnly(park.id) ? ` · <a href="${sourceLinks[park.id]}" target="_blank" rel="noopener noreferrer">공식 운휴 안내 ${icon('link')}</a>` : ' · ' + sourceCredit}`;
}
export function liveLine(item, live, d) {
  const info = liveLabel(item.ride.id, live, d);
  return info + (item.wait ? ' + 승하차·탑승 ' + boarding + '분' : ' · 설정 시간 적용');
}

// Only the relay sees provider traffic. Never send a draft, visit or family to it.
export function connectBoard({ get, onChange, manual, applyStop }) {
  const $ = (s) => document.querySelector(s);
  let data,
    selected = 'everland',
    busy = false,
    failed = '',
    slow = false,
    lastFetch = 0,
    lastCheck = '',
    visible = false;
  const stored = JSON.parse($('#practice-data').textContent);
  let exercise = {},
    lastMove,
    beforeStep = 'backup',
    round;
  function paintPractice() {
    const { parks, state, comparison, snapshot, broad } = get();
    if (!$('#family-form').checkValidity()) {
      $('#practice-body').textContent = '먼저 아이 키를 확인해 주세요.';
      round = null;
      return;
    }
    round = practiceRound(parks, comparison, snapshot, state, stored, exercise, broad);
    $('#practice-body').innerHTML = round.html;
  }
  $('#practice').ontoggle = () => {
    if ($('#practice').open) paintPractice();
  };
  $('#practice-body').onclick = (e) => {
    const b = e.target.closest('[data-practice]');
    if (!b || !round) return;
    if (b.dataset.practice === 'reset') exercise = {};
    else {
      const d = stopDraft(round.entry, round.session, round.live, b.dataset.item, b.dataset.practice, true);
      if (d) exercise = { [round.entry.id]: d };
    }
    paintPractice();
    ($('#practice [data-practice="' + b.dataset.practice + '"]') || $('#practice .practice-reset'))?.focus({
      preventScroll: true,
    });
  };
  const onSite = () => !$('#now').hidden;
  const confirmed = () => currentFeed(data, get().parks, Date.now(), true);
  const feedNow = () => currentFeed(data, get().parks, Date.now(), !$('#include-unknown').checked);
  function render(all = false) {
    const { state, parks, comparison, snapshot, broad, trying } = get();
    const feed = feedNow();
    const active = !!forToday(state);
    const some = Object.values(feed.parks).some((p) => p.kind === 'queue');
    const valid = $('#family-form').checkValidity();
    const other = state.date && state.date !== feed.date;
    const ready = valid && !other && !trying && !feed.night;
    const blocked = trying
      ? '예시에서는 운행 정보를 조회만 할 수 있어요. 내 플래너에서 적용해 주세요.'
      : other
        ? '오늘 운행 정보는 다른 날짜에 적용하지 않아요.'
        : !valid
          ? '가족 정보를 먼저 확인해 주세요.'
          : '';
    if (onSite()) {
      if (document.activeElement !== $('#now-end')) $('#now-end').value = state.end;
      $('#now-end').disabled = !ready;
      $('#now-end').closest('label').hidden = feed.night;
      const entry = comparison.byFamily.find((e) => e.id === selected);
      // Keep the reason and retry next to the family's current action.
      const issue =
        ready &&
        !linkOnly(selected) &&
        (busy
          ? slow
            ? '운행 정보가 늦어지고 있어요. 기다리는 동안 지난 기록으로 연습할 수 있어요.'
            : ''
          : failed ||
            (data && feed.parks[selected].kind !== 'queue'
              ? '이 공원에서 최근 15분 안에 확인한 시설이 없어요.'
              : ''));
      $('#next-ride').innerHTML = parkNow(entry, state, confirmed(), snapshot, broad, blocked, busy, issue);
      if (
        lastMove &&
        (lastMove.date !== feed.date ||
          lastMove.stored !== state.drafts[lastMove.park] ||
          !lastMove.stored[lastMove.kind].includes(lastMove.id))
      )
        lastMove = null;
      const show = lastMove && lastMove.park === selected && ready;
      $('#last-move').hidden = !show;
      $('#last-move').innerHTML = show
        ? '<span>' + esc(lastMove.label) + '</span><button type="button">되돌리기</button>'
        : '';
      if ($('#practice').open) paintPractice();
    }
    $('#live').classList.toggle('night', feed.night);
    $('#live-heading').textContent = feed.night ? '방문 전에 확인하세요' : '지금 뭐 탈 수 있어요?';
    $('#live-time').textContent = feed.date + ' · ' + feed.clock + ' 한국 시간';
    const open = Object.values(feed.parks).some((p) => p.open > 0);
    $('#live-apply').disabled = !active && (!ready || !some || (!open && feed.only));
    $('#live-apply').setAttribute('aria-pressed', String(active));
    $('#live-apply').textContent = active ? '운행 정보 적용 끄기' : '지금부터 코스 계산';
    if (document.activeElement !== $('#live-end')) $('#live-end').value = state.end;
    $('#live-end').disabled = !ready;
    $('#include-unknown').disabled = feed.night;
    $('#live-status').textContent =
      (feed.night
        ? '공원을 고르면 공식 안내를 볼 수 있어요. 지난 운행 기록으로 퇴장 시각에 따른 차이도 비교해 보세요.'
        : blocked) ||
      (busy
        ? slow
          ? '운행 정보 연결이 느려요. 일반 코스는 계속 쓸 수 있어요.'
          : '운행 정보를 확인하고 있어요.'
        : failed || !some
          ? (failed || '최근 운행 정보를 받지 못했어요.') + ' 일반 코스는 설정한 시간으로 계산해요.'
          : !open && feed.only
            ? '지금 운행 중으로 확인된 시설이 없어요. 일반 코스를 계획하거나 아래에서 지난 운행 기록을 살펴보세요.'
            : active
              ? '오늘의 코스에 반영 중이에요. 운행 상태가 바뀌면 남은 일정을 다시 계산해요.'
              : '공원을 눌러 대기시간을 확인하세요. 약 5분마다 새로 확인해요.');
    $('#live-retry').hidden = feed.night;
    $('#live-retry').disabled = busy;
    $('#live-retry').textContent = busy ? '조회 중' : '새로고침';
    if (all) {
      const opened = $('#live-detail details')?.open;
      const scrolled = $('.wait-list')?.scrollTop;
      const focused = document.activeElement?.dataset?.board;
      $('#live-parks').innerHTML = parkStrip(parks, feed, selected);
      $('#live-detail').innerHTML = parkDetail(
        parks.find((p) => p.id === selected),
        feed,
        opened,
      );
      if (opened && scrolled && $('.wait-list')) $('.wait-list').scrollTop = scrolled;
      if (focused) $('#live-parks [aria-pressed=true]')?.focus({ preventScroll: true });
    }
    const showResults = ready && some && (open || !feed.only);
    $('#live-ranking').hidden = !showResults;
    $('#live-ranking').innerHTML = showResults
      ? contrast(comparison.byFamily, snapshot, state, feed, broad)
      : '';
    $('#live-reminder').hidden = !active;
    $('#live-reminder').textContent = active
      ? '오늘 ' +
        feed.clock +
        ' · ' +
        (feed.only ? '운행을 확인한 시설만 계산해요.' : '미확인 시설은 설정한 시간으로 계산해요.') +
        ' 설정 변경 →'
      : '';
  }
  function synchronize(force = false) {
    const { state } = get();
    const feed = feedNow();
    const stamp = feed.date + feed.clock;
    if (!force && stamp === lastCheck) return;
    lastCheck = stamp;
    const previous = state.live;
    if (previous) {
      const fresh = Object.values(feed.parks).some((p) => p.kind === 'queue' && (!feed.only || p.open > 0));
      onChange(state.date === feed.date && fresh ? feed : null, undefined, 'tick');
    }
    render(true);
  }
  async function load() {
    if (busy || feedNow().night) return;
    busy = true;
    lastFetch = Date.now();
    render();
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 10000);
    const delayed = setTimeout(() => {
      slow = true;
      render();
    }, 2500);
    try {
      const url = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
        ? './api/live'
        : $('#live').dataset.url;
      const res = await fetch(url, {
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: abort.signal,
      });
      if (!res.ok) throw Error('HTTP ' + res.status);
      const body = await res.text();
      if (!body.trim()) throw Error('empty');
      const value = JSON.parse(body);
      if (value?.version !== 1 || !value.parks) throw Error('format');
      if (!Object.keys(value.parks).length) throw Error('empty');
      data = value;
      failed = '';
    } catch (error) {
      data = null;
      failed = abort.signal.aborted
        ? '운행 정보를 10초 안에 받지 못했어요.'
        : error.message === 'empty'
          ? '운행 목록이 비어 있어요.'
          : /^HTTP [0-9]{3}$/.test(error.message)
            ? '운행 정보를 받지 못했어요(' + error.message + ').'
            : '운행 정보를 받지 못했어요. 연결을 확인해 주세요.';
    } finally {
      busy = false;
      clearTimeout(timeout);
      clearTimeout(delayed);
      slow = false;
      synchronize(true);
    }
  }
  function openRecord() {
    if (location.hash === '#ride-record') $('#ride-record').open = true;
  }
  openRecord();
  window.addEventListener('hashchange', openRecord);
  $('#ride-record').addEventListener('click', (event) => {
    const choice = event.target.closest('button[aria-controls]');
    if (!choice) return;
    for (const button of $('#ride-record').querySelectorAll('button[aria-controls]')) {
      button.setAttribute('aria-pressed', String(button === choice));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== choice;
    }
  });
  function chooseStep(step) {
    const now = step === 'now',
      next = step === 'next',
      height = step === 'height',
      before = !now && !next && !height;
    $('#family').dataset.step = step;
    $('#height').hidden = !height;
    $('#to-height').hidden = height;
    $('[data-stage=before] span').textContent = height ? '운휴 대비' : '공원 고르기';
    if (height) {
      beforeStep = 'backup';
      $('#family-form').after($('#journeys'));
    } else $('#to-height').after($('#journeys'));
    if (before) beforeStep = step;
    $('#goals').hidden = !before;
    $('#backup').hidden = step !== 'backup';
    $('#before').hidden = step !== 'plan';
    $('#day').hidden = step !== 'day';
    $('#now').hidden = !now;
    $('#next').hidden = !next;
    $('[data-stage=before]').setAttribute('aria-pressed', String(before));
    for (const b of document.querySelectorAll('#family [data-trip]'))
      b.setAttribute('aria-pressed', String(b.dataset.trip === step));
    const copy = height
      ? [
          '우리 아이, 어디서',
          '가장 많이 탈 수 있을까?',
          '키와 나이로 놀이공원 5곳을 비교하고 하루 코스를 짜요.',
        ]
      : now
        ? ['지금 여기서', '다음엔 뭘 탈까?', '남은 시간과 대기시간에 맞춰 다음 놀이기구를 찾아요.']
        : next
          ? ['키가 더 크면', '뭘 새로 탈까?', '지난번과 비교하고 몇 cm 더 크면 뭘 탈 수 있는지 확인해요.']
          : step === 'backup'
            ? [
                '놀이기구가 쉬어도',
                '둘 다 탈 수 있을까?',
                '아이 키와 나이에 맞는 놀이공원 5곳과 하루 코스를 비교해요.',
              ]
            : step === 'day'
              ? [
                  '문 닫기 전까지',
                  '몇 개나 탈 수 있을까?',
                  '구역 이동과 휴식까지 넣어 다섯 공원의 일정을 비교해요.',
                ]
              : [
                  '우리 아이, 어디서',
                  '가장 많이 탈 수 있을까?',
                  '키와 나이, 보호자 수에 맞는 놀이기구를 세어 봐요.',
                ];
    $('.family-hero h1').innerHTML = copy[0] + '<br><em>' + copy[1] + '</em>';
    $('.family-hero .copy p').textContent = copy[2];
    if (now) {
      const s = get().state;
      if (s.drafts[s.park]?.priority?.length && !lastMove) selected = s.park;
      $('#now-park').value = selected;
      render(true);
      tick();
    }
  }
  $('#journeys').onclick = $('#goals').onclick = (e) => {
    const button = e.target.closest('[data-trip],[data-stage]');
    if (!button) return;
    const step = button.dataset.trip || beforeStep;
    chooseStep(step);
    history.replaceState(null, '', step === 'plan' ? '#family' : '#' + step);
    if ($('#family').getBoundingClientRect().bottom > innerHeight)
      $('#family').scrollIntoView({ block: 'start' });
  };
  $('#last-move').onclick = (e) => {
    if (!e.target.closest('button') || !lastMove) return;
    const live = confirmed(),
      { state } = get();
    const move = lastMove;
    if (
      move.park !== selected ||
      move.stored !== state.drafts[selected] ||
      move.date !== live.date ||
      live.night ||
      state.date !== live.date
    )
      return render();
    lastMove = null;
    const d = state.drafts[selected];
    const restored = { ...d, [move.kind]: d[move.kind].filter((id) => id !== move.id) };
    if (move.kind === 'done') {
      restored.progress = { ...d.progress };
      delete restored.progress[move.id];
    } else if (move.checked && !d.checked.includes(move.id)) restored.checked = [...d.checked, move.id];
    applyStop(selected, restored, live);
  };
  $('#now-park').onchange = (e) => {
    selected = e.target.value;
    render(true);
  };
  $('#now-end').onchange = (e) => {
    $('#live-end').value = e.target.value;
    $('#live-end').dispatchEvent(new Event('change'));
  };
  $('#next-ride').onclick = (e) => {
    if (e.target.closest('a[href="#ride-record"]')) $('#ride-record').open = true;
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-reload')) return load();
    if (b.hasAttribute('data-today')) {
      const live = confirmed(),
        { state, trying } = get();
      if (trying || live.night || !state.date || state.date >= live.date) return;
      $('#date').value = live.date;
      $('#date').dispatchEvent(new Event('change'));
      render(true);
      tick();
      return;
    }
    if (b.dataset.manual) return manual(b.dataset.manual);
    if (b.dataset.stop) {
      const live = confirmed();
      const { state, comparison, trying } = get();
      if (trying || !$('#family-form').checkValidity()) return;
      const entry = comparison.byFamily.find((e) => e.id === selected);
      const id = b.dataset.item;
      const result = stopDraft(entry, state, live, id, b.dataset.stop);
      if (!result) return synchronize(true);
      const done = b.dataset.stop === 'done';
      const name = entry.park.rides.find((r) => r.id === id).name;
      lastMove = {
        id,
        date: live.date,
        park: selected,
        kind: done ? 'done' : 'closed',
        checked: state.drafts[selected]?.checked?.includes(id),
        stored: result,
        label: name + (done ? ' 탑승 완료' : ' 오늘 제외'),
      };
      applyStop(selected, result, live);
      $('#last-move button')?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.next) {
      const live = confirmed();
      if (live.parks[selected]?.open && live.clock < get().state.end) {
        $('#include-unknown').checked = false;
        onChange(live, selected, 'course');
      } else synchronize(true);
    }
  };
  $('#live-retry').onclick = load;
  window.addEventListener('online', () => {
    if (failed && (visible || onSite() || get().state.live)) load();
  });
  $('#live-parks').onclick = (e) => {
    const b = e.target.closest('[data-board]');
    if (!b) return;
    selected = b.dataset.board;
    $('#now-park').value = selected;
    render(true);
    $('[data-board][aria-pressed=true]').focus({ preventScroll: true });
    const list = $('#live-detail details');
    if (list) list.open = true;
  };
  $('#live-apply').onclick = () => {
    const feed = feedNow();
    if (feed.night) return synchronize(true);
    onChange(get().state.live ? null : feed, undefined, 'switch');
  };
  $('#live-ranking').onclick = (e) => {
    const b = e.target.closest('[data-live-course]');
    if (feedNow().night) return synchronize(true);
    if (b) onChange(feedNow(), b.dataset.liveCourse, 'course');
  };
  $('#include-unknown').onchange = () => {
    if (feedNow().night) return synchronize(true);
    if (get().state.live) onChange(feedNow(), undefined, 'filter');
    render();
  };
  $('#live-end').onchange = (e) => {
    $('#end').value = e.target.value;
    $('#end').dispatchEvent(new Event('change'));
    render();
  };
  function tick() {
    if (document.hidden) return;
    if (!feedNow().night && (visible || onSite() || get().state.live) && Date.now() - lastFetch >= 300000)
      load();
    synchronize();
  }
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (visible) tick();
    },
    { rootMargin: '300px' },
  );
  observer.observe($('#live'));
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('pageshow', tick);
  setInterval(tick, 15000);
  render(true);
  function openJourneyHash() {
    if (!location.hash) {
      chooseStep('height');
      return;
    }
    if (['#height', '#now', '#family', '#backup', '#day', '#next'].includes(location.hash)) {
      chooseStep(location.hash === '#family' ? 'plan' : location.hash.slice(1));
      $('#family').scrollIntoView({ block: 'start' });
    }
  }
  window.addEventListener('hashchange', openJourneyHash);
  openJourneyHash();
  return {
    render,
    load,
    reset() {
      exercise = {};
      lastMove = null;
      selected = 'everland';
      $('#now-park').value = selected;
      $('#practice').open = false;
    },
  };
}
