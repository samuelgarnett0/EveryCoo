// Say a word out loud: the phone's own speech engine in the app, the browser's voice on the web.
// Quietly does nothing where neither is available (the parent says it instead).
import { isNative } from './native.js';

let tts = null;
export async function say(text) {
  try {
    if (isNative) {
      tts = tts || (await import('@capacitor-community/text-to-speech')).TextToSpeech;
      await tts.stop().catch(() => {});
      await tts.speak({ text, lang: 'en-GB', rate: 0.85, pitch: 1.05 });
      return true;
    }
    if (typeof speechSynthesis !== 'undefined') {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB'; u.rate = 0.85; u.pitch = 1.05;
      speechSynthesis.speak(u);
      return true;
    }
  } catch { /* no voice on this phone */ }
  return false;
}
