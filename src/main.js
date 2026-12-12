// MathBox — Prologue and Floors 1–3. Plain JS + local Three.js, no build step.
import * as THREE from './vendor/three.module.js';
import { generate, setData, fmt, clueQuestion } from './questions.js';
import { SAVE_KEY, emptySave, loadGame, applyWrites, isFragmentId, fragmentNumber, isKeyId, resetProgress, titleReadout } from './save.js';
import { FLOORS, ITEMS, floorByNumber, TOWER, ROMAN } from './floors.js';
import { BEATS, FRAGMENT_CODEX, see } from './story.js';
import { SLOTS, buildRoom } from './rooms/shell.js';
import { createArt } from './art.js';
import { kitFor, dressBox, dressFaceplate, isShared } from './boxstyle.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
const REDUCE = params.has('reduceStory');
const SPEED = DEBUG ? 0.18 : 1;
const $ = (id) => document.getElementById(id);
const floorDef = () => floorByNumber(floorNum);

const ENDING = 'Fragment I is in the Workshop door. The Grand Counting Room can open when you are ready.';
const HOW = {
  dial: 'Tap a drum (or ▲) to count up, ▼ to count down. Then press Try it.',
  slider: 'Drag the brass token (or tap a column). Then press Try it.',
  subbar: 'Drag the brass bar to the difference, or tap a number. Then press Try it.',
  counters: 'Tap a rod to add a bead, ▼ to take one away. Then press Try it.',
  choice: 'Tap the key or gear you think is right.',
  order: 'Tap a number, then tap another to swap them. Then press Try it.',
  array: 'Tap R and C to add or remove a row or a column. Then press Try it.',
};
const FACE_NAME = { front: 'front', right: 'right side', left: 'left side', back: 'back', top: 'top' };

function makeCode() {
  let n = 0;
  let s = '';
  do {
    n = 1000 + Math.floor(Math.random() * 9000);
    s = String(n);
  } while (new Set(s).size < 3);
  return n;
}
const uniq = (arr) => [...new Set(arr)];
let save = emptySave();
let floorNum = 1;
const P = () => save.floors[floorNum];
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };
function hasItem(id) {
  if (!id) return false;
  if (isKeyId(id)) return save.keys.includes(id);
  if (isFragmentId(id)) return save.fragments.includes(fragmentNumber(id));
  return P().items.includes(id);
}
function usedItem(id) { return P().used.includes(id); }
let room = null;
let view = 'room';
let focus = 0;
const roomPar = { az: 0, el: 0 };
let prologueOn = false;
let skipSeq = false;
let bagTab = 'items';
let underWrong = 0;

const Snd = (() => {
  let ctx = null;
  let on = localStorage.getItem('mathbox.sound') !== 'off';
  const unlock = () => {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  };
  const tone = (f, t0, dur, type = 'sine', vol = 0.15, f2) => {
    if (!ctx || !on) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + t0;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  const noise = (t0, dur, freq, vol = 0.2) => {
    if (!ctx || !on) return;
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = b;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 2;
    g.gain.value = vol;
    s.connect(f).connect(g).connect(ctx.destination);
    s.start(ctx.currentTime + t0);
  };
  return {
    unlock,
    get on() { return on; },
    toggle() { on = !on; localStorage.setItem('mathbox.sound', on ? 'on' : 'off'); return on; },
    tick() { noise(0, 0.05, 3200, 0.35); tone(1800, 0, 0.03, 'square', 0.03); },
    click() { noise(0, 0.08, 1400, 0.5); tone(220, 0, 0.08, 'triangle', 0.08); },
    wrong() { tone(330, 0, 0.18, 'triangle', 0.1, 260); tone(262, 0.16, 0.25, 'triangle', 0.08, 220); },
    chime() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.6, 'sine', 0.12)); },
    open() { tone(90, 0, 0.9, 'sawtooth', 0.03, 140); noise(0, 0.5, 600, 0.25); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5 + i * 0.12, 0.9, 'sine', 0.1)); },
  };
})();

const canvas = $('scene');
const art = createArt({
  onBox: (i) => { Snd.unlock(); enterInspect(i); },
  onDoor: () => { Snd.unlock(); onDoor(); },
  onPip: () => { Snd.unlock(); whereNext(); },
  canAct: () => !busy && !prologueOn && view === 'room',
});

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: DEBUG });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
// The painted room art sits behind this transparent canvas; only the inspected box (and Pip) is drawn in 3D.
scene.background = null;
scene.fog = new THREE.Fog(0x120d0a, 28, 64);
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 100);

(function envMap() {
  const es = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x2a1c10, side: THREE.BackSide }));
  es.add(box);
  const lamp = (c, x, y, z, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    es.add(m);
  };
  lamp(0xfff0d0, 0, 4.9, 0, 6, 3);
  lamp(0xffc080, 4.9, 1, 2, 3, 3);
  lamp(0x80d0ff, -4.9, 0.5, -1, 2, 4);
  lamp(0x806040, 0, -4.9, 0, 8, 8);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(es, 0.04).texture;
  pm.dispose();
})();
scene.add(new THREE.HemisphereLight(0xfff1d4, 0x4a2e18, 1.25));
const sun = new THREE.DirectionalLight(0xffe2b0, 3.6);
sun.position.set(1.5, 10, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 30 });
scene.add(sun);
const fill = new THREE.PointLight(0xdcf0f2, 9, 22);
fill.position.set(-4, 3, 3);
scene.add(fill);
// turquoise rim from behind-left and an amber kicker from the right so antique brass gleams like the painted rooms
const rim = new THREE.DirectionalLight(0x8feee4, 1.0);
rim.position.set(-7, 0.6, -7);
scene.add(rim);
const kick = new THREE.PointLight(0xffa850, 14, 20);
kick.position.set(6, 2.5, 4);
scene.add(kick);

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
function woodCanvas(base, line) {
  const [c, g] = cv(512, 512);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) {
    g.strokeStyle = line;
    g.globalAlpha = 0.05 + Math.random() * 0.18;
    g.lineWidth = 0.6 + Math.random() * 2.4;
    g.beginPath();
    const y0 = Math.random() * 512;
    const a = 2 + Math.random() * 8;
    const f = 0.004 + Math.random() * 0.01;
    const ph = Math.random() * 6;
    for (let x = 0; x <= 512; x += 8) {
      const y = y0 + Math.sin(x * f + ph) * a + Math.sin(x * 0.05 + i) * 0.8;
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  return c;
}
const woodTex = tex(woodCanvas('#b9844f', '#4a2810'), 1);
const tableTex = tex(woodCanvas('#5a3a22', '#1e1008'), 5);
let theme = null; // the current floor's box kit, so engraved plates match the painted chests
function engraved(text, w, h, { size = 0.6, bg = true, color = '#f3d79a', font = 'Georgia' } = {}) {
  const [c, g] = cv(w, h);
  if (bg) {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, theme ? theme.pal.plateTop : '#6b4e22');
    gr.addColorStop(1, theme ? theme.pal.plateBot : '#3d2a10');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d6aa50';
    g.lineWidth = Math.max(3, h * 0.04);
    g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let px = h * size;
  g.font = `bold ${px}px ${font}`;
  while (g.measureText(text).width > w * 0.9 && px > 8) { px -= 2; g.font = `bold ${px}px ${font}`; }
  g.fillStyle = '#00000099';
  g.fillText(text, w / 2 + 2, h / 2 + 3);
  g.fillStyle = color;
  g.fillText(text, w / 2, h / 2);
  return tex(c);
}
function glowTex() {
  const [c, g] = cv(128, 128);
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(210,255,248,0.95)');
  grd.addColorStop(0.35, 'rgba(63,240,208,0.5)');
  grd.addColorStop(1, 'rgba(63,240,208,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return tex(c);
}
const M = {
  brass: new THREE.MeshStandardMaterial({ color: 0xd4a548, metalness: 0.85, roughness: 0.32 }),
  darkBrass: new THREE.MeshStandardMaterial({ color: 0x7a5a24, metalness: 0.8, roughness: 0.45 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xf2d48a, metalness: 0.88, roughness: 0.22 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xc47a45, metalness: 0.84, roughness: 0.28 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x2b2622, metalness: 0.6, roughness: 0.6 }),
  felt: new THREE.MeshStandardMaterial({ color: 0x3a1418, roughness: 0.95 }),
  bead: new THREE.MeshStandardMaterial({ color: 0xc23b2a, roughness: 0.35, metalness: 0.1 }),
  hit: new THREE.MeshBasicMaterial({ visible: false }),
};
const plateMat = (text, w, h, opt) => new THREE.MeshStandardMaterial({ map: engraved(text, w, h, opt), metalness: 0.55, roughness: 0.45 });
const labelMat = (text, w = 256, h = 96, size = 0.7) => new THREE.MeshBasicMaterial({ map: engraved(text, w, h, { bg: false, size }), transparent: true, depthWrite: false });

const hemi = scene.children.find((o) => o.isHemisphereLight);

const tweens = [];
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
function tween(ms, fn, e = ease) {
  return new Promise((res) => tweens.push({ t0: performance.now(), ms: Math.max(16, ms * SPEED), fn, e, res }));
}
const wait = (ms) => tween(ms, () => {});
const lerp = (a, b, t) => a + (b - a) * t;

const S = 2.4;
const T = 0.08;
function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, tag) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  if (tag) m.userData.tag = tag;
  parent.add(m);
  return m;
}
function makeGear(radius, teeth, mat) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, Math.max(0.045, radius * 0.28), 20), mat));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, radius * 0.36, 12), M.iron));
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.34, Math.max(0.04, radius * 0.26), radius * 0.22), mat);
    tooth.position.set(Math.cos(a) * (radius + radius * 0.16), 0, Math.sin(a) * (radius + radius * 0.16));
    tooth.rotation.y = -a;
    tooth.castShadow = true;
    g.add(tooth);
  }
  return g;
}
function makeKey(mat = M.brass) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 14), mat));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 8), mat);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.1;
  g.add(shaft);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.028, 0.02), mat);
  tooth.position.set(0.16, -0.02, 0);
  g.add(tooth);
  return g;
}
function slipMesh() {
  return new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshStandardMaterial({ color: 0xf4e7c8, roughness: 0.85 }));
}

let pip = null;
let pipHintUntil = 0;
function wingTexture() {
  const [c, g] = cv(256, 160);
  // translucent turquoise membrane with a bright vein network, fading toward the tip
  const fill = g.createLinearGradient(0, 0, 256, 0);
  fill.addColorStop(0, 'rgba(150,255,240,0.55)');
  fill.addColorStop(0.7, 'rgba(80,225,230,0.32)');
  fill.addColorStop(1, 'rgba(60,200,225,0.16)');
  g.fillStyle = fill;
  g.fillRect(0, 0, 256, 160);
  g.strokeStyle = 'rgba(220,255,250,0.9)';
  g.lineCap = 'round';
  for (let k = -5; k <= 5; k++) {
    g.lineWidth = k === 0 ? 3 : 1.6;
    g.beginPath();
    g.moveTo(4, 64);
    g.bezierCurveTo(70, 64 + k * 6, 150, 64 + k * 17, 240, 64 + k * 21);
    g.stroke();
  }
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(200,255,248,0.55)';
  for (let x = 40; x < 240; x += 26) {
    g.beginPath();
    g.moveTo(x, 64 - (x / 240) * 105);
    g.quadraticCurveTo(x + 8, 64, x, 64 + (x / 240) * 105);
    g.stroke();
  }
  const t = tex(c);
  return t;
}
function wingGeometry() {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(0.04, 0.115, 0.18, 0.17, 0.29, 0.1);
  sh.bezierCurveTo(0.34, 0.05, 0.27, -0.035, 0.17, -0.05);
  sh.bezierCurveTo(0.09, -0.06, 0.03, -0.035, 0, 0);
  const geo = new THREE.ShapeGeometry(sh, 14);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) / 0.34, (pos.getY(k) + 0.06) / 0.23);
  return geo;
}
function buildPip() {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);
  const lean = new THREE.Group();
  lean.rotation.z = -0.16;
  inner.add(lean);
  const teal = new THREE.MeshStandardMaterial({ color: 0x1d5560, metalness: 0.55, roughness: 0.38 });
  const tealDark = new THREE.MeshStandardMaterial({ color: 0x123a44, metalness: 0.6, roughness: 0.42 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd2a243, metalness: 0.9, roughness: 0.3 });
  const brassDim = new THREE.MeshStandardMaterial({ color: 0x9a7430, metalness: 0.85, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xdffffb, emissive: 0x4ff0ff, emissiveIntensity: 2.4, roughness: 0.15 });
  const lantern = new THREE.MeshStandardMaterial({ color: 0xc8fff6, emissive: 0x2ee8d4, emissiveIntensity: 2.2, roughness: 0.2, transparent: true, opacity: 0.95 });
  const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); lean.add(m); return m; };
  const band = (r, y, tube = 0.0075, mat = brass) => { const m = part(new THREE.TorusGeometry(r, tube, 8, 24), mat, 0, y, 0); m.rotation.x = Math.PI / 2; return m; };
  const tube = (pts, r, mat) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, r, 6), mat); lean.add(m); return m; };
  // segmented body: head, collar, thorax and three abdomen segments with brass bands
  part(new THREE.SphereGeometry(0.06, 20, 14), teal, 0, 0.125, 0.004, 1.02, 0.9, 0.96);
  band(0.052, 0.082, 0.009);
  part(new THREE.SphereGeometry(0.072, 20, 14), teal, 0, 0.032, 0, 1, 0.88, 0.92);
  band(0.07, -0.005, 0.0085);
  const segs = [[-0.045, 0.068, 0.058], [-0.1, 0.059, 0.05], [-0.15, 0.047, 0.04]];
  segs.forEach(([y, r, h], k) => {
    part(new THREE.SphereGeometry(r, 18, 12), k % 2 ? tealDark : teal, 0, y, 0, 1, h / r, 0.9);
    if (k < 2) band(r * 0.93, y - h * 0.92, 0.007, brassDim);
  });
  // glowing tail lantern in a little brass cage
  part(new THREE.SphereGeometry(0.04, 16, 12), lantern, 0, -0.205, 0, 1, 1.1, 1);
  band(0.043, -0.2, 0.005);
  const cage = part(new THREE.TorusGeometry(0.046, 0.0045, 6, 18), brass, 0, -0.205, 0);
  const cage2 = part(new THREE.TorusGeometry(0.046, 0.0045, 6, 18), brass, 0, -0.205, 0);
  cage2.rotation.y = Math.PI / 2;
  cage.scale.y = cage2.scale.y = 1.1;
  // big glowing eyes in brass rings
  for (const sx of [-1, 1]) {
    part(new THREE.SphereGeometry(0.03, 16, 12), eyeMat, sx * 0.033, 0.134, 0.046);
    const ring = part(new THREE.TorusGeometry(0.031, 0.0065, 8, 22), brass, sx * 0.033, 0.134, 0.05);
    ring.rotation.y = sx * 0.2;
    // brass antennae with bead tips
    tube([[sx * 0.02, 0.175, 0.015], [sx * 0.035, 0.225, 0.02], [sx * 0.07, 0.262, 0.012], [sx * 0.11, 0.268, 0]], 0.0035, brass);
    part(new THREE.SphereGeometry(0.0095, 8, 6), brass, sx * 0.112, 0.268, 0);
    // tucked legs (three per side)
    for (let k = 0; k < 3; k++) {
      const y0 = 0.045 - k * 0.04;
      tube([[sx * 0.05, y0, 0.03], [sx * 0.092, y0 - 0.012, 0.055], [sx * 0.062, y0 - 0.04, 0.068]], 0.0045, brass);
    }
  }
  // clockwork winding key on the back
  const cog = makeGear(0.03, 8, brass);
  cog.position.set(0, 0.03, -0.075);
  cog.rotation.x = Math.PI / 2;
  lean.add(cog);
  // veined translucent wings
  const glass = new THREE.MeshStandardMaterial({
    map: wingTexture(), color: 0x22c8e0, emissive: 0x109cb4, emissiveIntensity: 0.45, metalness: 0, roughness: 0.2,
    transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  glass.emissiveMap = glass.map;
  const wGeo = wingGeometry();
  const wings = [];
  for (const sx of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(sx * 0.045, 0.058, -0.03);
    const w = new THREE.Mesh(wGeo, glass);
    w.scale.x = sx;
    hinge.add(w);
    const lw = new THREE.Mesh(wGeo, glass);
    lw.scale.set(sx * 0.7, 0.62, 1);
    lw.rotation.z = sx * -0.5;
    lw.position.z = -0.004;
    hinge.add(lw);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.1, 6), brass);
    strut.rotation.z = Math.PI / 2;
    strut.position.x = sx * 0.05;
    hinge.add(strut);
    inner.add(hinge);
    wings.push(hinge);
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8,
  }));
  sprite.scale.set(0.46, 0.46, 0.46);
  sprite.position.set(0.03, -0.2, 0.02);
  inner.add(sprite);
  const light = new THREE.PointLight(0x3ff0d0, 1.15, 1.1);
  light.position.set(0.03, -0.2, 0.04);
  inner.add(light);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), M.hit);
  hit.userData.pip = true;
  inner.add(hit);
  root.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  scene.add(root);
  return { root, inner, wings, cog, light, base: new THREE.Vector3(), placed: false, nudge: null, nudgeUntil: 0 };
}

