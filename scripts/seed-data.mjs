import { lotte, gyeongju } from './parks-2026.mjs';
import fs from 'node:fs';
const ev = 'https://grp.everland.com/everedu/file/download/attraction_safe_guide.pdf';
const lego =
  'https://www.legoland.kr/media/nuhdiy2l/%EC%83%81%EC%8B%9C%EC%9A%A9-%ED%8C%8C%ED%81%AC%EB%A7%B5-b_420x450_%EA%B5%AD%EB%AC%B8.pdf';
const seoul = 'https://seoulland.co.kr/attractions';
const rankURL = 'https://www.genrank.com/ko-kr/q/entertainment-best-general-10';
const make = (p, zone, rows, source) =>
  rows.map(([name, min, solo, max, kind, note, ageMin]) => ({
    id: p + '-' + name.replaceAll(' ', '-'),
    name,
    zone,
    min,
    solo,
    max: max ?? null,
    kind: kind ?? 'ride',
    note: note ?? '',
    ageMin: ageMin ?? null,
    source,
  }));
const parks = [
  {
    id: 'everland',
    name: '에버랜드',
    region: '용인',
    genrankIds: ['9029e567-f6ed-4d2d-9d3b-827c7c4f85d4'],
    genrankName: '에버랜드',
    genrankSource: rankURL,
    source: ev,
    sourceDate: '2026-04-27',
    official: 'https://www.everland.com/',
    zones: ['글로벌페어', '아메리칸 어드벤처', '매직랜드', '유러피안 어드벤처', '주토피아'],
    routeNote: '구역별 후보 묶음입니다. 정확한 보행 경로·출입 제한은 공식 지도를 확인하세요.',
    rides: [
      ...make(
        'ev',
        '아메리칸 어드벤처',
        [
          ['콜럼버스대탐험', 110, 110, null, 'thrill'],
          ['롤링엑스트레인', 120, 120, null, 'thrill'],
          ['허리케인', 130, 130, null, 'thrill'],
          ['더블락스핀', 140, 140, null, 'thrill'],
        ],
        ev,
      ),
      ...make(
        'ev',
        '매직랜드',
        [
          ['레이싱코스터', 100, 100, null, 'thrill'],
          ['릴리댄스', 0, 100, null, 'ride', '100cm 미만은 보호자 동승'],
          ['비룡열차', 0, 110, null, 'ride', '110cm 미만 보호자 동승'],
          ['우주전투기', 0, 110, null, 'ride'],
          ['피터팬', 0, 100, null, 'ride'],
          ['나는코끼리', 0, 100, null, 'ride'],
          ['스카이댄싱', 0, 100, null, 'ride'],
          ['범퍼카', 120, 120, null, 'thrill'],
          ['매직스윙', 100, 120, null, 'ride'],
          ['썬더폴스', 100, 110, null, 'water'],
          ['플래쉬팡팡', 0, 100, null, 'ride'],
        ],
        ev,
      ),
      ...make(
        'ev',
        '유러피안 어드벤처',
        [
          ['슈팅고스트', 110, 110, null, 'ride'],
          ['스페이스투어', 110, 110, null, 'ride'],
          ['로얄쥬빌리캐로셀', 0, 100, null, 'ride'],
          ['레니의마법학교', 110, 110, null, 'ride'],
          ['모니모RUSH', 130, 130, 195, 'thrill'],
        ],
        ev,
      ),
      ...make(
        'ev',
        '주토피아',
        [
          ['아마존익스프레스', 0, 110, null, 'water'],
          ['사파리월드', 0, 100, null, 'animal', '36개월 미만은 보호자 동승 조건도 확인'],
          ['로스트밸리', 0, 100, null, 'animal', '36개월 미만은 보호자 동승 조건도 확인'],
        ],
        ev,
      ),
    ],
  },
  {
    id: 'legoland',
    name: '레고랜드 코리아',
    region: '춘천',
    genrankIds: ['ae976590-5a19-4618-b3ac-5f22ba78c960'],
    genrankName: '레고랜드 코리아 리조트',
    rankAliases: ['레고랜드 코리아'],
    winterGuide: 'https://legoland.kr/방문-정보/방문-계획/겨울-시즌-운영안내/',
    calendar: 'https://www.legoland.kr/방문-정보/방문-계획/운영-캘린더/',
    genrankSource: rankURL,
    source: lego,
    sourceDate: '2026-03-26',
    rideGuide: 'https://www.legoland.kr/파크이벤트/legoland-파크/라이드-어트랙션/',
    official: 'https://www.legoland.kr/',
    zones: ['브릭 스트리트', '브릭토피아', '캐슬', '닌자고 월드', '해적의 바다', '시티'],
    routeNote:
      '공식 파크맵의 테마 구역 순으로 정리한 제안입니다. 지도 축척과 실시간 운영상태는 반영하지 않습니다.',
    rides: [
      ...make('ll', '브릭 스트리트', [['팩토리 어드벤처 라이드', 0, 120, null, 'ride']], lego),
      ...make(
        'll',
        '브릭토피아',
        [
          ['멍키 클라임', 95, 120, null, 'ride'],
          ['브릭파티 회전목마', 0, 110, null, 'ride'],
          ['디스코 스핀', 0, 100, null, 'ride'],
          ['레고랜드 전망대', 0, 120, null, 'ride'],
        ],
        lego,
      ),
      ...make(
        'll',
        '캐슬',
        [
          ['멀린의 플라잉 머신', 90, 120, null, 'ride'],
          ['드래곤 코스터', 100, 120, null, 'thrill'],
          ['왕실 호위대', 95, 95, null, 'ride', '만 4세 이상', 4],
          ['멀린의 마법 열차', 105, 130, null, 'ride'],
        ],
        lego,
      ),
      ...make(
        'll',
        '닌자고 월드',
        [
          ['닌자고 더 라이드', 0, 115, null, 'ride', '115cm 경계는 직원 확인'],
          ['스핀짓주 마스터', 100, 130, null, 'thrill'],
        ],
        lego,
      ),
      ...make(
        'll',
        '해적의 바다',
        [
          ['앵커스 어웨이', 105, 130, null, 'thrill'],
          ['스플래쉬 배틀', 0, 130, null, 'water', '130cm 경계는 직원 확인'],
        ],
        lego,
      ),
      ...make(
        'll',
        '시티',
        [
          ['파이어 아카데미', 90, 110, null, 'ride'],
          ['레고 시티 공항', 90, 100, null, 'ride'],
          ['레고랜드 익스프레스', 0, 110, null, 'ride'],
          ['웨이브 레이서', 100, 130, null, 'water'],
          ['해상 경비 아카데미', 90, 130, null, 'water'],
        ],
        lego,
      ),
    ],
  },
  {
    id: 'seoulland',
    name: '서울랜드',
    region: '과천',
    genrankIds: ['36a2b13d-10ee-4ba5-b626-aba2e0ebb311'],
    genrankName: '서울랜드',
    genrankSource: rankURL,
    source: seoul,
    sourceDate: '2026-12-24',
    official: 'https://seoulland.co.kr/',
    zones: ['모험의나라', '캐릭터타운', '미래의나라', '삼천리동산'],
    routeNote:
      '상세 안내에 동절기 운휴 공지가 있던 급류타기·샷드롭·엑스플라이어와 유아 전용 시설은 제외했습니다.',
    rides: [
      ...make('sl', '모험의나라', [['킹바이킹', 110, 110, null, 'thrill']], seoul),
      ...make(
        'sl',
        '캐릭터타운',
        [
          ['카트라이더범퍼', 100, 130],
          ['터닝메카드 레이싱', 100, 130],
          ['빅회전목마', 0, 100, null, 'ride', '80cm 미만은 마차만 이용, 보호자 동승'],
          ['월드컵', 130, 130, null, 'thrill'],
          ['라바 트위스터', 100, 110],
          ['티키톡열차', 100, 110],
          ['피터팬', 80, 110],
          ['알포스윙', 120, 120, null, 'thrill'],
          ['깜부비행기', 0, 110],
          ['도레미악단', 0, 80, null, 'ride', '80cm 미만은 보호자와 원형 바구니 이용'],
          ['또봇트레인', 80, 120],
          ['캐니멀 서커스', 130, 130, null, 'thrill'],
        ],
        seoul,
      ),
      ...make(
        'sl',
        '미래의나라',
        [
          ['달나라열차', 120, 120],
          ['출동! 슈퍼윙스', 80, 110],
          ['둥실비행선', 0, 80],
          ['블랙홀 2000', 120, 120, null, 'thrill'],
          ['은하열차888', 120, 120, null, 'thrill'],
          ['4D 깜짝모험관', 90, 110],
          ['록카페', 110, 110],
          ['춤추는 요술집', 90, 100],
        ],
        seoul,
      ),
      ...make('sl', '삼천리동산', [['도깨비바람', 140, 140, 185, 'thrill']], seoul),
    ],
  },
];
const slIds = [2, 14, 8, 12, 13, 21, 9, 25, 22, 23, 15, 19, 20, 34, 28, 37, 38, 35, 29, 36, 33, 42];
parks[2].rides.forEach((r, i) => {
  r.source = seoul + '?idx=' + slIds[i];
});
// Official winter operation list. An absent name is not proof of permanent closure.
const winterList = new Set(['팩토리 어드벤처 라이드', '브릭파티 회전목마', '닌자고 더 라이드']);
const winterWeather = new Set(['멍키 클라임', '디스코 스핀', '레고랜드 전망대', '레고랜드 익스프레스']);
for (const ride of parks[1].rides) {
  ride.winter = winterList.has(ride.name) ? 'listed' : winterWeather.has(ride.name) ? 'weather' : 'unlisted';
  if (['닌자고 더 라이드', '스플래쉬 배틀'].includes(ride.name)) ride.checkBoundary = true;
}
for (const park of parks) park.checkedAt = '2026-12-24';
parks.push(...[lotte, gyeongju].map((p) => ({ ...p, genrankSource: rankURL })));
fs.mkdirSync('docs/data', { recursive: true });
fs.writeFileSync(
  'docs/data/parks.json',
  JSON.stringify(
    {
      parks,
      verifiedAt: '2026-12-25',
      scope:
        '공식 시설 안내와 안전 가이드에서 일부 시설을 선별했습니다. 키·나이·동반 조건에 맞는 후보를 표시하며 당일 운행과 실제 탑승 여부는 현장 확인이 필요합니다.',
    },
    null,
    2,
  ),
);
