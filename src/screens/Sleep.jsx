import { ChildChip } from './Children.jsx';
import { UnsettledBanner } from './Unsettled.jsx';
import { useBackTab } from '../lib/nav.js';
import { tint, LookIcon } from '../lib/emojiTint.js';
import { Board } from '../ui/Board.jsx';
import { guardDouble } from '../ui/double.jsx';
import { useState } from 'preact/hooks';
import { fitCols } from '../lib/cols.js';
import { useWide } from '../ui/CardBoard.jsx';
import { useStore, upsert, remove, getState, updateChild } from '../lib/store.js';
import { predictSleep, lastNDays, sleepTimeProblem } from '../lib/stats.js';
import { fmtTime, fmtDur, fmtElapsed, fmtDay, toLocalInput, fromLocalInput, until, isNight, HOUR } from '../lib/format.js';
import { haptic } from '../lib/native.js';
import { Card, Segmented, Stat, SectionTitle, Bars, Empty, Btn, Field, useNow, openSheet, toast, confirmDelete, DayRibbon, firstTab } from '../ui/kit.jsx';
import { ProLockCard } from '../ui/pro.jsx';
import { isPro } from '../lib/pro.js';
import { Icon } from '../ui/icons.jsx';
import { groupByDay } from './Feed.jsx';
import { SleepSoundsCard } from './SleepSounds.jsx';
import { SleepPlanCard } from './SleepPlan.jsx';
import { RowTime } from '../ui/who.jsx';

/** Start a sleep now, or `at` a time already gone (forgot to tap when they dropped off). */
export function startSleep(kind, at = Date.now()) {
  const s = getState();
  if (s.sleeps.some((x) => !x.end)) { toast('Already asleep – wake up first', 'warn'); return; }
  kind = kind || (isNight(at) ? 'night' : 'nap');
  const item = { kind, start: at, end: null };
  guardDouble('sleeps', item, () => {
    if (getState().sleeps.some((x) => !x.end)) return;
    upsert('sleeps', item);
    haptic('success');
    toast(`${kind === 'night' ? 'Goodnight 🌙' : 'Nap started 💤'}${at < Date.now() - 60e3 ? ` · asleep since ${fmtTime(at)}` : ''}`);
  });
}

/** One tap: a nap becomes night sleep, or night sleep a nap. */
export function swapSleepKind(sl) {
  const kind = sl.kind === 'night' ? 'nap' : 'night';
  upsert('sleeps', { ...sl, kind });
  haptic('light');
  toast(kind === 'night' ? 'Changed to night sleep 🌙' : 'Changed to a nap 💤');
}

/** "Already asleep?" – start the timer from a few minutes back. */
function AgoStart({ kind, bare }) {
  return (
    <div class="sleep-ago">
      {!bare && <span class="muted small">Already asleep? Started</span>}
      <div class="chips ago-chips">
        {[5, 10, 15, 20, 30, 45, 60].map((m) => <button type="button" key={m} class="chip" onClick={() => startSleep(kind, Date.now() - m * 60e3)}>{m < 60 ? `${m}m` : '1h'} ago</button>)}
        <button type="button" class="chip" onClick={() => openSleepForm({ kind: kind || (isNight(Date.now() - HOUR) ? 'night' : 'nap'), start: Date.now() - HOUR, end: null, note: '', where: null, fresh: true })}>Other time…</button>
      </div>
    </div>
  );
}

export function wakeUp() {
  const open = getState().sleeps.find((x) => !x.end);
  if (!open) return;
  upsert('sleeps', { ...open, end: Date.now() });
  haptic('success');
  toast(`Slept ${fmtDur(Date.now() - open.start)} ☀️`);
}

export function openSleepForm(initial) {
  openSheet(({ close }) => <SleepForm initial={initial?.fresh ? null : initial} start={initial?.fresh ? initial : null} close={close} />, { title: initial && !initial.fresh ? 'Edit sleep' : 'Add sleep' });
}

