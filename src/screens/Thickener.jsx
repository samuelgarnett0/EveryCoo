// Feed thickener setup and tin (Feed settings → Thickener, and the Supplies card).
import { useState } from 'preact/hooks';
import { useStore, getState, setState } from '../lib/store.js';
import { haptic } from '../lib/native.js';
import { Btn, Field, Segmented, Toggle, openSheet, toast, confirmDelete } from '../ui/kit.jsx';
import { thickener, thickInfo, saveThickener, newTin, addSpareTin, tinScoops, fmtScoops, scoopsFor, THICK_ADVICE } from '../lib/thickener.js';

export function openThickener() {
  openSheet(({ close }) => <ThickenerForm close={close} />, { title: '🥄 Feed thickener' });
}

/** The row in Feed settings. */
export function ThickenerRow() {
  const t = useStore((s) => thickener(s));
  const i = thickInfo(t);
  return (
    <button type="button" class="list-row glass" onClick={openThickener}>
      <span class="row-ico">🥄</span>
      <span class="row-main">
        <span class="row-title">Feed thickener</span>
        <span class="row-sub">{t ? `${t.name} · ${t.per === 'bottle' ? `${t.scoops} per bottle` : `${t.scoops} per 100 ml`}${i ? ` · ${fmtScoops(i.left)} left` : ''}` : 'For thickened bottles (e.g. for reflux), if your GP or health visitor has suggested one'}</span>
      </span>
    </button>
  );
}

function ThickenerForm({ close }) {
  const cur = thickener(getState()) || {};
  const [t, setT] = useState(() => ({ name: '', per: '100ml', scoops: 1, tinUnit: 'scoops', tinScoops: 100, tinG: 300, scoopG: 1.5, lowAt: 15, track: true, defaultOn: true, ...cur }));
  const set = (p) => setT((x) => ({ ...x, ...p }));
  const live = useStore((s) => thickener(s));
  const info = thickInfo(live);
  const save = () => {
    if (!t.name.trim()) { toast('Add the thickener\'s name', 'warn'); return; }
    if (!(+t.scoops > 0)) { toast('Add how many scoops', 'warn'); return; }
    const first = !cur.name || (t.track && !cur.track);
    saveThickener({ ...t, name: t.name.trim(), scoops: +t.scoops, ...(first && t.track ? { left: tinScoops(t), spare: +t.spare || 0, openedAt: Date.now() } : {}) });
    haptic('success'); toast('Thickener saved'); close();
  };
  return (
    <div class="form">
      <div class="alert info"><span>ℹ️</span><div><p>{THICK_ADVICE} Don't add thickener to a bottle unless you've been told to.</p></div></div>
      <Field label="Name"><input class="input" value={t.name} onInput={(e) => set({ name: e.currentTarget.value })} placeholder="e.g. the name on the tin" /></Field>
      <Field label="How much goes in">
        <div class="row gap">
          <input class="input" style={{ maxWidth: '90px' }} type="number" step="0.5" min="0.5" inputMode="decimal" value={t.scoops} onInput={(e) => set({ scoops: e.currentTarget.value })} aria-label="Scoops" />
          <Segmented small options={[{ value: '100ml', label: 'scoops per 100 ml' }, { value: 'bottle', label: 'scoops per bottle' }]} value={t.per} onChange={(v) => set({ per: v })} />
        </div>
        <small class="muted">e.g. a 150 ml bottle gets {fmtScoops(scoopsFor(150, { ...t, scoops: +t.scoops }))}</small>
      </Field>
      <Toggle label="Thickener added is on by default" sub="New bottles and made-up bottles start with it ticked. Untick it for any that aren't thickened." value={t.defaultOn !== false} onChange={(v) => set({ defaultOn: v })} />
      <Toggle label="Count down the tin" sub="Each thickened bottle takes its scoops off the tin, and it shows in Supplies" value={!!t.track} onChange={(v) => set({ track: v })} />
      {t.track && (
        <>
          <Field label="Tin size">
            <Segmented small options={[{ value: 'scoops', label: 'In scoops' }, { value: 'g', label: 'In grams' }]} value={t.tinUnit} onChange={(v) => set({ tinUnit: v })} />
            {t.tinUnit === 'g'
              ? <div class="grid2"><label class="muted small">Tin (g)<input class="input" type="number" inputMode="decimal" value={t.tinG} onInput={(e) => set({ tinG: e.currentTarget.value })} /></label><label class="muted small">One scoop (g)<input class="input" type="number" step="0.1" inputMode="decimal" value={t.scoopG} onInput={(e) => set({ scoopG: e.currentTarget.value })} /></label></div>
              : <input class="input" type="number" inputMode="numeric" value={t.tinScoops} onInput={(e) => set({ tinScoops: e.currentTarget.value })} aria-label="Scoops in a tin" />}
            <small class="muted">About {tinScoops(t)} scoops a tin</small>
          </Field>
          <Field label="Warn me when it's down to" hint="Scoops left, counting spare tins. Thickeners are often on prescription, so leave time to order.">
            <input class="input" type="number" inputMode="numeric" value={t.lowAt} onInput={(e) => set({ lowAt: e.currentTarget.value })} />
          </Field>
          {info && (
            <div class="glass thick-tin">
              <div><b>{fmtScoops(info.left)}</b> left in the open tin{info.spare ? ` + ${info.spare} spare` : ''}{info.daysLeft != null ? ` · about ${Math.round(info.daysLeft)} days` : ''}</div>
              <div class="row gap">
                <Btn kind="secondary" onClick={() => { newTin(); haptic('success'); toast('New tin opened'); }}>New tin</Btn>
                <Btn kind="ghost" onClick={() => { addSpareTin(1); toast('Spare tin added'); }}>+ Spare tin</Btn>
              </div>
            </div>
          )}
        </>
      )}
      <div class="row gap sticky-actions">
        {cur.name && <Btn kind="ghost" onClick={() => confirmDelete('Stop using a thickener? Past bottles keep their "thickened" tag.', () => { setState((s) => ({ settings: { ...s.settings, thickener: null } })); close(); })}>Remove</Btn>}
        <Btn class="grow" onClick={save}>Save</Btn>
      </div>
    </div>
  );
}