function buildMech(def, box) {
  const m = { ...def, box, solved: false, wrong: 0, value: 0, group: new THREE.Group(), inner: new THREE.Group(), codeStage: false, mathQ: null, unlocked: !def.lock || P().used.includes(def.lock) };
  m.q = generate(def.gen);
  m.gen = def.gen;
  const long = def.type === 'choice' && (!!m.q.long || (m.q.choices || []).some((v) => String(v).length > 10));
  const g = m.inner;
  m.group.add(g);
  const W = def.type === 'counters' ? 1.52 : 1.86;
  const H = def.type === 'counters' ? 1.55 : def.type === 'array' ? 1.48 : long ? 1.58 : (def.type === 'choice' ? 1.08 : 1.24);
  m.w = W;
  m.h = H;
  theme = box.kit || theme;
  if (box.kit) dressFaceplate(box.kit, g, W, H);
  else {
    addMesh(g, new THREE.BoxGeometry(W, H, 0.05), M.darkBrass, 0, 0, 0.025);
    addMesh(g, new THREE.BoxGeometry(W - 0.08, H - 0.08, 0.02), M.felt, 0, 0, 0.055);
  }
  addMesh(g, new THREE.PlaneGeometry(W * 0.78, 0.16), plateMat(def.title.toUpperCase(), 512, 64, { size: 0.52 }), 0, H / 2 - 0.14, 0.067);
  m.lampMat = new THREE.MeshStandardMaterial({ color: 0x3a2a10, emissive: 0xffa630, emissiveIntensity: 1 });
  addMesh(g, new THREE.SphereGeometry(0.045, 16, 12), m.lampMat, W / 2 - 0.12, H / 2 - 0.12, 0.08);
  const base = 0.065;
  if (def.type === 'dial') {
    const n = def.n;
    const sp = 0.36;
    const x0 = -((n - 1) * sp) / 2;
    const labels = ['Th', 'H', 'T', 'O'].slice(4 - n);
    const [c, cx] = cv(1024, 264);
    const gr = cx.createLinearGradient(0, 0, 0, 264);
    gr.addColorStop(0, '#2a1d0c');
    gr.addColorStop(0.5, '#e8d5a8');
    gr.addColorStop(1, '#2a1d0c');
    cx.fillStyle = gr;
    cx.fillRect(0, 0, 1024, 264);
    cx.font = 'bold 170px Georgia';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) {
      cx.fillStyle = '#2b1a08';
      cx.fillText(String(i), (i + 0.5) * 102.4, 140);
      cx.fillStyle = '#8a6a32';
      cx.fillRect(i * 102.4, 0, 3, 264);
    }
    const drumMat = new THREE.MeshStandardMaterial({ map: tex(c), metalness: 0.2, roughness: 0.5 });
    m.digits = Array(n).fill(0);
    m.drums = [];
    m.angles = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * sp;
      const d = addMesh(g, new THREE.CylinderGeometry(0.16, 0.16, 0.26, 40), [drumMat, M.brass, M.brass], x, -0.02, base + 0.17, { a: 'inc', i });
      d.rotation.y = -(0.5 / 10) * Math.PI * 2;
      m.angles[i] = d.rotation.y;
      m.drums.push(d);
      addMesh(g, new THREE.ConeGeometry(0.07, 0.1, 3), M.brass, x, 0.21, base + 0.1, { a: 'inc', i });
      const dn = addMesh(g, new THREE.ConeGeometry(0.07, 0.1, 3), M.brass, x, -0.25, base + 0.1, { a: 'dec', i });
      dn.rotation.z = Math.PI;
      addMesh(g, new THREE.BoxGeometry(0.3, 0.16, 0.12), M.hit, x, 0.21, base + 0.1, { a: 'inc', i });
      addMesh(g, new THREE.BoxGeometry(0.3, 0.16, 0.12), M.hit, x, -0.25, base + 0.1, { a: 'dec', i });
      addMesh(g, new THREE.PlaneGeometry(0.3, 0.12), labelMat(labels[i], 128, 48), x, -0.43, base + 0.01);
      for (const sx of [-1, 1]) addMesh(g, new THREE.BoxGeometry(0.12, 0.32, 0.03), M.darkBrass, x + sx * 0.12, -0.02, base + 0.345, { a: 'inc', i });
    }
    m.setValue = (v, anim = true) => {
      const s = String(Math.max(0, v)).padStart(n, '0').slice(-n);
      for (let i = 0; i < n; i++) { const target = +s[i]; while (m.digits[i] !== target) m.act({ a: 'inc', i }, anim, true); }
    };
    m.act = ({ a, i }, anim = true, silent = false) => {
      const step = (Math.PI * 2) / 10;
      const dir = a === 'inc' ? 1 : -1;
      m.digits[i] = (m.digits[i] + dir + 10) % 10;
      m.angles[i] -= dir * step;
      const d = m.drums[i];
      const from = d.rotation.y;
      const to = m.angles[i];
      if (anim) tween(160, (p) => { d.rotation.y = lerp(from, to, p); });
      else d.rotation.y = to;
      if (!silent) Snd.tick();
      m.value = +m.digits.join('');
    };
  } else if (def.type === 'slider' || def.type === 'subbar') {
    const labels = def.type === 'slider' ? m.q.labels : m.q.choices.map((v) => fmt(v));
    const n = labels.length;
    const cw = def.type === 'slider' ? 0.38 : 0.52;
    const x0 = -((n - 1) * cw) / 2;
    const ty = -0.22;
    if (def.type === 'slider') addMesh(g, new THREE.PlaneGeometry(1.1, 0.28), plateMat(m.q.number, 384, 104, { size: 0.75 }), 0, 0.2, base + 0.005);
    else addMesh(g, new THREE.PlaneGeometry(1.45, 0.28), plateMat(m.q.prompt.replace('Slide the bar to the difference: ', '').replace(' = ?', ''), 640, 120, { size: 0.48 }), 0, 0.22, base + 0.005);
    addMesh(g, new THREE.BoxGeometry(cw * n + 0.08, 0.16, 0.04), M.iron, 0, ty, base + 0.02);
    m.cells = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + i * cw;
      addMesh(g, new THREE.PlaneGeometry(cw - 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0x5a3e1c, metalness: 0.4, roughness: 0.6 }), x, ty + 0.2, base + 0.04, { a: 'cell', i });
      addMesh(g, new THREE.PlaneGeometry(cw - 0.06, 0.16), labelMat(labels[i], def.type === 'slider' ? 128 : 200, 64, 0.7), x, ty + 0.2, base + 0.05, { a: 'cell', i });
      m.cells.push(x);
    }
    const start = def.type === 'subbar' ? Math.min(1, n - 1) : 0;
    m.token = addMesh(g, new THREE.CylinderGeometry(def.type === 'subbar' ? 0.09 : 0.1, def.type === 'subbar' ? 0.09 : 0.1, 0.05, 28), def.type === 'subbar' ? M.copper : M.brass, m.cells[start], ty, base + 0.08, { a: 'token' });
    m.token.rotation.x = Math.PI / 2;
    const grab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.24), M.hit);
    grab.userData.tag = { a: 'token' };
    m.token.add(grab);
    m.value = def.type === 'slider' ? start : m.q.choices[start];
    m.moveTo = (i, anim = true) => {
      const from = m.token.position.x;
      const to = m.cells[i];
      m.value = def.type === 'slider' ? i : m.q.choices[i];
      if (anim) tween(180, (p) => { m.token.position.x = lerp(from, to, p); });
      else m.token.position.x = to;
    };
    m.setValue = (v) => {
      if (def.type === 'slider') m.moveTo(Math.max(0, Math.min(n - 1, v | 0)), true);
      else {
        const i = m.q.choices.indexOf(v);
        m.moveTo(i < 0 ? 0 : i, true);
      }
    };
    m.act = ({ a, i }) => { if (a === 'cell') { m.moveTo(i); Snd.tick(); } };
    m.dragX = (lx) => { m.token.position.x = Math.max(m.cells[0], Math.min(m.cells[n - 1], lx)); };
    m.dragEnd = () => {
      let best = 0;
      m.cells.forEach((x, i) => { if (Math.abs(x - m.token.position.x) < Math.abs(m.cells[best] - m.token.position.x)) best = i; });
      m.moveTo(best);
      Snd.tick();
    };
  } else if (def.type === 'choice') {
    m.keys = [];
    m.q.choices.forEach((v, i) => {
      const label = typeof v === 'number' ? fmt(v) : String(v);
      const x = long ? 0 : (i - 1) * 0.56;
      const y = long ? (0.26 - i * 0.38) : -0.08;
      const k = new THREE.Group();
      k.position.set(x, y, base);
      g.add(k);
      if (def.style === 'gear' && !long) {
        const gear = new THREE.Group();
        k.add(gear);
        const disc = addMesh(gear, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 32), M.brass, 0, 0, 0.05, { a: 'choice', i });
        disc.rotation.x = Math.PI / 2;
        for (let t = 0; t < 12; t++) {
          const a = (t / 12) * Math.PI * 2;
          const tt = addMesh(gear, new THREE.BoxGeometry(0.06, 0.07, 0.07), M.brass, Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0.05, { a: 'choice', i });
          tt.rotation.z = a;
        }
        addMesh(gear, new THREE.CircleGeometry(0.15, 32), plateMat(label, 256, 256, { size: 0.32 }), 0, 0, 0.087, { a: 'choice', i });
        k.userData.spin = gear;
      } else {
        const bw = long ? 1.64 : 0.5;
        const bh = long ? 0.32 : 0.34;
        addMesh(k, new THREE.BoxGeometry(bw, bh, 0.08), M.brass, 0, 0, 0.05, { a: 'choice', i });
        addMesh(k, new THREE.PlaneGeometry(bw - 0.08, bh - 0.08), plateMat(label, long ? 720 : 320, long ? 140 : 200, { size: long ? 0.58 : 0.42 }), 0, 0, 0.092, { a: 'choice', i });
      }
      m.keys.push(k);
    });
    m.setValue = (v) => { m.value = v; };
    m.act = ({ i }) => {
      const k = m.keys[i];
      Snd.click();
      tween(120, (p) => { k.position.z = base - 0.04 * Math.sin(p * Math.PI); });
      if (k.userData.spin) {
        const s = k.userData.spin;
        const r0 = s.rotation.z;
        tween(500, (p) => { s.rotation.z = r0 - p * 1.2; });
      }
      m.value = m.q.choices[i];
      m.pendingSubmit = submit(m);
    };
  } else if (def.type === 'counters') {
    const rods = ['H', 'T', 'O'];
    const sp = 0.42;
    m.counts = [0, 0, 0];
    m.beads = [];
    rods.forEach((lab, r) => {
      const x = (r - 1) * sp;
      addMesh(g, new THREE.CylinderGeometry(0.018, 0.018, 0.95, 10), M.brass, x, 0.02, base + 0.08);
      addMesh(g, new THREE.BoxGeometry(0.3, 0.98, 0.16), M.hit, x, 0.02, base + 0.08, { a: 'inc', i: r });
      const bs = [];
      for (let b = 0; b < 9; b++) {
        const bead = addMesh(g, new THREE.SphereGeometry(0.055, 18, 12), M.bead, x, -0.4 + b * 0.1, base + 0.08, { a: 'inc', i: r });
        bead.scale.set(1.5, 0.85, 1.2);
        bead.visible = false;
        bs.push(bead);
      }
      m.beads.push(bs);
      addMesh(g, new THREE.PlaneGeometry(0.3, 0.12), labelMat(lab, 128, 48), x, -0.52, base + 0.01);
      const dn = addMesh(g, new THREE.ConeGeometry(0.06, 0.09, 3), M.brass, x, -0.63, base + 0.08, { a: 'dec', i: r });
      dn.rotation.z = Math.PI;
      addMesh(g, new THREE.BoxGeometry(0.3, 0.14, 0.12), M.hit, x, -0.63, base + 0.08, { a: 'dec', i: r });
    });
    const show = () => {
      m.beads.forEach((bs, r) => bs.forEach((b, j) => { b.visible = j < m.counts[r]; }));
      m.value = m.counts[0] * 100 + m.counts[1] * 10 + m.counts[2];
    };
    m.act = ({ a, i }) => { m.counts[i] = (m.counts[i] + (a === 'inc' ? 1 : 9)) % 10; show(); Snd.tick(); };
    m.setValue = (v) => { const s = String(Math.max(0, v | 0)).padStart(3, '0').slice(-3); m.counts = [+s[0], +s[1], +s[2]]; show(); };
  } else if (def.type === 'order') {
    m.order = m.q.start.slice();
    m.picked = -1;
    m.tiles = [];
    m.q.start.forEach((n, i) => {
      const k = new THREE.Group();
      k.position.set((i - 1.5) * 0.42, -0.02, base);
      g.add(k);
      const plate = addMesh(k, new THREE.BoxGeometry(0.38, 0.46, 0.06), M.brass, 0, 0, 0.04, { a: 'tile', i });
      const face = addMesh(k, new THREE.PlaneGeometry(0.32, 0.3), plateMat(fmt(n), 256, 180, { size: 0.46 }), 0, 0, 0.08, { a: 'tile', i });
      k.userData.plate = plate;
      k.userData.face = face;
      m.tiles.push(k);
    });
    const layout = () => {
      m.tiles.forEach((k, i) => {
        const face = k.userData.face;
        if (face.material.map) face.material.map.dispose();
        face.material.map = engraved(fmt(m.order[i]), 256, 180, { size: 0.46 });
        face.material.needsUpdate = true;
        k.userData.plate.material.emissive.setHex(m.picked === i ? 0xc47a20 : 0x000000);
        k.userData.plate.material.emissiveIntensity = m.picked === i ? 0.45 : 0;
      });
      m.value = m.order.slice();
    };
    m.act = ({ i }) => {
      if (m.picked < 0) m.picked = i;
      else if (m.picked === i) m.picked = -1;
      else {
        const a = m.picked;
        [m.order[a], m.order[i]] = [m.order[i], m.order[a]];
        m.picked = -1;
      }
      layout();
      Snd.tick();
    };
    m.setValue = (arr) => { m.order = arr.slice(); m.picked = -1; layout(); };
    layout();
  } else if (def.type === 'array') {
    m.rows = 1;
    m.cols = 1;
    const dots = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const d = addMesh(g, new THREE.SphereGeometry(0.034, 8, 6), M.bead, 0, 0, base + 0.1);
        d.visible = false;
        dots.push(d);
      }
    }
    const btn = (text, x, y, tag) => {
      addMesh(g, new THREE.BoxGeometry(0.32, 0.24, 0.05), M.brass, x, y, base + 0.05, tag);
      addMesh(g, new THREE.PlaneGeometry(0.26, 0.16), labelMat(text, 128, 64, 0.8), x, y, base + 0.09, tag);
    };
    btn('R+', -0.68, 0.34, { a: 'row', d: 1 });
    btn('R-', -0.68, 0.02, { a: 'row', d: -1 });
    btn('C+', 0.68, 0.34, { a: 'col', d: 1 });
    btn('C-', 0.68, 0.02, { a: 'col', d: -1 });
    const draw = () => {
      m.rows = Math.max(1, Math.min(8, m.rows));
      m.cols = Math.max(1, Math.min(8, m.cols));
      dots.forEach((d, i) => {
        const r = Math.floor(i / 8);
        const c = i % 8;
        d.visible = r < m.rows && c < m.cols;
        d.position.set((c - (m.cols - 1) / 2) * 0.09, (r - (m.rows - 1) / 2) * 0.09 - 0.08, base + 0.1);
      });
      m.value = m.rows * m.cols;
    };
    m.act = ({ a, d }) => {
      if (a === 'row') m.rows += d;
      if (a === 'col') m.cols += d;
      draw();
      Snd.tick();
    };
    m.setValue = (v) => {
      m.rows = 1;
      m.cols = Math.max(1, Math.min(8, v | 0));
      for (let r = 1; r <= 8; r++) if ((v % r) === 0 && v / r <= 8) { m.rows = r; m.cols = v / r; break; }
      draw();
    };
    draw();
  }
  if (def.under) {
    m.under = true;
    m.revealed = false;
    m.underCover = addMesh(m.group, new THREE.BoxGeometry(W - 0.08, H - 0.08, 0.06), M.brass, 0, 0, 0.12);
  }
  if (def.lock) {
    m.lock = def.lock;
    const cover = new THREE.Group();
    addMesh(cover, new THREE.BoxGeometry(W - 0.18, H - 0.48, 0.05), M.iron, 0, -0.08, base + 0.22);
    addMesh(cover, new THREE.TorusGeometry(0.09, 0.018, 8, 18), M.brass, 0, -0.02, base + 0.26, { a: 'lock' });
    m.keyMesh = makeKey();
    m.keyMesh.position.set(0.02, -0.02, base + 0.32);
    m.keyMesh.scale.setScalar(0.9);
    m.keyMesh.visible = false;
    cover.add(m.keyMesh);
    g.add(cover);
    m.cover = cover;
    if (m.unlocked) seatKey(m);
  }
  if (def.clue || def.needsCode) {
    const clue = def.clue || 'ledgerSlip';
    m.clue = clue;
    m.codeOnly = !!def.codeOnly;
    m.needsCode = !m.codeOnly;
    if (P().code != null && hasItem(clue) && !P().solved.includes(def.id)) {
      const cq = clueQuestion(clue, P().code, P().parts);
      if (m.codeOnly) m.q = cq;
      else if (!P().used.includes(clue)) {
        m.mathQ = m.q;
        m.codeStage = true;
        m.q = cq;
      }
    }
  }
  m.isReady = () => {
    if (m.solved) return false;
    if (m.under && !m.revealed) return false;
    if (m.lock && !m.unlocked) return false;
    const need = m.box.def.needsItem || (m.box.def.needsGear ? 'copperGear' : null);
    if (need && !P().used.includes(need)) return false;
    return true;
  };
  m.group.traverse((o) => { o.userData.mech = m; });
  return m;
}
function seatKey(m) {
  if (!m.keyMesh) return;
  m.inner.add(m.keyMesh);
  m.keyMesh.visible = true;
  m.keyMesh.position.set(m.w / 2 - 0.24, m.h / 2 - 0.38, 0.16);
  m.keyMesh.scale.setScalar(0.7);
  if (m.cover) m.cover.visible = false;
}

