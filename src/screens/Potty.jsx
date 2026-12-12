// Potty training: one-tap logging (wee, poo, tried, accident, woke dry), a sticker chart, gentle reminders
// at the usual moments, progress over the days, and a guide that follows the NHS's current advice.
import { useState } from 'preact/hooks';
import { useStore, getState, setState, upsert, remove, uid } from '../lib/store.js';
import { fmtTime, fmtDay, fmtDur, ago, MIN, DAY } from '../lib/format.js';
import { haptic, scheduleReminder, cancelReminder } from '../lib/native.js';
import { Card, Btn, Chips, Field, Segmented, Toggle, SectionTitle, Empty, Bars, Stat, openSheet, toast, confirmDelete, useNow } from '../ui/kit.jsx';
import { Icon } from '../ui/icons.jsx';
import { Board } from '../ui/Board.jsx';
import { useCardSize } from '../ui/CardBoard.jsx';
import { tint } from '../lib/emojiTint.js';
import { RowTime } from '../ui/who.jsx';
import { ChildChip } from './Children.jsx';
import { TimeRow } from './feedForms.jsx';
import { groupByDay } from './Feed.jsx';
import { celebrate } from './Milestones.jsx';

export const POTTY_NHS = 'https://www.nhs.uk/best-start-in-life/toddler/potty-training-your-child/';
const CONSTIPATION_NHS = 'https://www.nhs.uk/conditions/constipation/';
const BEDWETTING_NHS = 'https://www.nhs.uk/conditions/bedwetting/';

export const RESULTS = [
  { value: 'yes', label: '✅ In the potty' },
  { value: 'tried', label: '🪑 Tried, nothing' },
  { value: 'accident', label: '💦 Accident' },
  { value: 'dry', label: '☀️ Woke up dry' },
];
const WHAT = [{ value: 'wee', label: '💧 Wee' }, { value: 'poo', label: '💩 Poo' }, { value: 'both', label: '💧💩 Both' }];
const WHERE = [{ value: 'potty', label: '🚽 Potty' }, { value: 'toilet', label: '🚻 Toilet' }];
const WHEN = [{ value: 'nap', label: '😴 After a nap' }, { value: 'night', label: '🌙 In the morning' }];
export const STAGES = [
  { value: 'prep', label: 'Getting ready' },
  { value: 'day', label: 'Daytime' },
  { value: 'naps', label: 'Naps' },
  { value: 'night', label: 'Nights' },
  { value: 'done', label: 'Done 🎉' },
];
const STICKERS = ['⭐', '🌟', '🦄', '🐸', '🚀', '🦖', '🌈', '🐝', '🍓', '🧸'];
// The NHS's "some things you can do" before starting
const PREP = [
  { id: 'books', text: 'Read books together about using the potty' },
  { id: 'toys', text: 'Show how it works with dolls or toys' },
  { id: 'sit', text: 'Practise sitting on the potty' },
  { id: 'talk', text: 'Talk about wees and poos as they happen' },
  { id: 'bathroom', text: 'Change nappies in the bathroom where you can' },
  { id: 'routine', text: 'Let them flush and wash hands after a change' },
  { id: 'free', text: 'Nappy-free time of about 30 minutes after a wee or poo' },
  { id: 'poos', text: 'Check poos are soft, at least every other day (not constipated)' },
  { id: 'kit', text: 'Potty or seat and step, pants, easy clothes, spare clothes' },
];
const MOMENTS = ['When they get up', 'After eating', 'Before leaving the house', 'Before naps', 'When you pass a toilet while out', 'Before bed'];

const plan = (s = getState()) => s.baby.potty || {};
export function setPotty(patch) {
  setState((s) => ({ baby: { ...s.baby, potty: { ...(s.baby.potty || {}), ...patch } } }));
}
const who = () => getState().baby.name || 'your little one';
const isWin = (e) => e.result === 'yes' || e.result === 'dry';

