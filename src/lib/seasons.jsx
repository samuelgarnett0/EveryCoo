// Seasons and occasions for the hand-drawn look: each has its own leaves (keeping their colours on
// every theme), a slight paper tint (look.css) and one gentle animation behind the cards.
import { useEffect, useRef } from 'preact/hooks';
import { useStore } from './store.js';
import { useNow } from '../ui/kit.jsx';

export const SEASONS = [
  { id: 'winter', label: 'Winter', fx: 'snow' },
  { id: 'love', label: "Valentine's", fx: 'hearts' },
  { id: 'spring', label: 'Spring', fx: 'petals' },
  { id: 'summer', label: 'Summer', fx: 'motes' },
  { id: 'autumn', label: 'Autumn', fx: 'leaves' },
  { id: 'party', label: 'Birthday', fx: 'confetti' },
];
const FX = Object.fromEntries(SEASONS.map((s) => [s.id, s.fx]));

/** Within a day of the child's birthday (not in the first week of life). */
export function nearBirthday(birth, now = new Date()) {
  if (!birth) return false;
  const b = new Date(`${birth}T12:00:00`);
  if (Number.isNaN(+b) || now - b < 7 * 864e5) return false;
  return [-1, 0, 1].some((k) => { const d = new Date(now); d.setDate(d.getDate() + k); return d.getMonth() === b.getMonth() && d.getDate() === b.getDate(); });
}

/** Which season shows: chosen in Customise, or by the date (the child's birthday comes first). */
export function seasonFor(settings = {}, birth, now = new Date()) {
  const pick = settings.seasonLeaves || 'auto';
  if (pick === 'classic') return null;
  if (pick !== 'auto') return FX[pick] ? pick : null;
  if (settings.birthdayLook !== false && nearBirthday(birth, now)) return 'party';
  const m = now.getMonth() + 1, d = now.getDate();
  if (m === 12 || (m === 1 && d <= 6)) return 'winter';
  if (m === 2 && d >= 7 && d <= 14) return 'love';
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return null;
}

const url = (p) => new URL(`${import.meta.env.BASE_URL || './'}look/seasons/${p}.webp`, document.baseURI).href;
let styleEl;
function applySeason(id) {
  const root = document.documentElement;
  if (id) root.dataset.season = id; else delete root.dataset.season;
  if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'season-leaves'; document.head.append(styleEl); }
  styleEl.textContent = id ? `:root[data-season='${id}']{${[1, 2, 3, 4, 5, 6].map((n) => `--leaf-${n}:url(${url(`${id}-${n}`)})`).join(';')}}` : '';
}

// ---------- the little animations ----------
const R = (a, b) => a + Math.random() * (b - a);
const pickOf = (xs) => xs[Math.floor(Math.random() * xs.length)];
const COUNT = { snow: 22, petals: 9, motes: 16, leaves: 5, hearts: 7, confetti: 12 };
const CONFETTI = ['#f2a7a0', '#f6d38a', '#a9cdb6', '#f4c3cf', '#bcd3ee'];
function particle(k, W, H, y) {
  const p = { x: R(0, W), y: y ?? R(-H * 0.1, H), vx: R(-0.15, 0.15), vy: 0, rot: R(0, 6.3), vr: R(-0.02, 0.02), ph: R(0, 6.3), a: R(0.45, 0.85), r: 2 };
  if (k === 'snow') { p.vy = R(0.25, 0.55); p.r = R(1.2, 3); }
  if (k === 'petals') { p.vy = R(0.35, 0.6); p.vx = R(0.15, 0.4); p.r = R(4, 6); p.c = pickOf(['#f4b9c2', '#f7cdd3', '#f1a9b5']); }
  if (k === 'motes') { p.vy = -R(0.12, 0.3); p.r = R(1, 2.2); }
  if (k === 'leaves') { p.vy = R(0.45, 0.8); p.r = R(7, 10); p.vr = R(-0.03, 0.03); p.c = pickOf(['#d98a3d', '#c4622d', '#e0a450', '#b8572f']); }
  if (k === 'hearts') { p.vy = -R(0.25, 0.45); p.r = R(5, 8); p.c = pickOf(['#ef9aa6', '#e7808f', '#f3b3bb']); }
  if (k === 'confetti') { p.vy = R(0.3, 0.6); p.r = R(3, 5); p.c = pickOf(CONFETTI); }
  return p;
}
// Soft glowing dots drawn once and stamped each frame: a canvas shadow blur per flake every frame was the costly part.
const sprites = {};
function glowDot(fill, glow, blur) {
  const key = fill + blur;
  if (sprites[key]) return sprites[key];
  const R0 = 10, pad = blur * 2, n = (R0 + pad) * 2, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d'); g.fillStyle = fill; g.shadowColor = glow; g.shadowBlur = blur * 2.5;
  g.beginPath(); g.arc(n / 2, n / 2, R0, 0, 7); g.fill();
  return (sprites[key] = { c, s: n / R0 });
}
function stamp2(x, sp, p) { const d = p.r * sp.s; x.drawImage(sp.c, p.x - d / 2, p.y - d / 2, d, d); }
function draw(x, p, k) {
  if (k === 'snow') { x.globalAlpha = p.a; stamp2(x, glowDot('rgba(255,255,255,.95)', 'rgba(255,255,255,.8)', 4), p); return; }
  if (k === 'motes') { x.globalAlpha = p.a * (0.5 + 0.5 * Math.sin(p.ph)); stamp2(x, glowDot('#f3cf73', '#f6d98a', 6), p); return; }
  x.save(); x.globalAlpha = p.a; x.translate(p.x, p.y); x.rotate(p.rot);
  if (false) { /* dots are drawn above */ }
  else if (k === 'petals') { x.fillStyle = p.c; x.beginPath(); x.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 7); x.fill(); }
  else if (k === 'leaves') {
    const r = p.r; x.fillStyle = p.c; x.strokeStyle = 'rgba(90,50,30,.6)'; x.lineWidth = 0.8;
    x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(r * 0.8, -r * 0.4, r * 0.6, r * 0.6, 0, r); x.bezierCurveTo(-r * 0.6, r * 0.6, -r * 0.8, -r * 0.4, 0, -r); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(0, -r * 0.8); x.lineTo(0, r * 1.2); x.stroke();
  } else if (k === 'hearts') {
    const s = p.r / 8; x.scale(s, s); x.rotate(-p.rot * 0.8); x.fillStyle = p.c;
    x.beginPath(); x.moveTo(0, 3); x.bezierCurveTo(-8, -3, -4, -9, 0, -4); x.bezierCurveTo(4, -9, 8, -3, 0, 3); x.fill();
  } else if (k === 'confetti') { x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); }
  x.restore();
}

