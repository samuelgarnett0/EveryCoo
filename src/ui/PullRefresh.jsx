// Pull down from the top of a page: a round refresh circle follows the finger, its arrow turning as you pull.
// Let go past the line and it spins while family sharing (Google Drive) syncs, then says "Up to date"
// or how many updates came in.
import { useEffect, useRef, useState } from 'preact/hooks';
import { haptic } from '../lib/native.js';
import { toast } from './kit.jsx';

const LINE = 72, MAX = 110;

async function refresh() {
  const { driveOn, syncNow } = await import('../lib/drive.js');
  const wait = new Promise((r) => setTimeout(r, 650)); // long enough to see it spin
  if (!driveOn()) { await wait; return 'Up to date'; }
  try {
    const n = await Promise.race([syncNow(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 20000))]);
    await wait;
    return n ? `${n} update${n === 1 ? '' : 's'} came in` : 'Up to date';
  } catch (e) {
    await wait;
    return e?.offline || !navigator.onLine ? 'No connection – will sync when you’re back online' : e?.needsPro ? e.message : 'Couldn’t sync just now – will try again soon';
  }
}

/** The scrollable box the finger is in (the page, or one side in two-column scrolling). */
function scrollBox(el, root) {
  for (let n = el; n && n !== root.parentElement; n = n.parentElement) {
    if (n === root) return n;
    const oy = getComputedStyle(n).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n;
  }
  return root;
}

export function PullRefresh({ scroller }) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const g = useRef(null);
  useEffect(() => {
    const root = scroller.current;
    if (!root) return undefined;
    const down = (e) => {
      if (busy || e.touches.length !== 1) return;
      const t = e.target;
      if (t.closest?.('[data-swipe], input, textarea, select, .editing, .wobble, .sheet')) return;
      const box = scrollBox(t, root);
      if (box.scrollTop > 0 || root.scrollTop > 0) return;
      g.current = { y: e.touches[0].clientY, x: e.touches[0].clientX, box, d: 0, on: false, past: false };
    };
    const move = (e) => {
      const s = g.current;
      if (!s) return;
      const dy = e.touches[0].clientY - s.y, dx = e.touches[0].clientX - s.x;
      if (!s.on) {
        if (dy < 8) { if (dy < -4 || Math.abs(dx) > 12) g.current = null; return; }
        if (Math.abs(dx) > dy || s.box.scrollTop > 0) { g.current = null; return; }
        s.on = true; s.y += 8;
      }
      const d = Math.min(MAX, Math.max(0, (e.touches[0].clientY - s.y) * 0.55));
      s.d = d;
      if (!s.past && d >= LINE) { s.past = true; haptic('light'); }
      if (s.past && d < LINE) s.past = false;
      setPull(d);
    };
    const up = () => {
      const s = g.current; g.current = null;
      if (!s?.on) return;
      if (s.d >= LINE) {
        setBusy(true); setPull(LINE * 0.8); haptic('medium');
        refresh().then((msg) => { toast(msg); setBusy(false); setPull(0); });
      } else setPull(0);
    };
    root.addEventListener('touchstart', down, { passive: true });
    root.addEventListener('touchmove', move, { passive: true });
    root.addEventListener('touchend', up, { passive: true });
    root.addEventListener('touchcancel', up, { passive: true });
    return () => {
      root.removeEventListener('touchstart', down); root.removeEventListener('touchmove', move);
      root.removeEventListener('touchend', up); root.removeEventListener('touchcancel', up);
    };
  }, [busy]);
  const k = Math.min(1, pull / LINE);
  return (
    <div class={`ptr ${busy ? 'busy' : ''} ${pull ? 'on' : ''} ${k >= 1 ? 'ready' : ''}`} style={{ '--ptr-y': `${pull}px`, '--ptr-k': k }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" style={{ transform: busy ? undefined : `rotate(${k * 300}deg)` }}>
        <path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
        <path d="M20 4v4.5h-4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </div>
  );
}
