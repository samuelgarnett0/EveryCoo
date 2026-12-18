// Home-screen widgets (Android). The app pushes the buttons, colours and a little status line to the
// native WidgetBridge plugin; tapping a widget button opens EveryCoo at everycoo://quick/<id>, which we
// run here exactly like the Quick log button of the same name.
import { registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { isNative } from './native.js';
import { getState, subscribe } from './store.js';
import { GLOWS, resolveTheme } from './themes.js';
import { fmtTime, fmtVol } from './format.js';
import { predictFeeds, predictSleep, medStatus } from './stats.js';
import { isWee, isPoo } from './nappyAlerts.js';
import { navigate } from './nav.js';
import { closeAllSheets } from '../ui/kit.jsx';
import { isPro, isFreeQuick } from './pro.js';
import { openPro } from '../ui/pro.jsx';
import { openWidgetLook } from '../screens/WidgetLook.jsx';
import { logFromLink, initVoiceLog } from './voiceLog.js';
import { lookOf } from './look.jsx';
import { widgetPalette, iconNameFor, widgetArtFiles, artSaved } from './widgetArt.js';

const Bridge = isNative ? registerPlugin('WidgetBridge') : null;

/** The buttons a widget shows: its own pick, or the Quick log order. */
export function widgetIds(s, cat) {
  const own = s.settings.widgetMatchQuick === false ? s.settings.widgetActions || [] : null;
  return (own && own.length ? own : s.quick).filter((k) => cat[k]);
}

const FEED_WORD = { breast: 'Breastfeed', bottle: 'Bottle', pump: 'Pumped', solids: 'Solids' };
const dayTime = (t, now = Date.now()) => {
  const d = new Date(t), today = new Date(now).setHours(0, 0, 0, 0);
  if (t >= today) return fmtTime(t);
  if (t >= today - 864e5) return `${fmtTime(t)} yesterday`;
  return `${fmtTime(t)} ${d.toLocaleDateString('en-GB', { weekday: 'short' })}`;
};

/** The key cards for the home screen: absolute times, so they stay right while the app is closed. */
export function widgetCards(s, now = Date.now()) {
  const cards = {};
  const feed = s.feeds.filter((f) => f.type !== 'pump' && f.start <= now)[0];
  const pf = predictFeeds(s.feeds, now);
  cards.feed = {
    emoji: '🍼', title: feed ? `Last feed · ${FEED_WORD[feed.type] || 'Feed'}${feed.amount ? ` ${fmtVol(feed.amount)}` : ''}` : 'Feeds',
    big: feed ? dayTime(feed.start, now) : 'No feeds yet',
    sub: pf?.next ? `Next likely around ${fmtTime(pf.next.t)}` : pf?.dueAt ? `Next likely around ${fmtTime(pf.dueAt)}` : '',
    icon: 'bottle', action: 'bottle', actionEmoji: '🍼', actionLabel: 'Log', page: 'feed',
  };
  try {
    const p = predictSleep(s.sleeps, s.baby.birth, now, s.baby.naps);
    if (p.asleep) cards.sleep = { emoji: '💤', icon: 'nap', title: `Asleep since`, big: dayTime(p.current.start, now), sub: p.wakeAt ? `Likely awake around ${fmtTime(p.wakeAt)}` : '', action: 'sleep', actionEmoji: '☀️', actionLabel: 'Woke', page: 'sleep' };
    else cards.sleep = { emoji: '☀️', icon: 'awake', title: 'Awake since', big: p.awakeSince ? dayTime(p.awakeSince, now) : 'No sleeps yet', sub: p.nextNap ? `Next nap around ${fmtTime(p.nextNap)}` : p.bedtime ? `Bedtime around ${fmtTime(p.bedtime)}` : '', action: 'sleep', actionEmoji: '💤', actionLabel: 'Sleep', page: 'sleep' };
  } catch { cards.sleep = { emoji: '💤', icon: 'nap', title: 'Sleep', big: '--:--', sub: '', action: 'sleep', page: 'sleep' }; }
  const nap = s.nappies.filter((n) => n.t <= now);
  const wee = nap.find(isWee), poo = nap.find(isPoo);
  cards.nappy = {
    emoji: '🧷', icon: 'nappy', title: 'Last nappy', big: nap[0] ? dayTime(nap[0].t, now) : 'No nappies yet',
    sub: [wee && `Wee ${dayTime(wee.t, now)}`, poo && `Poo ${dayTime(poo.t, now)}`].filter(Boolean).join(' · '),
    action: 'nappy', actionEmoji: '🧷', actionLabel: 'Log', page: 'nappy',
  };
  // medicine: the one given most recently (in the last two days)
  const meds = (s.meds || []).filter((m) => !m.deleted && !m.stopped);
  const recent = meds.map((m) => ({ m, st: medStatus(m, s.meds, s.doses, now) })).filter((x) => x.st.last && x.st.last.t > now - 2 * 864e5).sort((a, b) => b.st.last.t - a.st.last.t)[0];
  if (recent) {
    const { m, st } = recent;
    cards.meds = { emoji: '💊', icon: 'medicine', title: `${m.name} · last ${dayTime(st.last.t, now)}`, big: st.safeNow ? 'Can be given' : `From ${dayTime(st.nextAllowed, now)}`, sub: st.max24 ? `${st.in24} of ${st.max24} in 24 hours` : '', action: 'meds', actionEmoji: '💊', actionLabel: 'Dose', page: 'health' };
  } else cards.meds = { emoji: '💊', icon: 'medicine', title: 'Medicine', big: 'No recent doses', sub: 'Doses from the last two days show here', action: 'meds', actionEmoji: '💊', actionLabel: 'Dose', page: 'health' };
  for (const c of Object.values(cards)) c.actionIcon = iconNameFor(c.actionEmoji);
  return cards;
}

export function widgetData(s, cat) {
  const g = GLOWS[s.settings.glow] || GLOWS.coo;
  const act = (k) => widgetAct(cat, k);
  const lastFeed = s.feeds.find((f) => f.type !== 'pump');
  const lastNappy = s.nappies[0];
  const sleep = s.sleeps[0];
  const bits = [];
  if (lastFeed) bits.push(`Fed ${fmtTime(lastFeed.end || lastFeed.start)}`);
  if (lastNappy) bits.push(`Nappy ${fmtTime(lastNappy.t)}`);
  if (sleep) bits.push(sleep.end ? `Up ${fmtTime(sleep.end)}` : `Asleep since ${fmtTime(sleep.start)}`);
  if (s.timers?.tv) bits.push(`TV on since ${fmtTime(s.timers.tv.start)}`);
  return {
    actions: widgetIds(s, cat).slice(0, 20).map(act),
    cards: widgetCards(s),
    blobs: g.blobs,
    accent: g.accent,
    dark: resolveTheme(s.settings.theme) === 'dark',
    glow: s.settings.glowIntensity ?? 1,
    alpha: s.settings.widgetAlpha || 'glass',
    title: s.baby.name || 'EveryCoo',
    sub: bits.join('  ·  ') || 'Tap a button to log',
    // the hand-drawn look: follows the app's look and day/night unless a widget has its own (long-press)
    look: lookOf(s.settings),
    theme: s.settings.theme === 'system' ? 'system' : resolveTheme(s.settings.theme),
    pal: widgetPalette(g.accent),
    drawnAlpha: s.settings.widgetAlpha === 'clear' ? 'clear' : s.settings.widgetAlpha === 'glass' ? 'glass' : 'solid',
    perWidget: s.settings.widgetLooks || {},
    titleArt: s.baby.name || '',
  };
}

const widgetAct = (cat, k) => {
  const emoji = typeof cat[k].icon === 'string' ? cat[k].icon : cat[k].emoji || '💊';
  return { id: k, emoji, icon: iconNameFor(emoji) || (k === 'meds' ? 'medicine' : ''), label: cat[k].label };
};

let last = '';
let timer;
function push(getCatalog) {
  if (!Bridge) return;
  const s = getState();
  if (!s.onboarded) return;
  let data = widgetData(s, getCatalog(s));
  // Free: the small widget works with the first 4 Quick log buttons in the standard look;
  // the large one becomes a "Get Pro" button that explains Pro in the app.
  if (!isPro(s)) {
    const cat = getCatalog(s);
    const g = GLOWS.coo;
    data = { ...data, actions: s.quick.filter((k) => cat[k] && isFreeQuick(k)).slice(0, 4).map((k) => widgetAct(cat, k)),
      blobs: g.blobs, accent: g.accent, glow: 1, alpha: 'glass', drawnAlpha: 'solid', pal: widgetPalette(g.accent) };
    data.locked = { ...data, actions: [{ id: 'pro', emoji: '⭐', icon: 'star', label: 'Get Pro' }], title: 'This widget is part of Pro', sub: 'Tap to see what Pro includes' };
    data.cardsLocked = true; delete data.cards;
  }
  const json = JSON.stringify(data);
  if (json === last) return;
  last = json;
  const icons = [...data.actions, ...(data.locked?.actions || [])].map((a) => a.icon)
    .concat(Object.values(data.cards || {}).flatMap((c) => [c.icon, c.actionIcon]), ['star', 'coo', 'nap', 'awake']);
  const glow = isPro(s) ? s.settings.glow || 'coo' : 'coo';
  widgetArtFiles({ accent: data.accent, glow, icons, title: data.titleArt, pal: data.pal })
    .then((art) => art && Bridge.saveArt({ files: art.files }).then(() => artSaved(art.key)))
    .catch((e) => console.warn('widget art failed', e))
    .then(() => Bridge.update({ data: json }))
    .catch((e) => console.warn('widget update failed', e));
}

/** Pushes again straight away (after a widget's own look changes). */
export function refreshWidgets() { last = ''; if (pushNow) pushNow(); }
let pushNow = null;

function handle(url, getCatalog) {
  const w = /^everycoo:\/\/widget\/(\d+)/.exec(url || '');
  if (w) { closeAllSheets(); setTimeout(() => openWidgetLook(Number(w[1])), 380); return; }
  const m = /^everycoo:\/\/(quick|open|log)\/([^?#]+)(?:\?([^#]*))?/.exec(url || '');
  if (!m || !getState().onboarded) return;
  const id = decodeURIComponent(m[2]);
  // voice (Google Assistant) and app shortcuts: log straight away, with Undo
  if (m[1] === 'log') {
    const params = Object.fromEntries(new URLSearchParams(m[3] || ''));
    closeAllSheets(); navigate('today');
    setTimeout(() => logFromLink(id, params), 420);
    return;
  }
  closeAllSheets();
  navigate(m[1] === 'open' ? id : 'today');
  if (m[1] === 'quick' && id === 'pro') { setTimeout(() => openPro('Home-screen widgets'), 380); return; }
  if (m[1] === 'quick') setTimeout(() => getCatalog(getState())[id]?.run(), 380);
}

/** Call once at start-up with the quick-action catalogue. */
export function initWidgets(getCatalog) {
  // in a browser, #link=everycoo://… runs a link the same way (for trying the voice and shortcut links)
  if (!isNative) {
    const run = () => { const h = decodeURIComponent(location.hash || ''); if (h.startsWith('#link=')) { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => handle(h.slice(6), getCatalog), 800); } };
    run(); window.addEventListener('hashchange', run);
    return;
  }
  initVoiceLog();
  pushNow = () => push(getCatalog);
  subscribe(() => { clearTimeout(timer); timer = setTimeout(() => push(getCatalog), 1200); });
  setTimeout(() => push(getCatalog), 1500);
  CapApp.addListener('appStateChange', ({ isActive }) => { if (!isActive) { clearTimeout(timer); push(getCatalog); } });
  CapApp.getLaunchUrl().then((r) => r?.url && setTimeout(() => handle(r.url, getCatalog), 600)).catch(() => {});
  CapApp.addListener('appUrlOpen', (e) => handle(e.url, getCatalog));
}

/** For Settings: how many widgets are on the home screen. */
export async function widgetCount() {
  if (!Bridge) return 0;
  try { return (await Bridge.count()).count || 0; } catch { return 0; }
}
