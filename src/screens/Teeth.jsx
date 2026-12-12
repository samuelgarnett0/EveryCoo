// Teething: a chart of the 20 milk teeth to tap as each one comes through, which ones are likely next for
// their age, a "teething now" card with what helps, looking after new teeth, and the NHS's guide.
import { useState } from 'preact/hooks';
import { useStore, getState, setState, upsert, remove, uid } from '../lib/store.js';
import { ageMonths, todayIso, fmtAge } from '../lib/format.js';
import { haptic } from '../lib/native.js';
import { Card, Btn, Field, SectionTitle, Empty, openSheet, toast, confirmDelete } from '../ui/kit.jsx';
import { Icon } from '../ui/icons.jsx';
import { Board } from '../ui/Board.jsx';
import { useCardSize } from '../ui/CardBoard.jsx';
import { ChildChip } from './Children.jsx';
import { celebrate } from './Milestones.jsx';

export const TEETHING_NHS = 'https://www.nhs.uk/baby/babys-development/teething/baby-teething-symptoms/';
const TIPS_NHS = 'https://www.nhs.uk/baby/babys-development/teething/tips-for-helping-your-teething-baby/';
const CARE_NHS = 'https://www.nhs.uk/live-well/healthy-teeth-and-gums/taking-care-of-childrens-teeth/';

// Kinds of milk tooth, front to back, with the usual age range in months (upper, lower).
const KINDS = [
  { n: 1, name: 'Central incisor', short: 'Front tooth', up: [8, 12], lo: [6, 10] },
  { n: 2, name: 'Lateral incisor', short: 'Next to the front', up: [9, 13], lo: [10, 16] },
  { n: 3, name: 'Canine', short: 'Canine', up: [16, 22], lo: [17, 23] },
  { n: 4, name: 'First molar', short: 'First molar', up: [13, 19], lo: [14, 18] },
  { n: 5, name: 'Second molar', short: 'Second molar', up: [25, 33], lo: [23, 31] },
];
// Every tooth: jaw (U/L), the child's side (R/L) and kind. Drawn as if facing the child.
export const TEETH = ['U', 'L'].flatMap((jaw) => ['R', 'L'].flatMap((side) => KINDS.map((k) => ({
  id: `${jaw}${side}${k.n}`, jaw, side, kind: k,
  range: jaw === 'U' ? k.up : k.lo,
  label: `${jaw === 'U' ? 'Top' : 'Bottom'} ${side === 'R' ? 'right' : 'left'} ${k.name.toLowerCase()}`,
}))));
const byId = Object.fromEntries(TEETH.map((t) => [t.id, t]));

export const teethIn = (s = getState()) => Object.fromEntries((s.teeth || []).map((e) => [e.tooth, e]));
const teethingNow = (s = getState()) => s.baby.teething || null;
export function setTeething(on) {
  setState((s) => ({ baby: { ...s.baby, teething: on ? { since: Date.now() } : null } }));
}

/** Teeth not in yet, those most likely next first. */
export function nextTeeth(s = getState()) {
  const have = teethIn(s);
  return TEETH.filter((t) => !have[t.id]).sort((a, b) => a.range[0] - b.range[0] || a.range[1] - b.range[1] || (a.jaw === 'L' ? -1 : 1));
}

export function openTooth(id) {
  const t = byId[id];
  if (!t) return;
  openSheet(({ close }) => <ToothForm tooth={t} close={close} />, { title: `🦷 ${t.label[0].toUpperCase()}${t.label.slice(1)}` });
}

