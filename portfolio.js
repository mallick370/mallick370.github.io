// Mayukh Mallick · portfolio
// Every move is tied to scroll position, smoothed once here, so the page plays the same forwards and backwards
// and anything in flight can be reversed at any moment. The card can also be flicked: it spins with the
// finger's velocity and settles on a whole turn with a spring.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const up = (p, a, b) => smooth(clamp((p - a) / (b - a), 0, 1));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('rm', reduce);

  // ---------- elements ----------
  const story = $('#top'), stage = $('#stage'), hero = $('#hero');
  const cardwrap = $('#cardwrap'), cardbox = $('#cardbox'), slab = $('#slab'), shadow = $('#shadow');
  const words = $('#words'), wordEls = [...words.children];
  const panels = $$('.panel'), rows = $$('#slab .row');
  const proof = $('#proof'), proofNum = $('#proof b'), spark = $('#spark');
  const blue = $('#L-blue'), blueFg = $$('#L-blue .fg'), tlLine = $('#tl-line'), tlItems = $$('#L-blue .tl-item');
  const tlNow = $('#L-blue .tl-now'), tlNowA = tlNow.querySelector('.mono'), tlNowB = tlNow.querySelector('b');
  const wheelL = $('#L-wheel'), wheelEl = $('#wheel'), wheelFg = $$('#L-wheel .fg');
  const work = $('#work'), pcards = $$('.pcard'), wnow = $('#wnow');
  const ctitle = $('#ctitle'), cmeta = $('#cmeta'), copen = $('#copen'), cap = $('.cap');
  const islab = $('#islab'), statement = $('.statement');

  // ---------- the wheel: 25 slots, 14.4° apart, a full circle so it never runs out ----------
  const W = (id, t) => ({ src: `assets/work/${id}.png`, t });
  const SCREENS = [
    W('Hr4E5qZ7QXL4Xa25uwFbxmsG1vA', 'Catalog'), W('qpC2xf4RxevmN3xYi2svROD2E', 'Gitspaces'), W('EbQnMl1hU38bJR0YaWKt1hLXsA', 'Litmus'),
    W('0nKnkT7TZl0FIVaJZBe8yrTsww', 'Columns'), W('iIXJLSgpq1GyqfaTicp7SMiwMNE', 'Gitspace logs'), W('3bQ8uD9T7zEdpZgSrlfvugt4ug', 'Components'),
    W('EcluQF4R6KRhVQmIpnzSzJwYEHU', 'Saved views'), W('QuczIygrU5W1yflKL12ewYKgcnM', 'Editor'), W('ZRXB1Z1BoVmjm98qpnJT2pjKBg', 'Library'),
    W('PRCOkp9XwsbrXHglDOK003zRE', 'IDP'), W('Wwo7YuInFo1C14Xs9cn9tFrmgkQ', 'CDE'), W('fV4goKh9ADugt5x0AKAUuxVpZ3U', 'Litmus file'),
    W('ntrFVrvrvOFaf07pf37slIobc2c', 'CDE'), W('oONAxX7yo8MstWz8AGh56ikWK8', 'Cloud dev'), W('G5LndMtkbX99ikEUxcDxbX7BfoI', 'Process'),
  ];
  const SLOTS = 25, STEP = 360 / SLOTS;
  const slots = [];
  for (let i = 0; i < SLOTS; i++) {
    const el = document.createElement('div');
    el.className = 'wcard';
    if (i === 0) { el.style.visibility = 'hidden'; slots.push(el); continue; }   // the profile card takes slot 0
    const s = SCREENS[(i - 1) % SCREENS.length];
    el.innerHTML = `<div class="case"></div><div class="label"><span>${s.t}</span><span class="muted">${String(i).padStart(2, '0')}</span></div><div class="well"><img src="${s.src}" alt="" loading="lazy" decoding="async" draggable="false"></div>`;
    wheelEl.append(el); slots.push(el);
  }
  const slotAngle = (a0, i) => ((a0 + STEP * i + 180) % 360 + 360) % 360 - 180;

  // ---------- the timeline (blue) ----------
  const TL = tlItems.map((el) => ({ el, f: parseFloat(el.style.getPropertyValue('--f')), a: el.querySelector('.mono').textContent, b: el.querySelector('b').textContent }));

  // ---------- geometry: measured on load and resize, never mid-frame ----------
  const STORY = 10900;
  const geo = { sw: 0, sh: 0, cs: 1, cy: 0.5, k: 1, R: 1400, ww: 150, wh: 242, top: 0, wTop: 0, wLen: 1, sTop: 0, sH: 1, phone: false };
  function measure() {
    const sw = stage.clientWidth, sh = stage.clientHeight, phone = sw <= 760;
    geo.sw = sw; geo.sh = sh; geo.phone = phone;
    const col = (sw - 32) * (0.78 / 2.78);
    geo.cs = phone ? clamp(Math.min(sw * 0.5 / 260, sh * 0.4 / 420), 0.62, 1) : clamp(Math.min(col * 0.86 / 260, sh * 0.6 / 420), 0.8, 2);
    geo.cy = phone ? 0.61 : 0.5;
    stage.style.setProperty('--cs', geo.cs.toFixed(3));
    geo.k = clamp(Math.min(sw / 1440, sh / 900), phone ? 0.55 : 0.7, 1.25);
    geo.R = 1400 * geo.k; geo.ww = 150 * geo.k; geo.wh = geo.ww * 420 / 260;
    wheelEl.style.setProperty('--ww', geo.ww.toFixed(1) + 'px'); wheelEl.style.setProperty('--wh', geo.wh.toFixed(1) + 'px');
    slots.forEach((el) => { el.style.setProperty('--ww', geo.ww.toFixed(1) + 'px'); el.style.setProperty('--wh', geo.wh.toFixed(1) + 'px'); });
    // a project card fills about half the width on desktop, nearly all of it on phones
    const pw = phone ? sw * 0.84 : clamp(Math.min(sw * 0.46, (sh - 300) / 0.72), 360, 820);
    work.style.setProperty('--pw', pw.toFixed(1) + 'px'); geo.pw = pw;
    geo.top = story.offsetTop;
    geo.wTop = work.offsetTop; geo.wLen = work.offsetHeight - innerHeight;
    geo.sTop = statement.offsetTop; geo.sH = statement.offsetHeight;
  }
  // the wheel's slot centres, in stage pixels: the top slot sits at 41% of the height
  const slotCentre = (a, wy) => { const r = a * Math.PI / 180; return [geo.sw / 2 + geo.R * Math.sin(r), geo.sh * 0.41 + geo.R + wy - geo.R * Math.cos(r)]; };

  // ---------- the card's own spin: drag, flick, spring home ----------
  const spin = { x: 0, v: 0, on: false, drag: false, base: 0, x0: 0, hist: [], claimed: false, id: null };
  const PROJ = (v, d = 0.998) => (v / 1000) * d / (1 - d);   // where a flick would come to rest
  cardbox.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || reduce || last.p > 8300) return;
    spin.drag = true; spin.claimed = false; spin.on = false; spin.base = spin.x; spin.x0 = e.clientX; spin.y0 = e.clientY; spin.id = e.pointerId;
    spin.hist = [[performance.now(), spin.x]];
  });
  addEventListener('pointermove', (e) => {
    if (!spin.drag || e.pointerId !== spin.id) return;
    const dx = e.clientX - spin.x0, dy = e.clientY - spin.y0;
    if (!spin.claimed) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { spin.drag = false; return; }   // it was a scroll
      if (Math.abs(dx) < 6) return;
      spin.claimed = true; cardbox.setPointerCapture(e.pointerId); cardbox.classList.add('grab');
      spin.x0 = e.clientX; spin.base = spin.x;
    }
    spin.x = spin.base + (e.clientX - spin.x0) * 0.55;          // 1:1 with the pointer, from where it was grabbed
    spin.hist.push([performance.now(), spin.x]); if (spin.hist.length > 6) spin.hist.shift();
    kick();
  });
  const release = (e) => {
    if (!spin.drag || (e && e.pointerId !== spin.id)) return;
    spin.drag = false; cardbox.classList.remove('grab');
    if (!spin.claimed) return;
    const h = spin.hist, a = h[0], b = h[h.length - 1], dt = (b[0] - a[0]) / 1000;
    spin.v = dt > 0 && performance.now() - b[0] < 80 ? (b[1] - a[1]) / dt : 0;
    spin.to = Math.round((spin.x + PROJ(spin.v)) / 360) * 360;   // project the flick, then land on a whole turn
    spin.on = true; kick();
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  function stepSpring(dt) {
    // damping 0.8, response 0.45s: a little overshoot, because a flick came before it
    const resp = 0.45, damp = 0.8, k = (2 * Math.PI / resp) ** 2, c = 4 * Math.PI * damp / resp;
    const n = Math.ceil(dt / 0.004), h = dt / n;
    for (let i = 0; i < n; i++) { spin.v += (-k * (spin.x - spin.to) - c * spin.v) * h; spin.x += spin.v * h; }
    if (Math.abs(spin.x - spin.to) < 0.05 && Math.abs(spin.v) < 1) { spin.x = 0; spin.v = 0; spin.on = false; }
  }

  // ---------- scenes ----------
  // a slanted edge, rising in from below and leaving upward the same way
  const wipe = (tin, tout) => {
    if (reduce) return tin > 0.5 && tout < 0.5 ? 'none' : 'inset(100% 0 0 0)';
    if (tout <= 0) { if (tin >= 1) return 'none'; const r = 100 - tin * 120; return `polygon(0 ${(r + 20).toFixed(2)}%,100% ${r.toFixed(2)}%,100% 100%,0 100%)`; }
    const r = 100 - tout * 120; return `polygon(0 0,100% 0,100% ${r.toFixed(2)}%,0 ${(r + 20).toFixed(2)}%)`;
  };
  const show = (el, o, y) => { el.style.opacity = o.toFixed(3); el.style.transform = y && !reduce ? `translateY(${y.toFixed(1)}px)` : ''; el.style.visibility = o > 0.001 ? '' : 'hidden'; };
  let proofShown = -1, tlCur = -1;

  function storyFrame(p) {
    // hero leaves first
    const hOut = up(p, 200, 700);
    show(hero, 1 - hOut, -48 * hOut);

    // the card turns over to its back for the three words, then turns home again
    const turn = clamp((p - 150) / 950, 0, 1) * 180 + clamp((p - 3700) / 800, 0, 1) * 180;
    const rot = reduce ? 0 : turn + spin.x;
    slab.style.transform = `rotateY(${rot.toFixed(2)}deg)`;
    if (reduce) { const back = up(p, 400, 900) * (1 - up(p, 3700, 4200)); slab.querySelector('.face.b').style.opacity = back.toFixed(3); slab.querySelector('.face.f').style.opacity = (1 - back).toFixed(3); }
    const r = rot * Math.PI / 180;
    shadow.style.transform = `scaleX(${(0.55 + 0.45 * Math.abs(Math.cos(r))).toFixed(3)})`;
    slab.style.setProperty('--gx', `${(50 + 60 * Math.sin(r)).toFixed(1)}%`);

    // the three words, each lit as its proof arrives
    const wOp = up(p, 1000, 1200) * (1 - up(p, 3600, 3900));
    show(words, wOp, (1 - up(p, 1000, 1200)) * 20);
    [1300, 2000, 2700].forEach((t, i) => wordEls[i].classList.toggle('on', p >= t));
    const pr = [up(p, 1300, 1450) * (1 - up(p, 1850, 1950)), up(p, 1950, 2100) * (1 - up(p, 2550, 2650)), up(p, 2650, 2800) * (1 - up(p, 3500, 3700))];
    panels.forEach((el, i) => { el.style.opacity = pr[i].toFixed(3); el.style.visibility = pr[i] > 0.001 ? '' : 'hidden'; el.style.transform = `translateY(-50%) translateX(${reduce ? 0 : ((1 - pr[i]) * 24).toFixed(1)}px)`; });
    if (geo.phone) panels.forEach((el, i) => { el.style.transform = reduce ? '' : `translateY(${((1 - pr[i]) * 16).toFixed(1)}px)`; });
    // on the card's back, the row being proved stays lit and the rest step back
    const any = Math.max(pr[0], pr[1], pr[2]);
    rows.forEach((el, i) => { el.style.opacity = (1 - 0.7 * clamp(any - (pr[i] || 0), 0, 1)).toFixed(3); });
    spark.style.strokeDashoffset = (300 * (1 - up(p, 2000, 2350))).toFixed(1);
    proof.style.clipPath = `inset(${((1 - pr[2]) * 100).toFixed(2)}% 0 0 0)`;
    const pv = Math.round(120 * up(p, 2700, 2950));
    if (pv !== proofShown) { proofShown = pv; proofNum.textContent = `+${pv}%`; }

    // blue: the colour wipes in, then the line and words; they leave first, then the colour goes
    const bWi = up(p, 4500, 5000), bWo = up(p, 7700, 8250), bBg = bWi * (1 - bWo);
    const bIn = up(p, 4800, 5350), bOut = up(p, 7250, 7800), bFg = bIn * (1 - bOut);
    blue.style.clipPath = wipe(bWi, bWo);
    blue.style.visibility = bBg > 0 ? 'visible' : 'hidden';
    blueFg.forEach((el) => show(el, bFg, (1 - bIn) * 28 - bOut * 36));
    const draw = reduce ? (p > 5000 ? 1 : 0) : clamp((p - 5300) / 1700, 0, 1);
    tlLine.style.transform = `scaleX(${draw.toFixed(4)})`;
    let cur = -1;
    TL.forEach((t, i) => { const on = draw >= t.f; t.el.classList.toggle('on', on); if (on) cur = i; });
    if (cur !== tlCur) { tlCur = cur; tlNowA.textContent = cur >= 0 ? TL[cur].a : ''; tlNowB.textContent = cur >= 0 ? TL[cur].b : ''; }

    // the wheel rises in, the card drops into its top slot, the wheel turns, then sweeps away with the card in it
    const wIn = up(p, 8000, 8900), wOut = up(p, 10300, 10950);
    const wy = (1 - wIn) * 760 * geo.k + wOut * 1000 * geo.k;
    const a0 = reduce ? 0 : -(p - 9150) * 0.011;
    const wheelOn = wIn > 0 && wOut < 1;
    wheelL.style.visibility = wheelOn ? 'visible' : 'hidden';
    if (wheelOn) {
      for (let i = 1; i < SLOTS; i++) {
        const a = slotAngle(a0, i), el = slots[i];
        if (Math.abs(a) > 62) { el.style.visibility = 'hidden'; continue; }
        const [x, y] = slotCentre(a, wy);
        el.style.visibility = '';
        el.style.transform = `translate(${(x - geo.ww / 2).toFixed(1)}px,${(y - geo.wh / 2).toFixed(1)}px) rotate(${a.toFixed(2)}deg)`;
      }
      if (reduce) wheelEl.style.opacity = (wIn * (1 - wOut)).toFixed(3);
    }
    const gIn = up(p, 8450, 8900), gOut = up(p, 10100, 10550);
    wheelFg.forEach((el) => show(el, gIn * (1 - gOut), (1 - gIn) * 24 - gOut * 32));

    // where the card sits: the middle of the stage, or seated in slot 0 of the wheel
    const seat = reduce ? 0 : up(p, 8450, 9150);
    let tx = 0, ty = 0, sc = 1, rz = 0, op = 1;
    if (seat > 0) {
      const a = slotAngle(a0, 0), [x, y] = slotCentre(a, wy);
      const cx = geo.sw / 2, cy = geo.sh * geo.cy;
      tx = (x - cx) * seat; ty = (y - cy) * seat; sc = lerp(1, geo.ww / (260 * geo.cs), seat); rz = a * seat;
    }
    if (reduce) op = 1 - up(p, 8300, 8800);
    cardwrap.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) rotate(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    cardwrap.style.opacity = op.toFixed(3);
    cardwrap.style.visibility = op > 0.001 && p < STORY ? '' : 'hidden';
    cardbox.style.pointerEvents = p > 8300 ? 'none' : '';
  }

  // ---------- selected work: scroll moves the row; the nearest card is in focus ----------
  let wCur = -1;
  function workFrame(q) {
    const n = pcards.length, pos = clamp(q, 0, 1) * (n - 1) * 1.0;
    const gap = geo.phone ? geo.pw * 0.92 : geo.pw * 0.86;
    pcards.forEach((el, i) => {
      const d = i - pos, ad = Math.abs(d);
      const sc = 1 - Math.min(ad, 1.5) * 0.2;
      const x = d * gap * (geo.phone ? 1 : 0.95);
      el.style.transform = reduce ? `translateX(${x.toFixed(1)}px)` : `translateX(${x.toFixed(1)}px) scale(${sc.toFixed(4)})`;
      el.style.opacity = clamp(1.6 - ad * 0.75, 0, 1).toFixed(3);
      const blur = reduce || geo.phone ? 0 : Math.min(ad, 1) * 6;
      el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px) brightness(${(1 - Math.min(ad, 1) * 0.25).toFixed(3)})` : '';
      el.style.zIndex = String(10 - Math.round(ad * 2));
    });
    const near = Math.round(pos);
    if (near !== wCur) {
      wCur = near;
      pcards.forEach((el, i) => { el.classList.toggle('cur', i === near); el.tabIndex = i === near ? 0 : -1; el.setAttribute('aria-hidden', String(i !== near)); });
      const c = pcards[near];
      ctitle.textContent = c.dataset.title; cmeta.textContent = c.dataset.meta; copen.href = c.getAttribute('href');
      wnow.textContent = String(near + 1).padStart(2, '0');
    }
    cap.style.opacity = clamp(1 - Math.abs(pos - near) * 3, 0, 1).toFixed(3);
  }

  // ---------- the statement's little card turns as it passes ----------
  function statementFrame(y) {
    const t = clamp((y + innerHeight - geo.sTop) / (geo.sH + innerHeight), 0, 1);
    islab.style.transform = reduce ? '' : `rotateY(${(-40 + 80 * t).toFixed(1)}deg) rotateZ(${(-6 + 12 * t).toFixed(1)}deg)`;
  }

  // ---------- the loop: smooth the scroll once, render from it ----------
  const last = { y: scrollY, p: 0, t: performance.now() };
  let raf = 0, ys = scrollY;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last.t) / 1000 || 0.016); last.t = now;
    const y = scrollY;
    ys = reduce ? y : ys + (y - ys) * (1 - Math.pow(1 - 0.16, dt * 60));
    if (Math.abs(y - ys) < 0.3) ys = y;
    if (spin.on) stepSpring(dt);
    const p = ys - geo.top; last.p = p;
    if (p < STORY + innerHeight) storyFrame(p);
    if (ys > geo.wTop - innerHeight && ys < geo.wTop + geo.wLen + innerHeight) workFrame((ys - geo.wTop) / geo.wLen);
    if (ys > geo.sTop - innerHeight && ys < geo.sTop + geo.sH) statementFrame(ys);
    if (ys !== y || spin.on || spin.drag) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { measure(); kick(); });

  // ---------- outcomes count up; the shift strikes through ----------
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    if (e.target.id === 'shift') { e.target.classList.add('in'); return; }
    const el = e.target, v = parseFloat(el.dataset.count), pre = el.dataset.pre || '';
    if (reduce) { el.textContent = pre + v; return; }
    const t0 = performance.now();
    const run = (now) => { const u = clamp((now - t0) / 1000, 0, 1), e2 = 1 - Math.pow(1 - u, 3); el.textContent = pre + Math.round(v * e2); if (u < 1) requestAnimationFrame(run); };
    el.textContent = pre + '0'; requestAnimationFrame(run);
  }), { threshold: 0.35 });
  $$('[data-count]').forEach((el) => io.observe(el));
  io.observe($('#shift'));

  // ---------- arriving from a case study (index.html#cde): land on that project ----------
  measure();
  const key = location.hash.slice(1), idx = pcards.findIndex((c) => c.dataset.key === key);
  if (idx >= 0) {
    history.replaceState(null, '', location.pathname);
    const y = geo.wTop + geo.wLen * (idx / (pcards.length - 1));
    scrollTo({ top: y, behavior: 'instant' }); ys = y;
  }
  // #work jumps to the first project in focus
  $$('a[href="#work"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: geo.wTop, behavior: reduce ? 'instant' : 'smooth' }); }));
  $$('a[href="#top"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' }); }));
  addEventListener('load', () => { measure(); kick(); });
  ys = scrollY; kick();
})();