function buildCasket() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x8d6848, roughness: 0.62 });
  addMesh(g, new THREE.BoxGeometry(1.45, 0.86, 1.02), wood);
  addMesh(g, new THREE.BoxGeometry(1.52, 0.08, 1.08), M.brass, 0, 0.44, 0);
  const c = { group: g, keys: [], q: null, wrong: 0, done: false };
  for (let i = 0; i < 3; i++) {
    const k = new THREE.Group();
    k.position.set((i - 1) * 0.46, 0.06, 0.52);
    k.userData.choice = i;
    const body = addMesh(k, new THREE.BoxGeometry(0.4, 0.32, 0.07), M.brass);
    body.userData.choice = i;
    const face = addMesh(k, new THREE.PlaneGeometry(0.34, 0.24), plateMat('—', 256, 160, { size: 0.6 }), 0, 0, 0.04);
    face.userData.choice = i;
    k.userData.plate = face;
    g.add(k);
    c.keys.push(k);
  }
  c.drawer = new THREE.Group();
  c.drawer.position.set(0, -0.32, 0.34);
  addMesh(c.drawer, new THREE.BoxGeometry(0.8, 0.16, 0.14), wood, 0, 0, 0.08);
  addMesh(c.drawer, new THREE.BoxGeometry(0.7, 0.07, 0.06), M.darkBrass, 0, 0, 0.16);
  c.gear = makeGear(0.12, 8, M.copper);
  c.gear.position.set(0, 0.14, 0.02);
  c.gear.visible = false;
  c.drawer.add(c.gear);
  g.add(c.drawer);
  c.setQuestion = (q) => {
    c.q = q;
    c.keys.forEach((k, i) => {
      const mesh = k.userData.plate;
      if (mesh.material.map) mesh.material.map.dispose();
      mesh.material.map = engraved(fmt(q.choices[i]), 256, 160, { size: 0.62 });
      mesh.material.needsUpdate = true;
    });
  };
  c.choose = async (i) => {
    if (c.done || busy || mode !== 'casket' || !c.q) return;
    if (c.q.choices[i] !== c.q.answer) {
      c.wrong += 1;
      Snd.wrong();
      const h = c.q.hints[Math.min(c.wrong - 1, c.q.hints.length - 1)];
      feedback(`Not quite. Pip's hint: ${h}`, 'bad');
      say(h, 8000, { hint: true });
      tween(380, (p) => { g.rotation.z = Math.sin(p * Math.PI * 6) * 0.04 * (1 - p); });
      return;
    }
    c.done = true;
    busy = true;
    try {
      Snd.chime();
      feedback('The hidden latch opens.', 'good');
      c.gear.visible = true;
      const z0 = c.drawer.position.z;
      await tween(700, (p) => { c.drawer.position.z = lerp(z0, z0 + 0.46, p); });
      await tween(500, (p) => { c.gear.position.y = lerp(0.14, 0.36, p); c.gear.rotation.y = p * 5; });
      giveItem('copperGear');
      playBeat('f1.b3');
      say('A hidden compartment was under the casket. The copper gear is in your bag.', 7000, { hint: true, force: true });
      await wait(600);
      ui.panel.hidden = true;
      $('back').hidden = false;
      $('try').hidden = false;
      ui.tip.hidden = false;
      mode = 'overview';
      await nestToNext(boxes[cur]);
    } finally {
      busy = false;
    }
  };
  g.visible = false;
  return c;
}

function slotPrize(itemId) {
  if (itemId === 'glassBead') {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.9 }));
    return bead;
  }
  if (itemId === 'countingWheel') {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 18), M.brass);
    wheel.rotation.x = Math.PI / 2;
    return wheel;
  }
  const mat = itemId === 'copperGear' ? M.copper : M.brass;
  return makeGear(0.16, 10, mat);
}
function addItemSlot(b, itemId, face) {
  const group = new THREE.Group();
  group.userData.slot = itemId;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 28), M.darkBrass);
  ring.rotation.x = Math.PI / 2;
  ring.userData.slot = itemId;
  group.add(ring);
  const empty = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), new THREE.MeshBasicMaterial({ color: 0x14343a }));
  empty.rotation.x = -Math.PI / 2;
  empty.position.y = 0.03;
  empty.userData.slot = itemId;
  group.add(empty);
  const gear = slotPrize(itemId);
  gear.position.y = 0.05;
  gear.visible = false;
  gear.traverse((o) => { o.userData.slot = itemId; });
  group.add(gear);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16), M.hit);
  hit.position.y = 0.06;
  hit.userData.slot = itemId;
  group.add(hit);
  if (face === 'front') {
    // stand the socket upright on a brass mechanism faceplate so it faces the room
    group.rotation.x = Math.PI / 2;
    group.position.set(0, 0.15, S / 2 + 0.02);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 1.3), M.darkBrass);
    plate.position.y = -0.02;
    plate.userData.slot = itemId;
    group.add(plate);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 8, 40), M.brass);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.01;
    group.add(halo);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.07), M.brass);
      tooth.position.set(Math.cos(a) * 0.5, 0.01, Math.sin(a) * 0.5);
      tooth.rotation.y = -a;
      group.add(tooth);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.brass);
      rivet.position.set(sx * 0.55, 0.02, sz * 0.55);
      group.add(rivet);
    }
    b.body.add(group);
  } else {
    group.position.set(0, T + 0.025, S / 2);
    b.lid.add(group);
  }
  b.slot = { group, gear, empty, seated: false, itemId };
}

const FACE = {
  front: { p: [0, -0.1, S / 2], r: [0, 0, 0], n: [0, 0, 1], az: 0, el: 0.12 },
  right: { p: [S / 2, -0.1, 0], r: [0, Math.PI / 2, 0], n: [1, 0, 0], az: Math.PI / 2, el: 0.12 },
  left: { p: [-S / 2, -0.1, 0], r: [0, -Math.PI / 2, 0], n: [-1, 0, 0], az: -Math.PI / 2, el: 0.12 },
  back: { p: [0, -0.1, -S / 2], r: [0, Math.PI, 0], n: [0, 0, -1], az: Math.PI, el: 0.12 },
  top: { n: [0, 1, 0], az: 0, el: 1.45 },
  bottom: { p: [0, -S / 2 + 0.02, 0], r: [Math.PI / 2, 0, 0], n: [0, -1, 0], az: Math.PI, el: -0.95 },
};
let boxes = [];
function buildBoxes() {
  boxes = floorDef().boxes.map((def, index) => {
    const b = { def, group: new THREE.Group(), mechs: [] };
    const kit = kitFor(floorNum, index);
    b.kit = kit;
    theme = kit;
    const G = b.group;
    G.scale.setScalar(def.scale);
    const body = new THREE.Group();
    G.add(body);
    b.body = body;
    // (walls, lining, rails, brackets and gems are built by dressBox once the lid group exists)
    const backMech = def.mechs.some((x) => x.face === 'back');
    const nameY = backMech ? 0.9 : 0.2;
    const nameH = backMech ? 0.26 : 0.36;
    addMesh(body, new THREE.PlaneGeometry(backMech ? 1.35 : 1.6, nameH), plateMat(def.name.toUpperCase(), 640, 144, { size: backMech ? 0.36 : 0.42 }), 0, nameY, -S / 2 - 0.004).rotation.y = Math.PI;
    if (!backMech) addMesh(body, new THREE.PlaneGeometry(0.9, 0.9), plateMat('M', 256, 256, { size: 0.7 }), 0, -0.55, -S / 2 - 0.004).rotation.y = Math.PI;
    const lid = new THREE.Group();
    lid.position.set(0, S / 2 - T, -S / 2);
    G.add(lid);
    b.lid = lid;
    const hasTop = def.mechs.some((x) => x.face === 'top');
    dressBox(kit, body, lid, S, T, { backMech, topFree: !(def.slotItem && (def.slotFace || 'top') === 'top') && !hasTop });
    if (def.slotItem) addItemSlot(b, def.slotItem, def.slotFace || 'top');
    def.mechs.forEach((md) => {
      const m = buildMech(md, b);
      b.mechs.push(m);
      if (md.face === 'top') {
        m.group.position.set(0, T + 0.002, S / 2);
        m.group.rotation.x = -Math.PI / 2;
        lid.add(m.group);
      } else {
        const f = FACE[md.face];
        m.group.position.set(...f.p);
        m.group.rotation.set(...f.r);
        body.add(m.group);
      }
    });
    if (def.id === 'b3') {
      b.casket = buildCasket();
      G.add(b.casket.group);
    }
    b.wood = kit.panel;
    b.index = index;
    G.userData.boxIndex = index;
    const slot = SLOTS[index];
    const display = new THREE.Group();
    const rs = 1.7 / (S * def.scale);
    display.position.set(slot.x, slot.y, slot.z);
    display.rotation.y = slot.yaw;
    display.scale.setScalar(rs);
    G.position.set(0, restY({ def }), 0);
    display.add(G);
    display.userData.boxIndex = index;
    scene.add(display);
    b.display = display;
    b.home = { x: slot.x, y: slot.y, z: slot.z, yaw: slot.yaw, s: rs };
    return b;
  });
}
const sizeOf = (b) => S * b.def.scale;
const restY = (b) => sizeOf(b) / 2;

