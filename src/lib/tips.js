// First-time tips: the first time each page is opened, one small bubble points at its most useful feature.
// One tip per page, shown once, remembered on this phone (not synced). New users choose yes/no in the welcome
// pop-up; anyone can switch them back on (and see them all again) in Settings → You.

const KEY = 'everycoo:tips';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { on: false, seen: {} }; } catch { return { on: false, seen: {} }; } };
let prefs = read();
const listeners = new Set();
const write = (p) => { prefs = { ...prefs, ...p }; localStorage.setItem(KEY, JSON.stringify(prefs)); listeners.forEach((fn) => fn(prefs)); };

export const tipPrefs = () => prefs;
export const onTips = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
/** Turn tips on or off. Turning them on shows every tip again. */
export const setTipsOn = (on) => write(on ? { on: true, seen: {} } : { on: false });
export const markTipSeen = (page) => write({ seen: { ...prefs.seen, [page]: Date.now() } });
export const tipDue = (page) => prefs.on && !!TIPS[page] && !prefs.seen[page];

// Find the first visible element inside the page whose own text matches, or matching a selector.
const byText = (re) => (root) => [...root.querySelectorAll('button, b, h2, h3, p, .row-title, span')]
  .find((el) => re.test((el.textContent || '').trim()) && el.offsetParent !== null);
const bySel = (sel) => (root) => [...root.querySelectorAll(sel)].find((el) => el.offsetParent !== null);
const first = (...fns) => (root) => { for (const f of fns) { const el = f(root); if (el) return el; } return null; };

/** One tip per page: what it points at, and what it says. */
export const TIPS = {
  today: {
    find: first(bySel('.quick-grid'), byText(/^Quick log$/)),
    title: 'Log in one tap',
    text: 'These are your quick log buttons. Tap one to log it, or tap Edit to choose the buttons you see.',
  },
  feed: {
    find: first(bySel('.quick-row.methods'), bySel('.feed-one')),
    title: 'Feed your way',
    text: 'Every way of feeding counts. Hold any of these buttons, then tap 👁 to hide breastfeeding, pumping, bottles or solids if they\'re not part of your day. You can bring them back the same way.',
  },
  sleep: {
    find: first(byText(/(Start nap|Wake up)$/), bySel('.screen .card')),
    title: 'Naps in one tap',
    text: 'Tap Start nap when they drop off and Wake up when they stir. Missed the moment? Tap −5m, −10m and so on to set when they really fell asleep.',
  },
  health: {
    find: first(byText(/Double-dose protection is on/), byText(/Add medicine$/), bySel('.scroll-tabs')),
    title: 'Never double-dose',
    text: 'Add their medicines in Health. EveryCoo warns you if a dose is too soon, even one your partner gave.',
  },
  nappy: {
    find: first(bySel('.quick-row'), byText(/Wet \(1 tap\)$/)),
    title: 'Nappies in one tap',
    text: 'Tap Wet or Dirty to log a nappy straight away. EveryCoo tells you if it\'s been a while since the last one.',
  },
  growing: {
    find: first(bySel('.scroll-tabs'), bySel('.screen-head h1')),
    title: 'Moments, growth and teeth',
    text: 'Switch between milestones, growth charts and teeth here. Tick milestones as they happen and add a photo to remember it by.',
  },
  more: {
    find: bySel('.fs-btn'),
    title: 'Can\'t find something?',
    text: 'Tap 🔍 to search everything in EveryCoo: settings, pages, things to log and your medicines.',
  },
};
