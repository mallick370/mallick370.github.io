// case studies: native scroll, with every scroll-linked picture following a smoothed copy of it
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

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
  const links = $$('.ln nav a');
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const mark = (id) => links.forEach((a) => a === byId.get(id) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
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

  // ---------- scroll-linked pictures ----------
  const prog = document.querySelector('.ln-prog');
  const hero = document.querySelector('.hero-m'), heroTxt = document.querySelector('.hero-txt');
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
    stms.forEach((s) => { s.t = top(s.el); s.h = s.el.offsetHeight; });
    bas.forEach((b) => { b.t = top(b.el); b.h = b.el.offsetHeight; });
    seqs.forEach((q) => { q.c = q.steps.map((s) => top(s) + s.offsetHeight / 2); });
  };

  const paint = (y) => {
    if (prog) prog.style.transform = `scaleX(${clamp(y / Math.max(1, docH - vh))})`;
    const moving = !still.matches;
    if (hero && moving) {
      const p = clamp(y / (vh * .7));
      hero.style.transform = `scale(${.9 + .1 * ease(p)})`;
      if (heroTxt) { heroTxt.style.opacity = 1 - clamp((y - vh * .05) / (vh * .45)); heroTxt.style.transform = `translate3d(0, ${y * -.12}px, 0)`; }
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
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  new ResizeObserver(remeasure).observe(document.body);
  measure(); paint(ys);
})();