const cam = { az: 0.55, el: 0.36, dist: 8, target: new THREE.Vector3(), pos: new THREE.Vector3(), offY: 0 };
let mode = 'overview';
let current = null;
let busy = false;
let clearing = false;
let cur = 0;
let pendingSlot = null;
let itemHintStep = 0;
let rewards = null;
function overviewDist(b) {
  const s = sizeOf(b) * 1.75;
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max((s / 2) / t, (s / 2) / (t * camera.aspect)) * 1.4;
}
function orbitPos(out = new THREE.Vector3()) {
  return out.set(Math.sin(cam.az) * Math.cos(cam.el), Math.sin(cam.el), Math.cos(cam.az) * Math.cos(cam.el)).multiplyScalar(cam.dist).add(cam.target);
}
function setOverview() {
  const b = boxes[focus] || boxes[cur];
  if (!b) return;
  cam.target.set(0, restY(b) * 0.85, 0);
  cam.dist = overviewDist(b);
  orbitPos(cam.pos);
}
function roomPose() {
  const portrait = innerHeight > innerWidth;
  const fov = portrait ? 50 : 39;
  const base = portrait ? new THREE.Vector3(0, 5.1, 20.4) : new THREE.Vector3(0, 3.35, 11.6);
  const target = new THREE.Vector3(0, 2.55, -1.5);
  const off = base.clone().sub(target);
  const az = roomPar.az;
  const x = off.x * Math.cos(az) + off.z * Math.sin(az);
  const z = -off.x * Math.sin(az) + off.z * Math.cos(az);
  off.x = x;
  off.z = z;
  off.y += roomPar.el * 6;
  return { fov, pos: target.clone().add(off), target };
}
function applyRoomCamera() {
  const p = roomPose();
  camera.fov = p.fov;
  cam.pos.copy(p.pos);
  cam.target.copy(p.target);
  cam.offY = 0;
}
function resize() {
  if (!boxes.length) return;
  const w = innerWidth;
  const h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (view === 'room' && !busy) applyRoomCamera();
  else if (view === 'inspect' && mode === 'overview' && !busy) setOverview();
  else if (mode === 'zoom' && current && !busy) {
    const z = zoomPose(current);
    cam.pos.copy(z.pos);
    cam.target.copy(z.target);
    cam.offY = z.offY;
  }
}
function zoomPose(m) {
  const panelH = $('panel').getBoundingClientRect().height || innerHeight * 0.4;
  const H = innerHeight;
  const sc = m.box.def.scale;
  const w = m.w * sc;
  const h = m.h * sc;
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const avail = Math.max(0.35, (H - panelH - 50) / H);
  const d = Math.max((h * 1.15 / 2) / t / avail, (w * 1.12 / 2) / (t * camera.aspect));
  const c = new THREE.Vector3();
  m.inner.getWorldPosition(c);
  const n = new THREE.Vector3(...FACE[m.face].n);
  const pos = c.clone().addScaledVector(n, d + 0.06 * sc);
  if (m.face === 'top') pos.z += d * 0.02;
  return { pos, target: c, offY: (panelH - 50) / 2 };
}

const ui = { pip: $('pip'), piptext: $('piptext'), panel: $('panel'), tip: $('tip') };
let pipTimer = 0;
function say(text, ms = 9000, opt = {}) {
  if (opt.hint) pipHintUntil = performance.now() + 2600;
  if ((mode === 'zoom' || mode === 'casket') && !opt.force) return;
  ui.piptext.textContent = text;
  ui.pip.classList.toggle('story', !!opt.story);
  ui.pip.classList.remove('hide');
  clearTimeout(pipTimer);
  if (ms) pipTimer = setTimeout(() => ui.pip.classList.add('hide'), ms);
}
$('piptext').addEventListener('click', (e) => { e.stopPropagation(); ui.pip.classList.add('hide'); });
document.querySelector('.pipname').addEventListener('click', (e) => { e.stopPropagation(); whereNext(); });
function feedback(text, cls = '') { const f = $('pfb'); f.textContent = text; f.className = cls; }
function giveItem(id) {
  if (!ITEMS[id]) return;
  if (isFragmentId(id)) {
    const n = fragmentNumber(id);
    if (!save.fragments.includes(n)) save.fragments.push(n);
  } else if (isKeyId(id)) {
    if (!save.keys.includes(id)) save.keys.push(id);
  } else if (!P().items.includes(id)) P().items.push(id);
  else { refreshBag(); return; }
  persist();
  $('bag').classList.add('fresh');
  clearTimeout(giveItem._t);
  giveItem._t = setTimeout(() => $('bag').classList.remove('fresh'), 2600);
  refreshBag();
  refreshArchiveBadge();
}
function markUsed(id) {
  if (!P().used.includes(id)) P().used.push(id);
  persist();
  refreshBag();
}
function bagNote(id) {
  if (id === 'ledgerSlip' && P().code) return `Code ${P().code}`;
  if (id === 'receiptTape' && Array.isArray(P().parts)) return P().parts.join(' + ');
  if (id === 'teethChart' && P().parts) return `${P().parts.a} rows of ${P().parts.b} teeth`;
  return ITEMS[id].note;
}
function refreshBag() {
  const list = $('baglist');
  list.innerHTML = '';
  const tabs = document.createElement('div');
  tabs.className = 'bagtabs';
  ['items', 'keys'].forEach((tab) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = tab === 'items' ? 'Items' : 'Keys';
    b.className = bagTab === tab ? 'on' : '';
    b.addEventListener('click', () => { bagTab = tab; refreshBag(); });
    tabs.appendChild(b);
  });
  list.appendChild(tabs);
  const ids = bagTab === 'keys' ? save.keys : P().items;
  if (!ids.length) {
    const p = document.createElement('p');
    p.className = 'bagempty';
    p.textContent = bagTab === 'keys' ? 'No floor keys yet.' : 'Nothing in the bag yet.';
    list.appendChild(p);
  }
  ids.forEach((id) => {
    const meta = ITEMS[id];
    if (!meta) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bagitem';
    btn.dataset.item = id;
    btn.innerHTML = `<i class="bico ${meta.icon}"></i><span><b>${meta.name}</b><small>${bagNote(id)}</small></span>${P().used.includes(id) ? '<span class="tick">✓</span>' : ''}`;
    btn.addEventListener('click', () => onBagItem(id));
    list.appendChild(btn);
  });
  const count = P().items.length + save.keys.length;
  $('bagcount').textContent = count ? String(count) : '';
  $('bagnote').textContent = pendingSlot
    ? `This slot needs the ${ITEMS[pendingSlot] ? ITEMS[pendingSlot].name.toLowerCase() : 'right item'}.`
    : 'Tap a slot on the box, then tap the item that fits.';
}
function refreshHud() {
  const b = boxes[view === 'inspect' ? focus : cur];
  const floor = floorDef();
  if ($('floorname')) $('floorname').textContent = floor ? floor.name : '';
  if ($('roomback')) $('roomback').hidden = view !== 'inspect';
  if (!b) return;
  const shown = view === 'room' ? boxes[cur] : b;
  $('boxname').textContent = view === 'room' ? `${floor.name}` : `Box ${shown.index + 1} of 4`;
  $('boxsub').textContent = view === 'room' ? (P().done ? 'Door open' : shown.def.name) : shown.def.name;
  $('lamps').innerHTML = shown.mechs.map((m) => `<span class="${m.solved ? 'on' : m.isReady() ? '' : 'lock'}"></span>`).join('');
  const need = shown.def.needsItem;
  if (view === 'room') ui.tip.textContent = 'Tap the lit box · Drag to look around · Tap Pip for a hint';
  else if (mode === 'overview') {
    if (need && !P().used.includes(need)) ui.tip.textContent = `This box needs the ${ITEMS[need].name.toLowerCase()} · Tap the slot, then Bag`;
    else if (shown.mechs.some((m) => m.under && !m.revealed && !m.solved)) ui.tip.textContent = 'Tilt underneath the box · A panel is hiding there';
    else ui.tip.textContent = 'Drag to turn the box · Tap a glowing part · ◀ Room to step back';
  }
  $('bag').classList.toggle('need', !!(pendingSlot && hasItem(pendingSlot)));
  refreshArchiveBadge();
  syncArt();
}
function syncArt() {
  if (prologueOn) return;
  art.update({
    floor: floorNum,
    names: boxes.map((x) => x.def.name),
    states: boxes.map((x, i) => boxState(i)),
    doorOpen: save.placed.includes(floorNum),
    nextLabel: floorNum < 3 ? 'Floor ' + ROMAN[floorNum] + ' ▸' : 'Upstairs ▸',
  });
}
function setViewClass() {
  document.body.classList.toggle('view-room', view === 'room');
  document.body.classList.toggle('view-inspect', view === 'inspect');
  document.body.classList.toggle('view-prologue', view === 'prologue');
  document.body.classList.toggle('view-title', view === 'title');
}
function blockerItem() {
  if (!boxes.length || mode === 'casket') return null;
  const b = boxes[cur];
  if (!b) return null;
  const need = b.def.needsItem || (b.def.needsGear ? 'copperGear' : null);
  if (need && !P().used.includes(need)) return need;
  if (b.mechs.some((m) => m.isReady())) return null;
  const locked = b.mechs.find((m) => !m.solved && m.lock && !m.unlocked);
  if (locked) return locked.lock;
  const hidden = b.mechs.find((m) => m.under && !m.revealed && !m.solved);
  return hidden ? 'under' : null;
}
function selectSlot(item) {
  pendingSlot = item;
  bagTab = 'items';
  refreshBag();
  refreshHud();
  const meta = ITEMS[item];
  if (!hasItem(item)) {
    say((meta && meta.need) || 'You do not have that yet.', 8000, { hint: true });
    return;
  }
  $('bagpop').hidden = false;
  say((meta && meta.use) || 'Tap the matching item in your bag.', 8000, { hint: true });
}
function onBagItem(id) {
  Snd.unlock();
  if (pendingSlot && id !== pendingSlot) {
    say('That item belongs somewhere else.', 5000, { hint: true });
    return;
  }
  if (id === 'ledgerSlip' || id === 'receiptTape' || id === 'teethChart') {
    say(bagSpeech(id), 10000, { hint: true, force: true });
    return;
  }
  if (isKeyId(id) || isFragmentId(id)) {
    say((ITEMS[id] && ITEMS[id].where) || 'This stays with you.', 7000);
    return;
  }
  if (!pendingSlot) {
    say((ITEMS[id] && ITEMS[id].where) || 'This stays in your bag for now.', 7000);
    return;
  }
  if (id === 'brassKey') unlockDrawer();
  else insertItem(id);
  pendingSlot = null;
  $('bagpop').hidden = true;
  refreshBag();
  refreshHud();
}
function bagSpeech(id) {
  if (id === 'ledgerSlip' && P().code) return `The ledger slip shows the code ${P().code}. Set it on the Strongbox dial.`;
  if (id === 'receiptTape' && Array.isArray(P().parts)) return `The tape reads ${P().parts.join(', ')}. Add them, then set the total on the Lockbox.`;
  if (id === 'teethChart' && P().parts) return `The chart says ${P().parts.a} rows of ${P().parts.b} teeth. Multiply, then set the product.`;
  return 'Read this clue, then set it on the waiting dial.';
}
function unlockDrawer() {
  const m = boxes.flatMap((b) => b.mechs).find((x) => x.lock === 'brassKey');
  if (!m) return;
  m.unlocked = true;
  seatKey(m);
  markUsed('brassKey');
  itemHintStep = 0;
  Snd.click();
  say('Click! The brass key turns. The drawer drums are ready.', 6000, { hint: true });
  refreshHud();
}
async function insertItem(id) {
  const b = boxes.find((x) => x.slot && x.slot.itemId === id);
  if (!b || P().used.includes(id) || !b.slot) return;
  busy = true;
  markUsed(id);
  itemHintStep = 0;
  const slot = b.slot;
  slot.gear.visible = true;
  slot.empty.visible = false;
  Snd.click();
  slot.gear.position.y = 0.45;
  await tween(700, (p) => {
    slot.gear.position.y = lerp(0.45, 0.05, p);
    slot.gear.rotation.y = p * Math.PI * 2;
  });
  slot.seated = true;
  Snd.chime();
  const meta = ITEMS[id];
  say(`${meta.name} locks in. This box is awake.`, 7000, { hint: true });
  refreshHud();
  busy = false;
}
function whereNext() {
  pipHintUntil = performance.now() + 2600;
  if (view === 'room') {
    const state = boxState(cur);
    if (state === 'dormant') say('That box is still asleep. Finish the one with the warm lamp first.', 7000, { hint: true });
    else say(`The lit box is ${boxes[cur].def.name}. Tap it to look closer.`, 7000, { hint: true });
    return;
  }
  if (mode === 'casket') {
    say('The little casket has one short question. Tap the key you think is right. I will not say the answer.', 8000, { hint: true, force: true });
    return;
  }
  if (mode === 'zoom' && current) {
    say('You are looking at the right part. Set it, then press Try it. A wrong try gets a hint, never the answer.', 8000, { hint: true, force: true });
    return;
  }
  const block = blockerItem();
  if (block === 'under') {
    const allow = floorNum !== 3 || underWrong >= 2;
    say(allow ? 'Have you looked underneath?' : 'Turn the box. One of the lamps is still waiting.', 7000, { hint: true });
    return;
  }
  if (block && block !== 'under') {
    const meta = ITEMS[block];
    const steps = [
      'What did the last box give you?',
      meta ? `Open your bag. The ${meta.name.toLowerCase()} is in there.` : 'Open your bag.',
      (meta && meta.where) || 'Use the item on the waiting slot.',
    ];
    say(steps[Math.min(itemHintStep, 2)], 8000, { hint: true });
    itemHintStep = Math.min(2, itemHintStep + 1);
    if (itemHintStep >= 1 && hasItem(block)) $('bagpop').hidden = false;
    return;
  }
  itemHintStep = 0;
  const box = boxes[focus] || boxes[cur];
  const dial = box.mechs.find((m) => (m.codeStage || m.clue) && !m.solved && m.isReady());
  if (dial && dial.clue) {
    say(bagSpeech(dial.clue), 8000, { hint: true });
    $('bagpop').hidden = false;
    return;
  }
  const next = box.mechs.find((m) => m.isReady());
  if (!next) {
    say(box.mechs.some((m) => m.under && !m.revealed) ? 'Tilt the box and look underneath.' : 'Turn the box and see what is still closed.', 6000, { hint: true });
    return;
  }
  pip.nudge = next.face;
  pip.nudgeUntil = performance.now() + 3500;
  const place = next.face === 'bottom' ? 'underside' : FACE_NAME[next.face];
  say(`Look on the ${place} of the box. A lamp there is still glowing orange.`, 7000, { hint: true });
}
$('bag').addEventListener('click', () => { Snd.unlock(); $('bagpop').hidden = !$('bagpop').hidden; refreshBag(); });
$('bagclose').addEventListener('click', () => { $('bagpop').hidden = true; });

