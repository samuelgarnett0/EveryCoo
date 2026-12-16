// Stories with EveryCoo: short picture books starring Coo, a little dove.
// Every page is a scene made of emoji (x / y are % of the picture, s is the size as % of its width).
// Page kinds:
//   text   – a picture and words
//   find   – tap the hiding places to see what's behind (toddlers)
//   sounds – tap the animals to hear what they say (toddlers)
//   count  – tap each one to count it (toddlers)
//   layers – a painted background with drawn characters on top that change pose when tapped

const SKY = 'linear-gradient(180deg, #bfe8ff 0%, #e6f6ff 70%, #c8f0c0 70%, #a8e29c 100%)';
const DUSK = 'linear-gradient(180deg, #ffb38a 0%, #ffd6a5 45%, #c9b6ff 100%)';
const NIGHT = 'linear-gradient(180deg, #1b1f4b 0%, #2c2f6e 60%, #3d3a7a 100%)';
const NIGHT_GRASS = 'linear-gradient(180deg, #1b1f4b 0%, #2c2f6e 68%, #1f4d3a 68%, #1a3d2f 100%)';
const RAIN = 'linear-gradient(180deg, #9fb3c8 0%, #c5d3e0 70%, #8fbf8a 70%, #79ad74 100%)';
const FARM = 'linear-gradient(180deg, #bfe8ff 0%, #e6f6ff 60%, #f3d98b 60%, #e9c46a 100%)';
const POND = 'linear-gradient(180deg, #bfe8ff 0%, #e6f6ff 55%, #8fd3c7 55%, #5fb8b0 100%)';
const ROOM = 'linear-gradient(180deg, #ffe8d6 0%, #fff3e6 72%, #e7c9a9 72%, #d9b48f 100%)';
const solid = (c) => `radial-gradient(circle at 50% 45%, ${c} 0%, #111 75%)`;

