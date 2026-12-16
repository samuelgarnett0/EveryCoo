import { isDrawn } from '../lib/look.jsx';
// Medicine look: a drawn icon in the medicine's own colour (purple Calpol bottle, orange Nurofen…),
// an emoji, or the photo. Picking an emoji sets the accent from the emoji's main colour.
import { isPill } from '../lib/meds.js';

export const MED_HUES = [
  { c: '#8b5cf6', n: 'Purple' }, { c: '#f97316', n: 'Orange' }, { c: '#ef4444', n: 'Red' }, { c: '#ec4899', n: 'Pink' },
  { c: '#3b82f6', n: 'Blue' }, { c: '#06b6d4', n: 'Teal' }, { c: '#22c55e', n: 'Green' }, { c: '#eab308', n: 'Yellow' },
  { c: '#a16207', n: 'Brown' }, { c: '#64748b', n: 'Grey' },
  { c: '#c4b5fd', n: 'Lilac' }, { c: '#fdba74', n: 'Peach' }, { c: '#f9a8d4', n: 'Candy' }, { c: '#7dd3fc', n: 'Sky' }, { c: '#86efac', n: 'Mint' }, { c: '#fcd34d', n: 'Lemon' },
];

export const MED_SHAPES = [
  { id: 'bottle', label: 'Bottle' }, { id: 'syringe', label: 'Syringe' }, { id: 'drops', label: 'Drops' }, { id: 'tablet', label: 'Tablets' },
  { id: 'capsule', label: 'Capsule' }, { id: 'sachet', label: 'Sachet' }, { id: 'cream', label: 'Cream' }, { id: 'inhaler', label: 'Inhaler' },
];

export const MED_EMOJIS = ['💊', '🧴', '💉', '💧', '🩹', '🍓', '🍊', '🍋', '🍇', '🍒', '🍌', '🫐', '🍑', '🍏', '🌈', '⭐', '❤️', '💜', '💙', '💚', '🧡', '💛', '🐻', '🦁', '🐸', '🐝', '☀️', '🌙', '🫁', '🦷', '👂', '👁️'];

/** Known children's medicines and the colour people know them by. */
const KNOWN = [
  [/calpol|paracetamol|panadol|disprol/i, '#8b5cf6', 'bottle'],
  [/nurofen|ibuprofen|brufen|calprofen/i, '#f97316', 'bottle'],
  [/piriton|chlorphenamine|cetirizine|zirtek|piriteze|benadryl/i, '#eab308', 'bottle'],
  [/dioralyte|rehydration/i, '#3b82f6', 'sachet'],
  [/gaviscon/i, '#ec4899', 'sachet'],
  [/amoxicillin|antibiotic|penicillin|clarithromycin|flucloxacillin/i, '#ef4444', 'bottle'],
  [/omeprazole|ranitidine|lansoprazole/i, '#06b6d4', 'drops'],
  [/vitamin|abidec|dalivit|healthy start/i, '#22c55e', 'drops'],
  [/infacol|colief|simeticone/i, '#06b6d4', 'drops'],
  [/sudocrem|metanium|bepanthen|cream|ointment|e45|aveeno/i, '#64748b', 'cream'],
  [/salbutamol|inhaler|ventolin|clenil/i, '#3b82f6', 'inhaler'],
];
export function suggestMedLook(name) {
  const k = KNOWN.find(([re]) => re.test(name || ''));
  return k ? { color: k[1], icon: k[2] } : null;
}

export const defaultShape = (m) => (m?.form === 'pill' || isPill(m) ? (m?.unit === 'capsule' ? 'capsule' : m?.unit === 'sachet' ? 'sachet' : 'tablet') : m?.form === 'other' ? (m?.unit === 'drops' ? 'drops' : m?.unit === 'puff' ? 'inhaler' : 'sachet') : m?.unit === 'drops' ? 'drops' : 'bottle');

