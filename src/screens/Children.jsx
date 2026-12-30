import { useState, useRef } from 'preact/hooks';
import { useStore, getState, childList, switchChild, addChild, updateChild, removeChild, CHILD_EMOJI, CHILD_COLORS, AVATAR_GROUPS } from '../lib/store.js';
import { fmtAge, todayIso } from '../lib/format.js';
import { haptic } from '../lib/native.js';
import { Btn, Field, Segmented, openSheet, closeAllSheets, toast, confirmDelete } from '../ui/kit.jsx';
import { Icon } from '../ui/icons.jsx';
import { ProPill, proGate } from '../ui/pro.jsx';
import { isPro } from '../lib/pro.js';
import { openEmergency } from './Emergency.jsx';

export function Avatar({ child, size = 40, ring }) {
  return (
    <span class={`avatar ${ring ? 'ring-on' : ''}`} style={{ '--c': child?.color || 'var(--accent)', width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.52)}px` }}>
      {child?.emoji || '👶'}
    </span>
  );
}

export function openChildren() {
  openSheet(({ close }) => <ChildSwitcher close={close} />, { title: 'Children' });
}
export function openChildEditor(child) {
  openSheet(({ close }) => <ChildEditor child={child} close={close} />, { title: child ? `Edit ${child.name || 'child'}` : 'Add a child' });
}

// Small avatar pill shown in each screen header – tap to switch child.
/**
 * Flick up or down on a child's name or avatar to jump to the next or previous child.
 * Returns props to spread on the button; a flick swallows the click so the switcher doesn't open.
 */
// Drag the child's name up or down and the names roll past like a slot-machine reel: a slow drag rolls slowly,
// a flick spins and eases to a stop on a name, with a little bounce and a buzz.
export function useChildSwipe() {
  const r = useRef(null);
  const swiped = useRef(false);
  const many = useStore((s) => childList(s).length > 1);
  if (!many) return {};
  const nameOf = (btn) => btn.querySelector('.baby-name, .tb-name, .kid-name');
  const begin = (g) => {
    const s = getState(), all = childList(s), nameEl = nameOf(g.btn);
    if (!nameEl) return false;
    const H = nameEl.offsetHeight || 32;
    // Whoever you're on, pulling down brings the other children past in order, and stops at the last of them
    // (no looping round). The reel holds them above the current name, so a downward pull reveals them.
    const cur = all.find((k) => k.id === s.baby.id) || all[0];
    const kids = [...all.filter((k) => k !== cur).reverse(), cur];
    const i0 = kids.length - 1;
    const reel = document.createElement('div'); reel.className = 'name-reel';
    Object.assign(reel.style, { left: `${nameEl.offsetLeft}px`, top: `${nameEl.offsetTop - H * 0.6}px`, height: `${H * 2.2}px` });
    const track = document.createElement('div'); track.className = 'name-reel-track';
    for (let k = 0; k < kids.length; k++) {
      const it = nameEl.cloneNode(false);
      it.textContent = kids[k].name || 'Baby';
      Object.assign(it.style, { height: `${H}px`, lineHeight: `${H}px`, margin: 0, animation: 'none' });
      track.appendChild(it);
    }
    reel.appendChild(track); g.btn.appendChild(reel);
    nameEl.style.visibility = 'hidden';
    // how far the reel may move before it resists: down through the others, and not up at all
    Object.assign(g, { kids, i0, H, reel, track, nameEl, last: 0, lo: -(kids.length - 1 - i0) * H, hi: i0 * H });
    return true;
  };
  const place = (g, off) => { g.track.style.transform = `translateY(${(0.6 - g.i0) * g.H + off}px)`; };
  // past the first or last child the reel only stretches a little, like the end of a list
  const resist = (g, off) => (off > g.hi ? g.hi + (off - g.hi) * 0.25 : off < g.lo ? g.lo + (off - g.lo) * 0.25 : off);
  const end = (g) => {
    const vel = g.v || 0; // px per ms, from the last moves
    const proj = Math.max(g.lo, Math.min(g.hi, g.off + vel * 200));
    const steps = Math.round(-proj / g.H);
    const dist = Math.abs(-steps * g.H - g.off);
    g.track.style.transition = `transform ${Math.round(Math.min(900, 260 + dist * 1.4))}ms cubic-bezier(.17,.89,.32,1.18)`;
    place(g, -steps * g.H);
    const done = () => {
      g.reel.remove(); g.nameEl.style.visibility = '';
      if (steps) { const k = g.kids[g.i0 + steps]; if (k) { switchChild(k.id); haptic('medium'); } }
    };
    let fired = false;
    const once = () => { if (!fired) { fired = true; done(); } };
    g.track.addEventListener('transitionend', once, { once: true });
    setTimeout(once, 1000);
  };
  return {
    'data-swipe': '1',
    onPointerDown: (e) => {
      if (r.current?.reel) return;
      r.current = { x: e.clientX, y: e.clientY, btn: e.currentTarget, off: 0, v: 0, t: performance.now() };
      swiped.current = false;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    },
    onPointerMove: (e) => {
      const g = r.current;
      if (!g) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.reel) {
        if (Math.abs(dy) < 8 || Math.abs(dy) < Math.abs(dx) * 1.2 || !begin(g)) return;
        swiped.current = true;
      }
      const now = performance.now(), off = resist(g, dy);
      g.v = g.v * 0.4 + ((off - g.off) / Math.max(1, now - g.t)) * 0.6; g.t = now; g.off = off;
      place(g, off);
      const n = Math.round(-Math.max(g.lo, Math.min(g.hi, off)) / g.H);
      if (n !== g.last) { g.last = n; haptic('light'); }
    },
    onPointerUp: () => {
      const g = r.current;
      if (!g) return;
      if (!g.reel) { r.current = null; return; }
      if (performance.now() - g.t > 90) g.v = 0; // held still before letting go: no spin
      end(g); r.current = null;
    },
    onPointerCancel: () => { const g = r.current; if (g?.reel) { g.v = 0; end(g); } r.current = null; },
    onClickCapture: (e) => { if (swiped.current) { e.stopPropagation(); e.preventDefault(); swiped.current = false; } },
  };
}

export function flickChild(dir) {
  const s = getState();
  const kids = childList(s);
  if (kids.length < 2) return;
  const i = kids.findIndex((k) => k.id === s.baby.id);
  const k = kids[i + dir];
  if (!k) { haptic('light'); return; } // already on the first or last child: stop there rather than going round
  switchChild(k.id);
  haptic('medium');
  document.documentElement.dataset.flick = dir > 0 ? 'up' : 'down';
  setTimeout(() => { delete document.documentElement.dataset.flick; }, 450);
  toast(`${k.emoji || '👶'} ${k.name || 'Baby'}`);
}

export function ChildChip() {
  const s = useStore();
  const kids = childList(s);
  const swipe = useChildSwipe();
  if (kids.length < 2) return null;
  return (
    <button type="button" class="child-chip glass" onClick={openChildren} aria-label="Switch child" {...swipe}>
      <Avatar child={s.baby} size={28} />
      <span class="kid-name">{s.baby.name || 'Baby'}</span>
      <Icon name="chevron" size={14} />
    </button>
  );
}

function ChildSwitcher({ close }) {
  const s = useStore();
  const kids = childList(s);
  return (
    <div class="form">
      {kids.length > 1 && <p class="muted small center">Tip: flick up or down on their name to switch without opening this.</p>}
      <div class="child-list">
        {kids.map((k, i) => (
          <div key={k.id} class={`child-row glass pop-in ${k.id === s.baby.id ? 'on' : ''}`} style={{ '--d': `${i * 50}ms`, '--c': k.color }}>
            <button type="button" class="child-main" onClick={() => { if (k.id !== s.baby.id) { switchChild(k.id); haptic('medium'); toast(`Now tracking ${k.name || 'baby'} ${k.emoji || ''}`); } close(); }}>
              <Avatar child={k} size={48} ring={k.id === s.baby.id} />
              <span class="row-main">
                <span class="row-title">{k.name || 'Unnamed'}{k.id === s.baby.id && <span class="tag">active</span>}</span>
                <span class="row-sub">{k.birth ? `${fmtAge(k.birth)} old` : 'No birthday set'}</span>
              </span>
            </button>
            <button type="button" class="icon-btn em-mini" onClick={() => openEmergency(k.id)} aria-label="Emergency card">🆘</button>
            <button type="button" class="icon-btn child-edit" onClick={() => openChildEditor(k)} aria-label="Edit"><Icon name="edit" size={30} /></button>
          </div>
        ))}
      </div>
      <Btn kind="secondary" class="full" onClick={kids.length >= 1 ? proGate('More than one child', () => openChildEditor(null)) : () => openChildEditor(null)}><Icon name="plus" size={18} /> Add a child{kids.length >= 1 && !isPro() && <> <ProPill /></>}</Btn>
      <p class="muted small center">Each child has their own feeds, sleep, nappies, health and milestones. Medicines are shared – but double-dose checks are per child.</p>
    </div>
  );
}

function ChildEditor({ child, close }) {
  const kids = childList();
  const [c, setC] = useState(() => child || { name: '', birth: '', emoji: CHILD_EMOJI[kids.length % CHILD_EMOJI.length], color: CHILD_COLORS[kids.length % CHILD_COLORS.length] });
  const set = (p) => setC((x) => ({ ...x, ...p }));
  const save = () => {
    if (!c.name.trim()) { toast('Add a name', 'warn'); return; }
    haptic('success');
    if (child) { updateChild(child.id, c); close(); return; }
    addChild(c);
    toast(`Welcome ${c.name} ${c.emoji} 🎉`);
    closeAllSheets();
  };
  return (
    <div class="form">
      <div class="center"><span class="bounce-in" style={{ display: 'inline-block' }} key={c.emoji + c.color}><Avatar child={c} size={84} ring /></span></div>
      <Field label="Name"><input class="input" value={c.name} onInput={(e) => set({ name: e.currentTarget.value })} placeholder="e.g. Leo" /></Field>
      <Field label="Birthday" hint="Used for age-based sleep guides and fever advice">
        <input class="input" type="date" max={todayIso()} value={c.birth} onInput={(e) => set({ birth: e.currentTarget.value })} />
      </Field>
      <Field label="Growth charts" hint="Boys and girls have different WHO growth curves.">
        <Segmented options={[{ value: 'girl', label: 'Girl' }, { value: 'boy', label: 'Boy' }, { value: '', label: 'Not set' }]} value={c.sex || ''} onChange={(v) => set({ sex: v })} />
      </Field>
      <Field label="Avatar">
        <div class="avatar-groups">
          {AVATAR_GROUPS.map((g) => (
            <div key={g.label} class="avatar-group">
              <small class="muted">{g.label}</small>
              <div class="emoji-grid">{g.items.map((e) => <button type="button" key={e} class={`emoji-opt ${c.emoji === e ? 'on' : ''}`} onClick={() => { haptic('light'); set({ emoji: e }); }}>{e}</button>)}</div>
            </div>
          ))}
        </div>
      </Field>
      {child && <Btn kind="secondary" class="full" onClick={() => openEmergency(child.id)}>🆘 Emergency card</Btn>}
      <Field label="Colour"><div class="swatches">{CHILD_COLORS.map((col) => <button type="button" key={col} class={`swatch ${c.color === col ? 'on' : ''}`} style={{ '--sw': col }} onClick={() => set({ color: col })}><span /></button>)}</div></Field>
      <div class="row gap sticky-actions">
        {child && kids.length > 1 && <Btn kind="ghost" onClick={() => confirmDelete(`Delete ${child.name || 'this child'} and ALL their logs? This cannot be undone.`, () => { removeChild(child.id); close(); })}><Icon name="trash" size={18} /></Btn>}
        <Btn class="grow" onClick={save}>{child ? 'Save' : 'Add child'}</Btn>
      </div>
    </div>
  );
}
