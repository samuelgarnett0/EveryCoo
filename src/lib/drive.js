// Live sharing through the family's own Google Drive – no EveryCoo server, nobody else holds the data.
//
// One parent makes a folder ("EveryCoo family") in their Drive and shares it with their partner.
// Each phone keeps ONE file in that folder: its swap file (every entry + when it last changed here,
// the same format as "Send my updates"). Every so often each phone downloads the other phones' files
// that changed and merges them entry by entry (newest edit wins, deletes included), then uploads its
// own if anything changed here. Because each phone only ever writes its own file, two phones can never
// overwrite each other.
//
// Access is the narrow "drive.file" permission: EveryCoo can only see files it made itself – never
// anything else in anyone's Drive.
import { registerPlugin } from '@capacitor/core';
import { subscribe, getState, updateSettings } from './store.js';
import { isNative, isStoreBuild } from './native.js';
import { ownPro, isPro } from './pro.js';
import { DEVICE } from './sync.js';

const Auth = isNative ? registerPlugin('DriveAuth') : null;
const API = 'https://www.googleapis.com/drive/v3';
const UP = 'https://www.googleapis.com/upload/drive/v3';
const KEY = 'everycoo:drive';
const FOLDER_NAME = 'EveryCoo family';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

// ---------- saved state ----------
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = (p) => { const d = { ...read(), ...p }; localStorage.setItem(KEY, JSON.stringify(d)); return d; };
export const driveInfo = () => read();
export const driveOn = () => !!read().folder;

// ---------- status for the UI ----------
let status = { state: driveOn() ? 'idle' : 'off', last: read().last || 0, error: '' };
const listeners = new Set();
const emit = (p) => { status = { ...status, ...p }; listeners.forEach((fn) => fn(status)); };
export function onDriveStatus(fn) { listeners.add(fn); fn(status); return () => listeners.delete(fn); }

// ---------- sign-in ----------
let token = null;
/** A Drive access token. interactive: may show Google's account / permission screen. */
async function getToken(interactive = false) {
  if (token && token.exp > Date.now() + 60e3) return token.v;
  if (!Auth) {
    // browser preview / automated tests only
    const t = localStorage.getItem('everycoo:drive-test-token');
    if (!t) throw new Error('Google Drive sharing works in the Android app.');
    token = { v: t, exp: Date.now() + 3600e3 };
    return t;
  }
  try {
    const r = await Auth.authorize({ interactive });
    token = { v: r.accessToken, exp: Date.now() + 50 * 60e3 };
    return token.v;
  } catch (e) {
    const m = String(e?.message || e);
    if (/needs-consent/.test(m)) throw Object.assign(new Error('Sign in to Google Drive again to keep sharing.'), { consent: true });
    if (/cancel/i.test(m)) throw new Error('Google sign-in was cancelled.');
    if (/\b10\b|DEVELOPER_ERROR/.test(m)) throw new Error("Google sign-in isn't set up for this version of the app yet.");
    throw new Error(`Couldn't sign in to Google: ${m}`);
  }
}

async function api(path, { method = 'GET', body, headers = {}, raw = false, base = API, interactive = false } = {}, retry = true) {
  const t = await getToken(interactive);
  let r;
  try {
    r = await fetch(`${base}${path}`, { method, body, headers: { Authorization: `Bearer ${t}`, ...headers } });
  } catch {
    throw Object.assign(new Error('No internet connection.'), { offline: true });
  }
  if (r.status === 401 && retry) { token = null; return api(path, { method, body, headers, raw, base, interactive }, false); }
  if (!r.ok) {
    let msg = `Google Drive said ${r.status}`;
    try { const j = await r.json(); msg = j.error?.message || msg; } catch { /* keep */ }
    throw Object.assign(new Error(msg), { status: r.status });
  }
  if (raw) return r;
  return r.status === 204 ? null : r.json();
}
const q = (s) => encodeURIComponent(s);

/** Who's signed in: { name, email }. */
async function whoAmI(interactive) {
  const j = await api('/about?fields=user(displayName,emailAddress)', { interactive });
  return { name: j.user?.displayName || '', email: j.user?.emailAddress || '' };
}

// ---------- set up ----------
/** First parent: make the family folder in their Drive and upload this phone's logs. */
export async function createFamilyDrive() {
  if (isStoreBuild && !isPro(getState())) throw new Error('Live sharing is part of EveryCoo Pro. One Pro covers both parents.');
  const me = await whoAmI(true);
  const f = await api('/files?fields=id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: FOLDER_MIME, appProperties: { everycoo: 'family' }, description: 'EveryCoo keeps your family\'s baby logs here so both phones stay in step. Please don\'t move or edit these files.' }),
  });
  save({ folder: f.id, owner: true, email: me.email, name: me.name, myFile: null, seen: {}, last: 0 });
  emit({ state: 'idle', error: '' });
  await syncNow();
  return f.id;
}

