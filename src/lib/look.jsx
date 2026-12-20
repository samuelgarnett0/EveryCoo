// The hand-drawn look: swaps the app's emoji for the hand-drawn icons, recoloured for the theme,
// and adds the leaves. The other look ("Modern", the glow and glass) leaves everything as it was.
import { options, h, Fragment } from 'preact';
import { useState, useEffect } from 'preact/hooks';

/** Emoji → icon file (public/look/icons/<name>.webp). */
export const ICONS = {
  '🤱': 'breast', '🍼': 'bottle', '⏳': 'made-bottle', '🧷': 'nappy', '💧': 'wet', '💩': 'dirty', '💤': 'nap', '😴': 'add-sleep',
  '💊': 'medicine', '🌡': 'temp', '🫙': 'pump', '🥣': 'solids', '🤮': 'sick', '📏': 'measure', '⭐': 'milestone', '🗣': 'word',
  '🤟': 'sign', '🪜': 'ladder', '🩺': 'appointment', '📲': 'send-to-partner', '🌙': 'sleep', '☀': 'awake', '⏰': 'alarm',
  '💉': 'vaccine', '🤒': 'unwell', '🩹': 'plaster', '🧴': 'cream', '🦷': 'teeth', '📈': 'growth', '⚖': 'scales', '🛡': 'shield',
  '📞': 'phone', '⚠': 'warning', '💛': 'heart', '✨': 'sparkle', '✅': 'tick', '❌': 'cross', '🎉': 'celebrate', '🔍': 'search',
  '🔒': 'lock', '🔔': 'bell', '📅': 'calendar', '📷': 'camera', '🎁': 'gift',
  '😫': 'face-struggling', '😔': 'face-low', '😐': 'face-getting-by', '🙂': 'face-pretty-good', '😄': 'face-great',
  '❄': 'frozen-milk', '🧊': 'frozen-milk',
  '🤍': 'sound-white', '🩷': 'sound-pink', '🤎': 'sound-brown', '🌧': 'sound-rain', '🌊': 'sound-waves', '🤫': 'sound-shush',
  '💗': 'sound-heartbeat', '🫄': 'sound-womb', '🌀': 'sound-fan',
  '🌱': 'cat-growing', '🌈': 'cat-activities', '🏡': 'cat-family', '⚙': 'cat-settings', '💾': 'cat-backup', '📤': 'cat-share',
  '📺': 'tv', '🛁': 'bath', '🚽': 'potty', '📚': 'books', '📖': 'books', '🎒': 'school', '🧸': 'play', '🐢': 'tummy-time',
  '🌳': 'outdoors', '🎶': 'music', '🎨': 'arts', '🧱': 'building', '🫧': 'sensory', '🎭': 'pretend', '🧩': 'puzzles', '👫': 'playdate',
  '😩': 'face-struggling',
  // tummy, allergy and symptom faces: babies, so they read as your child rather than you
  '😊': 'face-happy', '😋': 'face-yum', '🤔': 'face-unsure', '😣': 'face-sore', '😖': 'face-grimace', '🤢': 'face-queasy',
  '🥄': 'spoon', '🍽': 'plate', '🥛': 'milk', '💦': 'splash', '🪨': 'stone', '🕊': 'coo',
  '✏': 'edit', '🗑': 'bin', '👁': 'eye', '💡': 'tip', '📝': 'notes', '📋': 'clipboard', '📄': 'document', '📌': 'pin',
  '💬': 'speech', '📱': 'mobile', '🎮': 'game', '📸': 'camera',
  '🏠': 'house', '🏫': 'nursery', '🏥': 'hospital', '🧭': 'compass', '📦': 'box', '🛒': 'basket', '🧺': 'basket', '📥': 'import',
  '➕': 'add', '💞': 'hearts', '🧪': 'tester', '🔐': 'app-lock', '🎙': 'mic',
  '👩': 'mum', '👨': 'dad', '👶': 'baby', '👧': 'girl', '🕐': 'clock', '🪟': 'window', '🌟': 'star', '🔇': 'mute', '🩲': 'pants',
  '🙋': 'hand-up', '🪑': 'chair', '🥪': 'sandwich', '👕': 'tshirt', '🏊': 'swim', '✉': 'letter', '✈': 'plane', '🌴': 'palm', '🎛': 'cat-customise',
  '🎄': 'christmas-tree', '🎂': 'cake', '🧁': 'cake', '🐣': 'chick', '🎃': 'pumpkin', '🎈': 'balloon', '🎀': 'bow', '💐': 'flowers', '👔': 'tie', '💌': 'love-letter', '💝': 'heart-gift',
  '🆘': 'sos', '🧻': 'wipes', '📍': 'pin', '⏱': 'stopwatch', '📊': 'chart', '🗓': 'planner', '🔊': 'speaker', '☁': 'cloud', '🛠': 'tools',
  '📎': 'paperclip', '🛍': 'shopping-bag', '🤝': 'handshake', '🏁': 'finish-flag', '🕘': 'wall-clock',
  '🥫': 'formula-tin', '📣': 'megaphone', '🔄': 'update', '👪': 'family-kids', '🧹': 'vacuum',
  '😍': 'face-love', '😬': 'face-teething', '😘': 'face-kiss', '🤷': 'face-shrug',
};
/** Drawn people and faces keep their own colours (skin, a queasy green), whatever the theme. */
const NATURAL = new Set(['face-happy', 'face-yum', 'face-unsure', 'face-sore', 'face-grimace', 'face-queasy', 'mum', 'dad', 'baby', 'girl', 'hand-up', 'swim', 'coo', 'face-great', 'face-pretty-good', 'face-getting-by', 'face-low', 'face-struggling', 'illness',
  // occasions read by their own colours: a green tree, an orange pumpkin, a yellow chick
  'christmas-tree', 'cake', 'chick', 'pumpkin', 'balloon', 'bow', 'flowers', 'tie', 'love-letter', 'heart-gift',
  'face-love', 'face-teething', 'face-kiss', 'face-shrug', 'handshake', 'unwell', 'family-kids']);

