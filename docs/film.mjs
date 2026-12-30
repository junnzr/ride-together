const movie = document.querySelector('video');
const movieURL = movie.querySelector('source').src;
const status = document.querySelector('#movie-note');
const chapters = [...document.querySelectorAll('[data-sec]')];
let buffer,
  currentRequest = 0;

// Local static servers can return the whole MP4 even for a byte-range request.
// Only buffer a copy if the requested chapter is outside the seekable range.
async function bufferMovie() {
  const response = await fetch(movieURL);
  if (!response.ok) throw Error('movie');
  const file = await response.blob();
  movie.src = URL.createObjectURL(file);
  movie.load();
  await metadata();
}
function metadata() {
  if (movie.error) return Promise.reject(movie.error);
  if (movie.readyState >= 1) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const controller = new AbortController();
    const signal = controller.signal;
    movie.addEventListener(
      'loadedmetadata',
      () => {
        controller.abort();
        resolve();
      },
      { signal },
    );
    movie.addEventListener(
      'error',
      () => {
        controller.abort();
        reject(movie.error);
      },
      { signal },
    );
    movie.preload = 'auto';
  });
}
async function jump(play) {
  const request = ++currentRequest;
  const chapter = chapters.find((a) => a.hash === location.hash);
  if (!chapter) return;
  const seconds = Number(chapter.dataset.sec);
  status.textContent = '';
  try {
    await metadata();
    if (request !== currentRequest) return;
    if (!movie.seekable.length || movie.seekable.end(movie.seekable.length - 1) < seconds) {
      status.textContent = '선택한 장면을 불러오고 있어요.';
      buffer ??= bufferMovie().catch((err) => {
        buffer = undefined;
        throw err;
      });
      await buffer;
    }
    if (request !== currentRequest) return;
    movie.currentTime = seconds;
    status.textContent = '';
    if (play) await movie.play();
  } catch {
    if (request === currentRequest)
      status.textContent = '재생 버튼을 누르거나 아래에서 동영상을 직접 열어 주세요.';
  }
}
for (const a of chapters)
  a.addEventListener('click', (e) => {
    e.preventDefault();
    history.replaceState(null, '', a.hash);
    jump(true);
  });
window.addEventListener('hashchange', () => jump(false));
jump(false);
