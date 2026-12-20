// "Sleep's been unsettled lately": shown on Today and Sleep when the last few days look different,
// with what it could be and a Help sheet of gentle, NHS-based ideas for each.
import { useMemo } from 'preact/hooks';
import { useStore, getState, updateSettings } from '../lib/store.js';
import { haptic } from '../lib/native.js';
import { openSheet, useNow, toast } from '../ui/kit.jsx';
import { sleepPattern } from '../lib/sleepPattern.js';

const SLEEP_NHS = 'https://www.nhs.uk/baby/caring-for-a-newborn/helping-your-baby-to-sleep/';
const FEVER_NHS = 'https://www.nhs.uk/conditions/fever-in-children/';
const TEETH_TIPS_NHS = 'https://www.nhs.uk/baby/babys-development/teething/tips-for-helping-your-teething-baby/';

const HELP = {
  age: { ico: '🌱', tips: [
    'It\'s a normal stage, not something you\'ve done wrong, and it usually settles within a few weeks.',
    'Keep the same calm bedtime routine every night: bath, fresh nappy, story, cuddle, lights down.',
    'Lots of light, play and practising their new skills in the day; keep night-time dim, quiet and boring.',
    'Offer a little extra comfort for now – it won\'t undo good habits.',
  ], link: [SLEEP_NHS, 'NHS: helping your baby to sleep'] },
  teething: { ico: '🦷', title: 'Teething', tips: [
    'Signs include red cheeks, dribbling, chewing everything and being more unsettled than usual.',
    'Something to chew on helps, like a teething ring cooled in the fridge (not the freezer).',
    'Rub their gums gently with a clean finger.',
    'If they\'re in pain, a sugar-free paracetamol or ibuprofen made for babies can help – check the pack for their age.',
  ], link: [TEETH_TIPS_NHS, 'NHS: helping your teething baby'] },
  poorly: { ico: '🤒', title: 'Being poorly', tips: [
    'Colds, temperatures and sore tummies often disturb sleep for a few nights.',
    'Offer plenty of milk or drinks, and keep the room comfortably cool.',
    'Sleep usually settles a few days after they\'re better.',
    'Call 111 or your GP if they seem very unwell or you\'re worried. Call 999 if they\'re floppy, hard to wake or struggling to breathe.',
  ], link: [FEVER_NHS, 'NHS: high temperature in children'] },
  jabs: { ico: '💉', title: 'After vaccines', tips: [
    'It\'s common to be a bit unsettled, sore or have a mild temperature for a day or two after jabs.',
    'Extra cuddles and feeds help. Infant paracetamol can be given after some vaccines – check what you were told at the appointment.',
    'Call 111 or your GP if they seem very unwell, or a high temperature lasts more than 2 days.',
  ], link: [FEVER_NHS, 'NHS: high temperature in children'] },
  growth: { ico: '📈', title: 'A growth spurt', tips: [
    'Feeding more often, especially in the evening and night, is common during growth spurts.',
    'Follow their lead and feed when they\'re hungry – it usually only lasts a few days.',
  ], link: [SLEEP_NHS, 'NHS: helping your baby to sleep'] },
  naps: { ico: '🔄', title: 'Changing naps', tips: [
    'When babies are getting ready to drop a nap, they often fight it, nap short or wake early for a while.',
    'Try moving the nap a little later, or an earlier bedtime on days they nap less.',
  ], link: [SLEEP_NHS, 'NHS: helping your baby to sleep'] },
  routine: { ico: '🧳', title: 'Something new', tips: [
    'Travel, the clocks changing, starting nursery, a new room or a hot or cold night can all unsettle sleep.',
    'Keep the bedtime routine the same wherever you are; the room is best kept between 16°C and 20°C.',
  ], link: [SLEEP_NHS, 'NHS: helping your baby to sleep'] },
};
const titleOf = (w) => (w.id === 'age' ? w.band.title : HELP[w.id].title);

function usePattern() {
  useNow(30 * 60e3);
  const s = useStore();
  const p = useMemo(() => sleepPattern(s), [s.sleeps, s.feeds, s.teeth, s.illnesses, s.readings, s.vaccines, s.baby]);
  const hidden = (s.settings.unsettledHide || {})[s.baby.id];
  if (!p || (hidden && hidden.until > Date.now())) return null;
  return p;
}

export function UnsettledBanner() {
  const p = usePattern();
  const name = useStore((s) => s.baby.name);
  if (!p) return null;
  const top = p.why.filter((w) => w.id !== 'routine' && !w.maybe).slice(0, 2);
  return (
    <div class="low-banner unsettled pop-in">
      <div class="low-row">
        <span class="low-ico">🌙</span>
        <span class="grow"><b>{name || 'Their'}{name ? '\'s' : ''} sleep has been unsettled lately</b><br /><span class="small muted">{p.changes.join(' · ')}</span>
          {top.length > 0 && <><br /><span class="small">Could be: {top.map(titleOf).join(' or ')}</span></>}</span>
        <button type="button" class="mini-btn" onClick={() => { haptic('light'); openUnsettled(p); }}>Help</button>
      </div>
    </div>
  );
}

export function openUnsettled(p) {
  openSheet(({ close }) => <UnsettledHelp p={p} close={close} />, { title: 'Unsettled sleep' });
}

function UnsettledHelp({ p, close }) {
  const hide = () => {
    const s = getState();
    updateSettings({ unsettledHide: { ...(s.settings.unsettledHide || {}), [s.baby.id]: { until: Date.now() + 7 * 864e5 } } });
    toast('Hidden for a week'); close();
  };
  return (
    <div class="form unsettled-help">
      <p class="muted">Over the last few days: {p.changes.join(', ')}. Unsettled patches are really common and usually pass. Here's what it could be, most likely first.</p>
      {p.why.map((w) => {
        const h = HELP[w.id];
        return (
          <details key={w.id} class="un-why" open={w === p.why[0]}>
            <summary><span class="un-ico">{h.ico}</span><span class="grow"><b>{titleOf(w)}</b><br /><span class="small muted">{w.maybe ? 'Possible: ' : 'Because: '}{w.because}</span></span></summary>
            {w.id === 'age' && <p class="small">{w.band.text}</p>}
            <ul class="tip-list">{h.tips.map((t) => <li key={t}>{t}</li>)}</ul>
            <a class="btn btn-secondary" href={h.link[0]} target="_blank" rel="noopener">{h.link[1]} ↗</a>
          </details>
        );
      })}
      <p class="small muted">Always follow safe sleep: on their back, in a clear cot, in your room for the first 6 months. If you're worried, speak to your health visitor or GP.</p>
      <button type="button" class="link center" onClick={hide}>Hide this for a week</button>
    </div>
  );
}
