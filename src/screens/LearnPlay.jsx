// Learn & Play: the doorway to the children's app (EveryCoo: Learn & Play) and how they're getting on in it.
// Games and stories for children live in their own app, made under the rules for children's apps; this page
// opens it (or its Google Play page) and shows the parent time played, what they enjoy and what needs practice.
// Play & tummy time logging carries on underneath, as before.
import { useEffect, useState } from 'preact/hooks';
import { useStore, updateSettings, childList } from '../lib/store.js';
import { haptic, isNative, learnPlayOn } from '../lib/native.js';
import { fmtDur } from '../lib/format.js';
import { Card, Btn, SectionTitle, Stat } from '../ui/kit.jsx';
import { ChildChip } from './Children.jsx';
import { featureOn, PlayPanel } from './Activities.jsx';
import { ChoresCard } from './Chores.jsx';
import { onLpStatus, openLearnPlay, importProgress, progressFor, unlinkedProfiles } from '../lib/learnplay.js';

export const LP_ICON = `${import.meta.env.BASE_URL}look/learnplay-app.webp`;
const mins = (ms) => (ms >= 3600e3 ? fmtDur(ms, { short: true }) : `${Math.round(ms / 60e3)} min`);
const secs = (ms) => (ms ? `${(ms / 1000).toFixed(ms < 10e3 ? 1 : 0)}s` : '–');
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function useLp() {
  const [st, setSt] = useState(null);
  useEffect(() => onLpStatus(setSt), []);
  return st || {};
}

/** The big doorway card: open the app, or get it from Google Play. */
export function LearnPlayHero({ compact }) {
  const st = useLp();
  const have = isNative && st.installed;
  return (
    <Card class={`lp-hero ${compact ? 'compact' : ''}`}>
      <div class="lp-hero-top">
        <img class="lp-icon" src={LP_ICON} alt="" width="64" height="64" />
        <div class="grow">
          <b>EveryCoo: Learn &amp; Play</b>
          <small>Games and stories for little ones, in their own app made just for children. How they get on shows here.</small>
        </div>
      </div>
      <Btn kind={compact ? 'secondary' : 'primary'} class="full lp-open" onClick={() => { haptic('light'); openLearnPlay(); }}>{have ? '▶ Open Learn & Play' : '⬇ Get it on Google Play'}</Btn>
    </Card>
  );
}

function WeekBars({ days }) {
  const max = Math.max(...days.map((d) => d.ms), 1);
  return (
    <div class="lp-week" role="img" aria-label="Minutes played each day this week">
      {days.map((d) => (
        <span key={d.day}>
          <i style={{ height: `${Math.max(4, (d.ms / max) * 100)}%`, opacity: d.ms ? 1 : 0.25 }} />
          <small>{DAYS[new Date(d.day).getDay()]}</small>
        </span>
      ))}
    </div>
  );
}

/** Right vs not-yet as a soft split bar. */
const Split = ({ ok, no }) => (ok + no ? <span class="lp-split"><i style={{ width: `${(ok / (ok + no)) * 100}%` }} /></span> : null);

