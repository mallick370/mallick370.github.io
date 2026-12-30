// Mayukh Mallick · Portfolio '26
// The hero draws a small network of the work around a profile card. The card turns over on a tap, a key or a drag;
// a flick carries its speed into a spring that settles on a face. Further down, each chapter brings its own colour,
// and the index on the left says where you are.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('rm', reduce);

  // every "Get in touch" opens the shared contact overlay from chrome.js
  const contactBtn = $('#contactBtn');
  $$('[data-contact]').forEach((b) => b.addEventListener('click', () => contactBtn && contactBtn.click()));

  // ---------- the network ----------
  const net = $('#net'), svg = $('#edges'), nodesEl = $('#nodes');
  const IMG = (id) => `assets/work/${id}.png`;
  const CARD = [50, 48];
  const N = {
    aurasell: { x: 75, y: 15, label: 'Aurasell', sup: '2025–', href: '#now' },
    harness: { x: 21, y: 19, label: 'Harness', sup: '2022–25', href: '#catalog' },
    chaos: { x: 19, y: 77, label: 'ChaosNative', sup: '2021–22', href: '#litmus' },
    maya: { x: 77, y: 79, label: 'MayaData', sup: '2020–21', href: '#experience' },
    devplat: { x: 11, y: 49, label: 'Developer platforms' },
    ds: { x: 81, y: 55, label: 'Design systems' },
    sales: { x: 83, y: 35, label: 'Sales software' },
  };
  const LEAVES = [
    ['aurasell', 'w', 89, 7, 'Meetings'], ['aurasell', 'w', 64, 7, 'Dialer'], ['aurasell', 'dot', 92, 22],
    ['harness', 't', 7, 9, IMG('Hr4E5qZ7QXL4Xa25uwFbxmsG1vA')], ['harness', 't', 33, 8, IMG('qpC2xf4RxevmN3xYi2svROD2E')],
    ['harness', 't', 6, 30, IMG('0nKnkT7TZl0FIVaJZBe8yrTsww')], ['harness', 't', 31, 31, IMG('oONAxX7yo8MstWz8AGh56ikWK8')],
    ['harness', 'w', 24, 39, 'Chaos Engineering'], ['harness', 'dot', 14, 3],
    ['chaos', 't', 7, 90, IMG('EbQnMl1hU38bJR0YaWKt1hLXsA')], ['chaos', 't', 31, 91, IMG('3bQ8uD9T7zEdpZgSrlfvugt4ug')],
    ['chaos', 't', 6, 66, IMG('ZRXB1Z1BoVmjm98qpnJT2pjKBg')], ['chaos', 'w', 31, 68, 'Litmus'], ['chaos', 'dot', 21, 96],
    ['maya', 'w', 87, 92, 'Kubera components'], ['maya', 'dot', 66, 92], ['maya', 'dot', 93, 74],
  ];
  const EDGES = [];
  const path = (a, b, cls, d) => EDGES.push({ a, b, cls, d });
  ['harness', 'aurasell', 'chaos', 'maya'].forEach((k, i) => path(CARD, [N[k].x, N[k].y], 'e', 0.15 + i * 0.12));
  path([N.harness.x, N.harness.y], [N.devplat.x, N.devplat.y], 'e p', 0.7);
  path([N.chaos.x, N.chaos.y], [N.devplat.x, N.devplat.y], 'e p', 0.75);
  path([N.chaos.x, N.chaos.y], [N.ds.x, N.ds.y], 'e p', 0.8);
  path([N.maya.x, N.maya.y], [N.ds.x, N.ds.y], 'e p', 0.85);
  path([N.aurasell.x, N.aurasell.y], [N.sales.x, N.sales.y], 'e p', 0.8);
  LEAVES.forEach(([k, kind, x, y], i) => path([N[k].x, N[k].y], [x, y], kind === 'w' ? 'e leaf p' : 'e leaf', 0.9 + i * 0.03));   // p: hidden on phones
  path([N.harness.x, N.harness.y], [N.chaos.x, N.chaos.y], 'e tie', 0);   // ChaosNative was acquired by Harness

  // drawn in real pixels so a 1px line stays 1px and whole; redrawn when the panel changes size
  function drawEdges() {
    const w = net.clientWidth, h = net.clientHeight, X = (v) => (v * w / 100).toFixed(1), Y = (v) => (v * h / 100).toFixed(1);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = EDGES.map((e) => `<path class="${e.cls}" pathLength="1" style="--d:${e.d.toFixed(2)}s" d="M${X(e.a[0])} ${Y(e.a[1])} L${X(e.b[0])} ${Y(e.b[1])}"/>`).join('');
  }
  drawEdges(); addEventListener('resize', drawEdges);
  const nodeHTML = Object.values(N).map((n, i) => {
    const inner = `<i></i><span class="mono">${n.label}</span>${n.sup ? `<sup class="mono">${n.sup}</sup>` : ''}`;
    const st = `--x:${n.x};--y:${n.y};--d:${(0.5 + i * 0.08).toFixed(2)}s`, cls = 'node' + (n.x > 60 ? ' rt' : '') + (n.href ? '' : ' p');   // right-hand labels read leftward, so they never clip
    return n.href ? `<a class="${cls}" href="${n.href}" style="${st}">${inner}</a>` : `<span class="${cls}" style="${st}">${inner}</span>`;
  }).join('');
  const leafHTML = LEAVES.map(([, kind, x, y, v], i) => {
    const st = `--x:${x};--y:${y};--d:${(1.1 + i * 0.04).toFixed(2)}s`;
    if (kind === 't') return `<span class="leaf t" style="${st}" aria-hidden="true"><img src="${v}" alt="" loading="lazy" decoding="async"></span>`;
    if (kind === 'w') return `<span class="leaf w mono${x > 60 ? ' rt' : ''}" style="${st}">${v}</span>`;
    return `<span class="leaf dot" style="${st}" aria-hidden="true"></span>`;
  }).join('');
  nodesEl.innerHTML = nodeHTML + leafHTML;
  requestAnimationFrame(() => requestAnimationFrame(() => net.classList.add('on')));

  // ---------- the card ----------
  const cardbox = $('#cardbox'), slab = $('#slab'), shadow = $('#shadow');
  const faceF = $('.face.f', slab), faceB = $('.face.b', slab);
  function sizeCard() {
    const w = net.clientWidth, h = net.clientHeight;
    const cs = clamp(Math.min(h * 0.56 / 420, w * 0.3 / 260), w < 560 ? 0.5 : 0.62, 1.45);
    net.style.setProperty('--cs', cs.toFixed(3));
  }
  sizeCard(); addEventListener('resize', sizeCard);

  // angle in degrees; 0 = portrait, 180 = the back. A spring (damping 0.8, response 0.45s) settles it on a face.
  const st = { a: 0, v: 0, to: 0, drag: false, claimed: false, x0: 0, y0: 0, base: 0, hist: [], id: null, tx: 0, ty: 0, ttx: 0, tty: 0 };
  let raf = 0, lastT = 0;
  const PROJ = (v, d = 0.998) => (v / 1000) * d / (1 - d);
  function render() {
    if (reduce) {
      const back = Math.round(st.to / 180) % 2 !== 0;
      faceF.style.opacity = back ? 0 : 1; faceB.style.opacity = back ? 1 : 0;
      cardbox.setAttribute('aria-pressed', String(back));
      return;
    }
    slab.style.transform = `rotateX(${st.ty.toFixed(2)}deg) rotateY(${(st.a + st.tx).toFixed(2)}deg)`;
    const r = (st.a + st.tx) * Math.PI / 180;
    shadow.style.transform = `scaleX(${(0.55 + 0.45 * Math.abs(Math.cos(r))).toFixed(3)})`;
    slab.style.setProperty('--gx', `${(50 + 60 * Math.sin(r)).toFixed(1)}%`);
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    let busy = st.drag;
    if (!st.drag) {
      const resp = 0.45, damp = 0.8, k = (2 * Math.PI / resp) ** 2, c = 4 * Math.PI * damp / resp;
      const n = Math.ceil(dt / 0.004), h = dt / n;
      for (let i = 0; i < n; i++) { st.v += (-k * (st.a - st.to) - c * st.v) * h; st.a += st.v * h; }
      if (Math.abs(st.a - st.to) < 0.05 && Math.abs(st.v) < 1) { st.a = st.to; st.v = 0; } else busy = true;
    }
    // a gentle lean toward the pointer while it is over the network
    const f = 1 - Math.pow(1 - 0.12, dt * 60);
    st.tx += (st.ttx - st.tx) * f; st.ty += (st.tty - st.ty) * f;
    if (Math.abs(st.ttx - st.tx) > 0.02 || Math.abs(st.tty - st.ty) > 0.02) busy = true;
    render();
    if (busy) kick();
  }
  function kick() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
  const settleOn = (deg) => { st.to = Math.round(deg / 180) * 180; cardbox.setAttribute('aria-pressed', String(Math.round(st.to / 180) % 2 !== 0)); kick(); };

  cardbox.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || reduce) return;
    st.drag = true; st.claimed = false; st.x0 = e.clientX; st.y0 = e.clientY; st.id = e.pointerId; st.base = st.a;
    st.hist = [[performance.now(), st.a]];
  });
  addEventListener('pointermove', (e) => {
    if (!st.drag || e.pointerId !== st.id) return;
    const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
    if (!st.claimed) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { st.drag = false; return; }   // that was a scroll
      if (Math.abs(dx) < 6) return;
      st.claimed = true; cardbox.setPointerCapture(e.pointerId); cardbox.classList.add('grab');
      st.x0 = e.clientX; st.base = st.a; st.v = 0;
    }
    st.a = st.base + (e.clientX - st.x0) * 0.55;          // follows the pointer from where it was grabbed
    st.hist.push([performance.now(), st.a]); if (st.hist.length > 6) st.hist.shift();
    kick();
  });
  const release = (e) => {
    if (!st.drag || (e && e.pointerId !== st.id)) return;
    st.drag = false; cardbox.classList.remove('grab');
    if (!st.claimed) return;
    const h = st.hist, a = h[0], b = h[h.length - 1], dt = (b[0] - a[0]) / 1000;
    st.v = dt > 0 && performance.now() - b[0] < 80 ? (b[1] - a[1]) / dt : 0;
    settleOn(st.a + PROJ(st.v));                           // land where the flick was heading
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  cardbox.addEventListener('click', (e) => {
    if (st.claimed) { st.claimed = false; e.preventDefault(); return; }   // the end of a drag, not a tap
    settleOn(st.to + 180);
    if (reduce) render();
  });
  net.addEventListener('pointermove', (e) => {
    if (reduce || e.pointerType !== 'mouse') return;
    const r = net.getBoundingClientRect();
    st.ttx = ((e.clientX - r.left) / r.width - 0.5) * 16;
    st.tty = -((e.clientY - r.top) / r.height - 0.5) * 10;
    kick();
  });
  net.addEventListener('pointerleave', () => { st.ttx = 0; st.tty = 0; kick(); });
  render();

  // ---------- chapters: colour, index, arrival ----------
  const top = $('#topbar'), rail = $('#rail'), railLinks = $$('#rail a');
  const sections = $$('[data-bg]');
  const meta = $('meta[name="theme-color"]');
  const setBg = (c) => { document.body.style.backgroundColor = c; top.style.backgroundColor = c; meta.setAttribute('content', c); };
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const s = e.target; setBg(s.dataset.bg);
    rail.classList.toggle('show', s.id !== 'top');
    railLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + s.id));
  }), { rootMargin: '-45% 0px -54% 0px' });
  sections.forEach((s) => seen.observe(s));

  const arrive = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); arrive.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('.rise, .settle').forEach((el) => arrive.observe(el));

  // a case study's "Works" link (index.html#cde) lands on that chapter
  const alias = { 'backstage-catalog': 'catalog', 'litmus-design-system': 'litmus' };
  const h = location.hash.slice(1);
  if (alias[h]) { history.replaceState(null, '', '#' + alias[h]); const t = document.getElementById(alias[h]); if (t) t.scrollIntoView(); }
})();
