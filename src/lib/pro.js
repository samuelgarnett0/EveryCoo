// EveryCoo Pro: a one-off £19.99 unlock that covers both parents.
// (The buyer's phone marks its file in the family's Google Drive folder; a partner sharing live through
// that folder gets Pro too, for as long as they keep sharing.)
// Safety features and all basic logging always stay free.
// The personal (sideloaded) build has everything unlocked; the Play Store build starts free.
// Play Billing (lib/billing.js) sets settings.proPlay; settings.pro is the old unlock flag, kept for anyone who has it.
import { useStore, getState } from './store.js';
import { isStoreBuild } from './native.js';

export const PRO_PRICE = '£19.99';
/** Pro bought (or earned) on this phone. */
export const ownPro = (s = getState()) => !!s.settings?.pro || !!s.settings?.proPlay || !!s.settings?.proLife || (s.settings?.proUntil || 0) > Date.now();
/** Pro from a partner in the same Google Drive family, seen in the last 45 days (so a few weeks offline doesn't lose it). */
export const PARTNER_PRO_DAYS = 45;
export const partnerPro = (s = getState()) => (s.settings?.proPartner || 0) > Date.now() - PARTNER_PRO_DAYS * 864e5;
export const isPro = (s = getState()) => !isStoreBuild || ownPro(s) || partnerPro(s);
/** Glows earned by inviting friends work without Pro. */
const earned = (s) => { const r = s.settings?.rewards || {}; return [r.friendship && 'friendship', r.golden && 'golden'].filter(Boolean); };
export const useIsPro = () => useStore((s) => isPro(s));

/** Free sleep sounds; the rest are Pro. */
/** Quick log buttons anyone can use: feeds, nappies, made bottle, sleep, medicine and sick. The rest are Pro. */
export const FREE_QUICK = new Set(['breast', 'bottle', 'madebottle', 'pump', 'solids', 'nappy', 'wet', 'dirty', 'sleep', 'nap', 'meds', 'sick']);
export const FREE_QUICK_MAX = 8;
export const isFreeQuick = (k) => FREE_QUICK.has(k) || String(k).startsWith('med:');

export const FREE_SOUNDS = ['white', 'shush'];

/** What Pro adds, shown in the upgrade sheet. */
export const PRO_LIST = [
  ['💞', 'Live sharing for both parents', 'Both phones stay in step through your own Google Drive, and one Pro covers you both: your partner gets Pro too when they join'],
  ['👨‍👩‍👧', 'More than one child', 'Switch between children, share medicines between siblings'],
  ['🎨', 'Make it yours', 'As many Quick log buttons as you like (Temp, Milestone, Sleep sounds…), add any card to Today, and move, resize, hide or delete cards on every page, pick the bottom bar, colours, card and animation styles and moving background'],
  ['📈', 'Insights', 'Trends, patterns, the week view and centile charts'],
  ['📄', 'PDF reports', 'Health summaries for the GP or health visitor, carer handovers, full records'],
  ['📱', 'The big widget', '8 buttons plus the latest feed, nappy and sleep, your own buttons and styles (the small widget is free)'],
  ['🎵', 'All sleep sounds', 'Rain, waves, heartbeat, fan and more'],
  ['🧸', 'Extra trackers', 'Potty training, TV time, play, books, baths, birthdays & presents'],
];

/** The look actually applied: free users get the default; Pro users get their choice, or this child's own glow. */
export const lookSettings = (st, s = getState()) => (isPro(s) ? { ...st, glow: s.baby?.glow || st.glow } : { ...st, glow: earned(s).includes(st.glow) ? st.glow : 'coo', glowIntensity: 1, bgAnim: false, bgTilt: false, cards: 'raised' });
/** Animation style: Smooth for everyone, the others with Pro. */
export const motionFor = (st, s = getState()) => (isPro(s) ? st.motion || 'smooth' : 'smooth');
