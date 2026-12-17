// Nappies & wipes stock on the Nappy page: counts per place, New pack, Moved some over, and places.
import { useState } from 'preact/hooks';
import { useStore, setState, uid } from '../lib/store.js';
import { haptic } from '../lib/native.js';
import { Btn, Field, Card, Toggle, openSheet, toast, confirmDelete, Chips } from '../ui/kit.jsx';
import { allPlaces, stockList, newStockItem, saveStockItem, removeStockItem, newPack, moveStock, countAt, lowFor, total, itemName, PLACE_EMOJI, HOME } from '../lib/supplies.jsx';

const ICON = { nappies: '🧷', wipes: '🧻' };

export function NappyStockCard() {
  const s = useStore();
  const items = stockList(s);
  const places = allPlaces(s);
  return (
    <Card class="ns-card" delay={60}>
      <div class="ns-head"><b>Nappies & wipes</b><button type="button" class="link" onClick={openPlaces}>{places.length > 1 ? `${places.length} places` : 'Add a place'}</button></div>
      {!items.length && <p class="muted small">Count down nappies and wipes as you log changes, with a warning before you run out. Add places like the changing bag to keep each one stocked.</p>}
      {items.map((x) => (
        <div key={x.id} class={`ns-item ${x.on === false ? 'off' : ''}`}>
          <button type="button" class="ns-main" onClick={() => openStockItem(x)}>
            <span class="ns-ico">{ICON[x.kind]}</span>
            <span class="grow"><b>{itemName(x)}</b>{x.on === false && <span class="tag">not in use</span>}
              <span class="ns-places">{places.filter((p) => p.id === 'home' || x.counts?.[p.id] != null).map((p) => {
                const n = countAt(x, p.id), low = n <= lowFor(x, p.id);
                return <span key={p.id} class={`ns-pl ${n === 0 ? 'bad' : low ? 'warn' : ''}`}>{places.length > 1 && `${p.emoji} `}{n}{places.length > 1 ? '' : ' left'}</span>;
              })}</span>
            </span>
          </button>
          <div class="row gap ns-acts">
            <button type="button" class="mini-btn" onClick={() => openNewPack(x)}>New pack</button>
            {places.length > 1 && <button type="button" class="mini-btn" onClick={() => openMove(x)}>Moved some over</button>}
          </div>
        </div>
      ))}
      <div class="row gap">
        <Btn kind="secondary" class="grow" onClick={() => openStockItem(newStockItem('nappies'))}>🧷 Add nappies</Btn>
        <Btn kind="secondary" class="grow" onClick={() => openStockItem(newStockItem('wipes'))}>🧻 Add wipes</Btn>
      </div>
    </Card>
  );
}

export function openStockItem(x) {
  openSheet(({ close }) => <ItemForm item={x} close={close} />, { title: `${ICON[x.kind]} ${x.kind === 'wipes' ? 'Wipes' : 'Nappies'}` });
}

