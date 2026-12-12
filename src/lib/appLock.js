// App lock: EveryCoo asks for the phone's fingerprint, face or screen lock when it opens, and again when you
// come back to it after a while. The choice is kept on this phone only (never synced or put in backups),
// so a partner's phone or a restored backup can never lock anyone out. On by default when the phone has a
// screen lock; parents can switch it off (with a warning) if they'd rather have the convenience.
import { registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { useEffect, useState } from 'preact/hooks';
import { isNative } from './native.js';

const Lock = isNative ? registerPlugin('AppLock') : null;
const KEY = 'everycoo:lock';
const listeners = new Set();

export function lockPrefs() {
  try { return { on: true, after: 60, hide: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { on: true, after: 60, hide: false }; }
}
export function setLockPrefs(patch) {
  const next = { ...lockPrefs(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  if ('hide' in patch) Lock?.secure({ on: !!next.hide }).catch(() => {});
  listeners.forEach((f) => f());
  return next;
}

let locked = isNative && lockPrefs().on;
let leftAt = null;
const emit = () => listeners.forEach((f) => f());
export const isLocked = () => locked;
export function lockNow() { if (lockPrefs().on) { locked = true; emit(); } }

/** Can this phone lock the app? (needs a fingerprint, face or screen lock set up) */
export async function lockAvailable() {
  if (!Lock) return { available: false, biometric: false };
  try { return await Lock.available(); } catch { return { available: false, biometric: false }; }
}

/** Ask the phone to check it's you. Resolves true when it is. */
export async function askUnlock(subtitle = '') {
  if (!Lock) return true;
  try {
    const r = await Lock.unlock({ title: 'Unlock EveryCoo', subtitle });
    return !!r?.ok;
  } catch { return false; }
}

export async function unlock() {
  if (await askUnlock()) { locked = false; emit(); return true; }
  return false;
}

/** Call once at start-up. */
export function initAppLock() {
  if (!Lock) return;
  const p = lockPrefs();
  if (p.hide) Lock.secure({ on: true }).catch(() => {});
  if (p.on) lockAvailable().then((a) => { if (!a.available) { locked = false; emit(); } });
  CapApp.addListener('appStateChange', ({ isActive }) => {
    const q = lockPrefs();
    if (!q.on) return;
    if (!isActive) { leftAt = Date.now(); if (q.after === 0) { locked = true; emit(); } return; }
    if (leftAt && Date.now() - leftAt >= q.after * 1000) { locked = true; emit(); }
    leftAt = null;
  });
}

export function useLocked() {
  const [v, setV] = useState(locked);
  useEffect(() => { const f = () => setV(locked); listeners.add(f); f(); return () => listeners.delete(f); }, []);
  return v;
}
export function useLockPrefs() {
  const [v, setV] = useState(lockPrefs);
  useEffect(() => { const f = () => setV(lockPrefs()); listeners.add(f); return () => listeners.delete(f); }, []);
  return v;
}