export const STORIES = [
  {
    // Illustrated book: each page is a full painting with the words drawn in, so there's no caption under it.
    id: 'goodnight-coo', title: 'Goodnight, Coo', cover: '🌙', coverImg: './stories/goodnight-coo/cover.webp', art: true, ratio: 3 / 4,
    tint: ['#2b3a63', '#e9b98a'], ages: [0, 36],
    blurb: 'A gentle bedtime rhyme. Little Coo says goodnight to a lamb, an owl and a frog, then snuggles down to sleep.',
    pages: [
      { src: './stories/goodnight-coo/0.webp', bg: '#1f2b4d', text: 'Goodnight, Coo' },
      { src: './stories/goodnight-coo/1.webp', bg: '#e9a873', text: 'The golden sun is sinking low, the sky turns soft and deep. Little Coo yawns a tiny yawn. It\'s nearly time for sleep.' },
      { src: './stories/goodnight-coo/2.webp', bg: '#c9a0a8', text: 'Down in the meadow, soft and green, a woolly lamb lies down. "Baa, baa," whispers Little Coo, "Goodnight, my sleepy friend."' },
      { src: './stories/goodnight-coo/3.webp', bg: '#3c4f76', text: 'Up in the oak tree, tall and wide, a spotted owl blinks twice. "Too-whit, too-whoo," says Little Coo, "Goodnight, my feathered friend."' },
      { src: './stories/goodnight-coo/4.webp', bg: '#7a6d9c', text: 'Beside the pond where rushes sway, a tiny frog hops in. "Ribbit, ribbit," hums Little Coo, "Goodnight, my splashy friend."' },
      { src: './stories/goodnight-coo/5.webp', bg: '#c98d7c', text: 'Back in the nest of twigs and moss, Coo tucks each wing in tight. One gentle stroke from head to tail. "Coo, coo… goodnight, goodnight."' },
      { src: './stories/goodnight-coo/6.webp', bg: '#2a3560', text: 'Moonlight glows on sleepy eyes, the stars shine soft and bright. Shhh… Little Coo is fast asleep. Goodnight, sweet world, goodnight.' },
    ],
  },
  {
    // The same rhyme as a layered scene: one wide meadow, with Coo and friends on top so they move when tapped.
    // x / y are where each one's feet stand (% of the whole meadow), w its width. A phone shows the middle of
    // the meadow; an unfolded phone or tablet shows all of it, with extra friends at the sides.
    id: 'goodnight-coo-play', title: 'Goodnight, Coo: tap and play', cover: '🌙', coverImg: './stories/goodnight-coo-play/meadow.webp',
    tint: ['#c9b6ff', '#ffd6a5'], ages: [0, 36], interactive: true,
    blurb: 'The bedtime rhyme with friends who move. Tap Coo, the lamb, the owl and the frog. On a bigger or unfolded screen you see the whole meadow.',
    pages: [
      { kind: 'layers', bg: './stories/goodnight-coo-play/meadow.webp', text: 'Goodnight, Coo', items: [
        { src: 'lamb', alt: 'lamb-sleep', x: 14, y: 62, w: 11, say: 'Baa!' }, { src: 'frog', alt: 'frog-hop', x: 87, y: 88, w: 8, say: 'Ribbit!', hop: true },
        { src: 'coo', alt: 'coo-flap', x: 50, y: 96, w: 17, say: 'Coo!' }] },
      { kind: 'layers', bg: './stories/goodnight-coo-play/meadow.webp', text: 'The golden sun is sinking low, the sky turns soft and deep. Little Coo yawns a tiny yawn. It\'s nearly time for sleep.', items: [
        { src: 'coo', alt: 'coo-flap', x: 46, y: 96, w: 16, say: 'Yawn!' }] },
      { kind: 'layers', bg: './stories/goodnight-coo-play/meadow.webp', text: 'Down in the meadow, soft and green, a woolly lamb lies down. "Baa, baa," whispers Little Coo, "Goodnight, my sleepy friend."', items: [
        { src: 'lamb', alt: 'lamb-sleep', x: 36, y: 60, w: 12, say: 'Baa, baa!' }, { src: 'coo', alt: 'coo-flap', x: 58, y: 96, w: 14, say: 'Goodnight!' }] },
      { kind: 'layers', bg: './stories/goodnight-coo-play/meadow.webp', text: 'Up in the oak tree, tall and wide, a spotted owl blinks twice. "Too-whit, too-whoo," says Little Coo, "Goodnight, my feathered friend."', items: [
        { src: 'lamb-sleep', alt: 'lamb', x: 12, y: 62, w: 12, say: 'Baa!' }, { src: 'owl', alt: 'owl-sleep', x: 62, y: 46, w: 7, say: 'Too-whit, too-whoo!' },
        { src: 'coo', alt: 'coo-flap', x: 44, y: 96, w: 14, say: 'Goodnight!' }] },
      { kind: 'layers', bg: './stories/goodnight-coo-play/meadow.webp', text: 'Beside the pond where rushes sway, a tiny frog hops in. "Ribbit, ribbit," hums Little Coo, "Goodnight, my splashy friend."', items: [
        { src: 'frog', alt: 'frog-hop', x: 37, y: 84, w: 9, say: 'Ribbit!', hop: true }, { src: 'coo', alt: 'coo-flap', x: 60, y: 96, w: 14, say: 'Coo!' }] },
      { kind: 'layers', bg: './stories/goodnight-coo-play/meadow.webp', text: 'Back in the nest of twigs and moss, Coo tucks each wing in tight. One gentle stroke from head to tail. "Coo, coo… goodnight, goodnight."', items: [
        { src: 'coo', alt: 'coo-sleep', x: 50, y: 96, w: 18, say: 'Coo, coo…' }] },
      { kind: 'layers', bg: './stories/goodnight-coo-play/meadow.webp', night: true, text: 'Moonlight glows on sleepy eyes, the stars shine soft and bright. Shhh… Little Coo is fast asleep. Goodnight, sweet world, goodnight.', items: [
        { src: 'lamb-sleep', x: 30, y: 62, w: 12, say: 'Zzz' }, { src: 'owl-sleep', alt: 'owl', x: 62, y: 46, w: 7, say: 'Hoo…' },
        { src: 'frog', x: 75, y: 86, w: 8, say: 'Zzz' }, { src: 'coo-sleep', x: 50, y: 96, w: 17, say: 'Shhh…' }] },
    ],
  },
  {
    id: 'coos-colours', title: 'Coo\'s Colours', cover: '🌈', tint: ['#ff8fab', '#8be9fd'],
    ages: [0, 24], blurb: 'Big, bold colours on dark pages, easy for little eyes to see.',
    pages: [
      { bg: solid('#3a0d12'), items: [['🍎', 50, 50, 46, 'breathe']], text: 'Red! A shiny red apple.' },
      { bg: solid('#3d3200'), items: [['🌞', 50, 50, 46, 'breathe']], text: 'Yellow! The big yellow sun.' },
      { bg: solid('#0d3315'), items: [['🐸', 50, 50, 46, 'hop']], text: 'Green! A happy green frog. Ribbit, ribbit!' },
      { bg: solid('#0b2340'), items: [['🐳', 50, 50, 46, 'float']], text: 'Blue! A big blue whale. Splash!' },
      { bg: solid('#3d1f00'), items: [['🍊', 50, 50, 46, 'breathe']], text: 'Orange! A round orange orange.' },
      { bg: solid('#2a0d3d'), items: [['🍇', 50, 50, 46, 'breathe']], text: 'Purple! Juicy purple grapes.' },
      { bg: solid('#3d0d2a'), items: [['🌸', 50, 50, 46, 'spin']], text: 'Pink! A pretty pink flower.' },
      { bg: 'linear-gradient(180deg, #e6f6ff, #fff)', items: [['🌈', 50, 48, 56, 'float'], ['🕊️', 80, 20, 12, 'float']], text: 'All the colours together make… a rainbow!' },
    ],
  },
  {
    id: 'wheres-duckling', title: 'Where\'s Duckling?', cover: '🐥', tint: ['#fde68a', '#86efac'],
    ages: [12, 48], interactive: true, blurb: 'Hide and seek! Tap the hiding places to help Coo find Duckling.',
    pages: [
      { bg: SKY, items: [['🕊️', 35, 45, 22, 'float'], ['🐥', 68, 66, 18, 'hop']], text: 'Coo and Duckling are playing hide and seek. "Ready or not, here I come!"' },
      {
        kind: 'find', bg: SKY, prompt: 'Is Duckling hiding here? Tap to look!',
        spots: [{ e: '🌳', x: 28, y: 60, s: 34, hide: '🐌', say: 'Just a sleepy snail!' }, { e: '🪴', x: 74, y: 70, s: 24, hide: '🐞', say: 'A little ladybird!' }],
      },
      {
        kind: 'find', bg: FARM, prompt: 'What about on the farm? Tap to look!',
        spots: [{ e: '🛖', x: 28, y: 58, s: 32, hide: '🐭', say: 'Squeak! A mouse!' }, { e: '🪣', x: 74, y: 72, s: 22, hide: '🐸', say: 'Ribbit! A frog!' }],
      },
      {
        kind: 'find', bg: POND, prompt: 'Maybe by the pond? Tap to look!',
        spots: [{ e: '🪨', x: 26, y: 70, s: 26, hide: '🐢', say: 'A slow little tortoise!' }, { e: '🌾', x: 72, y: 62, s: 30, hide: '🐥', say: 'FOUND YOU, Duckling!', win: true }],
      },
      { bg: POND, items: [['🐥', 40, 62, 22, 'hop'], ['🕊️', 64, 46, 20, 'float'], ['💛', 52, 24, 10, 'breathe']], text: '"You found me!" giggles Duckling. "Now it\'s your turn to hide, Coo!"' },
    ],
  },
  {
    id: 'coo-on-the-farm', title: 'Coo on the Farm', cover: '🐮', tint: ['#86efac', '#fde68a'],
    ages: [12, 48], interactive: true, blurb: 'Tap the animals to hear what they say, then say it too!',
    pages: [
      { bg: FARM, items: [['🕊️', 30, 30, 18, 'float'], ['🛖', 70, 62, 28], ['🌻', 18, 78, 12], ['🌻', 88, 80, 10]], text: 'Coo flies over the green hills to visit the farm.' },
      {
        kind: 'sounds', bg: FARM, prompt: 'Tap the animals. What do they say?',
        animals: [{ e: '🐮', x: 25, y: 62, s: 28, say: 'Moo!' }, { e: '🐑', x: 58, y: 70, s: 22, say: 'Baa!' }, { e: '🐷', x: 82, y: 64, s: 22, say: 'Oink!' }],
      },
      {
        kind: 'sounds', bg: FARM, prompt: 'Tap them again. Can you say it too?',
        animals: [{ e: '🦆', x: 20, y: 70, s: 20, say: 'Quack!' }, { e: '🐴', x: 50, y: 58, s: 28, say: 'Neigh!' }, { e: '🐔', x: 80, y: 72, s: 20, say: 'Cluck!' }],
      },
      {
        kind: 'sounds', bg: FARM, prompt: 'Who is making all that noise?',
        animals: [{ e: '🐶', x: 28, y: 66, s: 26, say: 'Woof!' }, { e: '🐱', x: 72, y: 66, s: 24, say: 'Miaow!' }],
      },
      { bg: DUSK, items: [['🕊️', 70, 32, 16, 'float'], ['🛖', 30, 64, 26], ['🐮', 60, 74, 14]], text: 'Bye-bye, farm! Moo, baa, oink, quack! Coo flies home for her tea.' },
    ],
  },
  {
    // Count-and-wake (kind 'countplay'): everyone starts asleep; each tap wakes one and lights the next number above.
    // what is one friend for the whole page (with n), or a list for a mix. Spots are laid out to fit any screen.
    id: 'count-stars-play', title: 'Count the Stars: wake up and count', cover: '⭐', coverImg: './stories/count-stars-play/sky.webp',
    tint: ['#7c83fd', '#ffd27a'], ages: [18, 60], interactive: true,
    blurb: 'Everyone in the sky is asleep. Tap each one to wake it up and count it, and watch the numbers light up as you go, all the way to ten.',
    pages: [
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'moon', n: 1, text: 'Up in the sky, the moon is asleep. Tap to wake it up!', done: 'One sleepy moon. Hello, moon!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'planet', n: 2, text: 'Two little planets are snoozing. Can you count them?', done: 'Two round planets!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'alien', n: 3, text: 'Shh… three tiny aliens. Wake them up one by one.', done: 'Three friendly aliens!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'rocket', n: 4, text: 'Four rockets are parked for the night. Count them!', done: 'Four rockets, ready to whoosh!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'star', n: 5, text: 'Five stars are fast asleep. Tap each one.', done: 'Five twinkly stars!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'alien', n: 6, text: 'More aliens! How many can you find?', done: 'Six aliens waving hello!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'star', n: 7, text: 'Lots of sleepy stars. Count them all.', done: 'Seven shining stars!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'planet', n: 8, text: 'A whole row of planets. Let\'s count!', done: 'Eight spinning planets!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: 'rocket', n: 9, text: 'So many rockets! Wake them up and count.', done: 'Nine zooming rockets!' },
      { kind: 'countplay', bg: './stories/count-stars-play/sky.webp', what: ['moon', 'star', 'star', 'planet', 'planet', 'alien', 'alien', 'rocket', 'rocket', 'star'], text: 'Everyone together now! Count all the way to ten.', done: 'Ten! You counted everyone!' },
      { kind: 'layers', bg: './stories/count-stars-play/sky.webp', text: 'One moon, lots of stars, and one sleepy little you. Tap to say goodnight. Goodnight, sky!', items: [
        { src: 'star-on', alt: 'star', x: 12, y: 40, w: 9, say: 'Night night!' }, { src: 'planet-on', alt: 'planet', x: 32, y: 42, w: 12, say: 'Goodnight!' },
        { src: 'moon-on', alt: 'moon', x: 50, y: 78, w: 22, say: 'Goodnight!' }, { src: 'star-on', alt: 'star', x: 70, y: 34, w: 9, say: 'Twinkle!' },
        { src: 'alien-on', alt: 'alien', x: 88, y: 80, w: 9, say: 'Bye bye!' }, { src: 'rocket-on', alt: 'rocket', x: 34, y: 92, w: 9, say: 'Whoosh!' }] },
    ],
  },
  {
    id: 'count-the-stars', title: 'Count the Stars', cover: '⭐', tint: ['#7c83fd', '#c9b6ff'],
    ages: [24, 60], interactive: true, blurb: 'A bedtime counting game. Tap each one to count it.',
    pages: [
      { bg: NIGHT, items: [['🕊️', 50, 62, 20, 'float'], ['🌙', 78, 22, 14]], text: 'It\'s night time. Coo looks up at the big dark sky.' },
      { kind: 'count', bg: NIGHT, prompt: 'Tap the stars to count them.', item: '⭐', spots: [[20, 30], [50, 20], [78, 34], [35, 62], [68, 66]], done: 'Five twinkly stars!' },
      { kind: 'count', bg: NIGHT_GRASS, prompt: 'Now count the glowing fireflies.', item: '✨', spots: [[25, 50], [55, 40], [80, 58]], done: 'Three glowing fireflies!' },
      { kind: 'count', bg: NIGHT_GRASS, prompt: 'Who\'s that? Count the owls.', item: '🦉', spots: [[22, 52], [50, 44], [78, 52], [50, 74]], done: 'Four wise owls. Hoo-hoo!' },
      { bg: NIGHT, items: [['🌙', 50, 32, 22, 'float'], ['🪺', 50, 74, 22], ['🕊️', 50, 64, 12, 'breathe']], text: 'One moon, lots of stars, and one sleepy little you. Goodnight!' },
    ],
  },
  {
    id: 'coo-and-the-rainy-day', title: 'Coo and the Rainy Day', cover: '☔', tint: ['#8be9fd', '#c5d3e0'],
    ages: [30, 72], blurb: 'Coo doesn\'t like the rain, until Frog shows her how fun it can be.',
    pages: [
      { bg: RAIN, items: [['🌧️', 50, 20, 22], ['🌳', 30, 62, 32], ['🕊️', 36, 46, 12]], text: 'Pitter, patter! Rain is falling on Coo\'s tree. "Oh no," sighs Coo. "I wanted to play outside."' },
      { bg: RAIN, items: [['🐸', 60, 72, 20, 'hop'], ['🕊️', 30, 40, 14]], text: 'Frog hops past, smiling. "Rain is the BEST!" says Frog. "Come and see."' },
      { bg: RAIN, items: [['💦', 50, 74, 26], ['🐸', 50, 60, 16, 'hop'], ['🕊️', 78, 42, 13, 'float']], text: 'SPLASH! Frog jumps into a big puddle. Coo dips one toe in. It\'s cold and wiggly!' },
      { bg: RAIN, items: [['🐌', 26, 76, 16], ['🌷', 56, 74, 14], ['🌷', 72, 76, 12], ['🕊️', 50, 40, 13]], text: 'Snail slides out to say hello, and the flowers drink up the rain. Slurp, slurp!' },
      { bg: SKY, items: [['🌥️', 30, 22, 22], ['🌤️', 70, 24, 22], ['🕊️', 50, 58, 14, 'float']], text: 'Then the clouds drift away, and the sun peeks out to see what all the splashing is about.' },
      { bg: SKY, items: [['🌈', 50, 36, 50], ['🐸', 30, 76, 14, 'hop'], ['🕊️', 66, 70, 13, 'float']], text: '"Look! A rainbow!" says Coo. "Rainy days are fun after all."' },
    ],
  },
  {
    id: 'coos-first-day', title: 'Coo\'s First Day', cover: '🎒', tint: ['#fdba74', '#f9a8d4'],
    ages: [30, 72], blurb: 'Coo\'s first day at nursery. For little ones starting somewhere new.',
    pages: [
      { bg: ROOM, items: [['🎒', 62, 66, 22], ['🕊️', 38, 50, 18, 'float']], text: 'Today is Coo\'s first day at Nest Nursery. Her tummy feels all fluttery.' },
      { bg: ROOM, items: [['🫂', 50, 52, 30, 'breathe'], ['💛', 74, 26, 10]], text: 'Coo gets a big, squeezy cuddle. "I\'ll be back after snack time," says her dad. "I promise."' },
      { bg: ROOM, items: [['🧱', 22, 74, 14], ['🎨', 46, 74, 14], ['🏖️', 72, 74, 14], ['🐰', 80, 50, 14]], text: 'Inside there are blocks and paints and a sandpit. And there\'s Bunny, sitting all alone.' },
      { bg: ROOM, items: [['🕊️', 30, 54, 14], ['🐰', 70, 56, 14], ['🧱', 50, 72, 10], ['🧱', 50, 62, 10], ['🧱', 50, 52, 10]], text: '"Do you want to build a tower?" asks Coo. Bunny smiles. Up, up, up it goes!' },
      { bg: ROOM, items: [['🧱', 40, 76, 10], ['🧱', 56, 78, 10], ['🧱', 48, 70, 10], ['😆', 50, 34, 18, 'hop']], text: 'CRASH! The tower tumbles down. Coo and Bunny giggle, and build it all over again.' },
      { bg: ROOM, items: [['🍎', 36, 66, 14], ['🥛', 60, 66, 14], ['🚪', 82, 56, 22], ['🕊️', 80, 46, 8]], text: 'Snack time! Apple slices and milk. And then… who\'s that at the door?' },
      { bg: DUSK, items: [['🕊️', 40, 52, 18, 'float'], ['🕊️', 62, 48, 22, 'breathe'], ['⭐', 50, 22, 10, 'twinkle']], text: '"Did you have a good day?" asks Dad. "The best!" says Coo. "Can I come back tomorrow?"' },
    ],
  },
];

export const AGE_BANDS = [
  { id: 'baby', label: 'Babies', sub: '0–12 months', min: 0, max: 12 },
  { id: 'toddler', label: 'Toddlers', sub: '1–3 years', min: 12, max: 36 },
  { id: 'kid', label: 'Little kids', sub: '3 years +', min: 36, max: 999 },
];

/** Stories that suit a child of `months`, best fit first. */
export function storiesFor(months) {
  if (months == null) return [];
  return STORIES.filter((s) => months >= s.ages[0] && months <= s.ages[1])
    .sort((a, b) => Math.abs((a.ages[0] + a.ages[1]) / 2 - months) - Math.abs((b.ages[0] + b.ages[1]) / 2 - months));
}
export const bandStories = (band) => STORIES.filter((s) => s.ages[0] < band.max && s.ages[1] > band.min);
export const ageText = (s) => (s.ages[1] <= 24 ? `0–${s.ages[1]} months` : `${s.ages[0] < 12 ? `${s.ages[0]} months` : `${Math.round(s.ages[0] / 12 * 2) / 2}`}–${Math.round(s.ages[1] / 12)} years`.replace(/^0 months/, '0'));
