import { matteFor, isDrawn, useDark } from '../lib/look.jsx';
import { useState, useEffect, useRef } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { onBack } from '../lib/nav.js';
import {
  useStore, setState, updateSettings, childList, updateCustom, resetAll, loadDemoData, hasDemo, clearDemoData, uid, quickDefaultFor, updateChild, getState,
} from '../lib/store.js';
import { GLOWS } from '../lib/themes.js';
import { haptic, isNative } from '../lib/native.js';
import { fmtAge, todayIso, toDisplayVol, fromDisplayVol } from '../lib/format.js';
import { isShared } from '../ui/who.jsx';
import { isStoreBuild, learnPlayOn } from '../lib/native.js';
import { tipPrefs, onTips, setTipsOn } from '../lib/tips.js';
import { Segmented, Field, Toggle, Btn, Card, SectionTitle, Stepper, openSheet, toast, confirmDelete, closeAllSheets, Chips } from '../ui/kit.jsx';
import { SEASONS, seasonFor } from '../lib/seasons.jsx';
import { Icon } from '../ui/icons.jsx';
import { openMedEditor } from './Health.jsx';
import { restoreMed } from './Meds.jsx';
import { openChangelog } from './Changelog.jsx';
import { NapControl, openSleepTraining } from './Sleep.jsx';
import { TESTING, testerReminders, syncTesterReminders } from '../lib/testers.js';
import { VERSION } from '../lib/changelog.js';
import { openChildren } from './Children.jsx';
import { ThickenerRow } from './Thickener.jsx';
import { openExport, BackupPanel } from './Export.jsx';

export const openBackup = () => openSheet(() => <BackupPanel />, { title: 'Backup & restore' });
import { openDockEditor, Row, dockIds, PAGES, visiblePages, MAX_DOCK } from './More.jsx';
import { applyStarter } from './HomeExtra.jsx';
import { navigate } from '../lib/nav.js';
import { ProRow, proGate, openPro, ProPill } from '../ui/pro.jsx';
import { Logo } from '../ui/Logo.jsx';
import { SUPPORT_EMAIL, feedbackLink, PRIVACY_URL, TERMS_URL } from '../lib/feedback.js';
import { isPro, useIsPro, PRO_PRICE } from '../lib/pro.js';
import { openAddFood } from './Solids.jsx';
import { FoodIcon } from '../ui/FoodIcon.jsx';
import { scheduleGrowthReminder } from './Growth.jsx';
import { FeaturePicker, FEATURES, featureOn, anyFeature } from './Activities.jsx';
import { quickCatalog } from './Today.jsx';
import { WidgetSettings } from './WidgetSettings.jsx';
import { lockPrefs, setLockPrefs, useLockPrefs, lockAvailable, askUnlock } from '../lib/appLock.js';
import { LogLooks } from './LogLooks.jsx';
import { checkNow } from '../ui/UpdatePrompt.jsx';
import { updatesSupported } from '../lib/updater.js';
import { METHODS, feedMethods, setFeedMethod } from '../lib/feedMethods.js';

const CARD_STYLES = [
  { value: 'raised', label: 'Raised' },
  { value: 'liquid', label: 'Liquid glass' },
  { value: 'frosted', label: 'Frosted glass' },
  { value: 'soft', label: 'Soft' },
  { value: 'solid', label: 'Solid' },
];

export function openSettings() {
  openSheet(({ close }) => <Settings close={close} />, { title: 'Settings' });
}

export function GlowPicker() {
  const s = useStore();
  const drawn = isDrawn();
  const kids = childList(s);
  const [who, setWho] = useState('all');
  const child = who === 'all' ? null : kids.find((k) => k.id === who);
  const glow = child ? child.glow || null : s.settings.glow;
  const pick = (id) => {
    haptic('medium');
    if (child) { updateChild(child.id, { glow: id }); if (child.id !== s.baby.id) toast(`${child.name || 'Their'} glow shows when you switch to them`); }
    else {
      // "Everyone" means everyone: a child's own glow would otherwise keep winning and it'd look like nothing changed
      const own = kids.filter((k) => k.glow);
      own.forEach((k) => updateChild(k.id, { glow: null }));
      updateSettings({ glow: id });
      if (own.length) toast(`Now everyone's glow · ${own.map((k) => k.name || 'baby').join(' and ')} had their own, so that's cleared`);
    }
  };
  return (
    <>
      {kids.length > 1 && (
        <div class="glow-who">
          <div class="chips">
            <button type="button" class={`chip ${who === 'all' ? 'on' : ''}`} onClick={() => setWho('all')}>Everyone</button>
            {kids.map((k) => <button type="button" key={k.id} class={`chip ${who === k.id ? 'on' : ''}`} onClick={() => setWho(k.id)}>{k.emoji || '👶'} {k.name || 'Baby'}{k.glow ? ' ✦' : ''}</button>)}
          </div>
          <p class="muted small">{child ? `Pick a glow just for ${child.name || 'them'}. It changes as you switch between children.` : 'The glow for everyone. Picking one here replaces any child\'s own glow (✦).'}</p>
        </div>
      )}
      <div class="glow-grid">
        {child && (
          <button type="button" class={`glow-opt pop-in ${!glow ? 'on' : ''}`} onClick={() => { haptic('light'); updateChild(child.id, { glow: null }); }}>
            <span class="glow-prev same">=</span>
            <span>Same as everyone</span>
          </button>
        )}
        {Object.entries(GLOWS).map(([id, g], i) => {
          const locked = g.reward && isStoreBuild && !(s.settings.rewards || {})[id];
          return (
          <button type="button" key={id} class={`glow-opt pop-in ${glow === id ? 'on' : ''} ${locked ? 'locked' : ''}`} style={{ '--d': `${i * 30}ms` }} onClick={() => (locked ? import('./Invite.jsx').then((m) => m.openInvite()) : pick(id))}>
            {drawn ? <DrawnSwatch g={g} /> : <span class="glow-prev" style={{ background: `radial-gradient(circle at 30% 30%, ${g.blobs[0]}, transparent 60%), radial-gradient(circle at 75% 40%, ${g.blobs[1]}, transparent 55%), radial-gradient(circle at 45% 85%, ${g.blobs[2]}, transparent 60%), #0d0a1a` }} />}
            <span>{locked ? '🔒 ' : g.reward ? '💛 ' : ''}{g.name}</span>
          </button>
          );
        })}
      </div>
    </>
  );
}

