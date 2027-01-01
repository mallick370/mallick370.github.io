// case studies: native scroll, with every scroll-linked picture following a smoothed copy of it
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // ---------- arrive at the top: no restored scroll on reload, no leftover chapter hash ----------
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const nav = performance.getEntriesByType('navigation')[0];
  if (!location.hash || (nav && nav.type === 'reload')) {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    scrollTo({ top: 0, behavior: 'instant' });
  }

  // ---------- arrive: fade up once, the first time a block is on screen ----------
  const rv = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .12 });
  $$('.rv').forEach((el) => rv.observe(el));

  // ---------- numbers count up when they arrive ----------
  const fmt = (n, el) => (el.dataset.pre || '') + Math.round(n) + (el.dataset.suf || '');
  const cnt = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    cnt.unobserve(e.target);
    const el = e.target, to = +el.dataset.count;
    if (still.matches) return;
    const t0 = performance.now(), dur = 1400;
    const tick = (t) => {
      const k = clamp((t - t0) / dur);
      el.textContent = fmt(to * ease(k), el);
      if (k < 1) requestAnimationFrame(tick);
    };
    el.textContent = fmt(0, el);
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  $$('[data-count]').forEach((el) => cnt.observe(el));

  // ---------- chapter bar: where am I ----------
  const links = $$('.sh-ch a');
  // the chapters sit in the header's row when there's room between the name and the links, else on a second row of it
  const bar = document.querySelector('.sh'), chs = document.querySelector('.sh-ch');
  const fitBar = () => {
    if (!bar || !chs) return;
    bar.classList.remove('rows');
    const c = chs.getBoundingClientRect(), l = bar.querySelector('.sh-home').getBoundingClientRect(), r = bar.querySelector('.sh-r').getBoundingClientRect();
    bar.classList.toggle('rows', c.left < l.right + 32 || c.right > r.left - 32);
  };
  fitBar();
  addEventListener('resize', fitBar);
  document.fonts?.ready.then(fitBar);
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  // on a phone the chapter row scrolls sideways: keep the current chapter in view
  const show = (a) => {
    const row = a.parentElement;
    if (row.scrollWidth <= row.clientWidth + 1) return;
    row.scrollTo({ left: Math.max(0, a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2), behavior: still.matches ? 'auto' : 'smooth' });
  };
  const mark = (id) => links.forEach((a) => { if (a === byId.get(id)) { if (!a.hasAttribute('aria-current')) show(a); a.setAttribute('aria-current', 'true'); } else a.removeAttribute('aria-current'); });
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mark(e.target.id)), { rootMargin: '-45% 0px -50% 0px' });
  byId.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });

  // ---------- highlights gallery ----------
  $$('.hl').forEach((sec) => {
    const gal = sec.querySelector('.gal'), [prev, next] = sec.querySelectorAll('.gal-ctl button');
    if (!gal || !prev) return;
    const step = () => (gal.querySelector('.card')?.offsetWidth || 400) + 20;
    const sync = () => {
      prev.disabled = gal.scrollLeft < 4;
      next.disabled = gal.scrollLeft > gal.scrollWidth - gal.clientWidth - 4;
    };
    prev.addEventListener('click', () => gal.scrollBy({ left: -step(), behavior: still.matches ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => gal.scrollBy({ left: step(), behavior: still.matches ? 'auto' : 'smooth' }));
    gal.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    sync();
  });

  // ---------- statement: split into words ----------
  $$('.stm p').forEach((p) => {
    const words = p.textContent.trim().split(/\s+/);
    p.setAttribute('aria-label', p.textContent.trim());
    p.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span> `).join('');
  });

  // ---------- paper: a torn edge where two sheets meet; the big moments tear open ----------
  const secs = $$('main > section');
  const tone = (el) => (el.classList.contains('hero') ? 'hero' : el.classList.contains('dk') ? 'dk' : el.classList.contains('alt') ? 'alt' : 'bg');
  const paperOf = (el) => {
    const c = getComputedStyle(el);
    return c.backgroundColor === 'rgba(0, 0, 0, 0)' ? getComputedStyle(document.body) : c;
  };
  const isDark = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).map(Number); return r * .3 + g * .59 + b * .11 < 110; };
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ragged = (w, step = 7, amp = 7) => {
    const pts = [];
    for (let x = 0; x < w; x += 2 + rnd() * step) pts.push([Math.round(x), (rnd() - .5) * 2 * amp * (rnd() < .2 ? 1.4 : 1)]);
    pts.push([w, pts[0][1]]);
    return pts;
  };
  const RIP = ragged(480, 6, 3.4).map(([x, y]) => `${x} ${(6 + y).toFixed(1)}`).join(' L');
  const ripURL = (fill) => {
    const dk = isDark(fill);
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='14'><path d='M0 14 L${RIP} L480 14Z' fill='${fill}'/>` +
      `<path d='M${RIP}' fill='none' stroke='${dk ? 'rgba(0,0,0,.55)' : 'rgba(60,48,30,.22)'}'/>` +
      `<path d='M${RIP}' transform='translate(0 1.3)' fill='none' stroke='${dk ? 'rgba(255,255,255,.12)' : '#fff'}' stroke-width='1.4' stroke-dasharray='5 3 2 4'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  };
  const tears = [];
  secs.forEach((s, i) => {
    if (!i || tone(s) === tone(secs[i - 1])) return;
    const big = !still.matches && (secs[i - 1].classList.contains('hero') || s.classList.contains('dk') || s.classList.contains('stm') || s.querySelector('#next-h'));
    if (!big) { s.classList.add('rip'); s.style.setProperty('--rip', ripURL(paperOf(s).backgroundColor)); return; }
    const from = paperOf(secs[i - 1]), el = document.createElement('div');
    el.className = 'tear'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="tear-h"><b></b><i></i></div><div class="tear-h"><b></b><i></i></div>';
    el.style.setProperty('--fibre', getComputedStyle(secs[i - 1]).getPropertyValue('--fibre'));
    $$('i', el).forEach((p) => ['backgroundColor', 'backgroundImage', 'backgroundSize', 'backgroundRepeat', 'backgroundPosition'].forEach((k) => { p.style[k] = from[k]; }));
    s.classList.add('torn'); s.prepend(el);
    tears.push({ s, el, h: $$('.tear-h', el), f: $$('.tear-h > b', el), w: 0, H: 0 });
  });
  // the two halves share one ragged line, so at rest the sheet looks whole
  const cut = (t) => {
    const W = t.el.offsetWidth, H = t.el.offsetHeight;
    if (W === t.w && H === t.H) return;
    t.w = W; t.H = H;
    const line = ragged(W, 9, 6), fib = line.map(() => 1.5 + rnd() * 4.5);
    const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x}px ${y.toFixed(1)}px`).join(',')})`;
    const top = (o) => poly([[0, 0], [W, 0], ...line.map(([x, y], k) => [x, H - 14 + y + o * fib[k]]).reverse()]);
    const bot = (o) => poly([...line.map(([x, y], k) => [x, 14 + y - o * fib[k]]), [W, H], [0, H]]);
    t.h[0].children[1].style.clipPath = top(0); t.h[0].children[0].style.clipPath = top(1);
    t.h[1].children[1].style.clipPath = bot(0); t.h[1].children[0].style.clipPath = bot(1);
  };
  const tearAt = (t, y) => {
    // the last tear finishes by the end of the page, even when there is less than its full stretch left to scroll
    const T = t.y - y, H = t.H, D = Math.max(H * .2, Math.min(H * .55, docH - vh - t.y)), start = H * .3;
    let p = clamp((start - T) / (start + D));
    if (p > .995) p = 1;
    t.el.classList.toggle('done', p >= 1);
    if (p >= 1 || T > H) return;
    const e = p * p * (3 - 2 * p), split = H / 2 - Math.max(T, 0), gap = e * (H / 2 + 48);
    t.h[0].style.transform = `translate3d(0, ${(split - H + 14 - gap).toFixed(1)}px, 0)`;
    t.h[1].style.transform = `translate3d(0, ${(split - 14 + gap).toFixed(1)}px, 0)`;
    const open = gap > 1.5;
    t.f.forEach((f) => { f.style.opacity = clamp(gap / 10); });
    t.h.forEach((h) => h.classList.toggle('open', open));
  };

  // ---------- scroll-linked pictures ----------
  const prog = document.querySelector('.sh-prog');
  const hero = document.querySelector('.hero:not(.pk) .hero-m'), heroTxt = document.querySelector('.hero-txt');
  // the Meetings hero: a pinned title that rolls from before the call to after it, then the list rises over it
  const pk = document.querySelector('.hero.pk .pk-pin');
  const pkRoll = pk && pk.querySelector('.pk-roll'), pkB = pk ? [...pk.querySelectorAll('.pk-b')] : [], pkStage = pk && pk.querySelector('.pk-stage'), pkFig = document.querySelector('.pk-m');
  const zooms = $$('.zm');
  const stms = $$('.stm').map((el) => ({ el, w: $$('.w', el) }));
  const bas = $$('.ba').map((el) => ({ el, f: el.querySelector('.ba-f'), tb: el.querySelector('.ba-tag.b'), ta: el.querySelector('.ba-tag.a') }));
  const seqs = $$('.seq').map((el) => ({
    el, m: el.querySelector('.seq-m'), fr: $$('.fr', el), steps: $$('.step', el), dots: $$('.seq-dots i', el), on: -1,
  }));

  let vh = innerHeight, docH = 1;
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  const measure = () => {
    vh = innerHeight; docH = root.scrollHeight;
    zooms.forEach((z) => { z._t = top(z.parentElement); });
    if (pk) {
      // the list comes to rest just under the roll's last line, at the moment the title lets go
      if (!still.matches) {
        const last = pkRoll.querySelector('.pk-last'), win = pkRoll.getBoundingClientRect(), st = pkStage.getBoundingClientRect();
        const lineBottom = win.top - st.top + (win.height + last.offsetHeight) / 2 - (last.offsetHeight - parseFloat(getComputedStyle(last).fontSize) * 1.04) / 2;
        pkFig.style.marginTop = `${Math.round(lineBottom + Math.min(48, vh * .05) - vh)}px`;
      }
      pk._t = top(pk); pk._h = Math.max(1, pk.offsetHeight - vh); pkFig._t = top(pkFig);
    }
    tears.forEach((t) => { cut(t); t.y = top(t.s); });
    stms.forEach((s) => { const d = s.el.classList.contains('torn') ? s.el.querySelector('.tear').offsetHeight * .55 : 0; s.t = top(s.el) + d; s.h = s.el.offsetHeight - d; });
    bas.forEach((b) => { b.t = top(b.el); b.h = b.el.offsetHeight; });
    seqs.forEach((q) => { q.c = q.steps.map((s) => top(s) + s.offsetHeight / 2); });
  };

  const paint = (y) => {
    tears.forEach((t) => tearAt(t, scrollY));
    if (prog) prog.style.transform = `scaleX(${clamp(y / Math.max(1, docH - vh))})`;
    const moving = !still.matches;
    if (hero && moving) {
      const p = clamp(y / (vh * .7));
      hero.style.transform = `scale(${.9 + .1 * ease(p)})`;
      if (heroTxt) { heroTxt.style.opacity = 1 - clamp((y - vh * .05) / (vh * .45)); heroTxt.style.transform = `translate3d(0, ${y * -.12}px, 0)`; }
    }
    if (pk && moving) {
      const p = clamp((y - pk._t) / pk._h);
      const st = p < .04 ? 0 : p < .16 ? 1 : p < .3 ? 2 : p < .46 ? 3 : 4, on = Math.min(2, Math.max(0, st - 1));
      pkRoll.dataset.s = st;
      pkStage.classList.toggle('end', st === 4);
      pkB.forEach((b, i) => { b.classList.toggle('on', i === on); b.classList.toggle('gone', i < on); });
      pkFig.style.transform = `scale(${.9 + .1 * ease(clamp((y + vh - pkFig._t) / (vh * .9)))})`;

    }
    if (moving) zooms.forEach((z) => {
      const p = clamp((y + vh - z._t) / (vh * .75));
      z.style.transform = `scale(${.9 + .1 * ease(p)})`;
    });
    stms.forEach((s) => {
      const p = still.matches ? 1 : clamp((y - s.t) / Math.max(1, s.h - vh) * 1.15);
      const n = Math.round(p * s.w.length);
      s.w.forEach((w, i) => w.classList.toggle('on', i < n));
    });
    bas.forEach((b) => {
      const p = still.matches ? .5 : clamp((y - b.t) / Math.max(1, b.h - vh));
      const x = 100 - 100 * ease(clamp((p - .12) / .7));
      b.f.style.setProperty('--x', x.toFixed(2) + '%');
      b.tb.style.opacity = clamp(x / 12); b.ta.style.opacity = clamp((100 - x) / 12);
    });
    seqs.forEach((q) => {
      let on = 0;
      q.c.forEach((c, i) => { if (c < y + vh * .72) on = i; });
      if (on === q.on) return;
      q.on = on; q.m.classList.add('go');
      q.steps.forEach((s, i) => s.classList.toggle('on', i === on));
      q.fr.forEach((f, i) => f.classList.toggle('on', i === Math.min(on, q.fr.length - 1)));
      q.dots.forEach((d, i) => d.classList.toggle('on', i === on));
    });
  };

  // critically damped spring toward the real scroll position (response .22 s)
  const W = 2 * Math.PI / .22;
  let ys = scrollY, vs = 0, last = 0, raf = 0;
  const frame = (t) => {
    const dt = Math.min(.05, last ? (t - last) / 1000 : 1 / 60); last = t;
    const to = scrollY;
    if (still.matches) { ys = to; vs = 0; }
    else {
      const x0 = ys - to, e = Math.exp(-W * dt);
      const x = (x0 + (vs + W * x0) * dt) * e;
      vs = (vs - W * (vs + W * x0) * dt) * e;
      ys = to + x;
    }
    paint(ys);
    if (Math.abs(ys - to) > .3 || Math.abs(vs) > .3) raf = requestAnimationFrame(frame);
    else { ys = to; vs = 0; paint(ys); raf = 0; last = 0; }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', kick, { passive: true });
  const remeasure = () => { measure(); kick(); };
  // a phone's address bar sliding in or out changes only the height, a little: keep the layout, so the page doesn't jump mid-swipe
  let lw = innerWidth, lh = innerHeight;
  addEventListener('resize', () => {
    const bar = innerWidth === lw && Math.abs(innerHeight - lh) < 160;
    lw = innerWidth; lh = innerHeight;
    if (bar) kick(); else remeasure();
  });
  addEventListener('load', remeasure);
  let ro = 0;
  new ResizeObserver(() => { if (!ro) ro = requestAnimationFrame(() => { ro = 0; remeasure(); }); }).observe(document.body);
  measure(); paint(ys);
})();

// Live Assist demo: the button opens Aurasell's YouTube demo in a dialog that grows out of it; closing it removes the player so the sound stops
(() => {
  const btn = document.querySelector('.la-play'), dlg = document.getElementById('la-demo');
  if (!btn || !dlg) return;
  const box = dlg.querySelector('.la-v');
  const bg = document.querySelector('.la-bg');
  if (bg) {
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !still.matches && !dlg.open) { bg.preload = 'auto'; bg.play().catch(() => {}); } else bg.pause(); }), { rootMargin: '120px 0px' }).observe(bg);
  }
  const origin = () => {
    const b = btn.getBoundingClientRect(), d = dlg.getBoundingClientRect();
    dlg.style.transformOrigin = `${b.left + b.width / 2 - d.left}px ${b.top + b.height / 2 - d.top}px`;
  };
  btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1&rel=0&playsinline=1`;
    f.title = 'Built 4 Operators: Live Assist, a demo video by Aurasell';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    box.replaceChildren(f);
    dlg.showModal(); origin();
    if (bg) bg.pause();
  });
  const close = () => {
    if (!dlg.open || dlg.classList.contains('closing')) return;
    origin(); dlg.classList.add('closing');
    let done = false;
    const end = () => { if (done) return; done = true; dlg.classList.remove('closing'); dlg.close(); };
    dlg.addEventListener('animationend', (e) => { if (e.target === dlg) end(); }, { once: true });
    setTimeout(end, 400);
  };
  dlg.querySelector('.la-x').addEventListener('click', close);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => { box.replaceChildren(); if (bg && bg.getBoundingClientRect().bottom > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) bg.play().catch(() => {}); btn.focus(); });
})();