export function LearnPlayProgress() {
  const s = useStore();
  const st = useLp();
  const name = s.baby.name || 'your little one';
  const p = progressFor(s, s.baby.id);
  const loose = unlinkedProfiles(s);
  const kids = childList(s);
  useEffect(() => { importProgress(); }, []);
  if (!p.any && !loose.length) {
    return (
      <Card class="lp-empty">
        <p class="muted small">{st.installed
          ? `Nothing played yet as ${name}. In Learn & Play, pick ${name}'s profile, and time played, favourite games and what needs a bit more practice will show here.`
          : `Once ${name} plays in Learn & Play on this phone, you'll see here how long they played, what they enjoy and what needs a bit more practice. It shares with your partner through Family sharing.`}</p>
      </Card>
    );
  }
  return (
    <>
      {loose.length > 0 && (
        <Card class="lp-link">
          {loose.map((l) => (
            <div key={l.key} class="lp-link-row">
              <p class="small"><b>{l.name}</b> in Learn &amp; Play isn't matched to a child here yet. Who is it?</p>
              <div class="chips">
                {kids.map((k) => <button type="button" key={k.id} class="chip" onClick={() => { haptic('light'); updateSettings({ lpLinks: { ...(s.settings.lpLinks || {}), [l.key]: k.id } }); }}>{k.emoji || '👶'} {k.name || 'Baby'}</button>)}
                <button type="button" class="chip" onClick={() => { haptic('light'); updateSettings({ lpLinks: { ...(s.settings.lpLinks || {}), [l.key]: 'none' } }); }}>Someone else</button>
              </div>
            </div>
          ))}
        </Card>
      )}
      {p.any && (
        <>
          <Card class="glow-card">
            <SectionTitle>How {name} is getting on</SectionTitle>
            <div class="stats-grid">
              <Stat label="today" value={mins(p.todayMs)} />
              <Stat label="this week" value={mins(p.weekMs)} />
              <Stat label="sessions" value={p.weekSessions} sub="this week" />
            </div>
            <WeekBars days={p.days} />
            {p.favourites.length > 0 && <div class="hint-pill">♥ Enjoys most: <b>{p.favourites.map((g) => g.label).join(', ')}</b></div>}
          </Card>

          {(p.practise.length > 0 || p.strong.length > 0) && (
            <Card>
              {p.practise.length > 0 && <>
                <SectionTitle>Could use a bit more practice</SectionTitle>
                <div class="chips">
                  {p.practise.map((x) => <span key={x.game + x.item} class="chip lp-item">{x.item}<small class="muted">{x.game} · {x.r} of {x.r + x.w}</small></span>)}
                </div>
              </>}
              {p.strong.length > 0 && <>
                <SectionTitle>Going really well</SectionTitle>
                <div class="chips">{p.strong.map((g) => <span key={g.key} class="chip">⭐ {g.label}</span>)}</div>
              </>}
              <p class="muted small">From the last 30 days. Getting things wrong is how children learn, so "not yet" is never a bad sign.</p>
            </Card>
          )}

          {p.played.length > 0 && (
            <Card class="list-card">
              <SectionTitle>Each game <span class="muted small">last 30 days</span></SectionTitle>
              {p.played.map((g) => (
                <div key={g.key} class="lp-game">
                  <div class="lp-game-top"><b>{g.label}</b><span class="muted small">{mins(g.ms)} · {g.sessions}×</span></div>
                  {g.ok + g.no > 0
                    ? <div class="lp-game-bot"><Split ok={g.ok} no={g.no} /><span class="small">{g.ok} right · {g.no} not yet</span><span class="muted small">{secs(g.avg)} a go</span></div>
                    : <span class="muted small">Free play, no right or wrong</span>}
                </div>
              ))}
            </Card>
          )}

          {p.stories.length > 0 && (
            <Card class="list-card">
              <SectionTitle>Stories <span class="muted small">{mins(p.readMs)} · {p.storiesFinished} finished</span></SectionTitle>
              {p.stories.map((g) => (
                <div key={g.key} class="lp-game">
                  <div class="lp-game-top"><b>📖 {g.label}</b><span class="muted small">{g.sessions}× · {mins(g.ms)}</span></div>
                </div>
              ))}
            </Card>
          )}
        </>
      )}
    </>
  );
}

/** The whole page: doorway, progress, then play & tummy time logging. */
export function LearnPlayScreen() {
  const s = useStore();
  const logging = featureOn(s, 'play');
  // the Play store version: just play & tummy time for now
  if (!learnPlayOn) return <div class="screen"><header class="screen-head"><h1>Play</h1><ChildChip /></header><PlayPanel /></div>;
  return (
    <div class="screen">
      <header class="screen-head"><h1>Learn &amp; Play</h1><ChildChip /></header>
      <LearnPlayHero />
      <ChoresCard />
      <LearnPlayProgress />
      {logging && <>
        <h3 class="more-head">Play &amp; tummy time</h3>
        <PlayPanel />
      </>}
    </div>
  );
}