function SleepForm({ initial, start, close }) {
  const [f, setF] = useState(() => initial || (start && (({ fresh, ...x }) => x)(start)) || { kind: isNight(Date.now() - HOUR) ? 'night' : 'nap', start: Date.now() - HOUR, end: Date.now(), note: '', where: null });
  const set = (p) => setF((x) => ({ ...x, ...p }));
  const save = () => {
    if (f.end && f.end <= f.start) { toast('End must be after start', 'warn'); return; }
    if (f.end && f.end > Date.now() + 2 * 60e3) { toast("Woke up can't be in the future – check the date", 'warn'); return; }
    if (f.start > Date.now() + 2 * 60e3) { toast("Fell asleep can't be in the future – check the date", 'warn'); return; }
    if (!f.end && f.start > Date.now() + 60e3) { toast("Can't fall asleep in the future", 'warn'); return; }
    if (!f.end && getState().sleeps.some((x) => !x.end && x.id !== f.id)) { toast('Already asleep – wake up first', 'warn'); return; }
    guardDouble('sleeps', f, () => { upsert('sleeps', f); haptic('success'); toast(f.end ? 'Sleep saved' : `${f.kind === 'night' ? 'Goodnight 🌙' : 'Nap started 💤'} · asleep since ${fmtTime(f.start)}`); close(); }, { editing: !!initial });
  };
  return (
    <div class="form">
      <Segmented options={[{ value: 'nap', label: 'Nap', icon: '💤' }, { value: 'night', label: 'Night sleep', icon: '🌙' }]} value={f.kind} onChange={(v) => set({ kind: v })} />
      <Field label="Fell asleep">
        <input class="input" type="datetime-local" value={toLocalInput(f.start)} onInput={(e) => { const v = fromLocalInput(e.currentTarget.value); if (v) set({ start: v }); }} />
        <div class="chips ago-chips">
          {[0, 5, 10, 15, 20, 30, 45].map((m) => <button type="button" key={m} class="chip" onClick={() => { haptic('light'); const t = Date.now() - m * 60e3; const open = getState().sleeps.some((x) => !x.end && x.id !== f.id); set({ start: t, ...(!open || (f.end && f.end <= t) ? { end: null } : {}) }); }}>{m ? `${m} min ago` : 'Now'}</button>)}
        </div>
      </Field>
      <Field label="Woke up">
        <Segmented small options={[{ value: 'asleep', label: 'Still asleep', icon: '😴' }, { value: 'woke', label: 'Woke up at…', icon: '☀️' }]} value={f.end ? 'woke' : 'asleep'}
          onChange={(v) => set({ end: v === 'asleep' ? null : Math.max(f.start + 5 * 60e3, Math.min(Date.now(), f.start + HOUR)) })} />
        {f.end ? (
          <input class="input" type="datetime-local" value={toLocalInput(f.end)} onInput={(e) => { const v = fromLocalInput(e.currentTarget.value); if (v) set({ end: v }); }} />
        ) : <div class="muted small">The sleep timer starts from {fmtTime(f.start)} and keeps running – tap Wake up when they wake.</div>}
      </Field>
      {f.end && f.end > f.start && <div class="total-pill">{fmtDur(f.end - f.start)}</div>}
      <Field label="Where"><div class="chips">{['Cot', 'Pram', 'Car', 'Arms', 'Bed', 'Sling'].map((w) => <button type="button" key={w} class={`chip ${f.where === w ? 'on' : ''}`} onClick={() => set({ where: f.where === w ? null : w })}>{w}</button>)}</div></Field>
      <Field label="Notes"><textarea class="input" rows="2" value={f.note || ''} onInput={(e) => set({ note: e.currentTarget.value })} /></Field>
      <div class="row gap sticky-actions">
        {initial && <Btn kind="ghost" onClick={() => confirmDelete('Delete this sleep?', () => { remove('sleeps', initial.id); close(); })}><Icon name="trash" size={18} /></Btn>}
        <Btn class="grow" onClick={save}>Save</Btn>
      </div>
    </div>
  );
}

