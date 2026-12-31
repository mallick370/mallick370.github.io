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
  ];
  const HOLD = 2600; // how long a joke stays up, counted from when it first shows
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
      </defs>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path class="pt-ink" stroke="#23211e" stroke-opacity=".86"/>
        <path class="pt-fill" stroke="url(#pt-paper)"/>
      </g>
    </svg>
    <div class="pt-sheet"><p class="pt-j"></p></div>`;
  const svg = pt.querySelector('svg'), ink = pt.querySelector('.pt-ink'), fill = pt.querySelector('.pt-fill');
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

  // one scribble: a zig-zag of loose curves, top to bottom and back, left to right, wide enough to cover.
  // Each frame redraws it with a little jitter, the pencil outline separately from the paper, so it boils.
  let base = [], W = 100, ext = 0;
  const r = (a) => (Math.random() - .5) * a;
  const scribble = () => {
    const w = innerWidth, h = innerHeight;
    W = Math.max(w, h) * (w < 700 ? .12 : .085);
    const dx = W * .52, slant = h * .34;
    base = [];
    for (let i = 0, x = -W; x < w + W + slant; i++, x += dx) {
      const top = i % 2 === 0;
      const p = [x + (top ? slant : 0) + r(dx * .5), top ? -W * .45 + r(W * .3) : h + W * .45 + r(W * .3)];
      p.push(r(W * 1.6), r(h * .25)); // where this curve bows
      base.push(p);
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    ink.setAttribute('d', path(0)); fill.setAttribute('d', path(0));
    ext = Math.ceil(W / fill.getTotalLength() * 1000) + 4; // room for the round caps
    [ink, fill].forEach((q) => { q.setAttribute('pathLength', 1000); q.setAttribute('stroke-dasharray', `${1000 + ext} ${1000 + ext}`); });
    boil();
  };
  const path = (j) => {
    const f = (v) => v.toFixed(1);
    let d = `M${f(base[0][0] + r(j))} ${f(base[0][1] + r(j))}`;
    for (let i = 1; i < base.length; i++) {
      const [x0, y0] = base[i - 1], [x1, y1, bx, by] = base[i];
      d += ` Q${f(x0 + (x1 - x0) * .2 + bx + r(j * 2))} ${f((y0 + y1) / 2 + by + r(j * 2))} ${f(x1 + r(j))} ${f(y1 + r(j))}`;
    }
    return d;
  };
  const boil = () => {
    const j = W * .05;
    ink.setAttribute('d', path(j)); fill.setAttribute('d', path(j));
    fill.setAttribute('stroke-width', (W * (1 + r(.04))).toFixed(1));
    ink.setAttribute('stroke-width', (W * (1 + r(.05)) + 5).toFixed(1));
  };
  const at = (k) => { // k: 0 = nothing drawn, 1 = all drawn, 2 = drawn away
    const off = (1 - k) * (1000 + ext);
    ink.setAttribute('stroke-dashoffset', off); fill.setAttribute('stroke-dashoffset', off);
  };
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

  // arrive: covered from the first paint, then the scribble draws itself away
  scribble(); at(1); sheet.style.opacity = 1;
  const t0 = performance.now();
  let gone = false, out = false, wait = 0;
  const away = () => {
    if (out) return; out = true; clearTimeout(wait);
    sheet.style.opacity = 0;
    play(1, 2, 640, null, () => { pt.classList.add('off'); pt.classList.remove('busy'); });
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

  // leave: scribble over this page, show the next page's name, then go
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
    play(0, 1, 640, null, () => {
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
