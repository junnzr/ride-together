// Hand checked on each attraction's own Korean detail page on 2026-12-25.
// Values for a solo rider and an accompanied child can differ. When the
// official ranges overlap at an endpoint, keep the adult requirement there.
const lotteSite = 'https://adventure.lotteworld.com/';
const gjSite = 'https://www.gjw.co.kr/';
const gjPath = gjSite + 'Contents/contents.php?cmsNo=DB0200';
const inclusive = { guardianThrough: true };
const age = { guardianBelowAge: 6 };
const waist = '허리둘레 38인치 이하';
const poncho = '우의 구매 후 탑승 안내';
function venue(details, zones, url) {
  const rides = Object.entries(zones).flatMap(([zone, rows]) =>
    rows.map(([number, name, min, solo = min, max = null, kind = 'ride', note = '', extra = {}]) => ({
      id: details.id + '-' + number,
      name,
      zone,
      min,
      solo,
      max,
      kind,
      note,
      ageMin: null,
      source: url + number,
      ...extra,
    })),
  );
  return {
    ...details,
    genrankName: details.name,
    sourceDate: '2026-12-25',
    checkedAt: '2026-12-25',
    zones: Object.keys(zones),
    rides,
  };
}
export const lotte = venue(
  {
    id: 'lotte',
    name: '롯데월드 어드벤처',
    shortName: '롯데월드',
    region: '서울 잠실',
    genrankIds: ['03042b6b-adf2-4364-8359-21a7c2bc387d'],
    source: lotteSite + 'enjoy/attrctn/list',
    official: lotteSite,
    routeNote:
      '잠실 시설만 비교해요. 두 키 구간에 모두 걸치면 보호자와 함께 타는 조건으로 계산해요. 어린이 전용 시설과 탑승 인원은 현장에서 확인하세요.',
  },
  {
    '어드벤처 1층': [
      [1189, '회전목마', 0, 100],
      [1188, '신밧드의모험', 100, 110, null, 'ride', '', inclusive],
      [1193, '회전바구니', 100, 110, null, 'ride', '', inclusive],
      [4731, '드래곤 와일드슈팅', 100, 110, null, 'ride', '', inclusive],
      [4154, '로티트레인', 0, 0, null, 'ride', '어린이 전용 시설', age],
      [1192, '후룸라이드', 110, 110, null, 'water', '65세 이하'],
      [5962, '카트라이더레이싱월드', 130, 130, 180],
    ],
    키디존: [
      [2146, '유레카', 0, 110, null, 'ride', '어린이 이용 조건 확인'],
      [4161, '스윙팡팡', 0, 110, null, 'ride', '120kg 이하 · 어린이 이용 조건 확인'],
      [4116, '햇님달님', 90, 90, 140],
      [4613, '점핑피쉬', 90, 110, null, 'ride', '어린이 이용 조건 확인', inclusive],
      [4162, '매직붕붕카', 100, 125, 140, 'ride', '', inclusive],
    ],
    '언더랜드 B1층': [
      [5029, '드림보트', 90, 110, null, 'ride', '130kg 이하 · 어린이 이용 조건 확인', inclusive],
    ],
    '어드벤처 2층': [[1198, '후렌치레볼루션', 120, 120, null, 'thrill']],
    '어드벤처 3층': [[1201, '월드모노레일(실내운영)', 0, 0, null, 'ride', '', age]],
    '어드벤처 4층': [
      [1199, '풍선비행', 0, 0, null, 'ride', '', age],
      [2444, '파라오의 분노', 110, 110, 195],
    ],
    매직아일랜드: [
      [1209, '환타지드림', 0, 110],
      [4470, '쁘띠빵빵', 0, 110],
      [6313, '스톤익스프레스', 90, 110, null, 'ride', '', inclusive],
      [2286, '아트란티스', 135, 135, 190, 'thrill', waist + ' · 65세 이하'],
      [1214, '혜성특급', 120, 120, null, 'thrill', waist],
      [1206, '자이로드롭', 130, 130, 190, 'thrill'],
      [1204, '자이로스윙', 130, 130, 190, 'thrill'],
      [4735, '자이로스핀', 125, 125, null, 'thrill', waist],
    ],
  },
  lotteSite + 'enjoy/attrctn/detail?shopSysCd=',
);
export const gyeongju = venue(
  {
    id: 'gyeongju',
    name: '경주월드',
    region: '경주 보문',
    genrankIds: ['cd8cc7dd-f240-4a39-96f0-acbbd888fba0'],
    source: gjPath,
    official: gjSite,
    routeNote: '보호자는 만 19세 이상이에요. 동반 기준과 단독 기준이 겹치는 키에서는 동반 조건을 적용해요.',
  },
  {
    위자드가든: [
      [54, '위자드레이스', 95, 105],
      [6, '페기의 캐로셀', 0, 100],
      [4, '부기의 문라이트세일', 90, 120],
      [1, '트리키리키의 볼하우스', 0, 105, 130, 'ride', '', inclusive],
      [7, '스파키의 매직카', 80, 80, 120, 'ride', '어린이 전용', { ageMin: 2 }],
      [5, '스와니의 클라우드 라이드', 100, 120],
    ],
    '패밀리 어트랙션': [
      [51, '매직바이크', 90, 120],
      [16, '급류타기', 100, 110, null, 'water', poncho],
      [24, '섬머린스플래쉬', 130, 130, null, 'water', poncho],
      [28, '댄싱컵', 90, 120],
      [27, '바운스스핀', 0, 110],
      [15, '범퍼카', 110, 125],
      [55, '패밀리 바이킹', 100, 110, null, 'ride', '', inclusive],
      [26, '에어벌룬', 0, 110],
      [25, '킹 바이킹', 120, 120, null, 'thrill'],
      [20, '가족열차', 0, 110],
    ],
    드라켄밸리: [
      [14, '드라켄', 135, 135, null, 'thrill'],
      [50, '발키리', 100, 120, null, 'thrill'],
      [56, '스콜&하티', 125, 125, null, 'thrill'],
      [13, '크라크', 135, 135, null, 'thrill'],
      [12, '드래곤레이스', 120, 120, null, 'thrill'],
    ],
    엑스존: [
      [11, '그랜드캐년대탐험', 120, 120, null, 'water', poncho],
      [8, '파에톤', 145, 145, null, 'thrill'],
      [10, '토네이도', 145, 145, null, 'thrill'],
    ],
  },
  gjPath + '/view/',
);
for (const ride of gyeongju.rides) if (ride.solo > ride.min) ride.adultAge = 19;