/** Stickers earned on the current chart (one per success, counted since the chart started). */
function chartOf(s) {
  const p = plan(s);
  const from = p.chartFrom || 0;
  const got = (s.potty || []).filter((e) => isWin(e) && e.t >= from).length;
  return { got, goal: p.goal || 10, sticker: p.sticker || '⭐', prize: p.prize || '' };
}

/** After every log: if reminders are on, offer the potty again in a while (daytime only). */
function remindAgain(from = Date.now()) {
  const p = plan();
  if (!p.remind || p.stage === 'done') { cancelReminder('potty'); return; }
  let at = from + p.remind * MIN;
  const h = new Date(at).getHours();
  if (h < 7 || h >= 19) { cancelReminder('potty'); return; }
  scheduleReminder('potty', at, 'Potty time? 🚽', `Time to offer ${who()} the potty. Praise them for trying, whatever happens.`);
}

export function logPotty(entry) {
  const s = getState();
  const before = chartOf(s).got;
  const item = { id: uid(), t: Date.now(), ...entry };
  upsert('potty', item, 't');
  if (!plan(s).started && entry.result !== 'tried') setPotty({ started: plan(s).started || Date.now(), stage: plan(s).stage && plan(s).stage !== 'prep' ? plan(s).stage : 'day' });
  remindAgain(item.t);
  if (isWin(item)) {
    const { goal, sticker, prize } = chartOf(getState());
    const got = before + 1;
    if (got === goal) { celebrate(); toast(`🎉 Sticker chart complete!${prize ? ` Time for ${prize}` : ''}`); }
    else { haptic('success'); toast(`${sticker} Sticker ${Math.min(got, goal)} of ${goal}. Well done!`); }
  } else if (item.result === 'accident') {
    haptic('light'); toast('Logged. Accidents are part of learning 💛');
  } else { haptic('light'); toast('🪑 Logged. Praise them for trying!'); }
}

// ---------------------------------------------------------------- one-tap buttons
function LogButtons({ compact }) {
  const [asked, setAsked] = useState(false);
  const st = useStore((s) => plan(s).stage);
  const go = (e) => { logPotty({ ...e, asked: asked || undefined }); setAsked(false); };
  return (
    <div class={`potty-btns ${compact ? 'compact' : ''}`}>
      <button type="button" class="pb yes" onClick={() => go({ result: 'yes', what: 'wee' })}><span>💧</span>Wee</button>
      <button type="button" class="pb yes" onClick={() => go({ result: 'yes', what: 'poo' })}><span>💩</span>Poo</button>
      <button type="button" class="pb tried" onClick={() => go({ result: 'tried' })}><span>🪑</span>Tried</button>
      <button type="button" class="pb acc" onClick={() => openPottyForm({ result: 'accident', what: 'wee', t: Date.now() }, true)}><span>💦</span>Accident</button>
      {(st === 'naps' || st === 'night' || st === 'done') && <button type="button" class="pb dry" onClick={() => go({ result: 'dry', when: new Date().getHours() < 10 ? 'night' : 'nap' })}><span>☀️</span>Woke dry</button>}
      <button type="button" class={`chip pb-asked ${asked ? 'on' : ''}`} onClick={() => { haptic('light'); setAsked(!asked); }}>🙋 They asked to go</button>
    </div>
  );
}

export function openPottyQuick() {
  openSheet(({ close }) => <div class="form" onClick={(e) => { if (e.target.closest('.pb')) setTimeout(close, 150); }}><LogButtons /><p class="muted small center">Wee and poo mean in the potty or toilet. Tap 🙋 first if they asked.</p></div>, { title: 'Potty 🚽' });
}

export function openPottyForm(initial, fresh = false) {
  openSheet(({ close }) => <PottyForm initial={initial} fresh={fresh} close={close} />, { title: initial?.id ? 'Potty' : initial?.result === 'accident' ? 'Accident 💦' : 'Potty 🚽' });
}

