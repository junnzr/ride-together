import { teaser } from './centimetre.mjs';
import { boxOffice } from './booking.mjs';
import { riskPanel } from './rehearsal.mjs';
import { attribution } from './sources.mjs';
import { answerDeck, punchStrip } from './punches.mjs';
import { brand, esc, icon, stamp, measurementRange } from './ui.mjs';
import { wishes } from './wishes.mjs';
import { picture, rider, turnIcon, rail } from './fair-art.mjs';
import { joinTickets, sampleFamily, wishFor, parkLabel, brandOf } from './halves.mjs';
import { metric, sourceLine, sourceLink, categoryURL } from './sources.mjs';
import { entities } from './positions.mjs';
import { rule } from './compare.mjs';

const names = ['아이', '어른'];
const park = (p) => brand(brandOf(p), parkLabel(p));
const number = (n) => Number(n.toFixed(2)).toLocaleString('ko-KR');
const punched = `<span class="punch" aria-hidden="true"></span>`;
export const intro = `<h1>우리, <em>어디로 갈까?</em></h1><p>표 사기 전, 아이가 두 기구를 다 탈 수 있는 공원을 찾아요.</p>`;
export const familyText = (f, example) =>
  `${icon('ruler')} ${example ? '예시 · ' : ''}${f.height}cm · 만 ${f.age}세 <b>바꾸기</b>`;
export const flipText = (face) => `${turnIcon} ${face ? '나란히 보기' : '마주 앉기'}`;
export function half(side, id) {
  const wish = wishFor(id);
  const menu = side ? [4, 3, 5, 0, 1, 2] : [0, 1, 2, 4, 3, 5];
  return `<div class="stub-head"><span><i></i>${names[side]}의 한 표</span><small>${wish ? '선택 완료' : '그림 하나를 콕!'}</small></div>
   ${
     wish
       ? `<div class="folded">
     <span class="envelope">${rider(side)}</span><strong>이제 ${side ? '아이' : '어른'} 차례예요</strong>
     <div><button type="button" data-undo="${side}" aria-label="${names[side]} 표 다시 고르기">${icon('reset')} 다시 고르기</button>
     <button type="button" data-invite="${side}">${icon('share')} 반쪽 보내기</button></div>
     <small>링크에는 고른 그림만 담겨요.</small>
    </div>`
       : `<div class="picture-keys">${menu
           .map((n) => {
             const w = wishes[n];
             return `<button type="button" data-side="${side}" data-choice="${w.id}" aria-label="${names[side]} · ${w.title}">${picture(w)}<span>${w.title}</span></button>`;
           })
           .join('')}</div>`
   }
    <div class="stub-foot" aria-hidden="true"><span class="barcode"></span><span>GACHI &nbsp; / &nbsp; 0${side + 1}</span></div>`;
}
export const board = () => `<div class="press">
  ${[0, 1].map((side) => `<section aria-label="${names[side]}의 한 표" class="stub stub-${side}">${half(side)}</section>`).join('')}
  ${punched}</div>`;