function ItemForm({ item, close }) {
  const s = useStore();
  const places = allPlaces(s);
  const isNew = !stockList(s).some((y) => y.id === item.id);
  const [x, setX] = useState(() => ({ ...item }));
  const set = (p) => setX((y) => ({ ...y, ...p }));
  const num = (v) => Math.max(0, Math.round(+v || 0));
  const save = () => {
    // only one of each kind is "in use" (the size they're wearing now)
    if (x.on !== false) setState((st) => ({ supplies: stockList(st).map((y) => (y.kind === x.kind && y.id !== x.id ? { ...y, on: false } : y)) }));
    saveStockItem({ ...x, pack: num(x.pack), perWet: num(x.perWet), perDirty: num(x.perDirty) });
    haptic('success'); toast(isNew ? 'Added. It counts down as you log changes' : 'Saved'); close();
  };
  return (
    <div class="form">
      <div class="grid2">
        <Field label="Name"><input class="input" value={x.name} onInput={(e) => set({ name: e.currentTarget.value })} /></Field>
        {x.kind === 'nappies' ? <Field label="Size"><input class="input" value={x.size} onInput={(e) => set({ size: e.currentTarget.value })} placeholder="e.g. 3" /></Field>
          : <Field label="Pack size"><input class="input" type="number" inputMode="numeric" value={x.pack} onInput={(e) => set({ pack: e.currentTarget.value })} /></Field>}
      </div>
      {x.kind === 'nappies' && <Field label="Nappies in a pack"><input class="input" type="number" inputMode="numeric" value={x.pack} onInput={(e) => set({ pack: e.currentTarget.value })} /></Field>}
      {x.kind === 'wipes' && (
        <div class="grid2">
          <Field label="Wipes for a wet change"><input class="input" type="number" inputMode="numeric" value={x.perWet} onInput={(e) => set({ perWet: e.currentTarget.value })} /></Field>
          <Field label="…for a dirty one"><input class="input" type="number" inputMode="numeric" value={x.perDirty} onInput={(e) => set({ perDirty: e.currentTarget.value })} /></Field>
        </div>
      )}
      <Field label={places.length > 1 ? 'How many in each place, and when to warn' : 'How many you have, and when to warn'}>
        <div class="ns-grid">
          {places.map((p) => (
            <div key={p.id} class="ns-row">
              <span>{p.emoji} {p.name}</span>
              <input class="input" type="number" inputMode="numeric" value={countAt(x, p.id)} onInput={(e) => set({ counts: { ...x.counts, [p.id]: num(e.currentTarget.value) } })} aria-label={`${p.name} count`} />
              <label class="muted small">low at<input class="input" type="number" inputMode="numeric" value={lowFor(x, p.id)} onInput={(e) => set({ lows: { ...x.lows, [p.id]: num(e.currentTarget.value) } })} aria-label={`${p.name} low level`} /></label>
            </div>
          ))}
        </div>
      </Field>
      {places.length > 1 && <Field label="Usually taken from" hint="Logging a change takes from here. You can switch it straight after logging."><Chips options={places.map((p) => ({ value: p.id, label: `${p.emoji} ${p.name}` }))} value={x.usual || 'home'} onChange={(v) => v && set({ usual: v })} /></Field>}
      <Toggle label={x.kind === 'nappies' ? 'In use now' : 'Use these'} sub={x.kind === 'nappies' ? 'The size they\'re wearing. Changes count down this one.' : 'Changes count down these wipes'} value={x.on !== false} onChange={(v) => set({ on: v })} />
      <div class="row gap sticky-actions">
        {!isNew && <Btn kind="ghost" onClick={() => confirmDelete(`Stop counting ${itemName(x)}?`, () => { removeStockItem(x.id); close(); })}>Remove</Btn>}
        <Btn class="grow" onClick={save}>Save</Btn>
      </div>
    </div>
  );
}

function openNewPack(x) {
  openSheet(({ close }) => <PackForm x={x} close={close} />, { title: `New pack · ${itemName(x)}` });
}
function PackForm({ x, close }) {
  const places = allPlaces();
  const [p, setP] = useState(x.usual || 'home');
  const [n, setN] = useState(1);
  return (
    <div class="form">
      {places.length > 1 && <Field label="Put it in"><Chips options={places.map((q) => ({ value: q.id, label: `${q.emoji} ${q.name}` }))} value={p} onChange={(v) => v && setP(v)} /></Field>}
      <Field label="Packs"><Chips options={[1, 2, 3, 4].map((k) => ({ value: k, label: `${k} × ${x.pack}` }))} value={n} onChange={(v) => v && setN(v)} /></Field>
      <Btn class="full" onClick={() => { newPack(x.id, p, n); haptic('success'); toast(`+${n * x.pack} ${x.kind}`); close(); }}>Add {n * x.pack}</Btn>
    </div>
  );
}

