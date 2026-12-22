// EveryCoo: Learn & Play – the sister app for children (games and stories) – and how EveryCoo shows their progress.
//
// Learn & Play keeps a read-only record of each play session and each answer, which only our own apps can read
// (a signature-level permission; see docs/LINK.md in the Learn & Play repo). On open and on resume we read
// what's new and keep one small record per session: game, start and end, right / not yet, average answer time,
// and a tally per item (which letters or numbers were right). Those records live in state.lpSessions, so the
// family's Drive sharing carries them to the other parent's phone like any other entry.
import { registerPlugin } from '@capacitor/core';
import { getState, setState, subscribe, childList } from './store.js';
import { isNative, isStoreBuild } from './native.js';
import { badgesFor } from './chores.js';

const Native = registerPlugin('LearnPlay');
export const PLAY_PKG = 'app.everycoo.learnplay';
export const OG_PKG = 'app.everycoo.learnplay.og';
const PKGS = isStoreBuild ? [PLAY_PKG, OG_PKG] : [OG_PKG, PLAY_PKG];
const authority = (pkg) => `${pkg}.play`;
const KEEP_DAYS = 180;
const DAY = 864e5;
const LS = 'everycoo:learnplay';

let status = { checked: false, installed: false, pkg: null, linked: false };
const listeners = new Set();
const emit = (patch) => { status = { ...status, ...patch }; listeners.forEach((l) => l(status)); };
export const lpStatus = () => status;
export function onLpStatus(fn) { listeners.add(fn); fn(status); return () => listeners.delete(fn); }

// where we got to, per Learn & Play install – on this phone only (each phone reads its own copy of the app)
const cursors = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch { return {}; } };
const saveCursors = (c) => localStorage.setItem(LS, JSON.stringify(c));

async function query(pkg, path) {
  const r = await Native.query({ uri: `content://${authority(pkg)}${path}` });
  return r.rows || [];
}

export async function checkInstalled() {
  if (!isNative) { emit({ checked: true }); return status; }
  try {
    const r = await Native.status({ packages: PKGS });
    emit({ checked: true, installed: !!r.installed, pkg: r.pkg || null });
  } catch { emit({ checked: true, installed: false, pkg: null }); }
  return status;
}

export async function openLearnPlay() {
  if (status.installed && status.pkg) { try { await Native.open({ pkg: status.pkg }); return; } catch { /* fall through to the store */ } }
  if (isNative) Native.store({ pkg: PLAY_PKG }).catch(() => {});
  else window.open(`https://play.google.com/store/apps/details?id=${PLAY_PKG}`, '_blank', 'noopener');
}

/** Tell Learn & Play who the children are, so its profiles can be the same children. */
let lastKids = '';
export function shareChildren(s = getState()) {
  if (!isNative) return;
  const kids = childList(s).map((k) => ({ id: k.id, name: k.name || '', birth: k.birth || '', colour: k.color || '' }));
  const j = JSON.stringify(kids);
  if (j === lastKids) return;
  lastKids = j;
  Native.setChildren({ children: kids }).catch(() => {});
}

const num = (v) => (v == null || v === '' ? 0 : +v || 0);

/** One Learn & Play session row → our record (keeps the item tally we've already built). */
function fromRow(r, pkg, old) {
  return {
    id: String(r.session_id),
    src: pkg,
    child: r.child_id ? String(r.child_id) : null,
    linked: num(r.linked) === 1,
    name: r.child_name || '',
    game: r.game || '',
    label: r.game_label || r.game || '',
    kind: r.kind || (r.game === 'story' ? 'story' : 'game'),
    start: num(r.started_at),
    end: num(r.ended_at) || null,
    ms: num(r.duration_ms),
    ok: num(r.correct),
    no: num(r.wrong),
    avg: num(r.avg_answer_ms) || null,
    n: r.item_count != null ? num(r.item_count) : null,
    fin: r.finished != null ? num(r.finished) === 1 : null,
    items: old?.items || {},
  };
}

