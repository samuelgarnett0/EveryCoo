// The tip bubble for the page that's open, and the welcome pop-up after onboarding.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { TIPS, tipDue, markTipSeen, onTips, setTipsOn } from '../lib/tips.js';
import { isPro } from '../lib/pro.js';
import { useStore, updateSettings } from '../lib/store.js';
import { hasOpenSheet } from './kit.jsx';
import { useLocked } from '../lib/appLock.js';
import { haptic } from '../lib/native.js';
import { Logo } from './Logo.jsx';

/** Shows this page's tip once, a moment after the page opens, pointing at its target. */
export function PageTip({ page }) {
  const [, force] = useState(0);
  const [pos, setPos] = useState(null);
  const elRef = useRef(null);
  const welcome = useStore((s) => !!s.settings.welcomePending);
  const locked = useLocked();
  useEffect(() => onTips(() => force((n) => n + 1)), []);
  // Today's tip waits until the quick log buttons have been picked: the "Pick your quick logs" prompt comes first
  const picking = useStore((s) => page === 'today' && !s.settings.quickPicked && (!isPro(s) || !!s.settings.quickPickPending));
  const due = tipDue(page) && !welcome && !locked && !picking;
  const tip = TIPS[page];

  // wait for the page to settle (slide-in, cards popping in) and for any sheet to close
  useEffect(() => {
    setPos(null); elRef.current = null;
    if (!due) return undefined;
    let tries = 0;
    const t = setInterval(() => {
      tries++;
      if (hasOpenSheet()) return;
      const root = page === 'more' ? document.body : document.querySelector('.scroller .page');
      const el = root && tip.find(root);
      if (el) { clearInterval(t); elRef.current = el; place(); }
      else if (tries > 20) clearInterval(t);
    }, 450);
    return () => clearInterval(t);
  }, [page, due]);

  const place = () => {
    const el = elRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight, vw = window.innerWidth;
    const below = r.top + r.height / 2 < vh * 0.55;
    const w = Math.min(340, vw - 24);
    const cx = Math.min(Math.max(r.left + r.width / 2, 24), vw - 24);
    const left = Math.min(Math.max(cx - w / 2, 12), vw - w - 12);
    setPos({ below, left, w, arrow: cx - left, top: below ? r.bottom + 12 : null, bottom: below ? null : vh - r.top + 12, hl: { top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 } });
  };
  useLayoutEffect(() => {
    if (!pos) return undefined;
    const sc = document.querySelector('.scroller');
    const re = () => requestAnimationFrame(place);
    sc?.addEventListener('scroll', re, { passive: true });
    window.addEventListener('resize', re);
    return () => { sc?.removeEventListener('scroll', re); window.removeEventListener('resize', re); };
  }, [!!pos]);

  if (!due || !pos) return null;
  const done = () => { haptic('light'); markTipSeen(page); setPos(null); };
  return createPortal(
    <>
      <div class="tip-ring" style={pos.hl} aria-hidden="true" />
      <div class={`tip-bubble ${pos.below ? 'below' : 'above'}`} role="dialog" aria-label={tip.title}
        style={{ left: `${pos.left}px`, width: `${pos.w}px`, top: pos.top != null ? `${pos.top}px` : 'auto', bottom: pos.bottom != null ? `${pos.bottom}px` : 'auto', '--arrow': `${pos.arrow}px` }}>
        <b>💡 {tip.title}</b>
        <p>{tip.text}</p>
        <button type="button" class="tip-ok" onClick={done}>Got it</button>
      </div>
    </>,
    document.body,
  );
}

/** Straight after onboarding: a warm hello and one question – would you like tips? */
export function WelcomeHost() {
  const s = useStore();
  if (!s.onboarded || !s.settings.welcomePending) return null;
  const parent = (s.settings.parentName || '').trim();
  const baby = (s.baby.name || '').trim();
  const answer = (yes) => { haptic(yes ? 'success' : 'light'); setTipsOn(yes); updateSettings({ welcomePending: false }); };
  return createPortal(
    <div class="welcome-wrap" role="dialog" aria-label="Welcome to EveryCoo">
      <div class="welcome-card glass-strong">
        <div class="welcome-logo"><Logo size={72} /></div>
        <h2>Welcome{parent ? `, ${parent}` : ''} 💛</h2>
        <p>EveryCoo is ready{baby ? ` for ${baby}` : ''}. Everything you log stays on your phone, and you can make it work the way your family does.</p>
        <p class="welcome-q"><b>Would you like a few quick tips as you look around?</b><br /><span class="muted small">One small tip the first time you open each page.</span></p>
        <div class="welcome-btns">
          <button type="button" class="btn btn-primary" onClick={() => answer(true)}>Yes please</button>
          <button type="button" class="btn btn-ghost" onClick={() => answer(false)}>No thanks</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
