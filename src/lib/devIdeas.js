// Ideas talked through but not built yet, for the Developer page in the personal (OG) build only.
// Add to this list whenever an idea is discussed and left for later; move it out once it's built.
// Each idea: area, title, summary (one line on the card), detail (what it would do), and prompt (to paste to Claude).

const CONTEXT = 'EveryCoo baby tracker (repo samuelgarnett0/EyeBaby, Preact + Vite + Capacitor Android)';
const AFTER = 'Follow the existing patterns and styles, keep free/Pro as it is unless I say otherwise, test it in the browser, update the changelog and FEATURES.md, bump the version, and send me both APKs.';
const ask = (what) => `In the ${CONTEXT}, please build this:\n\n${what}\n\n${AFTER}`;
const mock = (what) => `In the ${CONTEXT}, please make a picture (mockup) first for this idea and show me before building it:\n\n${what}`;

export const DEV_IDEAS = [
  // ---- Simpler to use (from mockups/simple.html, waiting for review) ----
  {
    id: 'needs-you', area: 'Simpler to use', title: 'One "Needs you" card',
    summary: 'Medicine due, nappy alerts, low stock and bottle expiry in one card at the top of Today',
    detail: 'Instead of several banners and alerts stacked on Today, everything that needs doing now goes in one "Needs you" card at the top, most urgent first, each with its one-tap action (Give dose, Log nappy, Restocked, Bin bottle). When nothing needs you, the card disappears. Mocked up in mockups/simple.html (idea 1).',
    prompt: mock('Idea 1 from mockups/simple.html: one "Needs you" card at the top of Today that replaces the separate banners (medicine due/overdue, no wet or dirty nappy for too long, low medicine or formula stock, made bottle about to expire). Most urgent first, each row with its one-tap action, and the card hides itself when nothing needs doing.'),
  },
  {
    id: 'short-forms', area: 'Simpler to use', title: 'Short forms',
    summary: 'Forms show only what usually changes; the rest behind "More details"',
    detail: 'The bottle, nappy, sleep and dose forms open with just the fields people change most (amount, time) and keep the rest (milk colour, notes, poo consistency…) under "More details", remembering if you always open it. Mocked up in mockups/simple.html (idea 2).',
    prompt: mock('Idea 2 from mockups/simple.html: shorter log forms. Each form (bottle, breastfeed, nappy, sleep, dose, solids) shows only the fields people usually change, with the rest under a "More details" row that remembers if I always open it.'),
  },
  {
    id: 'page-settings', area: 'Simpler to use', title: 'Settings from each page',
    summary: 'A ⚙️ on each page opens that page\'s own settings',
    detail: 'Feeding settings from the Feed page, sleep settings from Sleep and so on, instead of going through More → Customise categories. Mocked up in mockups/simple.html (idea 3).',
    prompt: mock('Idea 3 from mockups/simple.html: a small ⚙️ in each page\'s header (Feed, Sleep, Nappy, Health, Growing pages, Everyday pages) that opens just that category\'s settings sheet, the same one that\'s in More → Customise categories now.'),
  },
  {
    id: 'simple-start', area: 'Simpler to use', title: 'A simple start',
    summary: 'New users start with the basics; extras are suggested as they use the app',
    detail: 'Onboarding switches on only feeds, sleep and nappies. As people use the app, EveryCoo suggests the next thing once ("Giving medicine? Turn on Health"), never more than one suggestion a day. Mocked up in mockups/simple.html (idea 4).',
    prompt: mock('Idea 4 from mockups/simple.html: a simple start. New users get only feeds, sleep and nappies; other categories are suggested one at a time when they become relevant (age, or what they log), at most one suggestion a day, each dismissible for good.'),
  },
  {
    id: 'one-word', area: 'Simpler to use', title: 'One word for one thing',
    summary: 'The same name everywhere: "Made bottle", "Wet", "Dirty"…',
    detail: 'Go through the app and use one name per thing: "Made bottle" not "bottle on the go" or "made-up bottle"; Wee/Wet and Poo/Dirty picked once and used everywhere. From the "smaller fixes" list in mockups/simple.html.',
    prompt: ask('A wording pass across the whole app so each thing has one name everywhere: pick one of "Made bottle" / "bottle on the go" / "made-up bottle", and one of Wee/Wet and Poo/Dirty, and use them in every screen, toast, notification, widget and the changelog from now on. List the choices for me first and wait for my OK before changing them.'),
  },
  {
    id: 'edit-in-place', area: 'Simpler to use', title: 'Edit every list in place',
    summary: 'The ✏️ chip used for bottle sizes on every list of amounts or choices',
    detail: 'Every list of amounts or choices (feed amounts, pump amounts, solids portions, temperature presets, play kinds…) can be edited right where you pick from it, with the same ✏️ Edit / ＋ Save chips the bottle sizes use.',
    prompt: ask('Use the ✏️ Edit / ＋ Save chips that the bottle sizes have on every other list of amounts or choices in the app (pump amounts, solids portions, play kinds, bath products and any others you find), so nothing needs a trip to Settings.'),
  },
  {
    id: 'undo', area: 'Simpler to use', title: 'Undo instead of "Are you sure?"',
    summary: 'Deleting shows "Deleted · Undo" for a few seconds instead of a pop-up',
    detail: 'Fewer pop-ups: deleting a log removes it straight away and shows a toast with Undo for about 6 seconds. Medicines and children would keep their confirm, because those are bigger.',
    prompt: ask('Replace the "Delete this…?" confirm pop-ups for single logs (feeds, sleeps, nappies, doses, readings, play, baths, potty, teeth and so on) with instant delete plus a "Deleted · Undo" toast for about 6 seconds. Keep the confirm for deleting a medicine, a child or all data.'),
  },
  {
    id: 'first-tips', area: 'Simpler to use', title: 'First-time tips, one at a time',
    summary: 'A small hint the first time you open a page, never a wall of text',
    detail: 'The first time each page opens, one small dismissible tip points at its most useful thing ("Hold a card to move or resize it"). One tip per page, once.',
    prompt: ask('First-time tips: the first time each page is opened, show one small dismissible tip bubble pointing at its most useful feature. One tip per page, shown once, remembered per phone, with a "Show tips again" switch in Settings.'),
  },
  {
    id: 'fewer-cards', area: 'Simpler to use', title: 'Fewer Today cards by default',
    summary: 'New users see the key cards; the rest under "Show more cards"',
    detail: 'Today starts with fewer cards for new users, with a "Show more cards" row at the bottom. People can still pin any card back.',
    prompt: mock('Fewer cards on Today by default for new users: the key few (Up next, Today so far, Recent, alerts), with a "Show more cards" row at the bottom that reveals the rest, and any card can be pinned to stay. Existing users keep their layout.'),
  },

  // ---- New features ----
  {
    id: 'emergency', area: 'New features', title: 'Emergency card',
    summary: 'NHS number, GP, blood group, allergies and medicines on one screen',
    detail: 'One screen to show a babysitter, nursery or A&E: the child\'s NHS number, date of birth, GP surgery and phone, blood group, allergies, regular medicines and their doses, and parents\' contact numbers. Reachable in one tap from the child\'s profile, a Today card and the widget, and works offline. Could be shared as a PDF.',
    prompt: ask('An "Emergency card" for each child: NHS number, date of birth, GP surgery and phone, blood group (optional), allergies (from the Allergies page), current and regular medicines with doses (from Health), and parents\' names and phone numbers. One tap from the child\'s profile and as a Today card, full screen and readable at arm\'s length, offline, and shareable as a PDF. Free.'),
  },
  {
    id: 'journal', area: 'New features', title: 'Notes and journal',
    summary: 'A free-text "today was…" entry for any day, shown in Look back',
    detail: 'A short diary entry for any day, with an optional photo and mood. Shows on that day in the history, in Look back with key moments, and can be exported in the PDF record.',
    prompt: ask('A journal: a short free-text note for any day ("today was…") with an optional photo and a mood face, one or more per day. Show it on that day in the day views, in Look back alongside key moments, and in the full PDF record. Add a Quick log button for it.'),
  },
  {
    id: 'qs-tile', area: 'New features', title: 'Quick Settings tile',
    summary: 'A button in the phone\'s pull-down panel to log without opening the app',
    detail: 'An Android Quick Settings tile (the panel you pull down from the top) that starts or stops a sleep, or opens a small log menu, without opening EveryCoo.',
    prompt: ask('An Android Quick Settings tile (TileService) for EveryCoo: tapping it starts a sleep when awake and wakes up when asleep (the tile shows the state and time), and long-press opens the app on Today. Use the same everycoo:// links the widgets and notification buttons use.'),
  },
  {
    id: 'babysitter', area: 'New features', title: 'Babysitter Mode: 1-tap text summary',
    summary: 'Copies their feeds, naps, allergies and emergency contacts as text for WhatsApp',
    detail: 'Alongside the GP and nursery PDFs: one tap copies (or shares) a short plain-text summary ready to paste into WhatsApp for a babysitter or grandparent. It covers the usual feeding pattern and amounts, nap times and bedtime, allergies, current medicines with doses and when last given, and emergency contacts. A preview lets you untick sections first. Pairs well with the Emergency card idea.',
    prompt: ask('A "Babysitter Mode" quick share: one tap builds a short plain-text summary for a babysitter (usual feed times and amounts, nap times and bedtime from the last week\'s pattern, allergies from the Allergies page, current medicines with doses and when each was last given, emergency contacts and GP number), shows a preview with a tick box per section, then copies it to the clipboard or opens the Android share sheet (WhatsApp first). Put it next to the PDF reports in Export and as a Quick log button. Free.'),
  },
  {
    id: 'voice', area: 'New features', title: 'Voice logging with Google Assistant',
    summary: '"Hey Google, log a wet nappy on EveryCoo" when both hands are full',
    detail: 'Hands-free logging through Google Assistant on Android: "log a wet nappy", "start a nap", "baby woke up", "log a 120 ml bottle". Built with Android App Actions (shortcuts.xml capabilities) that open the existing everycoo:// links and log straight away, with a toast or notification to confirm. Siri Shortcuts would come with an iPhone version, which doesn\'t exist yet.',
    prompt: ask('Voice logging with Google Assistant on Android: add App Actions (res/xml/shortcuts.xml capabilities, with a custom intent or built-in intents where they fit) so "Hey Google, log a wet nappy on EveryCoo", "start a nap on EveryCoo", "baby woke up on EveryCoo" and "log a 120 ml bottle on EveryCoo" log immediately through everycoo:// deep links (reuse the widget/notification link handling), then confirm with a short notification that has an Undo button. Also add matching static app shortcuts (long-press the app icon). Tell me which phrases Google supports and how to test them before publishing.'),
  },
  {
    id: 'pre-baby', area: 'New features', title: 'Pre-baby checklist and pregnancy moments',
    summary: 'Hospital bag and paperwork checklists, plus scan pictures, bump photos and pregnancy moments before the due date',
    detail: 'For parents who install EveryCoo before the baby arrives: a "Getting ready" page with a due date countdown and ready-made lists to tick off. Hospital bag (for mum, for baby, for the birth partner), nursery and sleep (cot, moses basket, blackout blind, room thermometer), feeding (whatever way you plan, with no pressure on any one way), out and about (car seat fitted, pram), and things to sort (birth plan, maternity and paternity leave, register the birth within 42 days, add baby to the GP, Child Benefit). Alongside the lists, a pregnancy timeline: save scan pictures (12 and 20 week scans, any extra ones) with the date and week, weekly bump photos shown side by side, first kicks, the gender reveal if they have one, and midwife appointments with notes. You can add, hide and reorder checklist items, both parents can see what\'s done through sharing, and once the baby is born the checklist tucks itself away while the scans and bump photos move into Moments as "Before you were born".',
    prompt: ask('A "Pre-baby checklist": in onboarding, let parents say the baby isn\'t here yet and enter a due date. Then show a "Getting ready" page (and a Today card with a due date countdown and "N of M ready") with ready-made, UK-focused lists: hospital bag (mum, baby, birth partner), nursery and sleep, feeding (neutral, whatever way they plan), out and about (car seat, pram), and things to sort (birth plan, leave, registering the birth within 42 days, GP registration, Child Benefit, with gov.uk / NHS links). Items can be ticked, added, hidden and reordered; ticks sync through live sharing. Add a pregnancy timeline on the same page: scan pictures (photo, date, week of pregnancy, note; take a photo of the printed scan or pick from the gallery, with an easy crop), weekly bump photos with a side-by-side or flick-through view, first kicks, gender reveal and midwife appointments (reuse the Appointments page). Store photos the same way Moments does. When they tap "Baby\'s here!" ask for the birthday and name, then hide the checklist (keep it under More for later) and move the scans and bump photos into Moments under a "Before you were born" heading, in the Look back card too. Checklist free; scan and bump photos follow the same free/Pro split as Moments.'),
  },
  {
    id: 'icon-colours', area: 'New features', title: 'App icon colours as a reward',
    summary: 'Change the app icon\'s colour to match your accent, or pick one, unlocked by an anniversary or milestone',
    detail: 'Let parents change the home-screen icon\'s colour: matching their accent colour, or their own choice from a few icon colours. Rather than just a setting, it could be a little reward: unlocked on the first anniversary of using EveryCoo, or by reaching a milestone (100 feeds logged, a month of logging every day, baby\'s first birthday). Android only allows a fixed set of icons made in advance (activity-alias entries in the manifest, switched on and off), so it would be a handful of ready-made colours, not any colour. Switching icons can briefly close the app or move the home-screen shortcut on some phones, so it needs a clear "your icon will change" note.',
    prompt: ask('App icon colours as a reward: add a few ready-made icon colours (matching the main accent palettes) as Android activity-alias entries, each with its own adaptive icon, and switch between them with a small native plugin (PackageManager.setComponentEnabledSetting, one alias enabled at a time, DONT_KILL_APP). Offer them in Customise as "App icon", with an option to follow the accent colour. Lock them behind a reward: the first anniversary of installing EveryCoo, or milestones like 100 feeds logged, logging every day for a month, or baby\'s first birthday, with a small celebration when one unlocks. Show a note that the home-screen icon may move or the app may restart. Keep the default icon for the store listing. Tell me what Play allows and how it behaves on Samsung launchers before building.'),
  },
  {
    id: 'thickener', area: 'New features', title: 'Feed thickener with the bottles',
    summary: 'Thickener (e.g. for reflux) tracked like a medicine but added to bottles, with scoops left in the tin',
    detail: 'Some babies have a prescribed or recommended thickener added to their milk. It behaves like a medicine (an amount per bottle, a tin that runs out, a prescription to reorder) but it is given in the bottle, not as a dose. Set it up once (name, scoops per amount of milk, tin size), then logging or making a bottle asks "Thickener added?" (on by default once set up), works out the scoops for that bottle\'s size, and takes them off the tin. The tin shows in Supplies and in the stock reminders like formula and medicines, and the bottle row shows a small "thickened" tag.',
    prompt: ask('Feed thickener with the bottles: let parents set up a thickener (name, how many scoops per 100 ml or per bottle, scoops or grams in a tin, low-stock warning) under Feed settings. When a bottle is logged or made, show "Thickener added" (on by default once set up), work out the scoops for that bottle\'s amount and take them off the tin, like formula tracking. Show the tin in the Supplies card and stock reminders, offer "New tin" when it runs out, and tag thickened bottles in history and reports ("thickened"). Keep any advice to "follow your GP, health visitor or pharmacist". Free.'),
  },
  {
    id: 'med-search', area: 'New features', title: 'Find medicines by searching',
    summary: 'Type a name and pick the medicine: strength, form, ingredients and dosing filled in for you',
    detail: 'Instead of typing every detail by hand, search for the medicine ("Calpol infant", "ibuprofen 100mg/5ml") and pick it from a list with its picture. EveryCoo fills in the strength, whether it\'s a liquid, tablet, sachet and so on, the active ingredients (so the double-dose check knows that two different brands are both paracetamol) and the usual pack size. Parents still check and confirm the dose for their child. It needs a trustworthy UK source: the NHS medicines pages, the dm+d (the NHS dictionary of medicines and devices) or the openFDA/EMA data. Searching would need the internet; everything picked is saved on the phone.',
    prompt: ask('Medicine search when adding a medicine: research which UK source we can use (NHS dm+d via the NHS Terminology Server/TRUD, NHS website medicines A to Z, or another open dataset with a licence that allows it in an app) and tell me the options and any sign-up before building. Then add a search box at the top of the medicine editor that looks up products by name, shows matches with strength and form, and on picking one fills in name, strength, form (liquid/tablet/sachet/etc.), unit, pack size and active ingredients. Store the ingredients on the medicine and use them in the double-dose check (two products sharing an ingredient count together). The parent still confirms the dose. Keep manual entry, work offline after picking, and never send anything about the child. Free.'),
  },
  {
    id: 'watch', area: 'New features', title: 'Watch app',
    summary: 'Log feeds, nappies and sleep from your wrist, and see the next feed or dose at a glance',
    detail: 'A small companion app for Wear OS watches (Galaxy Watch, Pixel Watch). One-tap buttons for the logs you use most (wet, dirty, bottle, breast left/right, start and stop sleep), the running feed or sleep timer, and a glance at the next feed, nap and when the next medicine dose is allowed. A watch face tile and complication show the time since the last feed. Everything goes through the phone, so nothing new leaves the family. Apple Watch would come with an iPhone version.',
    prompt: ask('A Wear OS companion app for EveryCoo: a small native Kotlin/Compose for Wear OS module in the same Android project, paired with the phone app through the Wearable Data Layer (MessageClient/DataClient), no internet or account. On the watch: buttons for the quick logs (wet, dirty, bottle with an amount, breast left/right, start/stop sleep), the running timer with Stop, and a glance at the next feed, nap and next allowed medicine dose; plus a Tile and a complication showing time since the last feed. Logs are sent to the phone, which saves them through the same code as the widgets and notification buttons, and the phone sends a small summary back after each change. Check what Google Play needs for a Wear OS listing and tell me before publishing.'),
  },
  {
    id: 'sleep-plan', area: 'New features', title: 'Sleep training plan',
    summary: 'Pick a gentle method and follow a night-by-night plan, with how each night went',
    detail: 'Builds on the sleep training tips. Choose a method (gradual retreat, kissing game, controlled comforting, bedtime fading), a start night and who is doing bedtime. Each night shows the step for tonight (where the chair goes, how long between checks) and a quick log afterwards: how long to settle, wake-ups, how it felt. A small chart shows settling time coming down, and it suggests holding a step for longer if a night was hard. Shared with the other carer so everyone does the same thing. Age-aware: not offered under 6 months.',
    prompt: ask('A sleep training plan in EveryCoo, building on the "Sleep training and settling" tips sheet in src/screens/Sleep.jsx. Per child: pick a method (gradual retreat, kissing game, controlled comforting, bedtime fading), a start date and a pace. Each night shows tonight\'s step and a quick after-bedtime log (time to settle, wake-ups, how it went 1–5), stored in a new per-child key added to CHILD_KEYS and the backup. A card on the Sleep page and an optional Today card show tonight\'s step and a settling-time chart. Hold a step longer after a hard night. Gentle, NHS-friendly wording, not offered under 6 months, and links to the health visitor. Add it to search, FEATURES.md and the changelog.'),
  },
  {
    id: 'stock-places', area: 'New features', title: 'Nappy stock, and stock in more than one place',
    summary: 'Track nappies and wipes, and where things are kept: changing bag, changing table, cupboard, nursery',
    detail: 'Adds nappies (by size) and wipes to Supplies, counting down as nappies are logged. Any stock, medicines included, can be split across places: "Calpol: 1 bottle in the kitchen cupboard, 1 in the changing bag", "Size 4 nappies: 30 on the changing table, 6 in the bag". When you log a nappy or a dose you can say where it came from (it remembers the usual place), and the Supplies card warns when one place runs low ("Only 2 nappies left in the changing bag") even if there are plenty at home, with a "Moved some over" button to top it up. Good for nursery or grandparents\' houses too.',
    prompt: ask('Stock in more than one place in EveryCoo. 1) Add nappies (by size) and wipes as trackable supplies that count down when a nappy is logged, with a pack size and "New pack" restock, shown on the Supplies card. 2) Let any stock (nappies, wipes, formula, medicines) be split across named places the family sets up (changing bag, changing table, kitchen cupboard, nursery, grandparents). Each place has its own count and low level; logging a nappy or a dose takes from the usual place for that item, with a quick switch to another place. The Supplies card warns per place ("Only 2 nappies left in the changing bag") and offers "Moved some over" to transfer between places. Keep the existing single-count stock working unchanged for anyone who doesn\'t use places. Sync places through the usual sharing. Add to search, FEATURES.md and the changelog.'),
  },
  {
    id: 'bottle-additives', area: 'New features', title: 'Medicines added to bottles',
    summary: 'Log a sachet (like Gaviscon Infant) as part of a bottle, counted as a dose, and spot the pattern',
    detail: 'Some medicines go in the bottle, like infant reflux sachets mixed into a feed. When logging a bottle, an "Added to this bottle" row lets you pick one of your medicines (sachets, powders, drops). It saves the bottle and the dose together, so the dose counts towards the medicine\'s safety limits (maximum a day, gap between doses) and stock, and the bottle shows a small medicine badge in the history. After a few days, if it\'s always added to the same bottle (for example the first of the day, or every bottle), EveryCoo asks "Add Gaviscon to the first bottle each day?" and from then on pre-fills it, with a reminder if that bottle is logged without it.',
    prompt: ask('Let medicines be added to bottles in EveryCoo. In the bottle form (and made-bottle flow) add an optional "Added to this bottle" picker listing the child\'s medicines whose form suits it (sachet, powder, drops). Saving creates the bottle feed and a linked dose (dose.feedId, feed.addedMedIds) so the dose goes through the same safety checks (daily maximum, minimum gap) and stock tracking as any dose, with the same warnings before saving. Show a small medicine badge on the bottle in history and on Today; deleting the bottle asks whether to delete the dose too. Pattern spotting: after 3+ days, if a medicine is added to the same bottle slot each day (first bottle of the day, last bottle, or every bottle), show a one-time prompt to make it automatic; then pre-fill it on that bottle and nudge if that bottle is logged without it. Add to search, FEATURES.md and the changelog.'),
  },
  {
    id: 'clothes-changes', area: 'New features', title: 'Clothes changes',
    summary: 'Log an outfit change and why: sick, a leak or blowout past the nappy, spills, too hot or cold',
    detail: 'A quick "Clothes change" log with a reason: sick, nappy leak or blowout, wee leak, food or milk spill, too hot or cold, or other. It can be added straight from a sick or nappy log ("Needed a change of clothes?"). Over time it spots patterns: lots of leaks might mean the nappy size is wrong ("3 leaks this week, maybe time for the next size up?"), and lots of sick changes after feeds can show in the reflux and sick history. It also helps with packing the changing bag ("You usually need 2 spare outfits a day").',
    prompt: ask('Add clothes changes to EveryCoo. A quick log (Quick log action, optional tracker) with a time and a reason: sick, nappy leak/blowout, wee leak, food or milk spill, too hot/cold, other, plus an optional note. Offer "Needed a change of clothes?" as a one-tap follow-up after logging sick or a dirty/wet nappy, linking the two. Show changes in the day history and a weekly count by reason. Insights: 3+ leaks in 7 days suggests checking the nappy fit or going up a size; frequent sick changes show alongside the sick history; a typical number of changes a day suggests how many spare outfits to pack. Sync through sharing, include in backups, and add to search, FEATURES.md and the changelog.'),
  },
  {
    id: 'seasons', area: 'Look and feel', title: 'Seasonal backgrounds',
    summary: 'The Hand-drawn background changes gently with the season: blossom, summer leaves, autumn, winter',
    detail: 'In the Hand-drawn style, the leaves and paper shift with the time of year: spring blossom and fresh green, full summer leaves, autumn oranges with a few falling leaves, and winter sprigs with berries and a little frost. It follows the date (and the hemisphere, so Australia gets summer at Christmas), stays calm and dim at night, and can be switched off to keep the usual leaves. It could also pick up occasions already in the app, like a little holly near Christmas.',
    prompt: ask('Add seasonal backgrounds to the Hand-drawn style in EveryCoo. Using new hand-drawn leaf sets for spring, summer, autumn and winter (art to be supplied in public/look/leaves/<season>/), pick the set from the date, flipping seasons for the southern hemisphere based on the phone\'s time zone. Recolour them for the theme the same way as the current leaves (src/lib/look.jsx), keep them dim in dark mode and hidden in sleep mode. Add a Settings → Customise toggle "Seasonal leaves" (on by default) that falls back to the current leaves. Optionally add small touches near occasions the app already knows (holly at Christmas). Add to search, FEATURES.md and the changelog.'),
  },
  {
    id: 'recovery', area: 'New features', title: 'Parent recovery',
    summary: 'For the birthing parent: postnatal check, their own medicines, pelvic floor reminders',
    detail: 'A small optional section for the parent: the 6–8 week postnatal check reminder, their own medicines with the same double-dose protection, gentle pelvic floor exercise reminders, and links to NHS postnatal and mental health support. Fits with the daily check-in.',
    prompt: ask('An optional "You" category for the birthing parent: a reminder for the 6 to 8 week postnatal check, their own medicines (reusing the medicine tracker with double-dose protection, kept separate from the children\'s), optional pelvic floor exercise reminders, and NHS links for postnatal recovery and mental health. It should sit with the daily check-in and be easy to switch off.'),
  },
  {
    id: 'weekly', area: 'New features', title: 'Weekly summary',
    summary: 'Every Sunday: feeds, sleep and nappies compared with last week',
    detail: 'A notification and a card every Sunday evening: total and average feeds, milk, sleep and nappies this week against last week, the best night, and any new milestones. Shareable with a partner.',
    prompt: ask('A weekly summary: every Sunday evening a notification opens a summary card with this week against last week for feeds, bottle milk, sleep (night and naps), nappies, plus the best night\'s sleep and any milestones or new teeth. It can be shared as an image or text with a partner and switched off in Reminders.'),
  },
  {
    id: 'more-timers', area: 'New features', title: 'More timers in the notification bar',
    summary: 'Pumping, bath and screen-time timers on the lock screen too',
    detail: 'Sleeps and breastfeeds already show as a running notification. Pumping, bath and screen-time (TV) timers could too, each with Stop.',
    prompt: ask('Extend the running-timer notification (src/lib/liveTimers.js and LiveTimerPlugin) to the pump timer, the bath timer and the screen-time (TV) timer, each with a live clock and a Stop button that ends it the same way the app does.'),
  },
  {
    id: 'teething-links', area: 'New features', title: 'Teething on the sleep chart',
    summary: 'Show teething days on the sleep and temperature charts',
    detail: 'When a child is marked as teething, show those days as a band on the sleep charts and the temperature readings, so rough nights are explained when looking back.',
    prompt: ask('Record teething periods (start and end, from the "Teething" button on the Teeth page) instead of only the current one, and show them as a soft band on the sleep charts, the week view and the temperature readings, labelled "Teething".'),
  },
  {
    id: 'animated-books', area: 'New features', title: 'Moving pictures in your own books',
    summary: 'Import picture books with animated pages (GIF, video or Lottie), not just still images',
    detail: 'Your own books currently take PDFs and images. Pages could also be short looping videos, GIFs or Lottie animations, with optional tap-to-play sounds, so a book made in Canva with moving elements keeps its movement.',
    prompt: ask('Let "Your own books" pages be animated: accept GIF, WebP, MP4 (muted loop) and Lottie JSON pages alongside PDFs and images, including inside a ZIP, and play them in the book reader and page-turn view. Keep files in IndexedDB like the others.'),
  },
  {
    id: 'layout-share', area: 'New features', title: 'Per-child card layouts you can share',
    summary: 'Each child gets their own Today layout, and you can send it to a partner, carer or babysitter to use if they want',
    detail: 'Today\'s card layout (order, sizes, hidden cards) and Quick log buttons become per child, with a "Same for all children" switch for families who prefer one layout. From the edit screen, "Share this layout" sends it to anyone in the family (partner, grandparent, babysitter) through the usual sharing. It arrives as a suggestion, never a change: "Sam shared Isla\'s layout – Use it / Preview / No thanks", so each person keeps their own phone the way they like. Either parent can share, and either can choose to keep layouts in step automatically if both want that.',
    prompt: ask('Per-child Today layouts with optional sharing. 1) Move settings.homeLayout (order, size, hidden, removed) into each child\'s data (add it to CHILD_KEYS handling with a migration that copies the current shared layout to every child), with a "Same layout for all children" switch in the edit screen. 2) "Share this layout" in the edit screen sends the layout (and optionally the Quick log buttons) through the existing family sharing (Drive or file swap) as a suggestion item, never applied automatically. 3) The other phone shows a card: "<name> shared <child>\'s layout – Preview / Use it / No thanks". Preview shows Today with it applied until Done. 4) An optional "Keep our layouts in step" switch per child, on only when both phones turn it on. Layouts stay per phone otherwise.'),
  },
  {
    id: 'book-art', area: 'New features', title: 'New art for the built-in books',
    summary: 'Replace the stretched, pixelated emoji pictures in the built-in books with proper Canva art',
    detail: 'The built-in books (all but Goodnight, Coo) draw their pictures with emojis blown up to fill the page, which look pixelated on big screens. They\'ll be redrawn in Canva and swapped in the same way as Goodnight, Coo: one picture per page, the words kept in the app so narration and text size still work. Design pages 3:4 (e.g. 1500 × 2000), or wide with a safe middle if "Extra art on big screens" is built first. Until then, a quick improvement: draw the emojis smaller with a soft scene behind, so they are never scaled past their sharp size.',
    prompt: ask('Swap in new art for the built-in books: I\'ll provide one image per page (exported from Canva) for each book. Convert them to WebP (about 1200 px on the long side, quality ~80), put them in public/stories/<book-id>/ like goodnight-coo, set art: true, ratio, coverImg and src/bg per page in src/lib/stories.js, keep each page\'s text as it is, and check the app size afterwards. Remove the emoji-scene drawing for books that now have art.'),
  },
  {
    id: 'book-haptics', area: 'New features', title: 'Vibrations that match the sound',
    summary: 'Each tap in a book buzzes like the thing it is: a cow\'s moo is long and deep, a star a quick sparkle',
    detail: 'Children love the buzz when tapping the stars. Every tappable thing could get its own vibration pattern shaped like its sound: a cow a long, deep, swelling moo; a duck two short quacks; a dog quick barks; a drum a hard thump; a star a light twinkle; rain a soft patter. On phones that support it (most newer Android phones), strength and depth vary too, not just on/off. A setting to turn it down or off for parents, and it stays gentle.',
    prompt: ask('Sound-shaped haptics in the story reader: a small library of named vibration patterns (cow moo: long, deep, rising then fading; duck: two short; dog: 2-3 sharp; drum: one strong thump; star: quick light twinkle; rain: soft irregular patter; plus a default), played when a tappable element makes its sound and timed to match it. On Android use a native Capacitor method with VibrationEffect.createWaveform (amplitudes where hasAmplitudeControl) and VibrationEffect.Composition primitives (LOW_TICK, THUD, SPIN, QUICK_RISE) where supported, falling back to plain on/off timings. Let pieces in your own books pick a pattern too. Add a "Book vibrations: off / gentle / full" setting.'),
  },
  {
    id: 'book-stickers', area: 'New features', title: 'Tap and drag things in your own books',
    summary: 'Canva pages with pieces a child can tap (a sound, a wiggle) or drag around the page',
    detail: 'Canva downloads every page as one flat picture, so nothing in it can be tapped or moved. Instead: in Canva, download the background on its own, and each thing to play with (a duck, a ball, a star) as its own PNG with a transparent background (Download → PNG → "Transparent background", one element selected at a time). In EveryCoo, an "Add pieces" step on each page lets you drop those PNGs where they belong and pick what each one does: tap to wiggle, bounce or play a sound (your own recording or a built-in one), or drag freely, or drag to a spot ("put the duck in the pond") that cheers when it lands. Works with the child lock and multitouch the reader already has.',
    prompt: ask('Interactive pieces for "Your own books": an editor on each page to add transparent PNGs (exported one by one from Canva) on top of the page picture, positioned and sized in page-relative units so they hold on any screen. Each piece gets a behaviour: tap (wiggle, bounce, spin, play a recorded or built-in sound), drag freely, or drag to a target area with a cheer and snap when dropped there. Handle several fingers at once with pointer events, keep it inside the child lock, store pieces and sounds in IndexedDB with the book, and include them in backups and book sharing.'),
  },
  {
    id: 'book-drawing', area: 'New features', title: 'Drawing and colouring in books',
    summary: 'A crayon on story pages, and colouring-in pages made in Canva',
    detail: 'A crayon button in the reader lets a child scribble on any page in a few chunky colours, with a clear button; drawings can be kept with the book or wiped when the page turns. Colouring pages: a black line drawing made in Canva (Draw tool or line-art elements) is marked as a colouring page, and tapping inside a shape fills it with the chosen colour, so small hands get a neat result. Finished pictures can be saved to Moments.',
    prompt: ask('Drawing in the story reader: a crayon toggle with 6 to 8 big colour swatches, thick smooth strokes on a canvas over the page (pressure-free, multitouch so two fingers draw two lines), undo and clear, and a per-book choice to keep drawings or wipe them on page turn. Plus "colouring page" pages: a line-art image where a tap flood-fills the closed area under the finger with the chosen colour (on a canvas, with a tolerance so anti-aliased lines still stop the fill). A save button puts the finished picture in Moments. All inside the child lock.'),
  },
  {
    id: 'book-wide', area: 'New features', title: 'Extra art on big screens and foldables',
    summary: 'Phones show the story; tablets and unfolded foldables reveal more of the picture instead of stretching it',
    detail: 'Make each page in Canva wider than needed (for example 2400 × 1200), with everything important in the middle (a phone-shaped safe area, shown as a guide in our Canva tips). On a phone the reader shows just that middle part: the whole story. On a tablet or an unfolded foldable it shows more to each side: extra scenery, little hidden characters, background details. Optionally a separate "big screen" layer can add extras only there (a hidden mouse to find). No stretching or black bars on any screen.',
    prompt: ask('"Wide pages" for your own books: the imported page can be wider (and taller) than the visible area, with a safe area set per book (default centred, phone ratio, adjustable in a small editor that shows the crop on phone, tablet and unfolded-foldable shapes). The reader fits the safe area and then fills the rest of the screen with the surrounding art (object-fit cover around the safe box, never cutting into it), recalculating on fold/unfold and rotation. Optional extra layer images that only show when the screen is wide enough. Add a page to the Canva help with the sizes and safe-area guide.'),
  },

  {
    id: 'twins', area: 'New features', title: 'Twins mode',
    summary: 'Feed both at once, log for both in one tap, see them side by side',
    detail: 'For twins (or two little ones close in age): a breastfeed timer for tandem feeding (one on each side, one child per side, both timed together), bottles logged for both at once with separate amounts, one-tap nappy and sleep logs for "both", and Today showing both children side by side instead of switching. Each child keeps their own history, centiles and medicine double-dose checks.',
    prompt: ask('A twins mode (switched on when two or more children share a birth date, or by hand in You & your children): tandem breastfeeding with one child on each side timed together, logging a bottle, nappy or sleep for both children in one go (with separate amounts where it matters), and a side-by-side Today showing both children\'s Up next and Today so far. Each child keeps their own logs, charts and double-dose checks. Decide with me whether it\'s Pro (more than one child is Pro today). Make a mockup first and show me.'),
  },
  // ---- Reaching more people ----
  {
    id: 'a11y', area: 'Reaching more people', title: 'Accessibility check',
    summary: 'TalkBack labels, large text and contrast',
    detail: 'Go through every screen with TalkBack and the phone\'s largest text size: labels on icon buttons, sensible reading order, nothing cut off, enough contrast in light and dark.',
    prompt: ask('An accessibility pass over every screen: add labels to icon-only buttons, check reading order with a screen reader in mind, make sure nothing is cut off at the largest text size, and check colour contrast in light and dark mode. List what you changed.'),
  },
  {
    id: 'us', area: 'Reaching more people', title: 'US version',
    summary: 'fl oz, °F and the CDC growth charts',
    detail: 'Units already switch. A US setting would also use the CDC charts after 2 years, US vaccine schedule instead of the NHS one, and US wording (diaper, pacifier).',
    prompt: ask('A "Country" setting (UK default, US): for the US use fl oz and °F by default, CDC/WHO growth charts as recommended in the US, the CDC vaccine schedule instead of the NHS one, US wording (diaper, pacifier, formula brands) and no NHS links. List the changes before starting.'),
  },
  {
    id: 'i18n', area: 'Reaching more people', title: 'Regions and languages',
    summary: 'The app in other languages, with health advice from each country\'s own health service, not just the NHS',
    detail: 'Two parts. Languages: move all text into translation files so the app can be offered in other languages. Regions: everything medical follows the parent\'s country, chosen at setup and changeable in Settings: the vaccination schedule (UK NHS, US CDC, Ireland HSE, Australia, Canada, Germany STIKO and so on), growth charts (UK-WHO, CDC/WHO for the US), medicine doses and minimum ages, symptom-helper advice and links (NHS 111 becomes the local equivalent, emergency numbers 999/911/112/000), safe sleep and feeding guidance, units (ml/oz, kg/lb, °C/°F) and date formats. Each region\'s medical content is checked against its official source before that region goes live; until then a region falls back to WHO guidance with a clear note. A big job, best done once the wording has settled.',
    prompt: ask('Regions and languages for EveryCoo. 1) Languages: move all user-facing text into language files with a small t() helper, keep English as it is, and add one more language as a test. 2) Regions: add a region setting (asked at onboarding, guessed from the phone locale, changeable in Settings) and move every piece of region-specific health content behind it: vaccination schedule, growth chart reference, medicine dosing and age limits, symptom-helper wording and links, emergency and advice numbers, safe sleep and feeding guidance, units and date format. Structure it as one data module per region (uk first, from the current NHS content), each listing its official sources and the date checked, with a WHO-based fallback clearly labelled. Do not invent medical content: list what each new region needs and its official sources, and tell me how big the job is before starting.'),
  },

  // ---- Home-screen widgets ----
  {
    id: 'widget-vertical', area: 'Widgets', title: 'Tall (vertical) widget',
    summary: 'A tall, narrow widget option as well as the wide ones',
    detail: 'A portrait layout for the Quick log widget: a column of buttons (2 wide) with the latest feed, nappy and sleep at the top, for people who keep a narrow strip down the side of their home screen.',
    prompt: mock('A vertical (tall, narrow) layout for the Android home-screen Quick log widget: buttons stacked 1–2 wide, with the latest feed, nappy and sleep at the top. Show me the picture first, then build it as a new widget size option.'),
  },
  {
    id: 'widget-resize', area: 'Widgets', title: 'Drag to resize, more buttons as it grows',
    summary: 'Resize the widget on the home screen and it fills the space with more quick logs',
    detail: 'The widgets become resizable from the home screen (long-press, drag the handles). As a widget gets bigger it shows more Quick log buttons in the order you chose, and as it shrinks it drops the last ones, instead of having fixed small and big widgets.',
    prompt: ask('Make the Android home-screen widgets resizable (resizeMode horizontal|vertical, sensible min/max cells). Use the widget\'s current size (onAppWidgetOptionsChanged / getAppWidgetOptions) to show as many Quick log buttons as fit, in the user\'s chosen order, adding buttons as it grows and dropping the last ones as it shrinks. Keep the existing small and big widgets working for people who already placed them.'),
  },
  {
    id: 'widget-cards', area: 'Widgets', title: 'Key Today cards as widgets',
    summary: 'Up next, Tummy, Sleep timer, Supplies, medicine due… on the home screen',
    detail: 'Some of the key Today cards as their own widgets: Up next (next feed/nap estimate), Tummy, the Sleep timer with start/stop, Supplies (what\'s running low), medicine due, and Today so far. Each updates when you log something, and tapping opens that part of the app.',
    prompt: mock('Home-screen widgets for some of the key Today cards: Up next, Tummy, Sleep timer (with start/stop), Supplies, Medicine due and Today so far. Show me pictures of each first so I can pick which to build; then build the chosen ones, updating when anything is logged and opening the right page when tapped.'),
  },
  {
    id: 'widget-styles', area: 'Widgets', title: 'Widget styles, plain by default',
    summary: 'A few widget looks to pick from, with the solid default style first instead of glass',
    detail: 'Widgets get a style picker (default solid in the app\'s colours, glass, dark, minimal…). New widgets use the default solid style rather than the glass look they have now; glass stays as an option.',
    prompt: mock('Widget styles: a picker with a few looks (default solid in the app colours, glass, dark, minimal). New widgets should use the default solid style, not the current glass one; glass stays as a choice. Show me the styles side by side first.'),
  },
  // ---- Decisions to make ----
  {
    id: 'helper-name', area: 'Decisions', title: 'Name for the symptom helper',
    summary: '"Should I worry?", "Quick health check", "Where to get help"…',
    detail: 'Options suggested: "Should I worry?" (what parents think in the moment), "Quick health check" (plain and calm), "Where to get help" (it points to 999, 111, GP or pharmacist), "Unwell? Start here" (works as a Health card), "Check symptoms" (short and clear). Nothing renamed yet.',
    prompt: `In the ${CONTEXT}, rename the symptom helper to "<pick one: Should I worry? / Quick health check / Where to get help / Unwell? Start here / Check symptoms>" everywhere it appears (Health card, More, Today alerts, PDFs, changelog wording from now on). ${AFTER}`,
  },
  {
    id: 'pro-tiers', area: 'Decisions', title: 'Free vs Pro questions',
    summary: 'More than one child, School vs Vaccines, widgets, centiles, free trial, price',
    detail: 'From FEATURES.md: should more than one child be Pro? School & nursery and Vaccines in the same tier? One free story? Widgets free as a hook? Centile charts and a health summary PDF free? A 7-day free trial versus the referral route? Is £19.99 one-off for both parents the right price?',
    prompt: `In the ${CONTEXT}, change what's free and what's Pro as follows: <write the decisions>. Update the Pro screen list, FEATURES.md, the Play listing text in docs/ and any "Pro" pills. ${AFTER}`,
  },
  {
    id: 'vaccine-updates', area: 'Decisions', title: 'Vaccine schedule updates without a release',
    summary: 'Download schedule changes instead of waiting for an app update (not worth it yet)',
    detail: 'The NHS schedule is built in and changes rarely. A small hosted file checked monthly could update it between releases. Talked about and parked as not worth it yet.',
    prompt: ask('Let the vaccine schedule update itself: host the schedule as a JSON file in this repo\'s docs/ (GitHub Pages), check it at most once a month, fall back to the built-in one offline, and tell the user when it changed.'),
  },
];