async function zoomTo(m) {
  if (!m || m.solved || !m.isReady()) return;
  const bi = boxes.indexOf(m.box);
  if (view !== 'inspect' || focus !== bi) await enterInspect(bi);
  if (busy || mode !== 'overview') return;
  busy = true;
  current = m;
  mode = 'zoom';
  Snd.click();
  $('ptitle').textContent = m.title;
  $('pcomp').textContent = m.q.competency;
  $('pq').textContent = m.q.prompt;
  $('phow').textContent = HOW[m.type];
  feedback('');
  $('try').hidden = m.type === 'choice';
  $('try').disabled = false;
  $('back').hidden = false;
  ui.panel.hidden = false;
  ui.tip.hidden = true;
  ui.pip.classList.add('hide');
  const f = FACE[m.face];
  const az0 = cam.az;
  const el0 = cam.el;
  let daz = f.az - az0;
  daz = Math.atan2(Math.sin(daz), Math.cos(daz));
  await tween(420, (p) => { cam.az = az0 + daz * p; cam.el = lerp(el0, f.el, p); orbitPos(cam.pos); });
  const z = zoomPose(m);
  const p0 = cam.pos.clone();
  const t0 = cam.target.clone();
  await tween(650, (p) => { cam.pos.lerpVectors(p0, z.pos, p); cam.target.lerpVectors(t0, z.target, p); cam.offY = z.offY * p; });
  busy = false;
}
async function zoomOut() {
  if (mode !== 'zoom') return;
  busy = true;
  ui.panel.hidden = true;
  ui.tip.hidden = false;
  const p0 = cam.pos.clone();
  const t0 = cam.target.clone();
  const o0 = cam.offY;
  const el0 = cam.el;
  const b = boxes[focus];
  const tt = new THREE.Vector3(0, restY(b) * 0.85, 0);
  cam.dist = overviewDist(b);
  await tween(600, (p) => {
    cam.el = lerp(el0, 0.36, p);
    const saveTarget = cam.target.clone();
    cam.target.copy(tt);
    const op = orbitPos();
    cam.target.copy(saveTarget);
    cam.pos.lerpVectors(p0, op, p);
    cam.target.lerpVectors(t0, tt, p);
    cam.offY = o0 * (1 - p);
  });
  mode = 'overview';
  current = null;
  busy = false;
  refreshHud();
}

let lastSubmit = 0;
async function acceptCode(m) {
  busy = true;
  m.codeStage = false;
  markUsed('ledgerSlip');
  m.q = m.mathQ || generate(m.gen);
  m.wrong = 0;
  m.setValue(0, true);
  Snd.chime();
  $('pq').textContent = m.q.prompt;
  $('pcomp').textContent = m.q.competency;
  $('phow').textContent = HOW[m.type];
  feedback('The code clicks. Now solve the new question on the dials.', 'good');
  say('The ledger code was right. Read the new question.', 6000, { hint: true, force: true });
  await wait(320);
  busy = false;
}
async function submit(m) {
  const now = performance.now();
  if (!m || m.solved || mode !== 'zoom' || current !== m || now - lastSubmit < 450) return;
  lastSubmit = now;
  if (answersMatch(m) && m.codeStage) {
    await acceptCode(m);
    return;
  }
  if (answersMatch(m)) {
    m.solved = true;
    busy = true;
    $('try').disabled = true;
    Snd.chime();
    feedback('Unlocked! Well done, Curator.', 'good');
    if (m.clue && m.codeOnly) markUsed(m.clue);
    P().solved = uniq([...P().solved, m.id]);
    persist();
    itemHintStep = 0;
    refreshHud();
    await solveAnim(m, true);
    await wait(420);
    busy = false;
    await zoomOut();
    if (boxes[cur].mechs.every((x) => x.solved)) await onCleared();
    else say(pick(['Nice! Look around the box for another glowing lamp.', 'That part is open. Turn the box to find the next one.', 'Great reasoning! What else is still locked?']), 5000);
  } else {
    m.wrong += 1;
    if (floorNum === 3) underWrong += 1;
    Snd.wrong();
    const h = m.q.hints[Math.min(m.wrong - 1, m.q.hints.length - 1)];
    feedback(`Not quite. Pip's hint: ${h}`, 'bad');
    say(h, 9000, { hint: true });
    const g = m.inner;
    tween(380, (p) => { g.position.x = Math.sin(p * Math.PI * 6) * 0.02 * (1 - p); });
  }
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function solveAnim(m, anim) {
  m.lampMat.emissive.setHex(0x3ff0d0);
  m.lampMat.emissiveIntensity = 2.2;
  const dz = m.drawer ? 0.45 : -0.03;
  const g = m.inner;
  if (!anim) { g.position.z = dz; return Promise.resolve(); }
  return tween(m.drawer ? 800 : 350, (p) => { g.position.z = dz * p; });
}

function floatPickup(mesh, y) {
  mesh.position.set(0.4, y, 0.5);
  scene.add(mesh);
  tween(800, (p) => {
    mesh.position.y = y + p * 0.75;
    mesh.position.x = 0.4 + p * 0.45;
    mesh.rotation.y = p * 2.4;
  }).then(() => scene.remove(mesh));
}
function awardSlip() {
  if (!P().code) P().code = makeCode();
  const dial = boxes[2] && boxes[2].mechs.find((m) => m.needsCode);
  if (dial && !dial.solved && !P().used.includes('ledgerSlip')) {
    if (!dial.mathQ || dial.codeStage) dial.mathQ = dial.mathQ || dial.q;
    if (!dial.codeStage) {
      dial.mathQ = dial.q;
      dial.codeStage = true;
      dial.q = clueQuestion('ledgerSlip', P().code, null);
    }
  }
  giveItem('ledgerSlip');
}
async function openLid(b) {
  await wait(180);
  const az0 = cam.az;
  const el0 = cam.el;
  await tween(520, (p) => { cam.az = lerp(az0, 0.4, p); cam.el = lerp(el0, 0.55, p); orbitPos(cam.pos); });
  Snd.open();
  await tween(1000, (p) => { b.lid.rotation.x = -1.95 * p; });
}
async function closeLid(b, animate) {
  const r0 = b.lid.rotation.x;
  if (animate && r0 < -0.01) {
    await tween(480, (p) => { b.lid.rotation.x = r0 * (1 - p); });
    Snd.click();
  }
  b.lid.rotation.x = 0;
}
async function pullBack(b) {
  const tt = new THREE.Vector3(0, restY(b) * 0.9, 0);
  const d1 = overviewDist(b) * 1.15;
  const p0 = cam.pos.clone();
  const t0 = cam.target.clone();
  const el0 = cam.el;
  const d0 = cam.dist;
  await tween(520, (p) => {
    cam.el = lerp(el0, 0.5, p);
    cam.dist = lerp(d0, d1, p);
    cam.target.lerpVectors(t0, tt, p);
    const dest = orbitPos();
    cam.pos.lerpVectors(p0, dest, p);
  });
}
function boxState(i) {
  if (!boxes.length) return 'dormant';
  if (P().done || i < cur) return 'solved';
  if (i === cur) return 'active';
  return 'dormant';
}
function answersMatch(m) {
  const a = m.q.answer;
  if (Array.isArray(a)) return Array.isArray(m.value) && a.length === m.value.length && a.every((n, i) => n === m.value[i]);
  return m.value === a;
}
function refreshArchiveBadge() {
  const el = $('fragcount');
  if (el) el.textContent = `${save.fragments.length}/10`;
}
function shakeBox(b) {
  if (!b) return;
  art.shake(b.index);
}
async function enterInspect(i) {
  if (!boxes[i] || prologueOn) return;
  if (boxState(i) === 'dormant') {
    shakeBox(boxes[i]);
    say('That one is still asleep.', 5000, { hint: true });
    return;
  }
  if (view === 'inspect' && focus === i && mode === 'overview') return;
  if (mode === 'zoom') await zoomOut();
  busy = true;
  focus = i;
  const b = boxes[i];
  const d = b.display;
  if (!clearing) b.lid.rotation.x = 0; // re-inspecting a solved box: lid closed, lamps still lit
  // The box is inspected on its own, centred, over the dimmed painting. It never travels through the room.
  d.position.set(0, 0, 0);
  d.rotation.set(0, 0, 0);
  d.scale.setScalar(0.001);
  camera.fov = 38;
  cam.az = 0.55;
  cam.el = 0.4;
  cam.target.set(0, restY(b) * 0.85, 0);
  cam.dist = overviewDist(b);
  orbitPos(cam.pos);
  cam.offY = 0;
  if (camera.view?.enabled) camera.clearViewOffset();
  if (hemi) hemi.intensity = 1.2;
  view = 'inspect';
  mode = 'overview';
  setViewClass();
  art.setMode('inspect');
  const zoom = art.zoomTo(i);
  await wait(240);
  await tween(520, (p) => {
    const e = 1 - (1 - p) ** 3;
    d.scale.setScalar(lerp(0.62, 1, e));
    d.position.y = lerp(-0.35, 0, e);
    d.rotation.y = lerp(-0.5, 0, e);
  });
  await zoom;
  busy = false;
  refreshHud();
}
async function exitInspect() {
  if (view !== 'inspect') return;
  if (mode === 'zoom') await zoomOut();
  if (mode === 'casket') return;
  busy = true;
  const b = boxes[focus];
  const d = b.display;
  const zoom = art.zoomOut();
  await tween(360, (p) => {
    d.scale.setScalar(lerp(1, 0.6, p));
    d.position.y = lerp(0, -0.3, p);
  });
  d.visible = false;
  if (!clearing) b.lid.rotation.x = 0;
  view = 'room';
  mode = 'overview';
  cam.offY = 0;
  setViewClass();
  await zoom;
  const home = b.home;
  d.position.set(home.x, home.y, home.z);
  d.rotation.set(0, home.yaw, 0);
  d.scale.setScalar(home.s);
  if (hemi) hemi.intensity = 1.25;
  art.setMode('room');
  busy = false;
  applyRoomCamera();
  refreshHud();
}
function checkUnder() {
  if (view !== 'inspect' || cam.el > -0.35) return;
  const b = boxes[focus];
  if (!b) return;
  b.mechs.forEach((m) => { if (m.under && !m.revealed && !m.solved) revealUnder(m); });
}
function revealUnder(m) {
  m.revealed = true;
  if (m.underCover) {
    const z0 = m.underCover.position.z;
    tween(400, (p) => { m.underCover.position.z = lerp(z0, z0 + 0.4, p); });
  }
  if (floorNum === 2) playBeat('f2.b3');
  else say('A hidden panel! Gears hide on the bottom of gear boxes, funny!', 6000, { story: true });
  refreshHud();
}
function playBeat(id, opt = {}) {
  const beat = BEATS[id];
  if (!beat) return;
  if (!opt.replay && save.story.seen.includes(id)) return;
  if (!opt.replay) { see(save, id); persist(); }
  const lines = beat.lines.slice();
  const step = () => {
    const line = lines.shift();
    if (!line) return;
    say(line, 6200, { story: true, force: true });
    if (lines.length) setTimeout(step, 2600);
  };
  step();
}
async function nestToNext(b) {
  if (view === 'inspect') await exitInspect();
  const nb = boxes[cur + 1];
  if (!nb) return;
  const id = b.def.reward === 'casket' ? 'copperGear' : b.def.reward;
  await art.fly(b.index, nb.index, id);
  cur += 1;
  P().box = cur;
  persist();
  mode = 'overview';
  view = 'room';
  current = null;
  cam.offY = 0;
  if (camera.view?.enabled) camera.clearViewOffset();
  applyRoomCamera();
  refreshHud();
  say(nb.def.intro, 9000);
}
async function presentCasket(b) {
  const c = b.casket;
  c.setQuestion(generate('casket'));
  c.wrong = 0;
  c.done = false;
  c.drawer.position.z = 0.34;
  c.gear.visible = false;
  c.gear.position.y = 0.14;
  c.group.visible = true;
  c.group.position.set(0, -0.15, 0);
  await tween(900, (p) => { c.group.position.y = lerp(-0.15, 1.7, p); });
  const focus = new THREE.Vector3();
  c.group.getWorldPosition(focus);
  const dest = focus.clone().add(new THREE.Vector3(0, 0.12, 1.25));
  const p0 = cam.pos.clone();
  const t0 = cam.target.clone();
  await tween(640, (p) => { cam.pos.lerpVectors(p0, dest, p); cam.target.lerpVectors(t0, focus, p); });
  mode = 'casket';
  $('ptitle').textContent = 'The Hidden Casket';
  $('pcomp').textContent = c.q.competency;
  $('pq').textContent = c.q.prompt;
  $('phow').textContent = 'Tap the key with the right answer.';
  feedback('');
  $('try').hidden = true;
  $('back').hidden = true;
  ui.panel.hidden = false;
  ui.tip.hidden = true;
  ui.pip.classList.add('hide');
}
function showRewards(anim) {
  if (rewards) return;
  rewards = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshStandardMaterial({ color: 0x9ffff0, emissive: 0x2fd6bd, emissiveIntensity: 1.4, metalness: 0.2, roughness: 0.15 }));
  gem.scale.set(0.8, 1.35, 0.8);
  gem.position.x = -0.34;
  rewards.add(gem);
  const key = makeKey(M.gold);
  key.scale.setScalar(2.5);
  key.position.x = 0.4;
  rewards.add(key);
  rewards.add(new THREE.PointLight(0x3ff0d0, 5, 6));
  rewards.position.y = anim ? restY(boxes[3]) : sizeOf(boxes[3]) + 0.55;
  scene.add(rewards);
}
function awardReceipt() {
  const q = generate('receiptTotal');
  P().code = q.answer;
  P().parts = q.numbers;
  const dial = boxes[2] && boxes[2].mechs.find((m) => m.clue === 'receiptTape');
  if (dial && !dial.solved) dial.q = clueQuestion('receiptTape', P().code, P().parts);
  giveItem('receiptTape');
}
function awardChart() {
  const q = generate('chartProduct');
  P().code = q.answer;
  P().parts = { a: q.a, b: q.b };
  const dial = boxes[2] && boxes[2].mechs.find((m) => m.clue === 'teethChart');
  if (dial && !dial.solved) dial.q = clueQuestion('teethChart', P().code, P().parts);
  giveItem('teethChart');
}
function showSkip(on) {
  const b = $('storyskip');
  if (b) b.hidden = !on;
}
function showToast(floor) {
  const t = $('toast');
  if (!t) return;
  $('toasttitle').textContent = `◈ Fragment ${ROMAN[floor.fragment - 1]} — ${floor.fragmentName}`;
  $('toastbody').textContent = floor.n < 3 ? 'The floor door is open.' : 'The Division Mill is next. Floor 4 is still being built.';
  t.hidden = false;
}
async function claimFragment(b) {
  const floor = floorDef();
  skipSeq = false;
  showSkip(true);
  giveItem(`fragment${floor.fragment}`);
  giveItem(floor.key);
  if (!save.placed.includes(floor.fragment)) save.placed.push(floor.fragment);
  P().done = true;
  P().box = 3;
  see(save, floor.claim);
  persist();
  const lines = (BEATS[floor.claim] && BEATS[floor.claim].lines) || [];
  if (!REDUCE && lines[0]) say(lines[0], 4200, { story: true, force: true });
  if (!skipSeq) await art.flyToDoor(b.index);
  room.crestMat.emissive.setHex(0x3ff0d0);
  room.crestMat.emissiveIntensity = 1.6;
  if (room.socket.material.emissive) {
    room.socket.material.emissive.setHex(0x3ff0d0);
    room.socket.material.emissiveIntensity = 2;
  }
  room.movers.forEach((obj) => { obj.userData.spin = true; });
  if (lines[1] && !skipSeq && !REDUCE) say(lines[1], 4200, { story: true, force: true });
  Snd.chime();
  room.door.rotation.y = 1.7;
  refreshHud();
  if (!skipSeq) await art.openDoor();
  if (floor.n === 3 && room.stair) room.stair.visible = true;
  showSkip(false);
  if (REDUCE) {
    $('donetext').textContent = ENDING;
    $('done').hidden = false;
  } else showToast(floor);
  if (floor.n === 3) playBeat('f3.teaser');
  refreshHud();
  refreshBag();
}
async function onCleared() {
  if (clearing) return;
  clearing = true;
  busy = true;
  try {
    const b = boxes[cur];
    const reward = b.def.reward;
    if (reward === 'brassKey') giveItem('brassKey');
    if (reward === 'ledgerSlip') awardSlip();
    if (reward === 'countingWheel') giveItem('countingWheel');
    if (reward === 'receiptTape') awardReceipt();
    if (reward === 'glassBead') giveItem('glassBead');
    if (reward === 'bronzeCog') giveItem('bronzeCog');
    if (reward === 'teethChart') awardChart();
    if (reward === 'masterCog') giveItem('masterCog');
    if (b.def.beat) playBeat(b.def.beat);
    say(b.def.opened, 7000, { story: !!b.def.beat });
    await openLid(b);
    if (reward === 'casket' && !hasItem('copperGear')) {
      await presentCasket(b);
      return;
    }
    busy = false;
    await wait(420);
    await closeLid(b, true); // unlock celebration over: the box settles closed
    if (reward === 'fragment') {
      if (view === 'inspect') await exitInspect();
      await claimFragment(b);
      return;
    }
    await nestToNext(b);
  } finally {
    clearing = false;
    busy = false;
  }
}

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let pd = null;
let dragMech = null;
let touchStamp = 0;
function shown(obj) {
  let o = obj;
  while (o && o !== scene) {
    if (!o.visible && !(o.material && o.material === M.hit)) return false;
    o = o.parent;
  }
  return true;
}
function slotOf(obj) {
  let o = obj;
  while (o) {
    if (o.userData && o.userData.slot) return o.userData.slot;
    o = o.parent;
  }
  return null;
}
function choiceIndex(obj) {
  let o = obj;
  while (o) {
    if (o.userData && o.userData.choice != null) return o.userData.choice;
    o = o.parent;
  }
  return null;
}
function pickAtXY(x, y) {
  applyCamera();
  const r = canvas.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const targetBox = boxes[view === 'inspect' ? focus : cur];
  if (!targetBox) return null;
  const hits = ray.intersectObject(targetBox.group, true);
  for (const h of hits) {
    if (!shown(h.object)) continue;
    return { obj: h.object, point: h.point, mech: h.object.userData.mech || null, tag: h.object.userData.tag || null };
  }
  return null;
}
function hitPip(x, y) {
  if (!pip || view !== 'inspect') return false;
  applyCamera();
  const r = canvas.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObject(pip.root, true).some((h) => shown(h.object));
}
function onTapXY(x, y) {
  if (busy || prologueOn || titleOn) return;
  if (hitPip(x, y)) { whereNext(); return; }
  if (view === 'room') return; // the painted room's hotspots handle these taps
  const h = pickAtXY(x, y);
  if (mode === 'casket') {
    const i = h ? choiceIndex(h.obj) : null;
    if (i != null && boxes[cur].casket) boxes[cur].casket.choose(i);
    return;
  }
  if (mode === 'overview') {
    if (!h) return;
    const slot = slotOf(h.obj);
    if (slot) { selectSlot(slot); return; }
    if (!h.mech) return;
    if (h.mech.solved) { say('That part is already open. Find a lamp that is still glowing orange.', 4000); return; }
    if (!h.mech.isReady()) {
      if (h.mech.under && !h.mech.revealed) say('Tilt the box down. That panel is still shut.', 5000, { hint: true });
      else selectSlot(h.mech.lock || boxes[focus].def.needsItem || 'copperGear');
      return;
    }
    zoomTo(h.mech);
  } else if (mode === 'zoom' && h?.mech === current && h.tag && !current.solved) current.act(h.tag);
}
function onDoor() {
  if (save.placed.includes(floorNum)) {
    if (floorNum < 3) mountFloor(floorNum + 1);
    else showTeaser();
    return;
  }
  say('The floor door opens when this floor\'s Fragment sits in the crest.', 6000, { hint: true });
}
function showTeaser() {
  const t = $('teaser');
  if (t) t.hidden = false;
  else say('Something is grinding upstairs. The Division Mill is coming soon.', 7000, { story: true });
}
function beginPointer(x, y, kind, pointerId) {
  Snd.unlock();
  if (prologueOn || titleOn) return;
  if ($('archivepop') && !$('archivepop').hidden) { $('archivepop').hidden = true; return; }
  if (pd) return;
  pd = { x, y, t: performance.now(), id: pointerId, kind, moved: 0 };
  if (kind !== 'touch' && pointerId != null) { try { canvas.setPointerCapture(pointerId); } catch (e) { /* ignore */ } }
  if (mode === 'zoom' && !busy) {
    const h = pickAtXY(x, y);
    if (h && h.mech === current && h.tag?.a === 'token') dragMech = current;
  }
}
function movePointer(x, y, pointerId) {
  if (!pd || (pointerId != null && pd.id != null && pointerId !== pd.id)) return;
  const dx = x - pd.x;
  const dy = y - pd.y;
  pd.moved += Math.abs(dx) + Math.abs(dy);
  pd.x = x;
  pd.y = y;
  if (dragMech) {
    applyCamera();
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(dragMech.inner.matrixWorld);
    const p0 = new THREE.Vector3();
    dragMech.inner.getWorldPosition(p0);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, p0), hit)) dragMech.dragX(dragMech.inner.worldToLocal(hit).x);
  } else if (view === 'inspect' && mode === 'overview' && !busy) {
    cam.az -= dx * 0.009;
    cam.el = Math.max(-0.95, Math.min(1.25, cam.el + dy * 0.006));
    orbitPos(cam.pos);
    checkUnder();
  } else if (view === 'room' && !busy) {
    roomPar.az = Math.max(-0.14, Math.min(0.14, roomPar.az - dx * 0.004));
    roomPar.el = Math.max(-0.07, Math.min(0.07, roomPar.el + dy * 0.003));
  }
}
function finishPointer(x, y, pointerId, cancel) {
  if (!pd || (pointerId != null && pd.id != null && pointerId !== pd.id)) return;
  const tap = !cancel && pd.moved < 12 && performance.now() - pd.t < 700;
  if (dragMech) {
    const m = dragMech;
    dragMech = null;
    if (tap) { const h = pickAtXY(x, y); if (h?.tag) m.act(h.tag); }
    else m.dragEnd();
  } else if (tap) onTapXY(x, y);
  pd = null;
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' || performance.now() - touchStamp < 500) return;
  beginPointer(e.clientX, e.clientY, 'pointer', e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!pd || pd.kind === 'touch' || e.pointerType === 'touch') return;
  movePointer(e.clientX, e.clientY, e.pointerId);
});
canvas.addEventListener('pointerup', (e) => {
  if (!pd || pd.kind === 'touch' || e.pointerType === 'touch') return;
  finishPointer(e.clientX, e.clientY, e.pointerId, false);
});
canvas.addEventListener('pointercancel', (e) => {
  if (!pd || pd.kind === 'touch' || e.pointerType === 'touch') return;
  finishPointer(e.clientX, e.clientY, e.pointerId, true);
});
canvas.addEventListener('touchstart', (e) => {
  if (!e.changedTouches.length) return;
  e.preventDefault();
  touchStamp = performance.now();
  const t = e.changedTouches[0];
  beginPointer(t.clientX, t.clientY, 'touch', t.identifier);
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  if (!pd || pd.kind !== 'touch') return;
  e.preventDefault();
  const t = e.touches[0] || e.changedTouches[0];
  if (t) movePointer(t.clientX, t.clientY, t.identifier);
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
  if (!pd || pd.kind !== 'touch') return;
  e.preventDefault();
  touchStamp = performance.now();
  const t = e.changedTouches[0];
  finishPointer(t.clientX, t.clientY, t.identifier, false);
}, { passive: false });
canvas.addEventListener('touchcancel', (e) => {
  if (!pd || pd.kind !== 'touch') return;
  touchStamp = performance.now();
  const t = e.changedTouches[0];
  finishPointer(t ? t.clientX : pd.x, t ? t.clientY : pd.y, t ? t.identifier : pd.id, true);
}, { passive: false });

