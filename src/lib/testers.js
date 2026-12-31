// While EveryCoo is in testing on Google Play: a gentle daily nudge to open the app, and a firmer one late in the
// evening if it still hasn't been opened. Turn TESTING off for the public launch and it all disappears.
import { getState, updateSettings } from './store.js';
import { scheduleReminder, cancelReminder, isStoreBuild } from './native.js';

export const TESTING = false;

const day = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const at = (d, h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();

/** Tester reminders are on by default in the Play build while testing, off in the sideloaded build. */
export function testerReminders(st = getState().settings) {
  if (!TESTING) return false;
  return st.testerReminders ?? isStoreBuild;
}

const GENTLE = [
  ['🧪 Thanks for testing EveryCoo', 'When you get a moment, have a quick look today. A tap or two is plenty.'],
  ['🕊️ Coo says hello', 'A quick visit today really helps the test. Log something pretend, or play a round of Coo Catch.'],
  ['💛 Thanks for helping out', 'Pop into EveryCoo for a minute today if you can. Every day you open it helps.'],
];
const LATE = ['⏰ Last call for today', "You haven't opened EveryCoo today yet. A quick tap before midnight keeps your testing streak going. Thank you!"];

/** Call when the app is opened or comes back to the front. */
export function syncTesterReminders() {
  const now = new Date();
  const keys = (d) => [`tester-${day(d)}-a`, `tester-${day(d)}-b`];
  // Opening the app today means today's reminders aren't needed.
  keys(now).forEach(cancelReminder);
  if (!testerReminders()) {
    for (let i = 1; i <= 4; i++) { const d = new Date(now); d.setDate(d.getDate() + i); keys(d).forEach(cancelReminder); }
    return;
  }
  if (getState().settings.testerLastOpen !== day(now)) updateSettings({ testerLastOpen: day(now) });
  // The next few days, in case they don't open it again for a while.
  for (let i = 1; i <= 4; i++) {
    const d = new Date(now); d.setDate(d.getDate() + i);
    const [a, b] = keys(d);
    const [t, body] = GENTLE[(d.getDate() + i) % GENTLE.length];
    scheduleReminder(a, at(d, 18, 30), t, body);
    scheduleReminder(b, at(d, 21, 45), LATE[0], LATE[1]);
  }
}
