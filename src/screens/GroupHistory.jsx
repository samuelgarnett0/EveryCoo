// Wide screens: one history list beside a group page's tabs (Growing, Everyday), like Feed, Sleep and Health.
// Each kind of log comes only from tabs that are showing, and tapping a row opens it to edit.
import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { tint } from '../lib/emojiTint.js';
import { fmtTime, fmtDay, fmtDur } from '../lib/format.js';
import { Card, SectionTitle, Chips, Empty } from '../ui/kit.jsx';
import { RowTime } from '../ui/who.jsx';
import { groupByDay } from './Feed.jsx';
import { openMilestone, openWord } from './Milestones.jsx';
import { openMoment } from './Moments.jsx';
import { openGrowth } from './Growth.jsx';
import { openTooth, TEETH } from './Teeth.jsx';
import { openPottyForm, RESULTS } from './Potty.jsx';
import { openPlay, openRead, openTv, openBath, BATH_KINDS, BATH_MOODS } from './Activities.jsx';
import { PLAY_KINDS } from '../lib/activities.js';

const dayT = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T12:00:00`).getTime() : 0);
const mins = (ms) => (ms >= 3600e3 ? fmtDur(ms, { short: true }) : `${Math.max(1, Math.round(ms / 60e3))} min`);
const clean = (label) => String(label || '').replace(/^\S+\s/, '');

/** Each source: which tab it belongs to, its chip, and how to turn its entries into rows. */
const SOURCES = {
  milestones: { label: '⭐ Moments', rows: (s) => [
    ...(s.milestones || []).filter((m) => m.date).map((m) => {
      const word = m.cat === 'vocab' || m.word;
      return { t: dayT(m.date), allDay: true, ico: word ? (m.mode === 'sign' ? '🤟' : '🗣️') : '⭐', title: word ? `"${m.word || m.title}"` : m.title, sub: word ? (m.mode === 'sign' ? 'New sign' : 'New word') : m.note || 'Milestone', open: () => (word ? openWord(m) : openMilestone(m)), id: m.id };
    }),
    ...(s.moments || []).filter((m) => m.date).map((m) => ({ t: dayT(m.date), allDay: true, ico: m.type === 'video' ? '🎬' : '📸', title: m.title || 'Key moment', sub: 'Photo or video', open: () => openMoment(m), id: m.id })),
  ] },
  growth: { label: '📏 Growth', tintK: 'growth', rows: (s) => (s.growth || []).map((g) => ({
    t: g.t, ico: '📏', title: 'Measured', sub: [g.weight && `${(+g.weight).toFixed(2).replace(/0$/, '')} kg`, g.length && `${g.length} cm tall`, g.head && `head ${g.head} cm`].filter(Boolean).join(' · '), open: () => openGrowth(g), id: g.id, allDay: true,
  })) },
  teeth: { label: '🦷 Teeth', rows: (s) => (s.teeth || []).map((e) => {
    const tooth = TEETH.find((x) => x.id === e.tooth);
    return { t: e.t || dayT(e.date), allDay: true, ico: '🦷', title: 'New tooth', sub: tooth ? tooth.label[0].toUpperCase() + tooth.label.slice(1) : e.tooth, open: () => openTooth(e.tooth), id: e.id };
  }) },
  potty: { label: '🚽 Potty', tintK: 'potty', rows: (s) => (s.potty || []).map((e) => {
    const r = RESULTS.find((x) => x.value === e.result);
    return { t: e.t, ico: r ? r.label.split(' ')[0] : '🚽', title: r ? clean(r.label) : 'Potty', sub: [e.what === 'wee' ? 'Wee' : e.what === 'poo' ? 'Poo' : e.what === 'both' ? 'Wee and poo' : '', e.note].filter(Boolean).join(' · ') || '—', open: () => openPottyForm(e), id: e.id };
  }) },
  play: { label: '🧸 Play', tintK: 'play', rows: (s) => (s.play || []).map((p) => {
    const k = PLAY_KINDS.find((x) => x.id === p.kind) || { label: 'Play', icon: '🧸' };
    return { t: p.t, ico: k.icon, title: k.label, sub: [p.min ? `${p.min} min` : '', p.note].filter(Boolean).join(' · ') || '—', open: () => openPlay(p), id: p.id };
  }) },
  books: { label: '📚 Reading', tintK: 'books', rows: (s) => (s.reads || []).map((r) => {
    const b = (s.books || []).find((x) => x.id === r.bookId);
    return { t: r.t, ico: b?.emoji || '📖', title: b?.title || r.title || 'A story', sub: r.note || 'Read together', open: () => openRead(r), id: r.id };
  }) },
  tv: { label: '📺 Screens', tintK: 'tv', rows: (s) => (s.tv || []).filter((x) => x.end).map((x) => ({
    t: x.start, ico: '📺', title: 'Screen time', sub: mins(x.end - x.start), open: () => openTv(x), id: x.id,
  })) },
  baths: { label: '🛁 Baths', tintK: 'bath', rows: (s) => (s.baths || []).map((b) => {
    const kind = BATH_KINDS.find((k) => k.value === (b.kind || (b.extras?.includes('topntail') ? 'topntail' : 'bath'))) || BATH_KINDS[0];
    return { t: b.t, ico: BATH_MOODS.find((x) => x.v === b.mood)?.e || '🛁', title: clean(kind.label) || 'Bath', sub: [b.end ? mins(b.end - b.t) : '', b.note].filter(Boolean).join(' · ') || '—', open: () => openBath(b), id: b.id };
  }) },
};

/** History for a group page: `tabs` are the group's visible tab ids. */
export function GroupHistory({ tabs }) {
  const s = useStore();
  const [kind, setKind] = useState('all');
  const [n, setN] = useState(60);
  const have = tabs.filter((t) => SOURCES[t]);
  const k = have.includes(kind) ? kind : 'all';
  const rows = (k === 'all' ? have : [k]).flatMap((id) => SOURCES[id].rows(s).map((r) => ({ ...r, src: id }))).filter((r) => r.t).sort((a, b) => b.t - a.t);
  const shown = rows.slice(0, n);
  return (
    <>
      {have.length > 1 && <Chips options={[{ value: 'all', label: 'All' }, ...have.map((id) => ({ value: id, label: SOURCES[id].label }))]} value={k} onChange={(v) => setKind(v || 'all')} />}
      {!shown.length && <Empty icon="📖" text="Nothing logged here yet." />}
      {groupByDay(shown, 't').map((g, gi) => (
        <Card key={g.day} delay={Math.min(gi, 6) * 40} class="list-card">
          <SectionTitle>{fmtDay(g.day)}</SectionTitle>
          {g.items.map((r, i) => (
            <button type="button" key={`${r.src}-${r.id || i}`} class="list-row tinted pop-in" style={{ '--d': `${Math.min(i, 10) * 30}ms`, ...tint(SOURCES[r.src].tintK || r.src) }} onClick={r.open}>
              <span class="row-ico">{r.ico}</span>
              <span class="row-main"><span class="row-title">{r.title}</span><span class="row-sub">{r.sub}</span></span>
              {!r.allDay && <RowTime x={r}>{fmtTime(r.t)}</RowTime>}
            </button>
          ))}
        </Card>
      ))}
      {rows.length > shown.length && <button type="button" class="link center-link" onClick={() => setN(n + 80)}>Show more ({rows.length - shown.length})</button>}
    </>
  );
}
