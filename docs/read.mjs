import { entities, firstAt, replay } from './positions.mjs';
import { brand, category, esc, icon } from './ui.mjs';

const title = (p) => p.park.name.replace('레고랜드 코리아', '레고랜드');
const name = (p) => brand(p.rows[0], title(p));
const shortDate = (s) => s.slice(5).replace('-', '.');
const range = (rank) => shortDate(rank.weeks.at(-1).week) + '~' + shortDate(rank.week);
const question = (rank) =>
  `<a target="_blank" rel="noopener noreferrer" href="${esc(rank.source)}">출처: GenRank.com${icon('link')}</a>`;
const depthLabel = (d) => (d === Infinity ? '끝까지' : d + '곳까지');
const cuts = (data, depth) =>
  `<div class="cuts" role="group" aria-label="AI 답변에서 몇 번째까지 볼까요?">${data.hits.map((h) => `<button type="button" data-depth="${h.limit}" aria-pressed="${depth === h.limit}">${depthLabel(h.limit)}<strong>${h.count}개</strong></button>`).join('')}</div>`;
function strip(x) {
  // Visual units are counts, never the original order or an AI identity.
  if (x.total > 50) return '';
  return `<div class="punches" aria-hidden="true">${Array.from({ length: x.total }, (_, i) => `<i class="${i < x.found ? 'got' : i < x.found + x.later ? 'later' : 'absent'}"></i>`).join('')}</div>`;
}
const tally = (x) =>
  `<div class="keyline"><span>찾음 ${x.found}</span><span>뒤에 등장 ${x.later}</span><span>미확인 ${x.missing}</span></div>`;
const list = (xs) => xs.map(name).join('·');
export function previewRead(rank, rows, depth, height) {
  const x = replay(rank.weeks, rows, depth);
  if (!x) return '';
  const reveal = x.reveal;
  const label = height === 105 ? '110cm로 바꾸기' : '105cm로 돌아가기';
  return `<div class="shortlist">
 <div class="read-title"><h3>AI 추천, 몇 곳까지 볼까요?</h3><button type="button" id="quick-grow">${icon('ruler')}${label}</button></div>
 <p class="read-target">탑승 후보 ${x.max}개로 ${x.best.length > 1 ? '공동 1위' : '1위'} · ${list(x.best)}</p>
 <div class="read-out" role="status">
 <div><b>${x.found}<small> / ${x.total}개</small></b><span>${depth === Infinity ? '끝까지 읽었을 때' : '처음 ' + depth + '곳 안에'}<br>${x.best.length > 1 ? '공동 1위 중 한 곳 이상이' : '이 공원이'} 나온 답변</span></div>
 ${strip(x)}${tally(x)}</div>
 ${cuts(x, depth)}
 <div class="read-reason">${reveal?.before ? `${reveal.count}개 답변에서 ${reveal.next}번째는 ${esc(title(reveal.after))}예요. <b>후보 ${reveal.before.score}개 → ${x.max}개</b>` : x.found === x.total ? '모든 답변에서 후보가 가장 많은 공원을 찾았어요.' : `공원 이름을 확인한 답변은 ${x.found + x.later}개예요.`}</div>
 <div class="read-source">${question(rank)} · ${range(rank)} · ${rank.weeks.length}주 <a href="questions/domestic-parks/" class="read-method">집계 보기 ${icon('arrow')}</a></div></div>`;
}

export function routeRead(rank, rows, depth, broad, timed) {
  const x = replay(rank.weeks, rows, depth, broad, timed);
  if (!x) return '';
  const reveal = x.reveal;
  const field = timed ? '일정에 담긴 놀이기구' : '탑승 후보';
  const target = reveal?.after || x.best[0];
  return `<div class="personal-replay">
 <div><h3>${icon('ticket')} 우리 가족에게 맞는 공원은 몇 번째에 나올까요?</h3>
 <p>${list(x.best)}에서 ${field}가 ${x.best.length > 1 ? '각각 ' : ''}${x.max}개로 가장 많아요.</p>
 <div class="replay-result" role="status">${depth === Infinity ? '끝까지 읽으면' : '처음 ' + depth + '곳만 보면'} AI 답변 ${x.total}개 중 <b>${x.found}개</b>에서 ${x.best.length > 1 ? '공동 1위 중 한 곳 이상을' : '이 공원을'} 찾을 수 있어요.</div>
 ${cuts(x, depth)}
 ${strip(x)}${tally(x)}
 <p class="fine">${question(rank)} · ${range(rank)} · ${rank.weeks.length}주 집계</p></div>
 <div class="discovery-slip">
 ${
   reveal
     ? `<strong>${reveal.count}개 답변에서 ${reveal.next}번째까지 보면</strong>
 <div class="ride-swap">${reveal.before ? `<span>${name(reveal.before)} <b>${x.max - reveal.gain}개</b></span>${icon('arrow')}` : '<span>비교할 공원 없음</span>' + icon('arrow')}<span>${name(target)} <b>${x.max}개</b></span></div>
 <p>${reveal.before ? `공원을 바꾸면 ${field}가 ${reveal.gain}개 늘어요.` : '비교할 수 있는 공원이 처음 나와요.'}</p>`
     : `<strong>${x.missing ? '끝까지 읽어도 찾기 어려웠던 곳' : '이미 찾았어요!'}</strong><p>${x.missing ? `${x.missing}개 답변에서는 ${list(x.best)} 이름을 확인하지 못했어요.` : '모든 답변에서 우리 가족의 조건에 맞는 공원을 찾았어요.'}</p>`
 }
 <button class="small" type="button" data-open-route="${target.id}">${esc(title(target))} ${timed ? '코스 보기' : '놀이기구 보기'} ${icon('arrow')}</button>
 </div></div>
 <label class="include-bare"><input type="checkbox" id="include-bare" ${broad ? 'checked' : ''}> 지역 표시가 없는 ‘레고랜드’도 춘천으로 가정하기</label>
 ${weekly(rank, x, depth, broad)}`;
}

