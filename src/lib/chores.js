// Chores: a little table of jobs per child. Each one done earns coins, which go to Learn & Play to spend,
// and keeping it up over days and weeks unlocks badges. Badges are for milestones, never for one chore.
import { getState, setState, uid } from './store.js';

export const CHORE_IDEAS = [
  { name: 'Tidy bedroom', emoji: '🧸', coins: 5 },
  { name: 'Make the bed', emoji: '🛏️', coins: 3 },
  { name: 'Brush teeth', emoji: '🪥', coins: 2 },
  { name: 'Put toys away', emoji: '🧩', coins: 3 },
  { name: 'Get dressed by myself', emoji: '👕', coins: 2 },
  { name: 'Dirty clothes in the wash basket', emoji: '🧺', coins: 2 },
  { name: 'Set the table', emoji: '🍽️', coins: 3 },
  { name: 'Clear my plate', emoji: '🥣', coins: 2 },
  { name: 'Feed the pet', emoji: '🐶', coins: 3 },
  { name: 'Water the plants', emoji: '🪴', coins: 2 },
  { name: 'Help with the washing up', emoji: '🧽', coins: 5 },
  { name: 'Pack my school bag', emoji: '🎒', coins: 3 },
  { name: 'Reading time', emoji: '📖', coins: 3 },
  { name: 'Shoes and coat away', emoji: '👟', coins: 2 },
];
export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

// ---------- days ----------
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const keyToDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (k, n) => { const d = keyToDate(k); d.setDate(d.getDate() + n); return dayKey(d.getTime()); };
const weekday = (k) => keyToDate(k).getDay();
const endOfDay = (k) => { const d = keyToDate(k); d.setHours(23, 59, 59, 999); return d.getTime(); };

/** Is this chore on the table that day? (set for that weekday, added by then, not removed before it) */
export function choreOn(c, k) {
  if (!(c.days || ALL_DAYS).includes(weekday(k))) return false;
  if (c.at && dayKey(c.at) > k) return false;
  if (c.off && dayKey(c.off) <= k) return false;
  return true;
}
export const choresFor = (box, k) => (box.chores || []).filter((c) => choreOn(c, k));
export const doneOn = (box, k) => new Set((box.choreLog || []).filter((x) => x.day === k).map((x) => x.chore));

// ---------- doing a chore ----------
/** Tick or untick a chore for the active child on a day. Returns the entry added, or null when removed. */
export function toggleChore(chore, k = dayKey()) {
  const s = getState();
  const hit = (s.choreLog || []).find((x) => x.chore === chore.id && x.day === k);
  if (hit) {
    setState((x) => ({ choreLog: x.choreLog.filter((e) => e.id !== hit.id) }));
    return { removed: hit };
  }
  const entry = { id: uid(), chore: chore.id, day: k, t: k === dayKey() ? Date.now() : endOfDay(k) - 3600e3, coins: chore.coins || 0 };
  setState((x) => ({ choreLog: [entry, ...(x.choreLog || [])] }));
  return { added: entry };
}

export function saveChore(c) {
  setState((s) => {
    const list = s.chores || [];
    const i = list.findIndex((x) => x.id === c.id);
    return { chores: i >= 0 ? list.map((x) => (x.id === c.id ? { ...x, ...c } : x)) : [...list, { id: uid(), at: Date.now(), days: ALL_DAYS, ...c }] };
  });
}
/** Taking a chore off the table keeps its history (and badges); it just stops counting from today. */
export function removeChore(id) {
  setState((s) => {
    const c = (s.chores || []).find((x) => x.id === id);
    const used = (s.choreLog || []).some((x) => x.chore === id);
    if (!c) return {};
    return { chores: used ? s.chores.map((x) => (x.id === id ? { ...x, off: Date.now() } : x)) : s.chores.filter((x) => x.id !== id) };
  });
}

// ---------- streaks and badges ----------
/** Runs of days in a row: for one chore, or for "every chore that day". Days with nothing on the table are skipped. */
function runs(box, today, test) {
  const log = box.choreLog || [];
  if (!log.length) return { best: 0, cur: 0, hits: [] };
  const first = log.reduce((a, x) => (x.day < a ? x.day : a), today);
  let run = 0, best = 0;
  const hits = []; // the day the run reached each length (first time only)
  for (let k = first; k <= today; k = addDays(k, 1)) {
    const r = test(k);
    if (r === null) continue;            // nothing due that day
    if (r) { run += 1; if (run > best) { best = run; hits[run] = k; } }
    else if (k !== today) run = 0;       // today isn't over yet
  }
  return { best, cur: run, hits };
}

export function choreStreak(box, c, today = dayKey()) {
  const done = new Set((box.choreLog || []).filter((x) => x.chore === c.id).map((x) => x.day));
  return runs(box, today, (k) => (choreOn(c, k) ? done.has(k) : null));
}
export function perfectRuns(box, today = dayKey()) {
  return runs(box, today, (k) => {
    const due = choresFor(box, k);
    if (!due.length) return null;
    const done = doneOn(box, k);
    return due.every((c) => done.has(c.id));
  });
}