/** Icons that read by their colour (the sun, the moon, water) keep a soft tint of their own: [hue, how strong]. */
const TINT = {
  awake: [0.115, 0.55], milestone: [0.12, 0.5], star: [0.12, 0.5], warning: [0.1, 0.5],
  sleep: [0.63, 0.32, 1], nap: [0.63, 0.32, 1],
  wet: [0.56, 0.42, 1], splash: [0.56, 0.42, 1], 'sound-rain': [0.57, 0.36, 1], 'sound-waves': [0.55, 0.38, 1], bath: [0.54, 0.3], 'frozen-milk': [0.55, 0.3, 1],
  temp: [0.01, 0.48], sos: [0.01, 0.5], heart: [0.97, 0.4], hearts: [0.97, 0.4], cross: [0.01, 0.42],
  outdoors: [0.28, 0.34], 'cat-growing': [0.28, 0.34], palm: [0.28, 0.34], tick: [0.29, 0.38],
};

/** The app's line icons that have a hand-drawn version (others, like the tab bar's, stay as lines). */
export const LINE_ICONS = { bottle: 'bottle', breast: 'breast', pump: 'pump', nappy: 'nappy', pill: 'medicine', thermo: 'temp', spoon: 'solids', drop: 'wet', moon: 'sleep', sun: 'awake', ruler: 'measure', gift: 'gift', school: 'school', book: 'books', blocks: 'building' };
const NAMES = [...new Set(Object.values(ICONS))];
const LEAVES = [1, 2, 3, 4, 5, 6];
const KEYS = Object.keys(ICONS).sort((a, b) => b.length - a.length);
// an emoji inside a skin-tone or joined sequence (👶🏽, 👩‍🍼) stays whole as an emoji
const RE = new RegExp(`(?<!\\u200D)(${KEYS.map((k) => k.replace(/[*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\uFE0F?(?!\\uD83C[\\uDFFB-\\uDFFF]|\\u200D)`, 'g');
const QUICK = /[☀-➿⏰-⏺⭐]|\uD83C|\uD83D|\uD83E/;
const SKIP = new Set(['option', 'textarea', 'title', 'style', 'script', 'svg', 'text', 'tspan', 'input', 'select']);

