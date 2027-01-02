// Phones: the sketchbook becomes an order pad. It is built from the canvas itself (the same pictures,
// notes and folders, moved rather than copied, so nothing loads twice), then the canvas is removed.
// One sheet per project, in story order; the case study waits on the tear-off stub at each sheet's foot.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('pad')) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (id) => document.getElementById(id);
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const h = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const EXPAND = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9"/></svg>';

  // "Problem · The old table" reads as a label over a name, never on one line
  const split = (s) => { const i = s.indexOf(' · '); return i < 0 ? ['', s] : [s.slice(0, i), s.slice(i + 3)]; };
  const capOf = (name, line) => {
    const [k, n] = split(name);
    return `<span>${k ? `<span class="pd-ck">${k}</span>` : ''}<span class="pd-cn">${n}</span>${line ? `<span class="pd-cs">${line}</span>` : ''}</span>`;
  };

  // a frame: its picture on its mat, the name under it, the whole thing a button that opens it full screen
  const frame = (f) => {
    const media = f.querySelector(':scope > img, :scope > video');
    const ov = f.querySelector('.fr-ov');
    const b = h('button', 'pd-fr'); b.type = 'button';
    const mat = h('span', 'pd-mat');
    const m = f.style.getPropertyValue('--mat'); if (m) mat.style.setProperty('--mat', m);
    if (media.classList.contains('bleed')) mat.classList.add('bleed');
    if (f.classList.contains('bl-b')) mat.classList.add('bl-b');
    mat.style.aspectRatio = `${parseFloat(f.style.width)} / ${parseFloat(f.style.height)}`;
    mat.append(media);
    b.append(mat, h('span', 'pd-cap', capOf(f.dataset.name, ov && ov.textContent) + EXPAND));
    return b;
  };
  // a sticky note or a comment, unpinned from its place on the canvas
  const unpin = (n) => { const r = n.style.getPropertyValue('--r'); n.removeAttribute('style'); if (r) n.style.setProperty('--r', r); return n; };

  const SHEETS = [
    { id: 'meetings-live-assist', sec: 's-meet', no: '01', when: '2026', items: ['f-mold', 'f-mnew', 'st-m1', 'f-mla', 'st-m2', 'f-msig', 'st-m3', 'st-mq1', 'st-mq2'], stk: { 'st-mq1': 'stk-heart', 'st-mq2': 'stk-plus' } },
    { id: 'aurasell-design-system', sec: 's-ads', no: '02', when: 'Oct 2026 – today', items: ['st-a1', 'f-ads', 'f-ads-pil', 'f-ads-dlg', 'pen', 'f-ads-menu', 'st-a2', 'st-a3'] },
    { id: 'backstage-catalog', sec: 's-cat', no: '03', when: 'May 2024 – Jan 2025', items: ['st-c1', 'f-cat', 'st-c2', 'f-chip', 'pen', 'f-map', 'f-views', 'st-c3'] },
    { id: 'other', sec: 's-other', no: '04', items: ['f-ocde', 'f-olit'], ids: { 'f-ocde': 'cde', 'f-olit': 'litmus-design-system' } },
    { id: 'notes', sec: 's-notes', no: '05', items: ['cm-1', 'cm-2', 'cm-3'] },
    { id: 'contact', sec: 's-hi', items: ['f-hi', 'st-h1'] },
  ];

  const pd = h('main', 'pd');
  pd.append(h('div', 'pd-bind'));

  // the cover: the book's name label and the note stuck on it
  const cover = h('section', 'pd-cover');
  cover.setAttribute('aria-label', 'Cover');
  cover.append($('.front .label'), $('.front .cover-note'));
  pd.append(cover);

  // the inside cover, as the first sheet
  const ep = h('section', 'pd-sh pd-ep');
  ep.setAttribute('aria-label', 'About');
  ep.append(...$('.ep').children);
  const epk = $('.ep-k', ep); if (epk) epk.textContent = epk.textContent.replace('book', 'pad');
  pd.append(ep);

  // the contents page, its list leading to the sheets below
  const pg = h('section', 'pd-sh pd-pg');
  pg.id = 'work'; pg.setAttribute('aria-label', 'Contents');
  pg.append($('#pageTpl').content.cloneNode(true));
  const TO = { 'meetings-live-assist.html': 'meetings-live-assist', 'aurasell-design-system.html': 'aurasell-design-system', 'backstage-catalog.html': 'backstage-catalog', 'index.html#other': 'other', 'index.html#notes': 'notes' };
  $$('.pg-toc a', pg).forEach(a => { const t = TO[a.getAttribute('href')]; if (t) a.setAttribute('href', '#' + t); });
  pd.append(pg);

  const folds = [];
  SHEETS.forEach(S => {
    const sec = el(S.sec), tab = sec.querySelector('.sec-tab'), link = sec.querySelector('.sec-link');
    const sh = h('section', 'pd-sh'); sh.id = S.id;
    const t = h('h2', 'pd-t'); t.textContent = tab.textContent.replace(/^\d+\s·\s/, '');
    sh.setAttribute('aria-labelledby', (t.id = 'pd-h-' + S.id));
    if (S.no) sh.append(h('p', 'pd-top', `<span class="pd-when">${S.when || ''}</span><b class="pd-no">${S.no}</b>`));
    sh.append(t);
    let side = 0;
    S.items.forEach(id => {
      if (id === 'pen') { const p = h('p', 'pd-pen hand'); p.textContent = sec.querySelector('.pen-t').textContent; sh.append(p); return; }
      const n = el(id);
      if (n.matches('.fr.fold')) {
        n.removeAttribute('style'); n.id = S.ids[id];
        n.addEventListener('click', (e) => { if (!e.target.closest('a')) n.querySelector('.fold-a').click(); });
        folds.push(n); sh.append(n);
      } else if (n.matches('.fr.card')) {
        const hi = h('div', 'pd-hi'); hi.append(...n.children); sh.append(hi);
      } else if (n.matches('.fr')) sh.append(frame(n));
      else if (n.matches('.sticky')) {
        unpin(n);
        if (!n.classList.contains('q')) { if (side++ % 2) n.classList.add('pd-r'); }
        const sk = S.stk && S.stk[id] && el(S.stk[id]);
        if (sk) { sk.removeAttribute('style'); n.append(sk); }
        sh.append(n);
      } else sh.append(unpin(n));
    });
    if (link) {
      const stub = h('div', 'pd-stub');
      const a = h('a', 'pd-go', 'Open the case study <span aria-hidden="true">↗</span>');
      a.href = link.getAttribute('href');
      stub.append(a); sh.append(stub);
    }
    pd.append(sh);
  });
  pd.append(h('div', 'pd-base'));

  // the canvas is gone; the pad takes its place
  const view = el('view');
  view.before(pd);
  view.remove(); el('track').remove();
  $$('video[autoplay]', pd).forEach(v => { if (!RM.matches) v.play().catch(() => {}); });

  // the folders keep their canvas drawing, zoomed to the sheet's width
  const fit = () => {
    const sh = el('other'); if (!sh) return;
    const cs = getComputedStyle(sh), w = sh.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    folds.forEach(f => { f.style.zoom = (w / 1140).toFixed(4); });
  };
  fit();
  let rt = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(fit); });

  // arriving at index.html#cde and the like: the pad was not there when the browser looked
  if (location.hash) { const t = el(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView({ block: 'start' }); }

  // ---------- full screen ----------
  const lb = h('div', 'pd-lb', '<button class="pd-lb-x" type="button" aria-label="Close"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4 4 14"/></svg></button><div class="pd-lb-m"></div><p class="pd-lb-c"></p>');
  lb.hidden = true; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  document.body.append(lb);
  const lbm = $('.pd-lb-m', lb), lbc = $('.pd-lb-c', lb), lbx = $('.pd-lb-x', lb);
  let from = null, tm = 0;
  const open = (b) => {
    const src = b.querySelector('img, video');
    let n;
    if (src.tagName === 'IMG') { n = new Image(); n.src = src.currentSrc || src.src; n.alt = src.alt; }
    else {
      n = document.createElement('video');
      n.muted = true; n.loop = true; n.playsInline = true; n.setAttribute('playsinline', ''); n.poster = src.poster;
      n.setAttribute('aria-label', src.getAttribute('aria-label') || '');
      src.querySelectorAll('source').forEach(s => n.append(s.cloneNode()));
      if (!RM.matches) n.autoplay = true;
    }
    lbm.style.setProperty('--mat', b.querySelector('.pd-mat').style.getPropertyValue('--mat') || '#fff');
    clearTimeout(tm); lbm.replaceChildren(n);
    lbc.innerHTML = b.querySelector('.pd-cap > span').innerHTML;
    lb.setAttribute('aria-label', lbc.textContent);
    from = b; lb.hidden = false; root.classList.add('pd-lock');
    void lb.offsetWidth; lb.classList.add('open'); // laid out closed first, so the fade runs
    lbx.focus({ preventScroll: true });
    history.pushState({ pdlb: 1 }, '');
  };
  const shut = () => {
    if (lb.hidden) return;
    lb.classList.remove('open'); root.classList.remove('pd-lock');
    tm = setTimeout(() => { lb.hidden = true; lbm.replaceChildren(); }, RM.matches ? 0 : 200);
    if (from) from.focus({ preventScroll: true });
  };
  // the back gesture closes it; so do the cross, a tap beside the picture and Esc, each by going back
  addEventListener('popstate', shut);
  const close = () => { if (history.state && history.state.pdlb) history.back(); else shut(); };
  lbx.addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target === lbm) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) close(); });
  pd.addEventListener('click', (e) => { const b = e.target.closest('.pd-fr'); if (b) open(b); });
})();
