// Milestones at a glance: how many of the suggested milestones in each area they've reached.
// Not a page of its own: it's a card you can add to Today (＋ Add a card → Growing).
import { Board } from '../ui/Board.jsx';
import { useStore } from '../lib/store.js';
import { Card, SectionTitle } from '../ui/kit.jsx';
import { CATEGORIES, PRESETS } from './Milestones.jsx';
import { navigate } from '../lib/nav.js';

export function MilestoneSnapshotHost() {
  const { milestones } = useStore();
  const done = new Set(milestones.map((m) => (m.title || '').toLowerCase()));
  const areas = CATEGORIES.filter((c) => c.id !== 'lang' || milestones.some((m) => m.cat === 'lang')).map((c) => {
    const list = PRESETS[c.id] || [];
    return { ...c, n: list.filter((p) => done.has(p.toLowerCase())).length, of: list.length, extra: milestones.filter((m) => m.cat === c.id).length };
  });
  // board id 'progress' and the "Milestones" title keep cards people already added to Today working
  return (
    <Board id="progress" title="Milestones">
      <Card title="Milestones" class="dev-card">
        <SectionTitle action={<button type="button" class="link small" onClick={() => navigate('milestones')}>Open ›</button>}>Milestones<span class="muted small"> · the suggested ones reached</span></SectionTitle>
        <div class="dev-areas">
          {areas.map((a) => (
            <div key={a.id} class="dev-area">
              <span class="dev-area-ico">{a.icon}</span>
              <div class="grow">
                <div class="dev-area-top"><b>{a.label}</b><small class="muted">{a.n} of {a.of}{a.extra > a.n ? ` · ${a.extra} logged` : ''}</small></div>
                <div class="cat-progress"><span style={{ width: `${(a.n / Math.max(1, a.of)) * 100}%`, background: a.color }} /></div>
              </div>
            </div>
          ))}
        </div>
        <p class="muted small">Every child goes at their own pace. These are a loose guide, not a test.</p>
      </Card>
    </Board>
  );
}