let on = false;
const ico = (name) => h('i', { class: `ei ei-${name}`, 'aria-hidden': 'true' });

function swap(str) {
  if (!QUICK.test(str)) return str;
  RE.lastIndex = 0;
  const out = [];
  let last = 0, m;
  while ((m = RE.exec(str))) {
    if (m.index > last) soft(str.slice(last, m.index), out);
    out.push(ico(ICONS[m[1]]));
    last = m.index + m[0].length;
  }
  if (last < str.length) soft(str.slice(last), out);
  return out.length === 1 && out[0] === str ? str : out;
}
// Emoji with no hand-drawn icon yet: softened (muted colour) so they sit quietly with the drawings.
const ANY = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D|\p{Extended_Pictographic}|\p{Emoji_Modifier})*)/gu;
function soft(str, out) {
  if (!QUICK.test(str)) { out.push(str); return; }
  let last = 0, m;
  ANY.lastIndex = 0;
  while ((m = ANY.exec(str))) {
    if (m[0].codePointAt(0) < 0x2190) continue;
    if (m.index > last) out.push(str.slice(last, m.index));
    const c = m[0].codePointAt(0);
    // faces keep most of their colour, so eyes and mouths stay easy to read
    const face = (c >= 0x1F600 && c <= 0x1F64F) || (c >= 0x1F910 && c <= 0x1F92F) || (c >= 0x1F970 && c <= 0x1F97F) || (c >= 0x1F466 && c <= 0x1F487) || c === 0x1F9D2;
    out.push(h('span', { class: face ? 'em-soft face' : 'em-soft', 'aria-hidden': 'true', 'data-emoji': '1' }, m[0]));
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push(str.slice(last));
}
function walk(c) {
  if (typeof c === 'string') return swap(c);
  if (Array.isArray(c)) {
    let changed = false;
    const out = c.map((x) => { const y = walk(x); if (y !== x) changed = true; return y; });
    return changed ? out : c;
  }
  return c;
}

/** Hooks into every element as it's made, so emoji anywhere in the app become icons. */
export function installLook() {
  const prev = options.vnode;
  options.vnode = (v) => {
    if (on && ((typeof v.type === 'string' && !SKIP.has(v.type)) || v.type === Fragment) && !v.props?.['data-emoji']) {
      const c = v.props.children;
      if (c != null && typeof c !== 'object' ? typeof c === 'string' : Array.isArray(c)) {
        const n = walk(c);
        if (n !== c) v.props.children = n;
      }
    }
    if (prev) prev(v);
  };
}

/** The look in use: 'drawn' (default) or 'modern'. */
export const lookOf = (settings) => (settings?.look === 'modern' ? 'modern' : 'drawn');
export const isDrawn = () => on;

// Whether the page is dark right now. Drawings baked in light or dark colours listen to this, so they
// redraw when the phone switches between day and night (the theme can follow the phone).
const isDarkNow = () => document.documentElement.dataset.theme !== 'light';
const darkFns = new Set();
let darkObs;
export function useDark() {
  const [dark, setDark] = useState(isDarkNow);
  useEffect(() => {
    const fn = () => setDark(isDarkNow());
    darkFns.add(fn);
    if (!darkObs) { darkObs = new MutationObserver(() => darkFns.forEach((f) => f())); darkObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); }
    fn();
    return () => darkFns.delete(fn);
  }, []);
  return dark;
}
/** Set straight away while rendering, so a switch redraws everything in the right look. */
export function syncLook(settings) { on = lookOf(settings) === 'drawn'; document.documentElement.dataset.look = on ? 'drawn' : 'modern'; return on; }

