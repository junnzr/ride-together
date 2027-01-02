// The little travellers are printed on the tear-off paper, not bitmap assets.
const spark = '<path d="M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z" fill="#fffce5"/>';
const dots = '<circle cx="0" cy="0" r="2.5" fill="currentColor" stroke="none"/>';
const star = '<path d="m0-10 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" stroke-width="2.3" fill="#ffdf58"/>';
const cloud = '<path d="M1 16q-2-9 7-9Q14-7 27 6q11-3 13 10Z" fill="#fffef5" stroke-width="2"/>';
const marks = `<g class="twinkle"><g transform="translate(30 35)">${spark}</g>
<g transform="translate(177 44) scale(.72)">${spark}</g>
<g transform="translate(187 76) scale(.55)">${spark}</g></g>
<g transform="translate(153 23)">${dots}</g><g transform="translate(17 58)">${dots}</g>`;
const aviator = `<g transform="translate(4 81) scale(.78)">${cloud}</g>
<g transform="translate(155 50) scale(.91)">${cloud}</g>
<g transform="translate(172 105) scale(.5)">${cloud}</g>
<path d="M13 62h24m-12 8h15M7 76h18" stroke-width="2.4"/>
<g class="float-plane"><g transform="rotate(-7 96 70)">
 <path d="M90 77 66 52h39l22 20" fill="#e74229"/>
 <path d="M85 66Q64 45 42 50l15 7L44 61q17-1 33 11" fill="#ff5437"/>
 <g fill="#fffdf2"><path d="M86 38Q57 0 74 3q11 0 24 28Q92 0 107 5q8 2 6 28"/>
 <path d="M77 35q-16 7-10 27c6 20 52 21 63 6q10-14-2-28-7-8-16-9"/></g>
 <path d="M76 15l9 13M104 13l1 10" stroke="#ffb2a0" stroke-width="4.6"/>
 <path d="M67 57Q52 32 85 26q22-4 41 11l-14 5q-7-4-17-1L83 62q-8 8-16-5Z" fill="#ffad31"/>
 <g transform="rotate(-6 95 34)"><path d="M83 33H61m37-2h9" stroke-width="5"/>
 <rect x="78" y="23" width="21" height="16" rx="7" fill="#57c8be"/>
 <rect x="105" y="22" width="20" height="16" rx="7" fill="#57c8be"/>
 <path d="m85 32 4-4m22 3 4-4" stroke="#fff9dc" stroke-width="3"/></g>
 <path d="M99 51v1m22-2v1" stroke-width="5"/><path d="M107 57q4 6 8-1" stroke-width="2.4"/>
 <path d="M92 58h5" stroke="#ff9279" stroke-width="5"/>
 <path d="M39 83 23 52h9q10-2 22 16l74 1q19-3 23 4 8 11-6 23-47 19-106-13Z" fill="#ff6443"/>
 <path d="m48 79 40 6 55-1" stroke="#fffadc" stroke-width="6"/>
 <path d="M75 90q7-8 36 1l-38 25-19-4q-2-2 2-5Z" fill="#fffaf0"/>
 <path d="m72 96 21 6-11 7-20-6Z" fill="#ff6241" stroke="none"/>
 <path d="M92 66q9-5 10 4l-5 6q-15-1-5-10Z" fill="#fffdf2"/>
 <g transform="translate(126 83) scale(.89)">${star}</g>
 <path d="M143 69q9 10 3 25l10-1q10-13-1-24Z" fill="#ffbd32"/>
 <path d="M164 81v-4q-8-23 0-21t2 21v10q7 24-1 22t-1-22Z" fill="#fffdfa"/>
 <circle cx="164" cy="82" r="6" fill="#ffc945"/>
 <path d="M175 65q4 6 3 12m-2 10q0 5-3 10" stroke-width="2.3"/>
 </g></g>`;
