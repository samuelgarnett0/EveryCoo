// Spotting an unsettled patch: the last few days' sleep against the week or so before.
// Only says something when there's enough history and a real change, then lists what it could be
// (an age when sleep often changes, teething, being poorly, recent jabs, a growth spurt, a nap change).

const H = 3600e3, D = 24 * H;
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const months = (birth, now) => (birth ? (now - new Date(birth).getTime()) / (30.44 * D) : null);

/** One 24-hour window's sleep: night wakings, total asleep, naps and how even the wake times were. */
function dayStats(sleeps, end) {
  const start = end - D;
  const inDay = sleeps.filter((x) => x.end && x.end > start && x.start < end).sort((a, b) => a.start - b.start);
  if (!inDay.length) return null;
  const total = inDay.reduce((a, x) => a + Math.min(x.end, end) - Math.max(x.start, start), 0);
  const naps = inDay.filter((x) => x.kind !== 'night').length;
  // gaps between sleeps in the day (not the night wakings)
  const gaps = [];
  for (let i = 1; i < inDay.length; i++) {
    const g = inDay[i].start - inDay[i - 1].end;
    if (g > 20 * 60e3 && !(inDay[i].kind === 'night' && inDay[i - 1].kind === 'night')) gaps.push(g);
  }
  const m = avg(gaps);
  const cv = gaps.length >= 3 && m ? Math.sqrt(avg(gaps.map((g) => (g - m) ** 2))) / m : null;
  return { total, naps, cv };
}

// Ages when sleep often goes wobbly for a while, in months
const AGES = [
  { from: 3, to: 5, id: 'four', title: 'The 4-month change', text: 'Around 4 months, sleep starts to work more like ours, in shorter cycles. Lots of babies wake more often between cycles for a while.' },
  { from: 8, to: 10.5, id: 'eight', title: 'Crawling, standing and missing you (8–10 months)', text: 'New skills like sitting, crawling and pulling up, and starting to miss you when you leave, can unsettle sleep for a few weeks.' },
  { from: 11, to: 13, id: 'twelve', title: 'Around their first birthday', text: 'First steps, first words and sometimes a change in naps can make sleep bumpy around 12 months.' },
  { from: 16.5, to: 19.5, id: 'eighteen', title: 'Around 18 months', text: 'A burst of independence, new words and the move to one nap often unsettle sleep for a while.' },
  { from: 23, to: 26, id: 'two', title: 'Around 2 years', text: 'Big feelings, a big imagination (and sometimes fears of the dark) can bring unsettled nights.' },
];

export function sleepPattern(s, now = Date.now()) {
  const sleeps = s.sleeps || [];
  const recent = [0, 1, 2, 3].map((d) => dayStats(sleeps, now - d * D)).filter(Boolean);
  const base = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((d) => dayStats(sleeps, now - d * D)).filter(Boolean);
  if (recent.length < 3 || base.length < 5) return null;
  // night wakings per night: night stretches grouped by the evening they started (a stretch after midnight belongs to the night before)
  const nights = {};
  sleeps.forEach((x) => { if (x.kind === 'night' && x.end && x.start > now - 15 * D) { const k = new Date(x.start - 12 * H).toDateString(); nights[k] = (nights[k] || 0) + 1; } });
  const nightAt = (d) => nights[new Date(now - d * D - 12 * H).toDateString()];
  // newest night first (tonight is empty until it's logged); the last 4 logged nights against the ones before
  const logged = Array.from({ length: 15 }, (_, d) => nightAt(d)).filter(Boolean).map((c) => c - 1);
  const rw = logged.slice(0, 4), bw = logged.slice(4, 14);
  const r = { wakes: avg(rw), total: avg(recent.map((x) => x.total)), naps: avg(recent.map((x) => x.naps)) };
  const b = { wakes: avg(bw), total: avg(base.map((x) => x.total)), naps: avg(base.map((x) => x.naps)) };
  const rc = recent.map((x) => x.cv).filter((x) => x != null), bc = base.map((x) => x.cv).filter((x) => x != null);
  const changes = [];
  let score = 0;
  if (rw.length >= 2 && bw.length >= 3 && r.wakes >= b.wakes + 1 && r.wakes >= b.wakes * 1.5) {
    changes.push(`waking ${Math.round(r.wakes)}× a night, up from ${Math.round(b.wakes)}`);
    score += r.wakes >= b.wakes + 1.5 ? 2 : 1;
  }
  if (b.total && r.total < b.total * 0.88 && b.total - r.total > H) {
    changes.push(`about ${Math.round((b.total - r.total) / H * 10) / 10} hours less sleep a day`);
    score += 1;
  }
  if (rc.length >= 2 && avg(rc) >= 0.45 && avg(rc) >= (bc.length ? avg(bc) : 0) + 0.15) {
    changes.push('wake times all over the place');
    score += 1;
  }
  const napShift = Math.round(r.naps - b.naps);
  if (Math.abs(r.naps - b.naps) >= 0.9) { changes.push(`${napShift < 0 ? 'fewer' : 'more'} naps than usual`); score += 1; }
  if (score < 2) return null;

  // what it could be, most likely first
  const age = months(s.baby.birth, now);
  const why = [];
  const ill = (s.illnesses || []).find((x) => !x.end || x.end > now - 4 * D);
  const hot = (s.readings || []).find((x) => x.t > now - 5 * D && x.temp >= 37.8);
  if (ill || hot) why.push({ id: 'poorly', because: ill ? `${ill.name || 'Poorly'} logged` : `a temperature of ${hot.temp}°C logged` });
  const jab = (s.vaccines || []).find((x) => x.t > now - 4 * D);
  if (jab) why.push({ id: 'jabs', because: 'vaccines in the last few days' });
  const tooth = (s.teeth || []).find((x) => x.t > now - 21 * D);
  if (s.baby.teething) why.push({ id: 'teething', because: 'marked as teething' });
  else if (tooth) why.push({ id: 'teething', because: 'a new tooth logged recently' });
  const band = age != null && AGES.find((a) => age >= a.from && age < a.to);
  if (band) why.push({ id: 'age', band, because: `${Math.floor(age)} months old` });
  if (!why.some((w) => w.id === 'teething') && age != null && age >= 4 && age < 30) why.push({ id: 'teething', because: 'the right age for teeth coming through', maybe: true });
  // feeds a day, only over days that have feeds logged
  const perDay = (from, to) => { const f = (s.feeds || []).filter((x) => x.start > now - from * D && x.start <= now - to * D); const days = new Set(f.map((x) => new Date(x.start).toDateString())).size; return days >= 2 ? f.length / days : 0; };
  const feedsR = perDay(4, 0), feedsB = perDay(14, 4);
  if (age != null && age < 12 && feedsB && feedsR >= feedsB * 1.2) why.push({ id: 'growth', because: `feeding more than usual (${Math.round(feedsR)} a day, up from ${Math.round(feedsB)})` });
  if (age != null && age >= 6 && Math.abs(r.naps - b.naps) >= 0.9) why.push({ id: 'naps', because: napShift < 0 ? 'dropping a nap' : 'napping more' });
  why.push({ id: 'routine', because: 'anything new lately' });
  return { changes, why, key: changes.join('|') };
}