function ToothForm({ tooth, close }) {
  const cur = teethIn()[tooth.id];
  const [date, setDate] = useState(cur?.date || todayIso());
  const [note, setNote] = useState(cur?.note || '');
  const save = () => {
    if (!date) { toast('Pick a date', 'warn'); return; }
    const s = getState();
    const first = !cur && !(s.teeth || []).length;
    upsert('teeth', { id: cur?.id || uid(), tooth: tooth.id, date, t: new Date(`${date}T12:00:00`).getTime(), note: note.trim() });
    haptic('success');
    if (first && !s.milestones.some((m) => /first tooth/i.test(m.title || ''))) {
      upsert('milestones', { id: uid(), cat: 'teeth', title: 'First tooth', date, note: tooth.label[0].toUpperCase() + tooth.label.slice(1) }, null);
      celebrate();
      toast('First tooth! Added to Moments too 🦷');
    } else toast(cur ? 'Saved' : 'Tooth added 🦷');
    close();
  };
  return (
    <div class="form">
      <p class="muted small">Usually comes through at {tooth.range[0]}–{tooth.range[1]} months, but every baby is different.</p>
      <Field label="Came through on"><input class="input" type="date" value={date} max={todayIso()} onInput={(e) => setDate(e.currentTarget.value)} /></Field>
      <Field label="Note (optional)"><input class="input" value={note} placeholder="e.g. grumpy for two nights before" onInput={(e) => setNote(e.currentTarget.value)} /></Field>
      <div class="row gap">
        {cur && <Btn kind="ghost" onClick={() => confirmDelete('Remove this tooth?', () => { remove('teeth', cur.id); toast('Removed'); close(); })}>Remove</Btn>}
        <Btn class="grow" onClick={save}>{cur ? 'Save' : 'It\'s through 🦷'}</Btn>
      </div>
    </div>
  );
}

// Where each kind sits along the arch (degrees from the viewer's left), and its size.
const ANG = { 5: 168, 4: 148, 3: 127, 2: 110, 1: 97 };
const SIZE = { 5: [27, 24], 4: [25, 22], 3: [17, 19], 2: [16, 18], 1: [19, 20] };

