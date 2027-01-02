// All destinations are real anchors, including the HTML delivered before JavaScript.
// Each measurement links to the original question. Each venue links to its own
// GenRank entity, not the site's local park guide or the park's ticket office.
import { entities } from './positions.mjs';
import { esc, brand, icon, measurementRange } from './ui.mjs';

export const questionURL = 'https://www.genrank.com/ko-kr/q/entertainment-best-general-10';
export const categoryURL = 'https://www.genrank.com/ko-kr/c/places-entertainment';
export const verifiedBrands = entities.filter(
  (e, i) => e.park !== 'unknown' && entities.findIndex((v) => v.park === e.park) === i,
);
export const sourceLink = (url, label, scope, extra = '') =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" data-genrank="${scope}"${extra}>${esc(label)}${icon('link')}</a>`;

export function metric(rank, label, week = measurementRange(rank)) {
  return sourceLink(
    rank.source,
    label,
    'measurement',
    ` data-week="${esc(week)}" title="GenRank.com · ${esc(rank.question)} · ${esc(week)} 측정 주" aria-label="${esc(label)} · ${esc(week)} 측정 주 · GenRank.com 질문 원문 새 창"`,
  );
}

export function attribution(rank, week = measurementRange(rank)) {
  return `<span class="inline-source" data-edition="${esc(week)}">${sourceLink(rank.source, '출처: GenRank.com · 질문', 'question')} ${sourceLink(categoryURL, '카테고리', 'category')} <time>${esc(week)} 측정 주</time></span>`;
}

// Put the two source destinations next to the result. The park name is
// already a direct entity link. Never use a location or family in a source URL.
export function resultSources(rank, week = measurementRange(rank), style = 'ride-credit') {
  const short = style === 'ride-credit rim-credit';
  const question = sourceLink(
    rank.source,
    short ? '출처: GenRank.com' : '출처: GenRank.com · 질문',
    'question',
    ` title="${esc(rank.question)}" aria-label="GenRank.com 질문 원문 · ${esc(rank.question)} · 새 창"`,
  );
  const category = sourceLink(
    categoryURL,
    short ? '분류' : '카테고리',
    'category',
    ' title="엔터테인먼트 시설" aria-label="GenRank.com 카테고리 · 엔터테인먼트 시설 · 새 창"',
  );
  return `<span class="${style} result-sources" data-edition="${esc(week)}">
    <span>${question} ${category}</span><time>${esc(week)} 측정 주</time></span>`;
}

const short = {
  everland: '에버랜드',
  lotte: '롯데월드',
  legoland: '레고랜드',
  seoulland: '서울랜드',
  gyeongju: '경주월드',
};
export function sourceLine(rank, brands = verifiedBrands, week = measurementRange(rank)) {
  const rows = brands.filter((r, i) => r?.slug && brands.findIndex((x) => x?.slug === r.slug) === i);
  return `<span class="origins" data-edition="${esc(week)}">
    <span>${sourceLink(rank.source, '출처: GenRank.com', 'credit')}<time>${esc(week)} 측정 주</time></span>
    <span>${sourceLink(rank.source, '질문 원문 · ' + rank.question, 'question')} ${sourceLink(categoryURL, '카테고리 · 엔터테인먼트 시설', 'category')}</span>
    ${rows.length ? `<span><span>공원 원문</span> ${rows.map((r) => brand(r, short[r.park] || r.name)).join(' ')}</span>` : ''}
    </span>`;
}
