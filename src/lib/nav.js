// Tiny navigation bridge so any screen can open another page.
let impl = () => {};
export const setNavigator = (fn) => { impl = fn; };
export const navigate = (id) => impl(id);
/** Open a page on one of its inner tabs, e.g. Feed › Milk Stock. The page reads it once with takeTab. */
const wantTab = {};
export const navigateTab = (id, tab) => { wantTab[id] = tab; impl(id); };
export const takeTab = (id, fallback) => { const t = wantTab[id]; delete wantTab[id]; return t || fallback; };

// Full-screen layers (story reader, sleep mode, photo viewer) register here so Android's back button closes them first.
const backs = [];
export function onBack(fn) { backs.push(fn); return () => { const i = backs.lastIndexOf(fn); if (i >= 0) backs.splice(i, 1); }; }
export function runBack() { const f = backs[backs.length - 1]; if (!f) return false; f(); return true; }
