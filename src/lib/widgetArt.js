// The hand-drawn widgets: the app draws the icons, leaves and the child's name in the theme's colours
// (light and dark) and hands them to the native widgets as small PNG files, with the paper colours.
import { drawnArt, matteFor, ICONS } from './look.jsx';

const hexRgb = (hx) => { const n = parseInt((hx || '#e8937d').slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** The hand-drawn look's colours (as in look.css), solid, for day and night. */
export function widgetPalette(accent) {
  const a = hexRgb(accent);
  const one = (dark) => {
    const paper = mix([...(dark ? [31, 24, 19] : [242, 235, 224])], a, dark ? 0.07 : 0.09);
    const card = mix([...(dark ? [44, 34, 28] : [252, 248, 242])], a, dark ? 0.06 : 0.03);
    const text = dark ? [221, 208, 195] : [42, 29, 23];
    const m = matteFor(accent, dark);
    return {
      paper: hex(paper), card: hex(card),
      line: hex(mix(card, a, dark ? 0.3 : 0.45)),
      text: hex(text), muted: hex(mix(card, text, dark ? 0.58 : 0.62)),
      title: hex(mix(dark ? [90, 74, 64] : [59, 42, 34], a, dark ? 0.72 : 0.52)),
      matte: m.fill, onMatte: m.ink,
    };
  };
  return { light: one(false), dark: one(true) };
}

/** The drawn icon for an emoji (or '' when there isn't one, and the widget keeps the emoji). */
export const iconNameFor = (emoji) => ICONS[String(emoji || '').replace(/\uFE0F/g, '')] || '';

const png = (c) => c.toDataURL('image/png').split(',')[1];

/** The child's name in Young Serif, in the heading colour. */
async function titleArt(text, colour) {
  try { await document.fonts.load('64px "Young Serif"'); } catch { /* falls back to a serif */ }
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = '64px "Young Serif", Georgia, serif';
  x.font = font;
  const w = Math.min(900, Math.ceil(x.measureText(text).width) + 8);
  c.width = w; c.height = 84;
  x.font = font; x.fillStyle = colour; x.textBaseline = 'alphabetic';
  x.fillText(text, 2, 64, w - 4);
  return c;
}

let lastKey = localStorage.getItem('eyebaby:widgetArt') || '';
/** Draws whatever changed and returns { name: base64 PNG } for the native side (null when nothing did). */
export async function widgetArtFiles({ accent, glow, icons, title, pal }) {
  const names = [...new Set(icons.filter(Boolean))].sort();
  const key = [accent, glow, names.join(','), title, 2].join('|');
  if (key === lastKey) return null;
  const files = {};
  await Promise.all([false, true].flatMap((dark) => {
    const sfx = dark ? '_d' : '_l';
    return [
      ...names.map(async (n) => { try { files[`ic_${n}${sfx}`] = png(await drawnArt(n, accent, dark, glow)); } catch { /* emoji stays */ } }),
      ...[2, 5].map(async (n) => { try { files[`leaf_${n}${sfx}`] = png(await drawnArt(n, accent, dark, glow, 160)); } catch { /* no leaf */ } }),
      title ? titleArt(title, (dark ? pal.dark : pal.light).title).then((c) => { files[`title${sfx}`] = png(c); }).catch(() => {}) : null,
    ];
  }));
  return { files, key };
}
export function artSaved(key) { lastKey = key; try { localStorage.setItem('eyebaby:widgetArt', key); } catch { /* fine */ } }
