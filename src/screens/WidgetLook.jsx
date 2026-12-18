// One home-screen widget's own look: press and hold the widget → the pencil (Reconfigure) opens this.
import { useState } from 'preact/hooks';
import { getState, updateSettings } from '../lib/store.js';
import { isPro } from '../lib/pro.js';
import { refreshWidgets } from '../lib/widget.js';
import { openSheet, Segmented, Field, Btn, toast } from '../ui/kit.jsx';
import { ProPill } from '../ui/pro.jsx';

function WidgetLook({ id, close }) {
  const s = getState();
  const [v, setV] = useState({ style: 'app', theme: 'app', ...(s.settings.widgetLooks || {})[id] });
  const set = (k, val) => setV({ ...v, [k]: val });
  const pro = isPro(s);
  const save = () => {
    const looks = { ...(s.settings.widgetLooks || {}) };
    const own = { style: v.style, theme: v.theme, ...(pro && v.alpha ? { alpha: v.alpha } : {}) };
    if (own.style === 'app' && own.theme === 'app' && !own.alpha) delete looks[id]; else looks[id] = own;
    updateSettings({ widgetLooks: looks });
    setTimeout(refreshWidgets, 50);
    toast('Widget updated');
    close();
  };
  return (
    <div>
      <p class="muted small">Just for this widget. "Match the app" follows the look and day or night you've chosen in EveryCoo.</p>
      <Field label="Style">
        <Segmented options={[{ value: 'app', label: 'Match the app' }, { value: 'drawn', label: 'Hand-drawn' }, { value: 'modern', label: 'Modern' }]} value={v.style} onChange={(x) => set('style', x)} />
      </Field>
      <Field label="Day or night" hint={v.theme === 'system' ? 'Follows your phone; it changes over the next time EveryCoo updates the widget.' : ''}>
        <Segmented options={[{ value: 'app', label: 'Match the app' }, { value: 'light', label: 'Day' }, { value: 'dark', label: 'Night' }, { value: 'system', label: 'Phone' }]} value={v.theme} onChange={(x) => set('theme', x)} />
      </Field>
      <Field label={<>See-through {!pro && <ProPill />}</>}>
        {pro
          ? <Segmented options={[{ value: '', label: 'As set' }, { value: 'solid', label: 'Solid' }, { value: 'glass', label: 'Soft' }, { value: 'clear', label: 'Clear' }]} value={v.alpha || ''} onChange={(x) => set('alpha', x)} />
          : <p class="muted small">With Pro you can choose how see-through each widget is.</p>}
      </Field>
      <Btn class="full" onClick={save}>Save</Btn>
    </div>
  );
}

export function openWidgetLook(id) {
  if (!id) return;
  openSheet(({ close }) => <WidgetLook id={String(id)} close={close} />, { title: "This widget's look" });
}
