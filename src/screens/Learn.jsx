// Learn: flash cards and a "find it" game that help little ones learn their first words.
// Pictures are emoji for now (placeholders until drawn cards arrive). Words are said aloud by the phone.
import { useState, useMemo, useEffect } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { haptic } from '../lib/native.js';
import { say } from '../lib/speak.js';
import { Card, Segmented, Chips, Btn } from '../ui/kit.jsx';
import { ChildChip } from './Children.jsx';
import { openWord } from './Milestones.jsx';

// [emoji, word, sound it makes (animals and vehicles)]
export const DECKS = [
  { id: 'animals', label: 'Animals', icon: '🐶', cards: [['🐶', 'dog', 'Woof woof!'], ['🐱', 'cat', 'Meow!'], ['🐮', 'cow', 'Moo!'], ['🐷', 'pig', 'Oink oink!'], ['🐑', 'sheep', 'Baa!'], ['🦆', 'duck', 'Quack quack!'], ['🐴', 'horse', 'Neigh!'], ['🐔', 'chicken', 'Cluck cluck!'], ['🐸', 'frog', 'Ribbit!'], ['🦁', 'lion', 'Roar!'], ['🐘', 'elephant', 'Toot!'], ['🐵', 'monkey', 'Ooh ooh ah ah!'], ['🐟', 'fish'], ['🐦', 'bird', 'Tweet tweet!'], ['🐝', 'bee', 'Buzz!'], ['🐻', 'bear', 'Grr!']] },
  { id: 'food', label: 'Food', icon: '🍌', cards: [['🍌', 'banana'], ['🍎', 'apple'], ['🍞', 'bread'], ['🧀', 'cheese'], ['🥛', 'milk'], ['🍪', 'biscuit'], ['🥕', 'carrot'], ['🍓', 'strawberry'], ['🥚', 'egg'], ['🍝', 'pasta'], ['🍇', 'grapes'], ['💧', 'water']] },
  { id: 'home', label: 'At home', icon: '🏠', cards: [['🛁', 'bath'], ['🛏️', 'bed'], ['🪑', 'chair'], ['🚪', 'door'], ['🥄', 'spoon'], ['🥤', 'cup'], ['🧸', 'teddy'], ['📚', 'book'], ['⚽', 'ball'], ['👟', 'shoes'], ['🧦', 'socks'], ['🧢', 'hat']] },
  { id: 'out', label: 'Out & about', icon: '🚗', cards: [['🚗', 'car', 'Beep beep!'], ['🚌', 'bus', 'Beep!'], ['🚂', 'train', 'Choo choo!'], ['✈️', 'aeroplane', 'Neeeow!'], ['🚲', 'bike', 'Ring ring!'], ['🚜', 'tractor', 'Brrrm!'], ['🚒', 'fire engine', 'Nee naw!'], ['⛵', 'boat'], ['🌳', 'tree'], ['🌸', 'flower'], ['☀️', 'sun'], ['🌙', 'moon']] },
  { id: 'body', label: 'My body', icon: '👃', cards: [['👃', 'nose'], ['👀', 'eyes'], ['👂', 'ears'], ['👄', 'mouth'], ['✋', 'hand'], ['🦶', 'feet'], ['🦷', 'teeth'], ['💇', 'hair'], ['👶', 'baby'], ['🤗', 'cuddle']] },
  { id: 'feel', label: 'Feelings', icon: '😊', cards: [['😊', 'happy'], ['😢', 'sad'], ['😠', 'cross'], ['😴', 'sleepy'], ['😲', 'surprised'], ['😨', 'scared'], ['🤒', 'poorly'], ['😋', 'yummy']] },
];

const ageMonths = (birth) => (birth ? (Date.now() - new Date(birth).getTime()) / (30.44 * 864e5) : 18);
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const sayCard = (c) => say(c[2] ? `${c[1]}. ${c[2]}` : c[1]);