/** Small pill that folds the "fell asleep earlier / already asleep" chips away on the small Today card. */
function EarlierPill({ open, set, label }) {
  return <button type="button" class={`earlier-pill${open ? ' on' : ''}`} onClick={(e) => { e.stopPropagation(); haptic('light'); set(!open); }}>{label}<span class="chev">▾</span></button>;
}

export function SleepTimerCard({ size }) {
  const sleeps = useStore((s) => s.sleeps);
  const birth = useStore((s) => s.baby.birth);
  const now = useNow(1000);
  const [earlier, setEarlier] = useState(false);
  const small = size === 'compact';
  const napSet = useStore((s) => s.baby.naps);
  const p = predictSleep(sleeps, birth, now, napSet);
  const bad = sleepTimeProblem(sleeps, now);
  const fix = bad && (
    <button type="button" class="sleep-fix" onClick={() => openSleepForm(bad)}>
      ⚠️ A {bad.kind === 'night' ? 'night sleep' : 'nap'} is saved {bad.start > now ? 'starting' : 'ending'} in the future ({fmtDay(bad.start > now ? bad.start : bad.end)} {fmtTime(bad.start > now ? bad.start : bad.end)}). <b>Tap to fix it</b>
    </button>
  );
  if (p.asleep) {
    const el = now - p.current.start;
    const prog = p.wakeAt ? Math.min(1, el / (p.wakeAt - p.current.start)) : 0;
    const chips = <div class="chips ago-chips sleep-earlier">
      {!small && <span class="muted small">Fell asleep earlier?</span>}
      {[5, 10, 15, 30].map((m) => <button type="button" key={m} class="chip" onClick={() => { haptic('light'); upsert('sleeps', { ...p.current, start: p.current.start - m * 60e3 }); toast(`Asleep since ${fmtTime(p.current.start - m * 60e3)}`); setEarlier(false); }}>−{m}m</button>)}
    </div>;
    return (
      <Card class="sleep-live glow-card">
        {fix}
        <div class="sleep-live-top">
          <div class="moon-orb breathe">{p.current.kind === 'night' ? '🌙' : '💤'}</div>
          <div>
            <div class="muted small">{p.current.kind === 'night' ? 'Night sleep' : 'Napping'} since {fmtTime(p.current.start)}</div>
            <div class="big-clock">{fmtElapsed(el)}{small && p.wakeAt ? <span class="wake-at">⏰ wake <b>~{fmtTime(p.wakeAt)}</b></span> : null}</div>
          </div>
          {small && <EarlierPill open={earlier} set={setEarlier} label="Earlier?" />}
        </div>
        <div class="progress"><span style={{ width: `${prog * 100}%` }} /></div>
        {!small && <NextSleepPill p={p} now={now} />}
        {small && earlier && chips}
        <div class="row gap">
          <Btn class="grow" onClick={wakeUp}><Icon name="sun" size={18} /> Wake up</Btn>
          <Btn kind="secondary" onClick={() => swapSleepKind(p.current)}>{p.current.kind === 'night' ? '💤 Make it a nap' : '🌙 Make it night'}</Btn>
        </div>
        {!small && chips}
      </Card>
    );
  }
  return (
    <Card class="sleep-live">
      {fix}
      <div class="sleep-live-top">
        <div class="moon-orb">☀️</div>
        <div>
          <div class="muted small">Awake{p.awakeSince ? ` since ${fmtTime(p.awakeSince)}` : ''}</div>
          <div class="big-clock">{p.awakeSince ? fmtElapsed(now - p.awakeSince) : '—'}</div>
          {!small && (p.nextNap ? <div class="muted small">Wake window ≈ {fmtDur(p.wakeWindow)}{p.stats.usingAgeDefault ? ' (age-based)' : ' (learned)'}</div>
            : p.napMode === 'off' ? <div class="muted small">Nap suggestions off · bedtime estimate only</div> : p.napMode === 'dropped' ? <div class="muted small">No naps lately · bedtime estimate only</div> : null)}
        </div>
        {small && <EarlierPill open={earlier} set={setEarlier} label="Already asleep?" />}
      </div>
      {p.awakeSince && p.nextNap && <div class="progress"><span style={{ width: `${Math.min(100, ((now - p.awakeSince) / p.wakeWindow) * 100)}%` }} class={now - p.awakeSince > p.wakeWindow ? 'over' : 'tl-ok'} /></div>}
      <NextSleepPill p={p} now={now} />
      {small && earlier && <AgoStart bare />}
      <div class="row gap">
        <Btn class="grow" onClick={() => startSleep('nap')}>💤 Start nap</Btn>
        <Btn class="grow" kind="secondary" onClick={() => startSleep('night')}>🌙 Bedtime</Btn>
      </div>
      {!small && <AgoStart />}
    </Card>
  );
}

