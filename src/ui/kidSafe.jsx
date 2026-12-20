// Child-safe controls for the full-screen book reader and the Learn games.
import { useState, useRef, useEffect } from 'preact/hooks';
import { haptic } from '../lib/native.js';

/**
 * A press for little hands that still counts while other fingers are on the screen (a grown-up guiding
 * their hand, a palm resting on the page): it fires when the same finger lifts on or near the button.
 * Keyboard and screen-reader clicks still work.
 */
export function kidTap(fn) {
  return {
    onPointerDown: (e) => { e.currentTarget.dataset.p = e.pointerId; },
    onPointerUp: (e) => {
      const el = e.currentTarget;
      if (el.disabled || el.dataset.p !== String(e.pointerId)) return;
      delete el.dataset.p;
      const b = el.getBoundingClientRect(), pad = 28;
      if (e.clientX < b.left - pad || e.clientX > b.right + pad || e.clientY < b.top - pad || e.clientY > b.bottom + pad) return;
      fn();
    },
    onPointerCancel: (e) => { delete e.currentTarget.dataset.p; },
    onClick: (e) => { if (e.detail === 0) fn(); },
  };
}

/**
 * Closing needs two hands at once: hold ✕, and while still holding it, tap the second ✕ that appears on the
 * opposite side of the screen. A child leaning on ✕, or tapping about, never closes anything; a quick tap says how.
 * Letting go hides the second ✕ again after a short grace. Keyboard and screen readers get a plain 5s confirm.
 */
export function KidClose({ onClose, onHint, what = 'this' }) {
  const t = useRef(null);
  const away = useRef(null);
  const me = useRef(null);
  const [held, setHeld] = useState(false);
  const [side, setSide] = useState(null);          // 'left' | 'right': where the second ✕ shows, or null
  const clear = () => { clearTimeout(t.current); t.current = null; };
  useEffect(() => () => { clear(); clearTimeout(away.current); }, []);
  const arm = (ms) => {
    const b = me.current?.getBoundingClientRect();
    const onLeft = b ? b.left + b.width / 2 < window.innerWidth / 2 : false;
    haptic('medium'); setSide(onLeft ? 'right' : 'left');
    onHint?.(`Keep holding, and tap the ✕ on the other side to close ${what}`);
    clearTimeout(away.current); if (ms) away.current = setTimeout(() => setSide(null), ms);
  };
  const letGo = () => {
    if (t.current) onHint?.(`Hold ✕ and, still holding, tap the ✕ on the other side to close ${what}`);
    clear(); setHeld(false);
    if (side) { clearTimeout(away.current); away.current = setTimeout(() => setSide(null), 700); }
  };
  return (
    <>
      <button type="button" ref={me} class={`sr-btn sr-close ${held ? 'holding' : ''} ${side ? 'armed' : ''}`} aria-label={`Close ${what}: hold, then tap the second close button`}
        onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} clearTimeout(away.current); setHeld(true); clear();
          t.current = setTimeout(() => { t.current = null; arm(0); }, 700); }}
        onPointerUp={letGo} onPointerCancel={letGo}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => { if (e.detail === 0) arm(5000); }}>
        <svg class="sr-hold-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" /></svg>✕
      </button>
      {side && (
        <button type="button" class={`kid-close-2 pop-in at-${side}`} aria-label={`Close ${what}`}
          onPointerDown={(e) => { e.preventDefault(); clearTimeout(away.current); haptic('medium'); setSide(null); onClose(); }}
          onClick={(e) => { if (e.detail === 0) { clearTimeout(away.current); setSide(null); onClose(); } }}>
          <span class="kc2-x">✕</span><span class="kc2-label">Tap to close</span>
        </button>
      )}
    </>
  );
}
