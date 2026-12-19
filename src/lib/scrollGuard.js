// Small scrolling lists inside cards (Recent, Up next) only take the scroll when the page is still.
// If the page was moving a moment ago, a swipe that lands on the card keeps scrolling the page.
let lastPageScroll = 0;
const STILL_MS = 320;

export function installScrollGuard() {
  document.addEventListener('scroll', (e) => { if (e.target?.classList?.contains('scroller')) lastPageScroll = performance.now(); }, { capture: true, passive: true });
  let held = null;
  const release = () => { if (held) { held.classList.remove('hold-scroll'); held = null; } };
  document.addEventListener('touchstart', (e) => {
    release();
    const list = e.target?.closest?.('.next-list.clipped');
    if (list && performance.now() - lastPageScroll < STILL_MS) { list.classList.add('hold-scroll'); held = list; }
  }, { capture: true, passive: true });
  document.addEventListener('touchend', release, { capture: true, passive: true });
  document.addEventListener('touchcancel', release, { capture: true, passive: true });
}