function PottyForm({ initial, fresh, close }) {
  const [e, setE] = useState(() => ({ t: Date.now(), result: 'yes', what: 'wee', where: plan().method || 'potty', ...initial }));
  const set = (p) => setE((x) => ({ ...x, ...p }));
  const save = () => {
    const item = { ...e, note: e.note?.trim() || '' };
    if (item.result === 'tried' || item.result === 'dry') delete item.what;
    if (item.result !== 'yes') delete item.where;
    if (item.result !== 'dry') delete item.when;
    if (!item.id) { logPotty(item); close(); return; }
    upsert('potty', item, 't'); haptic('success'); toast('Saved'); close();
  };
  return (
    <div class="form">
      {!fresh && <Field label="What happened"><Chips options={RESULTS} value={e.result} onChange={(v) => v && set({ result: v })} /></Field>}
      {(e.result === 'yes' || e.result === 'accident') && <Field label="Wee or poo"><Chips options={WHAT} value={e.what} onChange={(v) => v && set({ what: v })} /></Field>}
      {e.result === 'yes' && <Field label="Where"><Chips options={WHERE} value={e.where} onChange={(v) => v && set({ where: v })} /></Field>}
      {e.result === 'dry' && <Field label="Dry after"><Chips options={WHEN} value={e.when} onChange={(v) => set({ when: v })} /></Field>}
      {e.result === 'accident' && <p class="muted small">Stay calm, clean up together and move on. Every accident is another chance to practise.</p>}
      <Toggle label="They asked to go" sub="Or told you they needed a wee or poo" value={!!e.asked} onChange={(v) => set({ asked: v || undefined })} />
      <TimeRow value={e.t} onChange={(v) => set({ t: v })} />
      <Field label="Note (optional)"><input class="input" value={e.note || ''} placeholder="e.g. at nursery, while out" onInput={(x) => set({ note: x.currentTarget.value })} /></Field>
      <div class="row gap">
        {e.id && <Btn kind="danger" onClick={() => confirmDelete('Delete this?', () => { remove('potty', e.id); close(); })}><Icon name="trash" size={18} /></Btn>}
        <Btn class="grow" onClick={save}>Save</Btn>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- numbers
const dayStart = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
function statsFor(list, from, to) {
  const xs = list.filter((e) => e.t >= from && e.t < to);
  const yes = xs.filter((e) => e.result === 'yes').length;
  const acc = xs.filter((e) => e.result === 'accident').length;
  const tried = xs.filter((e) => e.result === 'tried').length;
  const asked = xs.filter((e) => e.asked && e.result === 'yes').length;
  return { yes, acc, tried, asked, rate: yes + acc ? yes / (yes + acc) : null };
}
/** Days in a row (up to today) with at least one success and no accidents. */
function dryStreak(list) {
  let n = 0;
  for (let d = dayStart(), i = 0; i < 366; d -= DAY, i++) {
    const x = statsFor(list, d, d + DAY);
    if (x.acc) break;
    if (!x.yes) { if (i === 0) continue; break; }   // today doesn't break the streak until something happens
    n++;
  }
  return n;
}
/** Typical gap between wees over the last week, to time the next offer. */
function weeGap(list) {
  const wees = list.filter((e) => (e.result === 'yes' || e.result === 'accident') && e.what !== 'poo' && e.t > Date.now() - 7 * DAY).map((e) => e.t).sort((a, b) => a - b);
  const gaps = [];
  for (let i = 1; i < wees.length; i++) { const g = wees[i] - wees[i - 1]; if (dayStart(wees[i]) === dayStart(wees[i - 1]) && g > 15 * MIN && g < 5 * 3600e3) gaps.push(g); }
  if (gaps.length < 3) return null;
  gaps.sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)];
}
/** The hour accidents happen most, if there's a pattern. */
function accidentHour(list) {
  const acc = list.filter((e) => e.result === 'accident' && e.t > Date.now() - 14 * DAY);
  if (acc.length < 4) return null;
  const by = {}; acc.forEach((e) => { const h = new Date(e.t).getHours(); by[h] = (by[h] || 0) + 1; by[h + 1] = (by[h + 1] || 0) + 0.5; });
  const [h, n] = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  return n >= 2.5 ? +h : null;
}

