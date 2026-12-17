// Medicines added to a bottle (sachets, powders, drops). Ticking one on a bottle logs a linked dose
// (dose.feedId or dose.madeId, feed.addedMedIds) with the same safety checks and stock tracking as any
// other dose. After 3+ days of the same habit (first, last or every bottle) it offers once to make it
// automatic, then pre-ticks it and says so.
import { useState } from 'preact/hooks';
import { getState, setState, upsert, remove, useStore } from './store.js';
import { doseWarnings, parseDose } from './stats.js';
import { earlyDoseWarning, fmtDoseAmt } from './meds.js';
import { syncMedReminders } from './medReminders.js';
import { fmtTime, DAY } from './format.js';
import { haptic } from './native.js';
import { toast, openSheet, Btn } from '../ui/kit.jsx';
import { medsForChild } from '../screens/Meds.jsx';

/** Can this medicine go in a bottle? Sachets, powders and drops can, unless switched off on the medicine. */
export const bottleable = (m) => (m.inBottle != null ? !!m.inBottle : ['sachet', 'drops', 'powder', 'scoop'].includes(m.unit) || m.form === 'powder');
export const bottleMeds = (s = getState()) => medsForChild(s).filter(bottleable);

/** The checks a normal dose would show, for a dose at time t. Danger ones block until confirmed. */
export function bottleWarnings(med, t, s = getState()) {
  const w = doseWarnings(med, s.meds, s.doses, t) || [];
  const early = earlyDoseWarning(med, s.doses, t);
  if (early) return [{ level: 'danger', title: 'Not due yet', text: `The next ${med.name} dose is due at ${fmtTime(early.dueAt)}.` }, ...w.filter((x) => x.title !== 'Too soon for another dose')];
  return w;
}

/** Log the dose that went in a bottle, taking it off the medicine's stock. Returns the dose id. */
export function giveInBottle(medId, { t, feedId, madeId, overridden = false }) {
  const s = getState();
  const med = s.meds.find((m) => m.id === medId);
  if (!med) return null;
  const amt = parseDose(med.dose) || 0;
  const tracking = med.stock?.track;
  let stockUsed = 0, prevStock = null;
  if (tracking) {
    prevStock = { remaining: med.stock.remaining, openedAt: med.stock.openedAt };
    stockUsed = Math.min(amt, +med.stock.remaining || 0);
    setState((st) => ({ meds: st.meds.map((m) => (m.id === med.id ? { ...m, stock: { ...m.stock, remaining: Math.max(0, (+m.stock.remaining || 0) - amt) } } : m)) }));
  }
  const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
  upsert('doses', { id, medId, medName: med.name, t, dose: String(med.dose || ''), unit: med.unit, note: 'Added to a bottle', overridden, bottle: 'same', stockUsed, prevStock, ...(feedId ? { feedId } : {}), ...(madeId ? { madeId } : {}) }, 't');
  setTimeout(syncMedReminders, 50);
  return id;
}

/** Take a bottle's dose back out (when the bottle is deleted and they say so). */
export function undoBottleDose(id) {
  const s = getState();
  const d = s.doses.find((x) => x.id === id);
  if (!d) return;
  const med = s.meds.find((m) => m.id === d.medId);
  if (med?.stock?.track && (d.stockUsed || d.prevStock)) {
    const latest = s.doses.filter((x) => x.medId === med.id).sort((a, b) => b.t - a.t)[0];
    setState((st) => ({ meds: st.meds.map((m) => (m.id !== med.id ? m : { ...m, stock: latest?.id === d.id && d.prevStock ? { ...m.stock, ...d.prevStock } : { ...m.stock, remaining: Math.min(+m.stock.size || Infinity, (+m.stock.remaining || 0) + (d.stockUsed || 0)) } })) }));
  }
  remove('doses', id);
  setTimeout(syncMedReminders, 50);
}

/** After deleting a bottle that had medicine in it: ask whether the dose goes too. */
export function askDeleteBottleDoses(feed) {
  const ids = (feed.addedDoseIds || []).filter((id) => getState().doses.some((d) => d.id === id));
  if (!ids.length) return;
  const names = ids.map((id) => getState().doses.find((d) => d.id === id)?.medName).filter(Boolean).join(' and ');
  openSheet(({ close }) => (
    <div class="form">
      <p>That bottle had <b>{names}</b> in it. Was the medicine given?</p>
      <Btn class="full" onClick={() => { close(); toast('Dose kept'); }}>Yes, keep the dose</Btn>
      <Btn kind="secondary" class="full" onClick={() => { ids.forEach(undoBottleDose); close(); toast('Dose deleted, and back in stock'); }}>No, delete the dose too</Btn>
    </div>
  ), { title: 'Delete the dose too?' });
}

// ---------- habits ----------
const dayKey = (t) => new Date(t).toDateString();
/** Which bottle the medicine usually goes in, from the last 3+ days: 'first' | 'last' | 'every' | null. */
export function spotPattern(medId, s = getState()) {
  const since = Date.now() - 5 * DAY;
  const all = s.feeds.filter((f) => f.type === 'bottle' && f.start > since);
  const bottles = all.filter((f) => !f.night);
  const days = [...new Set(all.slice().sort((a, b) => a.start - b.start).map((f) => dayKey(f.start)))].filter((d) => d !== dayKey(Date.now()));
  const seen = days.map((d) => {
    // "every" counts night bottles too; first and last are the day's bottles
    const has = bottles.filter((f) => dayKey(f.start) === d).sort((a, b) => a.start - b.start).map((f) => (f.addedMedIds || []).includes(medId));
    const any = all.filter((f) => dayKey(f.start) === d).map((f) => (f.addedMedIds || []).includes(medId));
    return { every: any.length > 0 && any.every(Boolean), first: has[0] && has.filter(Boolean).length === 1, last: has[has.length - 1] && has.filter(Boolean).length === 1 };
  });
  if (seen.length < 3) return null;
  const last3 = seen.slice(-3);
  return ['every', 'first', 'last'].find((k) => last3.every((x) => x[k])) || null;
}
const PATTERN_WORDS = { every: 'every bottle', first: 'the first bottle of the day', last: 'the last bottle of the day' };

