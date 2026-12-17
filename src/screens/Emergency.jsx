// Emergency card: the details a paramedic, A&E or a new carer needs, one tap away.
// Stored on the child's own `baby` object (so it syncs and backs up with them). Free.
import { useState, useEffect } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { useStore, getState, childList, updateChild } from '../lib/store.js';
import { fmtAge, DAY } from '../lib/format.js';
import { haptic, shareOrDownload } from '../lib/native.js';
import { onBack } from '../lib/nav.js';
import { Btn, Field, Card, openSheet, closeAllSheets, toast } from '../ui/kit.jsx';
import { medsForChild } from './Meds.jsx';
import { fmtDoseAmt } from '../lib/meds.js';
import { SEVERITIES, allergenLabel } from './Allergy.jsx';
import { Avatar } from './Children.jsx';

export const BLOOD = ['', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Not known'];

/** A child's own data, whether they're the one being tracked now or not. */
const dataFor = (s, id) => (id === s.baby.id ? s : s.profiles?.[id]) || s;

/** NHS numbers are 10 digits, written 3 3 4. */
export const fmtNhs = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : String(v || ''); };
/** NHS numbers carry a check digit (mod 11), so typos can be caught. */
export function nhsValid(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (d.length !== 10) return false;
  const sum = [...d.slice(0, 9)].reduce((a, c, i) => a + +c * (10 - i), 0);
  const chk = 11 - (sum % 11);
  return (chk === 11 ? 0 : chk) === +d[9] && chk !== 10;
}

const dobText = (b) => (b.birth ? `${new Date(b.birth + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} (${fmtAge(b.birth)} old)` : '');

/** Everything shown on the card, worked out from the child's data. */
export function emergencyInfo(s, id) {
  const d = dataFor(s, id);
  const b = d.baby;
  const e = b.emergency || {};
  const allergies = (d.allergies || []).filter((a) => a.status !== 'outgrown').map((a) => {
    const sev = SEVERITIES.find((v) => v.value === a.severity);
    return { name: allergenLabel(a), sev: sev?.label || '', bad: a.severity === 'severe' || a.severity === 'anaphylaxis', plan: a.plan || '', color: sev?.color };
  });
  const since = Date.now() - 14 * DAY;
  const doses = d.doses || [];
  const meds = medsForChild(s, id).filter((m) => m.kind === 'required' || m.schedule?.length || doses.some((x) => x.medId === m.id && x.t > since)).map((m) => {
    const last = doses.filter((x) => x.medId === m.id).sort((a, c) => c.t - a.t)[0];
    const amt = m.dose || last?.dose;
    const how = m.schedule?.length ? `at ${m.schedule.join(', ')}` : m.kind === 'required' ? 'regular' : 'recently, as needed';
    return { name: m.name, dose: amt ? fmtDoseAmt(m, amt) : '', how, last: last?.t };
  });
  const parents = (e.parents || []).filter((p) => p.name || p.phone);
  return { b, e, allergies, meds, parents, empty: !e.nhs && !e.gp && !parents.length };
}

// ---------- full-screen card ----------
let open = null;
const subs = new Set();
const setOpen = (v) => { open = v; subs.forEach((f) => f(v)); };
export function openEmergency(id = getState().baby.id) { haptic('medium'); closeAllSheets(); setOpen(id); }

export function EmergencyHost() {
  const [id, setId] = useState(open);
  useEffect(() => { subs.add(setId); return () => subs.delete(setId); }, []);
  return id ? createPortal(<EmergencyCard id={id} />, document.body) : null;
}

const Tel = ({ n }) => (n ? <a class="em-tel" href={`tel:${String(n).replace(/[^\d+]/g, '')}`}>📞 {n}</a> : null);

