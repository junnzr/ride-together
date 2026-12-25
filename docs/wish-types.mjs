// Curated examples. Each attraction can satisfy only one wish.
export const wishes = [
  [
    'coaster',
    '롤러코스터',
    '#ffe2d5',
    'ev-롤링엑스트레인 ev-레이싱코스터 ev-비룡열차 ll-드래곤-코스터 sl-블랙홀-2000 sl-은하열차888 lotte-1198 lotte-2286 lotte-1214 gyeongju-14 gyeongju-50 gyeongju-56 gyeongju-8',
    '<path d="M6 47Q36 45 57 18M8 54Q41 52 60 25M16 46l2 6m8-9 3 6m7-12 4 7m5-12 5 5M25 50v8m19-18v18"/><g transform="rotate(-24 30 25)"><path fill="#ffc443" d="M13 24v-9q0-6 8-4l4 12m5-2v-9q0-6 8-4l4 12"/><path fill="#ff6846" d="M8 20h40l-6 13H13z"/><circle cx="18" cy="35" r="4" fill="white"/><circle cx="37" cy="35" r="4" fill="white"/></g>',
  ],
  [
    'water',
    '물놀이',
    '#d0eee9',
    'ev-썬더폴스 ev-아마존익스프레스 ll-스플래쉬-배틀 ll-웨이브-레이서 lotte-1192 gyeongju-16 gyeongju-24 gyeongju-11',
    '<path d="M5 39q7-8 14 0t14 0 14 0 12 0M6 49q7-8 14 0t14 0 14 0 10 0" stroke="#08756c" stroke-width="4"/><path fill="#ffc443" d="M9 28h45l-6 11q-7-7-15 0t-14 0z"/><path fill="#ff7752" d="M31 28V6Q16 12 14 21l17 1M36 12l13 10H36z"/><path d="M47 13l5-6m0 11 7-2"/>',
  ],
  [
    'sky',
    '하늘 비행',
    '#fff1bc',
    'ev-우주전투기 ev-나는코끼리 ev-스카이댄싱 ll-멀린의-플라잉-머신 ll-레고-시티-공항 sl-깜부비행기 sl-둥실비행선 sl-출동!-슈퍼윙스 lotte-1199 gyeongju-26 gyeongju-5',
    '<path fill="#ff7742" d="M12 24a20 18 0 1 1 40 0q0 7-14 18H26Q12 31 12 24Z"/><path fill="#fff7da" d="M32 6Q17 19 29 42h6Q47 19 32 6Z"/><path d="M13 26h38M26 42l2 6h8l2-6"/><path d="M25 48h14l-2 9H27z" fill="#ffbf30"/><path d="M5 38h7m36 5h10M6 14h3"/>',
  ],
  [
    'train',
    '기차',
    '#e5e4fb',
    'll-레고랜드-익스프레스 ll-멀린의-마법-열차 sl-티키톡열차 sl-또봇트레인 lotte-4154 lotte-1201 gyeongju-20',
    '<path fill="#ff7349" d="M10 43V15h20v13h19q6 0 6 8v7z"/><path fill="#ffc443" d="M7 15V9h26v6zm34 13-2-10h11l-2 10zM7 42h51v5H7z"/><path fill="white" d="M16 21h8v11h-8z"/><circle fill="#94dcd2" cx="19" cy="48" r="9"/><circle fill="white" cx="38" cy="50" r="6"/><circle fill="white" cx="51" cy="50" r="6"/><path d="M44 12q0-6 7-5m5-2h1"/>',
  ],
  [
    'car',
    '자동차',
    '#d9efd1',
    'ev-범퍼카 sl-카트라이더범퍼 sl-터닝메카드-레이싱 lotte-5962 lotte-4162 lotte-4470 gyeongju-7 gyeongju-15',
    '<path fill="#ff7450" d="M7 42V30l10-2 6-13h16l8 13 9 4 2 10z"/><path fill="white" d="M17 28l6-13h16l8 13z"/><path d="M32 16v12M3 18h9M6 12h10m36 23h4"/><circle fill="#ffc443" cx="19" cy="43" r="8"/><circle fill="#ffc443" cx="46" cy="43" r="8"/><path d="M7 54h49M18 43h2m25 0h2"/>',
  ],
  [
    'carousel',
    '회전목마',
    '#ffe0e5',
    'ev-로얄쥬빌리캐로셀 ll-브릭파티-회전목마 sl-빅회전목마 lotte-1189 gyeongju-6',
    '<path d="M32 16V4l10 4-10 4M13 30v21m38-21v21M32 30v21" fill="#ff7843"/><path fill="#ff7856" d="M6 26 32 14l26 12v3q-6 8-13 0-6 8-13 0-6 8-13 0-6 8-13 0z"/><path d="M6 26h52M20 26l12-12 12 12" fill="#ffce4b"/><path fill="#ffca49" d="M8 51h48v6H8z"/><path d="M20 44q3-8 6-6l1 6h11l4-5-1 8H24z" fill="white"/>',
  ],
].map(([id, title, tint, list, art]) => ({ id, title, tint, ids: list.split(' '), art }));