$('back').addEventListener('click', () => { if (!busy && mode === 'zoom') zoomOut(); });
$('try').addEventListener('click', () => { if (!busy && current) submit(current); });
$('snd').textContent = Snd.on ? '🔊' : '🔇';
$('snd').addEventListener('click', () => { Snd.unlock(); $('snd').textContent = Snd.toggle() ? '🔊' : '🔇'; });
let armed = 0;
$('restart').addEventListener('click', () => {
  if (performance.now() - armed < 3000) {
    resetProgress(localStorage);
    location.reload();
    return;
  }
  armed = performance.now();
  $('restart').classList.add('arm');
  say('Tap ↺ again to restart the Archive from the prologue.', 3000);
  setTimeout(() => $('restart').classList.remove('arm'), 3000);
});
$('again').addEventListener('click', () => {
  resetProgress(localStorage);
  location.reload();
});
addEventListener('resize', resize);
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('settings') && !$('settings').hidden) { closeSettings(); return; }
  if (busy || titleOn) return;
  if (mode === 'zoom') zoomOut();
  else if (view === 'inspect') exitInspect();
});

function pipTarget(out) {
  if (pipOverride) return out.copy(pipOverride.pos);
  const b = boxes[view === 'room' ? cur : focus] || boxes[cur];
  if (!b) return out.set(0, 2, 2);
  if (view === 'room') {
    b.display.getWorldPosition(out);
    out.x -= 0.85;
    out.y += 0.95;
    out.z += 0.7;
    return out;
  }
  const sc = b.def.scale;
  if (pip.nudge && performance.now() > pip.nudgeUntil) pip.nudge = null;
  if (mode === 'zoom' && current) {
    const c = new THREE.Vector3();
    current.inner.getWorldPosition(c);
    const n = new THREE.Vector3(...FACE[current.face].n);
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(n, up);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    return out.copy(c).addScaledVector(n, 0.28 * sc).addScaledVector(right, current.w * sc * 0.7).addScaledVector(up, current.h * sc * 0.15);
  }
  if (mode === 'casket' && b.casket) {
    b.casket.group.getWorldPosition(out);
    out.x += sizeOf(b) * 0.85;
    out.y += sizeOf(b) * 0.35;
    return out;
  }
  const radius = sizeOf(b) * 0.82;
  const az = cam.az - 1.05;
  out.set(Math.sin(az) * radius, restY(b) + sizeOf(b) * 0.18, Math.cos(az) * radius);
  if (pip.nudge && FACE[pip.nudge]) {
    out.x += FACE[pip.nudge].n[0] * radius * 0.45;
    out.y += (FACE[pip.nudge].n[1] || 0) * radius * 0.3;
    out.z += FACE[pip.nudge].n[2] * radius * 0.45;
  }
  return out;
}
function updatePip(t) {
  if (!pip || !boxes.length) return;
  const sc = (boxes[focus] || boxes[cur]).def.scale;
  const zooming = mode === 'zoom' || mode === 'casket';
  const targetScale = pipOverride ? pipOverride.scale : view === 'room' ? 1.15 : sc * (zooming ? 0.62 : 1);
  const nextScale = pip.placed ? lerp(pip.root.scale.x, targetScale, 0.15) : targetScale;
  pip.root.scale.setScalar(nextScale);
  const hinting = performance.now() < pipHintUntil;
  pip.light.distance = 1.15 * Math.max(nextScale, 0.4);
  pip.light.intensity = pipOverride ? (pipOverride.dim ? 0.2 : 2.2) : hinting ? 1.7 : 1.05;
  const target = pipTarget(new THREE.Vector3());
  if (!pip.placed) { pip.base.copy(target); pip.placed = true; }
  else pip.base.lerp(target, 0.12);
  const amp = (hinting ? 0.16 : 0.05) * Math.max(sc, 0.45);
  pip.root.position.copy(pip.base);
  pip.root.position.y += Math.sin(t * (hinting ? 11 : 2.4)) * amp;
  pip.root.position.x += Math.cos(t * 0.7) * 0.04 * sc;
  const flap = Math.sin(t * (hinting ? 22 : 14)) * (hinting ? 0.62 : 0.4);
  pip.wings[0].rotation.z = -(0.42 + flap);
  pip.wings[1].rotation.z = 0.42 + flap;
  pip.cog.rotation.z = t * 1.7;
  pip.inner.lookAt(camera.position);
}