function NextSleepPill({ p, now }) {
  const soon = (t) => (t > now ? `in ${fmtDur(t - now)}` : t > now - 90 * 60e3 ? `${fmtDur(now - t)} ago` : null);
  if (p.asleep) {
    if (!p.wakeAt) return <div class="next-sleep muted">⏰ Wake-up estimate after a few more {p.current.kind === 'night' ? 'nights' : 'naps'}</div>;
    const w = soon(p.wakeAt);
    return <div class="next-sleep">⏰ Expected to wake <b>~{fmtTime(p.wakeAt)}</b>{w && <span> · {w}</span>}</div>;
  }
  // next nap if there is one before bedtime, otherwise bedtime
  const nap = p.nextNap && (!p.bedtime || p.nextNap < p.bedtime) ? p.nextNap : null;
  const t = nap || p.bedtime;
  if (!t) return p.awakeSince ? null : <div class="next-sleep muted">😴 Log a sleep to see when the next one is due</div>;
  const w = soon(t);
  const late = t <= now;
  return (
    <div class={`next-sleep ${late ? 'due' : ''}`}>
      {nap ? '😴' : '🌙'} {late ? (nap ? 'Nap due' : 'Bedtime') : nap ? 'Next nap' : 'Bedtime'} <b>~{fmtTime(t)}</b>{w && <span> · {w}</span>}
    </div>
  );
}

function SleepPredict({ sleeps, birth }) {
  useNow(30e3);
  const napSet = useStore((s) => s.baby.naps);
  const p = predictSleep(sleeps, birth, Date.now(), napSet);
  if (p.asleep) return null;
  const noNaps = p.napMode === 'off' || p.napMode === 'dropped';
  return (
    <Card class="predict" delay={40}>
      <div class="predict-head"><Icon name="sparkle" /> <b>Sleep estimates</b><span class="muted small">7-day averages</span></div>
      <div class="predict-pair">
        {!noNaps && <div>
          <div class="muted small">Next nap sweet spot</div>
          <div class="big-time">{p.nextNap ? fmtTime(p.nextNap) : '—'}</div>
          {p.nextNap && <div class={`pill ${p.nextNap < Date.now() ? 'warn' : ''}`}>{p.nextNap < Date.now() ? 'overtired soon' : until(p.nextNap)}</div>}
          {!p.nextNap && p.bedtime && <div class="muted small">{p.napMode === 'fewer' ? 'one nap a day · next sleep is bedtime' : 'next sleep is bedtime'}</div>}
        </div>}
        <div>
          <div class="muted small">Typical bedtime</div>
          <div class="big-time">{p.bedtime ? fmtTime(p.bedtime) : '—'}</div>
          {p.stats.bedtimeSd > 0 && <div class="muted small">±{Math.round(p.stats.bedtimeSd)} min</div>}
        </div>
      </div>
      {p.stats.usingAgeDefault && !noNaps && <p class="muted small">Using typical wake windows for baby's age until there's a few days of sleep data.</p>}
      {p.napMode === 'dropped' && <p class="muted small">No naps in the last week, so nap suggestions are paused. They come back if you log a nap.</p>}
      <NapControl />
    </Card>
  );
}