export function cover(rank, parks) {
  const example = joinTickets(parks, rank, sampleFamily, ['coaster', 'car']);
  const v = example.votes;
  return `<header class="mast"><a class="word" href="./"><img src="assets/logo.svg" width="46" height="40" alt="">같이타<small>반쪽 티켓</small></a>
    <nav aria-label="주요 메뉴"><button id="my-ticket" type="button" hidden></button><a class="cm-jump" href="tear/">표 뜯기</a><a href="plan.html#height">키로 찾기</a><a href="plan.html#now">오늘 운행</a></nav></header>
  <main id="counter">
    <div class="sign">${rider(0)}<div id="intro">${intro}</div>${rider(1)}</div>
    <div class="switches"><button type="button" id="family-key" aria-haspopup="dialog">${familyText(sampleFamily, true)}</button>
      <button type="button" id="rotate" aria-pressed="false">${flipText(false)}</button>
      <button type="button" id="again" hidden>${icon('reset')} 처음부터</button></div>
    <div id="network" role="status" hidden><span></span> <button id="retry" type="button">다시 받기</button></div>
    <p id="announce" class="reader" role="status"></p>
    <div id="booth">${board()}</div>
    <div id="new-week" hidden></div><div id="message" role="status" hidden></div>
    <noscript>그림을 고르려면 자바스크립트를 켜 주세요. <a href="questions/domestic-parks/">공원별 자료를 바로 볼 수도 있어요.</a></noscript>
    <section id="cm-teaser" aria-label="아이 키로 달라지는 첫 추천">${teaser(parks, rank)}</section>
    <section id="example"><h2>예시 보기</h2>
    <button type="button" id="sample">${picture(wishes[0])} 롤러코스터 <span>+</span> ${picture(wishes[4])} 자동차 ${icon('arrow')}</button></section>
    <section id="story" aria-label="추천 근거"></section>
    <footer id="data">
      <div id="main-source">${sourceLine(rank)}</div>
      <details id="method"><summary>두 그림으로 공원을 어떻게 찾나요?</summary>
      <p>만 5세, 105cm 아이와 보호자 한 명이 10시에 입장해 17시 30분에 나오는 예시로 시작해요. 아이 키와 나이를 바꿀 수 있어요. 국내 공원 ${parks.length}곳의 시설 ${parks.reduce((s, p) => s + p.rides.length, 0)}개 중에서 아이가 탈 후보를 골라요. 어른이 고른 그림도 아이 기준이에요.</p>
      <p>같은 놀이공원에서 두 그림에 맞는 기구를 하나씩 넣어 봐요. 기구당 35분에 구역 이동과 휴식도 반영해요. 같은 그림을 골랐다면 한 번만 타면 돼요. 영업일, 계절 운휴, 좌석과 세부 제한은 방문 전 공원에 확인하세요.</p>
      <p>GenRank의 한국어 전국 측정 답변을 한 편씩 읽고, 이 일정이 가능한 공원 중 가장 먼저 나온 곳에 한 표를 줘요. 표가 가장 많은 곳이 목적지예요. 동점이면 하루에 더 많이 탈 수 있는 곳, 그래도 같으면 공원 식별자 순이에요. 공식 가중 순위와는 달라요.</p>
      <div id="example-proof">${v.split ? `<p>예를 들어 105cm·만 5세에 롤러코스터와 자동차를 고르면, 답변 ${metric(rank, v.total + '개')} 중 ${metric(rank, v.split + '개')}는 첫 세 곳에 두 종류가 따로 있어요. 한곳에서 둘 다 탈 수는 없어요. ${v.fourth ? `그중 ${metric(rank, v.fourth + '개')}는 네 번째에 두 표가 만나요.` : ''}</p>${sourceLine(rank)}` : ''}</div>
      <a href="questions/domestic-parks/">주별 답변과 공원 이름을 센 방법 보기 ${icon('arrow')}</a></details>
    </footer>
  </main>
  <footer class="bottom"><nav aria-label="더 보기"><a href="tear/">표 뜯어 보기</a><a href="ruler/">문틀 매표소</a><a href="one-cm/">1cm 비교</a><a href="plan.html#family">가족 조건 비교</a><a href="plan.html#backup">운휴 대비</a><a href="plan.html#course">하루 코스</a><a href="plan.html#next">다음 나들이</a><a href="one-cm/demo/">1cm 시연</a><a href="demo/">반쪽 티켓 시연</a></nav><small>그림을 고를 때 아이 정보는 이 기기에만 머물러요.</small></footer>
  <div class="scenery">${rail()}${rail()}</div>
  <dialog id="settings" aria-labelledby="settings-title"><form id="family-form">
    <h2 id="settings-title">우리 아이 기준으로</h2><p id="pair-label" hidden>롤러코스터와 자동차를 한 공원에서 탈 수 있는지 확인해요.</p><p>보호자 한 명과 방문할 때의 예상이에요.</p>
    <div class="two-fields"><label>아이 키 (cm)<input name="height" type="number" min="40" max="220" step="1" inputmode="numeric" value="105" required></label><label>만 나이 (세)<input name="age" type="number" min="0" max="17" step="1" inputmode="numeric" value="5" required></label></div>
    <p>만 3세 미만이거나 키가 80cm 미만인 경우에는 공원에 직접 확인해 주세요.</p>
    <div><button id="dismiss" type="button">취소</button><button class="solid" type="submit">적용하기</button></div>
    <a href="plan.html#family">아이 둘 이상이거나 보호자가 더 있다면 ${icon('arrow')}</a>
  </form></dialog>`;
}