const clock = new THREE.Clock();
function frame() {
  const now = performance.now();
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    const p = Math.min(1, (now - tw.t0) / tw.ms);
    tw.fn(tw.e(p));
    if (p >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  const t = clock.getElapsedTime();
  boxes.forEach((b, i) => {
    const state = boxState(i);
    b.mechs.forEach((m) => {
      if (!m.lampMat) return;
      if (m.solved || state === 'solved') {
        m.lampMat.emissive.setHex(0x3ff0d0);
        m.lampMat.emissiveIntensity = 1.4;
        return;
      }
      const ready = state === 'active' && m.isReady();
      m.lampMat.emissive.setHex(ready ? 0xffa630 : 0x163840);
      m.lampMat.emissiveIntensity = ready ? 0.7 + Math.sin(t * 3 + m.w) * 0.5 : 0.2;
    });
    if (b.slot && b.slot.seated) b.slot.gear.rotation.y = t * 0.7;
  });
  boxes.forEach((b, i) => { b.display.visible = (view === 'inspect' && i === focus) || (view === 'title' && i === 0); });
  if (pip) pip.root.visible = view === 'inspect';
  if (room) {
    room.root.visible = false;
    room.spots.forEach((spot, i) => {
      const state = boxState(i);
      spot.intensity = state === 'active' ? 9 : state === 'solved' ? 1.5 : 0;
    });
    const spinning = save.placed.includes(floorNum);
    room.movers.forEach((obj, i) => {
      if (obj.userData.spin || spinning) obj.rotation.z += (0.006 + (i % 3) * 0.002) * (obj.userData.dir || 1);
    });
  }
  if (prologue) {
    prologue.update(t);
    pipOverride = prologue.pipPose(pipPoseTmp);
  }
  if (view === 'room' && !busy) applyRoomCamera();
  else if (view === 'title') applyTitleCamera(t);
  if (rewards) rewards.rotation.y = t * 1.1;
  applyCamera();
  updatePip(t);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

function applyCamera() {
  camera.position.copy(cam.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(cam.target);
  if (cam.offY > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, cam.offY, innerWidth, innerHeight);
  else if (camera.view?.enabled) camera.clearViewOffset();
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}
function screenOf(vec) {
  applyCamera();
  const v = vec.clone();
  v.project(camera);
  const r = canvas.getBoundingClientRect();
  return { x: (v.x * 0.5 + 0.5) * r.width + r.left, y: (-v.y * 0.5 + 0.5) * r.height + r.top, ndcZ: v.z };
}

const sharedMats = new Set([M.brass, M.darkBrass, M.gold, M.copper, M.iron, M.felt, M.bead, M.hit]);
function disposeTree(root) {
  if (!root) return;
  const mats = new Set();
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    const list = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
    list.forEach((mat) => { if (mat && !sharedMats.has(mat) && !isShared(mat)) mats.add(mat); });
  });
  mats.forEach((mat) => {
    if (mat.map && mat.map !== woodTex && mat.map !== tableTex) mat.map.dispose();
    mat.dispose();
  });
}
function disposeFloor() {
  if (room) { room.dispose(); room = null; }
  boxes.forEach((b) => { disposeTree(b.display); scene.remove(b.display); });
  boxes = [];
  if (rewards) { disposeTree(rewards); scene.remove(rewards); rewards = null; }
}
function restoreFloor() {
  if (floorNum === 1 && !P().done && P().box >= 2 && P().box < 3 && P().items.includes('copperGear')) P().box = 3;
  cur = P().done ? 3 : P().box;
  focus = cur;
  boxes.forEach((b, i) => {
    b.lid.rotation.x = 0; // a solved box rests closed; the lid only opens during its unlock celebration
    b.mechs.forEach((m) => {
      if (P().done || P().solved.includes(m.id)) { m.solved = true; solveAnim(m, false); }
      if (m.lock && P().used.includes(m.lock)) { m.unlocked = true; seatKey(m); }
      if (m.under && (m.solved || P().done)) { m.revealed = true; if (m.underCover) m.underCover.visible = false; }
    });
    if (b.slot && P().used.includes(b.slot.itemId)) {
      b.slot.gear.visible = true;
      b.slot.empty.visible = false;
      b.slot.gear.position.y = 0.05;
      b.slot.seated = true;
    }
  });
  if (room && save.placed.includes(floorNum)) {
    room.door.rotation.y = 1.7;
    room.crestMat.emissive.setHex(0x3ff0d0);
    room.crestMat.emissiveIntensity = 1.5;
    room.movers.forEach((obj) => { obj.userData.spin = true; });
    if (floorNum === 3 && room.stair) room.stair.visible = true;
  }
}
function mountFloor(n, opt = {}) {
  disposeFloor();
  floorNum = n;
  save.floor = n;
  const def = floorDef();
  scene.fog.color.set(def.theme.fog);
  sun.color.set(def.theme.keyLight);
  fill.color.set(def.theme.accent);
  room = buildRoom({ ...def.theme, numeral: def.numeral });
  room.root.visible = false; // kept for state (crest/door) only; the room itself is the painting
  scene.add(room.root);
  art.setScene(n);
  art.setMode('room');
  buildBoxes();
  restoreFloor();
  view = 'room';
  mode = 'overview';
  underWrong = 0;
  roomPar.az = 0;
  roomPar.el = 0;
  applyRoomCamera();
  setViewClass();
  persist();
  refreshHud();
  refreshBag();
  if (!opt.quiet && def.enter) playBeat(def.enter);
}
function renderArchive() {
  const pop = $('archivepop');
  if (!pop) return;
  const tab = pop.dataset.tab || 'floors';
  $('tabfloors').classList.toggle('on', tab === 'floors');
  $('tabfrags').classList.toggle('on', tab !== 'floors');
  $('floormap').hidden = tab !== 'floors';
  $('codex').hidden = tab === 'floors';
  const map = $('floormap');
  map.innerHTML = '';
  const heart = document.createElement('div');
  heart.className = 'heart';
  heart.innerHTML = `<b>The Heart of the Archive</b><div class="dots">${ROMAN.map((_, i) => `<i class="${save.fragments.includes(i + 1) ? 'on' : ''}"></i>`).join('')}</div>`;
  map.appendChild(heart);
  TOWER.forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const open = f.n <= 3 && (f.n === 1 || save.placed.includes(f.n - 1));
    const prog = save.floors[f.n];
    const solved = !prog ? 0 : prog.done ? 4 : prog.box;
    btn.className = `ftile${open ? ' open' : ' locked'}${f.n === floorNum ? ' here' : ''}`;
    if (f.teaser) btn.textContent = 'IV · The Division Mill — coming soon';
    else if (!open) btn.textContent = `${ROMAN[f.n - 1]} · ?`;
    else btn.textContent = `${ROMAN[f.n - 1]} · ${f.name} · ${solved}/4${save.fragments.includes(f.n) ? ' ◈' : ''}`;
    btn.addEventListener('click', () => {
      if (f.teaser) { showTeaser(); return; }
      if (!open) { say('That door is still locked.', 4000, { hint: true }); return; }
      pop.hidden = true;
      if (f.n !== floorNum) mountFloor(f.n);
      if (titleOn) enterTitle();
    });
    map.appendChild(btn);
  });
  const codex = $('codex');
  codex.innerHTML = '';
  FRAGMENT_CODEX.forEach((frag) => {
    const got = save.fragments.includes(frag.n);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `socket${got ? ' got' : ''}`;
    const memory = got && frag.beat && BEATS[frag.beat] ? BEATS[frag.beat].memory : `Floor ${frag.n}`;
    card.innerHTML = got ? `<b>${ROMAN[frag.n - 1]} · ${frag.name}</b><small>${memory}</small>` : `<b>${ROMAN[frag.n - 1]}</b><small>Floor ${frag.n}</small>`;
    if (got && frag.beat) card.addEventListener('click', () => { playBeat(frag.beat, { replay: true }); pop.hidden = true; });
    codex.appendChild(card);
  });
  const replay = document.createElement('button');
  replay.type = 'button';
  replay.textContent = '▶ Replay prologue';
  replay.addEventListener('click', () => { pop.hidden = true; runPrologue(); });
  codex.appendChild(replay);
}
function openArchive(tab) {
  const pop = $('archivepop');
  if (!pop) return;
  pop.hidden = false;
  pop.dataset.tab = tab || 'floors';
  renderArchive();
}
let prologue = null;
let pipOverride = null;
const pipPoseTmp = new THREE.Vector3();
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
async function runPrologue(opt = {}) {
  const bar = $('prologue');
  if (!bar || prologue) return;
  prologueOn = true;
  document.body.classList.add('prologue-on');
  bar.hidden = false;
  const badge = bar.querySelector('.badge');
  const fade = $('fade');
  // Dedicated story scene: the cracked Heartstone at the Archive Door.
  prologue = {
    root: new THREE.Group(),
    camera: { fov: 38, pos: new THREE.Vector3(0, 2, 9), target: new THREE.Vector3(0, 2, 0) },
    update() {},
    pipPose() { return null; },
    setStage(st) { art.prologueStage(st); },
  };
  scene.add(prologue.root);
  art.setScene('prologue');
  art.setMode('prologue');
  if (room) room.root.visible = false;
  boxes.forEach((b) => { b.display.visible = false; });
  const fogC = scene.fog.color.getHex();
  scene.fog.color.set(0x0c0806);
  sun.intensity = 0.9;
  if (hemi) hemi.intensity = 0.45;
  const fillI = fill.intensity;
  fill.intensity = 1.5;
  view = 'prologue';
  setViewClass();
  camera.fov = prologue.camera.fov;
  cam.pos.copy(prologue.camera.pos);
  cam.target.copy(prologue.camera.target);
  cam.offY = 0;
  pip.placed = false;
  prologue.setStage('heart', clock.getElapsedTime());

  const script = [
    { who: 'Archive', text: 'Deep in the Archive of Wonders, the Heartstone kept every room glowing.', stage: 'heart', ms: 3200 },
    { who: 'Archive', text: 'Then came the Great Hiccup. CRACK! The Heartstone broke into 10 golden Fragments!', stage: 'scatter', ms: 3400 },
    ...BEATS['p0.coldopen'].lines.map((text) => ({ who: 'Pip', text, stage: 'wake', ms: 2800 })),
    ...BEATS['p1.premise'].lines.map((text) => ({ who: 'Pip', text, stage: 'wake', ms: 3000 })),
  ];
  let stop = false;
  const skipBtn = $('proskip');
  const next = (ms) => new Promise((res) => {
    const timer = setTimeout(res, ms);
    const go = () => { clearTimeout(timer); res(); };
    bar.onclick = (e) => { if (e.target === skipBtn) return; go(); };
    if (skipBtn) skipBtn.onclick = (e) => { e.stopPropagation(); stop = true; go(); };
  });
  let stage = 'heart';
  for (const line of script) {
    if (stop) break;
    if (line.stage !== stage) {
      stage = line.stage;
      prologue.setStage(stage, clock.getElapsedTime());
      if (stage === 'scatter') Snd.open();
      if (stage === 'wake') Snd.chime();
    }
    if (badge) {
      badge.textContent = line.who === 'Pip' ? 'Pip' : '◈';
      badge.classList.toggle('narr', line.who !== 'Pip');
    }
    $('protext').textContent = line.text;
    await next(line.ms);
  }
  see(save, 'p0.coldopen');
  see(save, 'p1.premise');
  persist();
  // warm crossfade into Floor 1
  if (fade) { fade.classList.add('on'); await sleep(650); }
  bar.hidden = true;
  bar.onclick = null;
  scene.remove(prologue.root);
  disposeTree(prologue.root);
  prologue = null;
  pipOverride = null;
  pip.placed = false;
  if (room) room.root.visible = true;
  boxes.forEach((b) => { b.display.visible = true; });
  scene.fog.color.setHex(fogC);
  art.endPrologue();
  art.setScene(floorNum);
  art.setMode('room');
  sun.intensity = 3.6;
  if (hemi) hemi.intensity = 1.25;
  fill.intensity = fillI;
  view = 'room';
  mode = 'overview';
  applyRoomCamera();
  prologueOn = false;
  setViewClass();
  syncArt();
  document.body.classList.remove('prologue-on');
  if (opt.to === 'title') enterTitle(); // the warm crossfade lifts onto the title screen
  if (fade) { await sleep(120); fade.classList.remove('on'); }
  if (opt.to !== 'title' && boxes[0]) say(boxes[cur].def.intro, 8000);
}

