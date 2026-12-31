// The same computation is used in print and on the phone. Three faces on
// one portrait A4 page. Both outside panels fold behind the centre ticket.
import { rule } from './compare.mjs';
import { brandOf, parkLabel } from './halves.mjs';
import { wishes } from './wish-types.mjs';
import { picture } from './fair-art.mjs';
import { metric, sourceLink } from './sources.mjs';
import { brand, esc, measurementRange } from './ui.mjs';
const art = (ride) => wishes.find((w) => w.ids.includes(ride.id));

export const paperStyle = `
.fold-only{display:none}
.fold-how{border:1px dashed #487e68;border-radius:12px;padding:10px 13px;background:#fffef7;margin:14px 0;font-size:14px}
.fold-how b{display:block}
@page{size:A4 portrait;margin:12mm 12mm}
@media print{
 html,body{width:auto;background:white;margin:0;padding:0;}
 main{display:none!important}
 .fold-only{display:grid;height:271mm;grid-template-rows:87mm 99mm 85mm;margin:0;color:#103c31;font-size:10pt;line-height:1.36;print-color-adjust:exact;-webkit-print-color-adjust:exact;}
 .fold-only article{position:relative;box-sizing:border-box;padding:5mm 4mm;border:1px solid #739485;break-inside:avoid;display:flex;flex-direction:column;justify-content:space-between;gap:1.5mm;}
 .fold-only article+article{border-top:0}
 .fold-only article:not(:last-child){border-bottom:2px dashed #103c31}
 .fold-only article:not(:last-child)::after{content:'뒤로 접는 선';position:absolute;bottom:-2.5mm;right:5mm;background:white;border:1px solid #426554;padding:.5mm 3mm;border-radius:9mm;font-size:8pt;z-index:1}
 .fold-only a{color:#103c31;text-decoration:none}
 .fold-only .lineup{display:flex;align-items:center;justify-content:space-between;gap:2mm}
 .fold-only h2{font-size:16pt;line-height:1.12}
 .fold-only .where{background:#fee39c;border:1px solid #103c31;border-radius:8mm;padding:1.8mm 3mm;font-weight:750;font-size:11pt;}
 .fold-only article:nth-child(2){background:#fffbea}
 .fold-only article:nth-child(2) .where{background:#b9f3da}
 .fold-only .slots{display:grid;grid-template-columns:1fr 1fr;gap:3mm;flex:1;max-height:44mm}
 .fold-only .slot{padding:2mm 3mm;border:1px solid #688b7f;border-radius:3mm;display:flex;flex-direction:column;justify-content:center;gap:1mm}
 .fold-only .slot .picture{width:10mm;height:10mm}
 .fold-only .slot b{font-size:12pt}
 .fold-only .slot time{font-size:11pt}
 .fold-only .slot span{font-size:9pt}
 .fold-only .instruction{font-size:10pt;font-weight:700}
 .fold-only .credit{font-size:8pt;line-height:1.3}
 .fold-only .slot .write-in{border:1px solid;border-radius:50%;width:6mm;height:6mm;flex:none;}
}`;
export function printableTicket(plan, sample) {
  const { pick, trials } = plan.option;
  const rank = plan.result.rank;
  const source = sourceLink(rank.source, '출처: GenRank.com', 'credit');
  const place = brand(brandOf(pick), parkLabel(pick));
  const credit = `${source} · ${esc(measurementRange(rank))} 측정 주 · ${metric(rank, Number(plan.votes.selected.votes.toFixed(2)) + '표')} · ${sample ? '예시 일정' : '가족 일정'} · 입장권 아님`;
  const ride = (
    i,
  ) => `<div class="slot"><div class="lineup">${picture(art(i.ride))}<time>${esc(i.from)} 예상</time><div class="write-in"></div></div><b>${esc(i.title)}</b>
  <span>${esc(i.ride.zone)} · ${esc(rule(i.ride))}</span></div>`;
  const side = (index, label) => {
    const base = index === -1;
    const current = base ? pick : trials[index];
    const title = base ? '약속한 두 기구' : esc(pick.items[index].title) + ' 운휴 시';
    const instruction = base
      ? '탄 기구의 ○에 표시하세요. ' +
        esc(pick.items[0].title) +
        ' 운휴는 위쪽, ' +
        esc(pick.items[1].title) +
        ' 운휴는 아래쪽을 펼쳐요.'
      : '한 대만 쉴 때의 예상 일정이에요. 공원에서 실제 운행과 탑승 조건을 확인하세요.';
    const fallback = `${ride(pick.items[1 - index] || pick.items[0])}<div class="slot">같은 공원에서 바꿔 탈 기구를 찾지 못했어요. 현장에서 확인하세요.</div>`;
    return `<article><div class="lineup"><h2>${label} · ${title}</h2><span class="where">${place}</span></div>
    <div class="slots">${current ? current.items.map(ride).join('') : fallback}</div><div class="instruction">${instruction}</div>
    <div class="credit">같이타 · ${credit}</div></article>`;
  };
  return `<div class="fold-only">${side(0, '위')}${side(-1, '가운데')}${side(1, '아래')}</div>`;
}