// ---------------------------------------------------------------- cards
function StartCard() {
  const s = useStore();
  const p = plan(s);
  const done = p.prep || {};
  const size = useCardSize();
  const name = s.baby.name || 'your child';
  return (
    <Card class="glow-card potty-start">
      <SectionTitle>Getting ready</SectionTitle>
      <p>Almost all children can be potty trained between <b>18 months and 2½</b>. You don't need to wait for {name} to show signs or ask. Waiting for the perfect time can mean putting it off for longer than you need to.</p>
      {size !== 'compact' && (
        <ul class="potty-prep">
          {PREP.map((x) => (
            <li key={x.id}><button type="button" class={`check-row ${done[x.id] ? 'on' : ''}`} onClick={() => { haptic('light'); setPotty({ prep: { ...done, [x.id]: !done[x.id] } }); }}><span class="tick">{done[x.id] ? '✓' : ''}</span>{x.text}</button></li>
          ))}
        </ul>
      )}
      <Field label="Using a"><Segmented options={WHERE} value={p.method || 'potty'} onChange={(v) => setPotty({ method: v })} /></Field>
      {size === 'big' && <p class="muted small">With a toilet seat and step, the step should be high enough that their knees are higher than their hips. Hard, pebbly poos or straining mean they may be constipated: talk to your health visitor or GP before stopping nappies.</p>}
      <Btn class="full" onClick={() => { haptic('success'); setPotty({ started: Date.now(), stage: 'day', chartFrom: Date.now() }); toast('🚽 Day 1! Pants on, nappies off for the day'); }}>Start potty training</Btn>
    </Card>
  );
}

function TodayCard() {
  const s = useStore();
  const now = useNow(60e3);
  const size = useCardSize();
  const list = s.potty || [];
  const p = plan(s);
  const t = statsFor(list, dayStart(now), now + 1);
  const lastWee = list.find((e) => (e.result === 'yes' || e.result === 'accident') && e.what !== 'poo');
  const lastTry = list[0];
  const gap = weeGap(list);
  const next0 = gap && lastWee && lastWee.t > dayStart(now) ? lastWee.t + gap : null;
  const next = next0 && new Date(next0).getHours() < 19 && new Date(now).getHours() < 19 ? next0 : null;   // daytime hints only
  const dayN = p.started ? Math.floor((dayStart(now) - dayStart(p.started)) / DAY) + 1 : null;
  return (
    <Card class="glow-card potty-today">
      <div class="row gap potty-head">
        <b class="grow">{dayN ? `Day ${dayN}` : 'Potty'}{p.stage && p.stage !== 'prep' ? ` · ${STAGES.find((x) => x.value === p.stage)?.label}` : ''}</b>
        {lastTry && <span class="muted small">last {ago(lastTry.t)}</span>}
      </div>
      <LogButtons compact={size === 'compact'} />
      {size !== 'compact' && (
        <div class="stats-grid">
          <Stat label="in the potty today" value={t.yes} />
          <Stat label="accidents" value={t.acc} />
          <Stat label="tries" value={t.tried} />
        </div>
      )}
      {size !== 'compact' && next && <p class="muted small potty-next">{next > now ? `Wees are about every ${fmtDur(gap, { short: true })}: next likely around ${fmtTime(next)}` : `It's been ${fmtDur(now - lastWee.t, { short: true })} since the last wee: a good time to offer the potty`}</p>}
    </Card>
  );
}