function SeasonFx({ kind, dark, burstKey }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !kind || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const x = c.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const size = () => { W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; };
    size();
    const full = Math.round(COUNT[kind] * (dark ? 0.5 : 1));
    let ps = Array.from({ length: full }, () => particle(kind, W, H));
    // busy for a few seconds when the app opens, then a trickle
    let target = full, settle = setTimeout(() => { target = Math.max(2, Math.round(full * 0.45)); }, 8000);
    if (burstKey && localStorage.getItem('everycoo:burst') !== burstKey) {
      localStorage.setItem('everycoo:burst', burstKey);
      for (let i = 0; i < 46; i++) ps.push({ ...particle('confetti', W, H), x: W / 2 + R(-20, 20), y: H * 0.3, r: R(3, 6), vx: R(-2.6, 2.6), vy: R(-3.6, -1.2), vr: R(-0.2, 0.2), a: 0.9, burst: 1 });
    }
    const dim = dark ? 0.55 : 1;
    let raf, last = 0;
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      if (document.documentElement.dataset.idle === '1') { cancelAnimationFrame(raf); raf = 0; return; }
      if (t - last < 48) return; // ~20 frames a second is plenty for slow drifting
      last = t;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      let steady = 0;
      ps = ps.filter((p) => {
        p.ph += 0.03; p.x += p.vx + Math.sin(p.ph) * 0.25; p.y += p.vy; p.rot += p.vr;
        if (p.burst) { p.vy += 0.06; p.vx *= 0.985; p.a -= 0.004; if (p.a <= 0 || p.y > H + 10) return false; }
        else {
          const out = (p.vy > 0 && p.y > H + 12) || (p.vy < 0 && p.y < -12);
          if (out) { if (steady >= target) return false; p.y = p.vy > 0 ? -12 : H + 12; p.x = R(0, W); }
          if (p.x > W + 12) p.x = -12; if (p.x < -12) p.x = W + 12;
          steady++;
        }
        const a = p.a; p.a *= dim; draw(x, p, p.burst ? 'confetti' : kind); p.a = a;
        return true;
      });
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('everycoo:active', vis);
    window.addEventListener('resize', size);
    return () => { cancelAnimationFrame(raf); clearTimeout(settle); document.removeEventListener('visibilitychange', vis); window.removeEventListener('everycoo:active', vis); window.removeEventListener('resize', size); x.clearRect(0, 0, c.width, c.height); };
  }, [kind, dark, burstKey]);
  return <canvas ref={ref} class="season-fx" aria-hidden="true" />;
}

/** Sets the season's leaves and tint, and runs its animation (hand-drawn look only). */
export function SeasonHost({ dark }) {
  useNow(30 * 60e3);
  const settings = useStore((s) => s.settings);
  const baby = useStore((s) => s.baby);
  const id = seasonFor(settings, baby.birth);
  useEffect(() => { applySeason(id); return () => applySeason(null); }, [id]);
  if (!id || settings.seasonFx === false) return null;
  const today = new Date().toDateString();
  return <SeasonFx kind={FX[id]} dark={dark} burstKey={id === 'party' ? `${baby.id}|${today}` : null} />;
}