const motorist = `<path d="M17 114h166m-137 6h97m-113 0h6m115 0h11" stroke-width="2.2"/>
<path d="M16 80h20m-24 8h15m-6 8h13" stroke-width="2.6"/>
<g class="bounce-car"><path d="M46 78V20l24 10-24 9" fill="#ff6748"/>
<g fill="#dda168">
  <path d="M72 49C49 36 67 13 83 29Q96 21 114 26C135 9 144 36 132 42Q158 82 112 86Q56 91 72 49Z"/>
  <path d="M72 35q3-4 5 1m48-4q4-4 6 0" stroke="#9c5b37" stroke-width="4.4"/>
  <path d="M85 74Q64 76 64 55q-6-15-14-5T70 91M123 73q9-13 14-9t3 14"/>
</g>
<path d="M86 37q10-4 12 0m18-3q7-2 10 1" stroke-width="2"/>
<path d="M92 49v1m31-2v1" stroke-width="5"/><ellipse cx="109" cy="59" rx="13" ry="10" fill="#ffedc7" stroke="none"/>
<path d="m106 55 7-1-3 4Z" fill="currentColor" stroke-width="2"/>
<path d="M103 60q5 6 7-2 6 6 7-1" stroke-width="2.2"/>
<path d="M83 57h5m40-3h4" stroke="#f5785d" stroke-width="5"/>
<path d="m145 82-6-13m-9 7 16-13" stroke-width="5"/>
<path d="M127 75q-4-6 1-10 5-3 11 5l-5 6" fill="#dba36a"/>
<circle cx="66" cy="105" r="10" fill="#113930"/><circle cx="141" cy="105" r="10" fill="#113930"/>
<path d="M36 98V77l9-9h25l12 10h39l8-6h22l11 9q9 0 9 16Z" fill="#199b84"/>
<path d="M40 86h95" stroke="#fffdf0" stroke-width="6"/>
<path d="M48 76h16m80 2h8" stroke="#9ce7ce"/>
<rect x="30" y="94" width="147" height="12" rx="6" fill="#193f37"/>
<path d="M53 98h61m10 0h12" stroke="#73988b" stroke-width="2"/>
<circle cx="97" cy="89" r="15" fill="#fffce7"/><g transform="translate(97 89)">${star}</g>
<ellipse cx="155" cy="87" rx="7" ry="6" fill="#ffed87"/>
</g>`;

export function drawing(wish) {
  const medallion = `<circle cx="100" cy="66" r="49" fill="#fffcdf" stroke-dasharray="1 7" stroke-width="4"/>
  <g transform="translate(55 20) scale(1.4)">${wish.art}</g>`;
  const motif = wish.id === 'sky' ? aviator : wish.id === 'car' ? motorist : medallion;
  return `<svg viewBox="0 0 200 125" class="souvenir" fill="none" stroke="currentColor" stroke-width="3.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${marks}${motif}</svg>`;
}

export const flyingTag = `<svg class="flying-tag" viewBox="0 0 106 62" aria-hidden="true" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">
<g transform="translate(63 24) rotate(-14)">
<path d="M-23-13H22v8a5 5 0 000 10v9h-45V5a5 5 0 000-10Z" fill="#ffd553"/><path stroke-dasharray="2 5" d="M9-12v24"/>
<g transform="translate(-5) scale(.8)">${star}</g></g>
<path d="M5 48q30 19 36 2t-13-4q-2 15 31-4" stroke-dasharray="3 5" stroke-width="2.5"/>
<path d="M88 32l9 2m-12 5 5 7M27 18l-7-2m8 7-7 3" stroke="#d94c2b"/></svg>`;

export const tooth = `<svg viewBox="0 0 240 10" aria-hidden="true" class="tooth" preserveAspectRatio="none"><path d="M0 0${'l6 6 6-6'.repeat(20)}v11H0Z" fill="currentColor"/></svg>`;
export const shine = `<svg viewBox="0 0 90 80" aria-hidden="true" class="shine" stroke="#113930" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
<circle cx="45" cy="40" r="21" fill="#ffdb55"/><path d="m36 41 6 6 13-14" stroke-width="5"/>
${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 45 40)" d="M45 4v7"/>`).join('')}</svg>`;