// ---------- recolouring for the theme ----------
// full addresses: a url() kept in a CSS variable is otherwise read relative to the stylesheet that uses it
const base = (p) => new URL(`${import.meta.env.BASE_URL || './'}look/${p}.webp`, document.baseURI).href;
const imgCache = new Map();
function load(src) {
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return imgCache.get(src);
}
function hexHue(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return 0.035;
  const hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return ((hh / 6) + 1) % 1;
}
function rgb2hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let hh = 0;
  if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [((hh / 6) + 1) % 1, mx ? d / mx : 0, mx];
}
function hsv2rgb(hh, s, v) {
  const i = Math.floor(hh * 6) % 6, f = hh * 6 - Math.floor(hh * 6), p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
}
/** Night mode's faint paper edge round each drawing. Off in 1.0.14, back on for a look in 1.0.15 (set false to take it off). */
export let DARK_RIM = true;
export const setDarkRim = (on) => { DARK_RIM = on; };
const clip = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Light: the art as drawn, its colours turned to the theme's hue. Dark: softer and dimmer for night feeds. */
function recolour(img, hue, dark, leaf, asDrawn, natural, tint) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  if ((asDrawn && !tint) || (natural && !dark)) return c;
  if (tint) hue = tint[0];
  if (natural) { x.filter = 'brightness(.86) saturate(.9)'; x.clearRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0); x.filter = 'none'; return DARK_RIM ? rim(c) : c; }
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let k = 0; k < p.length; k += 4) {
    if (!p[k + 3]) continue;
    let r = p[k] / 255, g = p[k + 1] / 255, b = p[k + 2] / 255;
    const [hh, s, v] = rgb2hsv(r, g, b);
    let w = clip((s - (dark ? 0.05 : 0.06)) / 0.12);
    // white insides (a water drop, the moon) take a pale wash of the tint too
    let wash = tint && tint[2] && w < 1 ? clip((v - 0.62) / 0.2) * (1 - w) : 0;
    if (leaf) w *= hh > 0.15 && hh < 0.45 ? (dark ? 0.3 : 0.35) : 1;
    if (!dark) {
      const s2 = tint ? s * (1 - w) + clip(s * 2.2, 0, tint[1]) * w + tint[1] * 0.5 * wash : s * (1 - w) + Math.min(s * 1.1, 0.52) * w;
      w = Math.max(w, wash);
      const [tr, tg, tb] = hsv2rgb(hue, s2, v);
      r = tr * w + r * (1 - w); g = tg * w + g * (1 - w); b = tb * w + b * (1 - w);
    } else if (leaf) {
      w *= 0.85;
      const s2 = clip(s * 1.2, 0, 0.5), v2 = clip(v * 0.85);
      const [ar, ag, ab] = hsv2rgb(hue, s2, v2), [or, og, ob] = hsv2rgb(hh, s2, v2);
      r = ar * w + or * (1 - w); g = ag * w + og * (1 - w); b = ab * w + ob * (1 - w);
    } else {
      // keep the dark lines and the drawing's own colours: a gentle pull to the theme, brights dimmed for night
      w = tint ? Math.max(w * 0.9, wash) : w * 0.45;
      const h2 = w ? hh + ((((hue - hh) % 1) + 1.5) % 1 - 0.5) * w : hh;
      const v2 = v < 0.45 ? v : 0.45 + (v - 0.45) * 0.78;
      [r, g, b] = hsv2rgb(((h2 % 1) + 1) % 1, tint && w ? Math.max(clip(s * 1.8, 0, tint[1] * 0.85), tint[1] * 0.45 * wash) : s * 0.92, v2);
    }
    p[k] = r * 255; p[k + 1] = g * 255; p[k + 2] = b * 255;
  }
  x.putImageData(d, 0, 0);
  return dark && !leaf && DARK_RIM ? rim(c) : c;
}
/** Dark mode: a faint paper rim just outside the drawing, so its dark outline doesn't sink into the dark card. */
function rim(c) {
  const W = c.width, H = c.height, r = W / 55;
  const s = document.createElement('canvas'); s.width = W; s.height = H;
  const sx = s.getContext('2d');
  for (let k = 0; k < 12; k++) sx.drawImage(c, Math.cos(k * Math.PI / 6) * r, Math.sin(k * Math.PI / 6) * r);
  sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgb(237,222,199)'; sx.fillRect(0, 0, W, H);
  const o = document.createElement('canvas'); o.width = W; o.height = H;
  const ox = o.getContext('2d');
  ox.filter = `blur(${(W / 160).toFixed(2)}px)`; ox.globalAlpha = 0.55; ox.drawImage(s, 0, 0);
  ox.filter = 'none'; ox.globalAlpha = 1; ox.drawImage(c, 0, 0);
  return o;
}
/** For the home-screen widgets: one drawn icon (or leaf, for a number) recoloured exactly as the app shows it. */
export async function drawnArt(name, accent, dark, glow, size = 128) {
  const leaf = typeof name === 'number';
  const asDrawn = !dark && (glow || 'coo') === 'coo';
  const img = await load(base(leaf ? `leaves/leaf-${name}` : `icons/${name}`));
  const c = asDrawn && leaf ? (() => { const k = document.createElement('canvas'); k.width = img.naturalWidth; k.height = img.naturalHeight; k.getContext('2d').drawImage(img, 0, 0); return k; })()
    : recolour(img, hexHue(accent || '#e8937d'), dark, leaf, asDrawn, !leaf && NATURAL.has(name), leaf ? undefined : TINT[name]);
  const sc = Math.min(1, size / Math.max(c.width, c.height));
  const o = document.createElement('canvas');
  o.width = Math.round(c.width * sc); o.height = Math.round(c.height * sc);
  const ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, 0, 0, o.width, o.height);
  return o;
}
const toUrl = (c) => new Promise((res) => c.toBlob((b) => res(b ? URL.createObjectURL(b) : c.toDataURL()), 'image/webp', 0.9));