const condition = (r) => {
  if (r.note?.includes('어린이 전용')) return '어린이 전용';
  if (r.state === 'guardian') return (r.adultAge ? '만 ' + r.adultAge + '세 이상 ' : '') + '보호자 동반';
  if (r.max != null) return r.max + 'cm 이하';
  return '키 기준 충족';
};
export function slip(pair, done, rank, face = false) {
  const { pick, items, same, choices } = pair;
  const all = items.every((i) => done.includes(i.ride.id));
  const amount = items.filter((i) => done.includes(i.ride.id)).length;
  return `<article class="issued" aria-label="우리의 약속표">
    <div class="ticket-head"><span>${stamp(pick.id)}<b>${park(pick)}</b></span>${face ? `<button type="button" class="straight" id="straight">${turnIcon} 나란히 보기</button>` : `<small>${esc(pick.park.region)} · 예상 일정</small>`}</div>
    <div class="ticket-source">${pair.votes.selected.votes > 0 ? metric(rank, number(pair.votes.selected.votes) + '표') : ''} ${sourceLink(rank.source, '출처: GenRank.com · 질문', 'question')} ${sourceLink(categoryURL, '카테고리', 'category')}<span>${esc(measurementRange(rank))} 측정 주</span></div>
    <div class="coupons${face ? ' across' : ''}">${items
      .map((item, side) => {
        const w = wishFor(choices[side]);
        const { ride } = item,
          checked = done.includes(ride.id);
        return `<section class="coupon stub-${side}">
      <p class="print-only"><b>${esc(parkLabel(pick))}</b> · ${names[side]}의 약속</p>
      ${face ? `<strong class="both-park">${park(pick)} · 예상 일정</strong>` : ''}
      <div class="choice-label">${picture(w)} <span>${names[side]}의 한 표 <b>${w.title}</b></span></div>
      <div class="ride-info"><h3><time>${item.from}</time><a href="${esc(ride.source || pick.park.source)}" target="_blank" rel="noopener noreferrer">${esc(item.title)}${icon('link')}</a></h3>
      <p>${esc(ride.zone)} · <b>${esc(condition(ride))}</b></p></div>
      <button type="button" data-stamp="${side}" aria-label="${names[side]} 표 · ${esc(item.title)} 탔어요" aria-pressed="${checked}">${checked ? icon('check') : '<span class="star-hole">' + icon('star') + '</span>'}${checked ? '탔어요!' : '도장 찍기'}</button>
      <p class="print-only">탑승 전 현장 확인 · 입장권으로 쓸 수 없어요.</p>
      </section>`;
      })
      .join('')}${punched}</div>
    <div class="ticket-tail">
      <p class="prompt">${all ? '약속을 다 지켰어요!' : amount ? '다음은 ' + esc(items.find((i) => !done.includes(i.ride.id)).title) + ' 차례예요.' : same ? '같은 그림을 골랐어요! 한 번 타면 두 표에 도장이 찍혀요.' : '타고 나서 각자 표에 도장을 찍어 보세요.'}</p>
      <p class="safe">아이 기준 · 보호자 1명 · 운행과 탑승 조건은 현장에서 확인하세요.</p>
      <div class="tools"><button type="button" id="keep">${icon('ticket')} 이 기기에 저장</button><button id="print-ticket" type="button">${icon('print')} 두 장 인쇄</button>
       <button type="button" class="solid" id="course">하루 코스 · ${pick.trip.rideCount}개 ${icon('arrow')}</button>${boxOffice(pick.park)}</div>
       <a class="fail-link" href="#re-title">이 기구가 쉬면? 대안 찾기 ↓</a>
    </div>
    <div class="print-only">${sourceLine(rank, [brandOf(pick)])}</div>
    </article>`;
}
export function noMatch(pair) {
  const child = pair.state.children[0];
  const uncertain = child.height < 80 || child.age < 3;
  const options = pair.fixes.map(
    (f) =>
      `<button type="button" data-fix="${f.id}" data-for="${f.side}">${picture(wishFor(f.id))}<span>${names[f.side]} 표를 <b>${wishFor(f.id).title}</b>로 바꾸기<small>${esc(parkLabel(f.pick))}에서 두 가지 가능</small></span>${icon('arrow')}</button>`,
  );
  return `<section class="no-match">
   <h2>${pair.choices.map((x) => wishFor(x).title).join(' + ')}</h2>
   <p>${uncertain ? '만 3세 미만이거나 키가 80cm 미만이면 자동으로 추천하기 어려워요. 공원에 직접 확인해 주세요.' : '수록한 다섯 공원에서 지금 조건에 맞는 한 곳을 찾지 못했어요.'}</p>
   ${options.length ? `<h3>한 표만 바꿔 볼까요?</h3><div class="fixes">${options.join('')}</div>` : ''}
   <button type="button" class="solid" id="back-pair">그림 다시 고르기 ${icon('arrow')}</button>
   </section>`;
}