export function hexA(hex, a) {
  const h = String(hex || '#8b5cf6').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.padEnd(6, '0');
  const n = parseInt(f, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
function shade(hex, k) {
  const n = parseInt(String(hex || '#8b5cf6').replace('#', '').padEnd(6, '0'), 16);
  const ch = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${ch((n >> 16) & 255)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
}

/** The main colour of an emoji: the busiest strongly-coloured hue, averaged. */
export function emojiColor(emoji) {
  try {
    const S = 48;
    const c = document.createElement('canvas'); c.width = S; c.height = S;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${S * 0.8}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`;
    x.fillText(emoji, S / 2, S / 2 + 2);
    const d = x.getImageData(0, 0, S, S).data;
    const bins = Array.from({ length: 18 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    let grey = { w: 0, r: 0, g: 0, b: 0 };
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3] / 255; if (a < 0.5) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0, val = mx / 255;
      if (sat < 0.25 || val < 0.25) { grey.w += 1; grey.r += r; grey.g += g; grey.b += b; continue; }
      let h = 0;
      if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4;
      h = ((h * 60) + 360) % 360;
      const bin = bins[Math.floor(h / 20) % 18], w = sat * val;
      bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w;
    }
    const best = bins.reduce((a, b) => (b.w > a.w ? b : a));
    const pick = best.w > 3 ? { r: best.r / best.w, g: best.g / best.w, b: best.b / best.w } : grey.w ? { r: grey.r / grey.w, g: grey.g / grey.w, b: grey.b / grey.w } : null;
    if (!pick) return null;
    return `#${[pick.r, pick.g, pick.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  } catch { return null; }
}

function Shape({ id, c }) {
  const dk = shade(c, -0.35), lt = shade(c, 0.55);
  switch (id) {
    case 'syringe': return (
      <g transform="rotate(45 16 16)">
        <rect x="12" y="3" width="8" height="2.5" rx="1" fill={dk} /><rect x="15" y="5" width="2" height="4" fill={dk} />
        <rect x="11" y="9" width="10" height="15" rx="2" fill="#fff" stroke={dk} stroke-width="1.2" />
        <rect x="12" y="15" width="8" height="8" rx="1" fill={c} />
        <rect x="15.2" y="24" width="1.6" height="6" fill={dk} />
      </g>);
    case 'drops': return (
      <g>
        <rect x="13" y="2" width="6" height="7" rx="3" fill={dk} /><rect x="14.5" y="8" width="3" height="3" fill={dk} />
        <rect x="9" y="11" width="14" height="18" rx="4" fill={c} />
        <path d="M16 15 C 16 15 12.5 19.5 12.5 21.5 a3.5 3.5 0 0 0 7 0 C 19.5 19.5 16 15 16 15 Z" fill="#fff" opacity=".9" />
      </g>);
    case 'tablet': return (
      <g>
        <circle cx="12" cy="18" r="8" fill={c} /><rect x="5" y="17" width="14" height="2" rx="1" fill={dk} opacity=".55" />
        <circle cx="22" cy="10" r="6" fill={lt} stroke={c} stroke-width="1.5" /><rect x="17" y="9.2" width="10" height="1.6" rx=".8" fill={c} opacity=".7" />
      </g>);
    case 'capsule': return (
      <g transform="rotate(-40 16 16)">
        <path d="M16 3 a6.5 6.5 0 0 0 -6.5 6.5 V16 h13 V9.5 A6.5 6.5 0 0 0 16 3 Z" fill={c} />
        <path d="M9.5 16 v6.5 a6.5 6.5 0 0 0 13 0 V16 Z" fill="#fff" stroke={c} stroke-width="1.3" />
        <rect x="11.5" y="6" width="2" height="8" rx="1" fill="#fff" opacity=".35" />
      </g>);
    case 'sachet': return (
      <g>
        <path d="M6 7 l2.5 -2 l2.5 2 l2.5 -2 l2.5 2 l2.5 -2 l2.5 2 l2.5 -2 l2.5 2 V27 a2 2 0 0 1 -2 2 H8 a2 2 0 0 1 -2 -2 Z" fill={c} />
        <rect x="9" y="13" width="14" height="9" rx="2" fill="#fff" opacity=".9" /><rect x="11" y="16.5" width="10" height="2" rx="1" fill={c} />
      </g>);
    case 'cream': return (
      <g transform="rotate(-30 16 16)">
        <rect x="13" y="2" width="6" height="5" rx="1.2" fill={dk} />
        <path d="M11 7 h10 l2 19 h-14 Z" fill={c} /><rect x="9" y="25" width="14" height="3" rx="1" fill={dk} />
        <rect x="12.5" y="12" width="7" height="7" rx="1.5" fill="#fff" opacity=".9" />
      </g>);
    case 'inhaler': return (
      <g>
        <rect x="14" y="2" width="8" height="18" rx="3" fill={lt} stroke={dk} stroke-width="1.2" />
        <path d="M8 17 h14 a2 2 0 0 1 2 2 v8 a2 2 0 0 1 -2 2 h-10 a4 4 0 0 1 -4 -4 Z" fill={c} />
        <rect x="5" y="21" width="5" height="6" rx="1.5" fill={dk} />
      </g>);
    default: return (
      <g>
        <rect x="11" y="2" width="10" height="6" rx="1.5" fill={dk} />
        <rect x="12.5" y="7" width="7" height="3" fill={dk} opacity=".8" />
        <path d="M10 10 h12 a3 3 0 0 1 3 3 v14 a3 3 0 0 1 -3 3 h-12 a3 3 0 0 1 -3 -3 v-14 a3 3 0 0 1 3 -3 Z" fill={c} />
        <rect x="9.5" y="15" width="13" height="9" rx="1.5" fill="#fff" opacity=".92" />
        <rect x="11.5" y="18.2" width="9" height="2.4" rx="1.2" fill={c} />
        <rect x="9.5" y="11.5" width="2" height="16" rx="1" fill="#fff" opacity=".25" />
      </g>);
  }
}


// ---- hand-drawn shapes (the Hand-drawn look) ----
const mixHex = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
let drawnN = 0;
function drawnShape(id, c, dark) {
  const mix = mixHex; const u = id + (++drawnN);
const ink=dark?'#d6c6b6':'#5b4338', paper=dark?'#b9ab9c':'#fbf5ec';
  const f=mix(c,dark?'#3a2e27':'#f6eee4',dark?.62:.38), f2=mix(c,dark?'#4a3d35':'#fbf5ec',dark?.5:.62), deep=mix(c,ink,.35);
  const S=`stroke="${ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const wash=`<radialGradient id="w${u}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${f2}"/><stop offset=".7" stop-color="${f}"/><stop offset="1" stop-color="${mix(f,deep,.25)}"/></radialGradient>`;
  const W=`fill="url(#w${u})"`;
  const shapes={
   bottle:`<rect x="23" y="5" width="18" height="10" rx="3" fill="${deep}" ${S}/><path d="M27 7.5v5M32 7.5v5M37 7.5v5" stroke="${ink}" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/><path d="M26 15h12v3.5H26z" fill="${f2}" ${S}/><path d="M26 18.5h12c6 0 11 4 11 10V52a6 6 0 0 1-6 6H21a6 6 0 0 1-6-6V28.5c0-6 5-10 11-10z" ${W} ${S}/><rect x="19.5" y="31" width="25" height="15" rx="3.5" fill="${paper}" ${S}/><path d="M25 38.5h14" stroke="${deep}" stroke-width="2.2" stroke-linecap="round"/><path d="M20.5 26c-1 2-1.5 4-1.5 6v16" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
   syringe:`<g transform="rotate(45 32 32)"><path d="M24 5h16M32 5v9" fill="none" ${S}/><rect x="23" y="14" width="18" height="30" rx="3" fill="${paper}" ${S}/><rect x="25" y="28" width="14" height="14" rx="2" ${W}/><path d="M23 20h5M23 25h5M23 30h5M23 35h5" stroke="${ink}" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/><path d="M29 44h6v6h-6z" fill="${deep}" ${S}/><path d="M32 50v10" ${S}/></g><path d="M52 52c0 0-3 3.5-3 5.5a3 3 0 0 0 6 0c0-2-3-5.5-3-5.5z" fill="${f}" ${S}/>`,
   drops:`<path d="M27 4h10a3 3 0 0 1 3 3v8H24V7a3 3 0 0 1 3-3z" fill="${deep}" ${S}/><path d="M28 15h8v5h-8z" fill="${paper}" ${S}/><path d="M18 20h28a4 4 0 0 1 4 4v28a7 7 0 0 1-7 7H21a7 7 0 0 1-7-7V24a4 4 0 0 1 4-4z" ${W} ${S}/><path d="M32 29c0 0-7 8-7 12a7 7 0 0 0 14 0c0-4-7-12-7-12z" fill="${paper}" ${S}/><path d="M18.5 27v22" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>`,
   tablet:`<ellipse cx="25" cy="38" rx="16" ry="15" ${W} ${S}/><path d="M14 38h22" stroke="${deep}" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/><path d="M17 30a10 10 0 0 1 7-5" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="45" cy="21" rx="12" ry="11" fill="${paper}" ${S}/><path d="M36 21h18" stroke="${f}" stroke-width="2.4" stroke-linecap="round"/>`,
   capsule:`<g transform="rotate(-40 32 32)"><path d="M32 6a12 12 0 0 0-12 12v14h24V18A12 12 0 0 0 32 6z" ${W} ${S}/><path d="M20 32v14a12 12 0 0 0 24 0V32z" fill="${paper}" ${S}/><path d="M25 14v12" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/></g>`,
   sachet:`<path d="M13 11l3.25-3 3.25 3 3.25-3 3.25 3 3.25-3 3.25 3 3.25-3 3.25 3 3.25-3 3.25 3 3.25-3 3.25 3V53a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5z" ${W} ${S}/><path d="M13 17h38" stroke="${ink}" stroke-opacity=".3" stroke-width="1.6"/><rect x="19" y="26" width="26" height="17" rx="3.5" fill="${paper}" ${S}/><path d="M25 34.5h14" stroke="${deep}" stroke-width="2.2" stroke-linecap="round"/><path d="M17.5 22v28" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>`,
   cream:`<g transform="rotate(-30 32 32)"><rect x="26" y="3" width="12" height="9" rx="2" fill="${deep}" ${S}/><path d="M22 12h20l4 38H18z" ${W} ${S}/><path d="M16 50h32v6H16z" fill="${deep}" ${S}/><rect x="25" y="22" width="14" height="14" rx="2.5" fill="${paper}" ${S}/><path d="M28.5 29h7" stroke="${deep}" stroke-width="2.2" stroke-linecap="round"/></g>`,
   inhaler:`<rect x="28" y="4" width="16" height="34" rx="5" fill="${paper}" ${S}/><path d="M16 34h28a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H24a8 8 0 0 1-8-8z" ${W} ${S}/><rect x="8" y="40" width="10" height="12" rx="3" fill="${deep}" ${S}/><path d="M33 10v20" stroke="${f}" stroke-width="2.4" stroke-linecap="round"/>`};
  return `<defs>${wash}</defs>${shapes[id] || shapes.bottle}`;
}

/** The medicine's picture: photo, emoji or drawn icon in its colour. */
export function MedGlyph({ m, size = 26, photo = true }) {
  if (photo && m?.photo) return <img class="row-photo" src={m.photo} alt="" />;
  const ic = m?.icon;
  if (ic && ic.startsWith('e:')) return <span class="med-emoji" style={{ fontSize: `${Math.round(size * 0.85)}px` }}>{ic.slice(2)}</span>;
  const col = /^#[0-9a-f]{6}$/i.test(m?.color || '') ? m.color : '#8b5cf6';
  if (isDrawn()) {
    const dark = document.documentElement.dataset.theme !== 'light';
    return <svg class="med-svg drawn" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: drawnShape(ic || defaultShape(m), col, dark) }} />;
  }
  return (
    <svg class="med-svg" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <Shape id={ic || defaultShape(m)} c={m?.color || '#8b5cf6'} />
    </svg>
  );
}

/** A plain-string stand-in for places that need text (widgets, notifications). */
export const medEmoji = (m) => (m?.icon?.startsWith('e:') ? m.icon.slice(2) : isPill(m) ? '💊' : '🧴');
