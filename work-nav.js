// ---------- Work in the header: hover or tab to it and the case studies open beneath it ----------
// Only with a mouse and room for the card; on touch screens and narrow windows Work stays a plain link.
// Mouse: opens on hover, closes a beat after the pointer leaves both the link and the card.
// Keyboard: opens when Work takes focus from the keyboard; Tab (or the arrow keys) walks the studies;
// Esc closes it and puts focus back on Work; tabbing past the last study closes it.
(() => {
  const work = document.querySelector('.sh .sh-nav a[href="index.html#work"]');
  if (!work || !matchMedia('(hover: hover) and (pointer: fine)').matches || window.IS_MOBILE) return;
  const header = work.closest('.sh');
  const roomy = matchMedia('(min-width: 860px)');

  // the studies, in the order of the Work list, with the titles, lines and pictures already on the site
  const STUDIES = [
    { href: 'meetings-live-assist.html', t: 'Meetings and Live Assist', d: 'Before the call, during it, and after.', img: 'assets/work/meetings/la-browser-2.jpg' },
    { href: 'aurasell-design-system.html', t: 'Aurasell Design System', d: 'Made to be felt, not noticed.', img: 'assets/work/aurasell-ds/hero.png', pos: '50% 100%' },
    { href: 'backstage-catalog.html', t: 'Backstage Catalog', d: 'A catalog teams shape themselves.', img: 'assets/work/PRCOkp9XwsbrXHglDOK003zRE.png' },
    { href: 'cde.html', t: 'Cloud Dev Environments', d: 'The editor is the loading screen.', img: 'assets/work/oONAxX7yo8MstWz8AGh56ikWK8.png', pos: '50% 20%' },
    { href: 'litmus-design-system.html', t: 'Litmus Design System', d: 'One language for every screen.', img: 'assets/work/fV4goKh9ADugt5x0AKAUuxVpZ3U.png', pos: '50% 50%' },
  ];
  const page = location.pathname.split('/').pop() || 'index.html';
  const home = Math.max(0, STUDIES.findIndex((s) => s.href === page));

  const panel = document.createElement('div');
  panel.className = 'wn'; panel.id = 'wn';
  panel.innerHTML = `<div class="wn-card">
    <ul class="wn-list" aria-label="Case studies">${STUDIES.map((s, i) => `
      <li><a class="wn-i" href="${s.href}" data-i="${i}"${s.href === page ? ' aria-current="page"' : ''}><span class="wn-t">${s.t}</span><span class="wn-d">${s.d}</span></a></li>`).join('')}
    </ul>
    <div class="wn-pv" aria-hidden="true"><div class="wn-in">${STUDIES.map((s, i) =>
      `<img alt="" data-i="${i}" decoding="async" width="320" height="200"${s.pos ? ` style="object-position:${s.pos}"` : ''}>`).join('')}</div></div>
  </div>`;
  work.after(panel);
  work.classList.add('wn-a');
  work.setAttribute('aria-expanded', 'false');
  work.setAttribute('aria-controls', 'wn');
  work.insertAdjacentHTML('beforeend', '<svg class="wn-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>');

  const items = [...panel.querySelectorAll('.wn-i')];
  const pics = [...panel.querySelectorAll('.wn-pv img')];

  // the pictures load the first time the pointer nears the header or Work takes focus, not with the page
  let loaded = false;
  const load = () => { if (loaded) return; loaded = true; pics.forEach((p, i) => { p.src = STUDIES[i].img; }); };
  header.addEventListener('pointerenter', load, { once: true });

  const pick = (i) => {
    items.forEach((a, k) => a.classList.toggle('act', k === i));
    pics.forEach((p, k) => p.classList.toggle('act', k === i));
  };

  // the card sits under Work, moved left as far as it must to stay 12px inside the window
  const place = () => {
    const h = header.getBoundingClientRect(), w = work.getBoundingClientRect();
    const left = Math.min(w.left - h.left - 6, h.width - 12 - panel.offsetWidth);
    panel.style.left = Math.max(12, left) + 'px';
  };

  let isOpen = false, shut = 0, quiet = false;
  const open = () => {
    clearTimeout(shut);
    if (isOpen || !roomy.matches) return;
    // the picture of the page you're on shows at once, with no fade from the last one you looked at
    load(); panel.classList.add('wn-snap'); pick(home); place(); void panel.offsetWidth; panel.classList.remove('wn-snap');
    isOpen = true;
    panel.classList.add('on');
    work.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    clearTimeout(shut);
    if (!isOpen) return;
    isOpen = false;
    panel.classList.remove('on');
    work.setAttribute('aria-expanded', 'false');
  };
  const later = () => { clearTimeout(shut); shut = setTimeout(close, 220); };

  // mouse
  const mouse = (e) => e.pointerType === 'mouse' || e.pointerType === 'pen';
  [work, panel].forEach((el) => {
    el.addEventListener('pointerenter', (e) => { if (mouse(e)) open(); });
    el.addEventListener('pointerleave', (e) => { if (mouse(e) && !panel.contains(document.activeElement)) later(); });
  });
  items.forEach((a, i) => {
    a.addEventListener('pointerenter', () => pick(i));
    a.addEventListener('focus', () => pick(i));
    a.addEventListener('click', () => close());
  });
  work.addEventListener('click', () => close());

  // keyboard
  work.addEventListener('focus', () => { if (!quiet && work.matches(':focus-visible')) open(); });
  const out = (e) => { const to = e.relatedTarget; if (!to || (to !== work && !panel.contains(to))) close(); };
  work.addEventListener('focusout', out);
  panel.addEventListener('focusout', out);
  const focusWork = () => { quiet = true; work.focus({ preventScroll: true }); quiet = false; };
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    const at = items.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      e.preventDefault(); close();
      if (at >= 0 || document.activeElement === work) focusWork();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (at >= 0 || document.activeElement === work)) {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? Math.min(items.length - 1, at + 1) : at - 1;
      if (next < 0) focusWork(); else items[next].focus({ preventScroll: true });
    }
  });

  // a click anywhere else, a narrower window or a trip away from the tab closes it
  document.addEventListener('pointerdown', (e) => { if (isOpen && !panel.contains(e.target) && e.target !== work && !work.contains(e.target)) close(); });
  roomy.addEventListener('change', () => { if (!roomy.matches) close(); });
  addEventListener('resize', () => { if (isOpen) place(); });
  addEventListener('blur', close);
})();