function ListEditor({ items, onChange, placeholder, format = (x) => x, parse = (x) => x }) {
  const [v, setV] = useState('');
  const add = () => {
    const p = parse(v.trim());
    if (!v.trim() || p == null || Number.isNaN(p)) return;
    onChange([...items, p]); setV('');
  };
  return (
    <div>
      <div class="chips">
        {items.map((it, i) => (
          <span class="chip on removable" key={`${it}${i}`}>{format(it)}<button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="remove">×</button></span>
        ))}
      </div>
      <div class="row gap">
        <input class="input" value={v} placeholder={placeholder} onInput={(e) => setV(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button type="button" class="mini-btn" onClick={add}>Add</button>
      </div>
    </div>
  );
}

function MilkColourEditor() {
  const colours = useStore((s) => s.custom.milkColours);
  const [label, setLabel] = useState('');
  const [hex, setHex] = useState('#f3e6c4');
  return (
    <div>
      <div class="chips">
        {colours.map((c) => (
          <span class="chip on removable" key={c.id}><i class="dot-col" style={{ background: c.hex }} />{c.label}
            <button type="button" onClick={() => updateCustom({ milkColours: colours.filter((x) => x.id !== c.id) })}>×</button>
          </span>
        ))}
      </div>
      <div class="row gap">
        <input type="color" class="color-input" value={hex} onInput={(e) => setHex(e.currentTarget.value)} />
        <input class="input" placeholder="Colour name" value={label} onInput={(e) => setLabel(e.currentTarget.value)} />
        <button type="button" class="mini-btn" onClick={() => { if (!label.trim()) return; updateCustom({ milkColours: [...colours, { id: uid(), label: label.trim(), hex, note: 'Custom colour' }] }); setLabel(''); }}>Add</button>
      </div>
    </div>
  );
}

/** The big Trackers button at the top of More and Settings. */
export function TrackersHero() {
  const s = useStore();
  const extras = FEATURES.filter((f) => featureOn(s, f.id));
  return (
    <button type="button" class="settings-hero glass" onClick={() => { haptic('light'); openTrackers(); }}>
      <span class="sh-top"><span class="sh-ico">🧩</span><span class="sh-text"><b>Categories</b><small>Open any category or change its settings: feeding, sleep, nappies, health, growth{extras.length ? ` and ${extras.length} extra${extras.length === 1 ? '' : 's'}` : ' and the extras'}</small></span><Icon name="chevron" size={20} /></span>
      <span class="sh-emojis">{['🍼', '💤', '🧷', '💊', '📏', '🛡️', '⭐', ...extras.map((f) => f.emoji)].map((e) => <i key={e}>{e}</i>)}</span>
    </button>
  );
}

const sub = (title, Comp) => () => openSheet(({ close }) => <Comp close={close} />, { title });

function Settings({ close }) {
  const s = useStore();
  const st = s.settings;
  const units = `${st.units === 'oz' ? 'fl oz' : 'ml'} · °${st.temp} · ${st.clock === '12' ? '12' : '24'} hour`;
  return (
    <div class="form settings">
      <Card class="more-list">
        <Row ico="🔔" title="Reminders" sub="Medicines, stock, feeds, growth – all in one place" onClick={sub('Reminders', ReminderSettings)} />
        <Row ico="📏" title="Units & time" sub={units} onClick={sub('Units & time', UnitSettings)} />
        <Row ico="👪" title="You & your children" sub={`${childList(s).length} child${childList(s).length === 1 ? '' : 'ren'} · your name · daily check-in · tips`} onClick={sub('You & your children', YouSettings)} />
        <Row ico="🔐" title="App lock" sub={!isNative ? 'In the Android app' : lockPrefs().on ? 'On · fingerprint, face or screen lock' : 'Off · anyone with your unlocked phone can open it'} onClick={sub('App lock', LockSettings)} />
        <Row ico="💾" title="Backup & restore" sub={s.settings.lastBackup ? `Last backup ${new Date(s.settings.lastBackup).toLocaleDateString()}` : 'Not backed up yet – keep a copy safe'} onClick={openBackup} />
        <Row ico="📤" title="Data" sub="Export, share, import from other apps, start again" onClick={sub('Data', DataSettings)} />
        {isStoreBuild && <Row ico="⭐" title="EveryCoo Pro" sub={isPro(s) ? 'Unlocked · restore or redeem a code' : `${PRO_PRICE} once · restore a purchase · redeem a promo code`} onClick={() => openPro()} />}
      </Card>
      <Card class="more-list">
        <Row ico="💬" title="Send feedback or report a problem" sub={`Opens an email to ${SUPPORT_EMAIL}`} onClick={() => { window.location.href = feedbackLink(); }} />
        <Row ico="🔒" title="Privacy policy" sub="Everything you log stays on your phone" onClick={() => { if (isNative) window.location.href = PRIVACY_URL; else window.open(PRIVACY_URL, '_blank', 'noopener'); }} />
        <Row ico="📄" title="Terms of use" sub="The rules for using EveryCoo and Pro" onClick={() => { if (isNative) window.location.href = TERMS_URL; else window.open(TERMS_URL, '_blank', 'noopener'); }} />
      </Card>
      <p class="muted small center disclaimer settings-help"><b>EveryCoo is a personal tracker only – it isn't medical advice.</b> If you're worried about your child, contact your GP, health visitor or NHS 111. In an emergency, call 999.</p>
      <p class="muted small center disclaimer">Category settings (feeding, sleep, medicines and more) live in More → Customise categories. Colours, glow and the bottom bar are in More → Customise.</p>
      <p class="muted small center disclaimer">EveryCoo estimates are averages from your own logs, not medical advice. Always follow medicine labels and professional guidance.</p>
    </div>
  );
}

export function openCustomise() {
  openSheet(({ close }) => <Customise close={close} />, { title: 'Customise' });
}

/** The Hand-drawn style's theme swatch: a flat paper disc in the theme colour with a little leaf. */
function DrawnSwatch({ g }) {
  const dark = useDark();
  const m = matteFor(g.accent, dark);
  const paper = dark ? `color-mix(in srgb, ${g.accent} 10%, #2c221c)` : `color-mix(in srgb, ${g.accent} 14%, #f7f1e8)`;
  return (
    <span class="glow-prev drawn" style={{ '--sw-paper': paper, '--sw-fill': m.fill, '--sw-line': `color-mix(in srgb, ${g.accent} 45%, transparent)` }}>
      <svg viewBox="0 0 40 40" aria-hidden="true" fill={m.fill} stroke={dark ? '#cdbdae' : '#5b4338'} stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13 33Q19 22 26 10" fill="none" />
        <path d="M17 26C11.5 25.5 8.5 21.5 9.5 17C14 17.5 16.8 21 17 26z" />
        <path d="M20.6 19.5C24.5 17 29 17.3 31.5 20.5C27.8 23.5 23.4 23 20.6 19.5z" />
        <path d="M25.6 11C23.8 7.2 25 3.8 28 2.6C30 6 29 9 25.6 11z" />
      </svg>
    </span>
  );
}

/** Hand-drawn (the default) or Modern (the glow and glass). Free for everyone. */
export function StylePicker({ hint = true }) {
  const look = useStore((s) => (s.settings.look === 'modern' ? 'modern' : 'drawn'));
  return (
    <Field label="Style" hint={hint ? (look === 'drawn' ? 'Hand-drawn icons, paper and leaves, soft and dim at night.' : 'Glowing colours and frosted glass.') : null}>
      <Segmented options={[{ value: 'drawn', label: 'Hand-drawn' }, { value: 'modern', label: 'Modern' }]} value={look} onChange={(v) => updateSettings({ look: v })} />
    </Field>
  );
}

/** Seasonal leaves, their little animations and the birthday look (hand-drawn only). Free. */
function SeasonPicker() {
  const st = useStore((s) => s.settings);
  if (st.look === 'modern') return null;
  const pick = st.seasonLeaves || 'auto';
  const mode = pick === 'auto' || pick === 'classic' ? pick : 'pick';
  const now = seasonFor(st, getState().baby.birth);
  return (
    <>
      <Field label="Seasonal leaves" hint={mode === 'auto' ? `Leaves and a hint of colour change with the seasons, Valentine's and birthdays${now ? ` (now: ${SEASONS.find((x) => x.id === now)?.label})` : ''}.` : null}>
        <Segmented options={[{ value: 'auto', label: 'Automatic' }, { value: 'classic', label: 'Always classic' }, { value: 'pick', label: 'Pick one' }]} value={mode}
          onChange={(v) => updateSettings({ seasonLeaves: v === 'pick' ? (SEASONS.some((x) => x.id === pick) ? pick : 'winter') : v })} />
      </Field>
      {mode === 'pick' && <Chips options={SEASONS.map((x) => ({ value: x.id, label: x.label }))} value={pick} onChange={(v) => updateSettings({ seasonLeaves: v })} />}
      {mode !== 'classic' && <>
        <Toggle label="Little animations" sub="Snow, petals, leaves and hearts drifting behind the cards. Fewer and dimmer at night" value={st.seasonFx !== false} onChange={(v) => updateSettings({ seasonFx: v })} />
        {mode === 'auto' && <Toggle label="Birthday look" sub="Ribbons, balloons and a little confetti on each child's birthday" value={st.birthdayLook !== false} onChange={(v) => updateSettings({ birthdayLook: v })} />}
      </>}
    </>
  );
}

/** Everything about how the app looks and feels, in one place. */
function Customise() {
  const pro = useIsPro();
  return (
    <div class="form">
      <Card><StylePicker /><SeasonPicker /></Card>
      <LookSettings />
      <Card class="more-list">
        <Row ico="🧭" title="Bottom bar" sub="Pick the pages that sit one tap away" pro={!pro} onClick={proGate('Customising the bottom bar', openDockEditor)} />
        <Row ico="🎨" title="Log colours & icons" sub="The colour edge and icon for each kind of log in your history" pro={!pro} onClick={proGate('Log colours & icons', sub('Log colours & icons', LogLooks))} />
        <Row ico="📱" title="Home-screen widgets" sub={pro ? 'Buttons, look and see-through' : 'Small widget free · big widget with Pro'} onClick={sub('Home-screen widgets', WidgetSettings)} />
        <Row ico="🏠" title="Today screen" sub="Press and hold a card on Today to move, resize or hide it" pro={!pro} onClick={proGate('Arranging the Today screen', () => { closeAllSheets(); setTimeout(() => navigate('today'), 200); })} />
      </Card>
    </div>
  );
}

function YouSettings() {
  const s = useStore();
  const st = s.settings;
  return (
    <div class="form">
      <Card>
        <Field label="Your name"><input class="input" value={st.parentName} placeholder="So EveryCoo can say hello" onInput={(e) => updateSettings({ parentName: e.currentTarget.value })} /></Field>
        <Field label="Show who logged it" hint={`A little name above the time on entries someone else logged. ${(st.loggedBy || 'auto') === 'auto' ? (isShared(s) ? 'Showing, because this log is shared.' : 'Hidden until you share this log with someone.') : ''}`}>
          <Segmented options={[{ value: 'auto', label: 'Auto' }, { value: 'always', label: 'Always' }, { value: 'never', label: 'Never' }]} value={st.loggedBy || 'auto'} onChange={(v) => updateSettings({ loggedBy: v })} />
        </Field>
        <Toggle label="Daily check-in for you" sub="A quick 'how are you doing?' on the Today screen" value={st.wellbeing} onChange={(v) => updateSettings({ wellbeing: v, ...(v ? { checkinPop: true } : {}) })} />
        {st.wellbeing && <Toggle label="Ask when I open the app" sub="A small 'How are you?' in the top corner of Today, once a day" value={st.checkinPop !== false} onChange={(v) => updateSettings({ checkinPop: v })} />}
        <TipsToggle />
      </Card>
      <Card>
        <Field label="Name (active child)"><input class="input" value={s.baby.name} onInput={(e) => setState((x) => ({ baby: { ...x.baby, name: e.currentTarget.value } }))} /></Field>
        <Field label="Birthday" hint={s.baby.birth ? `${fmtAge(s.baby.birth)} old – used for age-based sleep guides and fever advice` : 'Used for age-based sleep guides and fever advice'}>
          <input class="input" type="date" max={todayIso()} value={s.baby.birth} onInput={(e) => setState((x) => ({ baby: { ...x.baby, birth: e.currentTarget.value } }))} />
        </Field>
        <Btn kind="secondary" class="full" onClick={openChildren}>👨‍👩‍👧 Manage children ({childList(s).length})</Btn>
      </Card>
    </div>
  );
}

function LookSettings() {
  const st = useStore((s) => s.settings);
  const pro = useIsPro();
  const set = updateSettings;
  const cards = pro ? st.cards || 'raised' : 'raised';
  return (
    <div class="form">
      <Card>
        <Field label="Theme"><Segmented options={[{ value: 'system', label: 'System', icon: '📱' }, { value: 'dark', label: 'Dark', icon: '🌙' }, { value: 'light', label: 'Light', icon: '☀️' }]} value={st.theme} onChange={(v) => set({ theme: v, themeChosen: true })} /></Field>
        {pro ? <>
          <Field label="Ambient glow"><GlowPicker /></Field>
          <Field label={`Glow intensity · ${Math.round(st.glowIntensity * 100)}%`}>
            <input type="range" class="range" min="0.2" max="1.4" step="0.05" value={st.glowIntensity} onInput={(e) => set({ glowIntensity: +e.currentTarget.value })} />
          </Field>
        </> : <ProRow ico="🎨" title="Colours & glow" sub="Pick the app's colours and how strong the glow is" feature="Colours & glow" />}
      </Card>
      <Card>
        <Field label="Card style">
          <div class="card-styles">
            {CARD_STYLES.map((c) => {
              const lock = !pro && c.value !== 'raised';
              return (
                <button key={c.value} type="button" class={`glass cs ${cards === c.value ? 'on' : ''} ${lock ? 'locked' : ''}`} data-cards={c.value} onClick={() => { haptic('light'); if (lock) openPro('Card styles'); else set({ cards: c.value }); }}>
                  {lock && <ProPill class="corner" />}
                  <span class="cs-bar" /><span class="cs-bar short" /><b>{c.label}</b>
                </button>
              );
            })}
          </div>
        </Field>
        {['liquid', 'frosted'].includes(cards) && <Field label="Blur" hint="Lite uses less blur – smoother on older phones."><Segmented options={[{ value: 'high', label: 'Full' }, { value: 'lite', label: 'Lite' }]} value={st.glass} onChange={(v) => set({ glass: v })} /></Field>}
        <Field label="Animations" hint={pro ? null : 'Bouncy and Calm come with Pro'}><Segmented options={[{ value: 'smooth', label: 'Smooth' }, { value: 'bouncy', label: pro ? 'Bouncy' : <>Bouncy <ProPill /></> }, { value: 'calm', label: pro ? 'Calm' : <>Calm <ProPill /></> }]} value={pro ? st.motion || 'smooth' : 'smooth'} onChange={(v) => (pro || v === 'smooth' ? set({ motion: v }) : openPro('Animation styles'))} /></Field>
        <Field label="Two-column scrolling" hint="On tablets and unfolded phones. Each side: swipe one column and only that side moves. Classic: the whole page scrolls together.">
          <Segmented options={[{ value: 'split', label: 'Each side' }, { value: 'classic', label: 'Classic' }]} value={st.colScroll === 'classic' ? 'classic' : 'split'} onChange={(v) => set({ colScroll: v })} />
        </Field>
        {pro ? <>
          <Toggle label="Moving background" sub="The glow slowly drifts behind everything. Turn off to save battery" value={st.bgAnim !== false} onChange={(v) => set({ bgAnim: v })} />
          <Toggle label="Tilt to move the glow" sub="Tilt your phone and the glow shifts a little, as if it sits behind the screen" value={st.bgTilt !== false} onChange={(v) => set({ bgTilt: v })} />
        </> : <ProRow ico="🌊" title="Moving background" sub="The glow slowly drifts, and shifts as you tilt your phone" />}
        <Toggle label="Haptic feedback" value={st.haptics} onChange={(v) => set({ haptics: v })} />
      </Card>
    </div>
  );
}

function LockSettings() {
  const p = useLockPrefs();
  const [avail, setAvail] = useState(null);
  useEffect(() => { lockAvailable().then(setAvail); }, []);
  if (!isNative) return <div class="form"><Card><p class="small">App lock works in the Android app. It uses your phone's own fingerprint, face or screen lock.</p></Card></div>;
  if (avail && !avail.available) return <div class="form"><Card><p class="small">To lock EveryCoo, first set up a screen lock (PIN, pattern or password) or a fingerprint in your phone's settings.</p></Card></div>;
  const turn = async (on) => {
    if (on) {
      if (!(await askUnlock('Check it works before turning the lock on'))) { toast('Lock not turned on', 'warn'); return; }
      setLockPrefs({ on: true }); toast('App lock on 🔐'); return;
    }
    // Their choice, but make sure they know what it protects first.
    confirmDelete('With the lock off, anyone who picks up your unlocked phone can open EveryCoo and see your child\'s feeds, sleep, health, medicines, photos and notes, and change or delete them. Your phone\'s own screen lock still protects everything when the phone is locked.', async () => {
      if (!(await askUnlock('Confirm it\'s you to turn the lock off'))) { toast('Lock kept on', 'warn'); return; }
      setLockPrefs({ on: false }); toast('App lock off · turn it back on here any time');
    }, 'Turn lock off');
  };
  return (
    <div class="form">
      <Card>
        <Toggle label="Lock EveryCoo" sub={`Asks for your ${avail?.biometric ? 'fingerprint or face, or your ' : ''}screen lock when EveryCoo opens. Nothing is stored by EveryCoo: your phone checks it's you.`} value={p.on} onChange={turn} />
        {p.on && (
          <Field label="Lock again when I've been away for">
            <Segmented options={[{ value: 0, label: 'Straight away' }, { value: 60, label: '1 min' }, { value: 300, label: '5 min' }, { value: 900, label: '15 min' }]} value={p.after} onChange={(v) => setLockPrefs({ after: v })} />
          </Field>
        )}
        <Toggle label="Hide in recent apps" sub="Shows a blank card in recent apps instead of your logs. This also stops screenshots of EveryCoo." value={p.hide} onChange={(v) => setLockPrefs({ hide: v })} />
      </Card>
      <p class="muted small">The lock is set on this phone only. Your partner's phone, widgets and notifications aren't affected.</p>
    </div>
  );
}

function ReminderSettings() {
  const st = useStore((s) => s.settings);
  const set = updateSettings;
  return (
    <div class="form">
      <Card>
        {TESTING && <Toggle label="Daily tester reminder" sub="While EveryCoo is being tested: a gentle nudge in the evening if you haven't opened it, and a last call before bedtime" value={testerReminders(st)} onChange={(v) => { set({ testerReminders: v }); setTimeout(syncTesterReminders, 50); }} />}
        <Toggle label="Running timers in the notification bar" sub="A sleep or breastfeed you're timing shows on the lock screen with a live clock and Woke up, Switch side and Pause buttons" value={st.liveTimers !== false} onChange={(v) => set({ liveTimers: v })} />
        <Toggle label="Medicine window reminders" sub="Notify when the next dose is allowed, and when a required dose is due" value={st.medReminders} onChange={(v) => set({ medReminders: v })} />
        <Toggle label="Medicine running low" sub="Notify when a tracked bottle is low, empty or past its use-by" value={st.stockReminders} onChange={(v) => set({ stockReminders: v })} />
        <Toggle label="Predicted feed reminders" sub="Notify 5 min before the estimated next feed" value={st.feedReminders} onChange={(v) => set({ feedReminders: v })} />
        <Toggle label="Weight & height reminders" sub={st.growthReminderDays ? `Every ${st.growthReminderDays} days – change in Health → Growth` : 'Off'} value={!!st.growthReminderDays} onChange={(v) => { set({ growthReminderDays: v ? 30 : 0 }); scheduleGrowthReminder(); }} />
      </Card>
    </div>
  );
}

function UnitSettings() {
  const st = useStore((s) => s.settings);
  const set = updateSettings;
  return (
    <div class="form">
      <Card>
        <Field label="Volume"><Segmented options={[{ value: 'ml', label: 'ml' }, { value: 'oz', label: 'fl oz' }]} value={st.units} onChange={(v) => set({ units: v })} /></Field>
        <Field label="Temperature"><Segmented options={[{ value: 'C', label: '°C' }, { value: 'F', label: '°F' }]} value={st.temp} onChange={(v) => set({ temp: v })} /></Field>
        <Field label="Clock"><Segmented options={[{ value: '24', label: '24 hour' }, { value: '12', label: '12 hour' }]} value={st.clock} onChange={(v) => set({ clock: v })} /></Field>
      </Card>
      <NightHours />
    </div>
  );
}

function NightHours() {
  const st = useStore((s) => s.settings);
  return (
    <Card>
      <p class="muted small">Night hours decide what counts as a night feed or night sleep.</p>
      <div class="grid2">
        <Field label="Night starts"><Stepper value={st.nightStart} step={1} min={0} max={23} unit=":00" onChange={(v) => updateSettings({ nightStart: +v })} /></Field>
        <Field label="Night ends"><Stepper value={st.nightEnd} step={1} min={0} max={23} unit=":00" onChange={(v) => updateSettings({ nightEnd: +v })} /></Field>
      </div>
    </Card>
  );
}

// The sample week ("Explore with a demo week" / "Load demo week") is hidden for launch. The code stays
// (loadDemoData) for a tutorial later: set this to true to bring the buttons back.
const SHOW_DEMO = false;

function DataSettings({ close }) {
  const s = useStore();
  return (
    <div class="form">
      <Card>
        <p class="muted small">Everything is stored privately on this phone.</p>
        <Btn class="full" onClick={openExport}>📤 Export, share & import</Btn>
        <div class="grid2">
          {SHOW_DEMO && <Btn kind="ghost" onClick={() => confirmDelete('Add a week of sample data? (Good for exploring – your entries are kept.)', () => { loadDemoData(); toast('Demo week loaded ✨'); })}>Load demo week</Btn>}
          {hasDemo(s) && <Btn kind="ghost" onClick={() => confirmDelete('Clear the sample week? Anything you logged yourself stays.', () => { clearDemoData(); toast('Sample week cleared'); }, 'Clear it')}>Clear sample week</Btn>}
          <Btn kind="danger" onClick={() => confirmDelete('Erase ALL data on this phone? This cannot be undone.', () => { resetAll(); closeAllSheets(); })}>Erase all</Btn>
        </div>
      </Card>
    </div>
  );
}

// ---------- Trackers: every tracker as a card, each holding its own settings ----------
function ExtrasAnchor() {
  const ref = useRef();
  useEffect(() => { if (focusTracker === 'extras') { focusTracker = null; setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350); } }, []);
  return <span ref={ref} />;
}

// ---------------- search: every setting, category and page, by name and everyday words ----------------
const go = (fn) => () => { closeAllSheets(); setTimeout(fn, 260); };
const page = (id) => go(() => navigate(id));

function searchIndex(s) {
  const pro = isPro(s);
  const gated = (what, fn) => (pro ? fn : () => openPro(what));
  const S = 'Settings', C = 'Customise', K = 'Category settings';
  const items = [
    { ico: '🔔', t: 'Reminders', w: 'notifications alerts notify medicine dose reminders running low stock predicted feed growth weight height', where: S, open: sub('Reminders', ReminderSettings) },
    { ico: '⏱️', t: 'Running timers in the notification bar', w: 'lockscreen notification sleep breastfeed timer live clock', where: `${S} › Reminders`, open: sub('Reminders', ReminderSettings) },
    { ico: '📏', t: 'Units & time', w: 'ml fl oz ounces volume temperature celsius fahrenheit °c °f clock 12 24 hour am pm night hours', where: S, open: sub('Units & time', UnitSettings) },
    { ico: '🌙', t: 'Night hours', w: 'night starts ends bedtime night feeds', where: `${S} › Units & time`, open: sub('Units & time', UnitSettings) },
    { ico: '👪', t: 'You & your children', w: 'name parent child children baby add child twins sibling birthday date of birth avatar check-in wellbeing mood', where: S, open: sub('You & your children', YouSettings) },
    { ico: '💡', t: 'Show tips again', w: 'tips tutorial help guide hints walkthrough how to first time bubbles', where: `${S} › You & your children`, open: sub('You & your children', YouSettings) },
    { ico: '🥄', t: 'Feed thickener', w: 'thickener thicken thickened reflux carobel bottle scoops tin prescription', where: 'Feeding settings', open: go(() => import('./Thickener.jsx').then((m) => m.openThickener())) },
    { ico: '🌙', t: 'Sleep plan', w: 'sleep plan training gradual retreat chair kissing game controlled comforting bedtime fading settle settling night waking', where: 'Sleep', open: go(() => import('./SleepPlan.jsx').then((m) => m.openSleepPlan())) },
    { ico: '🧷', t: 'Nappies & wipes stock', w: 'nappies wipes stock supplies pack size changing bag places count low run out restock move', where: 'Nappy', open: page('nappy') },
    { ico: '💊', t: 'Medicines added to a bottle', w: 'medicine bottle sachet powder drops gaviscon added mixed milk feed automatic', where: 'Feed › Bottle', open: page('feed') },
    { ico: '🆘', t: 'Emergency card', w: 'emergency nhs number gp surgery doctor blood group allergies medicines parents phone ambulance 999 a&e hospital carer pdf', where: 'Child profile', open: go(() => import('./Emergency.jsx').then((m) => m.openEmergency())) },
    { ico: '👶', t: 'Add or edit a child', w: 'child baby name birthday avatar picture photo twins sibling switch', where: S, open: go(() => openChildren()) },
    { ico: '🔐', t: 'App lock', w: 'lock fingerprint face pin password biometric security privacy hide recent apps screenshots', where: S, open: sub('App lock', LockSettings) },
    { ico: '💾', t: 'Backup & restore', w: 'backup restore save copy new phone transfer file', where: S, open: openBackup },
    { ico: '📤', t: 'Export, share & import', w: 'export pdf csv spreadsheet gp nursery report import other apps data erase delete all demo start again', where: S, open: sub('Data', DataSettings) },
    { ico: '💬', t: 'Send feedback or report a problem', w: 'help support bug email contact problem', where: S, open: () => { window.location.href = feedbackLink(); } },
    { ico: '🔒', t: 'Privacy policy', w: 'privacy data policy', where: S, open: () => { if (isNative) window.location.href = PRIVACY_URL; else window.open(PRIVACY_URL, '_blank', 'noopener'); } },
    { ico: '🍂', t: 'Seasonal leaves and animations', w: 'season seasons christmas winter spring summer autumn valentine birthday snow petals leaves confetti animation', where: 'Customise', open: openCustomise },
    { ico: '🎨', t: 'Style: Hand-drawn or Modern', w: 'look style hand drawn modern glow glass paper leaves icons font', where: 'Customise', open: openCustomise },
    { ico: '📄', t: 'Terms of use', w: 'terms conditions tos legal refund', where: S, open: () => { if (isNative) window.location.href = TERMS_URL; else window.open(TERMS_URL, '_blank', 'noopener'); } },
    { ico: '🎨', t: 'Theme: light, dark or system', w: 'dark mode light mode night theme colours colors', where: C, open: go(() => openCustomise()) },
    { ico: '✨', t: 'Colours and glow', w: 'colour color accent palette glow background ambient', where: C, open: go(() => openCustomise()) },
    { ico: '🪟', t: 'Card style and animations', w: 'glass frosted raised soft solid blur animation bouncy calm smooth motion moving background tilt haptics vibration two-column', where: C, open: go(() => openCustomise()) },
    { ico: '🧭', t: 'Bottom bar', w: 'tabs navigation dock bar pages today button round circle middle move', where: C, open: gated('Customising the bottom bar', go(() => openDockEditor())) },
    { ico: '🖌️', t: 'Log colours & icons', w: 'colour color icon history rows edge emoji', where: C, open: gated('Log colours & icons', sub('Log colours & icons', LogLooks)) },
    { ico: '📱', t: 'Home-screen widgets', w: 'widget home screen launcher buttons', where: C, open: sub('Home-screen widgets', WidgetSettings) },
    { ico: '🏠', t: 'Arrange the Today screen', w: 'cards move resize hide size small medium large layout home edit wobble', where: C, open: gated('Arranging the Today screen', page('today')) },
    { ico: '➕', t: 'Add any card to Today', w: 'card today home add pin chart', where: 'Today › hold a card › ＋ Add a card', open: gated('Arranging the Today screen', go(() => { navigate('today'); toast('Press and hold a card, then tap ＋ Add a card'); })) },
    { ico: '⚡', t: 'Quick log buttons', w: 'quick log buttons shortcuts one tap', where: 'Today › Quick log › ✏️', open: page('today') },
    { ico: '🧩', t: 'Customise categories', w: 'hide show categories pages extras turn on off', where: 'More', open: go(() => import('./More.jsx').then((m) => m.openCategories())) },
    { ico: '➕', t: 'Turn on extras', w: 'potty play books screen time tv baths school nursery occasions birthdays christmas presents extra trackers', where: K, open: go(() => openTrackers('extras')) },
    { ico: '🍼', t: 'Feeding settings', w: 'breast bottle pump pumping solids weaning formula feeding methods hide hunger tummy bar', where: K, open: go(() => openTrackers('Feeding')) },
    { ico: '🍼', t: 'Bottle amounts and made-up bottle sizes', w: 'bottle amount size ml oz made bottle formula', where: `${K} › Feeding`, open: go(() => openTrackers('Feeding')) },
    { ico: '⏳', t: 'How long a made-up bottle lasts', w: 'made bottle 2 hours room temperature fridge 24 hours expiry drunk from', where: `${K} › Feeding`, open: go(() => openTrackers('Feeding')) },
    { ico: '🎨', t: 'Breast milk colours', w: 'milk colour color breast milk pink green', where: `${K} › Feeding`, open: go(() => openTrackers('Feeding')) },
    { ico: '🥕', t: 'Your foods', w: 'food solids weaning add food custom', where: `${K} › Feeding`, open: go(() => openTrackers('Feeding')) },
    { ico: '🥫', t: 'Milk Stock: formula tubs and pumped milk', w: 'formula tub stock scoop pumped milk stash freezer fridge', where: 'Feed › Milk Stock', open: page('feed') },
    { ico: '💤', t: 'Sleep settings', w: 'sleep night starts ends nap', where: K, open: go(() => openTrackers('Sleep')) },
    { ico: '😴', t: 'Nap suggestions: auto, one a day or off', w: 'nap naps suggestions sweet spot turn off stop toddler no naps dropped one nap night only', where: `${K} › Sleep`, open: go(() => openTrackers('Sleep')) },
    { ico: '🧸', t: 'Sleep training and settling tips', w: 'sleep training settling bedtime routine controlled comforting gradual retreat chair method night waking toddler clock', where: 'Sleep', open: go(() => openSleepTraining()) },
    ...(TESTING ? [
      { ico: '🎮', t: 'Coo Catch (game)', w: 'game play bored coo catch tester fun', where: 'More › Testers', open: go(() => import('./CooCatch.jsx').then((m) => m.openCooCatch())) },
      { ico: '🧪', t: 'Daily tester reminder', w: 'tester testing reminder daily notification nudge', where: `${S} › Reminders`, open: sub('Reminders', ReminderSettings) },
    ] : []),
    { ico: '🎵', t: 'Sleep sounds', w: 'white noise shush rain sounds sleep music', where: 'Sleep', open: page('sleep') },
    { ico: '🌑', t: 'Sleep mode (night screen)', w: 'night screen clock black dim', where: 'Sleep', open: page('sleep') },
    { ico: '💊', t: 'Medicines', w: 'medicine medication calpol paracetamol ibuprofen nurofen tablets add medicine dose deleted restore', where: K, open: go(() => openTrackers('Health')) },
    { ico: '🧴', t: 'Medicine stock', w: 'bottle left tablets pack stock running low tracking', where: 'Health › a medicine › ✏️', open: page('health') },
    { ico: '🤒', t: 'Symptoms list', w: 'symptoms illness temperature cough', where: `${K} › Health`, open: go(() => openTrackers('Health')) },
    { ico: '🩺', t: 'Symptom helper', w: 'unwell ill worried symptoms check nhs 111', where: 'More', open: go(() => import('./SymptomHelper.jsx').then((m) => m.openSymptomHelper())) },
    { ico: '📏', t: 'Growth reminders', w: 'weigh weight height measure reminder', where: `${K} › Growth`, open: go(() => openTrackers('Growth')) },
    { ico: '💞', t: 'Family sharing', w: 'partner share sync google drive swap file other phone', where: 'More', open: go(() => import('./Family.jsx').then((m) => m.openFamily())) },
    { ico: '💛', t: 'Invite friends', w: 'invite friends referral reward glow free pro', where: 'More', open: go(() => import('./Invite.jsx').then((m) => m.openInvite())) },
    { ico: '✨', t: "What's new", w: 'changelog updates version new', where: 'More', open: go(() => openChangelog()) },
  ];
  if (learnPlayOn) items.push(
    { ico: '🧹', t: 'Chores, coins and badges', w: 'chores jobs tidy room bed coins pocket money reward badges stickers chart learn play', where: 'More › Learn & Play', open: page('chores') },
    { ico: '🐦', t: 'Learn & Play: games, stories and how they\'re getting on', w: 'learn play games stories children kids app progress letters numbers counting colouring reading story books', where: 'More', open: page('play') }
  );
  if (isStoreBuild) items.push({ ico: '⭐', t: 'EveryCoo Pro', w: 'pro buy purchase restore promo code redeem unlock', where: S, open: go(() => openPro()) });
  // things you can do: every Quick log action (bottle, nappy, start a nap, give a dose…)
  Object.entries(quickCatalog(s)).forEach(([k, a]) => {
    if (!a?.run || !a.label) return;
    items.push({ ico: typeof a.icon === 'string' ? a.icon : a.emoji || '➕', t: `Log: ${a.label}`, w: `log add record ${k} ${ACTION_WORDS[k] || ''}`, where: 'Quick log', open: go(() => a.run()) });
  });
  // their medicines by name
  s.meds.filter((m) => !m.deleted).forEach((m) => items.push({ ico: '💊', t: m.name, w: `medicine dose give ${m.ingredient || ''} ${m.notes || ''}`, where: 'Health › Medicine', open: go(() => import('./Meds.jsx').then((x) => x.openDose(m.id))) }));
  // milestones and first words
  (s.milestones || []).slice(0, 300).forEach((m) => {
    const word = m.cat === 'vocab' && m.word;
    if (!word && !m.title) return;
    items.push({ ico: word ? (m.mode === 'sign' ? '🤟' : '🗣️') : '⭐', t: word ? `"${m.word}"` : m.title, w: `${word ? `word said sign ${m.meaning || ''}` : 'milestone moment first'} ${m.cat || ''} ${m.note || ''}`, where: `Moments${m.date ? ` · ${m.date}` : ''}`, open: go(() => import('./Milestones.jsx').then((x) => (word ? x.openWord(m) : x.openMilestone(m)))) });
  });
  // their books
  if (featureOn(s, 'books')) (s.books || []).forEach((b) => b.title && items.push({ ico: b.emoji || '📖', t: b.title, w: `book read story ${b.author || ''}`, where: 'Books', open: go(() => import('./Activities.jsx').then((x) => x.openBook(b.id))) }));
  // every page, by its own name
  visiblePages(s).forEach((p) => items.push({ ico: p.emoji, t: p.label, w: `${p.desc} page`, where: p.group ? `More › ${PAGES.find((g) => g.id === p.group)?.label || ''}` : 'Page', open: page(p.id) }));
  return items;
}

const ACTION_WORDS = { sleep: 'nap bedtime asleep night start sleep wake', nap: 'nap sleep past earlier', breast: 'breastfeed feeding nursing', bottle: 'formula milk feed', madebottle: 'made bottle formula', nappy: 'nappy diaper wet dirty poo wee change', wet: 'wee pee', dirty: 'poo', pump: 'pumping expressing', solids: 'food weaning', med: 'medicine dose' };
const norm = (x) => x.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9°+ ]+/g, ' ');
const SYN = { diaper: 'nappy', diapers: 'nappy', nappies: 'nappy', poop: 'poo', pee: 'wee', dark: 'dark', meds: 'medicine', medication: 'medicine', pills: 'tablets', colour: 'colour', color: 'colour', notifications: 'reminders', pacifier: 'dummy', tummy: 'tummy' };
export function searchSettings(s, q) {
  const words = norm(q).split(' ').filter(Boolean).map((w) => SYN[w] || w);
  if (!words.length) return [];
  return searchIndex(s)
    .map((it) => {
      const title = norm(it.t), all = ` ${title} ${norm(it.w)} ${norm(it.where)} `;
      if (!words.every((w) => all.includes(` ${w}`) || all.includes(w))) return null;
      // whole words beat the start of a word ("nap" is a nap before it's a nappy); the title beats the keywords
      const tw = title.split(' '), aw = all.split(' ');
      const score = words.reduce((a, w) => a + (tw.includes(w) ? 8 : aw.includes(w) ? 5 : title.startsWith(w) ? 3 : ` ${title}`.includes(` ${w}`) ? 2 : all.includes(` ${w}`) ? 1 : 0), 0);
      return { ...it, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 15);
}

/** Search anything in EveryCoo: a round button floating bottom right on More that stretches into a search bar
 * just above the bottom bar, with the results rising above it. */
export function AppSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const input = useRef();
  const s = useStore();
  const res = open ? searchSettings(s, q) : [];
  const show = () => { haptic('light'); setOpen(true); input.current?.focus({ preventScroll: true }); };
  const hide = () => { setOpen(false); setQ(''); input.current?.blur(); };
  useEffect(() => (open ? onBack(hide) : undefined), [open]);
  return createPortal(
    <>
      {open && <div class="fs-backdrop" onClick={hide} />}
      <div class={`fsearch ${open ? 'open' : ''}`} role="search">
        <div class="fs-bar glass-strong">
          <button type="button" class="fs-btn" onClick={open ? () => input.current?.focus() : show} aria-label="Search EveryCoo" aria-expanded={open}>
            <Icon name="search" size={22} />
          </button>
          <input ref={input} class="fs-input" type="search" value={q} tabIndex={open ? 0 : -1} placeholder="Search EveryCoo" enterkeyhint="search"
            onInput={(e) => setQ(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Escape') hide(); if (e.key === 'Enter' && res[0]) { hide(); res[0].open(); } }} aria-label="Search EveryCoo" />
          <button type="button" class="fs-close" onClick={() => (q ? (setQ(''), input.current?.focus()) : hide())} tabIndex={open ? 0 : -1} aria-label={q ? 'Clear' : 'Close search'}>✕</button>
        </div>
        {open && q.trim() && (
          <div class="fs-results glass-strong">
            {res.length ? res.map((r) => <Row key={r.t + r.where} ico={r.ico} title={r.t} sub={r.where} onClick={() => { haptic('light'); hide(); r.open(); }} />)
              : <p class="muted small center fs-none">Nothing called "{q}". Try another word, like "bottle", "dark" or "lock".</p>}
          </div>
        )}
      </div>
    </>,
    document.body,
  );
}

let focusTracker = null;
/** Category settings; `focus` opens one category's settings straight away (used by search). */
export function openTrackers(focus = null) {
  focusTracker = focus;
  openSheet(() => <TrackerSettings />, { title: 'Category settings' });
}

function TrackerCard({ emoji, title, sub, page, children }) {
  const [open, setOpen] = useState(() => focusTracker === title);
  const ref = useRef();
  useEffect(() => {
    if (focusTracker !== title) return;
    focusTracker = null;
    setTimeout(() => { ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); ref.current?.classList.add('found'); }, 350);
  }, []);
  const s = useStore();
  const has = !!children;
  const inBar = page && dockIds(s).includes(page);
  const go = () => { haptic('light'); closeAllSheets(); setTimeout(() => navigate(page), 200); };
  return (
    <div ref={ref} class="tc-anchor"><Card class={`tracker-card ${open ? 'open' : ''}`}>
      <button type="button" class="tc-head" onClick={page ? go : () => has && setOpen(!open)}>
        <span class="tc-ico">{emoji}</span>
        <div><b>{title}</b>{inBar && <span class="tag">in bar</span>}{sub && <div class="muted small">{sub}</div>}</div>
        {page && <Icon name="chevron" size={18} />}
      </button>
      {has && (
        <button type="button" class={`tc-more ${open ? 'on' : ''}`} onClick={() => { haptic('light'); setOpen(!open); }}>
          ⚙️ {open ? 'Hide settings' : 'Settings'} <Icon name="chevron" size={14} class={open ? 'rot' : ''} />
        </button>
      )}
      {open && <div class="tc-body pop-in">{children}</div>}
    </Card></div>
  );
}

function TrackerSettings() {
  const s = useStore();
  const st = s.settings;
  const set = updateSettings;
  return (
    <div class="form trackers-page">
      <TrackerCard emoji="🍼" title="Feeding" page="feed" sub="Breast, bottle, pumping and solids">
        <FeedMethodsCard bare />
        <Toggle label="Tummy / hunger bar" sub="Learns how much they usually eat and shows how full they are" value={st.hunger} onChange={(v) => set({ hunger: v })} />
        <Field label={`Quick bottle amounts (${st.units})`}>
          <ListEditor items={s.custom.bottleAmounts} placeholder="e.g. 120" format={(x) => toDisplayVol(x)} parse={(x) => Math.round(fromDisplayVol(x))} onChange={(v) => updateCustom({ bottleAmounts: v.sort((a, b) => a - b) })} />
        </Field>
        <Field label={`Made-up bottle sizes (${st.units})`} hint="Also editable with ✏️ Edit on the Made bottle form. The one you make most is picked for you.">
          <ListEditor items={s.custom.madeAmounts?.length ? s.custom.madeAmounts : [90, 120, 150, 180, 210, 240]} placeholder="e.g. 180" format={(x) => toDisplayVol(x)} parse={(x) => Math.round(fromDisplayVol(x))} onChange={(v) => updateCustom({ madeAmounts: v.sort((a, b) => a - b) })} />
        </Field>
        <ThickenerRow />
        <Toggle label="Ask if a new bottle was made" sub="When you log a formula bottle and it looks like a fresh one (nothing made in the last hour, or the last one was binned), so the whole bottle's formula comes out of the tub" value={st.askNewBottle !== false} onChange={(v) => set({ askNewBottle: v })} />
        <Field label="A made-up bottle is good for" hint="Starts counting when you tap Made bottle. NHS advice for formula is to use it within 2 hours of making it, and throw away any left once a feed is over.">
          <Segmented small options={[60, 90, 120, 180, 240].map((m) => ({ value: m, label: `${m / 60}h` }))} value={st.bottleLifeMin || 120} onChange={(v) => set({ bottleLifeMin: v })} />
        </Field>
        <Field label="Once they've drunk from it" hint="Saliva gets into the milk, so a bottle that's been started should be finished within about an hour and the rest thrown away.">
          <Segmented small options={[30, 60, 90].map((m) => ({ value: m, label: m === 60 ? '1h' : m === 90 ? '1.5h' : '30m' }))} value={st.bottleOpenedMin || 60} onChange={(v) => set({ bottleOpenedMin: v })} />
        </Field>
        <Field label="…or kept in the fridge for" hint="Made-up formula kept at the back of the fridge (5°C or below) should be used within 24 hours.">
          <Segmented small options={[6, 12, 24].map((h) => ({ value: h, label: `${h}h` }))} value={st.bottleFridgeH || 24} onChange={(v) => set({ bottleFridgeH: v })} />
        </Field>
        <Field label="Breast milk colours"><MilkColourEditor /></Field>
        <Field label="Your foods" hint="Built-in foods come with pictures & nutrition. Add your own and EveryCoo finds a cartoon picture online.">
          <div class="chips">
            {s.custom.customFoods.map((f) => <button type="button" class="chip on" key={f.id} onClick={() => openAddFood(f.name, f)}><FoodIcon food={f} size={18} /> {f.name}</button>)}
            <button type="button" class="chip ghost" onClick={() => openAddFood()}>+ Add</button>
          </div>
        </Field>
        <Toggle label="Predicted feed reminders" sub="Notify 5 min before the estimated next feed" value={st.feedReminders} onChange={(v) => set({ feedReminders: v })} />
      </TrackerCard>

      <TrackerCard emoji="💤" title="Sleep" page="sleep" sub="Naps, nights, sweet spots and sleep sounds">
        <div class="grid2">
          <Field label="Night starts"><Stepper value={st.nightStart} step={1} min={0} max={23} unit=":00" onChange={(v) => set({ nightStart: +v })} /></Field>
          <Field label="Night ends"><Stepper value={st.nightEnd} step={1} min={0} max={23} unit=":00" onChange={(v) => set({ nightEnd: +v })} /></Field>
        </div>
        <NapControl />
      </TrackerCard>

      <TrackerCard emoji="🧷" title="Nappies" page="nappy" sub="Wet and dirty, with colours and textures" />

      <TrackerCard emoji="💊" title="Health" page="health" sub="Medicines, temperatures, symptoms, illness and appointments">
        <Field label="Medicines">
          <div class="chips">
            {s.meds.filter((m) => !m.deleted).map((m) => <button type="button" class="chip on" key={m.id} onClick={() => openMedEditor(m)}><i class="dot-col" style={{ background: m.color }} />{m.name}</button>)}
            <button type="button" class="chip ghost" onClick={() => openMedEditor()}>+ Add</button>
          </div>
        </Field>
        {s.meds.some((m) => m.deleted) && (
          <Field label="Recently deleted medicines" hint="Their doses keep their names in the history. Tap to bring one back.">
            <div class="chips">
              {s.meds.filter((m) => m.deleted).map((m) => <button type="button" class="chip" key={m.id} onClick={() => restoreMed(m.id)}>↩️ {m.name}</button>)}
            </div>
          </Field>
        )}
        <Toggle label="Medicine window reminders" sub="Notify when the next dose is allowed, and when a required dose is due" value={st.medReminders} onChange={(v) => set({ medReminders: v })} />
        <Toggle label="Medicine running low" sub="Notify when a tracked bottle is low, empty or past its use-by" value={st.stockReminders} onChange={(v) => set({ stockReminders: v })} />
        <Field label="Symptoms"><ListEditor items={s.custom.symptoms} placeholder="Add symptom" onChange={(v) => updateCustom({ symptoms: v })} /></Field>
      </TrackerCard>

      <TrackerCard emoji="📏" title="Growth" page="growth" sub="Weight, height and head size">
        <Toggle label="Weight & height reminders" sub={st.growthReminderDays ? `Every ${st.growthReminderDays} days – change in Health → Growth` : 'Off'} value={!!st.growthReminderDays} onChange={(v) => { set({ growthReminderDays: v ? 30 : 0 }); scheduleGrowthReminder(); }} />
      </TrackerCard>

      <TrackerCard emoji="🛡️" title="Allergies" page="allergy" sub="Reactions, allergens and the milk ladder" />
      <TrackerCard emoji="⭐" title="Moments" page="milestones" sub="Milestones, first words, signs and languages" />

      <h3 class="more-head">Extras</h3>
      {anyFeature(s) && <TrackerCard emoji="🌈" title="Everyday" sub="Play, books, screen time and baths" page="activities" />}
      {featureOn(s, 'potty') && <TrackerCard emoji="🚽" title="Potty training" sub="Stickers, reminders, progress and the guide" page="potty" />}
      {featureOn(s, 'school') && <TrackerCard emoji="🎒" title="School & nursery" sub="Days and times, holidays, days off and the bag checklist" page="school" />}
      {featureOn(s, 'occasions') && <TrackerCard emoji="🎁" title="Occasions" sub="Birthdays, Christmas, Easter and presents" page="occasions" />}
      <p class="muted small">Switch on the ones you'd like. Each adds a Quick log button and its own page – you can put it in the bottom bar too.</p>
      <ExtrasAnchor />
      <FeaturePicker />
    </div>
  );
}
export function Onboarding() {
  const [name, setName] = useState('');
  const [parent, setParent] = useState('');
  const [birth, setBirth] = useState('');
  const [step, setStep] = useState(0);
  // three by default, so Today sits in the middle of the bar as the big round button
  const [picks, setPicks] = useState(['feed', 'sleep', 'health']);
  const finish = (demo) => {
    setState((x) => {
      const on = { ...x.settings.features };
      for (const id of picks) { const f = PAGES.find((pg) => pg.id === id)?.feature; if (f) on[f] = true; }
      const extra = FEATURES.filter((f) => on[f.id]).map((f) => f.quick);
      return { onboarded: true, settings: { ...x.settings, features: on, startDock: picks, dock: picks, parentName: parent.trim(), onboardedDay: new Date().toDateString(), trackersIntro: true, trackersIntro2: true, quickPickPending: true, welcomePending: true }, baby: { ...x.baby, name: name.trim() || x.baby.name, birth: birth || x.baby.birth }, quick: [...quickDefaultFor(birth || x.baby.birth), ...extra] };
    });
    if (demo) loadDemoData();
    applyStarter(picks);
    haptic('success');
  };
  return (
    <div class="onboard">
      <div class="onboard-card glass-strong bounce-in" key={step}>
        {step === 0 ? (
          <>
            <div class="onboard-logo float"><Logo size={88} /></div>
            <h1>Welcome to EveryCoo</h1>
            <p class="muted">Feeds, sleep, medicine safety, health and milestones – with smart estimates learned from your own week.</p>
            <Field label="Your name"><input class="input" value={parent} onInput={(e) => setParent(e.currentTarget.value)} placeholder="e.g. Sam" /></Field>
            <Field label="Baby's name"><input class="input" value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="e.g. Luna" /></Field>
            <Field label="Birthday"><input class="input" type="date" max={todayIso()} value={birth} onInput={(e) => setBirth(e.currentTarget.value)} /></Field>
            <StylePicker hint={false} />
            <div class="onboard-extras">
              <b>What are you looking to track?</b>
              <p class="muted small">Pick up to {MAX_DOCK}. They go in your <b>bottom bar</b>, and <b>Today</b> gets a few cards to match. Everything else is still in <b>More</b>.</p>
              <TrackPicker picks={picks} setPicks={setPicks} />
            </div>
            <Btn class="full" onClick={() => setStep(1)}>Next</Btn>
          </>
        ) : (
          <>
            {isPro() ? <>
              <h1>Pick your glow ✨</h1>
              <p class="muted">You can change it any time in settings.</p>
              <GlowPicker />
            </> : <>
              <h1>You're all set ✨</h1>
              <p class="muted">Logging, medicine safety checks and partner file swap are all free. Colours, widgets, insights and more come with <b>EveryCoo Pro</b>, a one-off {PRO_PRICE}, whenever you'd like it.</p>
            </>}
            <Btn class="full" onClick={() => finish(false)}>Start tracking</Btn>
            {SHOW_DEMO && <Btn class="full" kind="ghost" onClick={() => finish(true)}>Explore with a demo week</Btn>}
          </>
        )}
      </div>
    </div>
  );
}



/** Onboarding: the pages to put in the bottom bar, in the order they were tapped. Extra trackers need Pro. */
const TRACK_PAGES = ['feed', 'sleep', 'nappy', 'health', 'milestones', 'growth', 'teeth', 'allergy', 'play', 'books', 'tv', 'baths', 'potty', 'school', 'occasions'];
function TrackPicker({ picks, setPicks }) {
  const pro = useIsPro();
  const tap = (pg) => {
    if (picks.includes(pg.id)) { setPicks(picks.filter((x) => x !== pg.id)); haptic('light'); return; }
    if (pg.feature && !pro) { openPro('Extra trackers'); return; }
    if (picks.length >= MAX_DOCK) { toast(`Up to ${MAX_DOCK} – untick one first`, 'warn'); return; }
    setPicks([...picks, pg.id]); haptic('light');
  };
  return (
    <div class="feature-pick compact track-pick">
      {TRACK_PAGES.map((id) => PAGES.find((pg) => pg.id === id)).map((pg) => {
        const n = picks.indexOf(pg.id) + 1;
        return (
          <button type="button" key={pg.id} class={`feature-chip glass ${n ? 'on' : ''}`} onClick={() => tap(pg)}>
            <span class="feature-emoji">{pg.emoji}</span>
            <span class="feature-text"><b>{pg.label}</b></span>
            {pg.feature && !pro && !n ? <ProPill /> : <span class="feature-tick">{n || '＋'}</span>}
          </button>
        );
      })}
    </div>
  );
}

function FeedMethodsCard() {
  const s = useStore();
  const on = feedMethods(s);
  return (
    <Field label={`Ways of feeding${s.baby.name ? ` for ${s.baby.name}` : ''}`} hint="Hide the ones you don't use – their buttons disappear from the Feed tab and Quick log. Bring them back any time.">
      <div class="chips">
        {METHODS.map((m) => (
          <button key={m.id} type="button" class={`chip ${on[m.id] ? 'on' : ''}`}
            onClick={() => { if (!setFeedMethod(m.id, !on[m.id])) toast('Keep at least one way of feeding', 'warn'); }}>
            {m.icon} {m.label}
          </button>
        ))}
      </div>
    </Field>
  );
}

/** "Show tips again": one small tip the first time each page is opened. Kept on this phone only. */
function TipsToggle() {
  const [on, setOn] = useState(tipPrefs().on);
  useEffect(() => onTips((p) => setOn(p.on)), []);
  return <Toggle label="Show tips again" sub="One small tip the first time you open each page" value={on} onChange={(v) => { setTipsOn(v); if (v) toast('Tips are back on – open any page to see its tip'); }} />;
}

