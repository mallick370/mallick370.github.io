// About: a LEGO island in three.js. A brick-built metro train runs a loop of track and stops at one station per section of the page.
// The land is studded plates on a one-stud grid, so its shore steps like a real build; the words stay on paper beside it.
// Scrolling drives the train; the camera rides beside it, and the world is drawn only while something is moving.
import * as THREE from 'three';

const root = document.documentElement;
const canvas = document.getElementById('world');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = () => innerWidth <= 880;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  root.classList.remove('w3d');
  throw e;
}
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .5, 400);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

// ---------- plastic: glossy ABS, the same for every part ----------
const mats = new Map();
const paper = (color, extra = {}) => {
  const key = color + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: .3, metalness: 0, flatShading: true, ...extra }));
  return mats.get(key);
};
const round = (color) => paper(color, { flatShading: false });
const glow = (color, k = .55) => paper(color, { emissive: color, emissiveIntensity: k, roughness: .2 });

const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- the land: card blobs stacked like a contour model ----------
const blob = (rx, rz, seed) => {
  const r = seeded(seed), hs = [1, 2, 3, 4, 5].map((k) => [k, (r() - .5) * .14 / k, r() * 6.283]);
  const w = (t) => 1 + hs.reduce((s, [k, a, p]) => s + a * Math.sin(k * t + p), 0);
  const pts = Array.from({ length: 120 }, (_, i) => { const t = (i / 120) * Math.PI * 2, f = w(t); return [Math.cos(t) * rx * f, Math.sin(t) * rz * f]; });
  const inside = (x, z, k = 1) => Math.hypot(x / rx, z / rz) < w(Math.atan2(z / rz, x / rx)) * k;
  return { pts, inside };
};
// one stud is a third of a unit; a plate is 0.4 of that tall and a brick 1.2, as on the real thing
const P = 1 / 3, PL = P * .4, BR = P * 1.2, BASE = -.45;
const TOP = BR + PL; // the meadow's top, where the track and everything else stands
const sea = blob(14.2, 11.4, 17), sand = blob(13.1, 10.4, 17), land = blob(12.1, 9.5, 17);
const cells = { sea: [], sand: [], grass: [] };
for (let gz = -42; gz <= 42; gz++) for (let gx = -46; gx <= 46; gx++) {
  const x = gx * P, z = gz * P;
  if (land.inside(x, z)) cells.grass.push([x, z]);
  else if (sand.inside(x, z)) cells.sand.push([x, z]);
  else if (sea.inside(x, z)) cells.sea.push([x, z]);
}
const unit = box(1, 1, 1), o3 = new THREE.Object3D();
const columns = (list, y0, y1, color) => {
  const m = new THREE.InstancedMesh(unit, paper(color), list.length);
  list.forEach(([x, z], i) => {
    o3.position.set(x, (y0 + y1) / 2, z); o3.rotation.set(0, 0, 0); o3.scale.set(P * .985, y1 - y0, P * .985);
    o3.updateMatrix(); m.setMatrixAt(i, o3.matrix);
  });
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
};
columns(cells.sea, BASE, 0, '#0a5fc4');
columns([...cells.sand, ...cells.grass], BASE, BR, '#e4cd9e');
columns(cells.grass, BR, TOP, '#4b9f4a');
const studGeo = new THREE.CylinderGeometry(P * .3, P * .3, P * .21, 12);
const studs = (list, y, color) => {
  const m = new THREE.InstancedMesh(studGeo, round(color), list.length);
  list.forEach(([x, z], i) => { o3.position.set(x, y + P * .105, z); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); });
  m.receiveShadow = true;
  scene.add(m);
};
// studs on top of a brick of w by d studs, set on a parent at height y
const studTop = (parent, w, d, y, color, ox = 0, oz = 0) => {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++)
    add(parent, studGeo, round(color), ox + (i - (w - 1) / 2) * P, y + P * .105, oz + (j - (d - 1) / 2) * P).castShadow = false;
};