const NAP_OPTS = [{ value: 'auto', label: 'Auto' }, { value: 'fewer', label: 'One a day' }, { value: 'off', label: 'Off' }];
const NAP_SUB = {
  auto: 'Follows the wake windows. From 18 months it drops to one nap a day if that is what you log, and stops at 2+ after a week with no naps.',
  fewer: 'At most one nap suggestion a day. Bedtime and wake-up estimates carry on.',
  off: 'No nap suggestions. Bedtime, night and wake-up estimates carry on.',
};

/** Nap suggestions for this child: auto (age-aware), one a day, or off with night still on. */
export function NapControl({ title = 'Nap suggestions' }) {
  const baby = useStore((s) => s.baby);
  const v = baby.naps || 'auto';
  return (
    <div class="nap-control">
      <div class="muted small">{title}{baby.name ? ` for ${baby.name}` : ''}</div>
      <Segmented small options={NAP_OPTS} value={v} onChange={(x) => { haptic('light'); updateChild(baby.id, { naps: x }); }} />
      <div class="muted small">{NAP_SUB[v]}</div>
    </div>
  );
}

const NHS_SLEEP = 'https://www.nhs.uk/baby/caring-for-a-newborn/helping-your-baby-to-sleep/';
const SAFER_SLEEP = 'https://www.lullabytrust.org.uk/safer-sleep-advice/';
const TRAINING = [
  { ico: '🛁', t: 'A calm bedtime routine', b: 'The same few steps in the same order every night: bath, night clothes and a fresh nappy, teeth, a story, lights down, a cuddle and goodnight. Keep the last hour calm and screen-free.' },
  { ico: '🪑', t: 'Gradual retreat (the chair method)', b: 'Sit by the cot or bed until they fall asleep, keeping talk and touch to a minimum. Every few nights move the chair a little further away, until you are out of the door.' },
  { ico: '😘', t: 'The kissing game', b: 'Tuck them in and promise to come back to give them a kiss. Pop back often at first, before they call, and kiss them while they lie quietly. Slowly leave longer between visits.' },
  { ico: '⏲️', t: 'Controlled comforting', b: 'Settle them, say goodnight and leave. If they cry, wait a few minutes, go back in and reassure them briefly without picking them up, then leave again. Make the gaps a little longer each time. Usually only from around 6 months, and not if it doesn’t feel right for you.' },
  { ico: '⏰', t: 'Toddler clocks and staying in bed', b: 'A clock that changes colour when it’s time to get up helps toddlers know if it’s still night. If they come out, walk them back to bed calmly with as few words as possible, every time.' },
  { ico: '🌤️', t: 'When naps stop', b: 'Most children drop their last nap somewhere between 2 and 3, some later. Swap it for quiet time with books, and bring bedtime a little earlier while they adjust. If a long nap pushes bedtime late, a shorter or earlier nap can help.' },
  { ico: '🤝', t: 'Stick with it', b: 'Pick one approach and give it a week or two. It works best when everyone who puts them to bed does the same thing. Expect a wobble or two along the way.' },
];

function SleepTraining({ months }) {
  return (
    <div class="form sleep-training">
      <p class="muted small">Sleep training means gently teaching your child to settle and go back to sleep on their own. There is no right age or method, and you don’t have to do it at all.</p>
      {months != null && months < 6 && <div class="tip-banner">Under 6 months, babies still need feeds and comfort in the night. Responding to them is right – a routine helps, but sleep training is usually for later.</div>}
      {TRAINING.map((x) => (
        <div class="st-row" key={x.t}>
          <span class="st-ico">{x.ico}</span>
          <div><b>{x.t}</b><p class="muted small">{x.b}</p></div>
        </div>
      ))}
      <div class="st-row">
        <span class="st-ico">🩺</span>
        <div><b>Before you start, and when to get help</b><p class="muted small">Check they aren’t unwell, teething or hungry, and don’t start during big changes like a new sibling or starting nursery. Your health visitor can help with a plan. See a GP if they snore loudly, pause in their breathing or seem very tired in the day.</p></div>
      </div>
      <p class="muted small">Always follow safer sleep advice: on their back, in a clear cot, in your room for the first 6 months.</p>
      <div class="chips">
        <a class="btn btn-secondary" href={NHS_SLEEP} target="_blank" rel="noopener">NHS: helping your baby sleep ↗</a>
        <a class="btn btn-secondary" href={SAFER_SLEEP} target="_blank" rel="noopener">Safer sleep advice ↗</a>
      </div>
    </div>
  );
}