function weekly(rank, x, depth, broad) {
  return `<details class="breakdown"><summary>주별로 나눠 보기 ${icon('down')}</summary>
 <table><thead><tr><th>측정 주</th><th>답변</th><th>${depthLabel(depth)}</th><th>뒤에 등장</th><th>미확인</th></tr></thead>
 <tbody>${x.series.map((s) => `<tr><th scope="row">${shortDate(s.week)}</th><td>${s.total}</td><td>${s.found}</td><td>${s.later}</td><td>${s.total - s.names}</td></tr>`).join('')}</tbody></table>
 <p>국내 테마파크를 물은 답변에서 전체 추천 순서를 유지하고, 수록한 세 공원만 비교해요. 공동 1위는 한 곳만 나와도 한 번으로 세요. ${broad ? '지역 표시가 없는 이름까지 포함했어요.' : '지역이 없는 ‘레고랜드’는 제외했어요.'}</p>
 <p>${question(rank)} · ${category}</p></details>`;
}

export function methods(rank) {
  if (!rank.weeks?.length) return '';
  const count = (id, limit, broad = false, weeks = rank.weeks) =>
    weeks.reduce(
      (n, w) =>
        n +
        w.patterns.reduce((s, p) => {
          const pos = firstAt(p.positions, id, broad);
          return s + (Number.isFinite(pos) && pos <= limit ? p.count : 0);
        }, 0),
      0,
    );
  const total = rank.weeks.flatMap((w) => w.patterns).reduce((s, p) => s + p.count, 0);
  const recent = rank.weeks.slice(0, 3);
  const n = recent.flatMap((w) => w.patterns).reduce((s, p) => s + p.count, 0);
  return `<h2>몇 번째에 등장했나요?</h2><p>${rank.weeks.at(-1).week}부터 ${rank.week}까지 ${rank.weeks.length}개 측정 주에 걸쳐 “${esc(rank.question)}”에 대한 AI 답변 ${total}개를 확인했어요.</p>
 <div class="breakdown"><table><thead><tr><th>공원</th><th>3곳</th><th>4곳</th><th>5곳</th><th>전체</th></tr></thead><tbody>${entities
   .slice(0, 3)
   .map(
     (e) =>
       `<tr><th scope="row">${brand(e, e.park === 'legoland' ? '레고랜드' : e.name)}</th>${[3, 4, 5, Infinity].map((n) => `<td>${count(e.park, n)}</td>`).join('')}</tr>`,
   )
   .join('')}</tbody></table></div>
 <p>표의 단위는 답변 수예요. 예를 들어 ‘4곳’은 처음 네 곳 안에 그 공원이 나온 답변을 뜻해요.</p>
 <h2>왜 공식 순위와 답변 수가 다른가요?</h2>
 <p>같이타는 <a href="https://www.genrank.com/data/api" target="_blank" rel="noopener noreferrer">GenRank.com API</a>에서 받은 한국어 전국 질문의 성공 답변을 가중치와 관계없이 하나씩 세요. ${rank.weeks.map((w) => shortDate(w.week) + ' 주 ' + w.patterns.reduce((a, p) => a + p.count, 0) + '개').join(' · ')}예요. ${rank.week === '2026-12-20' ? '같은 시점의 공식 질문 페이지는 브랜드별로 최대 24개를 바탕으로 순위를 매겨요.' : ''}</p>
 ${rank.weeks.length === 4 ? `<p>첫 주를 뺀 ${n}개 답변도 따로 봤어요. 레고랜드가 처음 세 곳 안에 나온 답변은 ${count('legoland', 3, false, recent)}개, 네 곳 안에 나온 답변은 ${count('legoland', 4, false, recent)}개예요.</p>` : ''}
 <h2>이름과 순서는 어떻게 셌나요?</h2>
 <p>각 답변에서 GenRank.com API가 매긴 등장 순서(rank)를 사용했어요. 다른 공원을 먼저 지우고 순서를 당기지 않아요. 답변 길이와 측정 주별 답변 수가 달라도 한 답변은 한 번만 세요.</p>
 <p>춘천 레고랜드는 ${entities
   .slice(2, 5)
   .map((e) => brand(e))
   .join(
     ' · ',
   )} 중 가장 먼저 나온 위치를 써요. 지역이 없는 ${brand(entities[5])}까지 포함하면 네 곳 안에 나온 답변은 ${count('legoland', 4)}개에서 ${count('legoland', 4, true)}개가 돼요.</p>
 <p>같은 AI가 여러 주에 걸쳐 답했을 수 있어요. 이 결과는 해당 표본에서 관찰한 값이며 새 답변의 확률이나 공원의 인기 순위를 뜻하지 않아요.</p><p>${question(rank)} · ${category} · <a href="../../data/genrank.json">계산에 쓴 집계 파일</a></p>`;
}
