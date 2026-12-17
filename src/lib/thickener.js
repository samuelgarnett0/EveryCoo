// Feed thickener (e.g. a carob or starch thickener prescribed for reflux). Set up once in Feed settings:
// how many scoops go in (per 100 ml or per bottle) and the tin size. Thickened bottles take their scoops
// off the open tin, show a "thickened" tag, and the tin shows in Supplies with a low-stock warning.
// Always follow the GP, health visitor or pharmacist on how much to use.
import { getState, setState } from './store.js';
import { scheduleReminder, cancelReminder } from './native.js';

export const THICK_ADVICE = 'Use the amount your GP, health visitor or pharmacist told you. Follow them and the tin\'s instructions.';

/** The thickener, if one is set up. */
export const thickener = (s = getState()) => (s.settings.thickener?.name ? s.settings.thickener : null);
export const thickDefaultOn = (s = getState()) => !!thickener(s) && thickener(s).defaultOn !== false;
/** Scoops in a tin (the tin can be given in scoops or grams). */
export const tinScoops = (t) => (t.tinUnit === 'g' ? Math.round(((+t.tinG || 0) / (+t.scoopG || 1)) * 2) / 2 : +t.tinScoops || 0);
/** How many scoops a bottle of `ml` needs, to the nearest half scoop. */
export function scoopsFor(ml, t = thickener()) {
  if (!t || !(+t.scoops > 0)) return 0;
  const n = t.per === 'bottle' ? +t.scoops : (+t.scoops * (ml || 0)) / 100;
  return Math.max(0.5, Math.round(n * 2) / 2);
}
export const fmtScoops = (n) => `${+(+n).toFixed(1)} scoop${+n === 1 ? '' : 's'}`;

const setThick = (fn) => setState((s) => ({ settings: { ...s.settings, thickener: fn(s.settings.thickener || {}) } }));
export const saveThickener = (t) => { setThick((x) => ({ ...x, ...t })); checkThick(); };

/** Take scoops off the open tin. Returns what to give back on edit or delete. */
export function useThick(scoops, t0 = Date.now()) {
  const t = thickener();
  if (!t || !t.track || !(scoops > 0)) return null;
  const prev = { left: t.left, spare: t.spare, openedAt: t.openedAt };
  let left = +t.left || 0, spare = +t.spare || 0, openedAt = t.openedAt, opened = false;
  if (left + 0.01 < scoops && spare > 0) { spare -= 1; left += tinScoops(t); openedAt = t0; opened = true; }
  left = Math.max(0, left - scoops);
  const use = [...(t.use || []).filter((u) => u[0] > Date.now() - 14 * 864e5), [t0, scoops]];
  setThick((x) => ({ ...x, left: Math.round(left * 10) / 10, spare, openedAt, use }));
  checkThick();
  return { scoops, opened, prev, t: t0 };
}
export function refundThick(took) {
  if (!took) return;
  setThick((x) => {
    const use = (x.use || []).filter((u) => !(u[0] === took.t && u[1] === took.scoops));
    if (took.opened && took.prev && x.openedAt === took.t) return { ...x, ...took.prev, use };
    return { ...x, left: Math.min(tinScoops(x) || Infinity, (+x.left || 0) + took.scoops), use };
  });
  checkThick();
}
export function newTin() { setThick((x) => ({ ...x, left: tinScoops(x), spare: Math.max(0, (+x.spare || 0) - 1), openedAt: Date.now() })); checkThick(); }
export function addSpareTin(n = 1) { setThick((x) => ({ ...x, spare: Math.max(0, (+x.spare || 0) + n) })); checkThick(); }

/** What's left and how long it lasts. */
export function thickInfo(t = thickener(), now = Date.now()) {
  if (!t?.track) return null;
  const size = tinScoops(t), left = +t.left || 0, spare = +t.spare || 0;
  const week = (t.use || []).filter((u) => u[0] > now - 7 * 864e5);
  const first = week.length ? Math.min(...week.map((u) => u[0])) : now;
  const perDay = week.length >= 2 ? week.reduce((a, u) => a + u[1], 0) / Math.max(1, (now - first) / 864e5) : null;
  const total = left + spare * size;
  const empty = total <= 0.25;
  const low = !empty && total <= (+t.lowAt || 0);
  return { size, left, spare, total, perDay, daysLeft: perDay ? total / perDay : null, empty, low, pct: size ? Math.min(1, left / size) : 0 };
}

export function checkThick() {
  const s = getState();
  const t = thickener(s);
  cancelReminder('thick-low');
  const i = thickInfo(t);
  if (!i || !s.settings.stockReminders) return;
  if ((i.low || i.empty) && !t.warned) {
    scheduleReminder('thick-low', Date.now() + 5000, `${t.name} running low`, i.empty ? 'The thickener tin is empty. Time to get a new one (it may be on prescription).' : `About ${fmtScoops(i.total)} left. Time to order more (it may be on prescription).`);
    setThick((x) => ({ ...x, warned: true }));
  } else if (!i.low && !i.empty && t.warned) setThick((x) => ({ ...x, warned: false }));
}