function StickerCard() {
  const s = useStore();
  const size = useCardSize();
  const { got, goal, sticker, prize } = chartOf(s);
  const full = got >= goal;
  const [edit, setEdit] = useState(false);
  return (
    <Card class={`potty-stickers ${full ? 'full' : ''}`}>
      <SectionTitle action={<button type="button" class="link small" onClick={() => setEdit(!edit)}>{edit ? 'Done' : 'Change'}</button>}>Sticker chart</SectionTitle>
      {size === 'compact' ? <div class="sticker-sum"><span>{sticker}</span><b>{Math.min(got, goal)}</b> of {goal}{prize ? ` · then ${prize}` : ''}</div> : (
        <div class={`sticker-grid ${size}`}>{Array.from({ length: goal }, (_, i) => <span key={i} class={i < got ? 'on pop-in' : ''} style={{ '--d': `${i * 30}ms` }}>{i < got ? sticker : ''}</span>)}</div>
      )}
      {size !== 'compact' && <p class="muted small">{full ? `Chart complete! ${prize ? `Time for ${prize} 🎉` : 'Time for a treat 🎉'}` : `A sticker for every wee or poo in the potty${prize ? `. ${goal - got} more until ${prize}` : ''}.`}</p>}
      {full && <Btn class="full" onClick={() => { haptic('success'); setPotty({ chartFrom: Date.now() }); toast('New chart started ✨'); }}>Start a new chart</Btn>}
      {edit && (
        <div class="form">
          <Field label="Sticker"><div class="chips">{STICKERS.map((x) => <button type="button" key={x} class={`chip ${x === sticker ? 'on' : ''}`} onClick={() => setPotty({ sticker: x })}>{x}</button>)}</div></Field>
          <Field label="Stickers to fill the chart"><Segmented options={[5, 10, 15, 20].map((n) => ({ value: n, label: String(n) }))} value={goal} onChange={(v) => setPotty({ goal: v })} /></Field>
          <Field label="The treat at the end (optional)"><input class="input" value={prize} placeholder="e.g. a trip to the park" onInput={(e) => setPotty({ prize: e.currentTarget.value })} /></Field>
        </div>
      )}
    </Card>
  );
}

