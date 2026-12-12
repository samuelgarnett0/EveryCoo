// In-app updates for the sideloaded Android app: check version.json next to the latest APK,
// download the APK in the app and hand it to Android's installer. Nobody needs to know what an APK is.
import { registerPlugin, CapacitorHttp, Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { isNative } from './native.js';
import { VERSION } from './changelog.js';

// The repo's new name first, then its old one (until GitHub's rename, only the old one answers).
const UPDATE_URLS = ['EveryCoo', 'EyeBaby'].map((r) => `https://github.com/samuelgarnett0/${r}/releases/download/latest-dev/version.json`);
export const UPDATE_URL = UPDATE_URLS[0];
const Updater = isNative && Capacitor.isPluginAvailable('Updater') ? registerPlugin('Updater') : null;
export const updatesSupported = () => !!Updater;

const parts = (v) => String(v || '').replace(/-.*$/, '').split('.').map((n) => +n || 0);
const newer = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };

/** Resolves to { remote, notes } when a newer build is available, otherwise null. */
export async function checkForUpdate() {
  if (!Updater) return null;
  const [info, res] = await Promise.all([
    CapApp.getInfo(),
    (async () => {
      let last;
      for (const url of UPDATE_URLS) {
        last = await CapacitorHttp.get({ url: `${url}?t=${Date.now()}`, responseType: 'json', connectTimeout: 10000, readTimeout: 10000 }).catch((e) => ({ status: 0, e }));
        if (last.status === 200) return last;
      }
      return last;
    })(),
  ]);
  if (res.status !== 200) throw new Error(`Couldn't reach the update server (${res.status})`);
  const remote = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
  if (!remote?.versionCode || !remote.apk) return null;
  if (remote.versionCode <= (+info.build || 0)) return null;
  const current = info.version || VERSION;
  const notes = (remote.notes || []).filter((n) => newer(n.v, current));
  return { remote, current, notes: notes.length ? notes : (remote.notes || []).slice(0, 1) };
}

let installPending = false;
let resumeHooked = false;

/** Download the APK, reporting progress 0–1. */
export async function downloadUpdate(url, onProgress) {
  const h = await Updater.addListener('progress', ({ done, total }) => onProgress?.(total > 0 ? done / total : null, done));
  try { await Updater.download({ url }); } finally { h.remove(); }
}

/**
 * Open Android's installer. The very first time, Android asks to allow EveryCoo to install updates:
 * we open that setting and carry on automatically when the user comes back.
 * Returns 'installing' or 'permission'.
 */
export async function installUpdate() {
  const r = await Updater.install();
  if (r.needsPermission) {
    installPending = true;
    if (!resumeHooked) {
      resumeHooked = true;
      CapApp.addListener('appStateChange', async ({ isActive }) => {
        if (!isActive || !installPending) return;
        const { allowed } = await Updater.canInstall();
        if (allowed) { installPending = false; Updater.install().catch(() => {}); }
      });
    }
    return 'permission';
  }
  return 'installing';
}