/** The tooth chart. Teeth that are in are filled; the likely next ones have a dashed glow. */
export function ToothChart({ small = false, onTap = openTooth }) {
  const s = useStore();
  const have = teethIn(s);
  const next = new Set(nextTeeth(s).slice(0, 2).map((t) => t.id));
  const W = 300, H = 270, cx = 150;
  const pos = (t) => {
    const a0 = ANG[t.kind.n];
    const a = (t.side === 'R' ? a0 : 180 - a0) * (Math.PI / 180);
    const up = t.jaw === 'U';
    const cy = up ? 128 : 142, rx = 112, ry = 100;
    const x = cx + rx * Math.cos(a), y = up ? cy - ry * Math.sin(a) : cy + ry * Math.sin(a);
    // turn each tooth to face along the gum line
    const rot = Math.atan2((up ? -1 : 1) * ry * Math.cos(a), -rx * Math.sin(a)) * (180 / Math.PI);
    return { x, y, rot };
  };
  return (
    <svg class={`tooth-chart ${small ? 'small' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Tooth chart">
      <text x={cx} y={H / 2 - 4} class="tc-jaw" text-anchor="middle">Top</text>
      <text x={cx} y={H / 2 + 12} class="tc-jaw" text-anchor="middle">Bottom</text>
      <text x={14} y={H / 2 + 4} class="tc-side">Their right</text>
      <text x={W - 14} y={H / 2 + 4} class="tc-side" text-anchor="end">Their left</text>
      {TEETH.map((t) => {
        const p = pos(t);
        const [w, h] = SIZE[t.kind.n];
        const on = !!have[t.id];
        return (
          <g key={t.id} class={`tooth ${on ? 'on' : ''} ${next.has(t.id) ? 'next' : ''}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})`}
            onClick={() => { haptic('light'); onTap(t.id); }} role="button" aria-label={`${t.label}${on ? ', in' : ''}`}>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={t.kind.n >= 4 ? 7 : 8} />
            {on && <text y="4" text-anchor="middle" class="tooth-tick" transform={`rotate(${(-p.rot).toFixed(1)})`}>✓</text>}
          </g>
        );
      })}
    </svg>
  );
}

function ChartCard() {
  const size = useCardSize();
  const s = useStore();
  const n = (s.teeth || []).length;
  return (
    <Card class="teeth-card">
      <SectionTitle action={<span class="pill">{n}/20</span>}>Their teeth</SectionTitle>
      <ToothChart small={size === 'compact'} />
      {size !== 'compact' && <p class="muted small center">{n ? 'Tap a tooth to add it, change the date or remove it.' : 'Tap a tooth when it comes through. The dashed ones are the likely first.'}</p>}
    </Card>
  );
}

function NextCard() {
  const size = useCardSize();
  const s = useStore();
  const m = ageMonths(s.baby.birth);
  const left = nextTeeth(s);
  if (!left.length) return <Card><SectionTitle>All 20 milk teeth 🎉</SectionTitle><p class="small">That's the full set, usually by 2 to 3 years. Keep brushing twice a day.</p></Card>;
  const show = left.slice(0, size === 'big' ? 6 : size === 'compact' ? 1 : 3);
  const none = !(s.teeth || []).length;
  return (
    <Card>
      <SectionTitle>Likely next</SectionTitle>
      {show.map((t) => {
        const due = m != null && m >= t.range[0] && m <= t.range[1];
        return (
          <button type="button" key={t.id} class="teeth-next" onClick={() => openTooth(t.id)}>
            <span class="row-ico">🦷</span>
            <span class="grow"><b>{t.label[0].toUpperCase() + t.label.slice(1)}</b><small class="muted">Usually {t.range[0]}–{t.range[1]} months{due ? ' · about now' : ''}</small></span>
            <span class="foot-pill">＋</span>
          </button>
        );
      })}
      {none && m != null && <p class="muted small">{m < 4 ? 'Most babies start teething at around 6 months. Some are earlier, some after their first birthday.' : m < 13 ? `At ${fmtAge(s.baby.birth)}, the first tooth could come any time. Bottom front teeth usually come first.` : 'Some babies don\'t get their first tooth until after 12 months. If you\'re unsure, ask your health visitor or a dentist.'}</p>}
    </Card>
  );
}

const SIGNS = ['Sore, red gum where the tooth is coming through', 'A slightly raised temperature, under 38°C', 'One flushed cheek', 'A rash on their face', 'Rubbing their ear', 'Dribbling more than usual', 'Gnawing and chewing on things', 'More fretful than usual', 'Not sleeping very well'];
const HELPS = [
  'A teething ring to chew. Some can be cooled in the fridge, never the freezer, and never tie one round their neck.',
  'From 6 months, if they\'re weaning: raw fruit and veg to chew, like soft melon. Always watch them while they eat.',
  'Gently rub their gums with a clean finger, or comfort and play to take their mind off it.',
  'Wipe dribble gently to help stop a rash.',
  'If they\'re in pain: sugar-free paracetamol from 2 months or ibuprofen from 3 months, following the label.',
  'Avoid rusks and sugary foods: they can cause decay even with only a few teeth.',
];

function NowCard() {
  const size = useCardSize();
  const now = useStore((s) => teethingNow(s));
  if (!now) {
    return (
      <Card>
        <div class="row gap center-y"><span class="row-ico">😬</span><div class="grow"><b>Teething?</b><div class="muted small">Mark it to see what helps, and to remember why nights were rough.</div></div>
          <Btn kind="secondary" onClick={() => { setTeething(true); haptic('light'); toast('Marked as teething 😬'); }}>Teething</Btn></div>
      </Card>
    );
  }
  const days = Math.max(1, Math.round((Date.now() - now.since) / 864e5));
  return (
    <Card class="teeth-now">
      <SectionTitle action={<button type="button" class="foot-pill" onClick={() => { setTeething(false); toast('Teething cleared'); }}>Over it ✓</button>}>Teething · day {days}</SectionTitle>
      <ul class="tip-list">{HELPS.slice(0, size === 'compact' ? 2 : HELPS.length).map((x) => <li key={x}>{x}</li>)}</ul>
      {size !== 'compact' && <p class="muted small">A temperature of 38°C or more isn't from teething. Check them over and get advice if you're worried: NHS 111 or your GP.</p>}
    </Card>
  );
}

function CareCard() {
  const s = useStore();
  const m = ageMonths(s.baby.birth) || 0;
  const n = (s.teeth || []).length;
  return (
    <Card>
      <SectionTitle>Looking after their teeth</SectionTitle>
      <ul class="tip-list">
        <li>Brush twice a day {n ? '' : 'as soon as the first tooth comes through '}with fluoride toothpaste: {m < 36 ? 'a smear' : 'a pea-sized amount'} with at least 1,000ppm fluoride.</li>
        <li>Brush last thing at night, and encourage them to spit out rather than rinse.</li>
        <li>Register with a dentist when the teeth start coming through. NHS dental care is free for children.</li>
        <li>Keep sugary food and drinks to mealtimes, and milk or water between meals.</li>
      </ul>
      <a class="btn btn-secondary" href={CARE_NHS} target="_blank" rel="noopener">NHS: children's teeth ↗</a>
    </Card>
  );
}

function GuideCard() {
  const size = useCardSize();
  const [open, setOpen] = useState(size === 'big' ? -1 : null);
  const sections = [
    { h: 'Signs of teething', b: [...SIGNS, 'Some teeth come with no fuss at all. There\'s no evidence that teething causes diarrhoea.'] },
    { h: 'What helps', b: HELPS },
    { h: 'Teething gels and other products', b: ['There\'s little evidence gels work. Try a teething ring or sugar-free pain relief first.', 'If you use a gel, use one made for young children, from a pharmacy. General mouth gels aren\'t suitable.', 'Homeopathic products aren\'t recommended.'] },
    { h: 'The usual order', b: ['Front teeth (central incisors) at around 6 months, bottom ones first', 'Either side of the front at around 8 months', 'First molars at around 12 months', 'Canines at around 18 months', 'Second molars at around 24 months', 'Most children have all 20 milk teeth by 2 to 3 years'] },
  ];
  if (size === 'compact') return <Card><SectionTitle>Tip</SectionTitle><p class="small">{HELPS[new Date().getDate() % HELPS.length]}</p></Card>;
  return (
    <Card class="potty-guide">
      <SectionTitle>Guide</SectionTitle>
      {sections.map((g, i) => {
        const on = open === -1 || open === i;
        return (
          <div key={g.h} class={`pg-item ${on ? 'on' : ''}`}>
            <button type="button" class="pg-h" onClick={() => { haptic('light'); setOpen(on && open !== -1 ? null : i); }}>{g.h}<Icon name="chevron" size={18} /></button>
            {on && <ul class="tip-list pop-in">{g.b.map((x) => <li key={x}>{x}</li>)}</ul>}
          </div>
        );
      })}
      <div class="row gap wrap potty-links">
        <a class="btn btn-secondary" href={TEETHING_NHS} target="_blank" rel="noopener">NHS teething guide ↗</a>
        {size === 'big' && <a class="btn btn-secondary" href={TIPS_NHS} target="_blank" rel="noopener">What helps ↗</a>}
      </div>
    </Card>
  );
}

function HistoryCard() {
  const size = useCardSize();
  const s = useStore();
  const list = [...(s.teeth || [])].sort((a, b) => b.t - a.t);
  if (!list.length) return <Card><SectionTitle>History</SectionTitle><Empty icon="🦷" text="No teeth logged yet" /></Card>;
  const birth = s.baby.birth;
  return (
    <Card>
      <SectionTitle>History</SectionTitle>
      {list.slice(0, size === 'compact' ? 3 : size === 'big' ? 99 : 8).map((e) => {
        const t = byId[e.tooth];
        return (
          <button type="button" key={e.id} class="teeth-next" onClick={() => openTooth(e.tooth)}>
            <span class="row-ico">🦷</span>
            <span class="grow"><b>{t ? t.label[0].toUpperCase() + t.label.slice(1) : 'Tooth'}</b>
              <small class="muted">{new Date(e.t).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}{birth ? ` · at ${fmtAge(birth, e.t)}` : ''}{e.note ? ` · ${e.note}` : ''}</small></span>
          </button>
        );
      })}
    </Card>
  );
}

export function TeethPanel() {
  return (
    <Board id="teeth" title="Teeth">
      <ChartCard key="chart" />
      <NowCard key="now" />
      <NextCard key="next" />
      <CareCard key="care" />
      <GuideCard key="guide" />
      <HistoryCard key="history" />
    </Board>
  );
}

export function TeethScreen() {
  return (
    <div class="screen">
      <header class="screen-head"><h1>Teeth</h1><ChildChip /></header>
      <TeethPanel />
    </div>
  );
}

/** Quick log: open the chart in a sheet. */
export function openTeethQuick() {
  openSheet(() => <div class="form"><ToothChart /><p class="muted small center">Tap the tooth that's come through.</p></div>, { title: '🦷 A new tooth?' });
}