function EmergencyCard({ id }) {
  const s = useStore();
  useEffect(() => {
    const k = (ev) => { if (ev.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', k);
    const un = onBack(() => setOpen(null));
    return () => { un(); window.removeEventListener('keydown', k); };
  }, []);
  if (!childList(s).some((k) => k.id === id)) { setTimeout(() => setOpen(null)); return null; }
  const { b, e, allergies, meds, parents, empty } = emergencyInfo(s, id);
  return (
    <div class="em-screen" role="dialog" aria-label="Emergency card">
      <div class="em-top">
        <span class="em-badge">🆘 Emergency card</span>
        <button type="button" class="em-x" onClick={() => setOpen(null)} aria-label="Close">✕</button>
      </div>
      <div class="em-body">
        <div class="em-who">
          <Avatar child={b} size={64} />
          <div><div class="em-name">{b.name || 'Baby'}</div>{b.birth && <div class="em-dob">Born {dobText(b)}</div>}</div>
        </div>
        {empty && <div class="em-empty"><p>Nothing added yet. Add their NHS number, GP and who to call, so it's ready if you ever need it.</p><Btn onClick={() => openEmergencyEditor(id)}>Add details</Btn></div>}
        {e.nhs && <div class="em-row"><span class="em-k">NHS number</span><span class="em-v em-mono">{fmtNhs(e.nhs)}</span></div>}
        {e.blood && <div class="em-row"><span class="em-k">Blood group</span><span class="em-v">{e.blood}</span></div>}
        <div class={`em-row ${allergies.some((a) => a.bad) ? 'em-alert' : ''}`}>
          <span class="em-k">Allergies</span>
          {allergies.length ? allergies.map((a) => (
            <div key={a.name} class="em-v"><b>{a.name}</b>{a.sev && <span class="em-sev" style={{ '--sev': a.color }}>{a.sev}</span>}{a.plan && <div class="em-small">If they react: {a.plan}</div>}</div>
          )) : <span class="em-v">None known</span>}
        </div>
        <div class="em-row">
          <span class="em-k">Medicines</span>
          {meds.length ? meds.map((m) => <div key={m.name} class="em-v"><b>{m.name}</b>{m.dose && ` · ${m.dose}`}<div class="em-small">{m.how}</div></div>) : <span class="em-v">None regular</span>}
        </div>
        {(e.gp || e.gpPhone) && <div class="em-row"><span class="em-k">GP surgery</span><span class="em-v">{e.gp}</span><Tel n={e.gpPhone} /></div>}
        {parents.length > 0 && <div class="em-row"><span class="em-k">Parents / who to call</span>{parents.map((p, i) => <div key={i} class="em-v"><b>{p.name}</b>{p.rel && <span class="em-small"> · {p.rel}</span>} <Tel n={p.phone} /></div>)}</div>}
        {e.notes && <div class="em-row"><span class="em-k">Other notes</span><span class="em-v">{e.notes}</span></div>}
        <p class="em-foot">In an emergency call 999. For urgent advice call NHS 111.</p>
      </div>
      <div class="em-actions">
        <Btn kind="secondary" onClick={() => openEmergencyEditor(id)}>Edit</Btn>
        <Btn kind="secondary" onClick={() => shareEmergencyPdf(id)}>Share as PDF</Btn>
      </div>
    </div>
  );
}

// ---------- editor ----------
export function openEmergencyEditor(id = getState().baby.id) {
  const b = childList(getState()).find((k) => k.id === id);
  // The card sits above the app's sheets, so step out of it while editing and come back after saving.
  const back = open === id;
  setOpen(null);
  openSheet(({ close }) => <EmergencyEditor id={id} close={() => { close(); if (back) setTimeout(() => setOpen(id), 260); }} />, { title: `🆘 ${b?.name || 'Baby'}'s emergency card` });
}

function EmergencyEditor({ id, close }) {
  const s = getState();
  const kids = childList(s);
  const b = kids.find((k) => k.id === id) || s.baby;
  // Siblings usually share parents and a GP, so start from theirs.
  const sib = kids.find((k) => k.id !== id && k.emergency)?.emergency || {};
  const [e, setE] = useState(() => {
    const cur = b.emergency || {};
    return { nhs: '', blood: '', notes: '', gp: sib.gp || '', gpPhone: sib.gpPhone || '', ...cur, parents: (cur.parents || sib.parents || []).concat([{ name: '', phone: '', rel: '' }]).slice(0, Math.max(2, (cur.parents || sib.parents || []).length + 1)) };
  });
  const set = (p) => setE((x) => ({ ...x, ...p }));
  const setP = (i, p) => setE((x) => { const ps = x.parents.slice(); ps[i] = { ...ps[i], ...p }; if (i === ps.length - 1 && (ps[i].name || ps[i].phone) && ps.length < 6) ps.push({ name: '', phone: '', rel: '' }); return { ...x, parents: ps }; });
  const nhsDigits = e.nhs.replace(/\D/g, '');
  const nhsBad = nhsDigits.length > 0 && !nhsValid(e.nhs);
  const save = () => {
    haptic('success');
    updateChild(id, { emergency: { ...e, nhs: nhsDigits.length === 10 ? nhsDigits : e.nhs.trim(), parents: e.parents.filter((p) => p.name || p.phone) } });
    toast('Emergency card saved');
    close();
  };
  return (
    <div class="form">
      <p class="muted small">Allergies come from the Allergies page and medicines from Health, so they stay up to date by themselves.</p>
      <Field label="NHS number" hint={nhsBad ? 'That doesn\'t look like a valid NHS number. Check the red book or NHS App.' : 'In the red book (PCHR) or the NHS App'}>
        <input class="input" inputMode="numeric" value={e.nhs} onInput={(ev) => set({ nhs: ev.currentTarget.value })} placeholder="e.g. 943 476 5919" />
      </Field>
      <Field label="Date of birth" hint="Change it in their child profile">
        <input class="input" value={dobText(b) || 'Not set'} disabled />
      </Field>
      <Field label="GP surgery"><input class="input" value={e.gp} onInput={(ev) => set({ gp: ev.currentTarget.value })} placeholder="e.g. Riverside Surgery" /></Field>
      <Field label="GP phone"><input class="input" type="tel" value={e.gpPhone} onInput={(ev) => set({ gpPhone: ev.currentTarget.value })} /></Field>
      <Field label="Blood group (optional)">
        <select class="input" value={e.blood} onChange={(ev) => set({ blood: ev.currentTarget.value })}>{BLOOD.map((x) => <option key={x} value={x}>{x || 'Not added'}</option>)}</select>
      </Field>
      <Field label="Parents / who to call">
        <div class="em-parents">
          {e.parents.map((p, i) => (
            <div key={i} class="em-prow">
              <input class="input" value={p.name} onInput={(ev) => setP(i, { name: ev.currentTarget.value })} placeholder="Name" />
              <input class="input" type="tel" value={p.phone} onInput={(ev) => setP(i, { phone: ev.currentTarget.value })} placeholder="Phone" />
            </div>
          ))}
        </div>
      </Field>
      <Field label="Other notes (optional)" hint="e.g. conditions, equipment, how they communicate">
        <textarea class="input" rows={3} value={e.notes} onInput={(ev) => set({ notes: ev.currentTarget.value })} />
      </Field>
      <div class="row gap sticky-actions"><Btn class="grow" onClick={save}>Save</Btn></div>
    </div>
  );
}

// ---------- PDF (free, unlike the other reports) ----------
export async function shareEmergencyPdf(id = getState().baby.id) {
  const s = getState();
  const { b, e, allergies, meds, parents } = emergencyInfo(s, id);
  const blocks = [
    { t: 'title', text: `Emergency card - ${b.name || 'Baby'}` },
    { t: 'sub', text: 'In an emergency call 999. For urgent advice call NHS 111.' },
    ...allergies.filter((a) => a.bad).map((a) => ({ t: 'warn', text: `${a.name.toUpperCase()} - ${a.sev}.${a.plan ? ` If they react: ${a.plan}` : ''}` })),
    { t: 'kv', rows: [
      ['Name', b.name || '-'],
      ['Date of birth', dobText(b) || '-'],
      ['NHS number', e.nhs ? fmtNhs(e.nhs) : '-'],
      ...(e.blood ? [['Blood group', e.blood]] : []),
      ['GP surgery', [e.gp, e.gpPhone].filter(Boolean).join(' - ') || '-'],
    ] },
    { t: 'h', text: 'Allergies' },
    allergies.length ? { t: 'table', head: ['Allergy', 'Severity', 'If they react'], rows: allergies.map((a) => [a.name, a.sev, a.plan]) } : { t: 'p', text: 'None known.' },
    { t: 'h', text: 'Current and regular medicines' },
    meds.length ? { t: 'table', head: ['Medicine', 'Dose', 'When'], rows: meds.map((m) => [m.name, m.dose, m.how]) } : { t: 'p', text: 'None regular.' },
    { t: 'h', text: 'Parents / who to call' },
    parents.length ? { t: 'table', head: ['Name', 'Phone'], rows: parents.map((p) => [p.name, p.phone]) } : { t: 'p', text: '-' },
    ...(e.notes ? [{ t: 'h', text: 'Other notes' }, { t: 'p', text: e.notes }] : []),
    { t: 'small', text: `Made with EveryCoo on ${new Date().toLocaleDateString('en-GB')}. Medicines and allergies are as logged in the app - check with a parent.` },
  ];
  try {
    toast('Making the PDF…');
    const { toPdf } = await import('../lib/reports.js');
    const blob = await toPdf(blocks, b);
    await shareOrDownload(`emergency-card-${(b.name || 'baby').toLowerCase().replace(/\W+/g, '-')}.pdf`, blob, 'Emergency card');
  } catch (err) { toast('Couldn\'t make the PDF', 'warn'); }
}

// ---------- Today card ----------
export function EmergencyTodayCard() {
  const s = useStore();
  const { b, allergies, meds, empty, e } = emergencyInfo(s, s.baby.id);
  return (
    <Card class="em-card" onClick={() => openEmergency()}>
      <div class="row gap">
        <span class="em-card-ico">🆘</span>
        <div class="grow">
          <b>Emergency card</b>
          <div class="muted small">{empty ? `Add ${b.name || 'baby'}'s NHS number, GP and who to call` : [e.nhs && `NHS ${fmtNhs(e.nhs)}`, allergies.length ? `${allergies.length} allerg${allergies.length > 1 ? 'ies' : 'y'}` : 'No allergies', meds.length && `${meds.length} medicine${meds.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}</div>
        </div>
      </div>
    </Card>
  );
}
