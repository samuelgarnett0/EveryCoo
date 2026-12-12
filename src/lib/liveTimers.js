// Running timers in the notification bar (Android): a sleep or a breastfeed that's being timed shows as an
// ongoing notification with a live clock, on the lock screen too, with buttons to stop it. The buttons open
// EveryCoo at everycoo://timer/<child>/<what>/<action> and the change is made here, like any other tap.
import { registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { isNative, ensurePermission } from './native.js';
import { getState, subscribe, switchChild } from './store.js';
import { fmtTime, fmtDur } from './format.js';
import { navigate } from './nav.js';
import { closeAllSheets } from '../ui/kit.jsx';
import { wakeUp, swapSleepKind } from '../screens/Sleep.jsx';
import { breastTap, openFeed } from '../screens/feedForms.jsx';

const Live = isNative ? registerPlugin('LiveTimer') : null;
const shown = new Map(); // tag → signature
let timer, asked = false;

export const liveTimersOn = (s = getState()) => s.settings.liveTimers !== false;

/** Every child's running timers, as notifications to show. Exported for tests. */
export function liveList(s = getState()) {
  if (!liveTimersOn(s)) return [];
  const kids = [{ baby: s.baby, sleeps: s.sleeps, timers: s.timers }, ...Object.values(s.profiles || {})];
  const out = [];
  kids.forEach((k) => {
    const cid = k.baby?.id;
    if (!cid) return;
    const name = k.baby.name || 'Baby';
    const base = `everycoo://timer/${encodeURIComponent(cid)}`;
    const sl = (k.sleeps || []).find((x) => !x.end);
    if (sl) {
      const night = sl.kind === 'night';
      out.push({
        tag: `${cid}:sleep`, color: night ? '#7c5cff' : '#14b8a6',
        title: `${name} is asleep ${night ? '🌙' : '💤'}`,
        text: `${night ? 'Night sleep' : 'Nap'} since ${fmtTime(sl.start)}`,
        since: sl.start, url: `${base}/sleep/open`,
        actions: [
          { label: '☀️ Woke up', url: `${base}/sleep/wake` },
          { label: night ? '💤 Make it a nap' : '🌙 Make it night', url: `${base}/sleep/swap` },
        ],
      });
    }
    const b = k.timers?.breast;
    if (b && b.startedAt) {
      const done = (b.accL || 0) + (b.accR || 0);
      const running = b.side && b.segStart;
      const sideName = (x) => (x === 'L' ? 'left' : 'right');
      out.push({
        tag: `${cid}:breast`, color: '#ec4899',
        title: running ? `${name} feeding · ${sideName(b.side)} 🤱` : `${name}'s feed is paused`,
        text: running ? `Started ${fmtTime(b.startedAt)}` : `${fmtDur(done)} so far · started ${fmtTime(b.startedAt)}`,
        since: running ? b.segStart - done : 0, url: `${base}/breast/open`,
        actions: running
          ? [
            { label: `Switch to ${sideName(b.side === 'L' ? 'R' : 'L')}`, url: `${base}/breast/${b.side === 'L' ? 'R' : 'L'}` },
            { label: 'Pause', url: `${base}/breast/${b.side}` },
            { label: 'Finish', url: `${base}/breast/open` },
          ]
          : [
            { label: 'Left', url: `${base}/breast/L` },
            { label: 'Right', url: `${base}/breast/R` },
            { label: 'Finish', url: `${base}/breast/open` },
          ],
      });
    }
  });
  return out;
}

function push() {
  if (!Live) return;
  const want = liveList();
  if (want.length && !asked) { asked = true; ensurePermission().then((ok) => { if (ok) { shown.clear(); push(); } }); }
  const tags = new Set(want.map((n) => n.tag));
  shown.forEach((_, tag) => { if (!tags.has(tag)) { shown.delete(tag); Live.hide({ tag, id: 7100 }).catch(() => {}); } });
  want.forEach((n) => {
    const sig = JSON.stringify(n);
    if (shown.get(n.tag) === sig) return;
    shown.set(n.tag, sig);
    Live.show({ ...n, id: 7100 }).catch((e) => console.warn('timer notification failed', e));
  });
}

/** What a notification button does. Exported so it can be tested in the browser. */
export function handleTimerUrl(url) {
  const m = /^everycoo:\/\/timer\/([^/]+)\/(sleep|breast)\/(\w+)/.exec(url || '');
  if (!m || !getState().onboarded) return false;
  const [, rawId, what, action] = m;
  const cid = decodeURIComponent(rawId);
  const s = getState();
  if (cid !== s.baby.id) { if (!s.profiles?.[cid]) return false; switchChild(cid); }
  if (what === 'sleep') {
    const open = getState().sleeps.find((x) => !x.end);
    if (action === 'wake' && open) wakeUp();
    else if (action === 'swap' && open) swapSleepKind(open);
    closeAllSheets();
    navigate(action === 'open' ? 'sleep' : 'today');
  } else if (action === 'L' || action === 'R') {
    breastTap(action);
  } else {
    closeAllSheets();
    navigate('today');
    setTimeout(() => openFeed('breast'), 380);
  }
  return true;
}

/** Call once at start-up. */
export function initLiveTimers() {
  if (!isNative) return;
  subscribe(() => { clearTimeout(timer); timer = setTimeout(push, 400); });
  setTimeout(push, 1200);
  CapApp.getLaunchUrl().then((r) => r?.url && setTimeout(() => handleTimerUrl(r.url), 700)).catch(() => {});
  CapApp.addListener('appUrlOpen', (e) => handleTimerUrl(e.url));
}