function openMove(x) {
  openSheet(({ close }) => <MoveForm x={x} close={close} />, { title: 'Moved some over' });
}
function MoveForm({ x, close }) {
  const places = allPlaces();
  const [from, setFrom] = useState('home');
  const [to, setTo] = useState(places.find((p) => p.id !== 'home')?.id);
  const [n, setN] = useState(x.kind === 'wipes' ? 20 : 5);
  const opts = places.map((q) => ({ value: q.id, label: `${q.emoji} ${q.name} (${countAt(x, q.id)})` }));
  return (
    <div class="form">
      <Field label="From"><Chips options={opts} value={from} onChange={(v) => v && setFrom(v)} /></Field>
      <Field label="To"><Chips options={opts} value={to} onChange={(v) => v && setTo(v)} /></Field>
      <Field label="How many"><input class="input" type="number" inputMode="numeric" value={n} onInput={(e) => setN(Math.max(0, Math.round(+e.currentTarget.value || 0)))} /></Field>
      <Btn class="full" onClick={() => { if (from === to) { toast('Pick two different places', 'warn'); return; } const m = moveStock(x.id, from, to, n); haptic('success'); toast(`Moved ${m}`); close(); }}>Move</Btn>
    </div>
  );
}

export function openPlaces() {
  openSheet(({ close }) => <PlacesForm close={close} />, { title: 'Places' });
}
function PlacesForm({ close }) {
  const s = useStore();
  const list = s.places || [];
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('👜');
  const add = () => {
    if (!name.trim()) { toast('Add a name', 'warn'); return; }
    setState((st) => ({ places: [...(st.places || []), { id: uid(), name: name.trim(), emoji } ] }));
    setName(''); haptic('success');
  };
  return (
    <div class="form">
      <p class="muted small">Keep count of what's in the changing bag, the car or at grandparents'. Each place has its own count and low warning.</p>
      <div class="ns-plist">
        <div class="ns-prow"><span>{HOME.emoji} {HOME.name}</span></div>
        {list.map((p) => (
          <div key={p.id} class="ns-prow"><span>{p.emoji} {p.name}</span>
            <button type="button" class="mini-btn" onClick={() => confirmDelete(`Remove ${p.name}? Anything counted there is moved home.`, () => setState((st) => ({ places: (st.places || []).filter((q) => q.id !== p.id), supplies: stockList(st).map((x) => ({ ...x, counts: { ...x.counts, home: countAt(x, 'home') + countAt(x, p.id), [p.id]: undefined }, usual: x.usual === p.id ? 'home' : x.usual })) })))}>Remove</button>
          </div>
        ))}
      </div>
      <Field label="Add a place">
        <div class="emoji-grid">{PLACE_EMOJI.map((e) => <button type="button" key={e} class={`emoji-opt ${emoji === e ? 'on' : ''}`} onClick={() => setEmoji(e)}>{e}</button>)}</div>
        <div class="row gap"><input class="input" value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="e.g. Changing bag" /><Btn onClick={add}>Add</Btn></div>
      </Field>
      <Btn kind="secondary" class="full" onClick={close}>Done</Btn>
    </div>
  );
}

/** Supplies card rows (one per item, worst place first). */
export function stockSupplyRows(s, go) {
  const places = allPlaces(s);
  return stockList(s).filter((x) => x.on !== false).map((x) => {
    const at = places.filter((p) => p.id === 'home' || x.counts?.[p.id] != null);
    const lows = at.filter((p) => countAt(x, p.id) <= lowFor(x, p.id));
    const empty = at.filter((p) => countAt(x, p.id) === 0);
    const many = places.length > 1;
    return {
      key: `s:${x.id}`, ico: <span class="sup-emoji" style={{ background: 'color-mix(in srgb, #fcd34d 26%, transparent)' }}>{ICON[x.kind]}</span>,
      name: itemName(x), short: `${total(x)} left`,
      amount: many ? at.map((p) => `${p.emoji} ${countAt(x, p.id)}`).join(' · ') : `${countAt(x, 'home')} left`,
      when: null, pct: null,
      state: empty.length ? 'bad' : lows.length ? 'warn' : 'ok',
      note: lows.length && many ? `Low in ${lows.map((p) => p.name).join(', ')}` : null,
      go,
    };
  });
}
