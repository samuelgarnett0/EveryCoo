// Group pages: one tile in More holding several pages as tabs (Growing, Family life).
// Each page keeps its own screen; inside a group its title row is tucked away so the group's header leads.
import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { navigate, useBackTab } from '../lib/nav.js';
import { haptic } from '../lib/native.js';
import { ChildChip } from './Children.jsx';
import { PAGES, groupMembers, GrowthScreen } from './More.jsx';
import { MilestonesScreen } from './Milestones.jsx';
import { SchoolScreen } from './School.jsx';
import { OccasionsScreen } from './Occasions.jsx';
import { PottyPanel } from './Potty.jsx';
import { TeethPanel } from './Teeth.jsx';
import { GroupHistory } from './GroupHistory.jsx';
import { useWide } from '../ui/CardBoard.jsx';
import { fitCols } from '../lib/cols.js';
import { SectionTitle } from '../ui/kit.jsx';

// groups whose logs make one history beside the tabs on wide screens
const SIDE_HISTORY = new Set(['growing']);

const INNER = { milestones: MilestonesScreen, growth: GrowthScreen, school: SchoolScreen, occasions: OccasionsScreen, potty: PottyPanel, teeth: TeethPanel };
const TAB_LABEL = { school: (s) => (s.baby.school?.type === 'nursery' ? 'Nursery' : 'School') };
const last = {};
/** Open a group page on one of its tabs. */
export function openGroupTab(group, tab) { last[group] = tab; navigate(group); }

function GroupScreen({ id }) {
  const s = useStore();
  const g = PAGES.find((p) => p.id === id);
  const tabs = groupMembers(s, id);
  const [tab, setTab] = useState(() => last[id] || tabs[0]?.id);
  const cur = tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id;
  useBackTab(cur, (t) => { last[id] = t; setTab(t); }, tabs[0]?.id);
  const Inner = INNER[cur];
  const wide = useWide();
  const side = wide && SIDE_HISTORY.has(id);
  const body = (
    <>
      {tabs.length > 1 && (
        <div class="scroll-tabs" role="tablist">
          {tabs.map((t) => (
            <button type="button" role="tab" key={t.id} class={`chip ${cur === t.id ? 'on' : ''}`} aria-selected={cur === t.id}
              onClick={(e) => { haptic('light'); last[id] = t.id; setTab(t.id); e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }}>
              {t.emoji} {TAB_LABEL[t.id]?.(s) || t.label}
            </button>
          ))}
        </div>
      )}
      <div class="group-body" key={cur}>{Inner ? <Inner /> : null}</div>
    </>
  );
  return (
    <div class="screen group-screen">
      <header class="screen-head"><h1>{g.label}</h1><ChildChip /></header>
      {side ? (
        <div class="split-wide" ref={fitCols}>
          <div class="split-main">{body}</div>
          <aside class="split-side"><SectionTitle>History</SectionTitle><GroupHistory tabs={tabs.map((t) => t.id)} /></aside>
        </div>
      ) : body}
    </div>
  );
}

export const GrowingScreen = () => <GroupScreen id="growing" />;
export const FamilyLifeScreen = () => <GroupScreen id="family" />;