function ProgressCard() {
  const s = useStore();
  const size = useCardSize();
  const list = s.potty || [];
  const now = Date.now();
  const week = statsFor(list, dayStart(now) - 6 * DAY, now + 1);
  const prev = statsFor(list, dayStart(now) - 13 * DAY, dayStart(now) - 6 * DAY);
  const streak = dryStreak(list);
  const hour = accidentHour(list);
  const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)}%`);
  return (
    <Card>
      <SectionTitle>Progress</SectionTitle>
      {size !== 'compact' && (
        <div class="stats-grid">
          <Stat label="success this week" value={pct(week.rate)} sub={prev.rate != null && week.rate != null ? `${week.rate >= prev.rate ? '▲' : '▼'} from ${pct(prev.rate)}` : 'wees & poos in the potty'} />
          <Stat label="accident-free days" value={streak} sub="in a row" />
          <Stat label="asked themselves" value={week.yes ? pct(week.asked / week.yes) : '—'} sub="of successes" />
        </div>
      )}
      <Bars perDay={(d) => { const x = statsFor(list, d.start, d.end); return [x.yes, x.acc]; }} colors={['#22c55e', '#f59e0b']} names={['In the potty', 'Accidents']} unitLabel="a day" format={(v) => Math.round(v * 10) / 10} />
      {size === 'big' && (
        <ul class="tip-list">
          {hour != null && <li>Accidents happen most around <b>{fmtTime(new Date().setHours(hour, 0, 0, 0))}</b>: try offering the potty a little before then.</li>}
          {week.tried > week.yes * 2 && <li>Lots of tries with nothing: that's fine. Try at the usual moments (after meals, before going out) rather than very often.</li>}
          <li>Praise every try, not just successes. Confidence is what makes it stick.</li>
        </ul>
      )}
    </Card>
  );
}

function PlanCard() {
  const s = useStore();
  const p = plan(s);
  const size = useCardSize();
  return (
    <Card>
      <SectionTitle>Plan & reminders</SectionTitle>
      <Field label="Stage"><Chips options={STAGES} value={p.stage || 'prep'} onChange={(v) => { if (!v) return; setPotty({ stage: v }); if (v === 'done') { celebrate(); cancelReminder('potty'); toast(`🎉 ${who()} is potty trained!`); } }} /></Field>
      <Field label="Remind me to offer the potty" hint="After each log, between 7am and 7pm. The usual moments matter most (below).">
        <Segmented options={[{ value: 0, label: 'Off' }, { value: 30, label: '30m' }, { value: 45, label: '45m' }, { value: 60, label: '1h' }, { value: 90, label: '1½h' }]} value={p.remind || 0} onChange={(v) => { setPotty({ remind: v }); if (v) remindAgain(); else cancelReminder('potty'); }} />
      </Field>
      {size !== 'compact' && (
        <>
          <p class="small"><b>Good moments to try</b></p>
          <div class="chips static">{MOMENTS.map((m) => <span key={m} class="chip">{m}</span>)}</div>
        </>
      )}
    </Card>
  );
}

const GUIDE = [
  { h: 'The 5 steps', b: ['Tell them what\'s happening: pick a fairly calm time, without lots of other changes.', 'Stop nappies during the day, even pull-ups, and switch to pants. Pants help them notice being wet. Keep nappies for naps and nights for now.', 'Use the potty regularly as part of the day: when they get up, after eating, before going out, before naps, when you pass a toilet, and before bed. Don\'t wait for them to tell you.', 'Praise their efforts, whether or not anything happens: a clap, a sticker or a reward chart.', 'Build confidence: let them wipe, flush, wash hands, pull pants up and down, and choose their pants.'] },
  { h: 'Signs they need to go', b: ['Telling you they need a wee or poo, or that they\'re wet or dirty.', 'Fidgeting, going quiet or pulling faces.', 'Some children don\'t show signs, and that\'s okay too: keep to the routine.'] },
  { h: 'Accidents', b: ['Accidents are a normal part of learning and happen to most children.', 'Try not to get angry or upset. Stay calm, clean up together and move on.', 'Easy clothes help: joggers or leggings rather than buttons, zips or tights.'] },
  { h: 'Out and about', b: ['Take plenty of changes of clothes and a travel potty if you have one.', 'A washable, absorbent car seat liner saves a lot of cleaning.', 'Offer the potty before leaving and whenever you pass a toilet.'] },
  { h: 'Naps and nights', b: ['Once they\'re regularly dry after naps, try pants at nap time.', 'Encourage a wee before sleep and again on waking.', 'Staying dry at night comes after daytime and happens naturally over time: it isn\'t something you need to teach. Log "Woke dry" to watch it happen.'] },
  { h: 'If it\'s hard going', b: ['Struggling to sit long enough? Read a short book or sing a song together.', 'Bothered by flushing or smells? Ear defenders or a peppermint, lavender or lemon scent can help.', 'Starting nursery, moving house or a new baby can set things back. Keep routines as steady as you can.', 'Tell nursery or your childminder your plan, so everyone does the same thing.'] },
  { h: 'Getting help', b: ['You can talk to your health visitor or GP at any time, including at the 2 to 2½ year review.', 'Hard, dry or pebbly poos, or straining, can mean constipation: get help before stopping nappies.', 'Children with special educational needs can still learn toileting skills; they may need more time and support.'] },
];

function GuideCard() {
  const size = useCardSize();
  const [open, setOpen] = useState(size === 'big' ? -1 : null);
  if (size === 'compact') {
    const tip = GUIDE[new Date().getDate() % GUIDE.length];
    return <Card><SectionTitle>Tip</SectionTitle><p class="small"><b>{tip.h}:</b> {tip.b[0]}</p></Card>;
  }
  return (
    <Card class="potty-guide">
      <SectionTitle>Guide</SectionTitle>
      {GUIDE.map((g, i) => {
        const on = open === -1 || open === i;
        return (
          <div key={g.h} class={`pg-item ${on ? 'on' : ''}`}>
            <button type="button" class="pg-h" onClick={() => { haptic('light'); setOpen(on && open !== -1 ? null : i); }}>{g.h}<Icon name="chevron" size={18} /></button>
            {on && <ul class="tip-list pop-in">{g.b.map((x) => <li key={x}>{x}</li>)}</ul>}
          </div>
        );
      })}
      <div class="row gap wrap potty-links">
        <a class="btn btn-secondary" href={POTTY_NHS} target="_blank" rel="noopener">NHS potty training guide ↗</a>
        {size === 'big' && <a class="btn btn-secondary" href={CONSTIPATION_NHS} target="_blank" rel="noopener">Constipation ↗</a>}
        {size === 'big' && <a class="btn btn-secondary" href={BEDWETTING_NHS} target="_blank" rel="noopener">Bedwetting ↗</a>}
      </div>
    </Card>
  );
}

const rowIcon = (e) => (e.result === 'yes' ? (e.what === 'poo' ? '💩' : e.what === 'both' ? '🌟' : '💧') : e.result === 'tried' ? '🪑' : e.result === 'dry' ? '☀️' : '💦');
const rowTitle = (e) => (e.result === 'yes' ? `${WHAT.find((w) => w.value === e.what)?.label.replace(/^\S+ /, '') || 'Wee'} in the ${e.where || 'potty'}` : e.result === 'tried' ? 'Tried, nothing this time' : e.result === 'dry' ? `Woke up dry${e.when === 'nap' ? ' after a nap' : ''}` : `Accident${e.what ? ` (${e.what === 'both' ? 'wee and poo' : e.what})` : ''}`);

function HistoryCard() {
  const list = useStore((s) => s.potty || []);
  const size = useCardSize();
  const days = groupByDay(list.slice(0, 200), 't').slice(0, size === 'compact' ? 1 : size === 'big' ? 14 : 4);
  if (!list.length) return <Empty icon="🚽" text="Nothing logged yet. Tap Wee, Poo, Tried or Accident above." />;
  return (
    <Card class="list-card">
      <SectionTitle>History</SectionTitle>
      {days.map((g) => (
        <div key={g.day}>
          <p class="muted small pg-day">{fmtDay(g.day)} · {statsFor(g.items, 0, Infinity).yes} in the potty, {statsFor(g.items, 0, Infinity).acc} accident{statsFor(g.items, 0, Infinity).acc === 1 ? '' : 's'}</p>
          {g.items.map((e, i) => (
            <button type="button" key={e.id} class="list-row tinted pop-in" style={{ '--d': `${Math.min(i, 12) * 30}ms`, ...tint('potty', e.result === 'accident' ? '#f59e0b' : e.result === 'tried' ? '#94a3b8' : null) }} onClick={() => openPottyForm(e)}>
              <span class="row-ico">{rowIcon(e)}</span>
              <span class="row-main"><span class="row-title">{rowTitle(e)}{e.asked ? ' 🙋' : ''}</span>{size !== 'compact' && (e.note || e.asked) && <span class="row-sub">{[e.asked && 'They asked', e.note].filter(Boolean).join(' · ')}</span>}</span>
              <RowTime x={e}>{fmtTime(e.t)}</RowTime>
            </button>
          ))}
        </div>
      ))}
    </Card>
  );
}

export function PottyPanel() {
  const p = useStore((s) => plan(s));
  const started = !!p.started && p.stage !== 'prep';
  return (
    <Board id="potty" title="Potty training">
      {!started && <StartCard key="start" />}
      <TodayCard key="today" />
      <StickerCard key="stickers" />
      <ProgressCard key="progress" />
      <PlanCard key="plan" />
      <GuideCard key="guide" />
      <HistoryCard key="history" />
    </Board>
  );
}

export function PottyScreen() {
  return (
    <div class="screen">
      <header class="screen-head"><h1>Potty training</h1><ChildChip /></header>
      <PottyPanel />
    </div>
  );
}
