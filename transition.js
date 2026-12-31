// page transition: load this as the first thing inside <body>, before anything paints
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // one short joke per wait, each readable in about three seconds; never the same one twice in a row
  const JOKES = [
    'Ted Lasso believes in this page. It’s nearly there.',
    'Arriving like Batman: from the dark, a little dramatic.',
    'Bond would load faster. He’d also crash something.',
    'Clicking the bricks together. Mind the LEGO on the floor.',
    'Good news: this page is not in another castle.',
    'Batman has a utility belt. I have a design system.',
    'Ted would bring biscuits. I brought a page.',
    'Every LEGO build starts as a pile of bricks. So do pages.',
    'Mario jumps. This page just loads. Equally heroic.',
    'How hard can it be? This page is finding out.',
    'Some say this page loads itself. All we know is, it’s nearly here.',
    'POWERRR. Well, a bit. This page is on its way.',
    'Through Gambon, and over the line. Nearly there.',
  ];
  const HOLD = 3600; // how long a joke stays up, counted from when it first shows
  const store = (k, v) => { try { v === undefined ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const read = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const pick = () => {
    const last = read('pt-last');
    const pool = JOKES.filter((j) => j !== last);
    const j = pool[Math.floor(Math.random() * pool.length)];
    store('pt-last', j);
    return j;
  };
  const NS = 'http://www.w3.org/2000/svg';
  const NOISE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.2'/%3E%3C/svg%3E";

  const pt = document.createElement('div');
  pt.className = 'pt js busy';
  pt.setAttribute('aria-hidden', 'true');
  pt.innerHTML = `
    <svg xmlns="${NS}">
      <defs>
        <pattern id="pt-dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="rgba(70,58,44,.26)"/></pattern>
        <pattern id="pt-paper" width="360" height="360" patternUnits="userSpaceOnUse">
          <rect width="360" height="360" fill="#f6f2e8"/>
          <image href="${NOISE}" width="180" height="180"/><image href="${NOISE}" x="180" width="180" height="180"/>
          <image href="${NOISE}" y="180" width="180" height="180"/><image href="${NOISE}" x="180" y="180" width="180" height="180"/>
          <rect width="360" height="360" fill="url(#pt-dots)"/>
        </pattern>
        <pattern id="pt-black" width="360" height="360" patternUnits="userSpaceOnUse">
          <rect width="360" height="360" fill="#1b1a19"/>
          <image href="${NOISE}" width="180" height="180" opacity=".55"/><image href="${NOISE}" x="180" width="180" height="180" opacity=".55"/>
          <image href="${NOISE}" y="180" width="180" height="180" opacity=".55"/><image href="${NOISE}" x="180" y="180" width="180" height="180" opacity=".55"/>
        </pattern>
      </defs>
      <defs><clipPath id="pt-end"><circle class="pt-end"/></clipPath></defs>
      <path class="pt-fill" fill="url(#pt-black)" fill-rule="evenodd"/>
      <g clip-path="url(#pt-end)"><g class="pt-blades"></g>
      <path class="pt-ink" fill="none" stroke="#f6f2e8" stroke-opacity=".8" stroke-width="2.2" stroke-linecap="round"/></g>
      <g class="pt-tube"></g>
    </svg>
    <div class="pt-sheet"><p class="pt-j"></p></div>`;
  const svg = pt.querySelector('svg'), ink = pt.querySelector('.pt-ink'), fill = pt.querySelector('.pt-fill'), blades = pt.querySelector('.pt-blades');
  const tube = pt.querySelector('.pt-tube'), end = pt.querySelector('.pt-end');
  const sheet = pt.querySelector('.pt-sheet'), joke = pt.querySelector('.pt-j');
  // the joke is the progress bar: one ink front sweeps left to right through every word at a steady
  // speed, line by line, and finishes a beat before the sheet leaves. Each word fills for a share of
  // the time equal to its share of the text's width, so a long word never rushes and a short one never waits.
  const SWEEP = HOLD - 500;
  let text = '', since = 0;
  const time = () => {
    const words = [...joke.children], widths = words.map((w) => w.offsetWidth), total = widths.reduce((a, b) => a + b, 0) || 1;
    const gone = Date.now() - since;
    let at = 0;
    words.forEach((w, i) => {
      const d = widths[i] / total * SWEEP;
      w.style.animationDuration = Math.round(d) + 'ms';
      w.style.animationDelay = Math.round(at - gone) + 'ms';
      at += d;
    });
  };
  const say = (t, from) => {
    text = t; since = from; joke.textContent = '';
    t.split(' ').forEach((w, i, all) => {
      const s = document.createElement('span');
      s.textContent = w;
      joke.append(s, i < all.length - 1 ? ' ' : '');
    });
    time();
  };
  if (document.fonts) document.fonts.ready.then(() => { if (text) time(); }); // re-measure once the real font is in
  // the joke the last page showed while it left carries over, sweep and all, so it gets its full three seconds
  let shown = Date.now();
  try {
    const was = JSON.parse(read('pt-now') || 'null');
    if (was && Date.now() - was.t < 6000) { shown = was.t; say(was.j, shown); } else say(pick(), shown);
  } catch (e) { say(pick(), shown); }
  store('pt-now');
  document.body.prepend(pt);
  time(); // now it has a width to measure

  // a cut-paper barrel: rings of black card narrow into the distance like the inside of a pipe, and at its far end
  // seven card blades make an iris. Arriving, the iris turns open, then the pipe rushes past you and the page is there.
  // Leaving, the pipe closes in around the page, then the iris turns shut. Plain walls; every frame the cuts boil a little.
  const N = 7, SEC = Math.PI / N, Q = 1.36;
  let w = 0, h = 0, r0 = 0, Z = 1, k = 1, faces = [], rings = [];
  const r = (a) => (Math.random() - .5) * a;
  const scribble = () => {
    w = innerWidth; h = innerHeight;
    const half = Math.hypot(w, h) / 2;
    r0 = Math.min(w, h) * .2;
    Z = half / r0 * 1.15; // far enough forward that the pipe's mouth has passed the screen's corners
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    blades.textContent = ''; tube.textContent = '';
    faces = Array.from({ length: N }, (_, i) => {
      const f = document.createElementNS(NS, 'path');
      f.setAttribute('fill', i % 2 ? '#fff' : '#000');
      f.setAttribute('fill-opacity', i % 2 ? '.05' : '.18');
      blades.append(f);
      return f;
    });
    // the pipe: rings, each a band of card, darker the deeper they sit, each with a pale cut edge
    rings = [];
    for (let i = 0, rr = r0; rr < half * Z * 1.1; i++, rr *= Q) {
      const band = document.createElementNS(NS, 'path'), shade = document.createElementNS(NS, 'path'), edge = document.createElementNS(NS, 'circle');
      band.setAttribute('fill', 'url(#pt-black)'); band.setAttribute('fill-rule', 'evenodd');
      shade.setAttribute('fill', '#000'); shade.setAttribute('fill-rule', 'evenodd'); shade.setAttribute('fill-opacity', Math.max(0, .5 - i * .09).toFixed(2));
      edge.setAttribute('fill', 'none'); edge.setAttribute('stroke', '#f6f2e8'); edge.setAttribute('stroke-opacity', (.75 - Math.min(.45, i * .06)).toFixed(2)); edge.setAttribute('stroke-width', (1.6 + i * .5).toFixed(1));
      tube.append(band, shade, edge);
      rings.push({ rr, band, shade, edge });
    }
    boil();
  };
  const f = (v) => v.toFixed(1);
  const ring = (cx, cy, a, b) => `M${f(cx - b)} ${f(cy)}a${f(b)} ${f(b)} 0 1 0 ${f(2 * b)} 0a${f(b)} ${f(b)} 0 1 0 ${f(-2 * b)} 0Z` + `M${f(cx - a)} ${f(cy)}a${f(a)} ${f(a)} 0 1 0 ${f(2 * a)} 0a${f(a)} ${f(a)} 0 1 0 ${f(-2 * a)} 0Z`;
  const draw = (j) => {
    // two beats: the iris at the pipe's end opens (or shuts), and the pipe moves past (or closes in). s is how far forward we are.
    let s = 1, open = 1;
    if (k <= 1) { if (k < .55) s = Z + (1 - Z) * (k / .55); else open = 1 - (k - .55) / .45; }
    else { const u = k - 1; if (u < .45) open = u / .45; else s = 1 + (Z - 1) * ((u - .45) / .55); }
    const cx = w / 2, cy = h / 2, far = 3 * Math.max(w, h) * s, hole = r0 * s;
    end.setAttribute('cx', cx); end.setAttribute('cy', cy); end.setAttribute('r', f(hole + 1));
    // the iris: its hole grows from nothing to a little wider than the pipe, turning as it goes
    const rho = hole * 1.03 * open, turn = (1 - open) * 1.1;
    const V = [];
    for (let i = 0; i < N; i++) {
      const a = i * 2 * SEC + turn - SEC, rr = rho / Math.cos(SEC);
      V.push([cx + Math.cos(a) * rr + r(j), cy + Math.sin(a) * rr + r(j)]);
    }
    let d = `M${f(cx - hole - 4)} ${f(cy - hole - 4)}h${f(2 * hole + 8)}v${f(2 * hole + 8)}h${f(-2 * hole - 8)}Z M${f(V[0][0])} ${f(V[0][1])}`;
    for (let i = 1; i < N; i++) d += `L${f(V[i][0])} ${f(V[i][1])}`;
    fill.setAttribute('d', d + 'Z');
    let cuts = '';
    for (let i = 0; i < N; i++) {
      const p = V[i], q = V[(i + 1) % N], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
      const ux = rho > 1 ? dx / L : -Math.sin(i * 2 * SEC + turn), uy = rho > 1 ? dy / L : Math.cos(i * 2 * SEC + turn);
      const e = [q[0] + ux * far, q[1] + uy * far];
      cuts += `M${f(p[0])} ${f(p[1])}L${f(e[0] + r(j * 3))} ${f(e[1] + r(j * 3))}`;
      const pv = V[(i + N - 1) % N], bx = p[0] - pv[0], by = p[1] - pv[1], bl = Math.hypot(bx, by) || 1;
      const ux0 = rho > 1 ? bx / bl : -Math.sin((i - 1) * 2 * SEC + turn), uy0 = rho > 1 ? by / bl : Math.cos((i - 1) * 2 * SEC + turn);
      faces[i].setAttribute('d', `M${f(p[0])} ${f(p[1])}L${f(p[0] + ux0 * far)} ${f(p[1] + uy0 * far)}L${f(e[0])} ${f(e[1])}L${f(q[0])} ${f(q[1])}Z`);
    }
    ink.setAttribute('d', cuts);
    // the pipe, scaled by how far forward we are; the last ring runs on past the screen
    rings.forEach(({ rr, band, shade, edge }, i) => {
      const a = rr * s, b = (i === rings.length - 1 ? rr * 40 : rr * Q) * s, ox = r(j * .6), oy = r(j * .6);
      band.setAttribute('d', ring(cx + ox, cy + oy, a, b)); shade.setAttribute('d', ring(cx + ox, cy + oy, a, b));
      edge.setAttribute('cx', f(cx + ox)); edge.setAttribute('cy', f(cy + oy)); edge.setAttribute('r', f(a));
    });
  };
  const boil = () => draw(Math.max(w, h) * .003);
  const at = (v) => { k = v; draw(Math.max(w, h) * .003); }; // 0 = open, 1 = shut, 2 = through and open again
  // stop motion: hold every drawing for one frame of twelve, and re-boil the edges each frame
  const FPS = 1000 / 12;
  const play = (from, to, ms, each, done) => {
    const n = Math.max(1, Math.round(ms / FPS));
    let i = 0;
    const step = () => {
      i++;
      const t = i / n, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      boil();
      at(from + (to - from) * e);
      if (each) each(t);
      if (window.__ptlog) window.__ptlog.push(Math.round(performance.now()));
      if (i < n) setTimeout(step, FPS); else if (done) done();
    };
    step();
  };

  // arrive: covered from the first paint, then the iris turns open off the page
  scribble(); at(1); sheet.style.opacity = 1;
  const t0 = performance.now();
  let gone = false, out = false, wait = 0;
  const away = () => {
    if (out) return; out = true; clearTimeout(wait);
    sheet.style.opacity = 0;
    play(1, 2, 1250, null, () => { pt.classList.add('off'); pt.classList.remove('busy'); });
  };
  const leave = () => {
    if (gone) return; gone = true;
    wait = setTimeout(away, Math.max(0, 420 - (performance.now() - t0), HOLD - (Date.now() - shown)));
  };
  // a click or a key while the joke is up skips the rest of the wait
  const hurry = () => { if (!going) away(); };
  pt.addEventListener('pointerdown', hurry);
  addEventListener('keydown', hurry, { once: true });
  const ready = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(leave);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  setTimeout(leave, HOLD + 400);

  // leave: the iris turns shut over this page, the next joke shows, then go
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
    const next = pick();
    joke.textContent = '';
    scribble(); at(0); sheet.style.opacity = 0;
    pt.classList.remove('off'); pt.classList.add('busy');
    play(0, 1, 1050, null, () => {
      const now = Date.now();
      say(next, now); sheet.style.opacity = 1;
      store('pt-now', JSON.stringify({ j: text, t: now }));
      setTimeout(() => { location.href = url.href; }, FPS * 2);
    });
  });

  // back/forward cache: a restored page must not stay covered
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    going = false; pt.classList.add('off'); pt.classList.remove('busy');
  });
})();
