// Replay the *same* answers. Each hit is one answer, irrespective of ties.
// Example: a park in fourth position must never be promoted when an earlier
// park is outside the set of five we can currently check.
import { esc, icon } from './ui.mjs';
import { metric, resultSources } from './sources.mjs';
import { wishFor } from './halves.mjs';
import { nameLink } from './ferris.mjs';

export function firstParkTest(row) {
  if (!row?.result || !row.total || !row.pair?.pick) return null;
  const base = row.pair.votes.rows;
  const backup = row.result.votes.rows;
  if (base.length !== backup.length) return null;
  const totals = [0, 0, 0];
  const samples = [];
  let total = 0;
  const rows = base.map((a, index) => {
    const b = backup[index];
    if (a.week !== b.week || a.count !== b.count || a.positions.join() !== b.positions.join()) return null;
    const flags = [a.earliest === 1, b.earliest === 1, Number.isFinite(b.earliest)];
    total += a.count;
    flags.forEach((hit, i) => {
      if (hit) totals[i] += a.count;
    });
    // An unambiguous actual first park and an actual replacement route.
    if (flags[0] && !flags[1] && flags[2] && a.winners.length === 1 && b.winners.length === 1) {
      const option = row.result.options.find((t) => t.pick.id === a.winners[0].pick.id);
      const next = row.result.options.find((t) => t.pick.id === b.winners[0].pick.id);
      const missing = option?.trials.findIndex((trial) => !trial);
      if (missing >= 0 && next?.trials.length === 2 && next.trials.every(Boolean))
        samples.push({
          index,
          week: a.week,
          first: option.pick,
          failed: option.pick.items[missing],
          next,
          order: b.earliest,
        });
    }
    return { flags, count: a.count };
  });
  if (total !== row.total || rows.some((r) => !r)) return null;
  const sample = samples.find((s) => s.next.pick.id === row.pick?.id) || samples[0];
  return { totals, total, rows, sample, choices: row.choices };
}

const attraction = (x) =>
  `<a href="${esc(x.ride.source)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}${icon('link')}</a>`;

const titles = ['두 기구만', '한 대가 쉬면', '끝까지 찾기'];
const lines = [
  '첫 공원에서 두 종류를 다 탈 수 있는 답변',
  '첫 공원에서 어느 한 대가 쉬어도 바꿔 탈 수 있는 답변',
  '뒤에 나온 공원까지 보면 대안이 있는 답변',
];

export function proofStep(proof, rank, stage) {
  if (!proof || !Number.isInteger(stage) || stage < 0 || stage > 2) return '';
  const { totals, total, rows, sample } = proof;
  const n = totals[stage];
  const holes =
    total <= 30
      ? `<span class="punches" aria-hidden="true" style="--per-row:${Math.min(total, Math.ceil(total / 2))}">${rows
          .map((r) => (r.flags[stage] ? '<i class="punched"></i>' : '<i></i>').repeat(r.count))
          .join('')}</span>`
      : '';
  let example = '';
  if (sample) {
    const { first, failed, next, order, week, index } = sample;
    // If the first park lacks a fallback car, show the car at the next one.
    // Ride order can change between parks.
    const kind = proof.choices.map(wishFor).find((w) => w.ids.includes(failed.ride.id));
    const swap = next.trials.find((t) => kind?.ids.includes(t.without.ride.id)) || next.trials[0];
    const descriptions = [
      `첫 추천은 ${nameLink(first)}예요. 두 기구 모두 일정에 들어가요.<br>${attraction(first.items[0])} + ${attraction(first.items[1])}`,
      `${nameLink(first)}에서 ${attraction(failed)} 운휴를 가정했어요. 다른 한 대는 그대로 두고 같은 종류로 바꿀 수 있는 기구를 찾지 못했어요.`,
      `${metric(rank, order + '번째', week)} 추천인 ${nameLink(next.pick)}에는 대안이 있어요.<br>${attraction(swap.without)} 운휴 → ${attraction(swap.replacement)}`,
    ];
    example = `<div class="sample-stub"><div>${metric(rank, week + ' 측정 주', week)} · 답변 한 개</div>
      <p>${descriptions[stage]}</p>
      <button type="button" data-sample="${index}" aria-haspopup="dialog">이 답변의 추천 순서 보기 ${icon('arrow')}</button></div>`;
  }
  return `<div class="punch-body" data-proof-stage="${stage}">
    <p>${lines[stage]}</p>
    <strong>${metric(rank, n + '개')} <small>/ ${metric(rank, total + '개')}</small></strong>
    ${holes}
    ${example || '<p class="punch-note">같은 답변에서 조건에 맞는 공원이 여럿이어도 한 번만 세요.</p>'}
  </div>`;
}

export function firstProof(row, rank) {
  const test = firstParkTest(row);
  if (!test) return '';
  const { totals, total } = test;
  const count = (n) => metric(rank, n + '개');
  const wishes = row.choices.map((c) => esc(wishFor(c).title)).join(' + ');
  return `<section class="first-test" aria-labelledby="first-park-question">
    <div class="first-intro">
      <strong>만 ${row.family.age}세 · ${row.family.height}cm · ${wishes}</strong>
      <h2 id="first-park-question">AI가 처음 꼽은 공원,<br>한 대가 쉰다면?</h2>
      <p>AI 답변 ${count(total)}에서 첫 번째 공원만 봤어요. 두 종류를 다 탈 수 있는 답변은 ${count(totals[0])}, 운휴에 대비해 대안까지 있는 답변은 <b>${count(totals[1])}</b>예요.</p>
      <p>뒤에 나온 공원까지 살펴보면 답변 <b>${count(totals[2])}</b>에서 대안을 찾을 수 있어요.</p>
      ${resultSources(rank)}
      <p class="punch-note">다섯 공원의 수록 기구와 보호자 한 명을 기준으로 계산했어요. 두 기구 중 한 대가 쉬면 그 기구만 같은 종류로 바꿔요. 당일 운행은 공원에 확인하세요.</p>
    </div>
    <div class="punch-ticket">
      <div class="punch-choices" role="group" aria-label="같은 답변을 비교할 조건">
        ${titles.map((label, i) => `<button type="button" data-proof="${i}" aria-pressed="${i === 1}" aria-controls="first-result">${label}</button>`).join('')}
      </div>
      <div id="first-result" role="status" aria-atomic="true">${proofStep(test, rank, 1)}</div>
    </div>
  </section>`;
}
