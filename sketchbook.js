// Sketchbook: scroll opens a real book, dives into its first page, and that page becomes a design file.
// One scroll position drives everything; a critically damped spring smooths it, and every motion reads from it.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // exact step of a critically damped spring: no overshoot, stable at any frame time
  const spring = (x, v, to, w, dt) => {
    const d = x - to, e = Math.exp(-w * dt), k = (v + w * d) * dt;
    return [to + (d + k) * e, (v - w * k) * e];
  };
  const W = (resp) => (2 * Math.PI) / resp;

  const body = document.body;
  const scene = $('#scene'), desk = $('#desk'), cover = $('#cover'), band = $('#band'), hint = $('#hint');
  const shadeR = $('#shadeR'), shF = $('#shF'), shB = $('#shB');
  const cv = $('#cv'), world = $('#world'), ink = $('#ink');
  const sel = $('#sel'), dims = $('#dims'), marq = $('#marq'), cur = $('#cur'), you = $('#you'), chat = $('#chat'), chatSay = $('#chatSay'), chatGo = $('#chatGo');
  const track = $('#track'), zoomEl = $('#zoom'), followBtn = $('#followBtn'), followTxt = $('#followTxt');
  const lpList = $('#lpList'), rpName = $('#rpName'), rpW = $('#rpW'), rpH = $('#rpH'), rpTitle = $('#rpTitle'), rpDl = $('#rpDl'), rpLink = $('#rpLink');
  const nowName = $('#nowName'), nowIdx = $('#nowIdx'), clearBtn = $('#clearInk');

  // the first page exists once in the book and once on the canvas
  const tpl = $('#pageTpl');
  $('#pageR').prepend(tpl.content.cloneNode(true));
  const fCover = $('#f-cover');
  fCover.append(tpl.content.cloneNode(true));
  fCover.setAttribute('aria-hidden', 'true');

  const RESUME = 'https://drive.google.com/file/d/1-JZFGbHOA5dz-EjMepoAYr3hyfAK_iZG/view?usp=sharing';
  const INFO = {
    cover: { t: 'About', rows: [['Owner', 'Mayukh Mallick'], ['Role', 'Senior Product Designer, Aurasell'], ['Based in', 'Bengaluru, India']], link: ['about.html', 'About me'] },
    work: { t: 'Page', rows: [['Projects', 'Five, from 2021 to 2026'], ['Teams', 'Aurasell, Harness and ChaosNative']], link: [RESUME, 'Resume ↗', 1] },
    cat: { t: 'Backstage Catalog', rows: [['My role', 'Research, conceptualisation, design and delivery of key feature areas'], ['The team', '1 designer, 1 product manager and 8 engineers'], ['Timeline', 'May 2024 – Jan 2025']], link: ['backstage-catalog.html', 'Open the case study'] },
    cde: { t: 'Cloud Dev Environments', rows: [['My role', 'Research, conceptualisation, design and delivery, plus the marketing site'], ['The team', '1 designer, 1 product manager and 3 engineers'], ['Timeline', 'Jan 2024 – Oct 2025']], link: ['cde.html', 'Open the case study'] },
    lit: { t: 'Litmus Design System', rows: [['My role', 'Researching existing design systems and laying the foundation for ours'], ['The team', '1 designer and 2 engineers'], ['Timeline', 'May 2021 – Feb 2022']], link: ['litmus-design-system.html', 'Open the case study'] },
    meet: { t: 'Meetings and Live Assist', rows: [['My role', 'Design of both, plus the follow-up polish on the list in code'], ['The team', 'Aurasell’s meetings and AI engineers'], ['Timeline', '2026']], link: ['meetings-live-assist.html', 'Open the case study'] },
    ads: { t: 'Aurasell Design System', rows: [['My role', 'Product designer on the system: foundations, Figma alignment, motion, sound and charts'], ['The team', 'Uday Vunnam led engineering, with Aurasell’s web engineers'], ['Timeline', 'Oct 2026 – today']], link: ['aurasell-design-system.html', 'Open the case study'] },
    notes: { t: 'Comments', rows: [['Keying Bi', 'Director of Design, Harness'], ['June Hong', 'Senior Manager, Harness'], ['Jyoti Bansal', 'CEO, Harness']], link: ['about.html', 'About me'] },
    hi: { t: 'Contact', rows: [['Email', 'mallick370@gmail.com'], ['Based in', 'Bengaluru, India']], link: ['mailto:mallick370@gmail.com', 'Write to me'] },
  };

  // the five projects: their bubbles and pictures lead to the case study
  const CASE = { ads: 1, meet: 1, cat: 1, cde: 1, lit: 1 };

  // stops of the tour; m: the same stop split into closer views for tall, narrow screens.
  // Every line is about exactly what its cursor points at: a view that holds the stop's cur says the
  // stop's chat; any other view brings its own cur and chat, so the cursor never goes somewhere unexplained
  const STOPS = [
    { name: 'Cover', ids: ['f-cover'], sel: 'f-cover', info: 'cover', cur: ['f-cover', .5, .74], chat: 'You opened my book, bold move' },
    { name: 'Work', all: true, info: 'work', cur: ['f-cde', .5, .5], chat: 'Five projects. Pick a world, Mario-style' },
    { name: '01 Aurasell Design System', ids: ['s-ads'], sel: 'f-ads', info: 'ads', cur: ['st-a2', .5, 1.04], chat: 'Every move has a reason, like Pixar’s lamp', m: [{ ids: ['f-ads'], cur: ['f-ads', 0.55, 0.85], chat: '145 documented parts, each with a live example' }, { ids: ['f-ads-pil', 'f-ads-dlg'], cur: ['f-ads-dlg', 0.55, 0.85], chat: 'Same tokens, another light. Batman approves' }, ['f-ads-menu', 'st-a1', 'st-a2']] },
    { name: '02 Meetings and Live Assist', ids: ['s-meet'], sel: 'f-mnew', info: 'meet', cur: ['f-mq', .5, .62], chat: 'One call, start to finish. An answer mid-call, like JARVIS for sales reps', m: [{ ids: ['f-mold'], cur: ['f-mold', 0.55, 0.85], chat: 'Before: a table of words, a week at a time' }, { ids: ['f-mnew'], cur: ['f-mnew', 0.55, 0.85], chat: 'After: every call a card, its state in the picture' }, ['f-mla', 'f-mq'], { ids: ['f-msig', 'f-mtask'], cur: ['f-mtask', 0.5, 0.9], chat: 'After the call, the signals and tasks are waiting' }, { ids: ['st-m1', 'st-m2', 'st-m3'], cur: ['st-m3', 0.5, 1.04], chat: 'Before, during and after. Three acts, like a good heist movie' }] },
    { name: '03 Backstage Catalog', ids: ['s-cat'], sel: 'f-cat', info: 'cat', cur: ['f-cat', .3, .17], chat: 'Each team builds its own view, LEGO-style', m: [['f-cat'], { ids: ['f-views', 'st-c1'], cur: ['f-views', 0.55, 0.85], chat: 'Save a view, share it with the team' }] },
    { name: 'Filters', ids: ['f-chip', 'f-map', 'st-c2'], sel: 'f-chip', info: 'cat', cur: ['f-chip', .93, .66], chat: 'Is or is not: a choice Two-Face would love', m: [['f-chip', 'st-c2'], { ids: ['f-map', 'st-c3'], cur: ['st-c3', 0.5, 1.04], chat: 'Teams now set it up themselves. Usage up 120%' }] },
    { name: '04 Cloud Dev Environments', ids: ['s-cde'], sel: 'f-cde', info: 'cde', cur: ['f-cde', .64, .62], chat: 'No setup, just code. Q would be proud', m: [['f-cde'], { ids: ['f-dd'], cur: ['f-dd', 0.55, 0.85], chat: 'Four steps: discover, define, develop, deliver' }] },
    { name: 'The waiting state', ids: ['f-sketch', 'f-create', 'st-d1', 'st-d2', 'st-d3'], sel: 'f-create', info: 'cde', cur: ['st-d1', .86, 1.02], chat: 'Straight into the editor, like a warp pipe', m: [{ ids: ['f-sketch', 'f-create'], cur: ['f-create', 0.55, 0.85], chat: 'A Gitspace, created from one screen' }, ['st-d1', 'st-d2'], { ids: ['st-d3'], cur: ['st-d3', 0.5, 1.04], chat: 'Beta at Unscripted, with 3 design partners' }] },
    { name: '05 Litmus Design System', ids: ['s-lit'], sel: 'f-lit', info: 'lit', cur: ['st-l1', .12, 1.06], chat: 'Every screen audited in two weeks, a Mario speedrun', m: [{ ids: ['f-lit'], cur: ['f-lit', 0.55, 0.85], chat: 'One library, shared in Figma and in code' }, { ids: ['f-app'], cur: ['f-app', 0.55, 0.85], chat: 'The Litmus app, built on the new system' }, { ids: ['f-pal'], cur: ['f-pal', 0.55, 0.85], chat: 'Re-skin for a partner in a snap, Thanos-style' }, ['st-l1', 'st-l2']] },
    { name: 'Notes from the team', ids: ['s-notes'], info: 'notes', cur: ['cm-2', .82, .92], chat: 'Real quotes, zero biscuits exchanged', m: [{ ids: ['cm-1'], cur: ['cm-1', 0.82, 0.92], chat: 'A note from Harness’s Director of Design' }, ['cm-2'], { ids: ['cm-3'], cur: ['cm-3', 0.82, 0.92], chat: 'From Harness’s CEO, on 2023’s top performers' }] },
    { name: 'Say hello', ids: ['s-hi'], sel: 'f-hi', info: 'hi', cur: ['f-hi', .56, .95], chat: 'No Bat-Signal needed, email works', m: [['f-hi'], { ids: ['st-h1'], cur: ['st-h1', 0.5, 1.04], chat: 'How I think about design, on one sticky' }] },
  ];
  const HOLD = .36;            // share of each stop's scroll spent still, before the camera travels on
  const el = (id) => document.getElementById(id);

  // world rect of an element: layout offsets, unaffected by the camera's transform
  const wrect = (n) => {
    let x = 0, y = 0, p = n;
    while (p && p !== world) { x += p.offsetLeft; y += p.offsetTop; p = p.offsetParent; }
    return { x, y, w: n.offsetWidth, h: n.offsetHeight };
  };
  const union = (rs) => {
    const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y));
    return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y };
  };
  const allRect = () => { const r = union([fCover, ...$$('.sec', world)].map(wrect)); return { x: r.x, y: r.y - 120, w: r.w, h: r.h + 120 }; };

  // ---------- geometry ----------
  let vw = 0, vh = 0, introH = 0, segH = 0, cams = [], fits = [];
  const area = () => {
    const lp = vw >= 1100 ? 240 : 0, rp = vw >= 1280 ? 248 : 0, pad = vw < 700 ? 18 : 44;
    return { x: lp + pad, y: 48 + pad + 10, w: vw - lp - rp - pad * 2, h: vh - 48 - 66 - pad * 2 - 10 };
  };
  const fit = (r, A) => ({ s: Math.min(A.w / r.w, A.h / r.h), cx: r.x + r.w / 2, cy: r.y + r.h / 2 });
  const toScreen = (c, A) => ({ s: c.s, tx: A.x + A.w / 2 - c.cx * c.s, ty: A.y + A.h / 2 - c.cy * c.s });
  // fly from one view to another: zoom in log space, ease out a little when the jump is long,
  // and move the centre so the zoom feels anchored rather than sliding
  const mix = (a, b, t, A) => {
    if (t <= 0) return a; if (t >= 1) return b;
    const la = Math.log(a.s), lb = Math.log(b.s), base = lerp(la, lb, t);
    const d = Math.hypot(b.cx - a.cx, b.cy - a.cy) * Math.min(a.s, b.s) / Math.hypot(A.w, A.h);
    const dip = RM.matches ? 0 : Math.log(1 + d) * .5;
    let w = t;
    if (Math.abs(lb - la) > .05) w = (Math.exp(-base) - 1 / a.s) / (1 / b.s - 1 / a.s);
    w = lerp(w, t, Math.min(1, d));
    return { s: Math.exp(base - dip * Math.sin(Math.PI * t)), cx: lerp(a.cx, b.cx, w), cy: lerp(a.cy, b.cy, w) };
  };

  const layout = () => {
    vw = innerWidth; vh = innerHeight;
    const A = area(), tall = A.w / A.h < .9;
    cams = [];
    STOPS.forEach((s, i) => {
      const groups = tall && s.m ? s.m : [s.ids || null];
      groups.forEach((g, j) => cams.push(g && !Array.isArray(g) ? { stop: i, ids: g.ids, cur: g.cur, chat: g.chat, first: j === 0 } : { stop: i, ids: g, first: j === 0 }));
    });
    fits = cams.map(c => fit(c.ids ? union(c.ids.map(id => wrect(el(id)))) : allRect(), A));
    introH = vh * 2.4; segH = vh * 1.1;
    track.style.height = Math.round(introH + (cams.length - 1) * segH + segH * .5 + vh) + 'px';
    buildLayers();
    kick();
  };

  // ---------- the desk ----------
  const deskArea = () => { const pad = vw < 700 ? 20 : 48; return { x: pad, y: 48 + pad * .4, w: vw - pad * 2, h: vh - 48 - 60 - pad * .4 }; };
  const deskCam = (p) => {
    const A = deskArea(), narrow = vw < 700;
    const closed = fit(narrow ? { x: 384, y: -20, w: 444, h: 596 } : { x: 360, y: -34, w: 580, h: 624 }, A);
    // on a phone the open book stops on the inside cover, so the intro reads at full size
    const open = fit(narrow ? { x: -22, y: -12, w: 424, h: 580 } : { x: -30, y: -34, w: 960, h: 624 }, A);
    // where the right-hand page has to land so that it becomes the canvas's cover frame, exactly
    const CA = area(), c0 = toScreen(fits[0], CA), fr = wrect(fCover);
    const S = fr.w * c0.s / 400;
    const dive = { s: S, sx: c0.tx + fr.x * c0.s - 400 * S, sy: c0.ty + fr.y * c0.s };
    const o = ease(clamp((p - .14) / .44));
    const c = mix(closed, open, o, A), t = toScreen(c, A);
    const k = ease(clamp((p - .66) / .34));
    if (k <= 0) return t;
    const ls = lerp(Math.log(t.s), Math.log(dive.s), k);
    const s = Math.exp(ls), w = Math.abs(dive.s - t.s) < 1e-4 ? k : (1 / t.s - 1 / s) / (1 / t.s - 1 / dive.s);
    return { s, tx: lerp(t.tx, dive.sx, w), ty: lerp(t.ty, dive.sy, w) };
  };

  const renderDesk = (p) => {
    const c = deskCam(p);
    scene.style.transform = `translate3d(${c.tx}px, ${c.ty}px, 0) scale(${c.s})`;
    const b = smooth(.05, .18, p);
    band.style.transform = `translateZ(2px) translateX(${b * 90}px) rotate(${b * 8}deg)`;
    band.style.opacity = 1 - smooth(.1, .18, p);
    const th = 180 * ease(clamp((p - .14) / .44));
    cover.style.transform = `rotateY(${-th}deg)`;
    const sn = Math.sin(th * Math.PI / 180);
    shF.style.opacity = th < 90 ? sn * .38 : 0;
    shB.style.opacity = th > 90 ? sn * .42 : 0;
    shadeR.style.opacity = .5 * sn * (th < 90 ? 1 : (180 - th) / 90);
    hint.style.opacity = 1 - smooth(.01, .06, p);
  };

  // ---------- the canvas ----------
  let ux = 0, uy = 0, uz = 1, uvx = 0, uvy = 0, uvz = 0, following = true;
  let cam = null, active = -1, settled = false, manual = null;
  let cwx = 0, cwy = 0, cvx = 0, cvy = 0, curReady = false;
  let yx = 0, yy = 0, yvx = 0, yvy = 0, youReady = false;
  let lastInv = 0, lastInfo = '';

  const camAt = (Yc, A) => {
    const u = (Yc - introH) / segH;
    if (u <= 0) return { c: fits[0], i: 0, t: 0, k: 0 };
    const n = cams.length - 1, i = Math.min(Math.floor(u), n);
    if (i >= n) return { c: fits[n], i: n, t: 0, k: n };
    const t = clamp((u - i - HOLD) / (1 - HOLD));
    return { c: mix(fits[i], fits[i + 1], ease(t), A), i, t, k: t < .5 ? i : i + 1 };
  };

  const holds = (c, id) => !c.ids || c.ids.some(x => x === id || el(x).contains(el(id)));
  const curTarget = (ci) => {
    const c = cams[ci], s = STOPS[c.stop];
    let [id, fx, fy] = c.cur || s.cur;
    if (!holds(c, id)) { id = c.ids[c.ids.length - 1]; fx = .5; fy = 1.03; }
    const r = wrect(el(id));
    return [r.x + r.w * fx, r.y + r.h * fy];
  };

  const renderCanvas = (Yc, dt, alpha) => {
    const A = area();
    const at = camAt(Yc, A);
    cam = at.c;
    const base = toScreen(cam, A);
    const s = base.s * uz, tx = base.tx * uz + ux, ty = base.ty * uz + uy;
    world.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${s})`;
    const inv = 1 / s;
    if (Math.abs(inv - lastInv) / inv > .004) { world.style.setProperty('--inv', inv.toFixed(4)); lastInv = inv; }
    world.classList.toggle('far', s < .14);
    let g = 32 * s; while (g < 11) g *= 4;
    cv.style.backgroundSize = `${g}px ${g}px`;
    cv.style.backgroundPosition = `${tx}px ${ty}px`;
    zoomEl.textContent = Math.round(s * 100) + '%';

    // which stop are we on
    if (at.k !== active) {
      active = at.k;
      if (manual && manual.cam !== active) { manual = null; clearPicks(); }
      updateLayers();
    }
    settled = at.t === 0;
    if (settled) {
      const st = STOPS[cams[at.i].stop];
      (st.ids || []).forEach(id => { const sec = el(id).closest('.sec'); if (sec) sec.classList.add('on'); });
      if (st.all) $$('.sec', world).forEach(x => x.classList.add('on'));
    }

    // selection: what the presenter selected, or what you clicked
    const st = STOPS[cams[active].stop];
    const pick = manual ? manual.el : (settled && st.sel ? el(st.sel) : null);
    if (pick && alpha > .9) {
      const r = wrect(pick);
      sel.style.transform = `translate(${tx + r.x * s}px, ${ty + r.y * s}px)`;
      sel.style.width = r.w * s + 'px'; sel.style.height = r.h * s + 'px';
      dims.textContent = `${r.w} × ${r.h}`;
      sel.classList.add('show');
    } else sel.classList.remove('show');
    $$('.fr.is-sel', world).forEach(x => x !== pick && x.classList.remove('is-sel'));
    if (pick && pick.classList.contains('fr')) pick.classList.add('is-sel');
    updateInfo(st, pick);

    // the presenter's cursor glides to what they are talking about
    const [gx, gy] = curTarget(active);
    if (!curReady || RM.matches) { cwx = gx; cwy = gy; cvx = cvy = 0; curReady = true; }
    else { [cwx, cvx] = spring(cwx, cvx, gx, W(.55), dt); [cwy, cvy] = spring(cwy, cvy, gy, W(.55), dt); }
    cur.style.transform = `translate(${tx + cwx * s}px, ${ty + cwy * s}px)`;
    const near = Math.hypot(gx - cwx, gy - cwy) * s < 24;
    const view = cams[active], line = view.chat || (holds(view, st.cur[0]) ? st.chat : '');
    const say = settled && near && alpha > .95 ? line : '';
    if (say && chatSay.textContent !== say) {
      // on a project, the bubble also offers its case study
      const go = CASE[st.info];
      chat.classList.remove('show'); chatSay.textContent = say;
      chatGo.hidden = !go;
      if (go) { chatGo.href = INFO[st.info].link[0]; chatGo.setAttribute('aria-label', `Read the ${INFO[st.info].t} case study`); }
      void chat.offsetWidth;
    }
    chat.classList.toggle('show', !!say);
    chatGo.tabIndex = say ? 0 : -1;
    // the chat bubble opens to the left when it would run off the screen
    const csx = tx + cwx * s;
    if (chatSay.textContent) {
      // keep the bubble inside the visible canvas: between the panels, above the dock
      const L = (vw >= 1100 ? 240 : 0) + 12, R = vw - (vw >= 1280 ? 248 : 0) - 12, B = vh - 76;
      const csy = ty + cwy * s, cw = chat.offsetWidth, ch = chat.offsetHeight;
      const flip = csx + 15 + cw > R && csx - cw > L;
      cur.classList.toggle('flip', flip);
      cur.classList.toggle('up', csy + 41 + ch > B && csy - ch - 8 > 60);
      chat.style.setProperty('--dx', flip ? '0px' : Math.round(Math.max(L - csx - 15, Math.min(0, R - (csx + 15 + cw)))) + 'px');
    }
    cur.classList.toggle('show', alpha > .95);
    nowName.textContent = st.name;
    nowIdx.textContent = `${cams[active].stop + 1} / ${STOPS.length}`;
    // the visitor's cursor trails Mayukh's while following, on the side away from the bubble
    // beside Mayukh, in the same gap his cursor was placed in: on his left, or past his name tag
    // when the bubble opens left or the left edge is too close; phones have no room for a second cursor
    // and never on the frame's size tag
    const right = 15 + cur.querySelector('.who').offsetWidth + 12, cy0 = ty + cwy * s;
    const dr = sel.classList.contains('show') ? dims.getBoundingClientRect() : null;
    const clear = (ox) => !dr || !(csx + ox < dr.right && csx + ox + 70 > dr.left && cy0 < dr.bottom && cy0 + 42 > dr.top);
    const leftOk = !cur.classList.contains('flip') && csx - 64 >= (vw >= 1100 ? 240 : 0) + 12;
    const ox = leftOk && clear(-64) ? -64 : clear(right) ? right : -64;
    const ytx = csx + ox, yty = cy0;
    if (!youReady || RM.matches) { yx = ytx; yy = yty; yvx = yvy = 0; youReady = true; }
    else { [yx, yvx] = spring(yx, yvx, ytx, W(.9), dt); [yy, yvy] = spring(yy, yvy, yty, W(.9), dt); }
    you.style.transform = `translate(${yx}px, ${yy}px)`;
    you.classList.toggle('show', alpha > .95 && following && vw >= 700);
    const youMoving = Math.hypot(ytx - yx, yty - yy) > .3 || Math.abs(yvx) + Math.abs(yvy) > .5;
    return youMoving || Math.hypot(gx - cwx, gy - cwy) * s > .3 || Math.abs(cvx) + Math.abs(cvy) > .5;
  };

  const updateInfo = (st, pick) => {
    const key = st.info + '|' + (pick ? pick.id : '');
    if (key === lastInfo) return; lastInfo = key;
    const info = INFO[st.info];
    const node = pick || (st.ids ? el(st.ids[0]) : null);
    if (node) { const r = wrect(node); rpName.textContent = node.dataset.name || (node.classList.contains('sticky') ? 'Sticky note' : node.classList.contains('cmt') ? 'Comment' : null) || node.querySelector('.sec-tab')?.textContent || st.name; rpW.textContent = r.w; rpH.textContent = r.h; }
    else { const r = allRect(); rpName.textContent = 'Work'; rpW.textContent = Math.round(r.w); rpH.textContent = Math.round(r.h); }
    rpTitle.textContent = info.t;
    rpDl.innerHTML = info.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    rpLink.href = info.link[0]; rpLink.textContent = info.link[1];
    if (info.link[2]) { rpLink.target = '_blank'; rpLink.rel = 'noopener'; } else { rpLink.removeAttribute('target'); rpLink.removeAttribute('rel'); }
  };

  // ---------- layers panel: built from the canvas itself ----------
  const ICON = {
    frame: '<svg viewBox="0 0 14 14"><path d="M4 1.5v11M10 1.5v11M1.5 4h11M1.5 10h11"/></svg>',
    page: '<svg viewBox="0 0 14 14"><path d="M3 1.5h5.5L11 4v8.5H3z"/></svg>',
    sec: '<svg viewBox="0 0 14 14"><rect x="1.5" y="3.5" width="11" height="9" rx="1.5"/><path d="M1.5 3.5V2.5a1 1 0 0 1 1-1H6"/></svg>',
    note: '<svg viewBox="0 0 14 14"><path d="M2 2h10v7l-3 3H2z"/></svg>',
  };
  const camOf = (stop, id) => {
    let best = cams.findIndex(c => c.stop === stop);
    if (id) { const j = cams.findIndex(c => c.stop === stop && c.ids && c.ids.some(x => x === id || el(x).contains(el(id)))); if (j >= 0) best = j; }
    return best;
  };
  const stopFor = (id) => {
    const i = STOPS.findIndex(s => s.sel === id || (s.ids && s.ids.includes(id) && !s.ids[0].startsWith('s-')));
    return i >= 0 ? i : STOPS.findIndex(s => s.ids && s.ids.some(x => el(x).contains(el(id))));
  };
  const buildLayers = () => {
    const row = (label, stop, icon, id, kid) =>
      `<li><button type="button" class="lp-row${kid ? ' kid' : ''}" data-stop="${stop}"${id ? ` data-id="${id}"` : ''}>${ICON[icon]}<span>${label}</span></button></li>`;
    let h = row('Cover', 0, 'frame', 'f-cover') + row('Work', 1, 'page');
    $$('.sec', world).forEach(sec => {
      const si = +sec.dataset.stop;
      const kids = $$('.fr', sec).map(f => row(f.dataset.name, stopFor(f.id), 'frame', f.id, 1)).join('');
      h += `<li>${row(sec.querySelector('.sec-tab').textContent, si, 'sec').slice(4, -5)}${kids ? `<ul>${kids}</ul>` : ''}</li>`;
    });
    lpList.innerHTML = h;
    updateLayers();
  };
  const updateLayers = () => {
    if (active < 0) return;
    const c = cams[active], st = c.stop;
    const selId = manual ? manual.el.id : STOPS[st].sel;
    $$('.lp-row', lpList).forEach(b => {
      const s = +b.dataset.stop, id = b.dataset.id;
      const on = id ? (id === selId && (s === st || manual)) : (!b.classList.contains('kid') && (s === st || (STOPS[st].ids && el(STOPS[st].ids[0]).closest('.sec')?.dataset.stop == s)));
      b.classList.toggle('on', !!on);
      b.setAttribute('aria-current', on ? 'true' : 'false');
    });
  };
  const goCam = (ci) => {
    setFollow(true);
    const top = Math.round(introH + ci * segH + 2);
    scrollTo({ top, behavior: RM.matches ? 'auto' : 'smooth' });
  };
  lpList.addEventListener('click', (e) => {
    const b = e.target.closest('.lp-row'); if (!b) return;
    const ci = camOf(+b.dataset.stop, b.dataset.id);
    if (b.dataset.id && b.dataset.id !== STOPS[cams[ci].stop].sel) manual = { el: el(b.dataset.id), cam: ci };
    goCam(ci); kick();
  });

  // ---------- following, tools, drawing ----------
  const setFollow = (on) => {
    following = on;
    body.classList.toggle('following', on);
    followBtn.setAttribute('aria-pressed', String(on));
    followTxt.textContent = on ? 'Following Mayukh' : 'Follow Mayukh';
    kick();
  };
  followBtn.addEventListener('click', () => setFollow(true));

  let tool = 'move';
  const setTool = (t) => {
    tool = t;
    $$('.tl[data-tool]').forEach(b => { const on = b.dataset.tool === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    cv.classList.toggle('t-hand', t === 'hand'); cv.classList.toggle('t-pen', t === 'pen');
  };
  $$('.tl[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
  clearBtn.addEventListener('click', () => { ink.innerHTML = ''; clearBtn.hidden = true; clearBtn.previousElementSibling.hidden = true; });

  const clearPicks = () => $$('.picked', world).forEach(x => x.classList.remove('picked'));
  const view = () => { const A = area(), b = toScreen(cam || fits[0], A); return { s: b.s * uz, tx: b.tx * uz + ux, ty: b.ty * uz + uy }; };

  // a picture in a project opens that project's case study, through the page transition
  const caseLink = (n) => n && n.matches('.fr') && n.closest('.sec')?.querySelector('.sec-link');
  $$('.sec .fr', world).forEach(f => caseLink(f) && f.classList.add('go'));
  const openCase = (n) => { const a = caseLink(n); if (a) a.click(); return !!a; };
  // touch never starts a drag, so a tap on a picture arrives as a plain click
  let lastPT = 'mouse';
  addEventListener('pointerdown', (e) => { lastPT = e.pointerType; }, true);
  world.addEventListener('click', (e) => { if ((e.pointerType || lastPT) === 'touch') openCase(e.target.closest('.fr')); });

  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || !body.classList.contains('cnv')) return;
    if (e.button !== 0 && e.button !== 1) return;
    if (e.button === 0 && e.target.closest('a, button')) return;
    const mode = e.button === 1 || tool === 'hand' ? 'pan' : tool === 'pen' ? 'pen' : 'marq';
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    drag = { mode, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false, target: e.target, pts: [] };
    if (mode === 'pan') { cv.classList.add('drag'); }
    if (mode === 'marq') clearPicks();
    if (mode === 'pen') {
      const v = view();
      drag.v = v;
      drag.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      drag.path.setAttribute('stroke-width', (2.6 / v.s).toFixed(2));
      ink.append(drag.path);
      drag.pts.push([(e.clientX - v.tx) / v.s, (e.clientY - v.ty) / v.s]);
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 3) drag.moved = true;
    if (drag.mode === 'pan') { if (following) setFollow(false); ux += dx; uy += dy; kick(); }
    else if (drag.mode === 'pen') {
      const v = view();
      drag.pts.push([(e.clientX - v.tx) / v.s, (e.clientY - v.ty) / v.s]);
      const p = drag.pts;
      let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
      for (let i = 1; i < p.length - 1; i++) {
        const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
        d += `Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
      }
      if (p.length > 1) d += `L${p[p.length - 1][0].toFixed(1)} ${p[p.length - 1][1].toFixed(1)}`;
      drag.path.setAttribute('d', d);
    } else if (drag.moved) {
      const x = Math.min(drag.x0, e.clientX), y = Math.min(drag.y0, e.clientY), w = Math.abs(e.clientX - drag.x0), h = Math.abs(e.clientY - drag.y0);
      Object.assign(marq.style, { display: 'block', transform: `translate(${x}px, ${y}px)`, width: w + 'px', height: h + 'px' });
      const v = view();
      $$('.fr, .sticky, .cmt', world).forEach(n => {
        const r = wrect(n), sx = v.tx + r.x * v.s, sy = v.ty + r.y * v.s, sw = r.w * v.s, sh = r.h * v.s;
        n.classList.toggle('picked', sx < x + w && sx + sw > x && sy < y + h && sy + sh > y);
      });
    }
  });
  const endDrag = () => {
    if (!drag) return;
    if (drag.mode === 'marq') {
      marq.style.display = 'none';
      if (!drag.moved) {
        const hit = drag.target.closest && drag.target.closest('.fr, .sticky, .cmt');
        if (openCase(hit)) { drag = null; return; }
        manual = hit ? { el: hit, cam: active } : null;
        lastInfo = '';
      }
    }
    if (drag.mode === 'pen') {
      if (drag.pts.length < 2) drag.path.remove();
      clearBtn.hidden = !ink.childElementCount; clearBtn.previousElementSibling.hidden = clearBtn.hidden;
    }
    cv.classList.remove('drag');
    drag = null; kick();
  };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);

  // pinch or ⌘/Ctrl + wheel zooms around the pointer; a plain wheel keeps scrolling the story
  cv.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey) || !body.classList.contains('cnv')) return;
    e.preventDefault();
    const k = clamp(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .006)), .8, 1.25);
    const s = (cam ? cam.s : 1) * uz;
    const k2 = clamp(s * k, .03, 3) / s;
    // screen = uz · (camera's view) + u, so the point under the pointer stays put
    ux = e.clientX - k2 * (e.clientX - ux); uy = e.clientY - k2 * (e.clientY - uy);
    uz *= k2;
    if (following) setFollow(false);
    kick();
  }, { passive: false });

  addEventListener('keydown', (e) => {
    if (body.classList.contains('contact-open') || e.metaKey || e.ctrlKey || e.altKey || !body.classList.contains('cnv')) return;
    if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
    const k = e.key.toLowerCase();
    if (k === 'v') setTool('move');
    else if (k === 'h') setTool('hand');
    else if (k === 'p') setTool('pen');
    else if (k === 'escape') { manual = null; clearPicks(); setFollow(true); }
  });

  // keyboard focus inside the canvas: fly to the stop that holds it, never let the browser scroll the stage
  [cv, $('#view')].forEach(n => n.addEventListener('scroll', () => { n.scrollLeft = 0; n.scrollTop = 0; }));
  world.addEventListener('focusin', (e) => {
    const ci = cams.findIndex(c => c.ids && c.ids.some(id => el(id).contains(e.target)));
    if (ci >= 0 && ci !== active) goCam(ci);
  });

  // ---------- the loop ----------
  let Y = scrollY, V = 0, lastScroll = scrollY, raf = 0, last = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
    let busy = false;
    const target = scrollY;
    if (RM.matches || Math.abs(target - Y) > vh * 4) { Y = target; V = 0; }
    else { [Y, V] = spring(Y, V, target, W(.3), dt); if (Math.abs(target - Y) < .25 && Math.abs(V) < 2) { Y = target; V = 0; } else busy = true; }

    // the pan and zoom you added ease back out when you follow again
    if (following && (ux || uy || uz !== 1)) {
      const w = W(.45);
      [ux, uvx] = spring(ux, uvx, 0, w, dt); [uy, uvy] = spring(uy, uvy, 0, w, dt); [uz, uvz] = spring(uz, uvz, 1, w, dt);
      if (Math.abs(ux) + Math.abs(uy) < .3 && Math.abs(uz - 1) < .0005) { ux = uy = 0; uz = 1; uvx = uvy = uvz = 0; } else busy = true;
    }

    const p = clamp(Y / introH);
    const onCanvas = p > .8;
    body.classList.toggle('cnv', onCanvas);
    if (p < 1) { desk.style.visibility = ''; renderDesk(p); } else desk.style.visibility = 'hidden';
    const alpha = smooth(.88, .995, p);
    cv.style.opacity = alpha;
    if (p > .7 && renderCanvas(Y, dt, alpha)) busy = true;
    if (p <= .7) { cur.classList.remove('show'); you.classList.remove('show'); chat.classList.remove('show'); curReady = youReady = false; }

    if (busy) { raf = requestAnimationFrame(frame); }
    else last = 0;
  }

  addEventListener('scroll', () => {
    if (Math.abs(scrollY - lastScroll) > 1 && !following && !drag) setFollow(true);
    lastScroll = scrollY;
    kick();
  }, { passive: true });
  let rt = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(layout); });

  // pencil marks: measure each stroke so it can be drawn on
  $$('.pen path').forEach(p => p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1));
  if (RM.matches) $$('.sec').forEach(s => s.classList.add('on'));

  // arriving from a case study (index.html#cde): land on that project, already open on the canvas
  const HASH = { work: 1, 'aurasell-design-system': 2, 'backstage-catalog': 3, cde: 5, 'litmus-design-system': 7, contact: 9 };
  const toHash = (smoothly) => {
    const i = HASH[decodeURIComponent(location.hash.slice(1))];
    if (i === undefined) return;
    const ci = cams.findIndex(c => c.stop === i);
    scrollTo({ top: Math.round(introH + ci * segH + 2), behavior: smoothly && !RM.matches ? 'smooth' : 'auto' });
    Y = scrollY; V = 0; kick();
  };
  addEventListener('hashchange', () => toHash(true));

  setFollow(true);
  layout();
  if ('scrollRestoration' in history && location.hash) history.scrollRestoration = 'manual';
  toHash(false);
  if (document.fonts) document.fonts.ready.then(layout);
  addEventListener('load', layout);
})();
