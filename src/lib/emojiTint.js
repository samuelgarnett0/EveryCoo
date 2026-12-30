// Each kind of log has its own colour (and icon), used for the coloured edge on history rows, like the
// medicines. Defaults are chosen to be clearly different from each other; people can change them
// (Customise → Log colours & icons). Colours live in CSS variables, so a change shows everywhere at once.
import { h, Fragment } from 'preact';
import { useStore, getState } from './store.js';
import { isDrawn, lookOf as lookStyle } from './look.jsx';
import { DrawnLog, DRAWN_KINDS } from '../ui/logicon.jsx';

export const LOOKS = [
  { k: 'breast', label: 'Breastfeed', icon: '🤱', color: '#ec4899', soft: '#c98a96', group: 'Feeding' },
  { k: 'bottle', label: 'Bottle', icon: '🍼', color: '#3b82f6', soft: '#7f9cb5', group: 'Feeding' },
  { k: 'pump', label: 'Pumping', icon: '💧', color: '#06b6d4', soft: '#7aa5a2', group: 'Feeding' },
  { k: 'solids', label: 'Solids', icon: '🥣', color: '#f97316', soft: '#d09a6a', group: 'Feeding' },
  { k: 'night', label: 'Night sleep', icon: '🌙', color: '#7c3aed', soft: '#8f86ad', group: 'Sleep' },
  { k: 'nap', label: 'Nap', icon: '💤', color: '#14b8a6', soft: '#82aa9c', group: 'Sleep' },
  { k: 'wet', label: 'Wet nappy', icon: '💧', color: '#eab308', soft: '#cfae5e', group: 'Nappies' },
  { k: 'dirty', label: 'Dirty nappy', icon: '💩', color: '#8b5a2b', soft: '#9a7650', group: 'Nappies' },
  { k: 'mixed', label: 'Wet & dirty', icon: '💩', color: '#b45309', soft: '#a97a4c', group: 'Nappies' },
  { k: 'dry', label: 'Dry nappy', icon: '✨', color: '#94a3b8', soft: '#a8a29a', group: 'Nappies' },
  { k: 'sick', label: 'Sick', icon: '🤮', color: '#22c55e', soft: '#9cb07a', group: 'Health' },
  { k: 'temp', label: 'Temperature & illness', icon: '🌡️', color: '#ef4444', soft: '#c47a6e', group: 'Health' },
  { k: 'appt', label: 'Appointments', icon: '🩺', color: '#6366f1', soft: '#8e8fb8', group: 'Health' },
  { k: 'growth', label: 'Growth', icon: '📏', color: '#84cc16', soft: '#a3b06e', group: 'Growing' },
  { k: 'potty', label: 'Potty', icon: '🚽', color: '#c026d3', soft: '#b588a8', group: 'Growing' },
  { k: 'tv', label: 'Screen time', icon: '📺', color: '#f43f5e', soft: '#c98281', group: 'Everyday' },
  { k: 'play', label: 'Play', icon: '🧸', color: '#f59e0b', soft: '#d3a35c', group: 'Everyday' },
  { k: 'books', label: 'Books', icon: '📚', color: '#a855f7', soft: '#a38bb5', group: 'Everyday' },
  { k: 'bath', label: 'Baths', icon: '🛁', color: '#38bdf8', soft: '#86aac4', group: 'Everyday' },
];
const BY = Object.fromEntries(LOOKS.map((l) => [l.k, l]));
/** A kind's own colour: bright for Modern, a soft watercolour one for Hand-drawn. */
export const baseColor = (l, drawn = isDrawn()) => (drawn && l?.soft) || l?.color;

export const lookOf = (k, s = getState()) => ({ ...BY[k], color: baseColor(BY[k]), ...(s.settings.logLooks?.[k] || {}) });

/** Sets the colour variables on the page (call when settings change). */
export function applyLooks(settings) {
  const st = document.documentElement.style;
  LOOKS.forEach((l) => st.setProperty(`--lk-${l.k}`, settings.logLooks?.[l.k]?.color || baseColor(l, lookStyle(settings) === 'drawn')));
  // Today's day ribbon and its key: the colours picked for feeds, night sleep, naps and nappies, else its own defaults
  const own = (...ks) => ks.map((k) => settings.logLooks?.[k]?.color).find(Boolean);
  [['feed', own('bottle', 'breast')], ['night', own('night')], ['nap', own('nap')], ['nappy', own('wet', 'mixed')]]
    .forEach(([k, c]) => (c ? st.setProperty(`--rib-${k}`, c) : st.removeProperty(`--rib-${k}`)));
}

/** Style for a tinted history row: a log kind's colour, or a colour given directly (a medicine's). */
export function tint(k, colour) {
  return { '--mc': colour || (BY[k] ? `var(--lk-${k})` : '#94a3b8') };
}

/** The icon for a kind of log: the person's choice if they made one, otherwise the row's own. */
export function LookIcon({ k, fallback, stuff }) {
  const own = useStore((s) => s.settings.logLooks?.[k]?.icon);
  const color = useStore((s) => s.settings.logLooks?.[k]?.color) || baseColor(BY[k]);
  // hand-drawn look: a drawing washed in the kind's colour (poo and sick in the colour picked)
  if (!own && isDrawn() && DRAWN_KINDS.has(k)) return h(DrawnLog, { k, color, stuff });
  // wrapped so the hand-drawn look can swap the emoji for its icon
  return h(Fragment, null, own || fallback || BY[k]?.icon || '•');
}
