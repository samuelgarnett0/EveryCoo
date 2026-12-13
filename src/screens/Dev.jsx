// Developer page: personal (OG) build only, never in the Play Store build (More only imports this file when
// the build isn't the store one). Ideas left for later, each with a prompt to copy to Claude, and copy-ready
// text of every feature and every change, generated from FEATURES.md and the changelog so it's always current.
import { useState } from 'preact/hooks';
import { DEV_IDEAS } from '../lib/devIdeas.js';
import { CHANGELOG, VERSION, changelogMarkdown } from '../lib/changelog.js';
import featuresMd from '../../FEATURES.md?raw';
import { Card, Btn, Field, SectionTitle, Segmented, openSheet, toast } from '../ui/kit.jsx';
import { haptic } from '../lib/native.js';

const KEY = 'everycoo:dev';
const load = () => { try { return { status: {}, own: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { status: {}, own: [] }; } };
const save = (d) => localStorage.setItem(KEY, JSON.stringify(d));
const STATUS = [{ value: 'idea', label: '💡 Idea' }, { value: 'next', label: '⏭️ Next' }, { value: 'done', label: '✅ Done' }, { value: 'no', label: '🚫 Not doing' }];

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove();
  }
  haptic('success');
  toast('Copied 📋');
}

/** A read-only box: tap to select everything, or press Copy. */
export function CopyBox({ text, rows = 8, label = 'Copy' }) {
  return (
    <div class="copy-box">
      <textarea class="input copy-area" readonly rows={rows} value={text} onFocus={(e) => e.currentTarget.select()} onClick={(e) => e.currentTarget.select()} />
      <Btn kind="secondary" class="full" onClick={() => copyText(text)}>📋 {label}</Btn>
    </div>
  );
}

const promptFor = (title, detail) => `In the EveryCoo baby tracker (repo samuelgarnett0/EyeBaby, Preact + Vite + Capacitor Android), please build this:\n\n${title}: ${detail}\n\nFollow the existing patterns and styles, test it in the browser, update the changelog and FEATURES.md, bump the version, and send me both APKs.`;

function IdeaSheet({ idea, close, onChange }) {
  const [d, setD] = useState(load);
  const st = d.status[idea.id] || 'idea';
  const set = (v) => { const next = { ...d, status: { ...d.status, [idea.id]: v } }; save(next); setD(next); onChange(); };
  const removeOwn = () => { const next = { ...d, own: d.own.filter((x) => x.id !== idea.id) }; save(next); onChange(); close(); toast('Idea removed'); };
  return (
    <div class="form">
      <p class="muted small">{idea.area}</p>
      <p>{idea.detail}</p>
      <Segmented options={STATUS} value={st} onChange={set} />
      <SectionTitle>Prompt for Claude</SectionTitle>
      <CopyBox text={idea.prompt} rows={9} label="Copy prompt" />
      {idea.own && <Btn kind="ghost" class="full" onClick={removeOwn}>Remove this idea</Btn>}
    </div>
  );
}

function AddIdea({ close, onChange }) {
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const add = () => {
    if (!title.trim()) { toast('Give it a name', 'warn'); return; }
    const d = load();
    d.own = [{ id: `own-${Date.now()}`, title: title.trim(), detail: detail.trim(), at: Date.now() }, ...d.own];
    save(d); onChange(); toast('Idea added 💡'); close();
  };
  return (
    <div class="form">
      <Field label="Idea"><input class="input" value={title} placeholder="e.g. Dark mode for widgets" onInput={(e) => setTitle(e.currentTarget.value)} /></Field>
      <Field label="What it would do"><textarea class="input" rows={5} value={detail} placeholder="Describe it the way you'd explain it to me" onInput={(e) => setDetail(e.currentTarget.value)} /></Field>
      <Btn class="full" onClick={add}>Add idea</Btn>
    </div>
  );
}

