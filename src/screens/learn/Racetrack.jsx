// Build & race: draw a road with a finger, then race it. Hold the big pedal to go; let go to slow down.
// A loop (ending near the start) races two laps; an open road races to the end.
import { useState, useRef, useEffect } from 'preact/hooks';
import { haptic } from '../../lib/native.js';
import { say } from '../../lib/speak.js';
import { kidTap } from '../../ui/kidSafe.jsx';

const W = 800, H = 450;                     // drawing space; the picture scales to the screen
const CARS = [{ c: '#e53935', name: 'red' }, { c: '#1e88e5', name: 'blue' }, { c: '#fdd835', name: 'yellow' }];
const LANE = 11;

/** Even points along a finger's wobbly line, softened, with distance along the road for each. */
function roadOf(raw) {
  let pts = raw.slice();
  for (let n = 0; n < 3; n++) pts = pts.map((q, i) => (i === 0 || i === pts.length - 1 ? q : [(pts[i - 1][0] + q[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + q[1] * 2 + pts[i + 1][1]) / 4]));
  const out = [pts[0]];
  for (const q of pts) { const l = out[out.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= 6) out.push(q); }
  const loop = out.length > 20 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 70;
  if (loop) out.push(out[0]);
  const at = [0];
  for (let i = 1; i < out.length; i++) at.push(at[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  return { pts: out, at, len: at[at.length - 1], loop };
}
/** Where a car is: point, heading and a sideways nudge into its lane. */
function placeOn(road, s, lane) {
  const { pts, at, len, loop } = road;
  s = loop ? ((s % len) + len) % len : Math.max(0, Math.min(len, s));
  let i = 1; while (i < at.length - 1 && at[i] < s) i++;
  const a = pts[i - 1], b = pts[i], f = (s - at[i - 1]) / Math.max(0.001, at[i] - at[i - 1]);
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  return { x: a[0] + dx * f - (dy / d) * lane, y: a[1] + dy * f + (dx / d) * lane, deg: (Math.atan2(dy, dx) * 180) / Math.PI };
}
const d = (pts) => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');

function Car({ x, y, deg, c, me }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${deg})`} class={me ? 'rt-me' : ''}>
      <rect x="-17" y="-10" width="34" height="20" rx="7" fill={c} stroke="#222" stroke-width="2" />
      <rect x="0" y="-7" width="9" height="14" rx="3" fill="#bfe3ff" stroke="#222" stroke-width="1.5" />
      <rect x="-13" y="-13" width="9" height="5" rx="2" fill="#222" /><rect x="-13" y="8" width="9" height="5" rx="2" fill="#222" />
      <rect x="6" y="-13" width="9" height="5" rx="2" fill="#222" /><rect x="6" y="8" width="9" height="5" rx="2" fill="#222" />
      {me && <circle cx="-8" cy="0" r="4" fill="#fff" />}
    </g>
  );
}

export function Racetrack() {
  const [raw, setRaw] = useState([]);
  const [road, setRoad] = useState(null);
  const [mine, setMine] = useState(0);
  const [run, setRun] = useState(0);
  const svg = useRef(null);
  const finger = useRef(null);
  const toSvg = (ev) => { const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.current.getScreenCTM().inverse()); return [q.x, q.y]; };
  const down = (ev) => { if (road || finger.current != null) return; ev.currentTarget.setPointerCapture?.(ev.pointerId); finger.current = ev.pointerId; setRaw([toSvg(ev)]); };
  const move = (ev) => { if (finger.current !== ev.pointerId) return; const q = toSvg(ev); setRaw((r) => { const l = r[r.length - 1]; return Math.hypot(q[0] - l[0], q[1] - l[1]) < 4 ? r : [...r, q]; }); };
  const up = (ev) => { if (finger.current === ev.pointerId) finger.current = null; };
  const ready = raw.length > 1 && roadOf(raw).len > 350;
  const race = () => { if (!ready) { say('Draw a longer road first!'); return; } haptic('medium'); setRoad(roadOf(raw)); };
  if (road) return <Race key={run} road={road} mine={mine} again={() => setRun((n) => n + 1)} fresh={() => { setRoad(null); setRaw([]); }} />;
  return (
    <div class="rt-wrap">
      <svg ref={svg} class="rt-field draw" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <Grass />
        {raw.length > 1 && <Road path={d(roadOf(raw).pts)} />}
        {!raw.length && <text x={W / 2} y={H / 2} class="rt-tip">Draw a road with your finger ✏️</text>}
      </svg>
      <div class="rt-side">
        {CARS.map((car, i) => <button type="button" key={car.c} class={`rt-pick ${mine === i ? 'on' : ''}`} style={{ background: car.c }} {...kidTap(() => { haptic('light'); setMine(i); say(`The ${car.name} car`); })} aria-label={`${car.name} car`}>🚗</button>)}
        <button type="button" class="rt-btn" {...kidTap(() => { haptic('light'); setRaw([]); })} aria-label="Clear the road">🧽</button>
        <button type="button" class={`rt-btn go ${ready ? '' : 'off'}`} {...kidTap(race)}>🏁 Race!</button>
      </div>
    </div>
  );
}

const Grass = () => <>
  <rect width={W} height={H} rx="18" class="rt-grass" />
  {[[60, 60], [740, 80], [90, 390], [700, 400], [400, 40], [420, 420]].map(([x, y], i) => <text key={i} x={x} y={y} class="rt-deco">{['🌳', '🌼', '🌲', '🌷', '☁️', '🌳'][i]}</text>)}
</>;
const Road = ({ path }) => <>
  <path d={path} class="rt-kerb" /><path d={path} class="rt-road" /><path d={path} class="rt-line" />
</>;

function Race({ road, mine, again, fresh }) {
  const [, tick] = useState(0);
  const st = useRef({ s: [0, 0, 0], v: [0, 0, 0], go: false, count: 3, done: null, t: 0 });
  const laps = road.loop ? 2 : 1, goal = road.len * laps;
  const ai = useRef(CARS.map((_, i) => (i === mine ? 0 : 95 + Math.random() * 35)));
  useEffect(() => {
    let raf, last = performance.now(), alive = true;
    const words = ['Three', 'Two', 'One', 'Go!'];
    say(words[0]);
    const cd = [1, 2, 3].map((n) => setTimeout(() => { if (!alive) return; st.current.count = 3 - n; say(words[n]); if (n === 3) haptic('medium'); }, n * 900));
    const loop = (now) => {
      const S = st.current, dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (S.count === 0 && !S.done) {
        CARS.forEach((_, i) => {
          const want = i === mine ? (S.go ? 175 : 0) : ai.current[i];
          S.v[i] += (want - S.v[i]) * Math.min(1, dt * (i === mine && S.go ? 2.2 : 1.6));
          S.s[i] = Math.min(goal, S.s[i] + S.v[i] * dt);
        });
        if (S.s[mine] >= goal) {
          S.done = 1 + S.s.filter((s, i) => i !== mine && s >= goal).length;
          haptic('success'); say(S.done === 1 ? 'You won! Brilliant driving!' : S.done === 2 ? 'Second place! Well done!' : 'Third! Great racing!');
        }
      }
      tick((n) => n + 1);
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); cd.forEach(clearTimeout); };
  }, []);
  const S = st.current;
  const press = (on) => (ev) => { ev.preventDefault?.(); S.go = on; if (on) haptic('light'); };
  const lap = Math.min(laps, 1 + Math.floor(S.s[mine] / road.len));
  return (
    <div class="rt-wrap">
      <svg class="rt-field" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <Grass /><Road path={d(road.pts)} />
        {(() => { const a = placeOn(road, 0, 0); return <g transform={`translate(${a.x} ${a.y}) rotate(${a.deg})`}><rect x="-3" y="-24" width="6" height="48" class="rt-start" /></g>; })()}
        {!road.loop && (() => { const a = placeOn(road, road.len, 0); return <text x={a.x} y={a.y - 18} class="rt-flag">🏁</text>; })()}
        {CARS.map((car, i) => i !== mine && <Car key={i} {...placeOn(road, S.s[i], (i - 1) * LANE * 1.6)} c={car.c} />)}
        <Car {...placeOn(road, S.s[mine], (mine - 1) * LANE * 1.6)} c={CARS[mine].c} me />
        {S.count > 0 && <text x={W / 2} y={H / 2} class="rt-count">{S.count}</text>}
        {S.done && <text x={W / 2} y={H / 2} class="rt-count win">{['🥇', '🥈', '🥉'][S.done - 1]}</text>}
      </svg>
      <div class="rt-side">
        {road.loop && <div class="rt-lap">Lap {lap} of {laps}</div>}
        {S.done ? <>
          <button type="button" class="rt-btn go" {...kidTap(() => { haptic('light'); again(); })}>🔁 Again</button>
          <button type="button" class="rt-btn" {...kidTap(() => { haptic('light'); fresh(); })}>✏️ New road</button>
        </> : <button type="button" class={`rt-pedal ${S.go ? 'on' : ''}`} onPointerDown={press(true)} onPointerUp={press(false)} onPointerCancel={press(false)} onPointerLeave={press(false)} onContextMenu={(e) => e.preventDefault()} aria-label="Hold to go">GO</button>}
      </div>
    </div>
  );
}
