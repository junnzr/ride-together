// A user-initiated, local-only card. No personal fields or hashes in the file.
export async function saveTicket({ byFamily, trials, winners, leaders }, snapshot) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1220;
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
  box(ink, 0, 0, 1080, 1220);
  box(cream, 45, 45, 990, 1130, 40);
  box('#ffca49', 110, 108, 150, 74, 22);
  label('같이타', 185, 161, 45, 900, ink, 'center');
  label('가족 놀이공원 비교권', 965, 158, 34, 700, ink, 'right');
  const first = winners[0],
    ref = leaders[0];
  const count = first.score;
  label(
    first.park.name + (winners.length > 1 ? ' 외 ' + (winners.length - 1) + '곳' : ''),
    110,
    320,
    88,
    900,
  );
  label('우리 가족 후보 ' + count + '개', 110, 424, 76, 850, coral);
  const msg =
    ref && first.mentions && first.mentions < ref.mentions
      ? 'AI가 ' +
        (ref.mentions - first.mentions) +
        '번 덜 언급했지만, ' +
        ref.park.name +
        '보다 후보가 ' +
        (count - ref.score) +
        '개 많아요.'
      : '아이 모두의 키와 보호자 동반 조건을 함께 살펴봤어요.';
  label(msg, 110, 498, 35, 600);
  for (let x = 65; x <= 1020; x += 34) box('#91a599', x, 558, 19, 3);
  for (const x of [15, 1005]) box(ink, x, 529, 60, 60, 30);
  label('공원', 110, 650, 30, 600, soft);
  label('AI 언급', 665, 650, 30, 600, soft, 'right');
  label('후보 / 수록 시설', 965, 650, 30, 600, soft, 'right');
  byFamily.forEach(({ park, mentions, score }, i) => {
    const y = 740 + i * 90;
    label(park.name, 110, y, 44, 760, ink, 'left', 410);
    label(mentions ? mentions + ' / ' + trials + '회' : '미확인', 665, y, 41, 700, ink, 'right');
    label(
      score + ' / ' + park.rides.length + '개',
      965,
      y,
      44,
      820,
      score === count ? coral : ink,
      'right',
    );
  });
  box('#d5ddcf', 110, 978, 855, 2);
  label('출처: GenRank.com  ·  ' + snapshot.week + ' 측정 주', 110, 1041, 31, 690);
  label(
    '공원별 일부 시설 기준이에요. 당일 운영·탑승 조건은 현장에서 확인하세요.',
    110,
    1102,
    26,
    540,
    soft,
  );
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = '같이타-공원비교.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