let busy = false;
/** Read everything new from Learn & Play. Quietly does nothing if it isn't installed or isn't ours. */
export async function importProgress() {
  if (!isNative || busy) return;
  busy = true;
  try {
    await checkInstalled();
    if (!status.installed) return;
    const pkg = status.pkg;
    let meta;
    try { [meta] = await query(pkg, '/meta'); } catch (e) { emit({ linked: false, why: e?.code || e?.message }); return; }
    if (!meta) return;
    emit({ linked: true, why: null });
    const all = cursors();
    let cur = all[pkg] || {};
    const sessions = new Map();
    let reset = false;
    if (cur.db && cur.db !== String(meta.db_id)) { reset = true; cur = {}; }
    cur.db = String(meta.db_id);
    let seq = num(cur.seq), ans = num(cur.ans);
    const known = new Map((getState().lpSessions || []).filter((x) => !reset || x.src !== pkg).map((x) => [x.id, x]));
    // sessions, oldest change first
    for (let guard = 0; guard < 40; guard++) {
      const rows = await query(pkg, `/sessions?since=${seq}&limit=500`);
      rows.forEach((r) => { const id = String(r.session_id); sessions.set(id, fromRow(r, pkg, sessions.get(id) || known.get(id))); seq = Math.max(seq, num(r.seq)); });
      if (rows.length < 500) break;
    }
    // answers add to each session's tally of items
    for (let guard = 0; guard < 40; guard++) {
      const rows = await query(pkg, `/answers?after=${ans}&limit=500`);
      rows.forEach((a) => {
        const id = String(a.session_id);
        let x = sessions.get(id) || known.get(id);
        if (!x) x = { id, src: pkg, child: a.child_id ? String(a.child_id) : null, linked: true, name: '', game: a.game || '', label: a.game || '', kind: 'game', start: num(a.at), end: null, ms: 0, ok: 0, no: 0, avg: null, n: null, fin: null, items: {} };
        const item = String(a.item ?? '').slice(0, 40);
        if (item) {
          const t = x.items[item] || [0, 0];
          x = { ...x, items: { ...x.items, [item]: num(a.correct) ? [t[0] + 1, t[1]] : [t[0], t[1] + 1] } };
        }
        sessions.set(id, x);
        ans = Math.max(ans, num(a._id));
      });
      if (rows.length < 500) break;
    }
    cur.seq = seq; cur.ans = ans;
    all[pkg] = cur;
    if (sessions.size || reset) {
      const cutoff = Date.now() - KEEP_DAYS * DAY;
      setState((s) => {
        const map = new Map((s.lpSessions || []).filter((x) => !(reset && x.src === pkg)).map((x) => [x.id, x]));
        sessions.forEach((x, id) => map.set(id, x));
        return { lpSessions: [...map.values()].filter((x) => x.start >= cutoff).sort((a, b) => b.start - a.start) };
      });
    }
    saveCursors(all);
  } catch (e) {
    console.warn('Learn & Play import', e);
  } finally { busy = false; }
}

// ---------- coins for chores ----------
// Every chore done is one grant, its id the chore entry's id, so sending twice never pays twice. Which grants
// this phone has handed to its own Learn & Play is kept on the phone: a partner's ticks arrive by Family sharing
// and are passed on here too.
const SENT = 'everycoo:lp-coins';
const sentSet = () => { try { return new Set(JSON.parse(localStorage.getItem(SENT) || '[]')); } catch { return new Set(); } };
export const coinsSent = sentSet;
let schema = 0;
let sending = false;
export async function sendCoins() {
  if (!isNative || sending) return;
  sending = true;
  try {
    if (!status.installed) await checkInstalled();
    if (!status.installed) return;
    const pkg = status.pkg;
    if (schema < 3) { try { const [m] = await query(pkg, '/meta'); schema = num(m?.schema_version); } catch { return; } }
    if (schema < 3) return;
    const s = getState();
    const sent = sentSet();
    const cutoff = Date.now() - 60 * DAY;
    const boxes = [[s.baby.id, s], ...Object.entries(s.profiles || {})];
    for (const [cid, box] of boxes) {
      const names = Object.fromEntries((box.chores || []).map((c) => [c.id, c.name]));
      for (const x of box.choreLog || []) {
        if (sent.has(x.id) || !(x.coins > 0) || (x.t || 0) < cutoff) continue;
        try {
          await Native.grant({ pkg, grant_id: x.id, child_id: cid, amount: Math.min(500, Math.round(x.coins)), reason: names[x.chore] || 'Chore' });
          sent.add(x.id);
        } catch (e) { if (e?.code === 'security') return; }
      }
    }
    localStorage.setItem(SENT, JSON.stringify([...sent].slice(-3000)));
  } finally { sending = false; }
}

/** Chore badges for Learn & Play's trophy cabinet (read through our /badges provider). */
let lastBadges = '', badgeTimer = null;
export function shareBadges(s = getState()) {
  if (!isNative) return;
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => {
    const boxes = [[s.baby.id, s], ...Object.entries(s.profiles || {})];
    const rows = [];
    boxes.forEach(([cid, box]) => {
      if (!(box.choreLog || []).length && !(box.chores || []).length) return;
      badgesFor(box).forEach((b) => rows.push({ child_id: cid, badge_id: b.id, group: b.group, title: b.title, emoji: b.emoji, desc: b.desc, tier: b.tier, shape: b.shape, earned: b.earned || null, progress: Math.round(b.progress * 1000) / 1000, have: b.have || 0, need: b.need || 0 }));
    });
    const j = JSON.stringify(rows);
    if (j === lastBadges) return;
    lastBadges = j;
    Native.setBadges({ badges: rows }).catch(() => {});
  }, 1500);
}

