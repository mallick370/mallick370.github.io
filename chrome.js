// shared chrome behaviour: the "?" help bubble, the Contact keycap overlay and, on phones, the hamburger menu
const IS_MOBILE = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) <= 820;
document.documentElement.classList.toggle('mobile', IS_MOBILE);
window.IS_MOBILE = IS_MOBILE;

// ---------- visits: GoatCounter (no cookies, no personal data). One code to fill in. ----------
const GC_CODE = 'mayukh';            // e.g. 'mayukh' for https://mayukh.goatcounter.com
window.GC_CODE = GC_CODE;
if (GC_CODE !== 'GOATCOUNTER_CODE' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${GC_CODE}.goatcounter.com/count`;
  document.head.appendChild(s);
}
// count a named interaction (start the game, open a case study from a billboard, open Contact)
window.track = (name) => {
  const gc = window.goatcounter;
  if (gc && gc.count) gc.count({ path: 'event/' + name, title: name, event: true });
};
const help = document.getElementById('help'), helpBtn = document.getElementById('helpBtn');
if (help && helpBtn) {
  let hide = 0;
  helpBtn.addEventListener('click', () => {
    help.classList.toggle('show');
    clearTimeout(hide);
    if (help.classList.contains('show')) hide = setTimeout(() => help.classList.remove('show'), 3500);
  });
}

// ---------- contact overlay: a row of keycaps, each one also a keyboard shortcut ----------
const EMAIL = 'mallick370@gmail.com';
const KEYS = [
  { k: 'M', id: 'mail',     href: `mailto:${EMAIL}`, label: 'Email', note: 'Roles, projects, or<br>just hi.', side: 'bottom', email: true,
    icon: '<span class="ck-tile"><svg viewBox="0 0 24 24" fill="none"><path d="M3 7.5v9A1.5 1.5 0 0 0 4.5 18H6V10l6 4.2 6-4.2v8h1.5a1.5 1.5 0 0 0 1.5-1.5v-9c0-1.2-1.4-1.9-2.4-1.2L12 11 5.4 6.3C4.4 5.6 3 6.3 3 7.5Z" fill="#e03d34"/></svg></span>' },
  { k: 'L', id: 'linkedin', href: 'https://www.linkedin.com/in/mayukh-mallick-a7460916b/', label: 'LinkedIn', note: 'The work, and what I<br>learned doing it.', side: 'top',
    icon: '<span class="ck-tile"><svg viewBox="0 0 24 24"><path fill="#0a66c2" d="M6.9 8.6H3.6V20h3.3V8.6ZM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM20.4 13c0-3.2-1.7-4.7-4-4.7-1.8 0-2.7 1-3.1 1.7V8.6H10V20h3.3v-5.6c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V20h3.3V13Z"/></svg></span>' },
  { k: 'F', id: 'figma',    href: 'https://www.figma.com/community/file/975850110250041216', label: 'Figma community file', note: 'A file I shared with<br>the Figma community.', side: 'bottom',
    icon: '<svg class="fig" viewBox="0 0 24 36"><path fill="#f24e1e" d="M0 6a6 6 0 0 1 6-6h6v12H6a6 6 0 0 1-6-6Z"/><path fill="#ff7262" d="M12 0h6a6 6 0 0 1 0 12h-6V0Z"/><path fill="#1abcfe" d="M12 18a6 6 0 1 1 12 0 6 6 0 0 1-12 0Z"/><path fill="#0acf83" d="M0 30a6 6 0 0 1 6-6h6v6a6 6 0 0 1-12 0Z"/><path fill="#a259ff" d="M0 18a6 6 0 0 1 6-6h6v12H6a6 6 0 0 1-6-6Z"/></svg>' },
  { k: 'R', id: 'resume',   href: 'https://drive.google.com/file/d/1-JZFGbHOA5dz-EjMepoAYr3hyfAK_iZG/view?usp=sharing', label: 'Resume', note: 'My resume, one<br>click away.', side: 'top',
    icon: '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="#141414" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M5.5 12.5 12 19l6.5-6.5"/></svg>' },
];

const contactBtn = document.getElementById('contactBtn');
if (contactBtn) {
  const arrow = (dir) => `<svg class="ck-pt ${dir}" viewBox="0 0 16 24" fill="none" stroke="#e5413d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v18M3.5 15.5 8 20l4.5-4.5"/></svg>`;
  const ov = document.createElement('div');
  ov.className = 'contact'; ov.id = 'contact'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Contact');
  ov.innerHTML = `
    <button class="contact-x" type="button" aria-label="Close">×</button>
    <div class="contact-in">
      <p class="ck-psst">psst, these work on your keyboard too: ${KEYS.map(k => `<kbd>${k.k}</kbd>`).join(' ')}</p>
      <div class="ck-keys">
        ${KEYS.map(k => `
        <div class="ck-slot ${k.side}">
          <p class="ck-note ck-note-top">${k.side === 'top' ? k.note + arrow('down') : ''}</p>
          <a class="ck-key ck-key-${k.id}" href="${k.href}" ${k.email ? '' : 'target="_blank" rel="noopener"'} data-key="${k.k}" aria-label="${k.label}">
            <span class="ck-cap"><span class="ck-tag">${k.k}</span>${k.icon}</span>
          </a>
          <p class="ck-note ck-note-bottom">${k.side === 'bottom' ? arrow('up') + k.note : ''}</p>
          ${k.email ? `<p class="ck-email"><span>${EMAIL}</span><button type="button" class="ck-copy" aria-label="Copy email"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/></svg></button></p>` : ''}
        </div>`).join('')}
      </div>
    </div>`;
  document.body.appendChild(ov);

  let lastFocus = null;
  const open = () => { window.track('contact-open'); lastFocus = document.activeElement; ov.classList.add('show'); document.body.classList.add('contact-open'); contactBtn.classList.add('on'); ov.querySelector('.ck-key').focus({ preventScroll: true }); };
  const close = () => { ov.classList.remove('show'); document.body.classList.remove('contact-open'); contactBtn.classList.remove('on'); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); };
  const isOpen = () => ov.classList.contains('show');
  contactBtn.addEventListener('click', () => (isOpen() ? close() : open()));
  ov.querySelector('.contact-x').addEventListener('click', close);
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target === ov.querySelector('.contact-in') || e.target.classList.contains('ck-keys')) close(); });

  // keyboard: Esc closes, the letters press their keycap and follow it
  const press = (key) => {
    const a = ov.querySelector(`.ck-key[data-key="${key}"]`); if (!a) return;
    a.classList.add('down'); setTimeout(() => a.classList.remove('down'), 140);
    setTimeout(() => a.click(), 90);
  };
  window.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const k = e.key.toUpperCase();
    if (!e.metaKey && !e.ctrlKey && !e.altKey && KEYS.some(x => x.k === k)) { e.preventDefault(); e.stopImmediatePropagation(); press(k); }
  }, true);

  // copy the address
  const copy = ov.querySelector('.ck-copy');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(EMAIL); copy.classList.add('ok'); copy.setAttribute('aria-label', 'Copied'); setTimeout(() => { copy.classList.remove('ok'); copy.setAttribute('aria-label', 'Copy email'); }, 1400); }
    catch { window.prompt('Copy the address', EMAIL); }
  });
}

// ---------- phones: the bottom toolbar folds into a hamburger menu at the top ----------
const bar = document.querySelector('.bar');
if (IS_MOBILE && bar) {
  const ham = document.createElement('button');
  ham.className = 'ham'; ham.type = 'button'; ham.setAttribute('aria-label', 'Menu'); ham.setAttribute('aria-expanded', 'false');
  ham.innerHTML = '<span></span><span></span><span></span>';
  const menu = document.createElement('nav');
  menu.className = 'menu'; menu.setAttribute('aria-label', 'Pages');
  const links = [...bar.querySelectorAll(':scope > a')].map(a =>
    `<a href="${a.getAttribute('href')}"${a.classList.contains('on') ? ' class="on" aria-current="page"' : ''}>${a.textContent.trim()}</a>`).join('');
  menu.innerHTML = links + (contactBtn ? '<button type="button" class="menu-contact">Contact</button>' : '')
    + (help ? `<p class="menu-help">${help.dataset.mobile || help.innerHTML}</p>` : '');
  document.body.append(ham, menu);
  const setOpen = (o) => { ham.classList.toggle('open', o); menu.classList.toggle('open', o); ham.setAttribute('aria-expanded', String(o)); };
  ham.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  const mc = menu.querySelector('.menu-contact');
  if (mc) mc.addEventListener('click', () => { setOpen(false); contactBtn.click(); });
  document.addEventListener('pointerdown', (e) => { if (menu.classList.contains('open') && !e.target.closest('.menu, .ham')) setOpen(false); });
}

// ---------- page scrollbar: a thumb that floats over the page, so there's no track or gutter ----------
(() => {
  if (!matchMedia('(pointer: fine)').matches) return;
  const root = document.documentElement, bar = document.createElement('div');
  bar.className = 'sbar'; bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  let h = 0, room = 0, max = 0, raf = 0;
  const place = () => {
    raf = 0;
    const vh = innerHeight; max = root.scrollHeight - vh;
    bar.classList.toggle('on', max > 2);
    if (max <= 2) return;
    h = Math.max(36, vh * vh / root.scrollHeight); room = vh - h - 6;
    bar.style.height = h + 'px';
    bar.style.transform = `translateY(${(3 + room * Math.min(1, Math.max(0, scrollY / max))).toFixed(1)}px)`;
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(place); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  addEventListener('load', ask);
  new ResizeObserver(ask).observe(document.body);
  place();
  // drag it like the real one
  bar.addEventListener('pointerdown', (e) => {
    e.preventDefault(); bar.setPointerCapture(e.pointerId); bar.classList.add('drag');
    const y0 = e.clientY, s0 = scrollY;
    const move = (m) => scrollTo({ top: s0 + (m.clientY - y0) / room * max, behavior: 'instant' });
    const up = () => { bar.classList.remove('drag'); bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
    bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  });
})();

// ---------- the header is glass over the section beneath it ----------
// It takes the colour of whatever section is under it as a see-through tint, with a strong blur, so it reads as part of
// that section; over a dark section its words and button turn light, over a light one they turn dark. A page that tunes
// its own header (data-tone="fixed") is left alone.
(() => {
  const sh = document.querySelector('.sh');
  if (!sh || sh.dataset.tone === 'fixed') return;
  sh.classList.add('glass');
  const rgb = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return a < .5 ? null : [r, g, b];
  };
  // the colour behind a point: the innermost visible thing under the header there that paints a solid background.
  // The painted blocks are listed once (and again when the page changes size); a look is then a few rectangle checks,
  // so scrolling never waits on a restyle of the whole page. The loading screen and the header itself are skipped.
  const shown = (e) => { for (; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (+c.opacity < .05 || c.visibility === 'hidden' || c.display === 'none') return false; } return true; };
  let painted = [];
  const list = () => {
    painted = [];
    const wide = innerWidth * .5;
    for (const e of document.body.querySelectorAll('*')) {
      if (e.offsetWidth < wide || sh.contains(e) || e.closest('.pt, dialog')) continue;
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c) painted.push([e, c]);
    }
  };
  const behind = (x, y) => {
    for (let i = painted.length - 1; i >= 0; i--) {
      const [e, c] = painted[i], r = e.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && shown(e)) return c;
    }
    return rgb(getComputedStyle(document.body).backgroundColor) || [250, 249, 246];
  };
  let last = '';
  const tone = () => {
    const [r, g, b] = behind(innerWidth / 2, sh.offsetHeight / 2);
    const key = `${r},${g},${b}`;
    if (key === last) return;
    last = key;
    // light or dark words, whichever stands out more; the quieter grey is mixed from them towards the section's colour
    // only as far as it can go and still read at 4.6:1 or better
    const lum = (c) => { const [x, y, z] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * x + .7152 * y + .0722 * z; };
    const ratio = (p, q) => { const a = lum(p), b2 = lum(q); return (Math.max(a, b2) + .05) / (Math.min(a, b2) + .05); };
    const bg = [r, g, b], light = [245, 243, 239], ink = [35, 33, 30];
    const dark = ratio(light, bg) > ratio(ink, bg), fg = dark ? light : ink;
    let dim = fg;
    for (let a = .5; a <= 1; a += .02) { const c = fg.map((v, i) => Math.round(v * a + bg[i] * (1 - a))); if (ratio(c, bg) >= 4.6) { dim = c; break; } }
    sh.classList.toggle('dark', dark);
    sh.style.setProperty('--sh-bg', `rgba(${r}, ${g}, ${b}, .55)`);
    sh.style.setProperty('--sh-dim', `rgb(${dim.join(', ')})`);
    sh.style.setProperty('--sh-hover', dark ? 'rgba(255, 255, 255, .14)' : 'rgba(35, 33, 30, .07)');
  };
  // at most every tenth of a second while scrolling, and once more when it stops
  let lastRun = 0, tail = 0, queued = 0;
  const soon = () => {
    clearTimeout(tail); tail = setTimeout(tone, 140);
    if (queued || performance.now() - lastRun < 100) return;
    queued = requestAnimationFrame(() => { queued = 0; lastRun = performance.now(); tone(); });
  };
  let relist = 0;
  const again = () => { clearTimeout(relist); relist = setTimeout(() => { list(); last = ''; tone(); }, 200); };
  addEventListener('scroll', soon, { passive: true });
  addEventListener('resize', again);
  addEventListener('load', again);
  new ResizeObserver(again).observe(document.body);
  list(); tone();
})();

// ---------- your cursor: the sketchbook's orange arrow, on every page ----------
// It replaces the system arrow only where that arrow would show. Places that need their own cursor
// (the canvas hand and pen tools, the game's spinning tower, text fields), an open dialog and
// fullscreen video keep the system cursor. Touch screens never see it.
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const NATIVE = '.cv.t-hand, .cv.t-pen, #level .tower, input:not([type=range]), textarea, select, [contenteditable]';
  const css = document.createElement('style');
  css.textContent = `
    html.yc, html.yc * { cursor: none !important; }
    .yc-cur { position: fixed; left: 0; top: 0; z-index: 2147483646; pointer-events: none; opacity: 0; will-change: transform; }
    .yc-cur.on { opacity: 1; }
    .yc-cur svg { display: block; width: 20px; height: 22px; fill: #cc4a14; stroke: #fff; stroke-width: 1.4; stroke-linejoin: round; filter: drop-shadow(0 1px 1.5px rgba(0,0,0,.3)); transform-origin: 2.5px 2.2px; }
    @media (forced-colors: active) { html.yc, html.yc * { cursor: auto !important; } .yc-cur { display: none; } }`;
  document.head.appendChild(css);
  const cur = document.createElement('div');
  cur.className = 'yc-cur';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<svg viewBox="0 0 20 22"><path d="M2.5 2.2 17 10.4l-6.6 1.5-3.4 6.3z"/></svg>';
  document.body.appendChild(cur);
  const root = document.documentElement;
  const mine = (on) => { root.classList.toggle('yc', on); cur.classList.toggle('on', on); };
  let px = -1, py = -1;
  const check = (t) => mine(px >= 0 && !document.fullscreenElement && !document.querySelector('dialog:modal') && !(t instanceof Element && t.closest(NATIVE)));
  // shake to find it, as macOS does: a quick back-and-forth grows the arrow from its tip, up to 2.5 times,
  // for as long as the shake lasts; once the hand rests it settles back. Fast travel in one direction never counts:
  // it takes two turns within 0.7s at speed. A critically damped spring, so it grows and settles without a bounce;
  // with reduced motion the size follows the shake directly, with no spring.
  const arrow = cur.querySelector('svg'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const MAX = 2.5, START = 240, SPAN = 300, FADE = .22, K = 380;
  let lx = 0, ly = 0, lt = 0, sx = 0, sy = 0, turns = [], energy = 0, size = 1, vel = 0, spin = 0, last = 0;
  const grow = (now) => {
    const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now;
    energy *= Math.exp(-dt / FADE);
    const goal = 1 + Math.min(MAX - 1, Math.max(0, energy - START) / SPAN);
    if (calm.matches) { size = goal; vel = 0; } else { vel += (K * (goal - size) - 2 * Math.sqrt(K) * vel) * dt; size += vel * dt; }
    if (goal === 1 && Math.abs(size - 1) < .003 && Math.abs(vel) < .02) { size = 1; vel = 0; arrow.style.scale = ''; spin = 0; last = 0; return; }
    arrow.style.scale = size.toFixed(3);
    spin = requestAnimationFrame(grow);
  };
  const shake = (e) => {
    const now = e.timeStamp, dx = e.clientX - lx, dy = e.clientY - ly, dt = now - lt;
    if (lt && dt > 0 && dt < 100) {
      const fx = Math.abs(dx) > 1 ? Math.sign(dx) : 0, fy = Math.abs(dy) > 1 ? Math.sign(dy) : 0;
      if ((fx && sx && fx !== sx) || (fy && sy && fy !== sy)) turns.push(now);
      while (turns.length && now - turns[0] > 700) turns.shift();
      if (Math.hypot(dx, dy) / dt > .9 && turns.length >= 2) { energy += Math.hypot(dx, dy); if (!spin) spin = requestAnimationFrame(grow); }
      if (fx) sx = fx;
      if (fy) sy = fy;
    }
    lx = e.clientX; ly = e.clientY; lt = now;
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') { px = -1; mine(false); return; }
    shake(e);
    px = e.clientX; py = e.clientY;
    cur.style.transform = `translate(${px - 2.5}px, ${py - 2.2}px)`;
    check(e.target);
  }, { passive: true });
  // a tool picked by key or click, or a dialog that opens or closes, changes the cursor without a move
  const recheck = () => requestAnimationFrame(() => { if (px >= 0) check(document.elementFromPoint(px, py)); });
  addEventListener('keyup', recheck); addEventListener('click', recheck); document.addEventListener('close', recheck, true);
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) { px = -1; mine(false); } });
  addEventListener('blur', () => mine(false));
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) mine(false); });
})();