/** Look & say: one big card at a time. Tap it to hear the word; next and back to move along. */
function LookSay({ deck }) {
  const order = useMemo(() => shuffle(deck.cards), [deck.id]);
  const [i, setI] = useState(0);
  const [pop, setPop] = useState(0);
  const c = order[i % order.length];
  const go = (d) => { haptic('light'); setI((n) => (n + d + order.length) % order.length); };
  const tap = () => { haptic('light'); setPop((n) => n + 1); sayCard(c); };
  return (
    <div class="fc-wrap">
      <button type="button" class="fc-card" key={`${i}-${pop}`} onClick={tap} aria-label={`${c[1]}, tap to hear it`}>
        <span class="fc-pic">{c[0]}</span>
        <span class="fc-word">{c[1]}</span>
        {c[2] && <span class="fc-sound">{c[2]}</span>}
      </button>
      <div class="fc-nav">
        <button type="button" class="fc-arrow" onClick={() => go(-1)} aria-label="Back">‹</button>
        <span class="muted small">{(i % order.length) + 1} of {order.length}</span>
        <button type="button" class="fc-arrow" onClick={() => go(1)} aria-label="Next">›</button>
      </div>
      <Btn kind="secondary" class="full" onClick={() => openWord(null, { word: c[1] })}>🗣️ They said it!</Btn>
    </div>
  );
}

/** Find it: "Where's the dog?" – tap the right picture. Fewer pictures for younger children. */
function FindIt({ deck, choices }) {
  const [round, setRound] = useState(0);
  const [wrong, setWrong] = useState(null);
  const [right, setRight] = useState(false);
  const [score, setScore] = useState(0);
  const set = useMemo(() => shuffle(deck.cards).slice(0, Math.min(choices, deck.cards.length)), [deck.id, round, choices]);
  const target = useMemo(() => set[Math.floor(Math.random() * set.length)], [set]);
  const ask = () => say(`Where's the ${target[1]}?`);
  useEffect(() => { setWrong(null); setRight(false); const t = setTimeout(ask, 350); return () => clearTimeout(t); }, [target]);
  const pick = (c) => {
    if (right) return;
    if (c === target) {
      haptic('success'); setRight(true); setScore((n) => n + 1);
      say(c[2] ? `Yes! ${c[1]}! ${c[2]}` : `Yes! The ${c[1]}!`);
      setTimeout(() => setRound((n) => n + 1), 1700);
    } else { haptic('light'); setWrong(c[1]); say(`That's the ${c[1]}. Where's the ${target[1]}?`); }
  };
  return (
    <div class="fc-wrap">
      <button type="button" class="fc-ask" onClick={() => { haptic('light'); ask(); }}>🔊 Where's the <b>{target[1]}</b>?</button>
      <div class={`fc-grid n${set.length}`} key={round}>
        {set.map((c) => (
          <button type="button" key={c[1]} class={`fc-choice ${right && c === target ? 'right' : ''} ${wrong === c[1] ? 'wrong' : ''}`} onClick={() => pick(c)} aria-label={c[1]}>
            <span class="fc-pic">{c[0]}</span>
            {(right && c === target) || wrong === c[1] ? <span class="fc-word">{c[1]}</span> : null}
          </button>
        ))}
      </div>
      <p class="muted small center">{score ? `${score} found ⭐` : 'Say the word together, then let them point or tap.'}</p>
    </div>
  );
}

export function LearnPanel() {
  const birth = useStore((s) => s.baby.birth);
  const m = ageMonths(birth);
  const [mode, setMode] = useState(m < 18 ? 'look' : 'find');
  const [deckId, setDeck] = useState('animals');
  const deck = DECKS.find((d) => d.id === deckId);
  const choices = m < 24 ? 2 : m < 36 ? 3 : 4;
  return (
    <div class="learn">
      <Card class="learn-intro" delay={0}>
        <p class="small"><b>Little and often.</b> Sit together, point and say the word, and copy back any sound they make. A few minutes when they're happy and alert is plenty.</p>
      </Card>
      <Segmented options={[{ value: 'look', label: 'Look & say', icon: '🎴' }, { value: 'find', label: 'Find it', icon: '🔎' }]} value={mode} onChange={setMode} />
      <Chips options={DECKS.map((d) => ({ value: d.id, label: `${d.icon} ${d.label}` }))} value={deckId} onChange={(v) => v && setDeck(v)} />
      <Card delay={40}>
        {mode === 'look' ? <LookSay deck={deck} /> : <FindIt deck={deck} choices={choices} />}
      </Card>
    </div>
  );
}

export function LearnScreen() {
  return (
    <div class="screen">
      <header class="screen-head"><h1>Learn</h1><ChildChip /></header>
      <LearnPanel />
    </div>
  );
}