export function resultTitle(pair, done) {
  if (!pair.pick) return '<h1>두 표가 만날 곳을<br>아직 찾지 못했어요</h1>';
  const all = pair.items.every((i) => done.includes(i.ride.id));
  return `<h1>${all ? '두 표에 <em>도장 쾅!</em>' : pair.same ? '마음이 <em>통했어요!</em>' : '두 표가 <em>만났어요!</em>'}</h1>`;
}

// One card per distinct answer pattern in a given week. Repeated patterns
// carry their true multiplicity, without inferring model identity or original text.
export function journeyCards(pair) {
  const { example, rows } = pair.votes;
  return example ? [example, ...rows.filter((r) => r !== example)] : [];
}
function originalBrand(p, row) {
  const pos =
    row.winners.find((x) => x.pick.id === p.id)?.place ?? row.alone.find((a) => a?.pick.id === p.id)?.place;
  return entities.find((e, i) => e.park === p.id && row.positions[i] === pos) || brandOf(p);
}
function originalPark(p, row) {
  return brand(originalBrand(p, row), parkLabel(p));
}
export function receipt(pair, rank, opened = false, index = 0) {
  const deck = answerDeck(pair.votes);
  const r = deck[index];
  if (!r) return '';
  const found = Number.isFinite(r.earliest);
  const split = r.kind === 'split';
  const which = r.winners.find((t) => t.pick.id === pair.pick?.id) || r.winners[0];
  const one = r.alone
    .map(
      (a, i) => `<div class="stop">${picture(wishFor(pair.choices[i]))}
    <span>${a ? `${metric(rank, a.place + '번째', r.week)} ${originalPark(a.pick, r)}<small>${esc(a.pick.items[0].title)}</small>` : '첫 세 곳에 없음'}</span></div>`,
    )
    .join('');
  const answer = found
    ? `<div class="station">${stamp(which.pick.id)}<span>${metric(rank, r.earliest + '번째', r.week)} ${originalPark(which.pick, r)}<small>${which.pick.items.map((x) => esc(x.title)).join(' · ')}</small></span></div>`
    : pair.same
      ? '<p>이 답변에는 고른 기구를 탈 수 있는 공원이 없어요.</p>'
      : '<p>이 답변에는 두 가지를 한곳에서 탈 수 있는 공원이 없어요.</p>';
  const rows = [...r.alone.map((x) => x?.pick), which?.pick].filter(Boolean).map((p) => originalBrand(p, r));
  return `<div class="journey">
    <h3>${split ? '한 답변에서 갈라진 두 표' : found ? '한 답변에서 두 표가 만난 순서' : '한 답변을 끝까지 따라가 봤어요'}</h3>
    <p>${metric(rank, r.week + ' 측정 주 · 질문 원문', r.week)} · ${r.count > 1 ? '같은 순서 ' + r.count + '개' : '한 답변의 순서'}</p>
    ${
      split
        ? `<div class="stops">${one}</div>
    <div class="junction" aria-hidden="true"><svg viewBox="0 0 360 40" preserveAspectRatio="none"><path d="M90 0Q90 20 135 20T180 40M270 0Q270 20 225 20T180 40"/></svg></div>`
        : ''
    }
    ${split && found && !opened ? `<button type="button" id="extend" class="solid">${r.earliest}번째 공원까지 펼치기 ${icon('down')}</button>` : answer}
    ${split && found && opened ? '<button id="fold" type="button">처음 세 곳만 보기</button>' : ''}
    ${
      deck.length > 1
        ? `<div class="pager"><button type="button" data-card="${(index + deck.length - 1) % deck.length}" aria-label="이전 순서">${icon('arrow')}</button>
    <span aria-live="polite">${pair.votes.total <= 36 ? '답변' : '추천 순서'} ${index + 1} / ${deck.length}</span>
    <button type="button" data-card="${(index + 1) % deck.length}" aria-label="다음 순서">${icon('arrow')}</button></div>`
        : ''
    }
    <p class="small-note">공원 순번은 AI 답변 그대로예요. 놀이기구는 같이타가 연결했어요.</p>
    ${sourceLine(rank, rows, r.week)}
  </div>`;
}

