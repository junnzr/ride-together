// Physical coordinates are millimetres. Both print and the local PDF use this
// one drawing. The registration mark is separate from the outside of the paper.
import { paperQR, returnLink } from './paper-qr.mjs';
import { brandURL } from './ui.mjs';
import { brandOf } from './halves.mjs';
import { esc, icon, measurementRange } from './ui.mjs';
import { wishFor, parkLabel } from './halves.mjs';
import { resultSources, categoryURL, metric } from './sources.mjs';
import { nameLink, countLabel, rabbit } from './ferris.mjs';

const ink = '#123d32',
  teal = '#00604d',
  red = '#b93919',
  green = '#e0f6e7',
  yellow = '#ffd268',
  ivory = '#fff9eb';
const rect = (x, y, w, h, fill = 'none', stroke = ink, sw = 0.37, r = 0, attrs = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${attrs}/>`;
const path = (d, stroke = ink, w = 0.32, fill = 'none', dashed = '') =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}" ${dashed ? 'stroke-dasharray="' + dashed + '"' : ''}/>`;
const text = (x, y, label, size = 3.4, weight = 620, color = ink, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" letter-spacing="-0.07">${esc(label)}</text>`;
const mid = (x, y, s, size, weight, color) => text(x, y, s, size, weight, color, 'middle');
const tag = (x, y, n) =>
  `<circle cx="${x}" cy="${y}" r="3.3" fill="${ink}"/>${mid(x, y + 1.2, n, 3.4, 820, '#fff')}`;
const mascot = (x, y, w) =>
  rabbit.replace('<svg class="clerk"', `<svg x="${x}" y="${y}" width="${w}" height="${(w * 94) / 132}"`);
const cut = (x, y, w, h) => rect(x, y, w, h, 'none', ink, 0.44);
const titles = (mark) => mark.choices.map((id) => wishFor(id).title).join(' + ');
const score = (stop) => (stop.count ? countLabel(stop.count) + '표' : stop.pick ? '코스' : '–');
const hint = (stop) => (stop.pick ? parkLabel(stop.pick) : stop.pair.pick ? '대안 부족' : '후보 없음');
const header = (mark) => `만 ${mark.age}세 · ${titles(mark)}`;

export function sheetArt(rows, rank, mark) {
  if (rows.length !== 21 || rows.some((s, i) => !s || s.family.height !== rows[0].family.height + i))
    throw Error('Incomplete ruler');
  const now = rows.find((s) => s.family.height === mark.height);
  const start = rows[0].family.height;
  if (!now) throw Error('Missing current mark');
  const links = [];
  function link(url, box, html) {
    if (!url?.startsWith('https://')) return html;
    links.push({ url, box });
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${html}</a>`;
  }
  const brand = (stop, box, html) => link(stop.pick ? brandURL(brandOf(stop.pick)) : null, box, html);
  const source = (box, html) => link(rank.source, box, html);
  const line = (box, html) => source(box, html);
  const band = rows
    .slice()
    .reverse()
    .map((stop, i) => {
      const cm = stop.family.height,
        y = 48 + 10 * i;
      const label = hint(stop);
      const selected = cm === mark.height;
      const didChange = i > 0 && hint(rows[21 - i]) !== label;
      return `<g data-cm="${cm}" data-line="${y}">
     ${rect(11.3, y - 4.99, 65.4, 9.98, selected ? yellow : i % 2 ? ivory : '#fff', 'none')}
     ${didChange ? path(`M12 ${y - 5}H76`, ink, 0.42, 'none', '1.7 1') : ''}
     ${path(`M11 ${y}h${cm % 5 === 0 ? 6 : 4}`, selected ? red : ink, selected ? 0.75 : 0.41)}
     ${selected ? path(`M14 ${y - 2}l3 2-3 2Z`, red, 0.2, red) : ''}
     ${mid(22, y + 1.63, cm, 4.7, 830, selected ? red : ink)}
     ${brand(stop, [29, y - 4, 30, 8], mid(44, y + 1.53, label, 4.35, 780, stop.pick ? teal : ink))}
     ${source([59, y - 4, 16, 8], mid(66, y + 1.36, score(stop), 3.75, 760))}
    </g>`;
    })
    .join('');
  const key = `${rect(11, 13, 66, 270, '#fff', 'none')}
    ${rect(11.2, 13.2, 65.6, 21.6, green, 'none')}
    ${mid(44, 17.9, '이 끝에만 테이프', 2.85, 630, teal)}
    ${mid(44, 25.85, '같이타 놀이공원 자', 5.15, 880)}
    ${mid(44, 32, header(mark), 3.5, 750)}
    ${mid(22, 40, '키 (cm)', 3, 690)}${mid(44, 40, '운휴 대안까지', 3, 690)}${mid(66, 40, '받은 표', 3, 690)}
    ${band}
    ${path('M11 42.9H77M11 253H77')}
    ${source([12, 254, 64, 6], mid(44, 258.8, '출처: GenRank.com · 답변 ' + now.total + '개', 3.35, 790, teal))}
    ${source([12, 260, 64, 6], mid(44, 264.6, measurementRange(rank) + ' 측정 주', 3.05, 660))}
    ${mid(44, 270.25, '보호자 한 명 · 탑승은 현장 안내 우선', 3.15, 610)}
    ${rect(11.3, 275, 65.4, 7.7, green, 'none')}
    ${mid(44, 280.3, '이 끝에만 테이프', 2.85, 630, teal)}
    ${cut(11, 13, 66, 270)}`;
  const directions = `${mascot(87, 11.4, 19)}
    ${text(108, 20.9, '문틀에 붙이는 종이 매표소', 6.5, 870)}
    ${text(87, 31.5, 'A4 세로 · 실제 크기 100%로 인쇄하세요.', 4.15, 760)}
    ${text(87, 38, '아래 선을 자로 재어 5cm가 맞는지 확인하세요.', 3.65)}
    ${path('M88 44v6m0-3h50m0-3v6', ink, 0.55)}
    ${path('M98 45v4m10-4v4m10-4v4m10-4v4')}
    ${text(142, 48.5, '확인선 5cm', 3.8, 840, teal)}
    ${tag(90.5, 60, '1') + text(96, 61.5, '어른이 실선을 따라 오려요.', 4.45, 800)}
    ${text(96, 68, '왼쪽 자와 아래 매표소를 각각 잘라 내세요.', 3.7)}
    ${text(96, 74, '매표소 가운데 흰 창도 오려서 비워 두세요.', 3.7)}
    ${tag(90.5, 85, '2') + text(96, 86.5, '매표소로 자를 감싸요.', 4.45, 800)}
    ${text(96, 93, '매표소를 자 위에 올리고 양 날개를 점선을 따라', 3.7)}
    ${text(96, 99, '뒤로 접어요. 풀을 붙이지 않아야 움직여요.', 3.7)}
    ${tag(90.5, 110, '3') + text(96, 111.5, '창을 아이 키에 맞춰 밀어요.', 4.45, 800)}
    ${text(96, 118, `바닥에서 ${start}cm인 지점에 자의 ${start} 눈금을 맞춰요.`, 3.7)}
    ${text(96, 124, '양 끝만 붙이고, 잰 키를 창 안에서 찾아보세요.', 3.7)}
    ${text(96, 130, '소수점은 반올림하지 말고 현장에서 확인하세요.', 3.7)}`;
  const plan = now.pick
    ? now.result.chosen.trials
        .map((t, i) => {
          const base = t.without,
            other = t.replacement,
            y = 168 + 11 * i;
          return `${mid(93, y, String(i + 1), 3.6, 720)}
      ${link(base.ride.source, [97, y - 5, 43, 7], text(98, y, base.title, base.title.length > 10 ? 3.2 : 3.72, 720))}
      ${path(`M141 ${y - 1.2}h6m-1.7-1.5 1.7 1.5-1.7 1.5`)}
      ${link(other.ride.source, [150, y - 5, 45, 7], text(151, y, other.title, other.title.length > 10 ? 3.2 : 3.72, 740, teal))}`;
        })
        .join('')
    : text(
        93,
        171,
        now.pair.pick
          ? '다 타려면 두 기구의 운행을 먼저 확인하세요.'
          : '키와 나이, 두 기구의 공식 기준을 다시 확인하세요.',
        3.78,
        720,
      );
  const ticket = `${rect(87, 137, 111, 64, ivory, ink, 0.38, 3)}
    ${text(92, 146, `${mark.height}cm · 오늘의 약속`, 4.35, 830)}
    ${brand(now, [143, 139, 29, 9], mid(157, 146, hint(now), 4.6, 850, teal))}
    ${source([172, 139, 23, 9], mid(183.5, 146, score(now), 4.1, 780, red))}
    ${text(92, 152.5, header(mark) + ' · 보호자 한 명', 3.36, 620)}
    ${path('M87 156H198', ink, 0.32, 'none', '1.2 1')}
    ${now.pick ? text(98, 161.5, '타고 싶은 기구', 3.15, 630) + text(151, 161.5, '이 기구가 쉬면', 3.15, 650, teal) : ''}
    ${plan}
    ${path('M91 182.5H194', '#659983')}
    ${line([91, 184, 104, 6], text(92, 188.5, '출처: GenRank.com · ' + measurementRange(rank) + ' 측정 주', 3.37, 720, teal))}
    ${text(92, 195, '수록한 기구 기준 · 한 번에 한 대의 운휴만 가정해요.', 3.48, 640)}`;
  const info = `${text(87, 208, 'AI 답변에서 두 대안이 있는 첫 공원에 한 표씩 줬어요.', 3.46)}
    ${text(87, 214, '‘대안 부족’은 한쪽이라도 바꿔 탈 기구가 없는 경우예요.', 3.46)}
    ${text(87, 220, '‘후보 없음’은 두 종류를 함께 탈 곳을 못 찾았다는 뜻이에요.', 3.46)}
    ${link(categoryURL, [86, 221, 111, 6], text(87, 226, 'GenRank.com · 엔터테인먼트 시설 / 국내 테마파크 추천해 줘', 3.15, 690, teal))}`;

  // 68 mm between folds around a 66 mm strip. The 8 mm aperture is smaller
  // than one 10 mm pitch. Both ends can clear 7 mm tape tabs at full travel.
  const frame = `${rect(87, 229, 111, 54, yellow, 'none')}
    ${rect(87, 229, 21.5, 54, green, 'none') + rect(176.5, 229, 21.5, 54, green, 'none')}
    ${path('M108.5 229v54M176.5 229v54', ink, 0.4, 'none', '2 1.1')}
    ${mid(97.75, 254.4, '뒤로', 3.65, 720) + mid(97.75, 260, '접기', 3.65, 720)}
    ${mid(187.25, 254.4, '뒤로', 3.65, 720) + mid(187.25, 260, '접기', 3.65, 720)}
    ${mascot(111.6, 234, 21)}
    ${text(134, 240.2, '같이타', 4.35, 840)}
    ${text(134, 247, '1cm 매표소', 5.75, 870)}
    ${rect(111.5, 252, 62, 8, '#fff', ink, 0.44)}
    ${mid(142.5, 257.35, '이 안쪽을 오려 내세요', 3.6, 700, red)}
    ${link(returnLink, [112, 261, 19, 19], paperQR)}
    ${text(133, 267.9, '다음에 키를 재면', 3.95, 820)}
    ${text(133, 273.5, 'QR로 다시 열기', 3.65, 700)}
    ${text(133, 278.6, '키와 그림은 직접 선택', 2.95, 630)}
    ${cut(87, 229, 111, 54)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sleeve" width="210mm" height="297mm" viewBox="0 0 210 297" role="img" aria-label="21개 눈금과 접는 매표소 만들기 도안" font-family="Park, Apple SD Gothic Neo, Malgun Gothic, sans-serif" stroke-linejoin="round">
  <rect width="210" height="297" fill="white"/>${key}${directions}${ticket}${info}${frame}</svg>`;
  return { svg, links };
}

// Single-page PDF for phones without a printer. The paper is drawn at exactly
// 12 px/mm; the printed document and on-screen preview share the original SVG.
// Retain the question, brand and official ride links as PDF link annotations.
export function pageFile(jpeg, links) {
  const utf = (value) => new TextEncoder().encode(value);
  const pt = (mm) => Number(((mm * 72) / 25.4).toFixed(4));
  const w = pt(210),
    h = pt(297);
  const paint = `q ${w} 0 0 ${h} 0 0 cm /Paper Do Q\n`;
  const refs = links.map((_, i) => `${i + 6} 0 R`).join(' ');
  const objects = [
    ['<< /Type /Catalog /Pages 2 0 R >>'],
    ['<< /Type /Pages /Count 1 /Kids [3 0 R] >>'],
    [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Paper 4 0 R >> >> /Contents 5 0 R /Annots [${refs}] >>`,
    ],
    [
      `<< /Type /XObject /Subtype /Image /Width 2520 /Height 3564 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      jpeg,
      '\nendstream',
    ],
    [`<< /Length ${utf(paint).length} >>\nstream\n${paint}endstream`],
    ...links.map(({ url, box: [x, y, a, b] }) => {
      const href = new URL(url);
      if (href.protocol !== 'https:') throw Error('Unrecognized destination');
      const uri = href.href.replaceAll('(', '%28').replaceAll(')', '%29').replaceAll('\\', '%5C');
      return [
        `<< /Type /Annot /Subtype /Link /Rect [${pt(x)} ${pt(297 - y - b)} ${pt(x + a)} ${pt(297 - y)}] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`,
      ];
    }),
  ];
  const parts = [],
    offsets = [];
  let offset = 0;
  function add(item) {
    const data = typeof item === 'string' ? utf(item) : item;
    parts.push(data);
    offset += data.length;
  }
  add('%PDF-1.5\n%âãÏÓ\n');
  objects.forEach((o, i) => {
    offsets.push(offset);
    add(i + 1 + ' 0 obj\n');
    o.forEach(add);
    add('\nendobj\n');
  });
  const start = offset;
  add(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  offsets.forEach((o) => add(String(o).padStart(10, '0') + ' 00000 n \n'));
  add(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
async function drawPDF({ svg, links }) {
  // The only fetch is the local, static font. No family data ever leaves the page.
  const response = await fetch(new URL('./assets/GachiPark.woff2', import.meta.url), {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw Error('Unavailable font');
  const font = await new Promise((accept, reject) => {
    const reader = new FileReader();
    reader.onload = () => accept(reader.result);
    reader.onerror = reject;
    response
      .blob()
      .then((blob) => reader.readAsDataURL(blob))
      .catch(reject);
  });
  const render = svg
    .replace('width="210mm" height="297mm"', 'width="2520" height="3564"')
    .replace(
      'stroke-linejoin="round">',
      `stroke-linejoin="round"><style>@font-face{font-family:Park;font-weight:100 900;src:url("${font}") format("woff2")}</style>`,
    );
  const url = URL.createObjectURL(new Blob([render], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const bitmap = new Image();
    bitmap.src = url;
    await bitmap.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 2520;
    canvas.height = 3564;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.drawImage(bitmap, 0, 0, 2520, 3564);
    const encoded = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.97));
    canvas.width = canvas.height = 1;
    if (!encoded || encoded.type !== 'image/jpeg') throw Error('PDF image not available');
    return pageFile(new Uint8Array(await encoded.arrayBuffer()), links);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function paperPreview(body, rows, rank, mark) {
  const art = sheetArt(rows, rank, mark);
  const here = rows.find((s) => s.family.height === mark.height);
  const dialog = body.closest('dialog');
  body.innerHTML = `<p><b>${mark.height}cm · ${esc(header(mark))}</b></p>
  <p>${rows[0].family.height}~${rows.at(-1).family.height}cm · 보호자 한 명 · ${here.pick ? nameLink(here.pick) : hint(here)}</p>
  ${resultSources(rank)}
  <div class="r-tools">
  <a id="r-download" role="status" aria-disabled="true">PDF 준비 중</a>
  <button type="button" id="r-native">${icon('print')} 인쇄하기</button></div>
  <p id="r-print-notice" role="status"></p>
  <p class="fine-print">A4 세로, 실제 크기 100%로 인쇄하세요. 양쪽 날개를 뒤로 접어 자에 끼우고 창을 움직여요.</p>
  <div class="r-preview">${art.svg}</div>
  <details class="r-alt"><summary>21개 눈금을 글로 보기</summary>
  <ol>${rows.map((stop) => `<li>${stop.family.height}cm · ${stop.pick ? nameLink(stop.pick) : hint(stop)} · ${metric(rank, score(stop))}</li>`).join('')}</ol>
  </details>
  <p class="fine-print">파일에는 선택한 나이와 키가 들어가요. QR은 모두 같은 공개 주소예요. 저장한 기기에서 열면 지난 눈금을 불러올 수 있어요.</p>
  <a href="booth-20261227.pdf" target="_blank" rel="noopener noreferrer">만 5세 예시 PDF 열기 ${icon('link')}</a>`;
  const link = body.querySelector('#r-download'),
    note = body.querySelector('#r-print-notice');
  const printable = document.createElement('div');
  printable.className = 'r-paper-print';
  printable.innerHTML = art.svg;
  document.body.append(printable);
  body.querySelector('#r-native').onclick = () => window.print();
  let fileURL;
  dialog.addEventListener(
    'close',
    () => {
      printable.remove();
      body.replaceChildren();
      if (fileURL) URL.revokeObjectURL(fileURL);
    },
    { once: true },
  );
  drawPDF(art)
    .then((file) => {
      if (!dialog.open || !body.isConnected) return;
      fileURL = URL.createObjectURL(file);
      link.href = fileURL;
      link.download = '같이타-종이매표소.pdf';
      link.removeAttribute('aria-disabled');
      link.removeAttribute('role');
      link.textContent = '내 표 PDF 받기';
    })
    .catch(() => {
      link.hidden = true;
      note.textContent = '이 기기에서는 인쇄하기를 누른 뒤 PDF로 저장하세요.';
    });
}
