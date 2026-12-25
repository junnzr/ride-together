import { replay } from './positions.mjs';
// A user-initiated, local-only card. No personal fields or hashes in the file.
async function paper(height, title) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  await document.fonts.ready;
  const ink = '#103e32',
    cream = '#fff9ec',
    coral = '#df4326',
    soft = '#51695f';
  const box = (color, x, y, w, h, r = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const label = (str, x, y, size, weight = 700, color = ink, align = 'left', max = 850) => {
    ctx.font = weight + ' ' + size + 'px Park,sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(str, x, y, max);
  };
  box(ink, 0, 0, 1080, height);
  box(cream, 45, 45, 990, height - 90, 40);
  box('#ffca49', 110, 108, 150, 74, 22);
  label('같이타', 185, 161, 45, 900, ink, 'center');
  label(title, 965, 158, 34, 700, ink, 'right');
  return { canvas, ink, soft, coral, label, box };
}
async function download(canvas, filename) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw Error('PNG');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function saveTicket({ byFamily, trials, winners }, snapshot) {
  const height = 1220 + (byFamily.length - 3) * 90;
  const { canvas, ink, soft, coral, label, box } = await paper(height, '놀이공원 비교 티켓');
  const first = winners[0];
  const count = first.score;
  label(
    first.park.name + (winners.length > 1 ? ' 외 ' + (winners.length - 1) + '곳' : ''),
    110,
    320,
    88,
    900,
  );
  label('탑승 후보 ' + count + '개', 110, 424, 76, 850, coral);
  const reading = replay(snapshot.weeks, byFamily);
  const msg = reading
    ? `${snapshot.weeks.length}주간 AI 답변 ${reading.total}개 중 처음 세 곳에 ${winners.length > 1 ? '공동 1위가' : '이 공원이'} 나온 건 ${reading.found}개예요.`
    : '아이 키와 나이, 보호자 수를 함께 고려했어요.';
  label(msg, 110, 498, 35, 600);
  for (let x = 65; x <= 1020; x += 34) box('#91a599', x, 558, 19, 3);
  for (const x of [15, 1005]) box(ink, x, 529, 60, 60, 30);
  label('공원', 110, 650, 30, 600, soft);
  label('대표 이름 언급', 665, 650, 30, 600, soft, 'right');
  label('후보 / 수록 시설', 965, 650, 30, 600, soft, 'right');
  byFamily.forEach(({ park, mentions, score }, i) => {
    const y = 740 + i * 90;
    label(park.shortName || park.name, 110, y, 44, 760, ink, 'left', 410);
    label(mentions ? mentions + ' / ' + trials + '회' : '미확인', 665, y, 41, 700, ink, 'right');
    label(score + ' / ' + park.rides.length + '개', 965, y, 44, 820, score === count ? coral : ink, 'right');
  });
  box('#d5ddcf', 110, height - 242, 855, 2);
  label('출처: GenRank.com  ·  ' + snapshot.week + ' 측정 주', 110, height - 179, 31, 690);
  label(
    '공원별 일부 시설 기준이에요. 당일 운영·탑승 조건은 현장에서 확인하세요.',
    110,
    height - 118,
    26,
    540,
    soft,
  );

  await download(canvas, '같이타-공원비교.png');
}
export async function saveWish(pick, snapshot, broad = false) {
  const { canvas, ink, soft, coral, label, box } = await paper(1160, '내가 고른 놀이기구');
  label(pick.park.name, 110, 320, 83, 890);
  label(pick.items.map((i) => i.wish).join('  +  '), 110, 405, 52, 820, coral);
  for (let x = 66; x < 1020; x += 34) box('#91a599', x, 462, 19, 4);
  for (const x of [15, 1005]) box(ink, x, 434, 60, 60, 30);
  pick.items.forEach((item, i) => {
    const y = 568 + i * 132;
    box(i ? '#ffd576' : '#9bdfce', 110, y - 56, 190, 77, 24);
    label(item.from, 205, y, 44, 780, ink, 'center');
    label(item.title, 327, y, 51, 830, ink, 'left', 632);
    label(
      item.to +
        ' 종료 예정' +
        (item.wait ? ' · 대기 ' + item.wait + '분' : '') +
        (item.ride.state === 'guardian' ? '  ·  보호자 동반' : ''),
      327,
      y + 45,
      30,
      600,
      soft,
    );
  });
  box('#dfefe7', 100, 802, 880, 156, 24);
  const x = pick.reading;
  label(
    '하루 코스  ·  총 ' + pick.trip.rideCount + '개  ·  ' + pick.trip.end + ' 종료 예정',
    141,
    863,
    39,
    810,
  );
  label(
    x
      ? 'AI 답변 ' +
          x.total +
          '개 중 처음 세 곳 안에 나온 건 ' +
          x.found +
          '개' +
          (broad && pick.id === 'legoland' ? ' (지역 미표기 포함)' : '')
      : '동반 조건과 이동 시간을 반영한 예상 일정이에요.',
    141,
    920,
    32,
    640,
    ink,
    'left',
    790,
  );
  label(
    x
      ? '출처: GenRank.com  ·  ' + snapshot.weeks.at(-1).week + ' ~ ' + snapshot.week + ' 측정 주'
      : '같이타 가족 놀이공원 플래너',
    110,
    1020,
    32,
    700,
  );
  label(
    pick.trip.live
      ? pick.trip.live.date +
          ' ' +
          pick.trip.live.clock +
          ' 기준 · ' +
          (pick.id === 'seoulland' || pick.id === 'gyeongju'
            ? '운행 여부 직접 확인'
            : 'Powered by Queue-Times.com') +
          ' · 현장 확인 필요'
      : '당일 운영과 탑승 조건은 현장에서 다시 확인하세요.',
    110,
    1070,
    29,
    560,
    soft,
  );
  await download(canvas, '같이타-내가고른놀이기구.png');
}
