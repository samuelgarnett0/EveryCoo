// Tilt the phone and the background glow shifts a little, as if it sat behind the screen.
// Reads the phone's orientation, eases towards it, and moves the glow layer by at most a few
// percent of the screen. It only writes when the glow has moved over half a pixel, waits while
// you scroll or a sheet is open (so the frosted cards don't have to redraw), and stops when off.
const MAX_X = 4;   // vw
const MAX_Y = 3;   // vh
let on = false, glowOn = false, depthOn = false, base = null, target = [0, 0], cur = [0, 0], raf = 0, last = 0, lastN = [0, 0], lastG = [0, 0];

const clamp = (v) => Math.max(-1, Math.min(1, v));

function orient(e) {
  if (e.beta == null || e.gamma == null) return;
  // the angle you hold the phone at becomes "centre", drifting slowly so a new grip settles back to the middle
  if (!base) base = [e.beta, e.gamma];
  base = [base[0] + (e.beta - base[0]) * 0.004, base[1] + (e.gamma - base[1]) * 0.004];
  target = [clamp((e.gamma - base[1]) / 25) * MAX_X, clamp((e.beta - base[0]) / 25) * MAX_Y];
}

function frame(t) {
  raf = requestAnimationFrame(frame);
  if (t - last < 40) return;   // ~25 updates a second is plenty for a slow glow
  last = t;
  const root = document.documentElement;
  if (root.dataset.scrolling === '1' || root.dataset.sheet === '1' || root.dataset.hidden === '1') return;
  const nx = cur[0] + (target[0] - cur[0]) * 0.12;
  const ny = cur[1] + (target[1] - cur[1]) * 0.12;
  const px = (v, unit) => (unit === 'vw' ? v * window.innerWidth : v * window.innerHeight) / 100;
  cur = [nx, ny];
  // depth: the cards float a little with the tilt and their shadows slide the other way (-1 to 1)
  const tx = nx / MAX_X, ty = ny / MAX_Y;
  if (depthOn && (Math.abs(tx - lastN[0]) > 0.02 || Math.abs(ty - lastN[1]) > 0.02)) {
    lastN = [tx, ty];
    root.style.setProperty('--tx', tx.toFixed(3));
    root.style.setProperty('--ty', ty.toFixed(3));
  }
  if (glowOn && (Math.abs(px(nx - lastG[0], 'vw')) >= 0.5 || Math.abs(px(ny - lastG[1], 'vh')) >= 0.5)) {
    lastG = [nx, ny];
    root.style.setProperty('--tilt-x', `${nx.toFixed(2)}vw`);
    root.style.setProperty('--tilt-y', `${ny.toFixed(2)}vh`);
  }
}

/** glow: the Modern glow shifts. depth: cards float above the background (see .depth in styles). */
export function setTilt(glow, depth = false) {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
  const root = document.documentElement;
  if (!depth && depthOn) { root.style.setProperty('--tx', '0'); root.style.setProperty('--ty', '0'); lastN = [0, 0]; }
  glowOn = glow; depthOn = depth;
  root.dataset.depth = depth ? 'on' : 'off';
  const enable = glow || depth;
  if (enable === on) return;
  on = enable;
  if (on) {
    base = null;
    window.addEventListener('deviceorientation', orient, { passive: true });
    raf = requestAnimationFrame(frame);
  } else {
    window.removeEventListener('deviceorientation', orient);
    cancelAnimationFrame(raf);
    cur = [0, 0]; target = [0, 0];
    root.style.setProperty('--tilt-x', '0vw');
    root.style.setProperty('--tilt-y', '0vh');
  }
}
