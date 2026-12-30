// Aurasell Design System case study: the hero tunnel, the pull-request lanes, the adoption chart and the clips.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = (n) => n.toLocaleString('en-US');

  // ---------- hero: components glide along the lines into the mark ----------
  const tun = document.getElementById('tun');
  if (tun) {
    const cards = [...tun.querySelectorAll('.tc')], svg = tun.querySelector('svg.tl'), mark = tun.querySelector('.tmark');
    const N = cards.length, T = 52000, COL = ['#9f73ff', '#2bc4b0', '#f5a524', '#38a8f5', '#f2709c'];
    let W = 0, H = 0, paths = [], running = false, seen = false, raf = 0;
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const layout = () => {
      W = tun.clientWidth; H = tun.clientHeight;
      const k = clamp(W / 1260, .5, 1), cx = W / 2, cy = H / 2, rm = mark.offsetWidth / 2;
      const sides = [[], []];
      cards.forEach((c, i) => sides[i % 2].push(i));
      paths = new Array(N);
      sides.forEach((list, s) => {
        const side = s ? 1 : -1, n = list.length;
        list.forEach((i, j) => {
          const img = cards[i].querySelector('img'), w = +cards[i].dataset.w * k, h = w * img.height / img.width;
          const lane = ((j * 2) % n + .5) / n;
          const y0 = clamp(cy + (lane - .5) * H * .9, h / 2 + 14, H - h / 2 - 14);
          const x0 = side < 0 ? w / 2 + 14 : W - w / 2 - 14;
          paths[i] = { w, h, x0, y0, qx: cx + side * W * .2, qy: cy + (y0 - cy) * .1, cx, cy, side, rm };
          cards[i].style.width = w + 'px';
        });
      });
      svg.replaceChildren();
      const defs = el('defs', {}, svg);
      [-1, 1].forEach((side) => {
        COL.forEach((c, ci) => {
          const g = el('linearGradient', { id: `tg${side}${ci}`, gradientUnits: 'userSpaceOnUse', x1: side < 0 ? 0 : W, y1: 0, x2: cx, y2: 0 }, defs);
          el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': 0 }, g);
          el('stop', { offset: .45, 'stop-color': c, 'stop-opacity': .55 }, g);
          el('stop', { offset: .92, 'stop-color': c, 'stop-opacity': .35 }, g);
          el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, g);
        });
      });
      paths.forEach((p, i) => {
        const edge = p.side < 0 ? -10 : W + 10;
        el('path', { d: `M${edge} ${p.y0} L${p.x0} ${p.y0} Q${p.qx} ${p.qy} ${p.cx} ${p.cy}`, fill: 'none', stroke: `url(#tg${p.side}${i % COL.length})`, 'stroke-width': 1 }, svg);
      });
    };
    const place = (now) => {
      for (let i = 0; i < N; i++) {
        const p = paths[i], t = ((now / T) + i / N) % 1, u = Math.pow(t, 1.45), v = 1 - u;
        const x = v * v * p.x0 + 2 * v * u * p.qx + u * u * p.cx, y = v * v * p.y0 + 2 * v * u * p.qy + u * u * p.cy;
        const s = 1 - .9 * Math.pow(u, .85);
        const dist = Math.hypot(x - p.cx, y - p.cy);
        const o = smooth(0, .07, t) * smooth(p.rm * 1.1, p.rm * 2.8, dist);
        const c = cards[i];
        c.style.transform = `translate3d(${x - p.w / 2}px, ${y - p.h / 2}px, 0) scale(${s})`;
        c.style.opacity = o.toFixed(3);
        c.style.zIndex = Math.round(s * 400);
      }
    };
    const frame = (now) => { place(now); raf = running ? requestAnimationFrame(frame) : 0; };
    const start = () => { if (running || still.matches) return; running = true; raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const resting = 9000; // a still frame for reduced motion: components spread along their lines
    layout(); place(resting);
    addEventListener('resize', () => { layout(); if (!running) place(resting); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen && !document.hidden ? start() : stop(); }).observe(tun);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : seen && start()));
    still.addEventListener('change', () => (still.matches ? (stop(), place(resting)) : seen && start()));
  }

  // ---------- my part: one dot per pull request ----------
  const lanesEl = document.getElementById('lanes');
  if (lanesEl) {
    const LANES = [
      ['Figma and foundations', 'Tokens, colours, type scale and shadows matched to Figma'],
      ['Motion and sound', 'Fluid motion, interaction sounds, and the review skills'],
      ['Components', 'Calendar, stepper, dialogs, scrollbars, the sidebar'],
      ['Charts', 'One chart family, and the old library retired'],
      ['Leaving the old kit', 'Toasts, text roles, base styles and page backgrounds']
    ];
    const PRS = [
      ['10-13', 0, 'Design system landing page', 17043], ['10-14', 0, 'Badge and intent colours match Figma', 17109],
      ['10-28', 0, 'Badge, Button and Tabs synced with Figma', 17212], ['10-29', 0, 'Catalog navigation and the Figma type scale', 17599],
      ['11-03', 0, 'Text, hover and selected colours from Figma', 17971], ['11-05', 0, 'The Shadows foundation page', 18132],
      ['11-19', 0, 'Form fields fill with the main surface', 18769],
      ['10-29', 1, 'Interaction sounds', 17085], ['11-03', 1, 'Figma tokens and fluid motion', 17890],
      ['11-03', 1, 'Animation review skills', 17976], ['11-19', 1, 'Pagination matched to Figma and animated', 18811],
      ['11-27', 1, 'Lint motion and lazy-load charts', 19351],
      ['11-05', 2, 'Dialog footers lead with the primary action', 17710], ['11-06', 2, 'Combobox popup keeps the field width', 18192],
      ['11-09', 2, 'Mini calendar states from Figma', 18170], ['11-16', 2, 'Stepper states and colours from Figma', 18590],
      ['11-17', 2, 'Live badge, alert and attachment parts', 18611], ['11-20', 2, 'Native scrollbars with a clear track', 18879],
      ['12-01', 2, 'Rail and flush sidebar, and a sidebar popover', 19545],
      ['11-25', 3, 'Charts in core-ui, adopted across the app', 19077], ['11-27', 3, 'Retire the old chart library', 19333],
      ['11-28', 3, 'Forecast trend chart moved to the new family', 19355],
      ['11-19', 4, 'Shared controls moved to core-ui', 18612], ['11-23', 4, 'Toast codemod: every toast on core-ui', 18960],
      ['11-23', 4, 'Agent thread and email cards moved', 18613], ['11-30', 4, 'Audit and baseline for retiring the old theme', 19475],
      ['12-01', 4, 'Base defaults move from the old kit', 19543], ['12-01', 4, 'Settings text roles moved', 19554],
      ['12-01', 4, 'App text roles moved, wave 2', 19556], ['12-01', 4, 'Remaining text roles moved', 19557],
      ['12-01', 4, 'Data table styles off the old theme', 19544], ['12-01', 4, 'Navigation rail off the old kit', 19548],
      ['12-02', 4, 'Default page backgrounds and section nav', 19646]
    ];
    const day = (md) => { const [m, d] = md.split('-').map(Number); return (m === 10 ? 0 : m === 11 ? 31 : 61) + d - 1; };
    const SPAN = 92, pct = (md) => day(md) / SPAN;
    const label = (md) => { const [m, d] = md.split('-').map(Number); return d + ' ' + ['Oct', 'Nov', 'Dec'][m - 10]; };
    const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); tip.id = 'lane-tip';
    const tracks = LANES.map(([name, sum], li) => {
      const row = document.createElement('div'); row.className = 'lane';
      row.innerHTML = `<div><h3>${name}</h3><p>${sum}</p></div><div class="trk"></div>`;
      lanesEl.appendChild(row);
      const trk = row.querySelector('.trk');
      const byDay = new Map();
      PRS.filter((p) => p[1] === li).forEach(([md, , title, pr]) => { if (!byDay.has(md)) byDay.set(md, []); byDay.get(md).push([title, pr]); });
      const dots = [...byDay].map(([md, list]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'dot' + (list.length > 1 ? ' n' : '');
        if (list.length > 1) b.dataset.n = list.length;
        b.setAttribute('aria-label', `${label(md)}: ` + list.map(([t, pr]) => `${t}, pull request ${pr}`).join('; '));
        b.setAttribute('aria-describedby', 'lane-tip');
        b.dataset.x = pct(md);
        b.dataset.tip = `<i>${label(md)}</i>` + list.map(([t, pr]) => `<b>${t}</b><i>#${pr}</i>`).join('');
        trk.appendChild(b); return b;
      });
      return { trk, dots };
    });
    const ax = document.createElement('div'); ax.className = 'ax'; lanesEl.appendChild(ax);
    const cut = document.createElement('div'); cut.className = 'cut'; cut.innerHTML = '<span>Cutover, 2 Dec</span>'; lanesEl.appendChild(cut);
    lanesEl.appendChild(tip);
    const layoutLanes = () => {
      let tw = 0, tl = 0;
      tracks.forEach(({ trk, dots }) => {
        tw = trk.clientWidth; tl = trk.getBoundingClientRect().left - lanesEl.getBoundingClientRect().left;
        const placed = [];
        let lo = 0, hi = 0;
        dots.forEach((b) => {
          const x = +b.dataset.x * tw;
          let y = 0;
          for (const off of [0, -22, 22, -44, 44]) { if (!placed.some((q) => Math.abs(q.x - x) < 22 && q.y === off)) { y = off; break; } }
          placed.push({ x, y }); lo = Math.min(lo, y); hi = Math.max(hi, y);
          b.style.left = x + 'px'; b.dataset.y = y;
        });
        const pad = 16, hgt = Math.max(44, hi - lo + pad * 2), mid = pad - lo;
        trk.style.height = hgt + 'px';
        trk.style.setProperty('--mid', mid + 'px');
        dots.forEach((b) => { b.style.top = (mid + +b.dataset.y) + 'px'; });
        trk.style.setProperty('--line-top', mid + 'px');
      });
      ax.style.marginLeft = tl + 'px'; ax.style.width = tw + 'px';
      ax.innerHTML = ['10-01', '11-01', '12-01'].map((md) => `<span style="left:${pct(md) * tw}px">${['Oct', 'Nov', 'Dec'][+md.slice(0, 2) - 10]}</span>`).join('');
      cut.style.left = (tl + pct('12-02') * tw) + 'px';
      cut.style.height = (ax.offsetTop) + 'px';
    };
    const show = (b) => {
      tip.innerHTML = b.dataset.tip;
      const r = b.getBoundingClientRect(), base = lanesEl.getBoundingClientRect();
      tip.classList.add('on');
      const x = clamp(r.left - base.left + r.width / 2 - tip.offsetWidth / 2, 0, lanesEl.clientWidth - tip.offsetWidth);
      tip.style.left = x + 'px'; tip.style.top = (r.top - base.top - tip.offsetHeight - 8) + 'px';
      b.classList.add('on');
    };
    const hide = (b) => { tip.classList.remove('on'); b.classList.remove('on'); };
    lanesEl.querySelectorAll('.dot').forEach((b) => {
      b.addEventListener('pointerenter', () => show(b)); b.addEventListener('pointerleave', () => hide(b));
      b.addEventListener('focus', () => show(b)); b.addEventListener('blur', () => hide(b));
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lanesEl.querySelectorAll('.dot.on').forEach(hide); });
    layoutLanes(); addEventListener('resize', layoutLanes);
  }

  // ---------- a clip whose sound matters: one button turns it on from the start, and off again ----------
  document.querySelectorAll('.voice').forEach((box) => {
    const v = box.querySelector('video'), b = box.querySelector('.unmute'), t = b.querySelector('span');
    b.addEventListener('click', () => {
      const on = v.muted;
      v.muted = !on; if (on) { v.currentTime = 0; v.play(); }
      b.setAttribute('aria-pressed', String(on)); t.textContent = on ? 'Mute' : 'Play with sound';
    });
    // scrolled away, it goes quiet again
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !v.muted) b.click(); }).observe(v);
  });

  // ---------- motion: the pinned plot follows whichever curve is in the middle of the screen ----------
  const cpin = document.getElementById('cpin');
  if (cpin) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !matchMedia('(max-width: 760px)').matches) cpin.dataset.on = e.target.dataset.i; }), { rootMargin: '-45% 0px -45% 0px' });
    const phone = matchMedia('(max-width: 760px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
    // on a phone nothing is pinned: the plot sits above the three curves and steps through them on its own
    let tick = 0;
    const cycle = () => { clearInterval(tick); if (phone.matches && !still.matches) tick = setInterval(() => { cpin.dataset.on = String((+cpin.dataset.on + 1) % 3); }, 2600); };
    phone.addEventListener('change', cycle); cycle();
    cpin.querySelectorAll('.cstep').forEach((s) => io.observe(s));
  }

  // ---------- results: files that hard-code a colour, over time ----------
  const adp = document.getElementById('adp');
  if (adp) {
    const D = [['2026-09-27', 75], ['2026-10-15', 74], ['2026-11-01', 58], ['2026-11-15', 56], ['2026-12-01', 34], ['2026-12-15', 27], ['2026-12-30', 27]]
      .map(([d, a]) => ({ t: Date.parse(d + 'T00:00:00Z'), d, a }));
    const t0 = D[0].t, t1 = D[D.length - 1].t, YMAX = 80;
    const nice = (d) => { const x = new Date(d + 'T00:00:00Z'); return x.getUTCDate() + ' ' + x.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }); };
    const tip = document.createElement('div'); tip.className = 'tip';
    const draw = () => {
      const W = adp.clientWidth, narrow = W < 560, H = Math.round(clamp(W * .42, 260, 400));
      const m = { l: narrow ? 36 : 48, r: narrow ? 72 : 108, t: 28, b: 34 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
      const X = (t) => m.l + (t - t0) / (t1 - t0) * iw, Y = (v) => m.t + ih - v / YMAX * ih;
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'Line chart. Files that hard-code a colour fall from 75 on 27 September to 27 on 30 December, most of the drop in late November.' });
      [0, 20, 40, 60, 80].forEach((v) => {
        el('line', { x1: m.l, x2: m.l + iw, y1: Y(v), y2: Y(v), stroke: 'var(--line)', 'stroke-width': 1 }, svg);
        const tx = el('text', { x: m.l - 10, y: Y(v) + 4, 'text-anchor': 'end' }, svg); tx.textContent = String(v);
      });
      ['2026-10-01', '2026-11-01', '2026-12-01'].forEach((d) => { const tx = el('text', { x: X(Date.parse(d + 'T00:00:00Z')), y: H - 8, 'text-anchor': 'middle' }, svg); tx.textContent = nice(d).split(' ')[1]; });
      const cx = X(Date.parse('2026-12-02T00:00:00Z'));
      el('line', { x1: cx, x2: cx, y1: m.t - 6, y2: m.t + ih, stroke: 'var(--ink-2)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, svg);
      const ct = el('text', { x: cx - 8, y: m.t - 12, 'text-anchor': 'end' }, svg); ct.textContent = 'Cutover, 2 Dec';
      el('path', { d: D.map((p, i) => (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.a).toFixed(1)).join(' '), fill: 'none', stroke: 'var(--c-new)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      const end = D[D.length - 1];
      el('circle', { cx: X(end.t), cy: Y(end.a), r: 4, fill: 'var(--c-new)', stroke: 'var(--alt)', 'stroke-width': 2 }, svg);
      const l = el('text', { x: X(end.t) + 12, y: Y(end.a) - 3, class: 'lab' }, svg); l.textContent = end.a + ' files';
      const v = el('text', { x: X(end.t) + 12, y: Y(end.a) + 14 }, svg); v.textContent = 'from ' + D[0].a;
      const hair = el('line', { y1: m.t, y2: m.t + ih, stroke: 'var(--ink-2)', 'stroke-width': 1, opacity: 0 }, svg);
      const da = el('circle', { r: 5, fill: 'var(--c-new)', stroke: 'var(--alt)', 'stroke-width': 2, opacity: 0 }, svg);
      const hit = el('rect', { x: m.l - 10, y: 0, width: iw + 20, height: H, fill: 'transparent' }, svg);
      const at = (clientX) => {
        const r = svg.getBoundingClientRect(), x = (clientX - r.left) * (W / r.width);
        let best = D[0]; D.forEach((p) => { if (Math.abs(X(p.t) - x) < Math.abs(X(best.t) - x)) best = p; });
        const px = X(best.t);
        hair.setAttribute('x1', px); hair.setAttribute('x2', px); hair.setAttribute('opacity', .5);
        da.setAttribute('cx', px); da.setAttribute('cy', Y(best.a)); da.setAttribute('opacity', 1);
        tip.innerHTML = `<b>${nice(best.d)}</b><i><span class="sw2" style="background:var(--c-new)"></span>${best.a} files hard-code a colour</i>`;
        tip.classList.add('on');
        const sx = r.width / W, left = clamp(px * sx + 14, 0, r.width - tip.offsetWidth);
        tip.style.left = (px * sx + 14 + tip.offsetWidth > r.width ? px * sx - tip.offsetWidth - 14 : left) + 'px';
        tip.style.top = (m.t * sx) + 'px';
      };
      const off = () => { tip.classList.remove('on'); [hair, da].forEach((n) => n.setAttribute('opacity', 0)); };
      hit.addEventListener('pointermove', (e) => at(e.clientX)); hit.addEventListener('pointerleave', off);
      adp.replaceChildren(svg, tip);
    };
    draw(); let w = adp.clientWidth; addEventListener('resize', () => { if (adp.clientWidth !== w) { w = adp.clientWidth; draw(); } });
  }


  // ---------- page colour follows the scroll: chapters fade into each other, never a hard edge ----------
  (() => {
    const LIGHT = { bg: '#ffffff', alt: '#f5f5f7', card: '#ffffff', ink: '#1d1d1f', 'ink-2': '#6e6e73', line: '#d2d2d7', acc: '#5a48e0', 'c-new': '#5a48e0', 'c-old': '#e07b39' };
    const TONES = [LIGHT, { ...LIGHT, bg: '#f5f5f7' }, { bg: '#000000', alt: '#161617', card: '#1d1d1f', ink: '#f5f5f7', 'ink-2': '#a1a1a6', line: '#38383b', acc: '#9887ef', 'c-new': '#9887ef', 'c-old': '#e76624' }];
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
    const secs = [...document.querySelectorAll('main > section')];
    if (!secs.length) return;
    document.documentElement.classList.add('fx');
    const tone = (s) => (s.classList.contains('dk') ? 2 : s.classList.contains('alt') ? 1 : 0);
    let tops = [], last = '', ticking = false;
    const measure = () => { tops = secs.map((s) => s.getBoundingClientRect().top + scrollY); };
    const paint = () => {
      ticking = false;
      const vh = innerHeight, probe = scrollY + vh * .5, band = vh * .46;
      let i = 0; while (i < secs.length - 1 && tops[i + 1] <= probe) i++;
      let a = TONES[tone(secs[i])], b = a, t = 0;
      const next = tops[i + 1], prev = tops[i];
      if (i < secs.length - 1 && probe > next - band) { b = TONES[tone(secs[i + 1])]; t = (probe - (next - band)) / (2 * band); }
      else if (i > 0 && probe < prev + band) { b = a; a = TONES[tone(secs[i - 1])]; t = (probe - (prev - band)) / (2 * band); }
      t = t * t * (3 - 2 * t);
      // Surfaces fade across the whole band; text flips in its middle, so it stays readable on the passing grey.
      const tt = clamp((t - .4) / .2, 0, 1), INK = ['ink', 'ink-2', 'acc', 'c-new', 'c-old'];
      const out = Object.keys(LIGHT).map((k) => [k, mix(a[k], b[k], INK.includes(k) ? tt * tt * (3 - 2 * tt) : t)]);
      const key = out.map((x) => x[1]).join();
      if (key === last) return; last = key;
      out.forEach(([k, v]) => document.body.style.setProperty('--' + k, v));
    };
    const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    measure(); paint();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { measure(); ask(); });
    addEventListener('load', () => { measure(); ask(); });
    new ResizeObserver(() => { measure(); ask(); }).observe(document.body);
  })();

  // ---------- clips play only while on screen; with reduced motion they rest, and a click plays one ----------
  const clips = [...document.querySelectorAll('video[data-clip]')];
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting && !still.matches) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }), { rootMargin: '120px 0px' });
  clips.forEach((v) => { io.observe(v); v.addEventListener('click', () => (v.paused ? v.play() : v.pause())); });
})();
