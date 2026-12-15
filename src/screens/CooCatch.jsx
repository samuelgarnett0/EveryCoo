// Coo Catch: a tiny game for testers (and tired parents). Slide Coo along the bottom to catch the baby things
// falling from the sky, and dodge the poos. Three hearts; it gets faster as the score goes up.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, updateSettings, getState } from '../lib/store.js';
import { openSheet } from '../ui/kit.jsx';
import { haptic } from '../lib/native.js';

const GOOD = [['🍼', 1], ['🧸', 1], ['🦆', 1], ['🧦', 1], ['🍪', 1], ['⭐', 3]];
const BAD = '💩';
const W = 100; // the field is 100 units wide; positions scale to the real size

function CooCatch() {
  const best = useStore((s) => s.settings.cooCatchBest || 0);
  const field = useRef(null);
  const g = useRef(null);
  const [, setTick] = useState(0);
  const [phase, setPhase] = useState('ready'); // ready | play | over

  const start = () => {
    g.current = { x: 50, items: [], score: 0, lives: 3, t: 0, next: 0, pops: [], last: performance.now() };
    setPhase('play');
    haptic('light');
  };

  useEffect(() => {
    if (phase !== 'play') return undefined;
    let raf;
    const loop = (now) => {
      const s = g.current;
      const dt = Math.min(50, now - s.last) / 1000; s.last = now;
      if (!document.hidden) {
        s.t += dt;
        const speed = 32 + Math.min(70, s.score * 1.1); // units per second
        if (s.t >= s.next) {
          const bad = Math.random() < Math.min(0.38, 0.16 + s.score / 250);
          const [e, pts] = bad ? [BAD, 0] : GOOD[Math.random() < 0.08 ? 5 : Math.floor(Math.random() * 5)];
          s.items.push({ id: Math.random(), x: 6 + Math.random() * 88, y: -8, e, pts, bad, v: speed * (0.85 + Math.random() * 0.3) });
          s.next = s.t + Math.max(0.38, 1.05 - s.score / 90);
        }
        const h = field.current ? (field.current.clientHeight / field.current.clientWidth) * W : 140;
        const catchY = h - 14;
        s.items = s.items.filter((it) => {
          it.y += it.v * dt;
          if (it.y >= catchY - 4 && it.y <= catchY + 6 && Math.abs(it.x - s.x) < 11) {
            if (it.bad) { s.lives -= 1; haptic('heavy'); s.pops.push({ id: it.id, x: it.x, y: catchY, txt: '💔', t: s.t }); }
            else { s.score += it.pts; haptic('light'); s.pops.push({ id: it.id, x: it.x, y: catchY, txt: `+${it.pts}`, t: s.t }); }
            return false;
          }
          return it.y < h + 6;
        });
        s.pops = s.pops.filter((p) => s.t - p.t < 0.7);
        if (s.lives <= 0) {
          if (s.score > (getState().settings.cooCatchBest || 0)) updateSettings({ cooCatchBest: s.score });
          haptic('success');
          setPhase('over');
          return;
        }
      }
      setTick((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const key = (e) => { if (e.key === 'ArrowLeft') g.current.x = Math.max(6, g.current.x - 8); if (e.key === 'ArrowRight') g.current.x = Math.min(94, g.current.x + 8); };
    window.addEventListener('keydown', key);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, [phase]);

  const move = (e) => {
    if (phase !== 'play' || !field.current) return;
    const r = field.current.getBoundingClientRect();
    g.current.x = Math.max(6, Math.min(94, ((e.clientX - r.left) / r.width) * W));
  };

  const s = g.current;
  const u = (v) => `${v}cqw`;
  return (
    <div class="coo-catch">
      <div class="cc-bar">
        <span>Score <b>{s ? s.score : 0}</b></span>
        <span>{s && phase === 'play' ? '❤️'.repeat(Math.max(0, s.lives)) + '🤍'.repeat(3 - Math.max(0, s.lives)) : ''}</span>
        <span>Best <b>{Math.max(best, s?.score || 0)}</b></span>
      </div>
      <div class="cc-field" ref={field} onPointerDown={move} onPointerMove={move}>
        {phase === 'play' && s && <>
          {s.items.map((it) => <span key={it.id} class="cc-item" style={{ left: u(it.x), top: u(it.y) }}>{it.e}</span>)}
          {s.pops.map((p) => <span key={p.id} class="cc-pop" style={{ left: u(p.x), top: u(p.y - 8) }}>{p.txt}</span>)}
          <span class="cc-coo" style={{ left: u(s.x) }}>🕊️</span>
        </>}
        {phase !== 'play' && (
          <div class="cc-panel">
            {phase === 'over' ? <>
              <div class="cc-big">{s.score >= best && s.score > 0 ? '🏆' : '🕊️'}</div>
              <b>{s.score >= best && s.score > 0 ? 'New best!' : 'Game over'}</b>
              <div class="muted">You caught {s.score} point{s.score === 1 ? '' : 's'}</div>
            </> : <>
              <div class="cc-big">🕊️</div>
              <b>Coo Catch</b>
              <div class="muted small">Slide your finger to move Coo. Catch the bottles, teddies and ducks (⭐ is worth 3) – but dodge the 💩!</div>
            </>}
            <button type="button" class="btn btn-primary" onClick={start}>{phase === 'over' ? 'Play again' : 'Play'}</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function openCooCatch() {
  openSheet(() => <CooCatch />, { title: 'Coo Catch 🎮' });
}