export function openSleepTraining() {
  const st = getState();
  const b = st.baby.birth ? new Date(st.baby.birth) : null;
  const months = b ? (Date.now() - b) / (30.44 * 86400e3) : null;
  openSheet(() => <SleepTraining months={months} />, { title: 'Sleep training and settling 🧸' });
}

function WeekRibbons({ sleeps, feeds }) {
  const days = lastNDays(7);
  return (
    <div class="week-ribbons">
      {days.map((d) => (
        <div class="wr-row" key={d.start}>
          <span class="wr-label">{new Date(d.start).toLocaleDateString([], { weekday: 'short' })}</span>
          <DayRibbon dayStart={d.start}
            blocks={sleeps.filter((s) => (s.end || Date.now()) > d.start && s.start < d.end).map((s) => ({ start: Math.max(s.start, d.start), end: Math.min(s.end || Date.now(), d.end), kind: s.kind }))}
            ticks={feeds.filter((f) => f.start >= d.start && f.start < d.end && f.type !== 'pump').map((f) => ({ t: f.start, kind: 'feed' }))} />
        </div>
      ))}
      <div class="wr-axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    </div>
  );
}

function SleepHistory({ sleeps }) {
  return sleeps.length ? groupByDay(sleeps.slice(0, 150)).map((g, gi) => (
          <Card key={g.day} delay={gi * 40} class="list-card">
            <SectionTitle>{fmtDay(g.day)}</SectionTitle>
            {g.items.map((s, i) => (
              <button type="button" class="list-row tinted pop-in" style={{ '--d': `${i * 35}ms`, ...tint(s.kind === 'night' ? 'night' : 'nap') }} key={s.id} onClick={() => openSleepForm(s)}>
                <span class="row-ico"><LookIcon k={s.kind === 'night' ? 'night' : 'nap'} /></span>
                <span class="row-main">
                  <span class="row-title">{s.kind === 'night' ? 'Night sleep' : 'Nap'}{s.where && <span class="tag">{s.where}</span>}</span>
                  <span class="row-sub">{fmtTime(s.start)} – {s.end ? fmtTime(s.end) : 'now'}{s.note ? ` · ${s.note}` : ''}</span>
                </span>
                <RowTime x={s}>{s.end ? fmtDur(s.end - s.start) : '…'}</RowTime>
                <span role="button" tabIndex={0} class="sleep-swap" aria-label={s.kind === 'night' ? 'Change to a nap' : 'Change to night sleep'} title={s.kind === 'night' ? 'Change to a nap' : 'Change to night sleep'}
                  onClick={(e) => { e.stopPropagation(); swapSleepKind(s); }}>{s.kind === 'night' ? '💤' : '🌙'}<small>⇄</small></span>
              </button>
            ))}
          </Card>
        )) : <Empty icon="💤" text="No sleep logged yet. Tap Start nap when baby drifts off." />;
}