// ---------- Title screen: Prologue -> title -> Play / Continue ----------
let titleOn = false;
let titleBusy = false;
function updateTitle() {
  const card = titleReadout({ ...save, floor: floorNum });
  $('tfloor').textContent = card.floorText;
  $('tfrags').textContent = card.fragmentText;
  $('tplay').textContent = card.label;
  const on = Snd.on;
  const ts = $('tsnd');
  ts.classList.toggle('muted', !on);
  ts.setAttribute('aria-pressed', String(on));
  ts.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
  const ss = $('ssound');
  ss.textContent = on ? 'On' : 'Off';
  ss.setAttribute('aria-pressed', String(on));
  $('snd').textContent = on ? '🔊' : '🔇';
}
function enterTitle() {
  titleOn = true;
  titleBusy = false;
  current = null;
  mode = 'overview';
  view = 'title';
  if (hemi) hemi.intensity = 1.25;
  boxes.forEach((b) => { b.lid.rotation.x = 0; });
  document.body.classList.add('title-on');
  setViewClass();
  art.setScene(floorNum);
  art.setMode('title');
  updateTitle();
  const t = $('title');
  t.classList.remove('leaving');
  $('settings').hidden = true;
  t.hidden = false;
}
// The slowly turning chest sits right-of-centre on desktop and above the menu on phones.
function applyTitleCamera(t) {
  const b = boxes[0];
  if (!b) return;
  const portrait = innerHeight > innerWidth;
  camera.fov = 34;
  camera.aspect = innerWidth / innerHeight;
  cam.az = 0;
  cam.el = portrait ? 0.32 : 0.27;
  cam.offY = 0;
  cam.dist = overviewDist(b) * (portrait ? 0.9 : 1.08);
  cam.target.set(0, restY(b) * 0.85, 0);
  orbitPos(cam.pos);
  const halfH = cam.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfW = halfH * camera.aspect;
  const d = b.display;
  d.scale.setScalar(1);
  d.position.set(portrait ? 0 : halfW * 0.5, (portrait ? halfH * 0.2 : -halfH * 0.02) + Math.sin(t * 0.9) * 0.035, 0);
  d.rotation.set(0, 0.62 + t * 0.2, 0);
}
function resetBoxHomes() {
  boxes.forEach((b) => {
    const h = b.home;
    b.display.position.set(h.x, h.y, h.z);
    b.display.rotation.set(0, h.yaw, 0);
    b.display.scale.setScalar(h.s);
  });
}
async function hideTitle() {
  const t = $('title');
  t.classList.add('leaving');
  await sleep(520);
  t.hidden = true;
  t.classList.remove('leaving');
  titleOn = false;
  document.body.classList.remove('title-on');
  resetBoxHomes();
}
async function playFromTitle() {
  if (!titleOn || titleBusy) return;
  titleBusy = true;
  Snd.unlock();
  Snd.chime();
  await hideTitle();
  view = 'room';
  mode = 'overview';
  setViewClass();
  art.setMode('room');
  if (hemi) hemi.intensity = 1.25;
  applyRoomCamera();
  syncArt();
  refreshHud();
  titleBusy = false;
  if (!P().done && boxes[cur] && boxes[cur].mechs.length && boxes[cur].mechs.every((m) => m.solved)) onCleared();
  else if (boxes[cur]) say(boxes[cur].def.intro, 8000);
}
async function replayFromTitle() {
  if (!titleOn || titleBusy) return;
  titleBusy = true;
  Snd.unlock();
  await hideTitle();
  titleBusy = false;
  view = 'room';
  setViewClass();
  runPrologue({ to: 'title' });
}
function closeOverlays() {
  ['archivepop', 'bagpop', 'toast', 'teaser', 'panel', 'done', 'storyskip'].forEach((id) => {
    const el = $(id);
    if (el) el.hidden = true;
  });
  if ($('try')) $('try').hidden = false;
  if ($('back')) $('back').hidden = false;
  if (ui.tip) ui.tip.hidden = false;
  pendingSlot = null;
}
function openSettings() {
  Snd.unlock();
  $('sconfirm').hidden = true;
  $('settings').hidden = false;
  if ($('sclose')) $('sclose').focus({ preventScroll: true });
}
function closeSettings() {
  $('settings').hidden = true;
  $('sconfirm').hidden = true;
  if (titleOn && $('tsettings')) $('tsettings').focus({ preventScroll: true });
}
async function returnToTitle() {
  if (prologueOn || titleBusy) return;
  Snd.unlock();
  closeSettings();
  closeOverlays();
  persist();
  if (mode === 'casket' && boxes[2] && boxes[2].casket) {
    boxes[2].casket.group.visible = false;
    mode = 'overview';
    current = null;
  } else {
    if (mode === 'zoom') { try { await zoomOut(); } catch (e) { /* already leaving */ } }
    if (view === 'inspect') { try { await exitInspect(); } catch (e) { /* already in the room */ } }
  }
  enterTitle();
}
function freshArchive() {
  const wiped = resetProgress(localStorage);
  save = wiped.save;
  closeSettings();
  closeOverlays();
  mountFloor(1, { quiet: true });
  enterTitle();
}
function wireTitle() {
  $('tplay').addEventListener('click', playFromTitle);
  $('treplay').addEventListener('click', replayFromTitle);
  const setSound = () => { Snd.unlock(); Snd.toggle(); updateTitle(); };
  $('tsnd').addEventListener('click', setSound);
  $('ssound').addEventListener('click', setSound);
  $('tmap').addEventListener('click', () => { Snd.unlock(); openArchive('floors'); });
  $('tsettings').addEventListener('click', openSettings);
  const hudSettings = $('settingsbtn');
  if (hudSettings) hudSettings.addEventListener('click', openSettings);
  const toTitle = $('totitle');
  if (toTitle) toTitle.addEventListener('click', () => { returnToTitle(); });
  $('sclose').addEventListener('click', closeSettings);
  $('settings').addEventListener('click', (e) => { if (e.target === $('settings')) closeSettings(); });
  $('sreset').addEventListener('click', () => { $('sconfirm').hidden = false; });
  $('sresetno').addEventListener('click', () => { $('sconfirm').hidden = true; });
  $('sresetyes').addEventListener('click', freshArchive);
  addEventListener('pointerdown', () => Snd.unlock(), { once: true });
}
function wireChrome() {
  const arch = $('archive');
  if (arch) arch.addEventListener('click', () => { Snd.unlock(); openArchive('floors'); });
  const close = $('archiveclose');
  if (close) close.addEventListener('click', () => { $('archivepop').hidden = true; if (titleOn) updateTitle(); });
  const tabF = $('tabfloors');
  const tabC = $('tabfrags');
  if (tabF) tabF.addEventListener('click', () => openArchive('floors'));
  if (tabC) tabC.addEventListener('click', () => openArchive('frags'));
  const back = $('roomback');
  if (back) back.addEventListener('click', () => { if (!busy) { if (mode === 'zoom') zoomOut().then(() => exitInspect()); else exitInspect(); } });
  const go = $('toastgo');
  if (go) go.addEventListener('click', () => { $('toast').hidden = true; onDoor(); });
  const map = $('toastmap');
  if (map) map.addEventListener('click', () => { $('toast').hidden = true; openArchive('floors'); });
  const teaser = $('teaserclose');
  if (teaser) teaser.addEventListener('click', () => { $('teaser').hidden = true; });
  const story = $('storyskip');
  if (story) story.addEventListener('click', () => { skipSeq = true; });
}

(async function boot() {
  const pageErrors = [];
  addEventListener('error', (e) => pageErrors.push(String(e.message)));
  try { const r = await fetch('./data/curriculum.json'); if (r.ok) setData(await r.json()); } catch (e) { /* built-in templates */ }
  const loaded = loadGame(localStorage);
  save = loaded.save;
  applyWrites(localStorage, loaded.writes);
  const shot = params.get('shot');
  if (DEBUG && shot === 'floor2') {
    save.fragments = [1]; save.placed = [1]; save.keys = ['floor2Key']; save.floor = 2;
    save.story.seen = [...new Set([...save.story.seen, 'p0.coldopen', 'p1.premise'])];
  }
  if (DEBUG && shot === 'floor3') {
    save.fragments = [1, 2]; save.placed = [1, 2]; save.keys = ['floor2Key', 'floor3Key']; save.floor = 3;
    save.story.seen = [...new Set([...save.story.seen, 'p0.coldopen', 'p1.premise'])];
  }
  if (DEBUG && (shot === 'floor1' || shot === 'archive')) {
    save.story.seen = [...new Set([...save.story.seen, 'p0.coldopen', 'p1.premise'])];
  }
  mountFloor(save.floor || 1, { quiet: true });
  pip = buildPip();
  resize();
  applyRoomCamera();
  camera.position.copy(cam.pos);
  camera.lookAt(cam.target);
  updatePip(0);
  wireChrome();
  wireTitle();
  frame();
  await Promise.race([art.ready, sleep(4000)]);
  const loading = $('loading');
  loading.classList.add('gone');
  setTimeout(() => { loading.hidden = true; }, 700);
  // Opening the site always plays the Prologue (Skip ▸ is on screen), then lands on the title screen.
  // Debug shots jump straight to their view; ?debug&shot=title captures the title screen directly.
  if (DEBUG && shot === 'title') enterTitle();
  else if (!shot || shot === 'prologue') runPrologue({ to: 'title' });
  else if (shot === 'archive') openArchive('floors');
  else if (!P().done && boxes[cur] && boxes[cur].mechs.length && boxes[cur].mechs.every((m) => m.solved)) onCleared();
  else if (boxes[cur]) say(boxes[cur].def.intro, 8000);
  if (DEBUG && window.mbDebug) {
    window.mbDebug.ready = true;
    window.mbDebug.errors = pageErrors;
  }
  if (!DEBUG && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();

if (DEBUG) {
  window.mbDebug = {
    ready: false,
    state: () => ({
      floor: floorNum, view, box: cur, focus, mode, busy, clearing, solved: [...P().solved], done: !!P().done,
      fragments: [...save.fragments], placed: [...save.placed], keys: [...save.keys],
      current: current?.id || null, items: [...P().items], used: [...P().used],
      code: P().code, pending: pendingSlot, needs: blockerItem(),
      az: cam.az, el: cam.el, name: boxes[cur]?.def.name || '',
      hinting: performance.now() < pipHintUntil,
    }),
    async solveCurrent(wrongFirst = false) {
      if (mode === 'casket') return 'casket';
      while (busy || clearing) await wait(40);
      const m = boxes[cur].mechs.find((x) => x.isReady());
      if (!m) return blockerItem() ? 'locked' : 'none';
      if (mode === 'zoom' && current !== m) await zoomOut();
      while (busy) await wait(40);
      if (mode !== 'zoom') await zoomTo(m);
      while (busy) await wait(40);
      if (wrongFirst && !m.codeStage && m.type !== 'order' && m.type !== 'array') {
        if (m.type === 'slider') m.setValue((m.q.answer + 1) % m.cells.length);
        else if (m.type === 'subbar' || m.type === 'choice') m.setValue(m.q.choices.find((c) => c !== m.q.answer));
        else m.setValue(m.q.answer + 1);
        lastSubmit = 0;
        await submit(m);
        await wait(120);
      }
      if (!m.solved) {
        if (m.type === 'choice') {
          const i = m.q.choices.indexOf(m.q.answer);
          lastSubmit = 0;
          m.act({ a: 'choice', i });
          if (m.pendingSubmit) await m.pendingSubmit;
        } else {
          m.setValue(m.q.answer);
          await wait(160);
          lastSubmit = 0;
          await submit(m);
        }
      }
      while (busy || clearing) await wait(40);
      return m.id;
    },
    async solveCasket() {
      if (mode !== 'casket' || !boxes[2].casket) return 'no';
      const c = boxes[2].casket;
      const i = c.q.choices.indexOf(c.q.answer);
      await c.choose(i);
      while (busy || clearing) await wait(40);
      return mode;
    },
    mech: (id) => {
      for (const b of boxes) { const m = b.mechs.find((x) => x.id === id); if (m) return m; }
      return null;
    },
    submitCurrent: () => { lastSubmit = 0; return submit(current); },
    zoomTo: (id) => zoomTo(boxes[cur].mechs.find((m) => m.id === id)),
    zoomOut,
    selectSlot,
    answers: () => boxes[cur].mechs.map((m) => [m.id, m.q.answer, !!m.codeStage]),
    sampleCenter() {
      const gl = renderer.getContext();
      const px = new Uint8Array(4);
      gl.readPixels(Math.floor(gl.drawingBufferWidth / 2), Math.floor(gl.drawingBufferHeight / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return [px[0], px[1], px[2], px[3]];
    },
    sliderPoints() {
      const m = current && current.token ? current : null;
      if (!m) return null;
      const pts = m.cells.map((x) => screenOf(m.inner.localToWorld(new THREE.Vector3(x, m.token.position.y, m.token.position.z))));
      const tv = new THREE.Vector3();
      m.token.getWorldPosition(tv);
      return { value: m.value, pts, token: screenOf(tv) };
    },
    slotPoint(item) {
      let obj = null;
      let normal = new THREE.Vector3(0, 1, 0);
      if (item === 'copperGear' && boxes[3] && boxes[3].slot) obj = boxes[3].slot.group;
      if (item === 'brassKey') {
        const m = boxes[1] && boxes[1].mechs.find((x) => x.lock === 'brassKey');
        if (m) { obj = m.group; normal = new THREE.Vector3(-1, 0, 0); }
      }
      if (!obj) return null;
      applyCamera();
      obj.updateWorldMatrix(true, true);
      const world = new THREE.Vector3();
      obj.getWorldPosition(world);
      const toCam = camera.position.clone().sub(world).normalize();
      const p = screenOf(world);
      const r = canvas.getBoundingClientRect();
      const onScreen = p.ndcZ > -1 && p.ndcZ < 1 && p.x > r.left + 8 && p.x < r.right - 8 && p.y > r.top + 8 && p.y < r.bottom - 8;
      const h = onScreen ? pickAtXY(p.x, p.y) : null;
      const hit = item === 'copperGear' ? slotOf(h && h.obj) === 'copperGear' : !!(h && h.mech && h.mech.lock === 'brassKey');
      return { ...p, visible: onScreen && hit, facing: normal.dot(toCam) };
    },
    pick(x, y) {
      const h = pickAtXY(x, y);
      return { pip: hitPip(x, y), slot: h ? slotOf(h.obj) : null, mech: h?.mech?.id || null, tag: h?.tag || null, choice: h ? choiceIndex(h.obj) : null };
    },
    view: () => view,
    titleState: () => ({ on: titleOn, view, play: $('tplay').textContent, floor: $('tfloor').textContent, frags: $('tfrags').textContent, prologue: !!prologue, prologueOn }),
    lidOpen: (id) => { const b = boxes.find((x) => x.def.id === id); return b ? -b.lid.rotation.x : null; },
    gotoTitle: () => enterTitle(),
    floor: () => floorNum,
    boxStates: () => boxes.map((b, i) => boxState(i)),
    artSpots: () => art.debugSpots(),
    fragments: () => [...save.fragments],
    skipStory: () => { skipSeq = true; prologueOn = false; const bar = $('prologue'); if (bar) bar.hidden = true; },
    grant: (id) => giveItem(id),
    async gotoFloor(n) { await mountFloor(n); },
    async viewBoxInspection(id) {
      const i = boxes.findIndex((b) => b.def.id === id);
      if (i < 0) return 'missing';
      if (boxState(i) === 'dormant') { cur = i; P().box = i; }
      await enterInspect(i);
      return view;
    },
    async tiltUnder(id) {
      const i = id ? boxes.findIndex((b) => b.def.id === id) : focus;
      if (view !== 'inspect') await enterInspect(i < 0 ? cur : i);
      cam.el = -0.85;
      orbitPos(cam.pos);
      checkUnder();
      return cam.el;
    },
    async solveBox(id) {
      const i = boxes.findIndex((b) => b.def.id === id);
      if (i < 0) return 'missing';
      cur = i;
      const need = boxes[i].def.needsItem;
      if (need && !P().used.includes(need)) { giveItem(need); await insertItem(need); }
      let guard = 0;
      while (guard < 8 && boxes[i].mechs.some((m) => !m.solved)) {
        if (blockerItem() === 'under') await this.tiltUnder(id);
        const step = await this.solveCurrent(false);
        if (step === 'none' || step === 'locked') break;
        guard += 1;
      }
      return boxes[i].mechs.map((m) => [m.id, m.solved]);
    },
    async solveFloor(n) {
      if (n && n !== floorNum) await mountFloor(n);
      for (const b of boxes) {
        if (P().done) break;
        await this.solveBox(b.def.id);
        if (mode === 'casket') await this.solveCasket();
        let spins = 0;
        while (busy || clearing) { await wait(40); if (++spins > 80) break; }
      }
      return { floor: floorNum, done: P().done, fragments: [...save.fragments] };
    },
  };
}
