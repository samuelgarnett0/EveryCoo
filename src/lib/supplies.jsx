// Nappies and wipes, counted down as nappies are logged, and kept in places (home, the changing bag,
// grandparents'…). Each item has a usual place it's taken from, a pack size for "New pack", and a low level
// per place. People who never add a place just see one count. Shared between children and synced.
import { getState, setState, uid, recordHooks } from './store.js';
import { scheduleReminder } from './native.js';
import { toast, openSheet } from '../ui/kit.jsx';

export const HOME = { id: 'home', name: 'Home', emoji: '🏠' };
export const PLACE_EMOJI = ['🏠', '👜', '🚗', '👵', '🏫', '🧳', '🏢', '🛒'];
export const allPlaces = (s = getState()) => [HOME, ...(s.places || [])];
export const placeName = (id, s = getState()) => allPlaces(s).find((p) => p.id === id)?.name || 'Home';
export const stockList = (s = getState()) => s.supplies || [];
export const inUse = (s, kind) => stockList(s).find((x) => x.kind === kind && x.on !== false);
export const itemName = (x) => (x.kind === 'nappies' && x.size ? `${x.name || 'Nappies'} · size ${x.size}` : x.name || (x.kind === 'wipes' ? 'Wipes' : 'Nappies'));

export const newStockItem = (kind) => ({
  id: uid(), kind, name: kind === 'wipes' ? 'Wipes' : 'Nappies', size: '', pack: kind === 'wipes' ? 64 : 40,
  perWet: 1, perDirty: kind === 'wipes' ? 3 : 1, usual: 'home', on: true,
  counts: { home: 0 }, lows: { home: kind === 'wipes' ? 40 : 10 },
});
export const lowFor = (x, place) => +(x.lows?.[place] ?? (place === 'home' ? (x.kind === 'wipes' ? 40 : 10) : (x.kind === 'wipes' ? 10 : 2)));
export const countAt = (x, place) => Math.max(0, +(x.counts?.[place] || 0));
export const total = (x) => Object.values(x.counts || {}).reduce((a, n) => a + Math.max(0, +n || 0), 0);

const setItem = (id, fn) => setState((s) => ({ supplies: stockList(s).map((x) => (x.id === id ? fn(x) : x)) }));
export const saveStockItem = (x) => setState((s) => ({ supplies: stockList(s).some((y) => y.id === x.id) ? stockList(s).map((y) => (y.id === x.id ? x : y)) : [...stockList(s), x] }));
export const removeStockItem = (id) => setState((s) => ({ supplies: stockList(s).filter((x) => x.id !== id) }));

/** Add or take `n` at a place; warns once when a place drops to its low level. */
export function adjust(id, place, n) {
  const before = stockList().find((x) => x.id === id);
  if (!before) return;
  const was = countAt(before, place);
  const now = Math.max(0, was + n);
  setItem(id, (x) => ({ ...x, counts: { ...x.counts, [place]: now } }));
  const low = lowFor(before, place);
  if (n < 0 && was > low && now <= low && getState().settings.stockReminders !== false) {
    const where = allPlaces().length > 1 ? ` in ${placeName(place)}` : '';
    scheduleReminder(`sup-${id}-${place}`, Date.now() + 3000, `${itemName(before)} running low${where}`, now ? `${now} left${where}. Time to restock.` : `None left${where}.`);
  }
}
export const newPack = (id, place, packs = 1) => { const x = stockList().find((y) => y.id === id); if (x) adjust(id, place, (+x.pack || 0) * packs); };
export function moveStock(id, from, to, n) {
  const x = stockList().find((y) => y.id === id);
  if (!x || from === to) return 0;
  const m = Math.min(n, countAt(x, from));
  setItem(id, (y) => ({ ...y, counts: { ...y.counts, [from]: countAt(y, from) - m, [to]: countAt(y, to) + m } }));
  return m;
}

/** What a nappy change takes: one nappy, and wipes (more for a dirty one). */
function takeFor(nappy, place) {
  const s = getState();
  const dirty = nappy.kind === 'dirty' || nappy.kind === 'mixed';
  const out = [];
  ['nappies', 'wipes'].forEach((kind) => {
    const x = inUse(s, kind);
    if (!x) return;
    const n = kind === 'nappies' ? (nappy.kind === 'dry' ? 0 : 1) : +(dirty ? x.perDirty : x.perWet) || 0;
    if (!n) return;
    const at = place || x.usual || 'home';
    adjust(x.id, at, -n);
    out.push([x.id, at, n]);
  });
  return out;
}
const giveBack = (took) => (took || []).forEach(([id, place, n]) => adjust(id, place, n));

/** Take this change from somewhere else (the quick switch after logging). */
export function takeFromPlace(nappyId, place) {
  const n = (getState().nappies || []).find((x) => x.id === nappyId);
  if (!n) return;
  giveBack(n.stock);
  const stock = takeFor(n, place);
  setState((s) => ({ nappies: s.nappies.map((x) => (x.id === nappyId ? { ...x, stock } : x)) }));
  toast(`Taken from ${placeName(place)}`);
}

export function openPickPlace(nappyId) {
  openSheet(({ close }) => (
    <div class="form">
      <div class="sup-places">
        {allPlaces().map((p) => <button type="button" key={p.id} class="chip big" onClick={() => { takeFromPlace(nappyId, p.id); close(); }}>{p.emoji} {p.name}</button>)}
      </div>
    </div>
  ), { title: 'Where was this change from?' });
}

// Every new nappy (from any button, widget or voice) takes from stock; deleting it gives it back.
recordHooks.add.nappies = (n) => {
  if (!stockList().length) return n;
  const stock = takeFor(n);
  if (!stock.length) return n;
  if (allPlaces().length > 1) {
    const where = placeName(stock[0][1]);
    setTimeout(() => toast(`Taken from ${where}`, 'info', { label: 'Change', run: () => openPickPlace(n.id) }), 1200);
  }
  return { ...n, stock };
};
recordHooks.remove.nappies = (n) => giveBack(n.stock);
