// Logging straight from a link, with nothing to fill in: Google Assistant ("Hey Google, log a wet nappy on
// EveryCoo"), long-press app shortcuts and the widgets all open everycoo://log/<what>. Each log is confirmed
// with a short notification (and a toast) that has an Undo button.
import { getState, setState, upsert, remove, uid } from './store.js';
import { isNight, fmtTime, fmtDur, fmtVol, volUnit } from './format.js';
import { haptic, isNative } from './native.js';
import { stockForBottle, undoStock } from './milkStock.js';
import { toast } from '../ui/kit.jsx';

const UNDO_KEY = 'everycoo:undo';
let actionsReady = false;

/** What each link logs. `p` holds the link's query values (e.g. ml=120). Returns { msg, undo } or a { msg } to just say. */
const LOGS = {
  wet: () => nappy('wet', 'Wet nappy logged 💧'),
  dirty: () => nappy('dirty', 'Dirty nappy logged 💩'),
  mixed: () => nappy('mixed', 'Wet and dirty nappy logged'),
  dry: () => nappy('dry', 'Dry nappy logged'),
  nap: () => sleep('nap'),
  sleep: () => sleep(null),
  night: () => sleep('night'),
  woke: () => {
    const open = getState().sleeps.find((x) => !x.end);
    if (!open) return { msg: 'No sleep running – nothing to stop', warn: true };
    const end = Date.now();
    upsert('sleeps', { ...open, end });
    return { msg: `Woke up · slept ${fmtDur(end - open.start)} ☀️`, undo: { kind: 'unwake', id: open.id } };
  },
  bottle: (p) => {
    let ml = +p.ml || 0;
    if (!ml && +p.oz) ml = Math.round(+p.oz * 29.5735);
    if (!ml && +p.amount) ml = volUnit() === 'oz' ? Math.round(+p.amount * 29.5735) : +p.amount;
    if (!ml || ml < 5 || ml > 500) return { msg: 'Say how much, like "log a 120 ml bottle"', warn: true };
    const s = getState();
    const now = Date.now();
    const item = { id: uid(), type: 'bottle', start: now, night: isNight(now), amount: Math.round(ml), milk: s.settings.lastMilk || 'formula', note: '' };
    if (s.settings.lastFormula && item.milk !== 'breast' && item.milk !== 'cow') item.formulaId = s.settings.lastFormula;
    const took = stockForBottle(item, null, { formula: false });
    if (took) item.took = took;
    upsert('feeds', item);
    return { msg: `${fmtVol(item.amount)} bottle logged 🍼`, undo: { kind: 'remove', coll: 'feeds', id: item.id, took: took || null } };
  },
};

function nappy(kind, msg) {
  const item = { id: uid(), kind, t: Date.now(), wet: kind === 'wet' || kind === 'mixed' ? 'medium' : null, amount: kind === 'dirty' || kind === 'mixed' ? 'medium' : null };
  upsert('nappies', item, 't');
  return { msg, undo: { kind: 'remove', coll: 'nappies', id: item.id } };
}

function sleep(kind) {
  const s = getState();
  const open = s.sleeps.find((x) => !x.end);
  if (open) return { msg: `Already asleep since ${fmtTime(open.start)}`, warn: true };
  const now = Date.now();
  const item = { id: uid(), kind: kind || (isNight(now) ? 'night' : 'nap'), start: now, end: null };
  upsert('sleeps', item);
  return { msg: item.kind === 'night' ? 'Goodnight 🌙 · sleep started' : 'Nap started 💤', undo: { kind: 'remove', coll: 'sleeps', id: item.id } };
}

/** The things a link can log, for the shortcuts and the help text. */
export const LOG_KINDS = Object.keys(LOGS);

/** Undo the last log made from a link (from the notification's Undo button or the toast). */
export function undoLast(u = readUndo()) {
  if (!u) return false;
  localStorage.removeItem(UNDO_KEY);
  if (u.child && u.child !== getState().baby.id) { toast('That was logged for another child – switch to them to undo it', 'warn'); return false; }
  if (u.kind === 'remove') { remove(u.coll, u.id); if (u.took) undoStock(u.took); }
  if (u.kind === 'unwake') setState((s) => ({ sleeps: s.sleeps.map((x) => (x.id === u.id ? { ...x, end: null } : x)) }));
  haptic('light');
  toast('Undone');
  clearNote();
  return true;
}

const readUndo = () => { try { const u = JSON.parse(localStorage.getItem(UNDO_KEY) || 'null'); return u && Date.now() - u.at < 30 * 60e3 ? u : null; } catch { return null; } };

const NOTE_ID = 917263;
async function clearNote() {
  if (!isNative) return;
  try { const { LocalNotifications } = await import('@capacitor/local-notifications'); await LocalNotifications.cancel({ notifications: [{ id: NOTE_ID }] }); await LocalNotifications.removeDeliveredNotifications({ notifications: [{ id: NOTE_ID }] }); } catch { /* ignore */ }
}

/** Once at start-up (native): the notification's Undo button. */
export async function initVoiceLog() {
  if (!isNative || actionsReady) return;
  actionsReady = true;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.registerActionTypes({ types: [{ id: 'EVERYCOO_UNDO', actions: [{ id: 'undo', title: 'Undo' }] }] });
    LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
      if (e.actionId === 'undo' && e.notification?.extra?.undo) setTimeout(() => undoLast(), 300);
    });
  } catch { /* no notifications: the toast still has Undo */ }
}

async function confirmNote(msg) {
  if (!isNative) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const p = await LocalNotifications.checkPermissions();
    if (p.display !== 'granted') return;
    await LocalNotifications.schedule({ notifications: [{
      id: NOTE_ID, title: msg, body: `${getState().baby.name || 'Baby'} · ${fmtTime(Date.now())} · tap Undo if that wasn't right`,
      schedule: { at: new Date(Date.now() + 400), allowWhileIdle: true }, actionTypeId: 'EVERYCOO_UNDO', extra: { undo: true }, autoCancel: true,
    }] });
  } catch { /* ignore */ }
}

/** Log `what` right away (from everycoo://log/<what>?…). */
export function logFromLink(what, params = {}) {
  const fn = LOGS[what];
  if (!fn) { toast("EveryCoo didn't recognise that – try the Quick log", 'warn'); return null; }
  const r = fn(params) || {};
  if (r.warn) { haptic('warning'); toast(r.msg, 'warn'); return r; }
  haptic('success');
  if (r.undo) localStorage.setItem(UNDO_KEY, JSON.stringify({ ...r.undo, at: Date.now(), child: getState().baby.id }));
  toast(r.msg, 'ok', r.undo ? { label: 'Undo', run: () => undoLast() } : null);
  confirmNote(r.msg);
  return r;
}
