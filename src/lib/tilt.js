// Tilt the phone and the background glow shifts a little, as if it sat behind the screen.
// Reads the phone's orientation, eases towards it, and moves the glow layer by at most a few
// percent of the screen. It only writes when the glow has moved over half a pixel, waits while
// you scroll or a sheet is open (so the frosted cards don't have to redraw), and stops when off.
const MAX_X = 4;   // vw
const MAX_Y = 3;   // vh
let on = false, base = null, target = [0, 0], cur = [0, 0], raf = 0, last = 0;

const clamp = (v) => Math.max(-1, Math.min(1, v));

function orient(e) {
  if (e.beta == null || e.gamma == null) return;
  // the angle you hold the phone at becomes "centre", drifting slowly so a new grip settles back to the middle
  if (!base) base = [e.beta, e.gamma];
  base = [base[0] + (e.beta - base[0]) * 0.004, base[1] + (e.gamma - base[1]) * 0.004];
  target = [clamp((e.gamma - base[1]) / 25) * MAX_X, clamp((e.beta - base[0]) / 25) * MAX_Y];
}

// Resting (30 s untouched): let go of the motion sensor and stop asking for frames; the next touch picks it up again.
function rest() {
  window.removeEventListener('deviceorientation', orient);
  cancelAnimationFrame(raf); raf = 0;
}
function wake() {
  if (!on || raf) return;
  window.addEventListener('deviceorientation', orient, { passive: true });
  raf = requestAnimationFrame(frame);
}

function frame(t) {
  if (document.documentElement.dataset.idle === '1') { rest(); return; }
  raf = requestAnimationFrame(frame);
  if (t - last < 80) return;   // ~12 updates a second is plenty for a slow glow
  last = t;
  const root = document.documentElement;
  if (root.dataset.idle === '1' || root.dataset.scrolling === '1' || root.dataset.sheet === '1' || root.dataset.hidden === '1') return;
  const nx = cur[0] + (target[0] - cur[0]) * 0.12;
  const ny = cur[1] + (target[1] - cur[1]) * 0.12;
  const px = (v, unit) => (unit === 'vw' ? v * window.innerWidth : v * window.innerHeight) / 100;
  if (Math.abs(px(nx - cur[0], 'vw')) < 2 && Math.abs(px(ny - cur[1], 'vh')) < 2) return;
  cur = [nx, ny];
  root.style.setProperty('--tilt-x', `${nx.toFixed(2)}vw`);
  root.style.setProperty('--tilt-y', `${ny.toFixed(2)}vh`);
}

export function setTilt(enable) {
  if (enable === on || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
  on = enable;
  const root = document.documentElement;
  if (on) {
    base = null;
    window.addEventListener('everycoo:active', wake);
    raf = 0; wake();
  } else {
    window.removeEventListener('everycoo:active', wake);
    rest();
    cur = [0, 0]; target = [0, 0];
    root.style.setProperty('--tilt-x', '0vw');
    root.style.setProperty('--tilt-y', '0vh');
  }
}