/** Second parent: family folders shared with this Google account (made by EveryCoo on the other phone). */
export async function findFamilies() {
  await whoAmI(true);
  const j = await api(`/files?q=${q(`mimeType='${FOLDER_MIME}' and name='${FOLDER_NAME}' and trashed=false`)}&fields=files(id,name,createdTime,ownedByMe,owners(displayName,emailAddress))&orderBy=createdTime desc&pageSize=20`);
  return (j.files || []).filter((f) => !f.ownedByMe).map((f) => ({ id: f.id, owner: f.owners?.[0]?.displayName || f.owners?.[0]?.emailAddress || 'your partner', email: f.owners?.[0]?.emailAddress || '', created: Date.parse(f.createdTime) || 0 }));
}

/** Pull out a folder id from a pasted code or Drive link. */
export function parseFamilyCode(text) {
  const t = String(text || '').trim();
  const m = t.match(/folders\/([\w-]{15,})/) || t.match(/[?&]id=([\w-]{15,})/) || t.match(/EVERYCOO:([\w-]{15,})/i) || t.match(/^([\w-]{20,})$/);
  return m ? m[1] : null;
}

/**
 * Join a family folder. how: 'fresh' (use the family's children instead of this phone's) or
 * 'merge' (keep both). Returns the number of entries brought in.
 */
export async function joinFamilyDrive(folderId, how = 'fresh') {
  const me = await whoAmI(true);
  try { await api(`/files/${folderId}?fields=id,name`); }
  catch (e) { throw new Error(e.status === 404 || e.status === 403 ? "Couldn't open that family folder. Check your partner shared it with this Google account, then try again." : e.message); }
  save({ folder: folderId, owner: false, email: me.email, name: me.name, myFile: null, seen: {}, last: 0, firstHow: how });
  emit({ state: 'idle', error: '' });
  return syncNow();
}

