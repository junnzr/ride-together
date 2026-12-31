export const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const paths = {
  play: 'M12 2a10 10 0 1 0 .01 0M10 8l6 4-6 4Z',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  link: 'M5 19 19 5 M6 5h13v13',
  ticket: 'M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6ZM15 5v2m0 4v2m0 4v2',
  ruler: 'M2 16 16 2l6 6L8 22z M6 12l3 3M10 8l2 2M14 4l3 3',
  people: 'M4 20v-2a6 6 0 0 1 12 0v2M10 4a4 4 0 1 0 .01 0M17 5a3 3 0 0 1 0 6m1 2q4 1 4 6',
  cal: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  remove: 'M6 6l12 12M18 6 6 18',
  reset: 'M3 10a9 9 0 1 1 1.5 7M3 4v6h6',
  flag: 'M5 22V4q3-2 7 0t8 0v10q-4 2-8 0t-7 0',
  heart: 'M12 21S2 14 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 6-10 13-10 13Z',
  clock: 'M12 3a9 9 0 1 1-.01 0M12 7v6l4 2',
  down: 'm6 9 6 6 6-6',
  check: 'm4 12 5 5L20 6',
  info: 'M12 3a9 9 0 1 1-.01 0M12 16v-4m0-4v.5',
  star: 'm12 2 3 7 7 .5-5.5 5 1.7 7-6.2-4-6.2 4 1.7-7-5.5-5L9 9Z',
  spark: 'M9 4Q8 12 2 13q6 1 7 9 1-8 7-9-6-1-7-9ZM18 2q0 5-4 5 4 0 4 5 0-5 4-5-4 0-4-5Z',
  copy: 'M8 8h12v13H8zM4 16H3V3h12v1',
  pin: 'M19 10q0 5-7 11-7-6-7-11a7 7 0 1 1 14 0ZM12 7a3 3 0 1 1-.01 0',
  share: 'M9 7l4-4 4 4m-4-4v12M7 10H4v11h17V10h-2',
  print: 'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
};
export function icon(name) {
  return (
    '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>'
  );
}
export function stamp(id) {
  const designs = {
    everland:
      '<circle cx="28" cy="25" r="17" fill="#ffedc4"/><path d="M11 25h34M28 8v17M16 13l24 24m0-24L16 37M18 48l10-23 10 23" fill="none"/><path d="M15 48h26"/>' +
      [0, 60, 120, 180, 240, 300]
        .map(
          (a, i) =>
            '<circle cx="28" cy="8" r="4.5" fill="' +
            (i % 2 ? '#ffc441' : '#ff6946') +
            '" transform="rotate(' +
            a +
            ' 28 25)"/>',
        )
        .join('') +
      '<circle cx="28" cy="25" r="5" fill="#ffa579"/>',
    legoland:
      '<path fill="#ff7250" d="M27 6v14M27 7l11 4-11 4Z"/><path fill="#ffcc53" d="M16 46V24l11-10 12 10v22Z"/><path fill="#82ccc0" d="M9 46V25l7-9 6 9v21Zm25 0V25l7-9 6 9v21Z"/><path d="M7 25h17m8 0h17M15 31v3m26-3v3m-14-8v2M5 46h46"/><path d="M23 46v-6a5 5 0 0 1 10 0v6" fill="#fff"/>',
    lotte:
      '<path fill="#9edbce" d="M9 24C7 2 48 2 47 24L34 39H22Z"/><path fill="#ffbe50" d="M21 23Q27-9 35 23L31 38H25Z"/><path d="M10 23H46M22 38L24 44H32L34 38"/><rect x="21" y="43" width="14" height="8" rx="2" fill="#ff7753"/>',
    gyeongju:
      '<path d="M5 44C10 43 15 11 25 11S38 43 52 38M8 49C14 48 18 17 25 17S38 49 52 44M23 17V49M34 34V49M13 43V49" fill="none"/><path d="M11 9 33 5 32 13 17 17Z" fill="#ff7745"/><circle cx="20" cy="17" r="3" fill="#ffcd53"/><circle cx="30" cy="14" r="3" fill="#ffcd53"/>',
    seoulland:
      '<path fill="#b4dfcf" d="M7 40a21 21 0 0 1 42 0Z"/><path d="M7 40h42M10 29h36M28 19q-18 16-8 21M28 19q18 16 8 21M28 19v21M4 45h48" fill="none"/><path d="M27 18V5l12 4-12 4Z" fill="#ff744c"/>',
  };
  return (
    '<svg class="stamp" viewBox="0 0 56 56" aria-hidden="true" stroke="#143e33" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">' +
    designs[id] +
    '</svg>'
  );
}
// API weeks are start dates, in newest-first order. December and January
// can both appear in the same release.
export function measurementRange(rank) {
  const start = rank.weeks?.at(-1)?.week || rank.week;
  const end = rank.week;
  if (start === end) return start;
  return start + '~' + (start.slice(0, 4) === end.slice(0, 4) ? end.slice(5) : end);
}
export const historyCredit = (rank) =>
  `<a href="${esc(rank.source)}" data-genrank="credit" target="_blank" rel="noopener noreferrer">출처: GenRank.com · 질문 원문 ${icon('link')}</a> · ${esc(measurementRange(rank))} 측정 주`;