// ---------- the room: the island is built on a wool rug, and the rug lies on an oak floor ----------
// At LEGO scale a stud is 8 mm, so the 14 cm floorboards are about 5.6 units wide and the rug is about 95 by 78 cm.
const ROOM = '#9c8670'; // the far corners of a lamp-lit room, where the light has run out
renderer.setClearColor(ROOM, 1);
scene.fog = new THREE.Fog(ROOM, 95, 230);
const aniso = renderer.capabilities.getMaxAnisotropy();
const tex = (c, rx = 1, ry = 1, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// grain: shift every pixel by a little noise, so a flat fill reads as a material
const grain = (g, w, h, amt, seed) => {
  const r = seeded(seed), img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
};

// the floor: four oak boards to a tile, each its own tone, with grain, staggered butt joints and dark seams
const FLOOR_TILE = 22.4, FLOOR_W = 520;
const floorMap = (() => {
  const S = 1024, B = S / 4, [c, g] = sheet(S, S), r = seeded(41);
  const tones = ['#b98c5e', '#a97a4d', '#c29667', '#b08254', '#a57549', '#bd9061'];
  for (let b = 0; b < 4; b++) {
    const y0 = b * B, cut = (b * 389 + 170) % S;
    for (const [x0, x1] of [[cut - S, cut], [cut, cut + S]]) {
      g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, B); g.clip();
      g.fillStyle = tones[Math.floor(r() * tones.length)]; g.fillRect(x0, y0, x1 - x0, B);
      // long grain lines that wander a little along the board
      for (let k = 0; k < 70; k++) {
        const y = y0 + r() * B, a = r() * 6, f = .004 + r() * .006, amp = 1 + r() * 5;
        g.strokeStyle = r() < .5 ? `rgba(70,40,15,${.05 + r() * .12})` : `rgba(255,235,200,${.04 + r() * .08})`;
        g.lineWidth = .6 + r() * 1.8;
        g.beginPath();
        for (let x = x0; x <= x1; x += 16) g.lineTo(x, y + Math.sin(x * f + a) * amp + Math.sin(x * f * 3.1 + a) * amp * .3);
        g.stroke();
      }
      // now and then a small knot
      if (r() < .55) {
        const kx = x0 + 120 + r() * (x1 - x0 - 240), ky = y0 + 30 + r() * (B - 60);
        for (let k = 6; k > 0; k--) { g.strokeStyle = `rgba(60,32,12,${.08 + .05 * (6 - k)})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(kx, ky, k * 5.5, k * 2.2, 0, 0, Math.PI * 2); g.stroke(); }
      }
      g.restore();
      g.fillStyle = 'rgba(40,22,8,.55)'; g.fillRect(((x1 % S) + S) % S - 1, y0, 2.5, B);
    }
    g.fillStyle = 'rgba(40,22,8,.6)'; g.fillRect(0, y0, S, 2.5);
  }
  grain(g, S, S, 14, 7);
  return c;
})();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR_W, FLOOR_W).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
  map: tex(floorMap, FLOOR_W / FLOOR_TILE, FLOOR_W / FLOOR_TILE), bumpMap: tex(floorMap, FLOOR_W / FLOOR_TILE, FLOOR_W / FLOOR_TILE, false), bumpScale: .6, roughness: .5,
}));
const RUG_T = .14, FLOOR_Y = BASE - .01 - RUG_T;
floor.position.y = FLOOR_Y;
floor.receiveShadow = true;
scene.add(floor);

// the rug: a flat-woven wool rug in a football club's colours, royal blue and red on a cream field, after Ted Lasso's AFC Richmond.
// No crest: just the colours, four of Ted's lines in the corners and, woven at each fringed end, the word on the sign Ted pins up over the locker-room door.
const RUG_X = 21, RUG_Z = 17.8;
const RUG_BLUE = '#1f3f94', RUG_RED = '#c8102e', RUG_CREAM = '#efe6d2', RUG_WHITE = '#f6f1e6', RUG_SIGN = '#f5cc2f';
const rugCanvas = document.createElement('canvas');
const drawRug = (c) => {
  const W = 1792, H = Math.round(W * RUG_Z / RUG_X), r = seeded(23), u = W / (RUG_X * 2);
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const band = (inset, color) => { g.fillStyle = color; g.fillRect(inset * u, inset * u, W - 2 * inset * u, H - 2 * inset * u); };
  band(0, RUG_RED); band(.35, RUG_WHITE); band(.5, RUG_BLUE); band(1.7, RUG_WHITE); band(1.85, RUG_RED); band(2.35, RUG_WHITE); band(2.5, RUG_CREAM);
  // the border's running motif: little white diamonds on the blue
  g.fillStyle = RUG_WHITE;
  const step = .9 * u, dia = (x, y) => { g.beginPath(); g.moveTo(x, y - .3 * u); g.lineTo(x + .2 * u, y); g.lineTo(x, y + .3 * u); g.lineTo(x - .2 * u, y); g.fill(); };
  for (const y of [1.1, RUG_Z * 2 - 1.1]) for (let x = .5 * u + step / 2; x < (RUG_X * 2 - .5) * u; x += step) dia(x, y * u);
  for (const x of [1.1, RUG_X * 2 - 1.1]) for (let y = 1.7 * u + step / 2; y < (RUG_Z * 2 - 1.7) * u; y += step) dia(x * u, y);
  // the field's lattice, in a faint blue
  g.save(); g.beginPath(); g.rect(2.5 * u, 2.5 * u, W - 5 * u, H - 5 * u); g.clip();
  g.strokeStyle = 'rgba(31,63,148,.13)'; g.lineWidth = .08 * u;
  for (let k = -H; k < W + H; k += 2.2 * u) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H, H); g.stroke(); g.beginPath(); g.moveTo(k, H); g.lineTo(k + H, 0); g.stroke(); }
  g.restore();
  // BELIEVE, woven at each fringed end, each reading from its own end with the letters' tops towards the middle
  for (const side of [-1, 1]) {
    g.save();
    g.translate(side < 0 ? 3.75 * u : W - 3.75 * u, H / 2);
    g.rotate(-side * Math.PI / 2);
    const pw = 12 * u, ph = 1.6 * u;
    g.fillStyle = RUG_BLUE; g.fillRect(-pw / 2 - .12 * u, -ph / 2 - .12 * u, pw + .24 * u, ph + .24 * u);
    g.fillStyle = RUG_SIGN; g.fillRect(-pw / 2, -ph / 2, pw, ph);
    g.fillStyle = RUG_BLUE; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${Math.round(1.12 * u)}px Figtree, sans-serif`;
    if ('letterSpacing' in g) g.letterSpacing = `${Math.round(.32 * u)}px`;
    g.fillText('BELIEVE', .16 * u, .06 * u);
    g.restore();
  }
  // four of Ted's lines, woven into the corners the island leaves clear, each reading from its nearest end like the BELIEVE beside it
  [['Be curious, not judgmental.', -1, -1], ['Be a goldfish.', -1, 1], ['Football is life!', 1, -1], ['Biscuits with the boss.', 1, 1]].forEach(([line, sx, sz]) => {
    g.save();
    g.translate((RUG_X + sx * 14.6) * u, (RUG_Z + sz * 11) * u);
    g.rotate(-sx * Math.PI / 2);
    g.fillStyle = RUG_BLUE; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `600 ${Math.round(.62 * u)}px Figtree, sans-serif`;
    if ('letterSpacing' in g) g.letterSpacing = `${Math.round(.03 * u)}px`;
    g.fillText(line, 0, 0);
    g.fillStyle = RUG_RED; g.fillRect(-.5 * u, .52 * u, u, .09 * u);
    g.restore();
  });
  // abrash: soft bands across the weave where a new batch of dyed wool began
  for (let k = 0; k < 9; k++) { const x = r() * W, w = (40 + r() * 140); g.fillStyle = `rgba(${r() < .5 ? '90,60,30' : '255,250,235'},${.025 + r() * .04})`; g.fillRect(x, 0, w, H); }
  // the weave: fine rows of warp and weft
  for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(0,0,0,${.03 + r() * .03})`; g.fillRect(0, y, W, 1); }
  for (let x = 0; x < W; x += 4) { g.fillStyle = `rgba(255,255,255,${.015 + r() * .02})`; g.fillRect(x, 0, 1, H); }
  grain(g, W, H, 26, 11);
};
drawRug(rugCanvas);
const rugTex = tex(rugCanvas);
// the pile: a fine tiling noise the light catches, so the rug reads as wool and not paint
const pile = (() => { const [c, g] = sheet(256, 256); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); grain(g, 256, 256, 120, 5); return c; })();
const wool = new THREE.MeshStandardMaterial({ map: rugTex, bumpMap: tex(pile, 40, 33, false), bumpScale: .9, roughness: .95 });
const woolEdge = new THREE.MeshStandardMaterial({ color: RUG_RED, roughness: 1 });
const rug = new THREE.Mesh(box(RUG_X * 2, RUG_T, RUG_Z * 2), [woolEdge, woolEdge, wool, woolEdge, woolEdge, woolEdge]);
rug.position.y = FLOOR_Y + RUG_T / 2;
rug.receiveShadow = true;
scene.add(rug);
// the fringe on the two short ends: knotted cotton strands lying loose on the floor
const fringe = (() => {
  const [c, g] = sheet(1024, 64), r = seeded(3);
  for (let x = 2; x < 1024; x += 5) {
    const len = 48 + r() * 14, sway = (r() - .5) * 6;
    g.strokeStyle = `rgb(${236 - r() * 20},${226 - r() * 20},${206 - r() * 20})`; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + sway * .5, len / 2, x + sway, len); g.stroke();
  }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .4, roughness: 1, side: THREE.DoubleSide });
})();
for (const s of [-1, 1]) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(RUG_Z * 2 - .4, 1.4).rotateX(-Math.PI / 2).rotateY(s * Math.PI / 2), fringe);
  f.position.set(s * (RUG_X + .7), FLOOR_Y + .015, 0);
  f.receiveShadow = true;
  scene.add(f);
}

// contact shadows: soft dark where the bricks press into the pile, and where the rug's edge meets the floor
const contact = (draw, w, h, y, opacity) => {
  // an alpha map reads the green channel: black is clear, white is shadow. The shape is drawn off the canvas and only its blurred shadow lands on it, which works in every browser.
  const [c, g] = sheet(512, Math.round(512 * h / w));
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.shadowColor = '#fff'; g.shadowBlur = 22; g.shadowOffsetX = 4000; g.translate(-4000, 0); g.fillStyle = '#fff';
  draw(g, c.width / w);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ alphaMap: tex(c, 1, 1, false), transparent: true, opacity, depthWrite: false, color: '#1a1208' }));
  m.position.y = y;
  m.renderOrder = -1;
  scene.add(m);
};
contact((g, k) => { g.translate(256, 256 * RUG_Z / RUG_X); g.beginPath(); sea.pts.forEach(([x, z]) => g.lineTo(x * k * 1.01, z * k * 1.01)); g.fill(); }, RUG_X * 2, RUG_Z * 2, FLOOR_Y + RUG_T + .004, .55);
contact((g, k) => g.fillRect(1.2 * k, 1.2 * k, (RUG_X * 2 + .4) * k, (RUG_Z * 2 + .4) * k), RUG_X * 2 + 2.8, RUG_Z * 2 + 2.8, FLOOR_Y + .003, .45);

// ---------- a swept profile: rails, ballast, platforms and the Hot Wheels track are all one cross-section pulled along a path ----------
const sweep = (frames, profile, closed) => {
  const P = profile.length, F = frames.length, pos = [], uv = [], idx = [];
  frames.forEach(({ p, s, n }, i) => profile.forEach(([x, y], j) => {
    pos.push(p.x + s.x * x + n.x * y, p.y + s.y * x + n.y * y, p.z + s.z * x + n.z * y);
    uv.push(i * .15, j / P);
  }));
  const segs = closed ? F : F - 1;
  for (let i = 0; i < segs; i++) for (let j = 0; j < P; j++) {
    const i2 = (i + 1) % F, j2 = (j + 1) % P;
    idx.push(i * P + j, i * P + j2, i2 * P + j2, i * P + j, i2 * P + j2, i2 * P + j);
  }
  if (!closed) for (const i of [0, F - 1]) for (let j = 1; j < P - 1; j++) idx.push(i * P, i * P + j, i * P + j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const sided = (color) => paper(color, { side: THREE.DoubleSide });

// ---------- the line: one closed loop round the island ----------
const loopPts = Array.from({ length: 16 }, (_, i) => {
  const t = (i / 16) * Math.PI * 2, f = 1 + .07 * Math.sin(3 * t + .8) + .04 * Math.sin(2 * t + 2.1);
  return V(Math.cos(t) * 8.4 * f, TOP, Math.sin(t) * 6.1 * f);
});
const curve = new THREE.CatmullRomCurve3(loopPts, true, 'centripetal');
const LEN = curve.getLength();
const UP = V(0, 1, 0);
const frameAt = (u) => {
  const p = curve.getPointAt(((u % 1) + 1) % 1), t = curve.getTangentAt(((u % 1) + 1) % 1);
  return { p, t, s: V(-t.z, 0, t.x).normalize(), n: UP };
};
const trackFrames = Array.from({ length: 360 }, (_, i) => frameAt(i / 360));
const BAL = .1, SLP = .05, RAIL = .07, RAIL_TOP = TOP + BAL + SLP + RAIL;
add(scene, sweep(trackFrames, [[-.62, 0], [.62, 0], [.48, BAL], [-.48, BAL]], true), sided('#8a7e6a'));
for (const x of [-.3, .3]) add(scene, sweep(trackFrames, [[x - .035, 0], [x + .035, 0], [x + .035, RAIL], [x - .035, RAIL]].map(([a, b]) => [a, b + BAL + SLP]), true), paper('#c3c7cb', { side: THREE.DoubleSide, metalness: .5, roughness: .35 }));
{
  const n = Math.floor(LEN / .36), geo = box(.86, SLP, .14), sl = new THREE.InstancedMesh(geo, paper('#595d60'), n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const { p, t } = frameAt(i / n);
    o.position.set(p.x, TOP + BAL + SLP / 2, p.z);
    o.rotation.set(0, Math.atan2(t.x, t.z), 0);
    o.updateMatrix();
    sl.setMatrixAt(i, o.matrix);
  }
  sl.castShadow = sl.receiveShadow = true;
  scene.add(sl);
}
// inside the loop: the track's own outline, as a blob test in polar terms around the island's middle
const curveInside = (x, z) => {
  const a = Math.atan2(z, x);
  let best = trackFrames[0].p, bd = 9;
  for (const { p } of trackFrames) { const d = Math.abs(((Math.atan2(p.z, p.x) - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (d < bd) { bd = d; best = p; } }
  return Math.hypot(x, z) < Math.hypot(best.x, best.z);
};
const nearTrack = (x, z, d) => trackFrames.some(({ p }) => Math.hypot(p.x - x, p.z - z) < d);

studs(cells.sea, 0, '#0a5fc4');
studs(cells.sand, BR, '#e4cd9e');
studs(cells.grass.filter(([x, z]) => !nearTrack(x, z, 1.45)), TOP, '#4b9f4a');

// ---------- stations: one per section of the page ----------
const LINE = '#e2558a';
const STOPS = [['hello', 'Hello'], ['about-me', 'About me'], ['experience', 'Experience'], ['notes', 'Notes'], ['education', 'Education']];
const names = STOPS.map(([, n]) => n);
const STN_U = [.04, .24, .44, .64, .84];
const signs = [];
const drawSign = (c, name) => {
  const g = c.getContext('2d'), W = c.width, H = c.height;
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H);
  g.lineWidth = 16; g.strokeStyle = LINE; g.fillStyle = '#fffaf0';
  g.beginPath(); g.arc(104, H / 2, 44, 0, Math.PI * 2); g.fill(); g.stroke();
  let size = 92;
  g.font = `600 ${size}px Figtree, sans-serif`;
  while (g.measureText(name).width > W - 210 && size > 40) g.font = `600 ${(size -= 4)}px Figtree, sans-serif`;
  g.fillStyle = '#23211e'; g.textBaseline = 'middle';
  g.fillText(name, 180, H / 2 + size * .04);
};
const props = []; // keep-out circles for trees and houses
const stations = STN_U.map((u, i) => {
  const f = frameAt(u), inward = f.s.dot(f.p) < 0 ? 1 : -1;
  // the platform follows the curve of the track, so it is swept along it rather than set down as a block
  const half = 2.7 / LEN, pf = Array.from({ length: 24 }, (_, k) => frameAt(u - half + (k / 23) * half * 2));
  add(scene, sweep(pf, [[.52, 0], [1.34, 0], [1.34, .36], [.52, .36]].map(([x, y]) => [x * inward, y]), false), sided('#a0a5a9'));
  add(scene, sweep(pf, [[.5, .36], [.6, .36], [.6, .38], [.5, .38]].map(([x, y]) => [x * inward, y]), false), sided(LINE));
  // canopy and sign, set square to the track at the platform's middle and facing out, towards the camera
  const g = new THREE.Group(), c = f.p.clone().addScaledVector(f.s, .93 * inward);
  g.position.set(c.x, TOP + .36, c.z);
  g.lookAt(c.x - f.s.x * inward, TOP + .36, c.z - f.s.z * inward);
  scene.add(g);
  for (const x of [-1.5, 1.5]) add(g, new THREE.CylinderGeometry(.06, .06, 1.24, 10), round('#f4f4f4'), x, .62, -.22);
  add(g, box(11 * P, PL, 3 * P), paper(LINE), 0, 1.27, 0);
  studTop(g, 11, 3, 1.27 + PL / 2, LINE);
  const can = document.createElement('canvas');
  can.width = 640; can.height = 200;
  drawSign(can, names[i] || '');
  const tex = new THREE.CanvasTexture(can);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  signs.push([can, tex, names[i] || '']);
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: .9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .18 });
  const edge = paper('#f4f4f4');
  add(g, box(1.72, .54, .05), [edge, edge, edge, edge, face, edge], 0, .9, .36);
  // the thing that belongs to this stop stands behind it, further into the island
  const hold = new THREE.Group();
  hold.position.set(0, 0, -2.55);
  g.add(hold);
  const w = hold.getWorldPosition(V());
  props.push([w.x, w.z, 2.3], [c.x, c.z, 2.9]);
  return { u, g, hold };
});

// ---------- the things I collect and ride, in paper, one beside each stop ----------
// Hello: a stack of 2×4 LEGO bricks, studs up
{
  const P = .62, H = P * 1.2, cols = ['#f0b400', '#e3342f', '#2f6fe0'];
  cols.forEach((col, k) => {
    const b = new THREE.Group();
    b.position.y = -.36 + k * H;
    b.rotation.y = k === 1 ? Math.PI / 2 + .08 : -.06 * k;
    stations[0].hold.add(b);
    add(b, box(P * 4, H, P * 2), paper(col), 0, H / 2, 0);
    if (k === cols.length - 1 || k === 1) for (let x = 0; x < 4; x++) for (let z = 0; z < 2; z++)
      add(b, new THREE.CylinderGeometry(P * .3, P * .3, P * .28, 14), paper(col), (x - 1.5) * P, H + P * .14, (z - .5) * P);
  });
}
// About me: a Hot Wheels loop, an orange channel with a round-roofed beetle running it
const beetle = { car: null, frames: null, at: null, len: 0, t: 0 };
{
  const R = 1.05, run = 1.7, drift = .72, pts = [];
  for (let k = 0; k <= 10; k++) pts.push([V(-run - R * .2 + (k / 10) * (run + R * .2), 0, 0), 0]);
  for (let k = 1; k <= 64; k++) { const a = -Math.PI / 2 + (k / 64) * Math.PI * 2; pts.push([V(R * Math.cos(a), R + R * Math.sin(a), (k / 64) * drift), 1]); }
  for (let k = 1; k <= 10; k++) pts.push([V((k / 10) * (run + R * .2), 0, drift), 0]);
  const s = V(0, 0, 1), frames = pts.map(([p], i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)][0].clone().sub(pts[Math.max(i - 1, 0)][0]).normalize();
    return { p, s, n: s.clone().cross(t).normalize() };
  });
  const hw = new THREE.Group();
  hw.position.set(0, -.36 + .02, -drift / 2);
  stations[1].hold.add(hw);
  add(hw, sweep(frames, [[-.3, 0], [.3, 0], [.3, .12], [.25, .12], [.25, .035], [-.25, .035], [-.25, .12], [-.3, .12]], false), sided('#ff7d1f'));
  add(hw, box(.5, .1, 1.5), paper('#3a3835'), 0, .05, drift / 2);
  // built facing +z with its wheels on y = 0: a rounded cabin, a rounded bonnet and boot, round wings over the wheels
  const car = new THREE.Group(), C = '#2bb5c8';
  hw.add(car);
  add(car, box(.26, .07, .46), round('#1b2a34'), 0, .075, 0);
  add(car, new THREE.SphereGeometry(.17, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(.95, .95, 1.3), round(C), 0, .12, -.01);
  add(car, new THREE.SphereGeometry(.13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.08, .62, 1.05), round(C), 0, .11, .13);
  add(car, new THREE.SphereGeometry(.13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.08, .62, 1.05), round(C), 0, .11, -.15);
  add(car, new THREE.SphereGeometry(.16, 20, 10, 0, Math.PI * 2, .35, .5).scale(.97, .95, 1.32), round('#1b2a34'), 0, .118, -.01);
  for (const [x, z] of [[-.125, .15], [.125, .15], [-.125, -.16], [.125, -.16]]) {
    add(car, new THREE.SphereGeometry(.07, 14, 8), round(C), x, .1, z);
    add(car, new THREE.CylinderGeometry(.055, .055, .05, 14).rotateZ(Math.PI / 2), round('#1b1b1b'), x * 1.08, .055, z);
  }
  for (const x of [-.07, .07]) add(car, new THREE.SphereGeometry(.022, 10, 8), glow('#fff3b0', .9), x, .12, .26);
  const at = [0];
  for (let i = 1; i < frames.length; i++) at.push(at[i - 1] + frames[i].p.distanceTo(frames[i - 1].p));
  Object.assign(beetle, { car, frames, at, len: at[at.length - 1] });
}
// where the beetle is d along the track: on the floor of the channel, wheels down towards the track, nose along it
const mB = new THREE.Matrix4(), bx = V(), by = V(), bz = V();
const placeBeetle = (d) => {
  const { frames, at, car } = beetle;
  let i = 1;
  while (i < at.length - 1 && at[i] < d) i++;
  const f = Math.max(0, Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1))), A = frames[i - 1], B = frames[i];
  bz.copy(B.p).sub(A.p).normalize();
  by.copy(A.n).lerp(B.n, f).normalize();
  bx.crossVectors(by, bz).normalize();
  by.crossVectors(bz, bx);
  mB.makeBasis(bx, by, bz);
  car.quaternion.setFromRotationMatrix(mB);
  car.position.copy(A.p).lerp(B.p, f).addScaledVector(by, .035);
};
placeBeetle(.4);
// its run: launched at V0, slowed by the climb (v² = V0² − 2gh), then rolling out along the exit to a stop
const V0 = 3.4, G = 2.2, START = .4;
const heightAt = (d) => {
  const { at, frames } = beetle;
  let i = 1;
  while (i < at.length - 1 && at[i] < d) i++;
  const f = Math.max(0, Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1)));
  return frames[i - 1].p.y + (frames[i].p.y - frames[i - 1].p.y) * f;
};
const ride = { phase: 'wait', t: 0, d: START };
const runBeetle = (dt) => {
  const { len, at, car } = beetle, out = at[74], stop = len - .4;
  ride.t += dt;
  if (ride.phase === 'wait') { car.scale.setScalar(Math.min(1, ride.t / .2)); if (ride.t > .8) Object.assign(ride, { phase: 'go', t: 0 }); }
  else if (ride.phase === 'go') {
    const v = ride.d < out ? Math.sqrt(Math.max(.3, V0 * V0 - 2 * G * heightAt(ride.d))) : V0 * Math.sqrt(Math.max(0, (stop - ride.d) / (stop - out))) + .04;
    ride.d = Math.min(stop, ride.d + v * dt);
    if (ride.d >= stop) Object.assign(ride, { phase: 'rest', t: 0 });
  } else if (ride.phase === 'rest') {
    car.scale.setScalar(Math.max(0, 1 - Math.max(0, ride.t - .7) / .2));
    if (ride.t > .9) Object.assign(ride, { phase: 'wait', t: 0, d: START });
  }
  placeBeetle(ride.d);
};
// Experience: office towers, lit floor by floor
const windows = (cols, rows) => {
  const c = document.createElement('canvas'), cw = 24, ch = 26;
  c.width = cols * cw; c.height = rows * ch;
  const g = c.getContext('2d'), r = seeded(cols * 31 + rows);
  g.fillStyle = '#f6f0e4'; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    g.fillStyle = r() < .3 ? '#ffd77a' : '#7f97d9';
    g.fillRect(x * cw + 5, y * ch + 6, cw - 10, ch - 12);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
[[.35, -.4, 1.1, 2.4], [1.55, .35, .95, 1.6]].forEach(([x, z, w, h]) => {
  const side = new THREE.MeshStandardMaterial({ map: windows(4, Math.round(h / .3)), roughness: .9, flatShading: true });
  const top = paper('#d9d2c4');
  add(stations[2].hold, box(w, h, w), [side, side, top, top, side, side], x, -.36 + h / 2, z);
  add(stations[2].hold, box(w * .5, .22, w * .5), paper('#c7bfb0'), x, -.36 + h + .11, z);
});
// the tallest building is a nod to Bond: stepped terraces of cream stone and bands of dark green glass, after the MI6 building at Vauxhall Cross
const MI6_FACE = (() => {
  const b = stations[2].hold, cream = paper('#e8dcc0'), glass = paper('#1f4d42', { roughness: .12, metalness: .35 }), x0 = -1.25;
  let y = -.36;
  // each terrace: a glass storey set into a stone frame, under a stone parapet; each one smaller and set back towards the river side
  [[1.8, 1.4, .72, 0], [1.5, 1.2, .68, -.08], [1.22, 1, .64, -.14], [1.12, .8, .58, -.2], [.8, .6, .5, -.24]].forEach(([w, d, h, dz]) => {
    add(b, box(w, h * .62, d), glass, x0, y + h * .31, dz);
    for (const sx of [-1, 1]) add(b, box(w * .14, h * .62, d + .02), cream, x0 + sx * w * .43, y + h * .31, dz);
    add(b, box(w * .2, h * .62, d * .9), cream, x0, y + h * .31, dz);
    add(b, box(w + .04, h * .38, d + .04), cream, x0, y + h * .81, dz);
    y += h;
  });
  // the river front: a flat stone face up the middle of the lower four terraces; the signal lands high on it, just under the top terrace
  add(b, box(1.1, 2.62, .7), cream, x0, -.36 + 1.31, .37);
  return [x0, -.36 + 2.06, .722];
})();
// on the grass in front of the MI6 building, a searchlight in the manner of a certain caped crusader's signal: it throws the Aurasell mark onto the building's stone front
{
  const b = stations[2].hold, [fx, fy, fz] = MI6_FACE;
  const at = V(fx, -.36, fz + 1.3), lens = V(fx, -.36 + .3, fz + 1.3), face = V(fx, fy, fz);
  const dir = face.clone().sub(lens).normalize(), L = face.distanceTo(lens);
  // the lamp: a round base and a drum tipped up at the building, with a lens that glows
  add(b, new THREE.CylinderGeometry(.13, .16, .1, 20), round('#5d6166'), at.x, at.y + .05, at.z);
  const drum = new THREE.Group();
  drum.position.copy(lens).addScaledVector(dir, -.12);
  drum.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  b.add(drum);
  add(drum, new THREE.CylinderGeometry(.14, .12, .24, 20), round('#3f4347'));
  add(drum, new THREE.CylinderGeometry(.12, .12, .02, 20), glow('#fff1b8', 1.3), 0, .13, 0).castShadow = false;
  // the beam: a faint cone of light from the lens to the wall, brightest at the lens
  const fade = (() => { const [c, g] = sheet(4, 128), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#111'); gr.addColorStop(1, '#9a9a9a'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); return tex(c, 1, 1, false); })();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.55, .11, L - .14, 32, 1, true).translate(0, (L - .14) / 2, 0),
    new THREE.MeshBasicMaterial({ color: '#ffe9a8', alphaMap: fade, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.copy(lens);
  beam.quaternion.copy(drum.quaternion);
  b.add(beam);
  // the signal on the stone: a warm disc of light with the Aurasell mark held out of it, large, in deep purple
  const sig = (() => {
    const [c, g] = sheet(512, 512), gr = g.createRadialGradient(256, 256, 0, 256, 256, 250);
    gr.addColorStop(0, 'rgba(255,246,206,1)'); gr.addColorStop(.78, 'rgba(255,232,150,.96)'); gr.addColorStop(.92, 'rgba(255,222,128,.5)'); gr.addColorStop(1, 'rgba(255,214,110,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(256, 256); g.scale(8.6, 8.6); g.translate(-20.24, -20);
    g.shadowColor = 'rgba(52,26,130,.7)'; g.shadowBlur = 4; g.fillStyle = '#4a27b8';
    for (const d of ['m23.368 39.181-1.87-9.309 1.87-19.697L25.24 32.84zm11.229-9.356-1.872-9.31L34.597.819l1.871 22.666zm-5.614 4.678-1.872-9.309 1.872-19.697 1.87 22.665z',
      'm17.1 39.181 1.87-9.309-1.87-19.697-1.872 22.665zM5.871 29.825l1.872-9.31L5.87.819 4 23.484z',
      'm11.485 34.503 1.872-9.309-1.872-19.697-1.871 22.665z']) g.fill(new Path2D(d));
    g.restore();
    return tex(c);
  })();
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), new THREE.MeshBasicMaterial({ map: sig, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  spot.position.set(fx, fy, fz + .004);
  b.add(spot);
}
// Notes: a kraft pinboard with three sticky notes, in the colours of the notes on the page
{
  const b = stations[3].hold;
  for (const x of [-1.05, 1.05]) add(b, box(.08, 1.9, .08), paper('#8b6a4b'), x, -.36 + .95, 0);
  add(b, box(2.5, 1.5, .1), paper('#c9a36e'), 0, -.36 + 1.25, 0);
  [['#ffe46e', -.72, .08], ['#ffc7cf', 0, -.06], ['#c4e2ff', .72, .05]].forEach(([c, x, r]) => {
    add(b, box(.56, .56, .02), paper(c), x, -.36 + 1.28, .07).rotation.z = r;
  });
}
// Education: a stack of books with a mortarboard on top
{
  const b = stations[4].hold;
  let y = -.36;
  [['#2f6fe0', 1.9, .34], ['#e2558a', 1.7, .28], ['#f0b400', 1.8, .32], ['#5fae6b', 1.55, .26]].forEach(([c, w, h], k) => {
    const bk = new THREE.Group();
    bk.position.y = y + h / 2;
    bk.rotation.y = [0, .14, -.1, .2][k];
    b.add(bk);
    add(bk, box(w, h, 1.25), paper(c));
    add(bk, box(w - .12, h - .08, 1.27), paper('#fbf6ea'), .07, 0, 0);
    y += h;
  });
  const cap = new THREE.Group();
  cap.position.y = y;
  cap.rotation.y = .5;
  b.add(cap);
  add(cap, new THREE.CylinderGeometry(.3, .34, .2, 16), paper('#23211e'), 0, .1, 0);
  add(cap, box(.95, .05, .95), paper('#23211e'), 0, .22, 0);
  add(cap, box(.04, .32, .04), paper('#f0b400'), .44, .06, .44);
}

// ---------- a tennis court on the lawn, where two players keep a rally going ----------
// The court is laid first so the trees and houses grow around it. It takes the open patch of meadow nearest a stop that
// it fits on whole, clear of the track, the stops and their props, turned whichever way fits.
const CW = 3, CD = 1.7; // the court with its run-off, in units: about nine studs by five
const court = (() => {
  const spots = [];
  for (let z = -9.5; z <= 9.5; z += .25) for (let x = -12; x <= 12; x += .25) {
    let d = 1e9, at = 0;
    stations.forEach(({ g }, i) => { const e = Math.hypot(x - g.position.x, z - g.position.z); if (e < d) { d = e; at = i; } });
    spots.push([x, z, d, at]);
  }
  spots.sort((a, b) => a[2] - b[2]);
  for (const [x, z, , stop] of spots) for (const a of [0, Math.PI / 4, Math.PI / 2, -Math.PI / 4]) {
    const ca = Math.cos(a), sa = Math.sin(a);
    let ok = true;
    for (let i = -1; i <= 1 && ok; i += .25) for (let j = -1; j <= 1 && ok; j += .5) {
      const lx = i * (CW / 2 + .05), lz = j * (CD / 2 + .05), px = x + lx * ca + lz * sa, pz = z - lx * sa + lz * ca;
      if (!land.inside(px, pz, .95) || props.some(([qx, qz, qr]) => Math.hypot(qx - px, qz - pz) < qr) || nearTrack(px, pz, 1)) ok = false;
    }
    if (ok) return { x, z, a, stop };
  }
  return null;
})();
const rally = { t: 0, players: [], ball: null };
if (court) {
  // keep trees, houses and flowers off it
  for (let i = -1; i <= 1; i += .5) props.push([court.x + Math.cos(court.a) * i * CW / 2, court.z - Math.sin(court.a) * i * CW / 2, 1.25]);
  const c = new THREE.Group();
  c.position.set(court.x, TOP + P * .21, court.z);
  c.rotation.y = court.a;
  scene.add(c);
  // smooth tiles: a clay court, terracotta from the run-off to the lines, with white lines
  const tile = (w, d, color, y = 0, x = 0, z = 0) => { const m = add(c, box(w, PL * .5, d), paper(color), x, PL * .25 + y, z); m.castShadow = false; return m; };
  tile(CW, CD, '#b8562e');
  const L = 2.36, Wd = 1.08, Ws = .82, SV = .64; // court length, doubles width, singles width, net to service line
  tile(L, Wd, '#c4623a', .004);
  const line = (w, d, x = 0, z = 0) => tile(w, d, '#f6f6f2', .008, x, z);
  for (const s of [-1, 1]) {
    line(.03, Wd + .03, s * L / 2, 0);              // baselines
    line(L, .03, 0, s * Wd / 2);                   // doubles sidelines
    line(L, .025, 0, s * Ws / 2);                  // singles sidelines
    line(.025, Ws, s * SV, 0);                     // service lines
    line(.06, .025, s * (L / 2 - .03), 0);         // centre marks
  }
  line(SV * 2, .025, 0, 0);                        // centre service line
  // the net: two posts, a dark mesh and a white tape along the top
  for (const s of [-1, 1]) add(c, new THREE.CylinderGeometry(.025, .025, .22, 8), round('#2b2e31'), 0, .11, s * (Wd / 2 + .1));
  const net = add(c, box(.012, .14, Wd + .2), new THREE.MeshStandardMaterial({ color: '#1d2023', transparent: true, opacity: .72, roughness: .9 }), 0, .09, 0);
  net.castShadow = false;
  add(c, box(.02, .02, Wd + .2), paper('#f6f6f2'), 0, .165, 0);
  // two players in bricks, one at each baseline, both right-handed: you in white with a white headband, the way
  // Federer plays, and your girlfriend in a pink top and a white tennis skirt, with her hair in a ponytail
  const player = ({ shirt, legs, hair, side, band, skirt }) => {
    const p = new THREE.Group(), arm = new THREE.Group();
    p.position.set(side * (L / 2 + .12), PL * .5, side * -.15);
    p.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; // facing the net
    c.add(p);
    for (const lx of [-.045, .045]) add(p, box(.07, .2, .08), paper(legs), lx, .1, 0);
    if (skirt) add(p, new THREE.CylinderGeometry(.1, .13, .1, 14), round(skirt), 0, .17, 0);
    add(p, box(.2, .2, .11), paper(shirt), 0, .3, 0);
    add(p, new THREE.CylinderGeometry(.065, .065, .12, 14), round('#f2cd37'), 0, .47, 0);
    // hair: a cap over the top and back of the head
    add(p, new THREE.CylinderGeometry(.07, .07, .045, 16), round(hair), 0, .54, -.003);
    add(p, box(.14, .09, .035), paper(hair), 0, .49, -.052);
    if (band) add(p, new THREE.CylinderGeometry(.071, .071, .024, 16), round('#f6f6f2'), 0, .505, 0);
    else {
      // a ponytail, tied high and falling down her back
      const tail = add(p, new THREE.CylinderGeometry(.026, .014, .15, 10), round(hair), 0, .47, -.1);
      tail.rotation.x = -.35;
    }
    // facing the net, a player's right hand is on their -x side: the racket goes there, the free arm on the other
    add(p, box(.05, .17, .05), paper(shirt), .125, .3, 0).rotation.z = .15;
    arm.position.set(-.125, .38, 0);
    p.add(arm);
    add(arm, box(.05, .17, .05), paper(shirt), 0, -.08, 0);
    const racket = new THREE.Group();
    racket.position.set(0, -.17, .04);
    arm.add(racket);
    add(racket, new THREE.CylinderGeometry(.012, .012, .12, 8), round('#2b2e31'), 0, 0, .06).rotation.x = Math.PI / 2;
    add(racket, new THREE.TorusGeometry(.055, .01, 8, 20), round('#c91a09'), 0, 0, .17).rotation.x = Math.PI / 2;
    const strings = add(racket, new THREE.CircleGeometry(.052, 20), new THREE.MeshStandardMaterial({ color: '#f6f6f2', transparent: true, opacity: .45, side: THREE.DoubleSide }), 0, 0, .17);
    strings.rotation.x = -Math.PI / 2; strings.castShadow = false;
    rally.players.push({ p, arm, side });
  };
  player({ shirt: '#f4f4f4', legs: '#f4f4f4', hair: '#231d19', side: -1, band: true });
  player({ shirt: '#e2558a', legs: '#f2cd37', hair: '#5a3a22', side: 1, skirt: '#f4f4f4' });
  rally.ball = add(c, new THREE.SphereGeometry(.035, 12, 10), round('#d9f04a'), 0, .3, 0);
}
// the rally: the ball flies from racket to racket over the net in an arc, bounces once on the far side, and each player
// steps into the shot and swings as it arrives. One crossing takes a second; it runs only while the train is near the court's stop.
const runRally = (dt) => {
  if (!court) return;
  rally.t += dt;
  const T = 1.05, n = Math.floor(rally.t / T), f = (rally.t % T) / T, from = n % 2 ? 1 : -1, to = -from;
  const x0 = from * (2.36 / 2 + .05), x1 = to * (2.36 / 2 + .05), zs = [-.15, .2, -.04, .25], z0 = zs[n % 4] * from, z1 = zs[(n + 1) % 4] * to;
  // a shot clears the net, lands three quarters of the way across, then bounces up into the other racket
  const x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
  let y;
  if (f < .74) { const u = f / .74; y = .32 + (0 - .32) * u + .42 * 4 * u * (1 - u) * .7; }
  else { const u = (f - .74) / .26; y = .32 * Math.sin(u * Math.PI / 2) + .05 * 4 * u * (1 - u); }
  rally.ball.position.set(x, Math.max(.035, y), z);
  rally.players.forEach(({ p, arm, side }) => {
    // the player receiving watches and drifts towards where the ball will be; each swing peaks as the ball reaches them
    const mine = side === to;
    if (mine) p.position.z += (z1 - p.position.z) * Math.min(1, dt * 3);
    const swing = mine ? Math.max(0, Math.sin(Math.min(1, (f - .7) / .3) * Math.PI)) : Math.max(0, 1 - f * 4);
    arm.rotation.x = -.4 - swing * 1.3;
    arm.rotation.z = -swing * .5;
  });
};

// ---------- trees and houses fill the rest of the meadow, clear of the track and the stops ----------
{
  const r = seeded(2024), spots = [];
  const free = (x, z, d) => land.inside(x, z, .86) && !nearTrack(x, z, d) &&
    props.every(([px, pz, pr]) => Math.hypot(px - x, pz - z) > pr) && spots.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > .95);
  const greens = ['#237841', '#4b9f4a', '#58ab41', '#2d8a44'];
  const cone1 = new THREE.ConeGeometry(.55, .95, 7), cone2 = new THREE.ConeGeometry(.4, .75, 7), trunk = new THREE.CylinderGeometry(.08, .1, .34, 6);
  for (let n = 0, tries = 0; n < 52 && tries < 3000; tries++) {
    const x = (r() * 2 - 1) * 12, z = (r() * 2 - 1) * 9.5;
    if (!free(x, z, 1.2)) continue;
    const out = !curveInside(x, z);
    if (out && nearTrack(x, z, 2.6)) continue;
    spots.push([x, z]); n++;
    const t = new THREE.Group(), k = out ? .55 + r() * .25 : .75 + r() * .55, col = greens[Math.floor(r() * greens.length)];
    t.position.set(x, TOP, z); t.scale.setScalar(k); t.rotation.y = r() * 6;
    scene.add(t);
    add(t, trunk, round('#7c503a'), 0, .17, 0);
    add(t, cone1, paper(col), 0, .78, 0);
    add(t, cone2, paper(col), 0, 1.25, 0);
    add(t, studGeo, round(col), 0, 1.66, 0);
  }
  const walls = ['#f4f4f4', '#f2e8c9'], roofs = ['#c91a09', '#0a5fc4', '#f2cd37'];
  const tri = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, .42)]);
  const roofGeo = new THREE.ExtrudeGeometry(tri, { depth: .86, bevelEnabled: false });
  roofGeo.translate(0, 0, -.43);
  for (let n = 0, tries = 0; n < 11 && tries < 3000; tries++) {
    const x = (r() * 2 - 1) * 12, z = (r() * 2 - 1) * 9.5;
    if (!free(x, z, 1.4)) continue;
    spots.push([x, z]); n++;
    const h = new THREE.Group();
    h.position.set(x, TOP, z); h.rotation.y = r() * 3;
    scene.add(h);
    add(h, box(4 * P, .56, 3 * P), paper(walls[n % 2]), 0, .28, 0);
    add(h, roofGeo, paper(roofs[n % 3]), 0, .56, 0);
    add(h, box(.16, .28, .02), glow('#9fd3ff', .15), .18, .2, P * 1.5 + .01);
  }
}

{
  const r = seeded(77), cols = ['#c91a09', '#f2cd37', '#f4f4f4', '#e2558a'], fl = new THREE.CylinderGeometry(P * .4, P * .4, PL, 12);
  const spots = cells.grass.filter(([x, z]) => !nearTrack(x, z, 1.6) && props.every(([px, pz, pr]) => Math.hypot(px - x, pz - z) > pr) && r() < .035);
  spots.forEach(([x, z], i) => { const f = add(scene, fl, round(cols[i % cols.length]), x, TOP + P * .21 + PL / 2, z); f.castShadow = false; });
}

// ---------- the train: a bullet train in bricks; long low noses at both ends, white with a blue stripe ----------
const CAR = 5 * P, GAP = .1, CARS = 3, SPAN = (CAR + GAP) / LEN;
const WHITE = '#f4f4f4', STRIPE = '#0a5fc4', NOSE = .9, H0 = .14, H1 = .64;
// the nose: a side profile swept across the car's width, then narrowed towards the tip like a duck's bill
const noseGeo = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(0, H0 - .08);
  sh.lineTo(NOSE * .6, H0 - .06);
  sh.quadraticCurveTo(NOSE, H0 - .04, NOSE * .98, H0 + .06);
  sh.bezierCurveTo(NOSE * .8, H0 + .2, NOSE * .45, H1 - .02, 0, H1);
  sh.lineTo(0, H0 - .08);
  const d = .66, g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 14 }), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const f = pos.getX(i), y = pos.getY(i), x = d / 2 - pos.getZ(i); // mirrored as well as turned, so its faces still point out
    pos.setXYZ(i, x * (1 - .42 * Math.pow(f / NOSE, 1.6)), y, f);
  }
  g.computeVertexNormals();
  return g;
})();
const cars = Array.from({ length: CARS }, (_, i) => {
  const c = new THREE.Group(), body = new THREE.Group();
  c.add(body);
  scene.add(c);
  const end = i === 0 || i === CARS - 1, len = end ? CAR - NOSE : CAR, mid = end ? (i === 0 ? -NOSE / 2 : NOSE / 2) : 0;
  add(body, box(.56, H0, CAR - .2), paper('#a0a5a9'), 0, H0 / 2, 0);
  add(body, box(.66, H1 - H0, len), paper(WHITE), 0, (H0 + H1) / 2, mid);
  add(body, box(.67, .07, len), paper(STRIPE), 0, .25, mid);
  add(body, box(.67, .025, len), paper(STRIPE), 0, .34, mid);
  add(body, box(.672, .11, len - .2), glow('#2b3a55', .25), 0, .45, mid);
  studTop(body, 2, end ? 2 : 5, H1, WHITE, 0, mid);
  if (end) {
    const nose = add(body, noseGeo, round(WHITE), 0, 0, 0);
    const dir = i === 0 ? 1 : -1;
    nose.position.z = dir * (CAR / 2 - NOSE);
    if (dir < 0) nose.rotation.y = Math.PI;
    // the windscreen, and lamps low on the nose: white at the front, red at the back
    const ws = add(body, box(.36, .02, .3), paper('#1b2a34'), 0, .52, dir * (CAR / 2 - NOSE + .2));
    ws.rotation.x = dir * .5;
    for (const x of [-.13, .13]) add(body, box(.07, .04, .05), glow(i === 0 ? '#fff3b0' : '#ff6b6b', 1.1), x, H0 + .05, dir * (CAR / 2 - .2));
  }
  return c;
});
const placeTrain = (uc) => {
  cars.forEach((c, i) => {
    const u = uc + (1 - i) * SPAN, a = curve.getPointAt(((u + (CAR / 2 - .1) / LEN) % 1 + 1) % 1), b = curve.getPointAt(((u - (CAR / 2 - .1) / LEN) % 1 + 1) % 1);
    c.position.set((a.x + b.x) / 2, RAIL_TOP, (a.z + b.z) / 2);
    c.lookAt(a.x, RAIL_TOP, a.z);
  });
};

// ---------- light: a lamp-lit room ----------
// Warm light from the ceiling and warm bounce off the oak boards fill every shadow; a soft overhead lamp pools on the rug;
// two table lamps at the room's sides glow and fall off across the floor; the key light, from the top left, casts the shadows.
scene.add(new THREE.HemisphereLight('#ffe6c4', '#8a6440', .55));
const pool = new THREE.SpotLight('#ffd8a6', 2.5, 0, .56, 1, 0);
pool.position.set(2, 46, 4);
pool.target.position.set(0, FLOOR_Y, 0);
scene.add(pool, pool.target);
for (const [x, z] of [[-34, -20], [30, 24]]) {
  const lamp = new THREE.PointLight('#ffb468', 340, 0, 2);
  lamp.position.set(x, 11, z);
  scene.add(lamp);
}
const sun = new THREE.DirectionalLight('#ffe7c8', 1.05);
sun.position.set(-11, 20, 9);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 });
sun.shadow.bias = -.0004;
sun.shadow.normalBias = .03;
scene.add(sun);

// ---------- scroll: each section is a stop; the train holds while you read, then pulls away to the next ----------
const secs = STOPS.map(([id]) => document.getElementById(id));
// where a stop is 'reached': on wide screens when its name plate is a quarter of the way down; on phones while the
// plate is still low, so the train pulls in where you can see it, in the open desk above the card
const READ = () => (narrow() ? .6 : .25);
let S = [];
const measure = () => {
  const max = root.scrollHeight - innerHeight;
  S = secs.map((el, i) => (i === 0 ? 0 : Math.min(max - 2, el.getBoundingClientRect().top + scrollY - innerHeight * READ())));
  // the line is a loop: past the last section, the train carries on round to Hello, arriving as the page ends
  S.push(max);
  for (let i = 1; i < S.length; i++) S[i] = Math.max(S[i], S[i - 1] + 1);
};
const ease = (f) => f * f * (3 - 2 * f);
// the stop you're at as a number: 1 is About me, 1.5 halfway from it to Experience
const stopAt = (s) => {
  for (let i = 0; i < S.length - 1; i++) {
    if (s >= S[i + 1]) continue;
    const span = S[i + 1] - S[i], T = Math.min(innerHeight * .7, span * .75), go = S[i + 1] - T;
    return s <= go ? i : i + ease((s - go) / T);
  }
  return S.length - 1;
};
// the middle car stops at the middle of the platform
// stop k on lap n is stop k + 5n: the line never ends, it goes round
const uOf = (p) => {
  const n = STN_U.length, i = Math.floor(p), f = p - i;
  const at = (k) => STN_U[((k % n) + n) % n] + Math.floor(k / n);
  return at(i) + (at(i + 1) - at(i)) * f;
};
// the loop follows the scroll: keep scrolling past the end and the page wraps to the top while the train carries on
// into Hello for another lap; scroll up past the top after a lap and it wraps back the same way
let lap = 0, push = 0, lastPush = 0, edgeSince = 0;
addEventListener('scroll', () => {
  const edge = scrollY <= 0 || scrollY >= root.scrollHeight - innerHeight - 2;
  edgeSince = edge ? edgeSince || performance.now() : 0;
}, { passive: true });
const wrap = (dy) => {
  const max = root.scrollHeight - innerHeight, t = performance.now();
  // a fling that lands on the edge keeps sending wheel events for a moment; those aren't a request for another lap
  if (!edgeSince || t - edgeSince < 650) { push = 0; return; }
  if (t - lastPush > 300) push = 0;
  lastPush = t;
  if (dy > 0 && scrollY >= max - 2) {
    push += dy;
    if (push > 140) { push = 0; edgeSince = 0; lap++; scrollTo({ top: 0, behavior: 'instant' }); }
  } else if (dy < 0 && scrollY <= 0 && lap > 0) {
    push += dy;
    if (push < -140) { push = 0; edgeSince = 0; lap--; scrollTo({ top: max, behavior: 'instant' }); }
  } else push = 0;
};
addEventListener('wheel', (e) => wrap(e.deltaY), { passive: true });
let touchY = null;
addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', (e) => { if (touchY === null) return; const y = e.touches[0].clientY; wrap(touchY - y); touchY = y; }, { passive: true });
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (['PageDown', 'ArrowDown', 'End', ' '].includes(e.key) && !e.shiftKey) wrap(200);
  if (['PageUp', 'ArrowUp', 'Home'].includes(e.key) || (e.key === ' ' && e.shiftKey)) wrap(-200);
});

// ---------- chimes: each stop has its own short tune, played as the train pulls in (off until you turn it on) ----------
const TUNES = [[72, 76, 79, 76, 84], [76, 79, 81, 79, 76, 74], [67, 72, 74, 76, 79], [81, 79, 76, 79, 81, 84], [74, 76, 79, 81, 79, 76]];
const sndBtn = document.querySelector('.snd');
let ac = null, out = null, soundOn = true;
const bell = (t, f) => {
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.16, t + .012);
  g.gain.exponentialRampToValueAtTime(.0004, t + 1.4);
  g.connect(out);
  [[1, 1], [2.76, .22], [5.4, .06]].forEach(([m, v]) => {
    const o = ac.createOscillator(), k = ac.createGain();
    o.frequency.value = f * m; k.gain.value = v;
    o.connect(k).connect(g); o.start(t); o.stop(t + 1.5);
  });
};
const chime = (k) => {
  if (!soundOn || !ac) return;
  const t0 = ac.currentTime + .04;
  TUNES[((k % 5) + 5) % 5].forEach((n, i) => bell(t0 + i * .21, 440 * 2 ** ((n - 69) / 12)));
};
let docked = null;
// browsers hold sound back until the visitor clicks, taps or presses a key, so the audio starts at the first of those
const wakeAudio = () => {
  if (!ac) {
    ac = new AudioContext();
    out = ac.createGain(); out.gain.value = .7;
    const lp = ac.createBiquadFilter(); lp.frequency.value = 5200;
    out.connect(lp).connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume();
};
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, wakeAudio, { passive: true });
if (sndBtn) {
  sndBtn.hidden = false;
  sndBtn.setAttribute('aria-pressed', 'true');
  sndBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    sndBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundOn && docked !== null) chime(docked);
  });
}

// ---------- camera: from a view of the whole island down to riding beside the train ----------
const view = { px: 0, py: 0, rw: 1, rh: 1 };
const resize = () => {
  const W = innerWidth, H = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, narrow() ? 1.75 : 2));
  renderer.setSize(W, H, false);
  const mapSize = narrow() ? 1024 : 2048;
  if (sun.shadow.mapSize.x !== mapSize) {
    sun.shadow.mapSize.set(mapSize, mapSize);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  // the world sits in the space the page leaves it: left of the text on wide screens, above and between the cards on phones
  if (narrow()) Object.assign(view, { px: W / 2, py: now.py || H * .3, rw: W, rh: H * .42 });
  else {
    const left = document.querySelector('main').getBoundingClientRect().left;
    Object.assign(view, { px: left / 2, py: 48 + (H - 48) * .5, rw: left, rh: H - 96 });
  }
  aim();
  measure();
};
// point the lens at the world's space on screen; on phones that space moves, so this runs as it does
const aim = () => {
  const W = innerWidth, H = innerHeight;
  if (narrow()) view.py = now.py || H * .3;
  const sx = Math.abs(W / 2 - view.px), sy = Math.abs(H / 2 - view.py), VW = W + 2 * sx, VH = H + 2 * sy;
  camera.aspect = VW / VH;
  camera.setViewOffset(VW, VH, view.px < W / 2 ? 2 * sx : 0, view.py < H / 2 ? 2 * sy : 0, W, H);
  camera.updateProjectionMatrix();
};
// phones: the widest stretch of open desk between the cards, where the island should show
const blocks = [...document.querySelectorAll('.hero > .pc, .sec')];
const openBand = (prev) => {
  const H = innerHeight, lo = 56, hi = H - 16;
  const cov = blocks.map((el) => el.getBoundingClientRect()).filter((r) => r.bottom > lo && r.top < hi).map((r) => [Math.max(lo, r.top), Math.min(hi, r.bottom)]).sort((a, b) => a[0] - b[0]);
  let y = lo, best = [lo, lo];
  for (const [a, b] of cov) { if (a - y > best[1] - best[0]) best = [y, a]; y = Math.max(y, b); }
  if (hi - y > best[1] - best[0]) best = [y, hi];
  if (prev) {
    let y2 = lo;
    for (const [a, b] of [...cov, [hi, hi]]) { if (prev - y2 >= 90 && a - prev >= 90) return prev; y2 = Math.max(y2, b); }
  }
  return best[1] - best[0] > 80 ? (best[0] + best[1]) / 2 : H * .3;
};
// how far back the camera must stand to fit a half-width x and half-depth y in the world's space
const fit = (x, y) => {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / (1 + 2 * Math.abs(innerHeight / 2 - view.py) / innerHeight);
  return Math.max(x / (t * view.rw / innerHeight), y / (t * view.rh / innerHeight));
};

const now = { u: 0, ov: 1, p: 0, py: 0 };
const goal = { u: 0, ov: 1, p: 0, py: 0, base: 0 };
let az = null;
const read = () => {
  const s = scrollY;
  goal.base = stopAt(s) + lap * STN_U.length;
  goal.p = goal.base;
  goal.u = uOf(goal.p);
  goal.py = narrow() ? openBand(goal.py) : 0;
  // the view of the whole island is only for arriving at the page; after a lap the camera stays riding with the train
  goal.ov = still.matches ? 1 : lap > 0 ? 0 : 1 - ease(Math.max(0, Math.min(1, s / Math.max(1, S[1] * .6))));
};
const tgt = V(), cam = V();
const draw = () => {
  placeTrain(now.u);
  const mid = curve.getPointAt(((now.u % 1) + 1) % 1);
  let a = Math.atan2(mid.z, mid.x);
  if (az !== null) { while (a - az > Math.PI) a -= Math.PI * 2; while (a - az < -Math.PI) a += Math.PI * 2; }
  az = a;
  const f = 1 - now.ov, travel = Math.sin(Math.PI * (now.p % 1));
  tgt.set(0, TOP, 0).lerp(V(mid.x * .82, RAIL_TOP + .2, mid.z * .82), f);
  const dist = THREE.MathUtils.lerp(fit(14.2, 10.4) * 1.08, fit(5.2, 3.3) * (1 + .1 * travel), f);
  const el = THREE.MathUtils.lerp(.86, .5, f), ang = az - .5;
  cam.set(Math.cos(el) * Math.cos(ang), Math.sin(el), Math.cos(el) * Math.sin(ang)).multiplyScalar(dist).add(tgt);
  camera.position.copy(cam);
  camera.lookAt(tgt);
  renderer.render(scene, camera);
};

let last = 0, raf = 0;
const tick = (t) => {
  raf = 0;
  const dt = Math.min(.05, last ? (t - last) / 1000 : .016);
  last = t;
  const k = still.matches ? 1 : 1 - Math.exp(-dt * 6);
  const nearLoop = Math.abs((((now.p % 5) + 5) % 5) - 1) < 1.3;
  const stopNear = (i) => Math.abs((((now.p - i) % 5) + 7.5) % 5 - 2.5) < 1.3;
  const nearCourt = !!court && stopNear(court.stop);
  if (nearLoop && !still.matches) runBeetle(dt);
  if (nearCourt && !still.matches) runRally(dt);
  let moving = (nearLoop || nearCourt) && !still.matches;
  for (const key of ['u', 'ov', 'p', 'py']) {
    const d = goal[key] - now[key];
    now[key] = Math.abs(d) < (key === 'py' ? .5 : 1e-5) ? goal[key] : now[key] + d * k;
    if (now[key] !== goal[key]) moving = true;
  }
  // a chime as the train comes to rest at a stop it wasn't already at
  const at = Math.round(now.p);
  if (Math.abs(now.p - at) < .012 && Math.abs(goal.p - at) < 1e-6 && at !== docked) { docked = at; chime(at); }
  draw();
  if (moving) raf = requestAnimationFrame(tick);
  else last = 0;
};
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

resize();
read();
Object.assign(now, { u: goal.u, ov: goal.ov, p: goal.p });
docked = Math.round(goal.p);
draw();
wake();
addEventListener('scroll', () => { read(); wake(); }, { passive: true });
addEventListener('resize', () => { resize(); read(); draw(); wake(); });
new ResizeObserver(() => { measure(); read(); wake(); }).observe(document.body);
// station names are set in Figtree once it has loaded, so the signs match the page
Promise.all([document.fonts?.load('600 92px Figtree'), document.fonts?.load('700 92px Figtree')]).then(() => {
  signs.forEach(([c, tex, name]) => { drawSign(c, name); tex.needsUpdate = true; });
  drawRug(rugCanvas); rugTex.needsUpdate = true;
  draw();
});
root.classList.add('w3d-on');
