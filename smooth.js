// Smooth scrolling for the case studies: a wheel or trackpad sets where the page is headed, and the page eases there.
// The real window still scrolls, so sticky sheets, tears and scroll-driven pictures behave as before.
// Touch, keyboard, the scrollbar, links and reduced motion all keep the browser's own scrolling.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE = 7.5; // per second: about a tenth of the way on each 60 Hz frame
  let cur = 0, tgt = 0, raf = 0, last = 0;
  const max = () => document.documentElement.scrollHeight - innerHeight;
  const clamp = (v) => Math.min(max(), Math.max(0, v));
  // a wheel over something that scrolls itself, or over an open dialog, stays with that thing
  const inner = (el) => {
    if (document.querySelector('dialog[open]')) return true;
    for (; el && el.nodeType === 1 && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; last = 0; };
  const tick = (now) => {
    const dt = last ? Math.min(64, now - last) / 1000 : 0;
    last = now;
    tgt = clamp(tgt);
    cur += (tgt - cur) * (1 - Math.exp(-dt * EASE));
    if (Math.abs(tgt - cur) < .5) cur = tgt;
    scrollTo({ top: cur, behavior: 'instant' });
    if (cur === tgt) stop(); else raf = requestAnimationFrame(tick);
  };
  addEventListener('wheel', (e) => {
    if (still.matches || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || inner(e.target)) return;
    e.preventDefault();
    if (!raf) cur = tgt = scrollY;
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    tgt = clamp(tgt + d);
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: false });
  // anything else that moves the page takes over at once
  ['keydown', 'pointerdown', 'touchstart'].forEach((t) => addEventListener(t, stop, { passive: true }));
  addEventListener('resize', () => { tgt = clamp(tgt); });
})();
