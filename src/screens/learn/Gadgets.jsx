// Gadget workshop: build a machine from wheels and sticks in the blue box, press Go, and get the ball
// to the green flag. Wheels that spin, wheels that roll free, sticks that join at their ends.
// Parts of one machine pass through each other; they push the ball and roll on the ground.
import { useState, useRef, useEffect } from 'preact/hooks';
import { haptic } from '../../lib/native.js';
import { say } from '../../lib/speak.js';
import { kidTap } from '../../ui/kidSafe.jsx';

const W = 1200, H = 600, R = 34, SNAP = 30, BALL = 26;
const g = (x, y, w, h, angle = 0) => ({ x, y, w, h, angle });
export const LEVELS = [
  { id: 1, name: 'Roll it', build: { x: 60, y: 300, w: 360, h: 230 }, goal: { x: 960, y: 420, w: 200, h: 110 }, ball: [300, 470], ground: [g(600, 560, 1300, 60)] },
  { id: 2, name: 'Bumpy', build: { x: 60, y: 300, w: 360, h: 230 }, goal: { x: 980, y: 420, w: 190, h: 110 }, ball: [300, 470], ground: [g(600, 560, 1300, 60), g(640, 530, 120, 30, 0)] },
  { id: 3, name: 'Up the hill', build: { x: 50, y: 300, w: 330, h: 230 }, goal: { x: 990, y: 300, w: 180, h: 110 }, ball: [290, 470], ground: [g(260, 560, 600, 60), g(700, 480, 520, 60, -0.3), g(1060, 440, 320, 60)] },
  { id: 4, name: 'Over the gap', build: { x: 50, y: 290, w: 360, h: 230 }, goal: { x: 960, y: 410, w: 200, h: 110 }, ball: [320, 460], ground: [g(270, 560, 560, 60), g(1000, 560, 480, 60), g(620, 590, 160, 30)] },
  { id: 5, name: 'Down and up', build: { x: 50, y: 160, w: 340, h: 220 }, goal: { x: 1000, y: 260, w: 170, h: 110 }, ball: [300, 330], ground: [g(220, 420, 440, 40), g(520, 520, 300, 40, 0.45), g(760, 580, 300, 40), g(1000, 480, 300, 40, -0.45), g(1120, 400, 200, 40)] },
  { id: 6, name: 'Play', build: { x: 40, y: 140, w: 1120, h: 390 }, goal: null, ball: [600, 470], ground: [g(600, 560, 1300, 60), g(900, 520, 200, 30, -0.25)] },
];
const PARTS = [
  { id: 'cw', icon: '↻', label: 'Wheel that spins forward', colour: '#fb8c00' },
  { id: 'ccw', icon: '↺', label: 'Wheel that spins back', colour: '#8e24aa' },
  { id: 'free', icon: '○', label: 'Wheel that rolls free', colour: '#90a4ae' },
  { id: 'stick', icon: '／', label: 'Stick', colour: '#a1724e' },
  { id: 'bin', icon: '🗑️', label: 'Take a part away' },
];
const inBox = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

