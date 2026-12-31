// The Sound section: every control plays the cue core-ui plays for it, from the same Cuelume build,
// and never while the tab is in the background (core-ui/src/lib/cues.ts). The product caps them at a quarter
// of full volume; this page plays them at 60% so they can be heard on laptop speakers.
import { play, setEnabled, setVolume, unlock } from './vendor/cuelume/index.js';

const KEY = 'aurasell-sounds';
const readOn = () => { try { return localStorage.getItem(KEY) !== 'false'; } catch { return true; } };
setVolume(0.6);
setEnabled(readOn());

const cue = (name, opts) => { if (document.visibilityState !== 'hidden') play(name, opts); };
const dir = (on) => (on ? 'forward' : 'back');
const root = document.getElementById('sound');
if (root) {
  // the waveforms play what their caption says
  root.querySelectorAll('.snd-b').forEach((b) => b.addEventListener('click', () => {
    const o = {};
    if (b.dataset.dir) o.direction = b.dataset.dir;
    if (b.dataset.emph) o.emphasis = b.dataset.emph;
    cue(b.dataset.cue, o);
    b.classList.add('is-on'); setTimeout(() => b.classList.remove('is-on'), 400);
  }));

  // checkbox: select, forward when ticked and back when cleared
  root.querySelectorAll('.try .cu-cb').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(on));
    cue('select', { direction: dir(on) });
  }));

  // switches: toggle, played backwards when switched off; a disabled one answers with a quiet error
  const flip = (b, after) => {
    if (b.hasAttribute('data-disabled')) { cue('error', { emphasis: 'subtle' }); return; }
    const on = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(on));
    b.classList.remove('toggled'); void b.offsetWidth; b.classList.add('toggled');
    if (after) after(on); else cue('toggle', { direction: dir(on) });
  };
  root.querySelectorAll('.try .cu-sw').forEach((b) => b.addEventListener('click', () => flip(b)));

  // radio group: select, rising for a later option and falling for an earlier one
  root.querySelectorAll('.cu-rg').forEach((g) => {
    const items = [...g.querySelectorAll('.cu-rd')];
    const pick = (i, focus) => {
      const was = items.findIndex((x) => x.getAttribute('aria-checked') === 'true');
      if (i === was) return;
      items.forEach((x, j) => { x.setAttribute('aria-checked', String(j === i)); x.tabIndex = j === i ? 0 : -1; });
      if (focus) items[i].focus();
      cue('select', { direction: i > was ? 'forward' : 'back' });
    };
    items.forEach((x, i) => {
      x.addEventListener('click', () => pick(i));
      x.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (step) { e.preventDefault(); pick((i + step + items.length) % items.length, true); }
      });
    });
  });

  // tabs: the same select, quieter, with the direction of travel; the indicator slides under the choice
  root.querySelectorAll('.cu-tabs').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')], ind = list.querySelector('.ind');
    const place = () => {
      const t = tabs.find((x) => x.getAttribute('aria-selected') === 'true');
      ind.style.width = t.offsetWidth + 'px'; ind.style.translate = t.offsetLeft + 'px 0';
    };
    const pick = (i, focus) => {
      const was = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true');
      if (i === was) return;
      tabs.forEach((x, j) => { x.setAttribute('aria-selected', String(j === i)); x.tabIndex = j === i ? 0 : -1; });
      if (focus) tabs[i].focus();
      place();
      cue('select', { emphasis: 'subtle', direction: i > was ? 'forward' : 'back' });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (step) { e.preventDefault(); pick((i + step + tabs.length) % tabs.length, true); }
      });
    });
    place();
    new ResizeObserver(place).observe(list);
  });

  // slider: a subtle select for each step, in the direction of travel, at most one every 50ms
  root.querySelectorAll('.cu-sl').forEach((s) => {
    let last = +s.value, lastAt = -Infinity;
    const fill = () => s.style.setProperty('--p', ((s.value - s.min) / (s.max - s.min)) * 100 + '%');
    fill();
    s.addEventListener('input', () => {
      fill();
      const v = +s.value, d = v - last; last = v;
      const now = performance.now();
      if (d === 0 || now - lastAt < 50) return;
      lastAt = now;
      cue('select', { emphasis: 'subtle', direction: d > 0 ? 'forward' : 'back' });
    });
  });

  // "Yours to turn off": the real setting, remembered in this browser
  const off = root.querySelector('.on-off');
  if (off) {
    off.setAttribute('aria-checked', String(readOn()));
    off.addEventListener('click', () => flip(off, (on) => {
      try { localStorage.setItem(KEY, String(on)); } catch { /* private mode: this visit only */ }
      setEnabled(on);
      if (on) { unlock(); cue('toggle', { direction: 'forward' }); }
    }));
  }
}
