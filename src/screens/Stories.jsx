// Stories with EveryCoo: built-in picture books, your own books (from Canva etc.) and parent narration.
// The reader is full screen. Taps are forgiving for little fingers: a touch counts the moment it lands,
// even if it slides, and it goes to the nearest picture as long as it's roughly in the right place.
import { useState, useEffect, useRef } from 'preact/hooks';
import { createPortal, memo } from 'preact/compat';
import { useStore, getState, updateSettings, upsert, uid } from '../lib/store.js';
import { ageMonths } from '../lib/format.js';
import { haptic } from '../lib/native.js';
import { Card, SectionTitle, openSheet, Btn, Field, Chips, toast, confirmDelete } from '../ui/kit.jsx';
import { useIsPro, isPro } from '../lib/pro.js';
import { ProPill, openPro } from '../ui/pro.jsx';
import { STORIES, AGE_BANDS, storiesFor, bandStories, ageText } from '../lib/stories.js';
import { useMediaUrl, mediaUrl } from '../lib/media.js';
import { onBack } from '../lib/nav.js';
import { BookSpread, BookPage, wantsSpread, spreadOf, firstOf } from '../ui/BookSpread.jsx';
import { setBookView, setChildLock, setPinned, canPin } from '../lib/bookView.js';
import { filesToPages, createBook, deleteBook, renameBook, bookAsStory, narrationFor, saveNarrationPage, clearNarration, recorderType } from '../lib/storybooks.js';

// ---------------------------------------------------------------- library

function Cover({ story, big }) {
  const img = useMediaUrl(story.custom ? story.cover : null);
  if (story.custom) {
    return (
      <span class={`story-cover custom ${big ? 'big' : ''}`}>
        {img ? <img src={img} alt="" /> : <span class="sc-emoji">📘</span>}
      </span>
    );
  }
  if (story.coverImg) {
    return (
      <span class={`story-cover custom ${big ? 'big' : ''}`}>
        <img src={story.coverImg} alt="" draggable={false} />
      </span>
    );
  }
  return (
    <span class={`story-cover ${big ? 'big' : ''}`} style={{ background: `linear-gradient(135deg, ${story.tint[0]}, ${story.tint[1]})` }}>
      <span class="sc-emoji">{story.cover}</span>
      {story.interactive && <span class="sc-tap">👆 Tap</span>}
    </span>
  );
}

/** Free taster: this one story is free for everyone; the rest, your own books and narration come with Pro. */
export const FREE_STORY = 'goodnight-coo';
const storyLocked = (story) => !story.custom && story.id !== FREE_STORY && !isPro();

function StoryTile({ story, big }) {
  const s = useStore();
  useIsPro();
  const locked = storyLocked(story);
  const read = (s.settings.storiesRead || {})[story.id];
  const nar = narrationFor(story.id, s);
  const meta = [story.custom ? `${story.pages.length} pages` : ageText(story), story.interactive && 'interactive', nar && `🎙️ ${nar.by || 'narrated'}`, read && `read ${read}×`].filter(Boolean).join(' · ');
  return (
    <div class={`story-tile-wrap ${big ? 'big' : ''}`}>
      <button type="button" class={`story-tile ${big ? 'big' : ''} ${locked ? 'locked' : ''}`} onClick={() => (locked ? openPro('All the Coo stories') : openStory(story))}>
        {locked && <ProPill class="corner" />}
        {story.id === FREE_STORY && !isPro() && <span class="free-tag">Free</span>}
        <Cover story={story} big={big} />
        <span class="st-text">
          <b>{story.title}</b>
          <small>{meta}</small>
          {big && story.blurb && <span class="st-blurb">{story.blurb}</span>}
        </span>
      </button>
      <button type="button" class="st-more" aria-label="Options" onClick={() => (isPro() ? openStoryOptions(story) : openPro('Recording yourself reading'))}>⋯</button>
    </div>
  );
}

/** EveryCoo's built-in picture books, plus your own – lives in the Books tracker. */
export function StoriesScreen() {
  return (
    <div class="screen">
      <header class="screen-head"><h1>Stories</h1></header>
      <StoriesPanel />
    </div>
  );
}

export function StoriesPanel() {
  const s = useStore();
  const months = ageMonths(s.baby.birth);
  const picks = storiesFor(months).slice(0, 3);
  const name = s.baby.name || 'your little one';
  const mine = (s.storybooks || []).map(bookAsStory);
  return (
    <>
      <Card class="stories-hero">
        <span class="sh-coo">🕊️</span>
        <div>
          <b>Stories with EveryCoo</b>
          <p class="muted">Picture books starring Coo the little dove. The ones marked 👆 are interactive: let them tap the pictures. Record yourself reading any book and it can read itself, turning the pages as it goes.</p>
        </div>
      </Card>
      {picks.length > 0 && (
        <>
          <SectionTitle>Picked for {name}</SectionTitle>
          <div class="story-picks">{picks.map((st) => <StoryTile key={st.id} story={st} big />)}</div>
        </>
      )}
      <SectionTitle action={<button type="button" class="link small" onClick={openBookMaker}>＋ Add a book</button>}>Your books</SectionTitle>
      {mine.length ? <div class="story-row">{mine.map((st) => <StoryTile key={st.id} story={st} />)}</div> : (
        <button type="button" class="lb-empty book-empty" onClick={openBookMaker}>
          <span class="lb-empty-ico">📘</span>
          <b>Make your own book</b>
          <small class="muted">Design it in Canva (or anywhere), download it as a PDF or pictures, and add it here</small>
        </button>
      )}
      {AGE_BANDS.map((band) => (
        <div key={band.id}>
          <SectionTitle>{band.label} <span class="muted">· {band.sub}</span></SectionTitle>
          <div class="story-row">{bandStories(band).map((st) => <StoryTile key={st.id} story={st} />)}</div>
        </div>
      ))}
      <p class="muted center small-note">More stories are on the way.</p>
    </>
  );
}

