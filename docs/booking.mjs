// Public, non-personalized park pages. Never put the family or choices in a URL.
import { esc, icon } from './ui.mjs';
export const offices = Object.freeze({
  everland: 'https://reservation.everland.com/web/el.do?method=productMain',
  gyeongju: 'https://smart.gjw.co.kr/',
  lotte: 'https://advticket.lotteworld.com/',
  legoland: 'https://www.legoland.kr/티켓요금할인/이용요금/1일-이용권/',
  seoulland: 'https://seoulland.co.kr/promotions?reservationType=ONLINE',
});
export function boxOffice(park, short = false) {
  if (!park || !Object.hasOwn(offices, park.id)) return '';
  const name = park.shortName || park.name.replace('레고랜드 코리아', '레고랜드');
  const what = park.id === 'seoulland' ? '온라인 예매' : '공식 예매';
  return `<a class="box-office book-park" data-office="${esc(park.id)}" href="${esc(offices[park.id])}" target="_blank" rel="noopener noreferrer" aria-label="${esc(name)} ${what} 새 창">${short ? '' : esc(name) + ' '}${what} ${icon('link')}</a>`;
}

// A planner draft for this tab only. Do not overwrite the saved family planner.
export function courseDraft(pair, done = []) {
  const { pick, state } = pair;
  if (!pick) return null;
  const stamps = done.filter((id) => pick.items.some((i) => i.ride.id === id));
  return { ...state, park: pick.id, drafts: { ...state.drafts, [pick.id]: { ...pick.draft, done: stamps } } };
}
export function transferCourse(pair, done, destination) {
  const draft = courseDraft(pair, done);
  if (!draft) return false;
  try {
    sessionStorage.setItem('ride-together-promise', JSON.stringify(draft));
    location.assign(destination + '?ticket=1#course');
    return true;
  } catch {
    return false;
  }
}
