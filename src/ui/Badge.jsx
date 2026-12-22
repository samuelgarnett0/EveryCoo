// A 3D-looking medal: a bevelled metal rim, a domed face with the picture pressed into it, and a sheen
// that glides across. Locked badges are a dark, matte version of the same shape. It tilts with a finger.
import { useRef } from 'preact/hooks';

export function Badge({ b, size = 84, spin, onClick }) {
  const ref = useRef(null);
  const tilt = (e) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * 2, y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    el.style.setProperty('--rx', `${(-y * 16).toFixed(1)}deg`);
    el.style.setProperty('--ry', `${(x * 18).toFixed(1)}deg`);
    el.style.setProperty('--gx', `${50 + x * 30}%`);
  };
  const reset = () => { const el = ref.current; if (el) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.style.setProperty('--gx', '50%'); } };
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} class={`bdg t-${b.tier} s-${b.shape} ${b.earned ? 'won' : 'locked'} ${spin ? 'spin' : ''}`} style={{ '--sz': `${size}px` }}
      onClick={onClick} onPointerMove={tilt} onPointerLeave={reset} onPointerUp={reset} aria-label={`${b.title}${b.earned ? '' : ' (locked)'}`}>
      <span class="bdg-tilt" ref={ref}>
        <span class="bdg-shadow" />
        <span class="bdg-rim" />
        <span class="bdg-face"><span class="bdg-pic">{b.emoji}</span></span>
        <span class="bdg-shine" />
      </span>
    </Tag>
  );
}
