import { Fragment } from 'preact';
import { syncLook, Leaves, useDark } from './lib/look.jsx';
import { SeasonHost } from './lib/seasons.jsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { App as CapApp } from '@capacitor/app';
import { useStore, getState } from './lib/store.js';
import { applyTheme } from './lib/themes.js';
import { lookSettings, motionFor } from './lib/pro.js';
import { applyLooks } from './lib/emojiTint.js';
import { applyMotion, haptic, isNative, learnPlayOn } from './lib/native.js';
import { SheetHost, closeSheet, hasOpenSheet } from './ui/kit.jsx';
import { Icon } from './ui/icons.jsx';
import { UpdatePrompt } from './ui/UpdatePrompt.jsx';
import { TodayScreen, quickCatalog } from './screens/Today.jsx';
import { initWidgets } from './lib/widget.js';
import { initLiveTimers } from './lib/liveTimers.js';
import { initAppLock, useLocked, unlock } from './lib/appLock.js';
import { Logo } from './ui/Logo.jsx';
import { FeedScreen } from './screens/Feed.jsx';
import { SleepScreen } from './screens/Sleep.jsx';
import { HealthScreen } from './screens/Health.jsx';
import { MilestonesScreen } from './screens/Milestones.jsx';
import { NappyScreen } from './screens/Nappy.jsx';
import { Onboarding } from './screens/Settings.jsx';
import { openChildren, Avatar, useChildSwipe } from './screens/Children.jsx';
import { fmtAge } from './lib/format.js';
import { MoreScreen, GrowthScreen, AllergyScreen, PAGES, barOrder, todayIsRing } from './screens/More.jsx';
import { setNavigator, runBack } from './lib/nav.js';
import { SleepModeHost } from './screens/SleepMode.jsx';
import { MomentViewerHost } from './screens/Moments.jsx';
import { EmergencyHost } from './screens/Emergency.jsx';
import { PullRefresh } from './ui/PullRefresh.jsx';
import { fitCols } from './lib/cols.js';
import { ActivitiesScreen, BooksScreen, TvScreen, BathsScreen } from './screens/Activities.jsx';
import { LearnPlayScreen } from './screens/LearnPlay.jsx';
import { ChoresScreen } from './screens/Chores.jsx';
import { OccasionsScreen } from './screens/Occasions.jsx';
import { SchoolScreen } from './screens/School.jsx';
import { PottyScreen } from './screens/Potty.jsx';
import { TeethScreen } from './screens/Teeth.jsx';
import { scheduleOccasionReminders } from './lib/occasions.js';
import { syncTesterReminders } from './lib/testers.js';
import { GrowingScreen, FamilyLifeScreen } from './screens/Groups.jsx';
import { PageTip, WelcomeHost } from './ui/Tips.jsx';
import './lib/supplies.jsx'; // nappy changes count down nappies and wipes

const SCREENS = {
  today: TodayScreen, feed: FeedScreen, sleep: SleepScreen, nappy: NappyScreen, health: HealthScreen,
  milestones: MilestonesScreen, growth: GrowthScreen, allergy: AllergyScreen, activities: ActivitiesScreen, occasions: OccasionsScreen, school: SchoolScreen, potty: PottyScreen, teeth: TeethScreen, play: LearnPlayScreen, ...(learnPlayOn ? { chores: ChoresScreen } : {}), books: BooksScreen, tv: TvScreen, baths: BathsScreen, growing: GrowingScreen, family: FamilyLifeScreen, more: MoreScreen,
};
const TODAY = { id: 'today', label: 'Today', icon: 'today' };
const MORE = { id: 'more', label: 'More', icon: 'more' };
const tabsFor = (order) => order.map((id) => (id === 'today' ? TODAY : id === 'more' ? MORE : PAGES.find((p) => p.id === id))).filter(Boolean);

function Glow() {
  return (
    <div class="ambient" aria-hidden="true">
      <span class="blob b1" /><span class="blob b2" /><span class="blob b3" /><span class="blob b4" />
      <div class="grain" />
    </div>
  );
}