let started = false;
export async function startLearnPlay() {
  if (started || !isNative) return;
  started = true;
  shareChildren();
  shareBadges();
  let lastLogs = null;
  subscribe((s) => {
    shareChildren(s);
    // badges only change with chores, or with the day (checked on resume)
    const key = [s.choreLog, s.chores, s.baby.id, s.profiles];
    if (!lastLogs || key.some((x, i) => x !== lastLogs[i])) { lastLogs = key; shareBadges(s); }
  });
  importProgress().then(sendCoins);
  try {
    const { App } = await import('@capacitor/app');
    App.addListener('appStateChange', ({ isActive }) => { if (isActive) { lastBadges = ''; shareBadges(); importProgress().then(sendCoins); } });
  } catch { /* ignore */ }
}

// ---------- what the parent sees ----------

/** Which of our children a session belongs to: linked ones by id, others by a link the parent chose. */
export function sessionChild(x, s = getState()) {
  if (x.child && x.linked) return x.child;
  const map = s.settings.lpLinks || {};
  return map[x.child || `name:${x.name}`] || null;
}

const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** Everything the progress card shows, for one child. */
export function progressFor(s, childId, now = Date.now()) {
  const list = (s.lpSessions || []).filter((x) => sessionChild(x, s) === childId);
  const d0 = startOfDay(now);
  const week0 = d0 - 6 * DAY;
  const dur = (x) => x.ms || (x.end ? x.end - x.start : 0);
  const sum = (arr) => arr.reduce((a, x) => a + dur(x), 0);
  const today = list.filter((x) => x.start >= d0);
  const week = list.filter((x) => x.start >= week0);
  // last 7 days, minutes per day
  const days = Array.from({ length: 7 }, (_, i) => {
    const a = d0 - (6 - i) * DAY, b = a + DAY;
    return { day: a, ms: sum(list.filter((x) => x.start >= a && x.start < b)) };
  });
  // per game over the last 30 days
  const month = list.filter((x) => x.start >= d0 - 29 * DAY);
  const games = new Map();
  month.forEach((x) => {
    const key = x.kind === 'story' ? `story:${x.label}` : x.game;
    const g = games.get(key) || { key, game: x.game, label: x.label, kind: x.kind, ms: 0, sessions: 0, ok: 0, no: 0, avgSum: 0, avgN: 0, items: {}, fin: 0, last: 0 };
    g.ms += dur(x); g.sessions += 1; g.ok += x.ok; g.no += x.no; g.last = Math.max(g.last, x.start);
    if (x.avg) { g.avgSum += x.avg * (x.ok + x.no || 1); g.avgN += x.ok + x.no || 1; }
    if (x.fin) g.fin += 1;
    Object.entries(x.items || {}).forEach(([k, [r, w]]) => { const t = g.items[k] || [0, 0]; g.items[k] = [t[0] + r, t[1] + w]; });
    games.set(key, g);
  });
  const all = [...games.values()].map((g) => ({ ...g, avg: g.avgN ? g.avgSum / g.avgN : null, rate: g.ok + g.no ? g.ok / (g.ok + g.no) : null }));
  const played = all.filter((g) => g.kind !== 'story').sort((a, b) => b.ms - a.ms);
  const stories = all.filter((g) => g.kind === 'story').sort((a, b) => b.sessions - a.sessions);
  const favourites = all.slice().sort((a, b) => b.sessions - a.sessions || b.ms - a.ms).slice(0, 3);
  // items most often "not yet" (at least 3 tries, under 70% right)
  const practise = [];
  played.forEach((g) => Object.entries(g.items).forEach(([item, [r, w]]) => {
    if (r + w >= 3 && r / (r + w) < 0.7) practise.push({ item, game: g.label, r, w, rate: r / (r + w) });
  }));
  practise.sort((a, b) => a.rate - b.rate || b.w - a.w);
  // going well: games with plenty of answers and 85%+
  const strong = played.filter((g) => g.ok + g.no >= 8 && g.rate >= 0.85).slice(0, 3);
  return {
    any: list.length > 0,
    todayMs: sum(today), weekMs: sum(week), days,
    weekSessions: week.length,
    played, stories, favourites, practise: practise.slice(0, 6), strong,
    storiesFinished: month.filter((x) => x.kind === 'story' && x.fin).length,
    readMs: sum(month.filter((x) => x.kind === 'story')),
    last: list[0]?.start || null,
  };
}

/** Learn & Play profiles we can't place yet (made in the children's app without picking one of ours). */
export function unlinkedProfiles(s = getState()) {
  const out = new Map();
  (s.lpSessions || []).forEach((x) => {
    if (sessionChild(x, s)) return;
    const key = x.child || `name:${x.name}`;
    if (!out.has(key)) out.set(key, { key, name: x.name || 'A child', n: 0 });
    out.get(key).n += 1;
  });
  return [...out.values()];
}