const SLEEP_TABS = [{ value: 'insights', label: 'Insights' }, { value: 'week', label: 'Week' }, { value: 'history', label: 'History' }];
export function SleepScreen() {
  const sleeps = useStore((s) => s.sleeps);
  const feeds = useStore((s) => s.feeds);
  const birth = useStore((s) => s.baby.birth);
  const [tab, setTab] = useState(() => firstTab(SLEEP_TABS));
  useBackTab(tab, setTab, firstTab(SLEEP_TABS));
  const st = predictSleep(sleeps, birth).stats;
  const wide = useWide();
  const cur = wide && tab === 'history' ? 'insights' : tab;
  const main = (
    <>
      <SleepTimerCard />
      <SleepSoundsCard />
      <UnsettledBanner />
      <Segmented options={wide ? SLEEP_TABS.slice(0, 2) : SLEEP_TABS} value={cur} onChange={setTab} />
      <div class="tab-body" key={cur}>
        {cur === 'insights' && (
          <Board id="sleep-insights" title="Sleep insights">
            <SleepPredict key="sleep-predict" sleeps={sleeps} birth={birth} />
            <SleepPlanCard key="sleep-plan" />
            <Card key="sleep-training" delay={60} class="st-card">
              <button type="button" class="st-open" onClick={openSleepTraining}>
                <span class="st-ico">🧸</span>
                <span><b>Sleep training and settling</b><span class="muted small">Gentle ways to help them settle, from routines to toddler clocks</span></span>
                <span class="muted">›</span>
              </button>
            </Card>
            <Card key="card" delay={80}>
              <SectionTitle>7-day averages</SectionTitle>
              <div class="stats-grid">
                <Stat label="total / day" value={fmtDur(st.totalPerDay)} />
                <Stat label="naps / day" value={st.napsPerDay.toFixed(1)} />
                <Stat label="avg nap" value={fmtDur(st.avgNap)} />
                <Stat label="night sleep" value={fmtDur(st.avgNight)} />
                <Stat label="avg bedtime" value={st.bedtime != null ? fmtTime(new Date().setHours(0, st.bedtime, 0, 0)) : '—'} />
                <Stat label="avg wake-up" value={st.wakeTime != null ? fmtTime(new Date().setHours(0, st.wakeTime, 0, 0)) : '—'} />
                <Stat label="wake window" value={fmtDur(st.avgWakeWindow)} sub={st.usingAgeDefault ? 'age-based' : 'median'} />
                <Stat label="nap time / day" value={fmtDur(st.napPerDay)} />
                <Stat label="age guide" value={fmtDur(st.ageWakeWindow)} sub="wake window" />
              </div>
            </Card>
            {isPro() && <Card key="card-2" delay={130}>
              <SectionTitle>Sleep per day <span class="legend inline"><span><i style={{ background: 'var(--c1)' }} />night</span><span><i style={{ background: 'var(--c2)' }} />naps</span></span></SectionTitle>
              <Bars perDay={(d) => ['night', 'nap'].map((k) => sleeps.filter((x) => x.kind === k).reduce((a, x) => a + Math.max(0, Math.min(x.end || Date.now(), d.end) - Math.max(x.start, d.start)), 0))} names={['night', 'naps']} colors={['var(--c1)', 'var(--c2)']} format={(v) => fmtDur(v, { short: true })} />
            </Card>}
          </Board>
        )}
        {cur === 'week' && !isPro() && <ProLockCard feature="The week view" emoji="🗓️" text="Seven days of sleep and feeds side by side, so patterns jump out." />}
        {cur === 'week' && isPro() && (
          <Card>
            <SectionTitle>Last 7 days <span class="legend inline"><span><i style={{ background: 'var(--c1)' }} />night</span><span><i style={{ background: 'var(--c2)' }} />nap</span><span><i style={{ background: 'var(--c3)' }} />feed</span></span></SectionTitle>
            <WeekRibbons sleeps={sleeps} feeds={feeds} />
          </Card>
        )}
        {cur === 'history' && <SleepHistory sleeps={sleeps} />}
      </div>
    </>
  );
  return (
    <div class="screen">
      <header class="screen-head">
        <h1>Sleep</h1>
        <ChildChip />
        <button class="fab-small" onClick={() => openSleepForm()} aria-label="Add sleep"><Icon name="plus" /></button>
      </header>
      {wide ? (
        <div class="split-wide" ref={fitCols}>
          <div class="split-main">{main}</div>
          <aside class="split-side"><SectionTitle>History</SectionTitle><SleepHistory sleeps={sleeps} /></aside>
        </div>
      ) : main}
    </div>
  );
}

