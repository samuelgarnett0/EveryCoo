// Book view: picture books open sideways, full screen, as two-page spreads, even on a phone.
// The Android app turns the screen and hides the system bars (ScreenPlugin); in a browser we try
// the web's full screen and orientation lock, and quietly carry on if they're not allowed.
import { Capacitor, registerPlugin } from '@capacitor/core';

const NATIVE = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
const Screen = NATIVE ? registerPlugin('Screen') : null;
/** The Android window background, matched to the app's theme (see themes.js). */
export function setWindowBg(color) { Screen?.background({ color }).catch(() => { /* older app */ }); }

export async function setBookView(on) {
  if (Screen) { try { await Screen.bookView({ on }); return; } catch { /* older app: fall through */ } }
  try {
    if (on) {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
      await screen.orientation?.lock?.('landscape');
    } else {
      screen.orientation?.unlock?.();
      if (document.fullscreenElement) await document.exitFullscreen?.();
    }
  } catch { /* not allowed here: the spread still shows */ }
}

/** Child lock while a book is open: bars stay hidden and the side edges don't start Android's back gesture. */
export async function setChildLock(on) {
  if (Screen) { try { await Screen.childLock({ on }); } catch { /* older app */ } }
}

/** Android screen pinning: blocks home, recent apps and the notification shade until unpinned. */
export const canPin = !!Screen;
export async function setPinned(on) {
  if (!Screen) return false;
  try {
    await Screen.pin({ on });
    if (!on) return false;
    // Android asks first; give the grown-up a moment to tap "Pin" before checking
    for (let k = 0; k < 16; k++) {
      await new Promise((r) => setTimeout(r, 500));
      const { pinned } = await Screen.pinned();
      if (pinned) return true;
    }
  } catch { /* not allowed on this phone */ }
  return false;
}
export async function isPinned() { if (!Screen) return false; try { return (await Screen.pinned()).pinned; } catch { return false; } }

/** High refresh rate (Settings → Customise): ask Android for the screen's fastest rate. Kept on this phone. */
export const canFastRefresh = !!Screen;
export const fastRefreshOn = () => { try { return localStorage.getItem('everycoo:fastRefresh') === '1'; } catch { return false; } };
export async function setFastRefresh(on) {
  try { localStorage.setItem('everycoo:fastRefresh', on ? '1' : '0'); } catch { /* ignore */ }
  if (Screen) { try { await Screen.refresh({ fast: on }); } catch { /* older app */ } }
}
