// Supplies: everything EveryCoo counts down – formula, pumped milk and medicines – on one card,
// so anyone can see at a glance what's running low. Lowest first.
import { useStore, allDoses } from '../lib/store.js';
import { stockInfo } from '../lib/stats.js';
import { liveFormulas, formulaInfo, formulaName, fmtAmt, stashTotals } from '../lib/milkStock.js';
import { unitPlural, packCount } from '../lib/meds.js';
import { fmtVol } from '../lib/format.js';
import { thickener, thickInfo, fmtScoops } from '../lib/thickener.js';
import { stockSupplyRows } from './NappyStock.jsx';
import { Card } from '../ui/kit.jsx';
import { MedGlyph } from '../ui/medicon.jsx';
import { TintedIcon } from '../lib/look.jsx';
import { navigate, navigateTab } from '../lib/nav.js';
import { haptic } from '../lib/native.js';

const days = (d) => (d == null ? null : d < 1 ? 'under a day' : `~${Math.round(d)} day${Math.round(d) === 1 ? '' : 's'}`);
const RANK = { bad: 0, warn: 1, ok: 2 };

export function supplyItems(s) {
  const out = [];
  (s.formulas ? liveFormulas(s) : []).forEach((f) => {
    const i = formulaInfo(f);
    if (!i) return;
    const pw = f.rtf ? 'carton' : 'tub';
    out.push({
      key: `f:${f.id}`, ico: <span class="sup-emoji" style={{ background: `color-mix(in srgb, ${f.color || '#f59e0b'} 22%, transparent)` }}>{f.rtf ? '🧃' : <TintedIcon name="formula-tin" emoji="🥫" color={f.color || '#f59e0b'} />}</span>,
      name: formulaName(f),
      amount: i.empty ? 'None left' : `${fmtAmt(f, i.left)}${i.size ? ` / ${fmtAmt(f, i.size)}` : ''}${i.spare ? ` + ${i.spare} spare ${pw}${i.spare === 1 ? '' : 's'}` : ''}`,
      when: days(i.daysLeft), pct: i.pct,
      state: i.empty || i.expired ? 'bad' : i.low || i.expiringSoon ? 'warn' : 'ok',
      note: i.expired ? `Opened ${pw} past its use-by` : null, short: i.empty ? null : fmtAmt(f, i.left),
      go: () => navigateTab('feed', 'stock'),
    });
  });
  const st = stashTotals(s);
  if ((s.stash || []).length) {
    const d = st.perDay ? st.total / st.perDay : null;
    const where = [st.fridge && `fridge ${fmtVol(st.fridge)}`, st.freezer && `freezer ${fmtVol(st.freezer)}`, st.thawed && `thawed ${fmtVol(st.thawed)}`].filter(Boolean).join(' · ');
    out.push({
      key: 'stash', ico: <span class="sup-emoji" style={{ background: 'color-mix(in srgb, #f9a8d4 30%, transparent)' }}>🍼</span>,
      name: 'Pumped milk', short: st.total ? fmtVol(st.total) : null, amount: st.total ? `${fmtVol(st.total)}${where ? ` · ${where}` : ''}` : 'None stored',
      when: days(d), pct: null,
      state: st.gone.length ? 'bad' : st.expiring.length || !st.total ? 'warn' : 'ok',
      note: st.gone.length ? `${st.gone.length} bag${st.gone.length === 1 ? '' : 's'} past use-by` : st.expiring.length ? `${st.expiring.length} to use within a day` : null,
      go: () => navigateTab('feed', 'stock'),
    });
  }
  out.push(...stockSupplyRows(s, () => navigate('nappy')));
  const th = thickener(s), ti = thickInfo(th);
  if (ti) out.push({
    key: 'thick', ico: <span class="sup-emoji" style={{ background: 'color-mix(in srgb, #a3e635 26%, transparent)' }}>🥄</span>,
    name: th.name, short: ti.empty ? null : fmtScoops(ti.left),
    amount: ti.empty ? 'None left' : `${fmtScoops(ti.left)}${ti.size ? ` / ${ti.size}` : ''}${ti.spare ? ` + ${ti.spare} spare tin${ti.spare === 1 ? '' : 's'}` : ''}`,
    when: days(ti.daysLeft), pct: ti.pct, state: ti.empty ? 'bad' : ti.low ? 'warn' : 'ok', note: null,
    go: () => import('./Thickener.jsx').then((m) => m.openThickener()),
  });
  const doses = allDoses(s);
  s.meds.filter((m) => !m.deleted && !m.stopped).forEach((m) => {
    const i = stockInfo(m, doses);
    if (!i) return;
    const many = packCount(m, i.remaining, i.size);
    out.push({
      key: `m:${m.id}`, ico: <MedGlyph m={m} size={30} />, name: m.name,
      amount: i.empty ? 'Run out' : many ? `${+i.remaining.toFixed(1)} ${unitPlural(m)} · ${many}` : `${+i.remaining.toFixed(1)}${i.size ? ` / ${i.size}` : ''} ${unitPlural(m)}`,
      when: i.daysLeft != null ? days(i.daysLeft) : i.dosesLeft != null ? `${i.dosesLeft} dose${i.dosesLeft === 1 ? '' : 's'}` : null,
      pct: i.pct,
      state: i.empty || i.expired ? 'bad' : i.low || i.expiringSoon ? 'warn' : 'ok',
      note: i.expired ? 'Past its use-by after opening' : null, short: `${+i.remaining.toFixed(1)} ${unitPlural(m)}`,
      go: () => navigate('health'),
    });
  });
  return out.sort((a, b) => RANK[a.state] - RANK[b.state]);
}

export function SuppliesCard({ size }) {
  const s = useStore();
  const items = supplyItems(s);
  if (!items.length) return null;
  const low = items.filter((x) => x.state !== 'ok').length;
  const shown = size === 'compact' ? items.filter((x) => x.state !== 'ok') : items;
  return (
    <Card class={`supplies sup-${size || 'normal'}`}>
      <div class="sup-head"><b>Supplies</b><span class={`sup-sum ${low ? 'warn' : 'ok'}`}>{low ? `${low} need${low === 1 ? 's' : ''} a look` : 'All stocked up ✓'}</span></div>
      {shown.map((x) => (
        <button type="button" key={x.key} class={`sup-row ${x.state}`} onClick={() => { haptic('light'); x.go(); }}>
          <span class="sup-ico">{x.ico}</span>
          <span class="sup-main">
            <span class="sup-top"><b>{x.name}</b>{x.when && <span class="sup-when">{x.when}</span>}</span>
            <span class="sup-amt">{x.note ? <>{x.short ? `${x.short} · ` : ''}<b>{x.note}</b></> : x.amount}</span>
            {x.pct != null && size !== 'compact' && <span class="stock-bar sup-bar"><span style={{ width: `${Math.max(3, x.pct * 100)}%` }} /></span>}
          </span>
        </button>
      ))}
    </Card>
  );
}