/** Share the folder with a partner's Google account (they get an email from Google too). */
export async function invitePartner(email) {
  const { folder } = read();
  if (!folder) throw new Error('Start sharing first.');
  await api(`/files/${folder}/permissions?sendNotificationEmail=true&emailMessage=${q('Open EveryCoo → More → Family sharing → Join with Google Drive. (No need to open this folder.)')}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'user', role: 'writer', emailAddress: email.trim() }),
  });
}

/** Who the folder is shared with. */
export async function familyMembers() {
  const { folder } = read();
  if (!folder) return [];
  try {
    const j = await api(`/files/${folder}/permissions?fields=permissions(id,emailAddress,displayName,role)`);
    return (j.permissions || []).map((p) => ({ id: p.id, email: p.emailAddress || '', name: p.displayName || '', role: p.role }));
  } catch { return []; }
}

export async function removeMember(permId) {
  const { folder } = read();
  await api(`/files/${folder}/permissions/${permId}`, { method: 'DELETE' });
}

/** Stop syncing on this phone. Files stay in Drive; everything logged stays on the phone. */
export async function leaveFamilyDrive({ deleteMine = false } = {}) {
  const d = read();
  if (deleteMine && d.myFile) { try { await api(`/files/${d.myFile}`, { method: 'DELETE' }); } catch { /* already gone */ } }
  if (Auth && token) { try { await Auth.clearToken({ token: token.v }); } catch { /* fine */ } }
  token = null;
  localStorage.removeItem(KEY);
  emit({ state: 'off', last: 0, error: '' });
}

// ---------- syncing ----------
let running = null;
let dirty = true;
let mediaDirty = true;

/** Download partners' changes, merge, then upload ours if anything changed. */
export function syncNow(opts = {}) {
  if (running) return running;
  running = doSync(opts).finally(() => { running = null; });
  return running;
}

async function doSync({ interactive = false } = {}) {
  const d = read();
  if (!d.folder) return 0;
  emit({ state: 'syncing', error: '' });
  const swap = await import('./swap.js');
  let brought = 0;
  try {
    // 1. partners' files that changed since we last looked
    const j = await api(`/files?q=${q(`'${d.folder}' in parents and trashed=false and mimeType != '${FOLDER_MIME}'`)}&fields=files(id,name,modifiedTime,appProperties)&pageSize=100`, { interactive });
    const files = j.files || [];
    // Pro covers both parents: a partner's file marked pro unlocks Pro here too. Live sharing needs Pro on one phone.
    const theirPro = files.some((f) => f.appProperties?.device !== DEVICE && f.appProperties?.pro === '1');
    if (theirPro && (getState().settings.proPartner || 0) < Date.now() - 864e5) updateSettings({ proPartner: Date.now() });
    if (isStoreBuild && !isPro(getState())) {
      const e = new Error('Live sharing needs EveryCoo Pro on one of your phones. One Pro covers both parents.');
      e.needsPro = true;
      throw e;
    }
    const mine = ownPro(getState()) ? '1' : '0';
    const seen = { ...(d.seen || {}) };
    let myFile = d.myFile;
    if (!myFile) myFile = files.find((f) => f.appProperties?.device === DEVICE)?.id || null;
    let first = d.firstHow;
    for (const f of files) {
      if (f.id === myFile || f.appProperties?.device === DEVICE) continue;
      if (seen[f.id] === f.modifiedTime) continue;
      const r = await api(`/files/${f.id}?alt=media`, { raw: true });
      const info = await swap.readSwapFile(new Uint8Array(await r.arrayBuffer()));
      if (!info.own) {
        const mode = first && info.firstTime ? (first === 'fresh' && info.total ? 'theirs' : 'both') : 'merge';
        brought += swap.applySwap(info, mode);
        first = null;
      }
      seen[f.id] = f.modifiedTime;
    }
    save({ seen, myFile, firstHow: null });
    // 2. ours, if anything changed here (or it's never been uploaded)
    if (dirty || !myFile || brought || d.proFlag !== mine) {
      dirty = false;
      const { blob } = await swap.makeSwapFile();
      const who = (getState().settings.parentName || read().name || 'phone').trim();
      if (myFile) {
        try {
          const form = new FormData();
          form.append('metadata', new Blob([JSON.stringify({ appProperties: { everycoo: 'device', device: DEVICE, pro: mine } })], { type: 'application/json' }));
          form.append('file', blob);
          await api(`/files/${myFile}?uploadType=multipart&fields=id,modifiedTime`, { method: 'PATCH', base: UP, body: form });
        } catch (e) { if (e.status === 404) myFile = null; else throw e; }
      }
      if (!myFile) {
        const meta = { name: `${who} - ${DEVICE.slice(0, 6)}.everycoo`, parents: [d.folder], appProperties: { everycoo: 'device', device: DEVICE, pro: mine }, mimeType: 'application/octet-stream' };
        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
        form.append('file', blob);
        const c = await api('/files?uploadType=multipart&fields=id,modifiedTime', { method: 'POST', base: UP, body: form });
        myFile = c.id;
      }
      save({ myFile, proFlag: mine });
    }
    const last = Date.now();
    save({ last, error: '' });
    emit({ state: 'synced', last, error: '' });
    // 3. photos and videos for key moments and milestones, in the background (never holds up the logs)
    if (mediaOn() && (brought || dirty || mediaDirty || Date.now() - (read().mediaLast || 0) > 5 * 60e3)) shareMedia().catch(() => {});
    return brought;
  } catch (e) {
    dirty = true;
    emit({ state: e.offline ? 'offline' : e.consent ? 'signin' : e.needsPro ? 'needspro' : 'error', error: e.message });
    throw e;
  }
}

let started = false;
/** Call once at start-up: syncs when the app opens, soon after anything is logged, and every minute while open. */
export function startDriveSync() {
  if (started) return;
  started = true;
  let t = 0;
  const soon = (ms) => { clearTimeout(t); t = setTimeout(() => { if (driveOn() && !document.hidden) syncNow().catch(() => {}); }, ms); };
  subscribe(() => { dirty = true; mediaDirty = true; if (driveOn()) soon(12e3); });
  document.addEventListener('visibilitychange', () => {
    if (!driveOn()) return;
    if (document.hidden) { if (dirty) syncNow().catch(() => {}); } else soon(800);
  });
  setInterval(() => { if (driveOn() && !document.hidden) syncNow().catch(() => {}); }, 60e3);
  if (driveOn()) soon(2500);
}

// ---------- photos and videos ----------
// Key moment and milestone photos (and videos) go in a "Photos" folder inside the family folder, one Drive
// file per photo, named by its id. Each phone uploads the ones only it has and downloads the ones it's
// missing. A photo whose moment was deleted everywhere is removed after a day.
const MEDIA_FOLDER = 'Photos';
const MAX_VIDEO = 150e6;
export const mediaOn = () => getState().settings.driveMedia !== false;
let mediaRunning = null;
let mediaProgress = { up: 0, down: 0 };
export const driveMediaProgress = () => mediaProgress;

function allMoments(st = getState()) {
  return [st, ...Object.values(st.profiles || {})].flatMap((c) => c.moments || []).filter((m) => m?.mediaId);
}

async function mediaFolder() {
  const d = read();
  if (d.mediaFolder) {
    try { await api(`/files/${d.mediaFolder}?fields=id,trashed`).then((f) => { if (f.trashed) throw new Error('trashed'); }); return d.mediaFolder; }
    catch { save({ mediaFolder: null }); }
  }
  const j = await api(`/files?q=${q(`'${d.folder}' in parents and name='${MEDIA_FOLDER}' and mimeType='${FOLDER_MIME}' and trashed=false`)}&fields=files(id)&orderBy=createdTime&pageSize=5`);
  let id = j.files?.[0]?.id;
  if (!id) {
    const f = await api('/files?fields=id', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: MEDIA_FOLDER, mimeType: FOLDER_MIME, parents: [d.folder], appProperties: { everycoo: 'media-folder' } }),
    });
    id = f.id;
  }
  save({ mediaFolder: id });
  return id;
}

async function listRemoteMedia(folder) {
  const out = new Map();
  let page = '';
  do {
    const j = await api(`/files?q=${q(`'${folder}' in parents and trashed=false`)}&fields=nextPageToken,files(id,createdTime,appProperties)&pageSize=1000${page ? `&pageToken=${page}` : ''}`);
    (j.files || []).forEach((f) => { const mid = f.appProperties?.mediaId; if (mid && !out.has(mid)) out.set(mid, f); });
    page = j.nextPageToken || '';
  } while (page);
  return out;
}

/** Upload one file with Drive's resumable upload (works for big videos too). */
async function uploadMedia(folder, mediaId, blob, type) {
  const t = await getToken();
  const ext = type === 'video' ? 'mp4' : 'jpg';
  const start = await fetch(`${UP}/files?uploadType=resumable&fields=id`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': blob.type || (type === 'video' ? 'video/mp4' : 'image/jpeg'), 'X-Upload-Content-Length': String(blob.size) },
    body: JSON.stringify({ name: `${mediaId}.${ext}`, parents: [folder], appProperties: { everycoo: 'media', mediaId, device: DEVICE } }),
  });
  const loc = start.ok && start.headers.get('Location');
  if (!loc) {
    // the upload address can be hidden from a web view; small files go in one request instead
    if (blob.size > 5e6) throw new Error(`Video upload failed (${start.status})`);
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify({ name: `${mediaId}.${ext}`, parents: [folder], appProperties: { everycoo: 'media', mediaId, device: DEVICE } })], { type: 'application/json' }));
    form.append('file', blob);
    await api('/files?uploadType=multipart&fields=id', { method: 'POST', base: UP, body: form });
    return;
  }
  const r = await fetch(loc, { method: 'PUT', body: blob });
  if (!r.ok) throw new Error(`Photo upload failed (${r.status})`);
}

/** Copy key moment photos and videos both ways. */
export function shareMedia() {
  if (mediaRunning) return mediaRunning;
  mediaRunning = (async () => {
    if (!driveOn() || !mediaOn()) return;
    mediaDirty = false;
    const { getMediaBlob, putMedia } = await import('./media.js');
    const folder = await mediaFolder();
    const remote = await listRemoteMedia(folder);
    const moments = allMoments();
    const wanted = new Set(moments.map((m) => m.mediaId));
    const ups = [], downs = [];
    for (const m of moments) {
      const blob = await getMediaBlob(m.mediaId);
      if (blob && !remote.has(m.mediaId)) { if (blob.size <= MAX_VIDEO) ups.push([m, blob]); }
      else if (!blob && remote.has(m.mediaId)) downs.push(m);
    }
    mediaProgress = { up: ups.length, down: downs.length };
    // a few at a time, so one sync never runs for ages; the rest follow on the next one
    for (const m of downs.slice(0, 12)) {
      const r = await api(`/files/${remote.get(m.mediaId).id}?alt=media`, { raw: true });
      await putMedia(m.mediaId, await r.blob());
      mediaProgress.down -= 1;
    }
    for (const [m, blob] of ups.slice(0, 6)) {
      await uploadMedia(folder, m.mediaId, blob, m.type);
      mediaProgress.up -= 1;
    }
    // photos whose moment is gone from every phone (give new ones a day for their moment to arrive)
    for (const [mid, f] of remote) {
      if (!wanted.has(mid) && Date.parse(f.createdTime) < Date.now() - 864e5) await api(`/files/${f.id}`, { method: 'DELETE' }).catch(() => {});
    }
    if (downs.length > 12 || ups.length > 6) mediaDirty = true;
    save({ mediaLast: Date.now() });
  })().finally(() => { mediaRunning = null; });
  return mediaRunning;
}