function explanation(pair, rank) {
  const v = pair.votes;
  const link = (n) => metric(rank, n + '개');
  if (!v.total) return '<p>추천 순서를 확인할 수 없어 탑승 조건과 하루 일정만으로 골랐어요.</p>';
  const first = `AI 답변 ${link(v.total)} 중 ${link(v.together)}에서 처음 세 곳 안에 두 가지를 모두 탈 수 있는 공원을 찾았어요.`;
  if (v.split) {
    const all = v.together + v.split;
    return `<p>처음 세 곳 안에서 두 기구를 모두 찾은 답변은 ${link(all)}예요. 그중 <strong>${link(v.split)}</strong>는 두 기구가 서로 다른 공원에 있어요.</p>`;
  }
  if (pair.same)
    return `<p>AI 답변 ${link(v.total)} 중 ${link(v.together)}는 처음 세 곳에 고른 기구가 있는 공원이 나와요.</p>`;
  return `<p>${first}</p>`;
}

export function proofSheet(pair, rank) {
  const { votes: v, pick } = pair;
  const relevant = v.tally.map((t) => brandOf(t.pick));
  const tally = v.tally
    .map((t) => `<li>${park(t.pick)} ${metric(rank, number(t.votes) + '표')}</li>`)
    .join('');
  const pages = (rank.weeks ?? [])
    .map((w) => {
      const subset = v.rows.filter((r) => r.week === w.week);
      const sum = (rows) => rows.reduce((s, r) => s + r.count, 0);
      const winners = v.tally
        .map(({ pick: p }) => {
          const votes = subset.reduce(
            (s, r) => s + (r.winners.some((t) => t.pick.id === p.id) ? r.count / r.winners.length : 0),
            0,
          );
          return votes ? `<span>${park(p)} ${metric(rank, number(votes) + '표', w.week)}</span>` : '';
        })
        .join(' ');
      return `<li><b>${metric(rank, w.week + ' 측정 주', w.week)}</b><div>답변 ${metric(rank, sum(subset) + '개', w.week)} · 한곳 ${metric(rank, sum(subset.filter((r) => r.kind === 'together')) + '개', w.week)} · 따로 ${metric(rank, sum(subset.filter((r) => r.kind === 'split')) + '개', w.week)} · 한쪽 이상 없음 ${metric(rank, sum(subset.filter((r) => r.kind === 'missing')) + '개', w.week)}</div><div>${winners || '두 표를 함께 쓸 곳이 없었어요.'}</div></li>`;
    })
    .join('');
  return `<details class="breakdown"><summary>이 공원으로 정한 이유</summary>
    <p>두 그림을 한 일정에 넣을 수 있는 공원 중 각 답변에 가장 먼저 나온 곳이 한 표를 받아요. 같은 순번은 표를 나눠 갖고, 맞는 곳이 없는 답변은 집계에만 남겨요.</p>
    <ul class="vote-line">${tally}<li>해당 없음 ${metric(rank, v.untallied + '개')}</li></ul>
    <p>처음 세 곳만 보면 한 공원에서 둘 다 되는 답변이 ${metric(rank, v.together + '개')}, 따로만 되는 답변이 ${metric(rank, v.split + '개')}, 한 가지 이상을 찾지 못한 답변이 ${metric(rank, v.missing + '개')}예요.</p>
    ${sourceLine(rank, relevant)}
    ${v.split ? `<p>서로 다른 공원에서만 탈 수 있던 ${metric(rank, v.split + '개')} 중 ${metric(rank, v.later + '개')}는 끝까지 읽으면 한곳에서 만나요. 나머지 ${metric(rank, v.split - v.later + '개')}는 해당 공원이 답변에 없어요.</p>` : ''}
    <ul class="editions">${pages}</ul>
    <p>GenRank.com 공식 API의 한국어 전국 측정에서 성공한 답변마다 같은 비중을 줬어요. 같은 공원의 별칭은 첫 위치만 보고, 지역 표시 없는 레고랜드는 제외해요. 공식 가중 순위와 달라요.</p>
    <a href="questions/domestic-parks/">전체 질문 자료와 계산 방법 ${icon('arrow')}</a>
  </details>
  <details class="rules"><summary>${esc(parkLabel(pick))} 탑승 조건과 예상 시간</summary>
    <p>10:00 입장 · 17:30 퇴장 · 기구당 35분 · 구역 이동 15분 · 휴식 반영. 당일 운행 정보는 하루 코스에서 확인하세요.</p>
    ${pick.items.map((i) => `<p><b><a href="${esc(i.ride.source || pick.park.source)}" target="_blank" rel="noopener noreferrer">${esc(i.title)} 공식 안내 ${icon('link')}</a></b><br>${esc(rule(i.ride))}</p>`).join('')}
    <a href="parks/${pick.id}/">수록한 전체 탑승 기준 ${icon('arrow')}</a>
  </details>`;
}