function openStoryOptions(story) {
  openSheet(({ close }) => <StoryOptions story={story} close={close} />, { title: story.title });
}

function StoryOptions({ story, close }) {
  const s = useStore();
  const nar = narrationFor(story.id, s);
  const [title, setTitle] = useState(story.title);
  const n = nar ? Object.keys(nar.pages).length : 0;
  return (
    <div class="form">
      <Btn class="full" onClick={() => { close(); setTimeout(() => openStory(story), 320); }}>📖 Read it</Btn>
      <Btn kind="secondary" class="full" onClick={() => { close(); setTimeout(() => openStory(story, { record: true }), 320); }}>🎙️ {nar ? 'Re-record the narration' : 'Record yourself reading it'}</Btn>
      {nar && <p class="muted small">Narrated by {nar.by || 'you'} · {n} of {story.pages.length} pages recorded. Pages without a recording just wait for you to turn them.</p>}
      {nar && <Btn kind="ghost" class="full" onClick={() => confirmDelete('Delete the narration for this book?', () => { clearNarration(story.id); toast('Narration deleted'); })}>Delete the narration</Btn>}
      {story.custom && (
        <>
          <Field label="Title"><input class="input" value={title} onInput={(e) => setTitle(e.currentTarget.value)} onBlur={() => title.trim() && renameBook(story.bookId, title.trim())} /></Field>
          <Btn kind="ghost" class="full" onClick={() => confirmDelete(`Delete "${story.title}" and its pages?`, () => { deleteBook(story.bookId); close(); })}>Delete this book</Btn>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- make a book

export function openBookMaker() {
  if (!isPro()) { openPro('Making your own books'); return; }
  openSheet(({ close }) => <BookMaker close={close} />, { title: 'Add your own book 📘' });
}

const AGE_PICKS = [
  { value: 'all', label: 'Any age', ages: [0, 72] },
  { value: 'baby', label: 'Babies', ages: [0, 12] },
  { value: 'toddler', label: 'Toddlers', ages: [12, 36] },
  { value: 'kid', label: 'Little kids', ages: [36, 72] },
];

function BookMaker({ close }) {
  const inp = useRef(null);
  const [files, setFiles] = useState(null);
  const [title, setTitle] = useState('');
  const [age, setAge] = useState('all');
  const [busy, setBusy] = useState(null);
  const pick = (fl) => {
    if (!fl?.length) return;
    setFiles([...fl]);
    if (!title) setTitle([...fl][0].name.replace(/\.(pdf|zip|png|jpe?g|webp)$/i, '').replace(/[-_]+/g, ' ').replace(/\s*\(\d+\)$/, ''));
  };
  const save = async () => {
    if (!files) { toast('Choose your book file first', 'warn'); return; }
    try {
      setBusy('Opening…');
      const pages = await filesToPages(files, (n, of) => setBusy(`Preparing page ${n} of ${of}…`));
      if (!pages.length) { toast("Couldn't find any pages in that file", 'warn'); setBusy(null); return; }
      setBusy('Saving…');
      const book = await createBook({ title, ages: AGE_PICKS.find((a) => a.value === age).ages, pages });
      haptic('success'); toast(`"${book.title}" added · ${pages.length} pages`);
      close();
    } catch (e) {
      console.warn(e);
      toast(/quota|full/i.test(String(e)) ? 'The phone is out of space' : "Couldn't read that file", 'warn');
      setBusy(null);
    }
  };
  const kind = files ? (files.some((f) => /pdf/i.test(f.type + f.name)) ? 'PDF' : files.some((f) => /zip/i.test(f.type + f.name)) ? 'zip of pages' : `${files.length} picture${files.length === 1 ? '' : 's'}`) : null;
  return (
    <div class="form">
      <div class="book-howto">
        <b>Making one in Canva</b>
        <ol>
          <li>Pick a <i>Storybook</i> template (landscape looks best) and make one design page per book page.</li>
          <li>Tap <b>Share → Download</b>. Choose <b>PDF Standard</b>, or <b>PNG</b> with all pages (Canva gives you a zip).</li>
          <li>Come back here and choose that file. Pictures also work: pick them all at once, named 1, 2, 3…</li>
        </ol>
      </div>
      <input ref={inp} type="file" multiple hidden accept="application/pdf,.pdf,application/zip,.zip,image/*" onChange={(e) => { pick(e.currentTarget.files); e.currentTarget.value = ''; }} />
      <Btn kind="secondary" class="full" onClick={() => inp.current?.click()}>{files ? `📎 ${kind} · choose again` : '📂 Choose a PDF, zip or pictures'}</Btn>
      <Field label="Title"><input class="input" value={title} placeholder="e.g. Leo's Big Day Out" onInput={(e) => setTitle(e.currentTarget.value)} /></Field>
      <Field label="Best for"><Chips options={AGE_PICKS.map(({ value, label }) => ({ value, label }))} value={age} onChange={(v) => v && setAge(v)} /></Field>
      <p class="muted small">Books stay on this phone. After saving, tap ⋯ on the book to record yourself reading it.</p>
      <Btn class="full" onClick={save} disabled={!!busy}>{busy || 'Add book'}</Btn>
    </div>
  );
}

// ---------------------------------------------------------------- reader host

let reader = null;
const rsubs = new Set();
const setReader = (v) => { reader = v; rsubs.forEach((f) => f(v)); };
export function openStory(story, opts = {}) { haptic('light'); setReader({ story, opts, key: Date.now() }); }
const closeReader = () => { setPinned(false); setReader(null); };

/**
 * A press for little hands that still counts while other fingers are on the screen (a grown-up guiding
 * their hand, a palm resting on the page): it fires when the same finger lifts on or near the button.
 * Keyboard and screen-reader clicks still work.
 */
function kidTap(fn) {
  return {
    onPointerDown: (e) => { e.currentTarget.dataset.p = e.pointerId; },
    onPointerUp: (e) => {
      const el = e.currentTarget;
      if (el.disabled || el.dataset.p !== String(e.pointerId)) return;
      delete el.dataset.p;
      const b = el.getBoundingClientRect(), pad = 28;
      if (e.clientX < b.left - pad || e.clientX > b.right + pad || e.clientY < b.top - pad || e.clientY > b.bottom + pad) return;
      fn();
    },
    onPointerCancel: (e) => { delete e.currentTarget.dataset.p; },
    onClick: (e) => { if (e.detail === 0) fn(); },
  };
}

/** ✕ that has to be held for a second, so a child can't close the book by accident. A quick tap says how. */
function HoldClose({ onHint }) {
  const t = useRef(null);
  const [held, setHeld] = useState(false);
  const stop = () => { clearTimeout(t.current); t.current = null; setHeld(false); };
  useEffect(() => stop, []);
  return (
    <button type="button" class={`sr-btn sr-close ${held ? 'holding' : ''}`} aria-label="Close (hold)"
      onPointerDown={() => { setHeld(true); clearTimeout(t.current); t.current = setTimeout(() => { t.current = null; haptic('medium'); closeReader(); }, 900); }}
      onPointerUp={() => { if (t.current) onHint(); stop(); }} onPointerCancel={stop} onPointerLeave={stop}
      onClick={(e) => { if (e.detail === 0) closeReader(); }}>
      <svg class="sr-hold-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" /></svg>✕
    </button>
  );
}

export function StoryHost() {
  const [r, setR] = useState(reader);
  useEffect(() => { rsubs.add(setR); return () => rsubs.delete(setR); }, []);
  return r ? createPortal(<Reader key={r.key} story={r.story} opts={r.opts} />, document.body) : null;
}

// ---------------------------------------------------------------- forgiving taps

/**
 * A picture page. `targets` are the tappable things ({ x, y, s } in % of the picture). A touch fires the
 * moment it lands (no clean tap needed, slides are fine) and goes to the closest target within reach.
 */
function Scene({ bg, ratio = 4 / 3, targets, onHit, children, cls = '', tapOnUp }) {
  const ref = useRef(null);
  const last = useRef({});
  const press = useRef({});
  const hit = (e) => {
    if (!targets?.length || !onHit) return false;
    const r = ref.current.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    let best = -1, bestD = Infinity;
    targets.forEach((t, i) => {
      if (t.off) return;
      const tx = (t.x / 100) * r.width, ty = (t.y / 100) * r.height;
      const rad = ((t.s || 14) / 100) * r.width * 0.5;
      const d = Math.hypot(px - tx, py - ty) - rad;   // distance from the picture's edge, not its middle
      if (d < bestD) { bestD = d; best = i; }
    });
    const reach = r.width * 0.16;   // "close enough": about a sixth of the page beyond the picture
    if (best < 0 || bestD > reach) return false;
    const now = Date.now();
    if (now - (last.current[best] || 0) < 350) return true;   // a wobbly double-press counts once
    last.current[best] = now;
    onHit(best);
    return true;
  };
  // in a book, a tap lands when the finger lifts, so a swipe can turn the page without waking anyone
  const down = (e) => { if (tapOnUp) press.current[e.pointerId] = [e.clientX, e.clientY]; else hit(e); };
  const up = (e) => {
    const p0 = press.current[e.pointerId];
    delete press.current[e.pointerId];
    if (!tapOnUp || !p0 || Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 18) return;
    if (hit(e)) e.coHit = true;   // the book sees this and doesn't turn the page
  };
  return (
    <div class={`story-scene ${cls}`} ref={ref} style={{ background: bg, '--ratio': ratio }} onPointerDown={down} onPointerUp={up}>
      {children}
    </div>
  );
}

const Item = ({ e, x, y, s, anim, class: cls = '' }) => (
  <span class={`story-item ${anim ? `a-${anim}` : ''} ${cls}`} style={{ left: `${x}%`, top: `${y}%`, fontSize: `${s}cqw` }}>{e}</span>
);

function TextPage({ page, i }) {
  const [bounce, setBounce] = useState(null);
  const targets = page.items.map(([, x, y, s]) => ({ x, y, s }));
  return (
    <>
      <Scene bg={page.bg} targets={targets} onHit={(k) => { haptic('light'); setBounce({ k, n: Date.now() }); }}>
        {page.items.map(([e, x, y, s, anim], k) => (
          <Item key={bounce?.k === k ? `${i}-${k}-${bounce.n}` : `${i}-${k}`} e={e} x={x} y={y} s={s} anim={bounce?.k === k ? null : anim} class={bounce?.k === k ? 'boing' : ''} />
        ))}
      </Scene>
      <p class="story-text">{page.text}</p>
    </>
  );
}

function FindPage({ page, onDone }) {
  const [open, setOpen] = useState({});
  const [msg, setMsg] = useState(page.prompt);
  const look = (i) => {
    const sp = page.spots[i];
    if (open[i]) return;
    haptic(sp.win ? 'success' : 'light');
    const next = { ...open, [i]: true };
    setOpen(next);
    setMsg(sp.say);
    if (sp.win || Object.keys(next).length === page.spots.length) onDone();
  };
  return (
    <>
      <Scene bg={page.bg} targets={page.spots.map((sp, i) => ({ x: sp.x, y: sp.y, s: sp.s, off: open[i] }))} onHit={look}>
        {page.spots.map((sp, i) => (
          <span key={i}>
            {open[i] && <Item e={sp.hide} x={sp.x + sp.s * 0.35} y={sp.y - 4} s={sp.s * 0.55} anim="peek" />}
            <Item e={sp.e} x={sp.x} y={sp.y} s={sp.s} class={`tappable ${open[i] ? 'moved' : 'wiggle'}`} />
          </span>
        ))}
      </Scene>
      <p class="story-text" aria-live="polite">{msg}</p>
    </>
  );
}

function SoundsPage({ page, onDone }) {
  const [said, setSaid] = useState(null);
  const [heard, setHeard] = useState({});
  const tap = (i) => {
    haptic('medium');
    setSaid({ i, n: Date.now() });
    const h = { ...heard, [i]: true };
    setHeard(h);
    if (Object.keys(h).length === page.animals.length) onDone();
  };
  return (
    <>
      <Scene bg={page.bg} targets={page.animals} onHit={tap}>
        {page.animals.map((a, i) => (
          <span key={i}>
            <Item e={a.e} x={a.x} y={a.y} s={a.s} class={`tappable ${said?.i === i ? 'boing' : 'wiggle'}`} key={said?.i === i ? said.n : 'a'} />
            {said?.i === i && <span class="story-bubble" key={said.n} style={{ left: `${a.x}%`, top: `${a.y - a.s * 0.9}%` }}>{a.say}</span>}
          </span>
        ))}
      </Scene>
      <p class="story-text" aria-live="polite">{said ? `${page.animals[said.i].say} ${page.animals[said.i].say}` : page.prompt}</p>
    </>
  );
}

/**
 * Tap-and-play books: a painted scene with drawn friends on top and the words underneath, laid out as a real
 * book page so it turns like one. The page's state (who's awake, who's been counted) lives in the reader, so a
 * page looks the same while it turns, and when you come back to it.
 * A narrow page shows the middle 3:4 of the 4:3 painting; a wide one (spreads, tablets) shows all of it.
 */
const CROP_F = 0.5625;   // the middle 3:4 of a 4:3 picture
const BAND = 0.27;                         // the words under the picture, as a share of the page's width
export const playPageRatio = (scene) => 1 / (1 / scene + BAND);
export const isPlayBook = (story) => story.pages.some((p) => p.kind === 'layers' || p.kind === 'countplay');
/** Full screen: the picture shape that fills a box this size with one page (between 3:4 and the whole 4:3 painting). */
export function fillScene(w, h) {
  if (!w || !h) return 3 / 4;
  return Math.min(4 / 3, Math.max(3 / 4, w / Math.max(1, h - BAND * w)));
}
/** The picture shape that gives the biggest page in a box this size. */
export function playScene(w, h) {
  if (!w || !h) return 3 / 4;
  const area = (r) => { const pr = playPageRatio(r), W = Math.min(w, h * pr); return (W * W) / pr; };
  return area(4 / 3) > area(3 / 4) ? 4 / 3 : 3 / 4;
}

// one friend on the page: the wrapper stands on its feet, so its speech bubble always sits just above its head
const Sprite = ({ src, x, y, w, h, cls, d, bubble, bubbleKey, children }) => (
  <span class="story-sp" style={{ left: `${x}%`, top: `${y}%`, ...(h ? { height: `${h}%` } : { width: `${w}%` }) }}>
    <img class={`story-sprite ${cls}`} src={src} alt="" draggable={false} style={{ '--d': d }} />
    {children}
    {bubble && <span class="story-bubble" key={bubbleKey}>{bubble}</span>}
  </span>
);

function layersPage(page, scene, st, set, live) {
  // the painting is 4:3; a narrower page shows its middle (never less than the middle 3:4)
  const f = Math.min(1, Math.max(CROP_F, scene / (4 / 3))), L = ((1 - f) / 2) * 100;
  const base = page.bg.slice(0, page.bg.lastIndexOf('/') + 1);
  const alt = st.alt || {}, said = live ? st.said : null;
  const items = page.items.map((it, k) => ({ ...it, k, x: (it.x - L) / f, w: it.w / f }))
    .filter((it) => it.x > -2 && it.x < 102);
  const tap = (i) => {
    const it = items[i];
    haptic('light');
    set({ ...st, alt: it.alt ? { ...alt, [it.k]: !alt[it.k] } : alt, said: { k: it.k, n: Date.now() } });
    return true;
  };
  const art = (
    <>
      {page.night && <div class="story-night" />}
      {items.map((it) => {
        const now = said?.k === it.k;
        return (
          <Sprite key={now ? `${it.k}-${said.n}` : it.k} x={it.x} y={it.y} w={it.w} d={`${(it.k % 3) * 0.7}s`}
            src={`${base}${alt[it.k] && it.alt ? it.alt : it.src}.webp`}
            cls={`${now ? (it.hop && alt[it.k] ? 'hop' : 'boing') : 'breathe'} ${page.night ? 'night' : ''}`}
            bubble={now && it.say} bubbleKey={said?.n} />
        );
      })}
    </>
  );
  const ratio = scene;
  return { art, text: page.text, targets: items.map((it) => ({ x: it.x, y: it.y - it.w * ratio * 0.55, s: it.w * 1.1 })), tap, done: true };
}

/** Count-and-wake: sleepy friends wake up one by one as they're counted, and the numbers above light up in step. */
const ASPECT = { star: 1, planet: 1.6, alien: 0.7, rocket: 0.8, moon: 0.95 };   // rough width ÷ height, for laying out and tapping
const rnd = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };   // the same "random" every time
function countSpots(kinds, ratio) {
  const n = kinds.length, sh = kinds.map((k) => ASPECT[k] || 1), asp = Math.min(Math.max(...sh), (sh.reduce((a, b) => a + b, 0) / n) * 1.25);
  const cols = Math.min(n, Math.max(1, Math.round(Math.sqrt(n * ratio * 1.15 / asp)))), rows = Math.ceil(n / cols);
  const top = 26, cellH = (96 - top) / rows, cellW = 90 / cols;
  const h = Math.min(n === 1 ? 46 : 34, cellH * 0.84, (cellW * 0.86 * ratio) / asp);
  return kinds.map((what, i) => {
    const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols, c = i - r * cols;
    const rowW = inRow * cellW, w = (h * (ASPECT[what] || 1)) / ratio;
    const x = 50 - rowW / 2 + cellW * (c + 0.5) + (rnd(i + n) - 0.5) * Math.max(0, cellW - w) * 0.6;
    const y = top + cellH * r + (cellH + h) / 2 + (rnd(i * 3 + n) - 0.5) * Math.max(0, cellH - h) * 0.7;
    return { what, x, y, h, w };
  });
}
function countPage(page, scene, st, set, live) {
  const base = page.bg.slice(0, page.bg.lastIndexOf('/') + 1);
  const kinds = Array.isArray(page.what) ? page.what : Array(page.n).fill(page.what);
  const spots = countSpots(kinds, scene);
  const seen = st.seen || [], last = live ? st.last : null;
  const all = seen.length === kinds.length;
  const tap = (i) => {
    const fresh = !seen.includes(i);
    const next = fresh ? [...seen, i] : seen;
    set({ ...st, seen: next, last: { i, n: Date.now() } });
    haptic(fresh && next.length === kinds.length ? 'success' : 'light');
    return next.length === kinds.length;
  };
  const art = (
    <>
      <div class={`count-row ${all && live ? 'all' : ''}`} aria-label={`${seen.length} of ${kinds.length}`}>
        {kinds.map((_, k) => (
          <img key={k < seen.length ? `on${k}` : `off${k}`} class={`count-num ${k < seen.length ? 'on' : ''}`} style={{ '--k': k }}
            src={`${base}n${k + 1}${k < seen.length ? '-on' : ''}.webp`} alt="" draggable={false} />
        ))}
      </div>
      {spots.map((p, i) => {
        const n = seen.indexOf(i), now = last?.i === i;
        return (
          <Sprite key={now ? `${i}-${last.n}` : i} x={p.x} y={p.y} h={p.h} d={`${(i % 4) * 0.6}s`}
            src={`${base}${p.what}${n >= 0 ? '-on' : ''}.webp`} cls={now ? 'boing' : n < 0 ? 'breathe' : 'awake'}
            bubble={now && n >= 0 && `${WORDS[n]}!`} bubbleKey={last?.n}>
            {n >= 0 && <img class="count-badge" src={`${base}n${n + 1}-on.webp`} alt="" draggable={false} />}
          </Sprite>
        );
      })}
    </>
  );
  return {
    art, done: all,
    text: all ? page.done : seen.length ? `${WORDS[seen.length - 1]}…` : page.text,
    targets: spots.map((p) => ({ x: p.x, y: p.y - p.h * 0.5, s: Math.max(p.w, 12) * 1.1 })), tap,
  };
}

function PlayPage({ page, scene, st = {}, set, live, onDone }) {
  const pg = (page.kind === 'countplay' ? countPage : layersPage)(page, scene, st, set, live);
  return (
    <div class={`pp ${live ? 'live' : 'still'}`}>
      <Scene bg={`url(${page.bg}) center / cover no-repeat`} ratio={scene} cls="pp-scene" tapOnUp
        targets={live ? pg.targets : null} onHit={live ? (i) => { if (pg.tap(i)) onDone?.(); } : null}>
        {pg.art}
      </Scene>
      <p class="pp-text" aria-live={live ? 'polite' : undefined}>{pg.text}</p>
    </div>
  );
}
// the same page, drawn on a turning leaf: it only redraws when the page itself changes
const NONE = {};
const StillPage = memo((p) => <PlayPage {...p} live={false} />, (a, b) => a.st === b.st && a.scene === b.scene && a.page === b.page);

const WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
function CountPage({ page, onDone }) {
  const [order, setOrder] = useState([]);
  const tap = (i) => {
    if (order.includes(i)) return;
    const next = [...order, i];
    setOrder(next);
    haptic(next.length === page.spots.length ? 'success' : 'light');
    if (next.length === page.spots.length) onDone();
  };
  const all = order.length === page.spots.length;
  return (
    <>
      <Scene bg={page.bg} targets={page.spots.map(([x, y], i) => ({ x, y, s: 14, off: order.includes(i) }))} onHit={tap}>
        {page.spots.map(([x, y], i) => {
          const n = order.indexOf(i);
          return (
            <span key={i}>
              <Item e={page.item} x={x} y={y} s={14} class={`tappable ${n >= 0 ? 'lit' : 'dim'}`} />
              {n >= 0 && <span class="story-num" style={{ left: `${x}%`, top: `${y + 9}%` }}>{n + 1}</span>}
            </span>
          );
        })}
      </Scene>
      <p class="story-text" aria-live="polite">{all ? page.done : order.length ? `${WORDS[order.length - 1]}…` : page.prompt}</p>
    </>
  );
}

// ---------------------------------------------------------------- the reader

function Reader({ story, opts }) {
  const s = useStore();
  const pages = story.pages;
  const [i, setI] = useState(0);
  const [done, setDone] = useState({});
  const nar = narrationFor(story.id, s);
  const [mode, setMode] = useState(opts.record ? 'record-setup' : nar ? 'choose' : 'read');   // choose | read | listen | record-setup | record
  const end = i >= pages.length;
  const page = pages[i];
  const needsTap = page && page.kind && !done[i];
  const audio = useRef(null);
  const turnTimer = useRef(null);

  // wide screens show picture books as two-page spreads
  const stageRef = useRef(null);
  const play = isPlayBook(story);
  const picture = !!(story.custom || story.art || play);
  const [stage, setStage] = useState(null);
  const [wide, setWide] = useState(false);
  // book view: sideways, full screen and always as spreads (the phone's own choice for picture books)
  const [bookView, setBV] = useState(false);
  // tap-and-play books have three views: normal, full screen (one page filling the screen) and two pages
  const [view, setView] = useState('normal');
  const spread = picture && (play ? view === 'two' || (view === 'normal' && wide) : wide || bookView);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !picture) return undefined;
    const fit = () => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      setStage({ w: el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 8, h: el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) });
      setWide(wantsSpread(r.width, r.height, play ? playPageRatio(4 / 3) : story.ratio || 4 / 3));
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [picture]);
  useEffect(() => {
    if (!bookView) return undefined;
    setBookView(true);
    return () => { setBookView(false); };
  }, [bookView]);
  // tap-and-play books: each page's taps are kept here, so pages look the same mid-turn and when you come back
  const scene = play ? (spread ? 4 / 3 : view === 'full' ? fillScene(stage?.w, stage?.h) : playScene(stage?.w, stage?.h)) : 0;
  const ratio = play ? playPageRatio(scene) : story.ratio || 4 / 3;
  const [pst, setPst] = useState({});
  const render = play ? (k, live) => {
    const pg = pages[k];
    if (!pg) return null;
    const p = { page: pg, scene, st: pst[k] || NONE, set: (v) => setPst((x) => ({ ...x, [k]: v })), onDone: () => setDone((x) => ({ ...x, [k]: true })) };
    return live ? <PlayPage key={k} {...p} live /> : <StillPage key={k} {...p} />;
  } : null;
  const toggleBook = () => { haptic('light'); setBV((v) => !v); };
  const VIEWS = { normal: ['full', 'Full screen'], full: ['two', 'Two pages'], two: ['normal', 'Normal size'] };
  const nextView = () => {
    haptic('light');
    const [n, label] = VIEWS[view];
    setView(n); setBV(n === 'two'); say(label);
  };
  const go = (d) => {
    if (spread && i < pages.length) {
      const s = spreadOf(i), last = spreadOf(pages.length - 1);
      if (d > 0 && s >= last) { haptic('light'); setI(pages.length); return; }
      if (d < 0 && s === 0) return;
      setI(firstOf(s + d));
      return;
    }
    if (spread && i >= pages.length && d < 0) { setI(firstOf(spreadOf(pages.length - 1))); return; }
    const n = Math.max(0, Math.min(pages.length, i + d));
    if (n === i) return;
    haptic('light');
    setI(n);
  };
  const markDone = () => setDone((x) => ({ ...x, [i]: true }));

  // child lock: Android's back does nothing (it just says how to close), the bars stay hidden, and the side
  // edges don't start the back gesture. A grown-up can also pin the screen (📌) to block home and notifications.
  const [hint, setHint] = useState('');
  const hintT = useRef(null);
  const say = (h) => { setHint(h); clearTimeout(hintT.current); hintT.current = setTimeout(() => setHint(''), 3200); };
  useEffect(() => onBack(() => say('Hold ✕ to close the book')), []);
  useEffect(() => { setChildLock(true); return () => { setChildLock(false); clearTimeout(hintT.current); }; }, []);
  const [pinned, setPin] = useState(false);
  const pin = async () => {
    if (pinned) { say('Pinned 📌 Hold ✕ to close the book and unpin'); return; }
    haptic('light');
    say('Tap Pin or Start if your phone asks');
    const ok = await setPinned(true);
    setPin(ok);
    say(ok ? 'Pinned 📌 Home, other apps and notifications are blocked until you hold ✕' : 'Not pinned. If your phone didn\'t ask, switch on App pinning in its Settings (search "pin"), then try again');
  };
  // painted books: fetch every page up front so turning is instant
  useEffect(() => { if (story.art) pages.forEach((pg) => { if (pg.src) new Image().src = pg.src; }); }, []);

  // finishing a book goes in the reading log
  useEffect(() => {
    if (!end || mode === 'record') return;
    const read = { ...(getState().settings.storiesRead || {}) };
    read[story.id] = (read[story.id] || 0) + 1;
    updateSettings({ storiesRead: read });
    upsert('reads', { id: uid(), t: Date.now(), bookId: null, title: story.title, note: story.custom ? 'Our own book' : 'EveryCoo story' }, 't');
  }, [end]);

  // ---- listening: play this page's recording, then turn the page (after any tapping is done) ----
  const [heard, setHeard] = useState({});
  useEffect(() => {
    clearTimeout(turnTimer.current);
    const a = audio.current;
    if (a) { a.pause(); a.src = ''; }
    if (mode !== 'listen' || end) return undefined;
    const id = nar?.pages?.[i];
    if (!id) return undefined;   // no recording for this page: wait for a tap on the arrow
    let live = true;
    mediaUrl(id).then((u) => {
      if (!live || !u) return;
      const el = audio.current || (audio.current = new Audio());
      el.src = u;
      el.onended = () => setHeard((h) => ({ ...h, [i]: true }));
      el.play().catch(() => {});
    });
    return () => { live = false; };
  }, [i, mode]);
  useEffect(() => {
    if (mode !== 'listen' || end || !heard[i]) return undefined;
    if (page?.kind && !done[i]) return undefined;   // let them finish tapping first
    turnTimer.current = setTimeout(() => setI((n) => Math.min(pages.length, n + 1)), page?.kind ? 1600 : 1100);
    return () => clearTimeout(turnTimer.current);
  }, [heard, done, i, mode]);
  useEffect(() => () => { audio.current?.pause(); clearTimeout(turnTimer.current); }, []);

  // ---- recording: one clip per page; stopping saves it and turns the page ----
  const [who, setWho] = useState(nar?.by || s.settings.parentName || '');
  const rec = useRef({ stream: null, mr: null, chunks: [] });
  const [recOn, setRecOn] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [secs, setSecs] = useState(0);
  const pageRef = useRef(0);
  pageRef.current = i;

  const stopStream = () => { rec.current.stream?.getTracks().forEach((t) => t.stop()); rec.current.stream = null; };
  useEffect(() => () => { try { rec.current.mr?.state === 'recording' && rec.current.mr.stop(); } catch { /* ignore */ } stopStream(); }, []);
  useEffect(() => {
    if (!recOn) return undefined;
    setSecs(0);
    const t = setInterval(() => setSecs((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [recOn]);

  const startRec = async () => {
    try {
      if (!rec.current.stream) rec.current.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      toast('EveryCoo needs the microphone to record. Allow it when asked, or in the phone\'s settings.', 'warn');
      return;
    }
    const type = recorderType();
    const mr = new MediaRecorder(rec.current.stream, type ? { mimeType: type } : undefined);
    const chunks = [];
    const at = pageRef.current;
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    mr.onstop = async () => {
      const blob = new Blob(chunks, { type: mr.mimeType || type || 'audio/webm' });
      if (blob.size > 800) await saveNarrationPage(story.id, at, blob, who.trim() || 'Me');
    };
    rec.current.mr = mr;
    mr.start();
    haptic('medium');
    setRecOn(true);
  };
  const stopRec = (next) => {
    const mr = rec.current.mr;
    if (mr && mr.state === 'recording') mr.stop();
    setRecOn(false);
    haptic('light');
    if (!next) return;
    const n = pageRef.current + 1;
    setI(Math.min(pages.length, n));
    if (n >= pages.length) { stopStream(); toast('Narration saved 🎙️'); setMode('read'); return; }
    if (autoNext) setTimeout(startRec, 700);
  };

  const others = storiesFor(ageMonths(getState().baby.birth)).filter((x) => x.id !== story.id).slice(0, 2);
  const bg = (play ? null : page?.bg) || (story.custom || story.art || play ? '#141018' : 'linear-gradient(180deg, #fff3e6, #ffe0ec)');
  const recorded = nar?.pages?.[i];

  return (
    <div class={`sr-full ${story.custom ? 'custom' : ''} ${story.art ? 'art' : ''} ${bookView || view === 'full' ? 'bookview' : ''} ${view === 'full' ? 'fullpage' : ''}`}>
      <div class="sr-bg" style={{ background: bg }} />
      <div class="sr-top">
        <HoldClose onHint={() => say('Hold ✕ to close the book')} />
        <b class="sr-title">{story.title}</b>
        {nar && mode !== 'record' && mode !== 'record-setup' && (
          <button type="button" class={`sr-btn ${mode === 'listen' ? 'on' : ''}`} onClick={() => setMode(mode === 'listen' ? 'read' : 'listen')} aria-label="Narration">
            {mode === 'listen' ? '🔊' : '🔇'}
          </button>
        )}
        {play && mode !== 'record' && mode !== 'record-setup' && (
          <button type="button" class={`sr-btn ${view !== 'normal' ? 'on' : ''}`} onClick={nextView} aria-label={`Switch to ${VIEWS[view][1].toLowerCase()}`}>{view === 'normal' ? '⛶' : view === 'full' ? '📖' : '↙'}</button>
        )}
        {picture && !play && (bookView || !wide) && mode !== 'record' && mode !== 'record-setup' && (
          <button type="button" class={`sr-btn ${bookView ? 'on' : ''}`} onClick={toggleBook} aria-label={bookView ? 'Leave book view' : 'Book view: sideways, full screen'}>{bookView ? '↙' : '⛶'}</button>
        )}
        {canPin && <button type="button" class={`sr-btn ${pinned ? 'on' : ''}`} onClick={pin} aria-label={pinned ? 'Screen pinned' : 'Pin the screen'}>📌</button>}
        {mode !== 'record' && mode !== 'record-setup' && <button type="button" class="sr-btn" onClick={() => (isPro() ? setMode('record-setup') : openPro('Recording yourself reading'))} aria-label="Record narration">🎙️</button>}
      </div>

      <div class={`sr-stage ${spread && !end ? 'spread' : ''}`} ref={stageRef}>
        {end ? (
          <div class="story-end">
            <div class="se-top">
              <Cover story={story} big />
              <div class="se-words">
                <h3>The End</h3>
                <p>{story.title}</p>
              </div>
            </div>
            <Btn onClick={() => { setDone({}); setHeard({}); setPst({}); setI(0); }}>Read again</Btn>
            {others.length > 0 && !story.custom && (
              <div class="sr-others">
                {others.map((o) => (
                  <button key={o.id} type="button" class="story-tile" {...kidTap(() => openStory(o))}>
                    <Cover story={o} /><span class="st-text"><b>{o.title}</b><small>{ageText(o)}</small></span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : picture && spread ? <div class="bk-holder"><BookSpread pages={pages} i={i} ratio={ratio} render={render} onPage={(n) => setI(n)} onTap={(d) => d > 0 && go(1)} /></div>
          : picture ? <div class="bk-holder"><BookPage pages={pages} i={i} ratio={ratio} render={render} onPage={(n) => setI(n)} onTap={(d) => d > 0 && go(1)} /></div>
          : page.kind === 'find' ? <FindPage key={i} page={page} onDone={markDone} />
            : page.kind === 'sounds' ? <SoundsPage key={i} page={page} onDone={markDone} />
              : page.kind === 'count' ? <CountPage key={i} page={page} onDone={markDone} />
                : <TextPage key={i} page={page} i={i} />}
      </div>

      {!end && (mode === 'record' ? (
        <div class="sr-rec">
          <div class="sr-rec-info">
            {recOn ? <><i class="rec-dot" /> Recording page {i + 1} of {pages.length} · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</>
              : <>Page {i + 1} of {pages.length}{recorded ? ' · ✓ recorded' : ''}</>}
          </div>
          <div class="sr-rec-row">
            <button type="button" class="sr-btn" disabled={i === 0 || recOn} onClick={() => go(-1)} aria-label="Back">‹</button>
            {recOn
              ? <button type="button" class="sr-rec-main stop" onClick={() => stopRec(true)}>■ Stop · next page</button>
              : <button type="button" class="sr-rec-main" onClick={startRec}>● {recorded ? 'Record again' : 'Record this page'}</button>}
            {recOn
              ? <button type="button" class="sr-btn" onClick={() => stopRec(false)} aria-label="Pause">⏸</button>
              : <button type="button" class="sr-btn" onClick={() => go(1)} aria-label="Skip">›</button>}
          </div>
          <label class="sr-auto"><input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.currentTarget.checked)} /> Start recording the next page by itself</label>
          <button type="button" class="link small" onClick={() => { stopRec(false); stopStream(); setMode('read'); toast('Narration saved 🎙️'); }}>Finish recording</button>
        </div>
      ) : (
        <div class="sr-nav">
          <button type="button" class="sr-arrow" disabled={i === 0} {...kidTap(() => go(-1))} aria-label="Back">‹</button>
          <span class="story-dots">{pages.map((_, k) => <i key={k} class={(spread ? spreadOf(k) === spreadOf(i) && i < pages.length : k === i) ? 'on' : k < i ? 'seen' : ''} />)}</span>
          <button type="button" class={`sr-arrow next ${needsTap ? '' : 'ready'}`} {...kidTap(() => go(1))} aria-label="Next">›</button>
        </div>
      ))}

      {hint && <div class="sr-hint" role="status">{hint}</div>}
      {mode === 'choose' && (
        <div class="sr-choose">
          <div class="sr-choose-card">
            <span class="sr-choose-ico">🎙️</span>
            <b>{nar.by ? `${nar.by} has read this one` : 'This book has a narration'}</b>
            <Btn class="full" onClick={() => setMode('listen')}>▶ Read it to me</Btn>
            <Btn kind="secondary" class="full" onClick={() => setMode('read')}>I'll read it myself</Btn>
          </div>
        </div>
      )}
      {mode === 'record-setup' && (
        <div class="sr-choose">
          <div class="sr-choose-card">
            <span class="sr-choose-ico">🎙️</span>
            <b>Record yourself reading</b>
            <p class="muted small">Read each page, then tap <b>Stop · next page</b>. The page turns and the next recording starts. Later, the book can read itself in your voice and turn its own pages.</p>
            <Field label="Who's reading?"><input class="input" value={who} placeholder="e.g. Mummy, Daddy, Grandma" onInput={(e) => setWho(e.currentTarget.value)} /></Field>
            <Btn class="full" onClick={() => { setI(0); setMode('record'); setTimeout(startRec, 300); }}>● Start on page 1</Btn>
            <Btn kind="secondary" class="full" onClick={() => setMode('record')}>Start on this page</Btn>
            <button type="button" class="link small" onClick={() => setMode('read')}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
