// Hand-drawn history icons that take any colour, drawn the same way as the medicine pictures:
// an ink outline over a soft wash of the colour. The log kind's colour washes the picture; for poo and
// sick, the colour picked when logging colours the poo or the sick itself.
import { useStore } from '../lib/store.js';

const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : d);
let n = 0;

function art(k, c, c2, dark) {
  const u = `l${++n}`;
  const ink = dark ? '#cbbcad' : '#5e4a40', paper = dark ? '#b3a597' : '#fdf9f3';
  const wash = (col) => [mix(col, dark ? '#3a2e27' : '#f8f1e7', dark ? 0.6 : 0.5), mix(col, dark ? '#4a3d35' : '#fdf9f3', dark ? 0.5 : 0.72)];
  const [f, f2] = wash(c), deep = mix(c, ink, 0.35);
  const [g, g2] = wash(c2), deep2 = mix(c2, ink, 0.3);
  const S = `stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
  const grad = (id, a, b) => `<radialGradient id="${id}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${b}"/><stop offset=".75" stop-color="${a}"/><stop offset="1" stop-color="${mix(a, ink, 0.12)}"/></radialGradient>`;
  const W = `fill="url(#a${u})"`, W2 = `fill="url(#b${u})"`;
  const shine = () => '';
  const drop = (x, y, s, fill) => `<path d="M${x} ${y}c0 0-${s} ${s * 1.3}-${s} ${s * 2}a${s} ${s} 0 0 0 ${s * 2} 0c0-${s * 0.7}-${s}-${s * 2}-${s}-${s * 2}z" fill="${fill}" ${S}/>`;
  const nappy = `<path d="M9 17h46a2 2 0 0 1 2 2v7c0 15-11 27-25 27S7 41 7 26v-7a2 2 0 0 1 2-2z" ${W} ${S}/><path d="M7 25h50" stroke="${ink}" stroke-opacity=".35" stroke-width="1.6"/><rect x="10" y="19" width="7" height="5" rx="1.5" fill="${paper}" ${S}/><rect x="47" y="19" width="7" height="5" rx="1.5" fill="${paper}" ${S}/>${shine('M12 30c1 6 4 11 8 14')}`;
  const poo = (dx = 0, dy = 0, k = 1) => `<g transform="translate(${dx} ${dy}) scale(${k})"><path d="M9 53C3 53 3 43 10 42 6 35 12 29 18 30 16 23 23 19 29 20 28 14 32 9 38 7 37 12 41 15 40 20 46 20 50 26 46 31 53 31 57 38 53 42 60 43 60 53 54 53Z" ${W2} ${S}/><path d="M13 42c11 3.5 28 3.5 40 0M19 30.5c8 2.6 19 2.6 27 0" stroke="${ink}" stroke-opacity=".55" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`;
  const shapes = {
    bottle: `<g transform="rotate(35 32 32) translate(0 1)"><path d="M25.5 13c0-4 2-5.5 3.8-6.5 1-.6 1-3 2.7-3s1.7 2.4 2.7 3c1.8 1 3.8 2.5 3.8 6.5z" fill="${paper}" ${S}/><rect x="22" y="13" width="20" height="6" rx="2" fill="${deep}" ${S}/><rect x="21" y="19" width="22" height="39" rx="7" ${W} ${S}/><path d="M21 30h6M21 37h4M21 44h6M21 51h4" stroke="${ink}" stroke-opacity=".6" stroke-width="1.3" stroke-linecap="round"/></g>`,
    breast: `<path d="M32 55S9 41 9 24a11.5 11.5 0 0 1 23-4 11.5 11.5 0 0 1 23 4c0 17-23 31-23 31z" ${W} ${S}/>${drop(32, 24, 6, paper)}${shine('M15 22a7 7 0 0 1 6-6')}`,
    pump: `<path d="M12 7h40l-13 16v6H25v-6z" fill="${paper}" ${S}/><path d="M23 29h18v22a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6z" ${W} ${S}/><path d="M23 37h5M23 44h4" stroke="${ink}" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>${drop(32, 12, 3.5, f)}`,
    solids: `<path d="M46 5l-12 25" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/><path d="M46 5l-12 25" stroke="${paper}" stroke-width="2" stroke-linecap="round"/><path d="M16 30c4-7 12-9 18-6 4-3 11-2 14 6z" fill="${paper}" ${S}/><path d="M6 30h52c0 13-11 23-26 23S6 43 6 30z" ${W} ${S}/><path d="M6 30h52" ${S}/>${shine('M12 36c2 6 7 10 13 12')}`,
    wet: `${nappy}${drop(32, 27, 6, g2)}`,
    dirty: poo(),
    mixed: `${poo(-4, 4, 0.92)}${drop(50, 8, 4.5, g2)}`,
    dry: `${nappy}<path d="M32 28l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="${paper}" ${S}/>`,
    sick: `<path d="M10 52c-5 0-6-6-1-7 0-6 7-8 11-5 2-5 10-6 13-1 4-3 11-1 11 4 5 0 7 7 2 9z" ${W2} ${S}/>${drop(26, 10, 4.5, g)}${drop(40, 20, 3.5, g)}${shine('M14 48c1-2 3-3 5-3')}`,
    nap: `<path d="M17 48a9 9 0 0 1 0-18 13 13 0 0 1 25-4 10 10 0 0 1 3 22z" ${W} ${S}/><path d="M41 6h9l-9 9h9M51 18h6l-6 6h6" fill="none" ${S}/>${shine('M14 40a5 5 0 0 1 3-5')}`,
    night: `<path d="M40 7a23 23 0 1 0 17 35A19 19 0 0 1 40 7z" ${W} ${S}/><path d="M50 11l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="${paper}" ${S}/>${shine('M16 26a17 17 0 0 1 9-12')}`,
    temp: `<rect x="27" y="5" width="10" height="38" rx="5" fill="${paper}" ${S}/><circle cx="32" cy="49" r="9" ${W} ${S}/><rect x="30" y="20" width="4" height="26" rx="2" fill="${deep}"/><path d="M37 14h4M37 21h3M37 28h4M37 35h3" stroke="${ink}" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>`,
    bath: `<path d="M18 22a6 6 0 0 1 12 0" fill="none" ${S}/><path d="M7 30h50v5c0 10-8 17-18 17H25C15 52 7 45 7 35z" ${W} ${S}/><path d="M5 30h54" ${S}/><path d="M16 52l-3 6M48 52l3 6" ${S}/><circle cx="24" cy="23" r="4" fill="${paper}" ${S}/><circle cx="35" cy="20" r="5.5" fill="${paper}" ${S}/><circle cx="46" cy="24" r="3.5" fill="${paper}" ${S}/>${shine('M12 37c1 5 5 9 10 10')}`,
    growth: `<g transform="rotate(-35 32 32)"><rect x="6" y="23" width="52" height="18" rx="3" ${W} ${S}/><path d="M14 23v7M22 23v5M30 23v7M38 23v5M46 23v7M54 23v5" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/></g>`,
  };
  const s = shapes[k];
  if (!s) return null;
  const wc = `<filter id="f${u}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="${n % 7}"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter>`;
  const css = `<style>.w${u} *{stroke:none!important}.o${u} *{fill:none!important}</style>`;
  return `<defs>${grad(`a${u}`, f, f2)}${grad(`b${u}`, g, g2)}${wc}</defs>${css}<g class="w${u}" filter="url(#f${u})" transform="translate(.8 .8)">${s}</g><g class="o${u}">${s}</g>`;
}

export const DRAWN_KINDS = new Set(['bottle', 'breast', 'pump', 'solids', 'wet', 'dirty', 'mixed', 'dry', 'sick', 'nap', 'night', 'temp', 'bath', 'growth']);

/** A log kind's hand-drawn picture, washed in `color`; `stuff` colours the poo or sick (the colour picked when logging). */
export function DrawnLog({ k, color, stuff, size = 34 }) {
  const dark = useStore((s) => s.settings.theme) && document.documentElement.dataset.theme !== 'light';
  const c = hex(color, '#94a3b8');
  const c2 = hex(stuff, k === 'wet' ? '#e8c547' : k === 'sick' ? '#ece3c4' : k === 'dirty' || k === 'mixed' ? '#c08a3e' : c);
  const html = art(k, c, c2, dark);
  if (!html) return null;
  return <svg class="log-svg" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