let styleEl, current = '', urls = [];
async function paint(key, hue, dark, asDrawn) {
  const rules = [];
  const made = [];
  await Promise.all([
    ...(asDrawn ? NAMES.filter((n) => TINT[n]) : NAMES).map(async (n) => {
      try { const u = await toUrl(recolour(await load(base(`icons/${n}`)), hue, dark, false, asDrawn, NATURAL.has(n), TINT[n])); made.push(u); rules.push(`.ei-${n}{background-image:url(${u})}`); } catch { /* keep the plain one */ }
    }),
    ...(asDrawn ? [] : LEAVES).map(async (n) => {
      try { const u = await toUrl(recolour(await load(base(`leaves/leaf-${n}`)), hue, dark, true, asDrawn)); made.push(u); rules.push(`:root{--leaf-${n}:url(${u})}`); } catch { /* keep the plain one */ }
    }),
  ]);
  if (key !== current) { made.forEach((u) => URL.revokeObjectURL(u)); return; }
  styleEl.textContent = rules.join('\n');
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = made;
}

const hexRgb = (hx) => { const n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const toHex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const lumOf = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** A flat (matte) fill in the theme colour and whichever text colour reads best on it. */
export function matteFor(accent, dark) {
  const a = hexRgb(accent || '#e8937d');
  const fill = dark ? mixRgb(a, [43, 33, 27], 0.58) : mixRgb(a, [59, 42, 34], 0.1);
  const darkInk = [42, 29, 23], lightInk = dark ? [236, 222, 207] : [255, 250, 244];
  const ink = contrast(fill, darkInk) >= contrast(fill, lightInk) ? darkInk : lightInk;
  const soft = dark ? mixRgb(a, [43, 33, 27], 0.82) : mixRgb(a, [252, 248, 242], 0.78);
  return { fill: toHex(fill), ink: toHex(ink), soft: toHex(soft), softInk: dark ? '#e0d1c2' : toHex(mixRgb(a, [42, 29, 23], 0.72)) };
}

/** Called with the theme: turns the look on or off and recolours the icons for the accent. */
export function applyLook(settings, accent, theme) {
  const look = lookOf(settings);
  const root = document.documentElement;
  root.dataset.look = look;
  const was = on;
  on = look === 'drawn';
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'look-icons';
    // the plain files first, so icons show straight away while the recoloured ones are made
    const plain = document.createElement('style');
    plain.textContent = NAMES.map((n) => `.ei-${n}{background-image:url(${base(`icons/${n}`)})}`).join('\n')
      + `\n:root{${LEAVES.map((n) => `--leaf-${n}:url(${base(`leaves/leaf-${n}`)})`).join(';')}}`;
    document.head.append(plain, styleEl);
  }
  if (!on) return was !== on;
  const dark = theme !== 'light';
  const m = matteFor(accent, dark), rs = root.style;
  rs.setProperty('--matte', m.fill); rs.setProperty('--on-matte', m.ink); rs.setProperty('--matte-soft', m.soft); rs.setProperty('--on-matte-soft', m.softInk);
  const asDrawn = !dark && (settings.glow || 'coo') === 'coo';
  const hue = hexHue(accent || '#e8937d');
  const key = `${dark}|${asDrawn}|${hue.toFixed(3)}`;
  if (key !== current) {
    current = key;
    // as drawn: only the few tinted icons (sun, moon, water…) are repainted
    (window.requestIdleCallback || setTimeout)(() => paint(key, hue, dark, asDrawn));
  }
  return was !== on;
}

