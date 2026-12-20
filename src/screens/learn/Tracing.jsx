// Trace it: follow a moving star along each stroke of a number or letter, in the order taught at school.
// Forgiving: lifting a finger keeps what's done, and only nearby movement along the stroke counts.
import { useState, useRef, useEffect, useMemo } from 'preact/hooks';
import { haptic } from '../../lib/native.js';
import { say } from '../../lib/speak.js';
import { kidTap } from '../../ui/kidSafe.jsx';

// Strokes in a 100 × 155 box: capitals and tall letters from y 20, small letters from y 60, line at y 120.
const G = {
  0: ['M50 20 C15 20 15 120 50 120 C85 120 85 20 50 20'], 1: ['M35 35 L55 20 L55 120'],
  2: ['M25 42 C25 10 80 10 75 45 C72 65 40 90 25 120 L80 120'], 3: ['M25 30 C40 10 80 15 75 45 C72 62 55 68 45 68 C60 68 82 78 78 100 C74 125 35 128 22 110'],
  4: ['M60 20 L20 90 L82 90', 'M62 50 L62 120'], 5: ['M32 20 L28 62 C45 50 80 55 78 88 C76 120 40 125 24 108', 'M32 20 L75 20'],
  6: ['M70 22 C40 15 22 50 24 85 C26 118 72 125 76 92 C79 65 40 60 26 88'], 7: ['M22 20 L78 20 L40 120'],
  8: ['M70 35 C70 15 30 15 30 37 C30 60 72 62 74 92 C76 122 24 122 26 92 C28 62 70 58 70 35'], 9: ['M72 45 C72 15 28 15 28 45 C28 72 72 72 72 45 L72 120'],
  A: ['M50 20 L20 120', 'M50 20 L80 120', 'M32 82 L68 82'], B: ['M25 20 L25 120', 'M25 20 L52 20 C78 20 78 68 52 68 L25 68 L56 68 C86 68 86 120 56 120 L25 120'],
  C: ['M78 35 C65 12 22 15 22 70 C22 125 68 128 80 105'], D: ['M25 20 L25 120', 'M25 20 L45 20 C90 20 90 120 45 120 L25 120'],
  E: ['M25 20 L25 120', 'M25 20 L75 20', 'M25 70 L65 70', 'M25 120 L75 120'], F: ['M25 20 L25 120', 'M25 20 L75 20', 'M25 70 L65 70'],
  G: ['M78 35 C65 12 22 15 22 70 C22 125 72 128 78 100 L78 75 L55 75'], H: ['M25 20 L25 120', 'M75 20 L75 120', 'M25 70 L75 70'],
  I: ['M50 20 L50 120', 'M30 20 L70 20', 'M30 120 L70 120'], J: ['M70 20 L70 95 C70 125 28 125 25 100'],
  K: ['M25 20 L25 120', 'M75 20 L25 75', 'M42 60 L78 120'], L: ['M25 20 L25 120 L75 120'], M: ['M20 120 L20 20 L50 80 L80 20 L80 120'],
  N: ['M25 120 L25 20 L75 120 L75 20'], O: ['M50 20 C15 20 15 120 50 120 C85 120 85 20 50 20'], P: ['M25 20 L25 120', 'M25 20 L55 20 C82 20 82 70 55 70 L25 70'],
  Q: ['M50 20 C15 20 15 120 50 120 C85 120 85 20 50 20', 'M58 95 L82 125'], R: ['M25 20 L25 120', 'M25 20 L55 20 C82 20 82 70 55 70 L25 70', 'M50 70 L78 120'],
  S: ['M76 32 C65 12 25 15 26 42 C27 68 75 66 76 95 C77 125 30 128 22 105'], T: ['M20 20 L80 20', 'M50 20 L50 120'],
  U: ['M25 20 L25 90 C25 128 75 128 75 90 L75 20'], V: ['M20 20 L50 120 L80 20'], W: ['M12 20 L30 120 L50 50 L70 120 L88 20'],
  X: ['M22 20 L78 120', 'M78 20 L22 120'], Y: ['M22 20 L50 68', 'M78 20 L50 68 L50 120'], Z: ['M22 20 L78 20 L22 120 L78 120'],
  a: ['M72 70 C62 52 26 55 26 90 C26 125 66 125 72 100', 'M72 60 L72 120'], b: ['M28 20 L28 120', 'M28 92 C28 55 76 55 76 90 C76 125 28 125 28 100'],
  c: ['M74 70 C64 52 26 55 26 90 C26 125 64 125 74 108'], d: ['M72 70 C62 52 26 55 26 90 C26 125 66 125 72 100', 'M72 20 L72 120'],
  e: ['M28 90 L74 90 C74 55 28 52 26 88 C25 125 64 126 74 108'], f: ['M68 28 C60 15 42 18 42 40 L42 120', 'M25 62 L62 62'],
  g: ['M72 70 C62 52 26 55 26 88 C26 120 66 120 72 95', 'M72 60 L72 125 C72 152 35 152 28 135'], h: ['M28 20 L28 120', 'M28 85 C35 55 72 55 72 85 L72 120'],
  i: ['M50 60 L50 120', 'M50 36 L50 40'], j: ['M55 60 L55 128 C55 150 30 150 25 135', 'M55 36 L55 40'],
  k: ['M30 20 L30 120', 'M70 60 L30 95', 'M45 82 L72 120'], l: ['M50 20 L50 120'],
  m: ['M20 60 L20 120', 'M20 82 C24 55 50 55 50 82 L50 120', 'M50 82 C54 55 80 55 80 82 L80 120'], n: ['M28 60 L28 120', 'M28 85 C35 55 72 55 72 85 L72 120'],
  o: ['M50 60 C20 60 20 120 50 120 C80 120 80 60 50 60'], p: ['M28 60 L28 148', 'M28 88 C28 52 76 55 76 90 C76 125 28 125 28 100'],
  q: ['M72 70 C62 52 26 55 26 90 C26 125 66 125 72 100', 'M72 60 L72 148 L82 140'], r: ['M32 60 L32 120', 'M32 85 C40 58 62 55 72 65'],
  s: ['M70 68 C60 54 30 56 32 74 C34 90 70 88 70 104 C70 124 34 124 28 110'], t: ['M45 30 L45 110 C45 122 60 122 68 115', 'M28 60 L65 60'],
  u: ['M28 60 L28 95 C28 125 72 125 72 95', 'M72 60 L72 120'], v: ['M25 60 L50 120 L75 60'], w: ['M15 60 L32 120 L50 75 L68 120 L85 60'],
  x: ['M28 60 L72 120', 'M72 60 L28 120'], y: ['M25 60 L50 115', 'M75 60 L40 148'], z: ['M28 60 L72 60 L28 120 L72 120'],
};
// Small letters in the order UK schools usually teach their sounds
export const SETS = [
  { id: 'num', icon: '123', label: 'Numbers', list: '1234567890'.split('') },
  { id: 'low', icon: 'abc', label: 'Small letters', list: 'satpinmdgockeurhbflvwjxyzq'.split('') },
  { id: 'cap', icon: 'ABC', label: 'Capital letters', list: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('') },
];
const NUMBER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const STEP = 2.5, NEAR = 17, AHEAD = 10;
const INK = ['#ff6b6b', '#ffb347', '#ffe066', '#7bd389', '#6ec6ff', '#b39ddb'];