/** Features as plain bullet points, from FEATURES.md (tables turned into "Feature (Free)" lines). */
export function featuresText() {
  const out = [`EveryCoo ${VERSION.replace(/-(alpha|beta)$/, '')}: every feature`, ''];
  let skip = true; // the notes before the first section are for us, not for pasting
  featuresMd.split('\n').forEach((line) => {
    if (/^## /.test(line)) { skip = /Questions to think about/i.test(line); if (!skip) out.push('', line.replace(/^##\s*(\d+\.\s*)?/, '').toUpperCase()); return; }
    if (skip || /^# /.test(line) || /^\|\s*-/.test(line) || /^\|\s*Feature\s*\|/i.test(line) || /^---/.test(line)) return;
    const m = /^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/.exec(line);
    if (m) { const tier = m[2].replace(/\*\*/g, ''); out.push(`• ${m[1].replace(/\*\*/g, '')}${/^free$/i.test(tier) ? '' : ` [${tier.replace(/^PRO\b/, 'Pro').replace(/^FREE\b/, 'Free').replace(/^REWARD\b/, 'Reward')}]`}`); return; }
    if (/^\s*-\s+/.test(line)) { out.push(`• ${line.replace(/^\s*-\s+/, '').replace(/\*\*/g, '')}`); return; }
    if (line.trim() && !/^>/.test(line)) out.push(line.replace(/\*\*/g, ''));
  });
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const latestText = () => { const c = CHANGELOG[0]; return `${c.title}\n${c.items.map((i) => `• ${i}`).join('\n')}`; };

function Copies() {
  const [what, setWhat] = useState('latest');
  const text = what === 'latest' ? latestText() : what === 'all' ? changelogMarkdown() : featuresText();
  return (
    <Card>
      <SectionTitle>Copy and paste</SectionTitle>
      <p class="muted small">Ready to paste into the Play listing, a post or a message. Made from the changelog and FEATURES.md in this build, so it's always up to date.</p>
      <Segmented options={[{ value: 'latest', label: `What's new (${CHANGELOG[0].v})` }, { value: 'all', label: 'All changes' }, { value: 'features', label: 'All features' }]} value={what} onChange={setWhat} />
      {what === 'latest' && <p class={`small ${text.length > 500 ? 'warn-text' : 'muted'}`}>{text.length} characters{text.length > 500 ? ': Play allows 500 for "What\'s new", so trim it there' : ' · fits Play\'s 500 for "What\'s new"'}</p>}
      <CopyBox text={text} rows={12} />
    </Card>
  );
}

function Ideas() {
  const [, bump] = useState(0);
  const refresh = () => bump((n) => n + 1);
  const d = load();
  const [show, setShow] = useState('open');
  const all = [...d.own.map((o) => ({ ...o, own: true, area: 'Your ideas', summary: o.detail.slice(0, 90), prompt: promptFor(o.title, o.detail || o.title) })), ...DEV_IDEAS];
  const st = (i) => d.status[i.id] || 'idea';
  const list = all.filter((i) => (show === 'open' ? ['idea', 'next'].includes(st(i)) : show === 'next' ? st(i) === 'next' : ['done', 'no'].includes(st(i))));
  const areas = [...new Set(list.map((i) => i.area))];
  const open = (i) => { haptic('light'); openSheet(({ close }) => <IdeaSheet idea={i} close={close} onChange={refresh} />, { title: `💡 ${i.title}` }); };
  return (
    <>
      <Segmented options={[{ value: 'open', label: `Ideas (${all.filter((i) => ['idea', 'next'].includes(st(i))).length})` }, { value: 'next', label: 'Next up' }, { value: 'closed', label: 'Done / not doing' }]} value={show} onChange={setShow} />
      <Btn kind="secondary" class="full" onClick={() => openSheet(({ close }) => <AddIdea close={close} onChange={refresh} />, { title: '💡 New idea' })}>＋ Add an idea</Btn>
      {!list.length && <p class="muted small center">Nothing here.</p>}
      {areas.map((a) => (
        <div key={a}>
          <SectionTitle>{a}</SectionTitle>
          <div class="dev-grid">
            {list.filter((i) => i.area === a).map((i) => (
              <button type="button" key={i.id} class={`dev-idea glass ${st(i)}`} onClick={() => open(i)}>
                <b>{i.title}</b>
                <small>{i.summary}</small>
                {st(i) !== 'idea' && <span class="dev-badge">{STATUS.find((x) => x.value === st(i)).label}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function Dev() {
  return (
    <div class="form">
      <p class="muted small">Only in your own build (EveryCoo OG). Tap an idea for the details and a prompt to copy to Claude.</p>
      <Copies />
      <Ideas />
    </div>
  );
}

export function openDev() {
  openSheet(() => <Dev />, { title: '🛠️ Developer' });
}