export function evidenceFor(pair, rank) {
  if (!pair.pick) return '';
  const { votes: v, pick } = pair;
  const lead =
    v.selected.votes > 0
      ? `<p class="ballot">${park(pick)} · ${pair.same ? '선택한 기구를 탈 수 있는' : '두 가지가 다 되는'} 첫 공원으로 ${metric(rank, number(v.selected.votes) + '표')}${v.tally.filter((t) => t.votes === v.selected.votes).length > 1 ? ' (공동 1위)' : ''}</p>`
      : '<p>AI 답변에 해당 공원이 없어 하루 코스로 골랐어요.</p>';
  return `<section class="why" data-park="${pick.id}">
    <div class="finding"><h2>${v.split ? 'AI 추천, 세 곳만 보면 될까요?' : pair.same ? '둘이 고른 기구, 어디에 있을까요?' : '두 표가 어디서 만났을까요?'}</h2>
    ${explanation(pair, rank)}
    ${attribution(rank)}
    <div id="punch-strip">${punchStrip(pair, rank)}</div>${lead}
    ${sourceLine(rank, [brandOf(pick)])}</div>
    <div id="journey-panel">${receipt(pair, rank)}</div>
  </section>${riskPanel(pair, rank)}<div id="spare-slot"></div><div id="growth-preview"></div>${proofSheet(pair, rank)}`;
}
