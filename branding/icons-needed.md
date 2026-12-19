# Icons still needed

Everything here still shows as a (softened) emoji in the hand-drawn look.

## Still needed
- **New features:** SOS / emergency 🆘, wipes 🧻, place pin 📍 (changing bag, grandparents'), stopwatch ⏱
- **Everyday buttons:** chart 📊, calendar page 🗓, speaker 🔊, cloud ☁ (sync), tools 🛠, paperclip 📎, shopping bag 🛍, helping hands 🤝, finish flag 🏁, clock 🕘
- **Faces:** heart eyes 😍, grimace 😬 (teething), kiss 😘 (the kissing game), shrug 🤷

## Done
Medicine shapes are drawn in code (`src/ui/medicon.jsx`) so they take each medicine's colour. Occasions, everyday, faces,
buttons, places, family, potty and school icons are in `public/look/icons` and mapped in `src/lib/look.jsx`.
People and baby faces keep their own colours (`NATURAL` in look.jsx); everything else takes the theme colour.

## Fine to keep as emoji
- Foods (about 120), avatar faces with skin tones, story-book animals, the medicine emoji picker, and the small ✓ ★ ♥ marks inside text.
