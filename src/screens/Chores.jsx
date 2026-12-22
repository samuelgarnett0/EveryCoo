// Chores: tick off each child's jobs, coins go to Learn & Play to spend, and keeping it up unlocks 3D badges.
import { useState } from 'preact/hooks';
import { useStore, getState } from '../lib/store.js';
import { haptic, isNative } from '../lib/native.js';
import { fmtDay } from '../lib/format.js';
import { Card, Btn, SectionTitle, Field, Stepper, Chips, Segmented, Ring, openSheet, closeSheet, toast } from '../ui/kit.jsx';
import { Badge } from '../ui/Badge.jsx';
import { ChildChip } from './Children.jsx';
import { navigate } from '../lib/nav.js';
import { CHORE_IDEAS, DAY_NAMES, dayKey, choresFor, doneOn, toggleChore, saveChore, removeChore, badgesFor, choreStreak, coinsEarned } from '../lib/chores.js';
import { sendCoins, coinsSent, lpStatus } from '../lib/learnplay.js';

const who = (s) => s.baby.name || 'your little one';
const yesterday = () => dayKey(Date.now() - 864e5);

/** Tick a chore, then celebrate any badge it unlocked. */
function tick(c, k) {
  const before = new Set(badgesFor(getState()).filter((b) => b.earned).map((b) => b.id));
  const r = toggleChore(c, k);
  if (r.removed) {
    haptic('light');
    if (coinsSent().has(r.removed.id)) toast(`Unticked. The ${r.removed.coins} coins had already gone to Learn & Play`, 'warn');
    return;
  }
  haptic('success');
  sendCoins();
  const fresh = badgesFor(getState()).filter((b) => b.earned && !before.has(b.id));
  if (fresh.length) setTimeout(() => openBadgeWon(fresh), 350);
}

export function openBadgeWon(list) {
  haptic('success');
  openSheet(() => (
    <div class="bdg-won">
      {list.map((b) => (
        <div key={b.id} class="bdg-won-one">
          <Badge b={b} size={168} spin />
          <h3>{b.title}</h3>
          <p class="muted">{b.desc}</p>
        </div>
      ))}
      <Btn class="full" onClick={() => closeSheet()}>Brilliant!</Btn>
    </div>
  ), { title: list.length > 1 ? 'New badges!' : 'New badge!' });
}

function openBadge(b, name) {
  openSheet(() => (
    <div class="bdg-won">
      <div class="bdg-won-one">
        <Badge b={b} size={168} />
        <h3>{b.title}</h3>
        <p class="muted">{b.desc}</p>
        {b.earned
          ? <p class="small"><b>{name}</b> earned this {((d) => (/^(Today|Yesterday)$/.test(d) ? d.toLowerCase() : `on ${d}`))(fmtDay(new Date(`${b.earned}T12:00`).getTime()))}</p>
          : <><div class="bdg-prog"><i style={{ width: `${Math.round(b.progress * 100)}%` }} /></div>
            <p class="small">{b.streak ? `${b.have} of ${b.need} in a row so far` : `${b.have} of ${b.need}`}</p></>}
      </div>
    </div>
  ), { title: b.earned ? 'Badge' : 'Still to unlock' });
}

export function BadgeGrid({ limit }) {
  const s = useStore();
  const all = badgesFor(s);
  const won = all.filter((b) => b.earned).sort((a, b) => (a.earned < b.earned ? 1 : -1));
  const next = all.filter((b) => !b.earned && !b.off).sort((a, b) => b.progress - a.progress);
  const list = limit ? [...won, ...next].slice(0, limit) : null;
  const tile = (b, i) => (
    <div key={b.id} class="bdg-tile pop-in" style={{ '--d': `${Math.min(i, 12) * 30}ms` }}>
      <Badge b={b} size={78} onClick={() => openBadge(b, s.baby.name || 'They')} />
      <small>{b.title}</small>
      {!b.earned && <span class="bdg-mini"><i style={{ width: `${Math.round(b.progress * 100)}%` }} /></span>}
    </div>
  );
  if (list) return <div class="bdg-grid">{list.map(tile)}</div>;
  const groups = [...new Set(all.map((b) => b.group))];
  return (
    <>
      {won.length > 0 && <><SectionTitle>Earned <span class="muted small">{won.length}</span></SectionTitle><div class="bdg-grid">{won.map(tile)}</div></>}
      {groups.map((g) => {
        const items = next.filter((b) => b.group === g);
        return items.length ? <div key={g}><SectionTitle>{g}</SectionTitle><div class="bdg-grid">{items.map(tile)}</div></div> : null;
      })}
    </>
  );
}

