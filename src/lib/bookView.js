// The Android window background, matched to the app's theme (see themes.js), through ScreenPlugin.
import { Capacitor, registerPlugin } from '@capacitor/core';

const NATIVE = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
const Screen = NATIVE ? registerPlugin('Screen') : null;
export function setWindowBg(color) { Screen?.background({ color }).catch(() => { /* older app */ }); }