export function Gadgets({ levelId }) {
  const level = LEVELS.find((l) => l.id === Number(levelId)) || LEVELS[0];
  const [wheels, setWheels] = useState([]);
  const [sticks, setSticks] = useState([]);
  const [tool, setTool] = useState('cw');
  const [drag, setDrag] = useState(null);
  const [running, setRunning] = useState(false);
  const [won, setWonState] = useState(false);
  const wonRef = useRef(false);
  const setWon = (v) => { wonRef.current = v; setWonState(v); };
  const cv = useRef(null);
  const world = useRef(null);
  const view = useRef({ k: 1, ox: 0, oy: 0 });

  const joints = () => [...wheels.map((w) => [w.x, w.y]), ...sticks.flatMap((s) => [[s.ax, s.ay], [s.bx, s.by]])];
  const snap = (x, y) => { let best = null, bd = SNAP; for (const [px, py] of joints()) { const dd = Math.hypot(px - x, py - y); if (dd < bd) { bd = dd; best = [px, py]; } } return best || [x, y]; };
  const toWorld = (ev) => { const b = cv.current.getBoundingClientRect(), v = view.current; return [(ev.clientX - b.left - v.ox) / v.k, (ev.clientY - b.top - v.oy) / v.k]; };

  const down = (ev) => {
    if (running) return;
    const [x, y] = toWorld(ev);
    if (tool === 'bin') {
      const wi = wheels.findIndex((w) => Math.hypot(w.x - x, w.y - y) < R + 6);
      if (wi >= 0) { haptic('light'); setWheels(wheels.filter((_, i) => i !== wi)); return; }
      const si = sticks.findIndex((s) => distToSeg(x, y, s) < 18);
      if (si >= 0) { haptic('light'); setSticks(sticks.filter((_, i) => i !== si)); }
      return;
    }
    if (!inBox(level.build, x, y)) { say('Build inside the blue box'); return; }
    if (tool === 'stick') { ev.currentTarget.setPointerCapture?.(ev.pointerId); const [sx, sy] = snap(x, y); setDrag({ ax: sx, ay: sy, bx: sx, by: sy, id: ev.pointerId }); return; }
    const [sx, sy] = snap(x, y);
    haptic('light');
    setWheels([...wheels, { type: tool, x: sx, y: sy }]);
  };
  const move = (ev) => { if (!drag || drag.id !== ev.pointerId) return; const [x, y] = toWorld(ev); const b = level.build; setDrag({ ...drag, bx: Math.max(b.x, Math.min(b.x + b.w, x)), by: Math.max(b.y, Math.min(b.y + b.h, y)) }); };
  const up = (ev) => {
    if (!drag || drag.id !== ev.pointerId) return;
    const [bx, by] = snap(drag.bx, drag.by);
    if (Math.hypot(bx - drag.ax, by - drag.ay) > 30) { haptic('light'); setSticks([...sticks, { ax: drag.ax, ay: drag.ay, bx, by }]); }
    setDrag(null);
  };
  const starter = () => {
    const b = level.build, y = b.y + b.h - R - 6, x1 = b.x + 70, x2 = b.x + 70 + 150;
    haptic('light'); setWheels([{ type: 'cw', x: x1, y }, { type: 'cw', x: x2, y }]); setSticks([{ ax: x1, ay: y, bx: x2, by: y }]);
    say('Here is a car. Press Go!');
  };

  // Physics, loaded only when Go is pressed
  useEffect(() => {
    if (!running) { world.current = null; return; }
    let alive = true, raf, inGoal = 0, home = false;
    import('matter-js').then((M) => {
      if (!alive) return;
      const { Engine, Bodies, Body, Composite, Constraint, Events } = M;
      const engine = Engine.create({ positionIterations: 10, velocityIterations: 8, constraintIterations: 6 });
      const group = Body.nextGroup(true);
      const ground = level.ground.map((q) => Bodies.rectangle(q.x, q.y, q.w, q.h, { isStatic: true, angle: q.angle, friction: 1 }));
      const ball = Bodies.circle(level.ball[0], level.ball[1], BALL, { friction: 0.6, restitution: 0.2, density: 0.0015 });
      const wb = wheels.map((w) => Object.assign(Bodies.circle(w.x, w.y, R, { friction: 1, density: 0.002, collisionFilter: { group } }), { kind: w.type }));
      const key = (x, y) => `${Math.round(x)},${Math.round(y)}`;
      const at = new Map(); wb.forEach((b, i) => at.set(key(wheels[i].x, wheels[i].y), { body: b, local: { x: 0, y: 0 } }));
      const cons = [];
      const sb = sticks.map((s) => {
        const cx = (s.ax + s.bx) / 2, cy = (s.ay + s.by) / 2, len = Math.hypot(s.bx - s.ax, s.by - s.ay), ang = Math.atan2(s.by - s.ay, s.bx - s.ax);
        const body = Bodies.rectangle(cx, cy, len, 10, { angle: ang, density: 0.001, friction: 0.8, collisionFilter: { group } });
        for (const [ex, ey, sign] of [[s.ax, s.ay, -1], [s.bx, s.by, 1]]) {
          const local = { x: sign * len / 2, y: 0 };
          const k = key(ex, ey), other = at.get(k);
          if (other) cons.push(Constraint.create({ bodyA: body, pointA: { x: Math.cos(ang) * local.x, y: Math.sin(ang) * local.x }, bodyB: other.body, pointB: other.local, length: 0, stiffness: 1 }));
          else { const rel = { x: Math.cos(ang) * local.x, y: Math.sin(ang) * local.x }; at.set(k, { body, local: rel }); }
        }
        return body;
      });
      Composite.add(engine.world, [...ground, ball, ...wb, ...sb, ...cons]);
      Events.on(engine, 'beforeUpdate', () => { wb.forEach((b) => { if (b.kind !== 'free') Body.setAngularVelocity(b, b.kind === 'cw' ? 0.16 : -0.16); }); });
      world.current = { M, ground, ball, wb, sb };
      let last = performance.now();
      const step = (now) => {
        if (!alive) return;
        const dt = Math.min(33, now - last); last = now;
        Engine.update(engine, dt);
        if (level.goal && !home && inBox(level.goal, ball.position.x, ball.position.y)) { inGoal += dt; if (inGoal > 600) { home = true; setWon(true); haptic('success'); say('You did it! The ball is home!'); } } else inGoal = 0;
        draw();
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [running]);

  // Drawing
  const draw = () => {
    const c = cv.current; if (!c) return;
    const dpr = window.devicePixelRatio || 1, bw = c.clientWidth, bh = c.clientHeight;
    if (c.width !== Math.round(bw * dpr)) { c.width = Math.round(bw * dpr); c.height = Math.round(bh * dpr); }
    const k = Math.min(bw / W, bh / H), ox = (bw - W * k) / 2, oy = (bh - H * k) / 2;
    view.current = { k, ox, oy };
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, bw, bh);
    x.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2b3f63'); sky.addColorStop(1, '#40577d');
    x.fillStyle = sky; roundRect(x, 0, 0, W, H, 24); x.fill();
    const live = world.current;
    // zones
    if (!running) { x.setLineDash([14, 10]); x.lineWidth = 4; x.strokeStyle = '#6ec6ff'; x.fillStyle = 'rgba(110,198,255,.12)'; roundRect(x, level.build.x, level.build.y, level.build.w, level.build.h, 16); x.fill(); x.stroke(); x.setLineDash([]); }
    if (level.goal) { const q = level.goal; x.fillStyle = wonRef.current ? 'rgba(127,211,137,.45)' : 'rgba(127,211,137,.22)'; x.strokeStyle = '#7bd389'; x.lineWidth = 4; roundRect(x, q.x, q.y, q.w, q.h, 16); x.fill(); x.stroke();
      x.fillStyle = '#fff'; x.fillRect(q.x + q.w - 30, q.y - 50, 5, 60); x.fillStyle = '#7bd389'; x.beginPath(); x.moveTo(q.x + q.w - 25, q.y - 50); x.lineTo(q.x + q.w + 10, q.y - 38); x.lineTo(q.x + q.w - 25, q.y - 26); x.fill(); }
    // ground
    for (const q of level.ground) { x.save(); x.translate(q.x, q.y); x.rotate(q.angle); x.fillStyle = '#6d8f4e'; roundRect(x, -q.w / 2, -q.h / 2, q.w, q.h, 10); x.fill(); x.fillStyle = '#8bb862'; roundRect(x, -q.w / 2, -q.h / 2, q.w, 12, 6); x.fill(); x.restore(); }
    // machine
    const stickAt = (ax, ay, bx, by) => { x.lineCap = 'round'; x.strokeStyle = '#5d3d22'; x.lineWidth = 16; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); x.strokeStyle = '#c08a5a'; x.lineWidth = 10; x.stroke(); };
    const wheelAt = (px, py, ang, type) => {
      const col = PARTS.find((p) => p.id === type).colour;
      x.save(); x.translate(px, py); x.rotate(ang);
      x.fillStyle = col; x.strokeStyle = '#1d1d1d'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2); x.fill(); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 5; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(i * 2.09) * (R - 8), Math.sin(i * 2.09) * (R - 8)); x.stroke(); }
      if (type !== 'free') { x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.rotate(-ang); x.fillText(type === 'cw' ? '↻' : '↺', 0, 1); }
      x.restore();
    };
    if (live) {
      live.sb.forEach((b) => { const v = b.vertices; stickAt((v[0].x + v[3].x) / 2, (v[0].y + v[3].y) / 2, (v[1].x + v[2].x) / 2, (v[1].y + v[2].y) / 2); });
      live.wb.forEach((b) => wheelAt(b.position.x, b.position.y, b.angle, b.kind));
    } else {
      sticks.forEach((s) => stickAt(s.ax, s.ay, s.bx, s.by));
      if (drag) { x.globalAlpha = 0.7; stickAt(drag.ax, drag.ay, drag.bx, drag.by); x.globalAlpha = 1; }
      wheels.forEach((w) => wheelAt(w.x, w.y, 0, w.type));
      x.fillStyle = '#fff'; joints().forEach(([px, py]) => { x.beginPath(); x.arc(px, py, 5, 0, Math.PI * 2); x.fill(); });
    }
    // ball
    const bp = live ? live.ball.position : { x: level.ball[0], y: level.ball[1] }, ba = live ? live.ball.angle : 0;
    x.save(); x.translate(bp.x, bp.y); x.rotate(ba); x.fillStyle = '#e53935'; x.strokeStyle = '#1d1d1d'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, BALL, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#fdd835'; x.beginPath(); x.arc(0, 0, BALL * 0.45, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(-9, -10, 6, 0, Math.PI * 2); x.fill(); x.restore();
  };
  useEffect(() => { if (!running) draw(); });
  useEffect(() => { const ro = new ResizeObserver(() => draw()); ro.observe(cv.current); return () => ro.disconnect(); }, []);
  useEffect(() => { const t = setTimeout(() => say(level.goal ? 'Build a machine to take the ball to the green flag' : 'Build anything you like!'), 400); return () => clearTimeout(t); }, []);

  const go = () => { if (!wheels.length) { say('Add a wheel first'); return; } haptic('medium'); setWon(false); setRunning(true); };
  const stop = () => { haptic('light'); setRunning(false); setWon(false); };
  return (
    <div class="gw-wrap">
      <div class="gw-parts">
        {PARTS.map((p) => (
          <button type="button" key={p.id} class={`gw-part ${tool === p.id ? 'on' : ''}`} disabled={running} style={p.colour ? { '--c': p.colour } : null} {...kidTap(() => { haptic('light'); setTool(p.id); })} aria-label={p.label}>
            <span>{p.icon}</span>
          </button>
        ))}
      </div>
      <canvas ref={cv} class={`gw-canvas ${running ? 'run' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div class="gw-actions">
        {running ? <button type="button" class="rt-btn" {...kidTap(stop)}>⏹ Stop</button> : <button type="button" class="rt-btn go" {...kidTap(go)}>▶ Go</button>}
        {!running && <button type="button" class="rt-btn" {...kidTap(starter)} aria-label="Ready-made car">🚗</button>}
        {!running && <button type="button" class="rt-btn" {...kidTap(() => { haptic('medium'); setWheels([]); setSticks([]); })} aria-label="Clear">🧽</button>}
        {won && <div class="gw-won">🎉</div>}
      </div>
    </div>
  );
}

function distToSeg(x, y, s) {
  const dx = s.bx - s.ax, dy = s.by - s.ay, l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (y - s.ay) * dy) / l));
  return Math.hypot(x - (s.ax + t * dx), y - (s.ay + t * dy));
}
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); }