export const credit = (rank) =>
  '<a class="credit" data-genrank="credit" href="' +
  esc(rank.source) +
  '" target="_blank" rel="noopener">출처: GenRank.com ' +
  icon('link') +
  '</a> · ' +
  esc(rank.week) +
  ' 측정 주';
export function evidence(rank, comparison) {
  return (
    '<p>“' +
    citation(rank, rank.question) +
    '”라는 질문에 대한 AI 답변 ' +
    citation(rank, comparison.trials + '개') +
    '를 살펴봤어요. 같은 공원 ID는 한 답변에서 한 번만 세었어요. 언급 횟수만으로 인기나 품질을 판단할 수는 없어요.</p>' +
    comparison.byAI
      .map((p) =>
        p.rows
          .map(
            (r) =>
              '<p><b>' +
              brand(r) +
              '</b> ' +
              citation(rank, r.mentions + '/' + r.trials + '회') +
              (r.models?.length ? ' · ' + esc(r.models.join(', ')) : '') +
              (r.window
                ? ' · 최근 4주(' +
                  esc(r.window.from) +
                  ' ~ ' +
                  esc(r.window.to) +
                  ') ' +
                  r.window.mentions +
                  '/' +
                  r.window.trials +
                  '회'
                : '') +
              '</p>',
          )
          .join(''),
      )
      .join('') +
    '<p>비교표는 공원마다 가장 자주 나온 대표 이름 하나를 기준으로 해요. 공원 이름은 GenRank.com의 공원 정보로, 횟수는 원래 질문으로 연결돼요.</p>' +
    (comparison.other.length
      ? '<p><b>대표 이름 외의 항목</b> · ' +
        comparison.other
          .slice(0, 8)
          .map((r) => brand(r))
          .join(', ') +
        (comparison.other.length > 8 ? ' 등' : '') +
        '.</p>'
      : '') +
    '<p>' +
    credit(rank) +
    '</p>'
  );
}

// Each frequency is its own source link, including in static, pre-rendered HTML.
export function citation(rank, label) {
  return `<a class="frequency" data-genrank="measurement" data-week="${esc(rank.week)}" title="GenRank.com · ${esc(rank.question)} · ${esc(rank.week)} 측정 주" target="_blank" rel="noopener noreferrer" href="${esc(rank.source)}" aria-label="${esc(label)} · 출처 GenRank.com · ${esc(rank.week)} 측정 주 · 새 창">${esc(label)}${icon('link')}</a>`;
}

// Frequencies cite the question. The name links separately to the exact
// entity returned by GenRank, including when multiple IDs name one site.
export const brandURL = (row) =>
  row?.slug && /^[가-힣a-zA-Z0-9-]+$/.test(row.slug)
    ? 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent(row.slug)
    : '';
export function brand(row, label = row?.name) {
  if (!brandURL(row)) return esc(label);
  return `<a class="brand-source" data-genrank="brand" title="GenRank.com · ${esc(row.name)} 원문" href="${brandURL(row)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(row.name)} · GenRank.com 공원 정보 · 새 창">${esc(label)}${icon('link')}</a>`;
}
export const category =
  '<a class="brand-source" data-genrank="category" href="https://www.genrank.com/ko-kr/c/places-entertainment" target="_blank" rel="noopener noreferrer">엔터테인먼트 시설' +
  icon('link') +
  '</a>';