/** Called after a bottle with medicine is saved: offers, once per medicine, to make the habit automatic. */
export function maybeOfferAuto(medIds) {
  medIds.forEach((id) => {
    const s = getState();
    const med = s.meds.find((m) => m.id === id);
    if (!med || med.bottleAsked) return;
    const p = spotPattern(id, s);
    if (!p) return;
    setState((st) => ({ meds: st.meds.map((m) => (m.id === id ? { ...m, bottleAsked: true } : m)) }));
    setTimeout(() => openSheet(({ close }) => (
      <div class="form">
        <p>For the last few days <b>{med.name}</b> has gone in {PATTERN_WORDS[p]}. Tick it for you automatically on those bottles?</p>
        <p class="muted small">It's still logged as a dose with the usual safety checks, and you can untick it any time.</p>
        <Btn class="full" onClick={() => { setState((st) => ({ meds: st.meds.map((m) => (m.id === id ? { ...m, bottleAuto: p } : m)) })); haptic('success'); toast('Done. It\'ll be ticked for you'); close(); }}>Yes, tick it for me</Btn>
        <Btn kind="secondary" class="full" onClick={close}>No thanks</Btn>
      </div>
    ), { title: '💊 Same as usual?' }), 900);
  });
}

/** Medicines to pre-tick on a new bottle at time t, from their automatic habit. */
export function autoPicks(t = Date.now(), s = getState()) {
  const today = s.feeds.filter((f) => f.type === 'bottle' && dayKey(f.start) === dayKey(t) && f.start < t);
  return bottleMeds(s).filter((m) => {
    if (!m.bottleAuto || m.stopped) return false;
    if (m.bottleAuto === 'every') return true;
    if (m.bottleAuto === 'first') return !today.length;
    // last: the evening's last bottle, around their usual time for it
    const lasts = [1, 2, 3].map((n) => s.feeds.filter((f) => f.type === 'bottle' && !f.night && dayKey(f.start) === dayKey(t - n * DAY)).sort((a, b) => b.start - a.start)[0]).filter(Boolean);
    if (!lasts.length) return false;
    const usual = lasts.reduce((a, f) => a + (new Date(f.start).getHours() * 60 + new Date(f.start).getMinutes()), 0) / lasts.length;
    const now = new Date(t).getHours() * 60 + new Date(t).getMinutes();
    return now >= usual - 60;
  }).map((m) => m.id);
}

/** The "Added to this bottle" picker. `value` is a list of med ids; `ok` holds the ones whose warnings were checked. */
export function BottleMedsPicker({ value, onChange, t, ok = [], onOk }) {
  const s = useStore();
  const meds = bottleMeds(s);
  if (!meds.length) return null;
  const toggle = (id) => { haptic('light'); onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]); };
  return (
    <div class="bm-pick">
      <small class="muted">💊 Added to this bottle</small>
      <div class="chips">
        {meds.map((m) => <button type="button" key={m.id} class={`chip ${value.includes(m.id) ? 'on' : ''}`} onClick={() => toggle(m.id)}>{m.name}{m.dose ? ` · ${fmtDoseAmt(m, m.dose)}` : ''}{m.bottleAuto && value.includes(m.id) ? ' ✨' : ''}</button>)}
      </div>
      {value.map((id) => {
        const m = meds.find((x) => x.id === id);
        const w = m ? bottleWarnings(m, t, s).filter((x) => x.level === 'danger') : [];
        if (!w.length) return null;
        return (
          <div key={id} class="alert dose-warn danger pop-in">
            <span>⚠️</span>
            <div><b>{m.name}: {w[0].title}</b><p>{w[0].text}</p>
              <label class="row gap small"><input type="checkbox" checked={ok.includes(id)} onChange={(e) => onOk(e.currentTarget.checked ? [...ok, id] : ok.filter((x) => x !== id))} /> I've checked, it's OK to give</label>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Before saving: any ticked medicine with a danger warning that hasn't been checked? */
export function blockedMeds(ids, ok, t, s = getState()) {
  return ids.filter((id) => { const m = s.meds.find((x) => x.id === id); return m && !ok.includes(id) && bottleWarnings(m, t, s).some((w) => w.level === 'danger'); });
}

/** Log the ticked medicines for a saved bottle. Returns { addedMedIds, addedDoseIds }. */
export function logBottleMeds(ids, ok, { t, feedId, madeId }) {
  if (!ids?.length) return {};
  const doseIds = ids.map((id) => giveInBottle(id, { t, feedId, madeId, overridden: ok.includes(id) })).filter(Boolean);
  const names = ids.map((id) => getState().meds.find((m) => m.id === id)?.name).filter(Boolean).join(' & ');
  setTimeout(() => toast(`💊 ${names} logged in the bottle`), 700);
  maybeOfferAuto(ids);
  return { addedMedIds: ids, addedDoseIds: doseIds };
}