/** Points every STEP units along a path, measured by the browser. */
function sample(d) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', d);
  const len = el.getTotalLength(), pts = [];
  for (let s = 0; s <= len; s += STEP) { const q = el.getPointAtLength(s); pts.push([q.x, q.y]); }
  return { len, pts };
}

export function Tracing({ setId }) {
  const set = SETS.find((s) => s.id === setId) || SETS[0];
  const [i, setI] = useState(0);
  const ch = set.list[(i + set.list.length) % set.list.length];
  return <Glyph key={`${setId}-${ch}`} ch={ch} go={(d) => { haptic('light'); setI((n) => n + d); }} />;
}

function Glyph({ ch, go }) {
  const strokes = useMemo(() => G[ch].map(sample), [ch]);
  const [k, setK] = useState(0);            // stroke being traced
  const [at, setAt] = useState(0);          // points done on that stroke
  const [done, setDone] = useState(false);
  const svg = useRef(null);
  const finger = useRef(null);
  const name = /\d/.test(ch) ? NUMBER[ch] : ch;
  useEffect(() => { const t = setTimeout(() => say(/\d/.test(ch) ? `Let's write ${name}` : `Let's write ${ch === ch.toUpperCase() ? 'capital ' : ''}${ch}`), 300); return () => clearTimeout(t); }, []);
  const toSvg = (ev) => { const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.current.getScreenCTM().inverse()); return [q.x, q.y]; };
  const track = (ev) => {
    if (done || finger.current !== ev.pointerId) return;
    const [x, y] = toSvg(ev);
    const pts = strokes[k].pts;
    let best = -1;
    for (let j = at; j < Math.min(pts.length, at + AHEAD + 1); j++) if (Math.hypot(pts[j][0] - x, pts[j][1] - y) < NEAR) best = j;
    if (best <= at && !(at === 0 && best === 0)) return;
    const nextAt = Math.max(best, at, 1);
    if (nextAt >= pts.length - 2) {
      haptic('light');
      if (k + 1 < strokes.length) { setK(k + 1); setAt(0); finger.current = null; }
      else { setAt(pts.length); setDone(true); haptic('success'); say(`Well done! ${/\d/.test(ch) ? name : ch}!`); setTimeout(() => go(1), 2600); }
    } else setAt(nextAt);
  };
  const down = (ev) => { ev.currentTarget.setPointerCapture?.(ev.pointerId); if (finger.current == null) finger.current = ev.pointerId; track(ev); };
  const up = (ev) => { if (finger.current === ev.pointerId) finger.current = null; };
  return (
    <div class="tr-wrap">
      <button type="button" class="fc-arrow" {...kidTap(() => go(-1))} aria-label="Back">‹</button>
      <svg ref={svg} class={`tr-board ${done ? 'done' : ''}`} viewBox="-10 0 120 155" onPointerDown={down} onPointerMove={track} onPointerUp={up} onPointerCancel={up}>
        <rect x="-10" y="0" width="120" height="155" rx="10" class="tr-paper" />
        <line x1="-6" x2="106" y1="20" y2="20" class="tr-rule" /><line x1="-6" x2="106" y1="60" y2="60" class="tr-rule dash" /><line x1="-6" x2="106" y1="120" y2="120" class="tr-rule base" />
        {G[ch].map((d, j) => <path key={`g${j}`} d={d} class="tr-ghost" />)}
        {G[ch].map((d, j) => <path key={`l${j}`} d={d} class="tr-guide" />)}
        {strokes.map((s, j) => (j < k || done ? <path key={`d${j}`} d={G[ch][j]} class="tr-ink" stroke={INK[j % INK.length]} />
          : j === k ? <path key={`d${j}`} d={G[ch][j]} class="tr-ink" stroke={INK[j % INK.length]} stroke-dasharray={`${(at * STEP).toFixed(1)} 999`} /> : null))}
        {!done && (() => {
          const pts = strokes[k].pts, s = pts[Math.min(at, pts.length - 1)];
          return <>
            <circle cx={pts[0][0]} cy={pts[0][1]} r="6" class="tr-start" /><text x={pts[0][0]} y={pts[0][1] + 2.6} class="tr-num">{k + 1}</text>
            <text class="tr-star" key={`${k}`}>⭐<animateMotion dur={`${Math.max(1.2, strokes[k].len / 70)}s`} repeatCount="indefinite" path={G[ch][k]} /></text>
            {at > 0 && <circle cx={s[0]} cy={s[1]} r="5" class="tr-head" />}
          </>;
        })()}
      </svg>
      <button type="button" class="fc-arrow" {...kidTap(() => go(1))} aria-label="Next">›</button>
    </div>
  );
}
