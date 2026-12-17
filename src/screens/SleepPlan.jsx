// Sleep training plan, per child (stored in `sleepPlan`, one of the CHILD_KEYS, so it syncs and backs up).
// Pick a gentle method, a start night and a pace. Each night shows tonight's step; after bedtime a quick
// log (time to settle, wake-ups, how it went) moves the plan on, and a hard night holds the step longer.
// Only offered from 6 months, in line with NHS and health visitor advice.
import { useState } from 'preact/hooks';
import { useStore, setState } from '../lib/store.js';
import { ageMonths, todayIso, fmtTime } from '../lib/format.js';
import { haptic } from '../lib/native.js';
import { Btn, Field, Segmented, Card, openSheet, toast, confirmDelete } from '../ui/kit.jsx';

export const NHS_SLEEP = 'https://www.nhs.uk/baby/caring-for-a-newborn/helping-your-baby-to-sleep/';

export const METHODS = [
  { value: 'retreat', ico: '🪑', label: 'Gradual retreat', sub: 'Sit with them as they fall asleep, moving a little further away every few nights',
    steps: ['Sit right beside the cot. A hand on them is fine, but keep talk to a quiet "shh".', 'Sit beside the cot without touching. Stay calm and quiet until they\'re asleep.', 'Move the chair halfway to the door.', 'Move the chair to the doorway.', 'Sit just outside the door where they can still see you.', 'Out of sight. Say a calm "night night" from outside if they call.'] },
  { value: 'kissing', ico: '😘', label: 'Kissing game', sub: 'Pop back for a kiss before they call, leaving longer between kisses',
    steps: ['Tuck in, promise to come back for a kiss. Pop back every few seconds at first, kissing them while they lie quietly.', 'Come back about every 30 seconds to a minute.', 'Come back about every 2 minutes.', 'Come back about every 5 minutes.', 'Goodnight kiss, then check once. Praise them in the morning.'] },
  { value: 'controlled', ico: '⏱️', label: 'Controlled comforting', sub: 'Leave for short, growing gaps, popping back briefly to reassure',
    steps: ['If they cry, wait 2 min, then 4, then 6 before popping in. Keep each visit short and calm, no picking up.', 'Wait 4 min, then 6, then 8 between check-ins.', 'Wait 6 min, then 8, then 10.', 'Wait 8 min, then 10, then 12.', 'Wait 10 min, then 12, then 14. Most babies settle by now.'] },
  { value: 'fading', ico: '🌙', label: 'Bedtime fading', sub: 'Start bedtime when they\'re truly sleepy, then bring it earlier bit by bit', steps: null },
];
const PACES = [{ value: 4, label: 'Gentle', sub: '4 nights a step' }, { value: 3, label: 'Steady', sub: '3 nights a step' }, { value: 2, label: 'Quicker', sub: '2 nights a step' }];
const HOW = ['😣', '🙁', '😐', '🙂', '😊'];
const HARD = 2; // a night rated this or lower holds the step