function ChoreList({ k }) {
  const s = useStore();
  const due = choresFor(s, k);
  const done = doneOn(s, k);
  if (!due.length) return <p class="muted small">{(s.chores || []).some((c) => !c.off) ? 'Nothing on the chore table that day.' : ''}</p>;
  return (
    <div class="chore-list">
      {due.map((c, i) => {
        const on = done.has(c.id);
        const st = choreStreak(s, c, k);
        return (
          <button type="button" key={c.id} class={`chore-row pop-in ${on ? 'on' : ''}`} style={{ '--d': `${i * 30}ms` }} onClick={() => tick(c, k)} aria-pressed={on}>
            <span class="chore-emoji">{c.emoji || '✅'}</span>
            <span class="row-main"><span class="row-title">{c.name}</span><span class="row-sub">{st.cur > 1 ? `🔥 ${st.cur} in a row` : ' '}</span></span>
            <span class="chore-coins">+{c.coins} 🪙</span>
            <span class="chore-tick">{on ? '✓' : ''}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ChoresScreen() {
  const s = useStore();
  const [day, setDay] = useState('today');
  const k = day === 'today' ? dayKey() : yesterday();
  const due = choresFor(s, k);
  const done = doneOn(s, k);
  const n = due.filter((c) => done.has(c.id)).length;
  const coins = coinsEarned(s);
  const sent = coinsSent();
  const waiting = isNative ? (s.choreLog || []).filter((x) => x.coins > 0 && !sent.has(x.id)).reduce((a, x) => a + x.coins, 0) : 0;
  const active = (s.chores || []).filter((c) => !c.off);
  return (
    <div class="screen">
      <header class="screen-head"><h1>Chores</h1><ChildChip /></header>
      {!active.length ? (
        <Card class="glow-card">
          <SectionTitle>{who(s)}'s chore table</SectionTitle>
          <p class="muted small">Pick a few jobs for {who(s)}. Each one done earns coins to spend in Learn &amp; Play, and keeping it up unlocks badges: a whole week of a tidy room, every chore done for a month, and more.</p>
          <Btn class="full" onClick={() => openChoreTable()}>＋ Set up chores</Btn>
        </Card>
      ) : (
        <>
          <Card class="glow-card">
            <div class="row gap center-v">
              <Ring progress={due.length ? n / due.length : 0} size={78}><b>{n}</b><small>/{due.length}</small></Ring>
              <div class="grow">
                <b>{due.length && n === due.length ? 'All done! 🎉' : `${due.length - n} to go ${day === 'today' ? 'today' : 'yesterday'}`}</b>
                <p class="muted small">🪙 {coins} coins earned{waiting ? ` · ${waiting} waiting for Learn & Play` : ''}</p>
              </div>
            </div>
            <Segmented small options={[{ value: 'today', label: 'Today' }, { value: 'yesterday', label: 'Yesterday' }]} value={day} onChange={setDay} />
            <ChoreList k={k} />
          </Card>
          <Card>
            <BadgeGrid />
            <p class="muted small">Badges are for keeping it up, not for single chores. Tap one to see how close {who(s)} is.</p>
          </Card>
          <Btn kind="secondary" class="full" onClick={() => openChoreTable()}>✏️ Change the chore table</Btn>
        </>
      )}
      {isNative && !lpStatus().installed && active.length > 0 && <p class="muted small center">Coins wait here until Learn &amp; Play is on this phone, then go across by themselves.</p>}
    </div>
  );
}

/** Small card for the Learn & Play page. */
export function ChoresCard() {
  const s = useStore();
  const k = dayKey();
  const due = choresFor(s, k);
  const done = doneOn(s, k);
  const n = due.filter((c) => done.has(c.id)).length;
  const won = badgesFor(s).filter((b) => b.earned).length;
  return (
    <button type="button" class="settings-hero glass chores-entry" onClick={() => { haptic('light'); navigate('chores'); }}>
      <span class="sh-top"><span class="sh-ico">🧹</span><span class="sh-text"><b>Chores &amp; badges</b><small>{due.length ? `${n} of ${due.length} done today · ${won} badge${won === 1 ? '' : 's'}` : 'Jobs that earn coins for Learn & Play, and badges for keeping it up'}</small></span></span>
    </button>
  );
}

// ---------- the chore table ----------
export function openChoreTable() {
  openSheet(() => <ChoreTable />, { title: 'Chore table' });
}
function ChoreTable() {
  const s = useStore();
  const active = (s.chores || []).filter((c) => !c.off);
  const have = new Set(active.map((c) => c.name.toLowerCase()));
  const ideas = CHORE_IDEAS.filter((c) => !have.has(c.name.toLowerCase()));
  return (
    <div class="form">
      {active.length > 0 && <div class="chore-table">
        {active.map((c) => (
          <button type="button" key={c.id} class="list-row" onClick={() => openChoreForm(c)}>
            <span class="row-ico">{c.emoji}</span>
            <span class="row-main"><span class="row-title">{c.name}</span><span class="row-sub">{c.coins} coins · {(c.days || []).length === 7 ? 'every day' : (c.days || []).map((d) => DAY_NAMES[d]).join(', ')}</span></span>
          </button>
        ))}
      </div>}
      <SectionTitle>Ideas</SectionTitle>
      <div class="chips">
        {ideas.map((c) => <button type="button" key={c.name} class="chip" onClick={() => { haptic('light'); saveChore({ ...c }); toast(`${c.emoji} ${c.name} added`); }}>{c.emoji} {c.name} ＋</button>)}
      </div>
      <Btn kind="secondary" class="full" onClick={() => openChoreForm()}>＋ Your own chore</Btn>
      <p class="muted small">Coins are what each one earns in Learn &amp; Play. Taking a chore off keeps the badges already earned.</p>
    </div>
  );
}

function openChoreForm(c = null) {
  openSheet(() => <ChoreForm c={c} />, { title: c ? 'Edit chore' : 'New chore' });
}
function ChoreForm({ c }) {
  const [name, setName] = useState(c?.name || '');
  const [emoji, setEmoji] = useState(c?.emoji || '✅');
  const [coins, setCoins] = useState(c?.coins ?? 3);
  const [days, setDays] = useState(c?.days || [0, 1, 2, 3, 4, 5, 6]);
  const save = () => {
    if (!name.trim()) { toast('Give it a name', 'warn'); return; }
    if (!days.length) { toast('Pick at least one day', 'warn'); return; }
    saveChore({ ...(c || {}), name: name.trim(), emoji: [...emoji.trim()].slice(0, 2).join('') || '✅', coins, days: days.slice().sort() });
    haptic('success'); closeSheet();
  };
  return (
    <div class="form">
      <div class="row gap">
        <Field label="Picture"><input class="input chore-emoji-in" value={emoji} onInput={(e) => setEmoji(e.currentTarget.value)} maxLength={4} /></Field>
        <div class="grow"><Field label="Chore"><input class="input" value={name} placeholder="e.g. Tidy bedroom" onInput={(e) => setName(e.currentTarget.value)} maxLength={40} /></Field></div>
      </div>
      <Field label="Coins it earns"><Stepper value={coins} onChange={setCoins} step={1} min={1} max={50} unit="🪙" /></Field>
      <Field label="Which days">
        <Chips multi options={DAY_NAMES.map((d, i) => ({ value: i, label: d }))} value={days} onChange={(v) => setDays(v || [])} />
      </Field>
      <Btn class="full" onClick={save}>Save</Btn>
      {c && <Btn kind="ghost" class="full" onClick={() => { removeChore(c.id); closeSheet(); toast('Taken off the chore table'); }}>Take off the chore table</Btn>}
    </div>
  );
}
