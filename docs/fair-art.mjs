// Original, inline line art. Both mascots also appear on the tear-off slips.
export const picture = (wish, cls = '') =>
  `<svg class="picture ${cls}" viewBox="0 0 64 64" fill="none" stroke="#123e35" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${wish.art}</svg>`;
export function rider(side) {
  const rabbit = side === 0;
  return `<svg class="rider r${side}" viewBox="0 0 144 109" stroke="#113b32" stroke-width="3.3" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <g transform="${rabbit ? 'rotate(7 70 65)' : 'translate(144 0) scale(-1 1) rotate(7 70 65)'}">
    <path d="M13 41h13M4 52h22m-8 11h9" stroke-width="2.5"/>
    <g class="bounce">
    <g fill="${rabbit ? '#fffdf2' : '#e69c55'}">
     ${
       rabbit
         ? `<path d="M51 40Q19 9 35 5q13-3 27 23Q61 2 74 4q12 0 5 30"/>
       <path d="M42 16l9 12M70 15l1 10" stroke="#ffa18b" stroke-width="5"/>`
         : `<circle cx="42" cy="27" r="11"/><circle cx="85" cy="23" r="11"/><path d="M44 26l3 3m34-3 3-4" stroke="#934923" stroke-width="4"/>`
     }
     <path d="M49 33Q31 42 36 57Q40 76 68 74Q103 72 97 49Q92 24 72 27${rabbit ? 'M54 31l9-3' : 'Q56 22 45 35'}" />
     <path d="M38 65Q27 56 32 51t12 0l10 15M92 55q6-5 9-17 4-7 9-3t-5 23l-9 9"/>
     ${rabbit ? '' : '<ellipse cx="73" cy="54" rx="12" ry="8" fill="#fff1cb" stroke="none"/>'}
     <path d="M60 44v2m25-4v2" stroke-width="4.8"/>
     <path d="M68 51q5 7 10-1" stroke-width="3"/>
     <path d="M49 53l5-1m34-2h3" stroke="#f2836d" stroke-width="5"/>
    </g></g>
    <path d="M24 65q0-5 5-5h56l25-6q9-2 9 4l-9 25-71 3Z" fill="${rabbit ? '#ff6749' : '#249885'}"/>
    <path d="m31 72 71-1 13-4" stroke="#fff7d5" stroke-width="5"/>
    <circle cx="74" cy="71" r="10" fill="#ffce49"/><path d="M74 66v10m-4-5h8" stroke-width="2.3"/>
    <g fill="#ffdb64"><circle cx="47" cy="89" r="8"/><circle cx="99" cy="87" r="8"/></g><path d="M47 89h.1m52-2h.1" stroke-width="5"/>
    <path d="M22 97h108M28 104h96M39 97v7m17-7v7m17-7v7m17-7v7m17-7v7" stroke-width="2.5"/>
    <path d="M117 11q-1 11-10 12 9 1 11 10 0-9 10-10-10-2-11-12Z" fill="#ffca41" stroke-width="2.2"/>
    </g></svg>`;
}

export const turnIcon = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><rect x="6" y="3" width="12" height="18" rx="3"/><path d="M10 10l2-3 2 3m-4 4 2 3 2-3M2 8v8m20-8v8"/></svg>`;
export function rail() {
  const track = 'M-35 133Q27 129 83 64T220 89Q323 166 415 119L500 150';
  return `<svg class="rail" aria-hidden="true" viewBox="0 0 466 160" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
    <path d="${track}"/><path d="${track}" transform="translate(0 10)"/>
    <path d="M29 118v41m26-57v57m25-80v80m25-101v101m25-113v113m25-111v111m25-100v100m25-80v80m25-62v62m28-41v41m28-30v30"/>
    <path d="${track}" stroke-dasharray="1 10" stroke-width="10" transform="translate(0 5)"/>
    <path d="M200 45q-1-10 12-10 7-20 28-10 4-6 12 2 20-4 20 18zm130 48q2-13 17-11 5-17 24-6 9-4 11 5 16-2 16 12z"/>
    <path d="M130 36V5l26 8-26 10Z" fill="currentColor"/>
    </svg>`;
}
