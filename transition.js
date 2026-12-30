// page transition: load this as the first thing inside <body>, before anything paints
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const NAMES = {
    '': 'Sketchbook', 'index.html': 'Sketchbook', 'sketchbook/': 'Sketchbook', 'classic.html': 'The classic site',
    'about.html': 'About', 'game.html': 'Next Level Hero', 'stats.html': 'Visits',
    'backstage-catalog.html': 'Backstage Catalog', 'cde.html': 'Cloud Development Environments',
    'litmus-design-system.html': 'Litmus Design System',
  };
  const page = (url) => {
    const p = url.pathname.replace(/^.*?\/(?=[^/]*\/?$)/, '');
    return NAMES[p] ?? NAMES[p.replace(/^.*\//, '')] ?? 'Mayukh Mallick';
  };
  const pt = document.createElement('div');
  pt.className = 'pt js';
  pt.setAttribute('aria-hidden', 'true');
  pt.innerHTML = '<p class="pt-k">Mayukh Mallick</p><p class="pt-t"><span></span></p>';
  const label = pt.querySelector('.pt-t span');
  label.textContent = page(location);
  document.body.prepend(pt);

  // arrive: hold until the page is ready (at least a beat, at most 1.4 s), then sweep left
  const t0 = performance.now();
  let gone = false;
  const leave = () => {
    if (gone) return; gone = true;
    const wait = Math.max(0, 450 - (performance.now() - t0));
    setTimeout(() => requestAnimationFrame(() => pt.classList.add('out')), wait);
  };
  const ready = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(leave);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  setTimeout(leave, 1400);

  // leave: cover from the right with the next page's name, then go
  let going = false;
  document.addEventListener('click', (e) => {
    if (going || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // same page, maybe a hash
    e.preventDefault();
    going = true;
    label.textContent = page(url);
    pt.classList.remove('out', 'cover');
    pt.classList.add('wait');
    void pt.offsetWidth;
    pt.classList.remove('wait');
    pt.classList.add('cover');
    let went = false;
    const go = () => { if (!went) { went = true; location.href = url.href; } };
    pt.addEventListener('transitionend', (ev) => { if (ev.target === pt) go(); });
    setTimeout(go, 750);
  });

  // back/forward cache: a restored page must not stay covered
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    going = false; label.textContent = page(location);
    pt.classList.remove('wait', 'cover'); pt.classList.add('out');
  });
})();