/** The leaves round the edges and faintly behind the cards. */
export function Leaves() {
  return (
    <div class="look-leaves" aria-hidden="true">
      <i class="lf lf-a" /><i class="lf lf-b" /><i class="lf lf-c" /><i class="lf lf-d" /><i class="lf lf-e" /><i class="lf lf-f" /><i class="lf lf-g" /><i class="lf lf-h" />
    </div>
  );
}

/** The drawing with its coloured parts turned to one hue, saturation and shading kept as drawn; dimmed at night like the rest. */
function hueOnly(img, hue, dark) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let k = 0; k < p.length; k += 4) {
    if (!p[k + 3]) continue;
    const [hh, sat, v] = rgb2hsv(p[k] / 255, p[k + 1] / 255, p[k + 2] / 255);
    const w = clip((sat - 0.08) / 0.14);
    const h2 = hh + ((((hue - hh) % 1) + 1.5) % 1 - 0.5) * w;
    const v2 = dark && v > 0.45 ? 0.45 + (v - 0.45) * 0.78 : v;
    const [r, g, b] = hsv2rgb(((h2 % 1) + 1) % 1, dark ? sat * 0.92 : sat, v2);
    p[k] = r * 255; p[k + 1] = g * 255; p[k + 2] = b * 255;
  }
  x.putImageData(d, 0, 0);
  return dark && DARK_RIM ? rim(c) : c;
}

/** One drawn icon washed in a colour of the person's choosing (each formula's tin in its own colour). Modern shows the emoji. */
const tinted = new Map();
export function TintedIcon({ name, emoji, color, size = 30 }) {
  const dark = useDark();
  const [src, setSrc] = useState(null);
  useEffect(() => {
    if (!on || !color) return undefined;
    const key = `${name}|${color}|${dark}|${DARK_RIM}`;
    if (!tinted.has(key)) tinted.set(key, load(base(`icons/${name}`)).then((img) => toUrl(hueOnly(img, hexHue(color), dark))));
    let live = true;
    tinted.get(key).then((u) => { if (live) setSrc(u); }, () => {});
    return () => { live = false; };
  }, [name, color, dark]);
  if (!on || !src) return h(Fragment, null, emoji);
  return h('img', { src, width: size, height: size, alt: '', class: 'tinted-ico', draggable: false });
}