const TIER = { bronze: 'bronze', silver: 'silver', gold: 'gold', rose: 'rose', teal: 'teal', violet: 'violet', sky: 'sky' };

/** Every badge for a child, earned or not, with progress towards the ones still to come. */
export function badgesFor(box, today = dayKey()) {
  const log = box.choreLog || [];
  const out = [];
  const byDay = [...log].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.t - b.t));
  // totals
  [[10, 'Helping hand', '🤝', TIER.bronze, 'circle'], [50, 'Busy bee', '🐝', TIER.silver, 'circle'], [100, 'Super helper', '🦸', TIER.gold, 'circle'], [250, 'Chore champion', '🏆', TIER.rose, 'circle'], [500, 'Legend', '👑', TIER.violet, 'circle']].forEach(([n, title, emoji, tier, shape]) => {
    out.push({ id: `total-${n}`, group: 'Chores done', title, emoji, tier, shape, desc: `${n} chores done`, earned: byDay[n - 1]?.day || null, progress: Math.min(1, log.length / n), have: log.length, need: n });
  });
  // perfect days in a row
  const p = perfectRuns(box, today);
  [[3, 'Hat-trick', '✨', TIER.teal, 'hex', 'every chore done 3 days in a row'], [7, 'Perfect week', '⭐', TIER.gold, 'hex', 'every chore done every day for a week'], [14, 'Perfect fortnight', '🌟', TIER.sky, 'hex', 'every chore done every day for two weeks'], [30, 'Perfect month', '🌙', TIER.violet, 'hex', 'every chore done every day for a month']].forEach(([n, title, emoji, tier, shape, desc]) => {
    out.push({ id: `perfect-${n}`, group: 'All done, days in a row', title, emoji, tier, shape, desc: desc[0].toUpperCase() + desc.slice(1), earned: p.hits[n] || null, progress: Math.min(1, Math.max(p.best, p.cur) / n), have: p.cur, need: n, streak: true });
  });
  // each chore kept up
  (box.chores || []).forEach((c) => {
    const r = choreStreak(box, c, today);
    if (c.off && !r.best) return;
    [[7, 'a whole week', TIER.bronze, 'oct'], [30, 'a whole month', TIER.gold, 'oct'], [100, '100 days', TIER.rose, 'oct']].forEach(([n, what, tier, shape]) => {
      if (n === 100 && r.best < 30) return; // only shown once the month is done
      out.push({ id: `chore-${c.id}-${n}`, group: 'Keeping it up', title: `${c.name}: ${what}`, emoji: c.emoji || '✅', tier, shape, desc: `${c.name} every time it's due, ${n} times in a row`, earned: r.hits[n] || null, progress: Math.min(1, Math.max(r.best, r.cur) / n), have: r.cur, need: n, streak: true, off: !!c.off });
    });
  });
  // weekends
  const weekends = countPerfectWeekends(box, today);
  out.push({ id: 'weekends-4', group: 'All done, days in a row', title: 'Weekend wonder', emoji: '🎈', tier: TIER.rose, shape: 'hex', desc: 'Every chore done on 4 weekends', earned: weekends.hit || null, progress: Math.min(1, weekends.n / 4), have: weekends.n, need: 4 });
  // coins
  const coins = log.reduce((a, x) => a + (x.coins || 0), 0);
  [[100, 'Piggy bank', '🐷', TIER.rose], [500, 'Treasure chest', '💰', TIER.gold]].forEach(([n, title, emoji, tier]) => {
    let sum = 0, at = null;
    for (const x of byDay) { sum += x.coins || 0; if (sum >= n) { at = x.day; break; } }
    out.push({ id: `coins-${n}`, group: 'Coins', title, emoji, tier, shape: 'circle', desc: `${n} coins earned`, earned: at, progress: Math.min(1, coins / n), have: coins, need: n });
  });
  return out;
}

function countPerfectWeekends(box, today) {
  const log = box.choreLog || [];
  if (!log.length) return { n: 0 };
  const first = log.reduce((a, x) => (x.day < a ? x.day : a), today);
  const perfect = (k) => { const due = choresFor(box, k); if (!due.length) return null; const d = doneOn(box, k); return due.every((c) => d.has(c.id)); };
  let n = 0, hit = null;
  for (let k = first; k <= today; k = addDays(k, 1)) {
    if (weekday(k) !== 0) continue; // each Sunday closes a weekend
    const sat = addDays(k, -1);
    const a = perfect(sat), b = perfect(k);
    if ((a || b) && a !== false && b !== false) { n += 1; if (n === 4) hit = k; }
  }
  return { n, hit };
}

/** Coins earned in total, and how many are still to reach Learn & Play on this phone. */
export const coinsEarned = (box) => (box.choreLog || []).reduce((a, x) => a + (x.coins || 0), 0);