const toMin = (hm) => { const [h, m] = String(hm || '').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const toHm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const clock = (m) => fmtTime(new Date().setHours(0, m, 0, 0));

/** The steps for a plan (bedtime fading works them out from the two bedtimes). */
export function planSteps(p) {
  const m = METHODS.find((x) => x.value === p.method);
  if (m?.steps) return m.steps;
  const from = toMin(p.fromBed || '20:30'), to = toMin(p.toBed || '19:00');
  const n = Math.max(1, Math.ceil((from - to) / 15));
  return Array.from({ length: n + 1 }, (_, i) => { const t = Math.max(to, from - i * 15); return i === 0 ? `Bedtime at ${clock(t)}, when they're properly sleepy. Same calm routine, same wake-up time.` : t === to ? `Bedtime at ${clock(t)}, your goal. Keep the routine the same.` : `Bring bedtime to ${clock(t)}.`; });
}

/** Where the plan is up to: walks through the logged nights. A hard night doesn't count towards moving on. */
export function planState(p, today = todayIso()) {
  if (!p) return null;
  const steps = planSteps(p);
  const logs = (p.logs || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  let step = 0, nights = 0, held = false;
  logs.forEach((l) => {
    if (l.how <= HARD) { held = true; return; }
    held = false; nights++;
    if (nights >= p.pace && step < steps.length - 1) { step++; nights = 0; }
  });
  const started = today >= p.start;
  const lastDate = logs.length ? logs[logs.length - 1].date : null;
  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  return { steps, step, text: steps[step], nights, held, started, done: step === steps.length - 1 && nights >= p.pace, needLog: started && p.start < today && lastDate !== yesterday && lastDate !== today, logs };
}

export function openSleepPlan() {
  openSheet(({ close }) => <PlanForm close={close} />, { title: '🧸 Sleep plan' });
}

function PlanForm({ close }) {
  const s = useStore();
  const cur = s.sleepPlan;
  const [p, setP] = useState(() => ({ method: 'retreat', start: todayIso(), pace: 3, fromBed: '20:30', toBed: '19:00', ...cur }));
  const set = (x) => setP((y) => ({ ...y, ...x }));
  const save = () => {
    setState(() => ({ sleepPlan: { ...p, logs: cur?.method === p.method ? cur.logs || [] : [] } }));
    haptic('success'); toast('Sleep plan saved 🌙'); close();
  };
  return (
    <div class="form">
      <p class="muted small">Pick the one that feels right for your family. Stick with it, be consistent, and keep a calm bedtime routine. Talk to your health visitor if you're unsure or worried.</p>
      <div class="sp-methods">
        {METHODS.map((m) => (
          <button type="button" key={m.value} class={`sp-method glass ${p.method === m.value ? 'on' : ''}`} onClick={() => set({ method: m.value })}>
            <span class="sp-mico">{m.ico}</span><span><b>{m.label}</b><span class="muted small">{m.sub}</span></span>
          </button>
        ))}
      </div>
      {p.method === 'fading' && (
        <div class="grid2">
          <Field label="They usually fall asleep at"><input class="input" type="time" value={p.fromBed} onInput={(e) => set({ fromBed: e.currentTarget.value })} /></Field>
          <Field label="Bedtime you'd like"><input class="input" type="time" value={p.toBed} onInput={(e) => set({ toBed: e.currentTarget.value })} /></Field>
        </div>
      )}
      <Field label="Start night"><input class="input" type="date" value={p.start} onInput={(e) => set({ start: e.currentTarget.value })} /></Field>
      <Field label="Pace" hint="Moving on only after good nights. A hard night holds the step for longer.">
        <Segmented options={PACES.map((x) => ({ value: x.value, label: x.label }))} value={p.pace} onChange={(v) => set({ pace: v })} />
      </Field>
      <div class="row gap sticky-actions">
        {cur && <Btn kind="ghost" onClick={() => confirmDelete('End this sleep plan? Its nights are removed too.', () => { setState(() => ({ sleepPlan: null })); close(); }, 'End plan')}>End plan</Btn>}
        <Btn class="grow" onClick={save}>{cur ? 'Save' : 'Start plan'}</Btn>
      </div>
    </div>
  );
}

export function openPlanLog(date) {
  openSheet(({ close }) => <PlanLog date={date} close={close} />, { title: 'How did bedtime go?' });
}

function PlanLog({ date, close }) {
  const s = useStore();
  const p = s.sleepPlan;
  const def = date || new Date(Date.now() - (new Date().getHours() < 14 ? 864e5 : 0)).toISOString().slice(0, 10);
  const old = (p?.logs || []).find((l) => l.date === def);
  const [l, setL] = useState(() => ({ date: def, settle: 20, wakes: 1, how: 3, ...old }));
  const set = (x) => setL((y) => ({ ...y, ...x }));
  if (!p) return null;
  const save = () => {
    setState((st) => ({ sleepPlan: { ...st.sleepPlan, logs: [...(st.sleepPlan.logs || []).filter((x) => x.date !== l.date), { ...l, settle: +l.settle || 0, wakes: +l.wakes || 0 }] } }));
    haptic('success');
    toast(l.how <= HARD ? 'That sounded hard. We\'ll stay on this step a little longer 💛' : 'Logged. Well done for sticking with it 💛');
    close();
  };
  return (
    <div class="form">
      <Field label="Night of"><input class="input" type="date" max={todayIso()} value={l.date} onInput={(e) => set({ date: e.currentTarget.value })} /></Field>
      <Field label="Minutes to settle"><Segmented small options={[5, 10, 20, 30, 45, 60, 90].map((m) => ({ value: m, label: m === 90 ? '90+' : `${m}` }))} value={l.settle} onChange={(v) => set({ settle: v })} /></Field>
      <Field label="Wake-ups in the night"><Segmented small options={[0, 1, 2, 3, 4, 5].map((n) => ({ value: n, label: n === 5 ? '5+' : `${n}` }))} value={l.wakes} onChange={(v) => set({ wakes: v })} /></Field>
      <Field label="How did it go?">
        <div class="sp-how">{HOW.map((e, i) => <button type="button" key={i} class={`sp-face ${l.how === i + 1 ? 'on' : ''}`} onClick={() => set({ how: i + 1 })} aria-label={`${i + 1} of 5`}>{e}</button>)}</div>
      </Field>
      <Btn class="full" onClick={save}>Save</Btn>
    </div>
  );
}

/** Settling time over the plan's nights (minutes), newest on the right. */
function SettleChart({ logs }) {
  const L = logs.slice(-14);
  if (L.length < 2) return null;
  const max = Math.max(30, ...L.map((l) => l.settle));
  return (
    <>
    <small class="muted">Minutes to settle, night by night{L.some((l) => l.how <= HARD) ? ' · orange = a hard night' : ''}</small>
    <div class="sp-chart" aria-label="Minutes to settle each night">
      {L.map((l) => <span key={l.date} class={`sp-bar ${l.how <= HARD ? 'hard' : ''}`} style={{ height: `${Math.max(6, (l.settle / max) * 100)}%` }} title={`${l.date}: ${l.settle} min`}><i>{l.settle}</i></span>)}
    </div>
    </>
  );
}

/** The card on the Sleep page and (optionally) Today. */
export function SleepPlanCard({ compact, home }) {
  const s = useStore();
  const p = s.sleepPlan;
  const months = s.baby.birth ? ageMonths(s.baby.birth) : null;
  if (!p) {
    if (home) return null;
    if (months != null && months < 6) return null;
    return (
      <Card class="st-card" delay={70}>
        <button type="button" class="st-open" onClick={openSleepPlan}>
          <span class="st-ico">🌙</span>
          <span><b>Start a sleep plan</b><span class="muted small">Step-by-step, at your pace, with tonight's step and a quick log after bedtime</span></span>
          <span class="muted">›</span>
        </button>
      </Card>
    );
  }
  const st = planState(p);
  const m = METHODS.find((x) => x.value === p.method);
  return (
    <Card class="sp-card" delay={70}>
      <div class="sp-head">
        <span class="sp-mico">{m?.ico}</span>
        <div class="grow"><b>{st.started ? `Tonight · step ${st.step + 1} of ${st.steps.length}` : `Starts ${new Date(p.start + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}`}</b><div class="muted small">{m?.label}{st.held ? ' · holding this step after a hard night' : ''}</div></div>
        <button type="button" class="icon-btn" onClick={openSleepPlan} aria-label="Edit plan">⚙️</button>
      </div>
      <p class="sp-step">{st.done ? '🎉 You\'ve reached the last step. Keep the routine going the same way.' : st.text}</p>
      {!compact && <SettleChart logs={st.logs} />}
      <div class="row gap">
        <Btn kind={st.needLog ? 'primary' : 'secondary'} class="grow" onClick={() => openPlanLog()}>{st.needLog ? 'How did last night go?' : 'Log a night'}</Btn>
        {!compact && <a class="btn btn-ghost" href={NHS_SLEEP} target="_blank" rel="noopener">NHS tips ↗</a>}
      </div>
      {!compact && <p class="muted small">If they're unwell, teething or it's all feeling too much, it's fine to pause. Your health visitor can help.</p>}
    </Card>
  );
}