// The highlight behind the selected tab. Moves between tabs with a little squash; with the round Today
// button it melts out of the circle as a bubble and stretches into place (and back in when you return).
function TabBar({ tab, setTab, tabs, ring }) {
  const ref = useRef();
  const indRef = useRef();
  const last = useRef(null);
  const active = tabs.some((t) => t.id === tab) ? tab : 'more';
  useLayoutEffect(() => {
    const place = (animate) => {
      const nav = ref.current, ind = indRef.current;
      if (!nav || !ind) return;
      let i = tabs.findIndex((t) => t.id === active);
      if (i < 0) i = tabs.length - 1;
      const el = nav.querySelectorAll('.tab')[i];
      if (!el) return;
      const toRing = ring && active === 'today';
      const h = ind.offsetHeight || 48;
      const ringBtn = nav.querySelector('.tab.ring .ring-btn');
      let bubble = null;
      if (ringBtn) {
        const nb = nav.getBoundingClientRect(), rb = ringBtn.getBoundingClientRect();
        const cx = rb.left + rb.width / 2 - nb.left - nav.clientLeft;
        bubble = { x: cx - h / 2, y: rb.top + rb.height / 2 - (nb.top + nav.clientTop + ind.offsetTop + h / 2), w: h };
      }
      const to = toRing && bubble ? { x: bubble.x, y: bubble.y, w: bubble.w, r: h / 2, o: 0, ring: true } : { x: el.offsetLeft, y: 0, w: el.offsetWidth, r: 24, o: 1, ring: false };
      const from = last.current;
      last.current = to;
      const css = (f, sx = 1, sy = 1) => ({ transform: `translate(${f.x}px, ${f.y}px) scale(${sx}, ${sy})`, width: `${f.w}px`, borderRadius: `${f.r}px`, opacity: f.o });
      Object.assign(ind.style, css(to));
      const still = !animate || !from || matchMedia('(prefers-reduced-motion: reduce)').matches || (from.x === to.x && from.w === to.w && from.ring === to.ring);
      ind.getAnimations?.().forEach((a) => a.cancel());
      if (still || !ind.animate) return;
      if (!from.ring && !to.ring) {
        // tab to tab: slide with a soft squash in the middle
        const mid = { ...to, x: (from.x + to.x) / 2, w: (from.w + to.w) / 2 };
        ind.animate([css(from), { ...css(mid, 1.08, 0.88), offset: 0.35 }, css(to)], { duration: 560, easing: 'cubic-bezier(.3, 1.25, .45, 1)' });
      } else if (from.ring && !to.ring && bubble) {
        // out of the round button: a bubble drops from the circle and stretches into the tab
        const b = { ...from, o: 1 };
        ind.animate([{ ...css(from, 0.7, 0.7), opacity: 0 }, { ...css(b, 0.92, 0.92), offset: 0.18 }, { ...css({ ...to, w: Math.max(h, to.w * 0.8) }, 1.04, 0.94), offset: 0.62 }, css(to)], { duration: 620, easing: 'cubic-bezier(.25, 1, .4, 1)' });
      } else if (!from.ring && to.ring && bubble) {
        // back into the round button: the highlight rounds up, slides over and sinks into the circle
        const b = { ...to, o: 1 };
        ind.animate([css(from), { ...css({ ...from, w: Math.max(h, from.w * 0.8) }, 1.04, 0.94), offset: 0.3 }, { ...css(b, 0.92, 0.92), offset: 0.78 }, { ...css(to, 0.7, 0.7), opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.3, .9, .4, 1)' });
      }
    };
    place(true);
    const onResize = () => { last.current = null; place(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [active, tabs.map((t) => t.id).join(), ring]);
  return (
    <nav class={`tabbar glass-strong ${ring ? 'has-ring' : ''}`} ref={ref}>
      <span class="tab-ind" ref={indRef} />
      {tabs.map((t) => (
        <button key={t.id} class={`tab ${active === t.id ? 'on' : ''} ${ring && t.id === 'today' ? 'ring' : ''}`} onClick={() => { if (t.id !== tab) { haptic('light'); setTab(t.id); } else document.querySelector('.scroller')?.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          {ring && t.id === 'today' ? <i class="ring-btn"><Icon name={t.icon} size={28} line /></i> : <Icon name={t.icon} size={23} line />}
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** Covers everything while the app is locked, and asks the phone to check it's you. */
function LockScreen() {
  const locked = useLocked();
  const [busy, setBusy] = useState(false);
  const go = async () => { if (busy) return; setBusy(true); await unlock(); setBusy(false); };
  useEffect(() => { if (locked && document.visibilityState === 'visible') go(); }, [locked]);
  useEffect(() => {
    const v = () => { if (locked && document.visibilityState === 'visible') go(); };
    document.addEventListener('visibilitychange', v);
    return () => document.removeEventListener('visibilitychange', v);
  }, [locked, busy]);
  if (!locked) return null;
  return (
    <div class="lock-screen" role="dialog" aria-label="EveryCoo is locked">
      <Logo size={88} />
      <h2>EveryCoo is locked</h2>
      <p class="muted small">Use your fingerprint, face or screen lock to open it.</p>
      <button type="button" class="btn btn-primary" onClick={go} disabled={busy}>🔓 Unlock</button>
    </div>
  );
}

export function App() {
  const settings = useStore((s) => s.settings);
  const onboarded = useStore((s) => s.onboarded);
  const childId = useStore((s) => s.baby.id);
  const barIds = useStore((s) => barOrder(s).join());
  const ring = useStore((s) => todayIsRing(s));
  const tabs = tabsFor(barIds.split(','));
  const [tab, setTab] = useState('today');
  const fromMore = useRef(false);
  const tabRef = useRef(tab); tabRef.current = tab;
  const [prev, setPrev] = useState(null);
  const scroller = useRef();

  const childGlow = useStore((s) => s.baby.glow);
  useEffect(() => { applyTheme(lookSettings(settings)); }, [childId, childGlow, settings.glow, settings.theme, settings.glass, settings.cards, settings.glowIntensity, settings.bgAnim, settings.bgTilt, settings.pro, settings.look]);
  // Pause the moving background while the app is in the background (saves battery).
  useEffect(() => {
    const v = () => { document.documentElement.dataset.hidden = document.hidden ? '1' : '0'; };
    document.addEventListener('visibilitychange', v); v();
    return () => document.removeEventListener('visibilitychange', v);
  }, []);
  // Just opened (or back from the background): ignore taps for a moment, so the touch that unlocked the
  // phone or opened the app can't land on a button underneath and log something by accident.
  useEffect(() => {
    let openedAt = Date.now();
    const GRACE = 800;
    const seen = () => { if (!document.hidden) openedAt = Date.now(); };
    const guard = (e) => { if (Date.now() - openedAt < GRACE) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } };
    document.addEventListener('visibilitychange', seen);
    window.addEventListener('click', guard, true);
    return () => { document.removeEventListener('visibilitychange', seen); window.removeEventListener('click', guard, true); };
  }, []);
  // Rest the decorations (drift, tilt glow, snow) when nobody has touched the phone for 30 seconds,
  // e.g. left open on the side during a feed. The first touch wakes them again.
  useEffect(() => {
    const root = document.documentElement;
    let t = 0;
    const idle = () => { root.dataset.idle = '1'; };
    const poke = () => {
      clearTimeout(t); t = setTimeout(idle, 30e3);
      if (root.dataset.idle === '1') { root.dataset.idle = '0'; window.dispatchEvent(new Event('everycoo:active')); }
    };
    const evs = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
    evs.forEach((e) => window.addEventListener(e, poke, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', poke);
    root.dataset.idle = '0'; poke();
    return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, poke, { capture: true })); document.removeEventListener('visibilitychange', poke); };
  }, []);
  // Freeze the background while scrolling (any scroller, sheets included) so the glass doesn't re-blur every frame.
  useEffect(() => {
    let t;
    const root = document.documentElement;
    const on = () => {
      if (root.dataset.scrolling !== '1') root.dataset.scrolling = '1';
      clearTimeout(t);
      t = setTimeout(() => { root.dataset.scrolling = '0'; }, 400);
    };
    // a finger on the glass freezes it straight away, so a swipe starts on a still background
    let down = false;
    const touch = () => { down = true; clearTimeout(t); if (root.dataset.scrolling !== '1') root.dataset.scrolling = '1'; };
    const lift = () => { down = false; on(); };
    const on2 = () => { if (!down) on(); };
    document.addEventListener('scroll', on2, { capture: true, passive: true });
    document.addEventListener('touchstart', touch, { capture: true, passive: true });
    document.addEventListener('touchend', lift, { capture: true, passive: true });
    document.addEventListener('touchcancel', lift, { capture: true, passive: true });
    return () => {
      clearTimeout(t);
      document.removeEventListener('scroll', on2, { capture: true });
      document.removeEventListener('touchstart', touch, { capture: true });
      document.removeEventListener('touchend', lift, { capture: true });
      document.removeEventListener('touchcancel', lift, { capture: true });
    };
  }, []);
  // Header hides while scrolling down and slides back in as soon as you scroll up.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    const root = document.documentElement;
    let last = el.scrollTop, acc = 0, raf = 0;
    const set = (k, v) => { if (root.dataset[k] !== v) root.dataset[k] = v; };
    const tick = () => {
      raf = 0;
      fitCols();
      const y = el.scrollTop;
      const dy = y - last; last = y;
      acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
      if (y < 140) set('topbar', '0');
      else if (acc > 12) set('topbar', '0');
      else if (acc < -14) set('topbar', '1');
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); cancelAnimationFrame(raf); set('topbar', '0'); };
  }, [onboarded]);
  // Follow the phone's day/night setting live when the theme is "System".
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!mq) return undefined;
    const on = () => applyTheme(lookSettings(getState().settings));
    mq.addEventListener?.('change', on);
    document.addEventListener('visibilitychange', on);
    return () => { mq.removeEventListener?.('change', on); document.removeEventListener('visibilitychange', on); };
  }, []);
  useEffect(() => { applyLooks(settings); }, [settings.logLooks, settings.look]);
  useEffect(() => { applyMotion(motionFor(settings)); }, [settings.motion, settings.pro, settings.proPlay]);
  // Tablets & unfolded phones: each column scrolls on its own ('split', default) or the page scrolls as one ('classic').
  useEffect(() => { document.documentElement.dataset.colscroll = settings.colScroll === 'classic' ? 'classic' : 'split'; fitCols(); }, [settings.colScroll]);
  useEffect(() => { initWidgets((s) => quickCatalog(s)); initLiveTimers(); initAppLock(); }, []);
  // Birthday / Christmas / Easter reminders: refresh once a day-ish and whenever the app opens.
  useEffect(() => {
    const go = () => { if (!document.hidden) { scheduleOccasionReminders(getState()); syncTesterReminders(); } };
    const t = setTimeout(go, 2500);
    document.addEventListener('visibilitychange', go);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', go); };
  }, []);

  const order = ['today', ...PAGES.map((p) => p.id), 'more'];
  const go = (id) => {
    if (!SCREENS[id]) return;
    fromMore.current = tabRef.current === 'more' && !tabs.some((t) => t.id === id);
    const from = order.indexOf(tabRef.current), to = order.indexOf(id);
    setPrev(to > from ? 'right' : 'left');
    setTab(id);
    scroller.current?.scrollTo({ top: 0 });
    requestAnimationFrame(() => requestAnimationFrame(fitCols)); setTimeout(fitCols, 450);
    document.documentElement.dataset.topbar = '0';
  };

  // Android back button: close sheet → back to More (if opened from there) → Today → exit
  setNavigator(go);
  useEffect(() => {
    if (!isNative) return;
    const h = CapApp.addListener('backButton', () => {
      if (hasOpenSheet()) closeSheet();
      else if (runBack()) { /* closed a full-screen layer */ }
      else if (fromMore.current) go('more');
      else if (tabRef.current !== 'today') go('today');
      else CapApp.exitApp();
    });
    return () => { h.then((x) => x.remove()); };
  }, []);

  const Active = SCREENS[tab] || TodayScreen;
  const drawn = syncLook(settings);
  return (
    <Fragment key={drawn ? 'drawn' : 'modern'}>
      <Glow />
      {drawn && <Leaves />}
      {drawn && <SeasonFxSlot />}
      {!onboarded ? <Onboarding /> : (
        <>
          <TopBar onTop={() => scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
          <PullRefresh scroller={scroller} />
          <main class="scroller" ref={scroller}>
            <div class={`page slide-${prev || 'none'}`} key={`${tab}-${childId}`}><Active go={go} /></div>
          </main>
          <TabBar tab={tab} setTab={go} tabs={tabs} ring={ring} />
        </>
      )}
      {onboarded && <UpdatePrompt />}
      {onboarded && <SleepModeHost />}
      {onboarded && <MomentViewerHost />}
      {onboarded && <EmergencyHost />}
      <SheetHost />
      {onboarded && <WelcomeHost />}
      {onboarded && <PageTip page={tab} />}
      {onboarded && <LockScreen />}
    </Fragment>
  );
}

// Compact header that slides in when scrolling back up: child, age and settings always within reach.
function TopBar({ onTop }) {
  const baby = useStore((s) => s.baby);
  const swipe = useChildSwipe();
  return (
    <div class="top-bar" aria-hidden="false">
      <div class="top-bar-pill">
        <button type="button" class="tb-kid" onClick={openChildren} {...swipe}>
          <Avatar child={baby} size={28} ring />
          <span class="tb-name">{baby.name || 'Little one'}</span>
          {baby.birth && <span class="tb-age">{fmtAge(baby.birth)}</span>}
        </button>
        <button type="button" class="tb-up" aria-label="Back to top" onClick={onTop}>↑</button>
      </div>
    </div>
  );
}

/** The season's leaves, tint and animation (hand-drawn look). */
function SeasonFxSlot() {
  const dark = useDark();
  return <SeasonHost dark={dark} />;
}
