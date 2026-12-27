document.querySelector('#copy-band').onclick = async () => {
  const message = document.querySelector('#copy-status');
  const url = new URL('./', location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    message.textContent = '예시 비교 주소를 복사했어요. 가족 정보는 들어가지 않아요.';
  } catch {
    message.textContent = '이 주소를 복사해 주세요. ' + url;
  }
};
const pivot = document.querySelector('#toggle-pivot');
if (pivot) {
  const label = pivot.textContent;
  pivot.onclick = () => {
    const closed = pivot.getAttribute('aria-pressed') !== 'true';
    pivot.setAttribute('aria-pressed', String(closed));
    pivot.textContent = closed ? '원래 탑승 조건으로 돌아가기' : label;
    document.querySelectorAll('.pivot-view').forEach((view, i) => (view.hidden = i !== Number(closed)));
  };
}
