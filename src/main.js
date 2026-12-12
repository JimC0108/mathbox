// MathBox Floor 1 — The Welcome Workshop (Phase A). Plain JS + local Three.js, no build step.
import * as THREE from './vendor/three.module.js';
import { generate, setData, fmt } from './questions.js';

const DEBUG = new URLSearchParams(location.search).has('debug');
const SAVE_KEY = 'mathbox.v0.1.save';
const SPEED = DEBUG ? 0.18 : 1;
const $ = (id) => document.getElementById(id);

const MECH_IDS = {
  b1: ['b1m1', 'b1m2', 'b1m3'],
  b2: ['b2m1', 'b2m2', 'b2m3', 'b2m4'],
  b3: ['b3m1', 'b3m2', 'b3m3', 'b3m4'],
  b4: ['b4m1', 'b4m2', 'b4m3', 'b4m4'],
};
const ALL_ITEMS = ['brassKey', 'ledgerSlip', 'copperGear', 'fragment1', 'floor2Key'];
const ITEMS = {
  brassKey: { name: 'Brass key', note: 'From the Greeting Dial', icon: 'key' },
  ledgerSlip: { name: 'Ledger slip', note: 'A 4-digit code', icon: 'slip' },
  copperGear: { name: 'Copper gear', note: 'From the hidden casket', icon: 'gear' },
  fragment1: { name: 'Fragment 1', note: 'Archive shard', icon: 'frag' },
  floor2Key: { name: 'Floor 2 key', note: 'Grand Counting Room', icon: 'fkey' },
};

const BOXES = [
  { id: 'b1', name: 'The Greeting Dial', tint: 0xffffff, scale: 1,
    intro: "Hello, Junior Curator! I'm Pip, the clockwork firefly. Maestro Numerio built this Greeting Dial for visitors who understand place value. Drag to turn the box, then tap a glowing part. Tap me if you need a hint about where to look.",
    opened: 'Click! The lid lifts. A small brass key is yours — the Apprentice Ledger\'s drawer needs it. Another box waits inside.',
    mechs: [
      { id: 'b1m1', face: 'front', type: 'dial', n: 4, gen: 'pvCompose', title: 'The Greeting Dial' },
      { id: 'b1m2', face: 'right', type: 'slider', gen: 'slider', title: 'The Place-Value Track' },
      { id: 'b1m3', face: 'left', type: 'choice', style: 'key', gen: 'round10', title: 'The Rounding Keys' },
    ] },
  { id: 'b2', name: 'The Apprentice Ledger', tint: 0xe0a47c, scale: 0.75,
    intro: 'This is the Apprentice Ledger. The drawer on the left stays locked until you use the brass key. The other lamps can be solved in any order.',
    opened: 'The ledger balances! A slip with a 4-digit code is in your bag. The Strongbox dial will ask for it.',
    mechs: [
      { id: 'b2m1', face: 'front', type: 'counters', gen: 'countersAdd', title: 'The Ledger Abacus' },
      { id: 'b2m2', face: 'right', type: 'choice', style: 'gear', gen: 'missing', title: 'The Gear Lock' },
      { id: 'b2m3', face: 'left', type: 'dial', n: 3, gen: 'add3', title: 'The Ledger Drawer', drawer: true, lock: 'brassKey' },
      { id: 'b2m4', face: 'back', type: 'subbar', gen: 'subBar', title: 'The Difference Bar' },
    ] },
  { id: 'b3', name: 'The Workshop Strongbox', tint: 0x9a7556, scale: 0.56,
    intro: 'The Workshop Strongbox. Set the front dial to the code on your ledger slip before that lock will open. The other lamps can be solved in any order.',
    opened: 'The Strongbox opens. A smaller casket rises — one short question, and a hidden compartment beneath it.',
    mechs: [
      { id: 'b3m1', face: 'front', type: 'dial', n: 4, gen: 'expanded4', title: 'The Strongbox Dial', needsCode: true },
      { id: 'b3m2', face: 'right', type: 'choice', style: 'key', gen: 'round100', title: 'The Hundreds Keys' },
      { id: 'b3m3', face: 'left', type: 'slider', gen: 'slider', title: 'The Vault Track' },
      { id: 'b3m4', face: 'top', type: 'dial', n: 4, gen: 'word4', title: 'The Casket Lid' },
    ] },
  { id: 'b4', name: "The Curator's Casket", tint: 0xd7b07a, scale: 0.46, needsGear: true, gearSlot: true,
    intro: "The Curator's Casket. It stays asleep until the copper gear sits in the slot on the lid. Then rounding and expanded form will reveal Fragment 1 and the key to Floor 2.",
    opened: 'The casket opens. Fragment 1 and the key to Floor 2 rise into the light.',
    mechs: [
      { id: 'b4m1', face: 'front', type: 'dial', n: 4, gen: 'expanded4', title: 'Expanded Form' },
      { id: 'b4m2', face: 'right', type: 'choice', style: 'key', gen: 'round1000', title: 'The Thousand Keys' },
      { id: 'b4m3', face: 'left', type: 'choice', style: 'key', gen: 'expandedChoice', title: 'Form Plates' },
      { id: 'b4m4', face: 'back', type: 'dial', n: 4, gen: 'roundDial', title: 'The Rounding Dials' },
    ] },
];
const ENDING = 'Fragment 1 and the key to Floor 2 are in your bag. The Welcome Workshop is awake again. The Grand Counting Room is next — that floor is still being built, so keep the key safe.';
const HOW = {
  dial: 'Tap a drum (or ▲) to count up, ▼ to count down. Then press Try it.',
  slider: 'Drag the brass token (or tap a column). Then press Try it.',
  subbar: 'Drag the brass bar to the difference, or tap a number. Then press Try it.',
  counters: 'Tap a rod to add a bead, ▼ to take one away. Then press Try it.',
  choice: 'Tap the key or gear you think is right.',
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
function codeQuestion(code) {
  const example = code === 2468 ? '1357' : '2468';
  return {
    kind: 'dial', answer: code,
    prompt: 'The Strongbox dial is locked. Set the four drums to the code on the ledger slip, then press Try it.',
    hints: [
      'Open your bag and look at the ledger slip. The code is printed on it.',
      'The left drum is the first digit. The right drum is the last digit. What order are they written on the slip?',
      `A different lock used the code ${example}. Its drums showed ${example.split('').join(', then ')}. Read your slip and set your own four digits.`,
    ],
    competency: 'Use the clue from the Apprentice Ledger',
  };
}
function emptySave() {
  return { v: 1, box: 0, solved: [], done: false, items: [], used: [], code: null };
}
const uniq = (arr) => [...new Set(arr)];
function addIds(solved, ids) { ids.forEach((id) => { if (!solved.includes(id)) solved.push(id); }); }

// Old v0.1 saves have no items list. A finished prologue keeps boxes 1–3 solved and leaves box 4 ready.
function loadSave() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { raw = null; }
  if (!raw || typeof raw.box !== 'number') return emptySave();
  const legacy = !Array.isArray(raw.items);
  let box = Math.max(0, raw.box | 0);
  let solved = Array.isArray(raw.solved) ? raw.solved.filter((x) => typeof x === 'string') : [];
  let done = !!raw.done;
  let items = legacy ? [] : raw.items.filter((x) => ALL_ITEMS.includes(x));
  let used = legacy ? [] : (Array.isArray(raw.used) ? raw.used.filter((x) => ALL_ITEMS.includes(x)) : []);
  let code = Number.isInteger(raw.code) ? raw.code : null;
  if (legacy && done) {
    addIds(solved, [...MECH_IDS.b1, ...MECH_IDS.b2, ...MECH_IDS.b3]);
    box = 3;
    done = false;
    items = ['brassKey', 'ledgerSlip', 'copperGear'];
    used = ['brassKey', 'ledgerSlip'];
    if (!code) code = makeCode();
  } else if (legacy) {
    if (box >= 1) {
      addIds(solved, MECH_IDS.b1);
      items.push('brassKey');
      if (solved.includes('b2m3') || box >= 2) used.push('brassKey');
    }
    if (box >= 2) {
      addIds(solved, MECH_IDS.b2);
      items.push('ledgerSlip');
      if (!code) code = makeCode();
      if (solved.includes('b3m1')) used.push('ledgerSlip');
    }
    box = Math.min(2, box);
  } else {
    box = Math.min(3, box);
    if (done) {
      addIds(solved, [...MECH_IDS.b1, ...MECH_IDS.b2, ...MECH_IDS.b3, ...MECH_IDS.b4]);
      items.push('fragment1', 'floor2Key');
      box = 3;
    }
  }
  items = uniq(items);
  used = uniq(used.filter((id) => items.includes(id)));
  return { v: 1, box, solved, done, items, used, code };
}

let save = emptySave();
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };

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
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: DEBUG });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120d0a);
scene.fog = new THREE.Fog(0x120d0a, 14, 34);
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
scene.add(new THREE.HemisphereLight(0xffe8c8, 0x2a1a0e, 0.6));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.2);
sun.position.set(4, 8, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
scene.add(sun);
const fill = new THREE.PointLight(0x7fd8ff, 6, 12);
fill.position.set(-4, 3, 3);
scene.add(fill);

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
function engraved(text, w, h, { size = 0.6, bg = true, color = '#f3d79a', font = 'Georgia' } = {}) {
  const [c, g] = cv(w, h);
  if (bg) {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6b4e22');
    gr.addColorStop(1, '#3d2a10');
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

const table = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.8 }));
table.rotation.x = -Math.PI / 2;
table.receiveShadow = true;
scene.add(table);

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
function buildPip() {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 22, 16), M.brass);
  body.scale.set(0.86, 1.08, 0.76);
  inner.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), M.brass);
  head.position.y = 0.115;
  inner.add(head);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xeafff8, emissive: 0x8dffe9, emissiveIntensity: 1.6 });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), eyeMat);
    e.position.set(sx * 0.022, 0.125, 0.05);
    inner.add(e);
  }
  for (const sx of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), M.brass);
    a.position.set(sx * 0.028, 0.19, 0.01);
    a.rotation.z = sx * -0.45;
    inner.add(a);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), M.brass);
    tip.position.set(sx * 0.046, 0.23, 0.012);
    inner.add(tip);
  }
  const abdMat = new THREE.MeshStandardMaterial({ color: 0xc8fff6, emissive: 0x2ee0c8, emissiveIntensity: 1.7, roughness: 0.22, metalness: 0.12 });
  const abd = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 14), abdMat);
  abd.position.y = -0.105;
  abd.scale.set(0.86, 1.15, 0.8);
  inner.add(abd);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 6, 18), M.darkBrass);
  ring.position.y = -0.06;
  ring.rotation.x = Math.PI / 2;
  inner.add(ring);
  const cog = makeGear(0.045, 8, M.brass);
  cog.position.set(0.07, 0.02, 0.05);
  cog.rotation.x = Math.PI / 2;
  inner.add(cog);
  const glass = new THREE.MeshStandardMaterial({
    color: 0xdcfff8, emissive: 0x3ad6c0, emissiveIntensity: 0.85, metalness: 0.04, roughness: 0.08,
    transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false,
  });
  const wings = [];
  for (const sx of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(sx * 0.05, 0.045, -0.01);
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), glass);
    w.scale.set(1.3, 0.58, 0.08);
    w.position.x = sx * 0.15;
    w.castShadow = false;
    hinge.add(w);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.012), M.brass);
    strut.position.x = sx * 0.09;
    strut.castShadow = false;
    hinge.add(strut);
    inner.add(hinge);
    wings.push(hinge);
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.72,
  }));
  sprite.scale.set(0.42, 0.42, 0.42);
  sprite.position.y = -0.1;
  inner.add(sprite);
  const light = new THREE.PointLight(0x3ff0d0, 1.15, 1.1);
  light.position.y = -0.1;
  inner.add(light);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), M.hit);
  hit.userData.pip = true;
  inner.add(hit);
  root.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  scene.add(root);
  return { root, inner, wings, cog, light, base: new THREE.Vector3(), placed: false, nudge: null, nudgeUntil: 0 };
}

function buildMech(def, box) {
  const m = { ...def, box, solved: false, wrong: 0, value: 0, group: new THREE.Group(), inner: new THREE.Group(), codeStage: false, mathQ: null, unlocked: !def.lock || save.used.includes(def.lock) };
  m.q = generate(def.gen);
  m.gen = def.gen;
  const long = def.type === 'choice' && (!!m.q.long || (m.q.choices || []).some((v) => String(v).length > 10));
  const g = m.inner;
  m.group.add(g);
  const W = def.type === 'counters' ? 1.52 : 1.86;
  const H = def.type === 'counters' ? 1.55 : long ? 1.58 : (def.type === 'choice' ? 1.08 : 1.24);
  m.w = W;
  m.h = H;
  addMesh(g, new THREE.BoxGeometry(W, H, 0.05), M.darkBrass, 0, 0, 0.025);
  addMesh(g, new THREE.BoxGeometry(W - 0.08, H - 0.08, 0.02), M.felt, 0, 0, 0.055);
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
  if (def.needsCode) {
    m.needsCode = true;
    m.mathQ = m.q;
    m.codeStage = !!(save.code && save.items.includes('ledgerSlip') && !save.used.includes('ledgerSlip') && !save.solved.includes(def.id));
    if (m.codeStage) m.q = codeQuestion(save.code);
  }
  m.isReady = () => {
    if (m.solved) return false;
    if (m.lock && !m.unlocked) return false;
    if (m.box.def.needsGear && !save.used.includes('copperGear')) return false;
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

function addGearSlot(lid, b) {
  const group = new THREE.Group();
  group.position.set(0, T + 0.025, S / 2);
  group.userData.slot = 'copperGear';
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 28), M.darkBrass);
  ring.rotation.x = Math.PI / 2;
  ring.userData.slot = 'copperGear';
  group.add(ring);
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.045, 24), M.iron);
  well.userData.slot = 'copperGear';
  group.add(well);
  const empty = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), new THREE.MeshBasicMaterial({ color: 0x14343a }));
  empty.rotation.x = -Math.PI / 2;
  empty.position.y = 0.03;
  empty.userData.slot = 'copperGear';
  group.add(empty);
  const gear = makeGear(0.17, 10, M.copper);
  gear.position.y = 0.03;
  gear.visible = false;
  gear.traverse((o) => { o.userData.slot = 'copperGear'; });
  group.add(gear);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 16), M.hit);
  hit.position.y = 0.05;
  hit.userData.slot = 'copperGear';
  group.add(hit);
  lid.add(group);
  b.slot = { group, gear, empty, seated: false };
}

const FACE = {
  front: { p: [0, -0.1, S / 2], r: [0, 0, 0], n: [0, 0, 1], az: 0, el: 0.12 },
  right: { p: [S / 2, -0.1, 0], r: [0, Math.PI / 2, 0], n: [1, 0, 0], az: Math.PI / 2, el: 0.12 },
  left: { p: [-S / 2, -0.1, 0], r: [0, -Math.PI / 2, 0], n: [-1, 0, 0], az: -Math.PI / 2, el: 0.12 },
  back: { p: [0, -0.1, -S / 2], r: [0, Math.PI, 0], n: [0, 0, -1], az: Math.PI, el: 0.12 },
  top: { n: [0, 1, 0], az: 0, el: 1.45 },
};
let boxes = [];
function buildBoxes() {
  boxes = BOXES.map((def) => {
    const b = { def, group: new THREE.Group(), mechs: [] };
    const wood = new THREE.MeshStandardMaterial({ map: woodTex, color: def.tint, roughness: 0.62, metalness: 0.05 });
    const G = b.group;
    G.scale.setScalar(def.scale);
    const body = new THREE.Group();
    G.add(body);
    b.body = body;
    addMesh(body, new THREE.BoxGeometry(S, T, S), wood, 0, -S / 2 + T / 2, 0).receiveShadow = true;
    const wh = S - 2 * T;
    const wy = -S / 2 + T + wh / 2;
    addMesh(body, new THREE.BoxGeometry(S, wh, T), wood, 0, wy, S / 2 - T / 2);
    addMesh(body, new THREE.BoxGeometry(S, wh, T), wood, 0, wy, -S / 2 + T / 2);
    addMesh(body, new THREE.BoxGeometry(T, wh, S - 2 * T), wood, S / 2 - T / 2, wy, 0);
    addMesh(body, new THREE.BoxGeometry(T, wh, S - 2 * T), wood, -S / 2 + T / 2, wy, 0);
    addMesh(body, new THREE.BoxGeometry(S - 2 * T, 0.02, S - 2 * T), M.felt, 0, -S / 2 + T + 0.01, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addMesh(body, new THREE.BoxGeometry(0.12, S - T, 0.12), M.brass, sx * (S / 2 - 0.03), -T / 2, sz * (S / 2 - 0.03));
    const backMech = def.mechs.some((x) => x.face === 'back');
    const nameY = backMech ? 0.9 : 0.2;
    const nameH = backMech ? 0.26 : 0.36;
    addMesh(body, new THREE.PlaneGeometry(backMech ? 1.35 : 1.6, nameH), plateMat(def.name.toUpperCase(), 640, 144, { size: backMech ? 0.36 : 0.42 }), 0, nameY, -S / 2 - 0.004).rotation.y = Math.PI;
    if (!backMech) addMesh(body, new THREE.PlaneGeometry(0.9, 0.9), plateMat('M', 256, 256, { size: 0.7 }), 0, -0.55, -S / 2 - 0.004).rotation.y = Math.PI;
    const lid = new THREE.Group();
    lid.position.set(0, S / 2 - T, -S / 2);
    G.add(lid);
    b.lid = lid;
    addMesh(lid, new THREE.BoxGeometry(S + 0.04, T, S + 0.04), wood, 0, T / 2, S / 2);
    addMesh(lid, new THREE.BoxGeometry(S + 0.08, 0.06, S + 0.08), M.brass, 0, 0.01, S / 2);
    if (def.gearSlot) addGearSlot(lid, b);
    else if (!def.mechs.some((x) => x.face === 'top')) addMesh(lid, new THREE.CircleGeometry(0.5, 40), plateMat('✦', 256, 256, { size: 0.6 }), 0, T + 0.003, S / 2).rotation.x = -Math.PI / 2;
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
    scene.add(G);
    G.visible = false;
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
  return Math.max((s / 2) / t, (s / 2) / (t * camera.aspect)) * 1.12;
}
function orbitPos(out = new THREE.Vector3()) {
  return out.set(Math.sin(cam.az) * Math.cos(cam.el), Math.sin(cam.el), Math.cos(cam.az) * Math.cos(cam.el)).multiplyScalar(cam.dist).add(cam.target);
}
function setOverview() {
  const b = boxes[cur];
  cam.target.set(0, restY(b) * 0.85, 0);
  cam.dist = overviewDist(b);
  orbitPos(cam.pos);
}
function resize() {
  if (!boxes.length) return;
  const w = innerWidth;
  const h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (mode === 'overview' && !busy) setOverview();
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
  ui.pip.classList.remove('hide');
  clearTimeout(pipTimer);
  if (ms) pipTimer = setTimeout(() => ui.pip.classList.add('hide'), ms);
}
$('piptext').addEventListener('click', (e) => { e.stopPropagation(); ui.pip.classList.add('hide'); });
document.querySelector('.pipname').addEventListener('click', (e) => { e.stopPropagation(); whereNext(); });
function feedback(text, cls = '') { const f = $('pfb'); f.textContent = text; f.className = cls; }
function giveItem(id) {
  if (!ITEMS[id] || save.items.includes(id)) { refreshBag(); return; }
  save.items.push(id);
  persist();
  $('bag').classList.add('fresh');
  clearTimeout(giveItem._t);
  giveItem._t = setTimeout(() => $('bag').classList.remove('fresh'), 2600);
  refreshBag();
}
function markUsed(id) {
  if (!save.used.includes(id)) save.used.push(id);
  persist();
  refreshBag();
}
function refreshBag() {
  const list = $('baglist');
  list.innerHTML = '';
  if (!save.items.length) {
    const p = document.createElement('p');
    p.className = 'bagempty';
    p.textContent = 'Nothing in the bag yet.';
    list.appendChild(p);
  }
  save.items.forEach((id) => {
    const meta = ITEMS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bagitem';
    btn.dataset.item = id;
    const note = id === 'ledgerSlip' && save.code ? `Code ${save.code}` : meta.note;
    btn.innerHTML = `<i class="bico ${meta.icon}"></i><span><b>${meta.name}</b><small>${note}</small></span>${save.used.includes(id) ? '<span class="tick">✓</span>' : ''}`;
    btn.addEventListener('click', () => onBagItem(id));
    list.appendChild(btn);
  });
  $('bagcount').textContent = save.items.length ? String(save.items.length) : '';
  $('bagnote').textContent = pendingSlot
    ? `This slot needs the ${ITEMS[pendingSlot] ? ITEMS[pendingSlot].name.toLowerCase() : 'right item'}.`
    : 'Tap a slot on the box, then tap the item that fits.';
}
function refreshHud() {
  const b = boxes[cur];
  if (!b) return;
  $('boxname').textContent = `Box ${cur + 1} of 4`;
  $('boxsub').textContent = b.def.name;
  $('lamps').innerHTML = b.mechs.map((m) => `<span class="${m.solved ? 'on' : m.isReady() ? '' : 'lock'}"></span>`).join('');
  const needsKey = b.mechs.some((m) => m.lock === 'brassKey' && !m.unlocked && !m.solved);
  const needsGear = !!b.def.needsGear && !save.used.includes('copperGear');
  if (mode === 'overview') {
    if (needsGear) ui.tip.textContent = 'Put the copper gear in the lid slot · Tap the slot, then Bag';
    else if (needsKey) ui.tip.textContent = 'The drawer needs the brass key · Tap the drawer, then Bag';
    else ui.tip.textContent = 'Drag to turn the box · Tap a glowing part · Tap Pip for a hint';
  }
  $('bag').classList.toggle('need', !!(pendingSlot && save.items.includes(pendingSlot)));
}
function blockerItem() {
  if (!boxes.length || mode === 'casket') return null;
  if (cur === 3 && !save.used.includes('copperGear')) return 'copperGear';
  const b = boxes[cur];
  if (b.mechs.some((m) => m.isReady())) return null;
  const locked = b.mechs.find((m) => !m.solved && m.lock && !m.unlocked);
  return locked ? locked.lock : null;
}
function selectSlot(item) {
  pendingSlot = item;
  refreshBag();
  refreshHud();
  if (!save.items.includes(item)) {
    const missing = {
      brassKey: 'The drawer is locked. The Greeting Dial keeps a small brass key for it.',
      copperGear: 'The gear slot is empty. A hidden casket inside the Strongbox holds a copper gear.',
    };
    say(missing[item] || 'You do not have that yet.', 8000, { hint: true });
    return;
  }
  $('bagpop').hidden = false;
  const lines = {
    brassKey: 'The brass key fits this drawer. Tap it in your bag.',
    copperGear: 'The copper gear fits this slot. Tap it in your bag.',
  };
  say(lines[item] || 'Tap the matching item in your bag.', 8000, { hint: true });
}
function onBagItem(id) {
  Snd.unlock();
  if (pendingSlot && id !== pendingSlot) {
    say('That item belongs somewhere else.', 5000, { hint: true });
    return;
  }
  if (id === 'ledgerSlip') {
    if (save.code) say(`The ledger slip shows the code ${save.code}. Set it on the Strongbox dial.`, 10000, { hint: true, force: true });
    return;
  }
  if (!pendingSlot) {
    const where = {
      brassKey: 'The brass key fits the drawer on the Apprentice Ledger.',
      copperGear: "The copper gear fits the slot on the lid of the Curator's Casket.",
      fragment1: 'Fragment 1 stays in the bag until the Heart of the Archive is built.',
      floor2Key: 'The Floor 2 key opens the Grand Counting Room, which is still being built.',
    };
    say(where[id] || 'This stays in your bag for now.', 7000);
    return;
  }
  if (id === 'brassKey') unlockDrawer();
  else if (id === 'copperGear') insertGear();
  pendingSlot = null;
  $('bagpop').hidden = true;
  refreshBag();
  refreshHud();
}
function unlockDrawer() {
  const m = boxes[1] && boxes[1].mechs.find((x) => x.lock === 'brassKey');
  if (!m) return;
  m.unlocked = true;
  seatKey(m);
  markUsed('brassKey');
  itemHintStep = 0;
  Snd.click();
  say('Click! The brass key turns. The drawer drums are ready.', 6000, { hint: true });
  refreshHud();
}
async function insertGear() {
  if (save.used.includes('copperGear') || !boxes[3] || !boxes[3].slot) return;
  busy = true;
  markUsed('copperGear');
  itemHintStep = 0;
  const slot = boxes[3].slot;
  slot.gear.visible = true;
  slot.empty.visible = false;
  Snd.click();
  slot.gear.position.y = 0.45;
  await tween(700, (p) => {
    slot.gear.position.y = lerp(0.45, 0.04, p);
    slot.gear.rotation.y = p * Math.PI * 2;
  });
  slot.seated = true;
  Snd.chime();
  say("The copper gear locks in. The Curator's Casket wakes up.", 7000, { hint: true });
  refreshHud();
  busy = false;
}
function whereNext() {
  pipHintUntil = performance.now() + 2600;
  if (mode === 'casket') {
    say('The little casket has one short question. Tap the key you think is right. I will not say the answer.', 8000, { hint: true, force: true });
    return;
  }
  if (mode === 'zoom' && current) {
    say('You are looking at the right part. Set it, then press Try it. A wrong try gets a hint, never the answer.', 8000, { hint: true, force: true });
    return;
  }
  const block = blockerItem();
  if (block) {
    const steps = block === 'brassKey'
      ? ['What did the last box give you?', 'Open your bag. The brass key is in there.', 'The brass key fits the drawer on the Apprentice Ledger.']
      : ['What did the last box give you?', 'Open your bag. The copper gear is in there.', "The copper gear fits the slot on the lid of the Curator's Casket."];
    say(steps[Math.min(itemHintStep, 2)], 8000, { hint: true });
    itemHintStep = Math.min(2, itemHintStep + 1);
    if (itemHintStep >= 1 && save.items.includes(block)) $('bagpop').hidden = false;
    return;
  }
  itemHintStep = 0;
  const dial = boxes[cur].mechs.find((m) => m.codeStage && !m.solved);
  if (dial && dial.isReady()) {
    say('The front dial of the Strongbox uses the 4-digit code on your ledger slip. Open your bag and read it.', 8000, { hint: true });
    $('bagpop').hidden = false;
    return;
  }
  const next = boxes[cur].mechs.find((m) => m.isReady());
  if (!next) {
    say('Turn the box and see what is still closed.', 6000, { hint: true });
    return;
  }
  pip.nudge = next.face;
  pip.nudgeUntil = performance.now() + 3500;
  say(`Look on the ${FACE_NAME[next.face]} of the box. A lamp there is still glowing orange.`, 7000, { hint: true });
}
$('bag').addEventListener('click', () => { Snd.unlock(); $('bagpop').hidden = !$('bagpop').hidden; refreshBag(); });
$('bagclose').addEventListener('click', () => { $('bagpop').hidden = true; });

async function zoomTo(m) {
  if (busy || mode !== 'overview' || !m || m.solved || !m.isReady()) return;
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
  const b = boxes[cur];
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
  if (m.value === m.q.answer && m.codeStage) {
    await acceptCode(m);
    return;
  }
  if (m.value === m.q.answer) {
    m.solved = true;
    busy = true;
    $('try').disabled = true;
    Snd.chime();
    feedback('Unlocked! Well done, Curator.', 'good');
    save.solved = uniq([...save.solved, m.id]);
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
  if (!save.code) save.code = makeCode();
  const dial = boxes[2] && boxes[2].mechs.find((m) => m.needsCode);
  if (dial && !dial.solved && !save.used.includes('ledgerSlip')) {
    if (!dial.mathQ || dial.codeStage) dial.mathQ = dial.mathQ || dial.q;
    if (!dial.codeStage) {
      dial.mathQ = dial.q;
      dial.codeStage = true;
      dial.q = codeQuestion(save.code);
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
async function nestToNext(b) {
  await pullBack(b);
  const nb = boxes[cur + 1];
  const sc = b.def.scale;
  const inside = (-S / 2 + T + 0.02) * sc + restY(nb);
  nb.group.position.set(0, restY(b) + inside, 0);
  nb.group.visible = true;
  const lift = sizeOf(b) + restY(nb) + 0.3;
  await tween(1000, (p) => { nb.group.position.y = lerp(restY(b) + inside, lift, p); });
  const t0 = cam.target.clone();
  const d0 = cam.dist;
  await tween(700, (p) => {
    b.group.scale.setScalar(Math.max(0.001, sc * (1 - p * 0.999)));
    b.group.position.set(-p * 0.5, 0, 0);
  });
  b.group.visible = false;
  cur += 1;
  save.box = cur;
  persist();
  const tt = new THREE.Vector3(0, restY(nb) * 0.85, 0);
  const d1 = overviewDist(nb);
  const az0 = cam.az;
  const el0 = cam.el;
  await tween(800, (p) => {
    nb.group.position.y = lerp(lift, restY(nb), p);
    cam.target.lerpVectors(t0, tt, p);
    cam.dist = lerp(d0, d1, p);
    cam.el = lerp(el0, 0.36, p);
    cam.az = lerp(az0, 0.55, p);
    orbitPos(cam.pos);
  });
  mode = 'overview';
  current = null;
  cam.offY = 0;
  if (camera.view?.enabled) camera.clearViewOffset();
  refreshHud();
  let intro = nb.def.intro;
  if (cur === 3 && save.used.includes('copperGear')) intro = 'The copper gear is seated. Turn the casket and tap each glowing lamp.';
  say(intro, 12000);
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
function finish() {
  save.done = true;
  if (!save.items.includes('fragment1')) save.items.push('fragment1');
  if (!save.items.includes('floor2Key')) save.items.push('floor2Key');
  persist();
  refreshBag();
  $('donetext').textContent = ENDING;
  $('done').hidden = false;
  ui.pip.classList.add('hide');
}
async function grantFloorReward(b) {
  giveItem('fragment1');
  giveItem('floor2Key');
  showRewards(true);
  const y0 = restY(b);
  const y1 = sizeOf(b) + 0.55;
  rewards.position.y = y0;
  await tween(1400, (p) => { rewards.position.y = lerp(y0, y1, p); });
  await wait(500);
  finish();
}
async function onCleared() {
  if (clearing) return;
  clearing = true;
  busy = true;
  try {
    const b = boxes[cur];
    if (cur === 0) {
      giveItem('brassKey');
      floatPickup(makeKey(), restY(b) + sizeOf(b) * 0.15);
    }
    if (cur === 1) {
      awardSlip();
      floatPickup(slipMesh(), restY(b) + sizeOf(b) * 0.15);
    }
    say(b.def.opened, 8000);
    await openLid(b);
    if (cur === 2 && !save.items.includes('copperGear')) {
      await presentCasket(b);
      return;
    }
    if (cur < 3) await nestToNext(b);
    else await grantFloorReward(b);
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
  if (!boxes[cur]) return null;
  const hits = ray.intersectObject(boxes[cur].group, true);
  for (const h of hits) {
    if (!shown(h.object)) continue;
    return { obj: h.object, point: h.point, mech: h.object.userData.mech || null, tag: h.object.userData.tag || null };
  }
  return null;
}
function hitPip(x, y) {
  if (!pip) return false;
  applyCamera();
  const r = canvas.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObject(pip.root, true).some((h) => shown(h.object));
}
function onTapXY(x, y) {
  if (busy) return;
  if (hitPip(x, y)) { whereNext(); return; }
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
    if (!h.mech.isReady()) { selectSlot(h.mech.lock || 'copperGear'); return; }
    zoomTo(h.mech);
  } else if (mode === 'zoom' && h?.mech === current && h.tag && !current.solved) current.act(h.tag);
}
function beginPointer(x, y, kind, pointerId) {
  Snd.unlock();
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
  } else if (mode === 'overview' && !busy) {
    cam.az -= dx * 0.009;
    cam.el = Math.max(0.05, Math.min(1.25, cam.el + dy * 0.006));
    orbitPos(cam.pos);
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
  if (performance.now() - armed < 3000) { localStorage.removeItem(SAVE_KEY); location.reload(); return; }
  armed = performance.now();
  $('restart').classList.add('arm');
  say('Tap ↺ again to restart the Welcome Workshop from the first box.', 3000);
  setTimeout(() => $('restart').classList.remove('arm'), 3000);
});
$('again').addEventListener('click', () => { localStorage.removeItem(SAVE_KEY); location.reload(); });
addEventListener('resize', resize);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy && mode === 'zoom') zoomOut(); });

function pipTarget(out) {
  const b = boxes[cur];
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
  const sc = boxes[cur].def.scale;
  const zooming = mode === 'zoom' || mode === 'casket';
  const targetScale = sc * (zooming ? 0.62 : 1);
  const nextScale = pip.placed ? lerp(pip.root.scale.x, targetScale, 0.15) : targetScale;
  pip.root.scale.setScalar(nextScale);
  const hinting = performance.now() < pipHintUntil;
  pip.light.distance = 1.15 * Math.max(nextScale, 0.4);
  pip.light.intensity = hinting ? 1.7 : 1.05;
  const target = pipTarget(new THREE.Vector3());
  if (!pip.placed) { pip.base.copy(target); pip.placed = true; }
  else pip.base.lerp(target, 0.12);
  const amp = (hinting ? 0.16 : 0.05) * Math.max(sc, 0.45);
  pip.root.position.copy(pip.base);
  pip.root.position.y += Math.sin(t * (hinting ? 11 : 2.4)) * amp;
  pip.root.position.x += Math.cos(t * 0.7) * 0.04 * sc;
  const flap = Math.sin(t * (hinting ? 22 : 14)) * (hinting ? 0.62 : 0.4);
  pip.wings[0].rotation.z = 0.35 + flap;
  pip.wings[1].rotation.z = -0.35 - flap;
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
  if (boxes[cur]) {
    boxes[cur].mechs.forEach((m) => {
      if (m.solved) return;
      const ready = m.isReady();
      m.lampMat.emissive.setHex(ready ? 0xffa630 : 0x163840);
      m.lampMat.emissiveIntensity = ready ? 0.7 + Math.sin(t * 3 + m.w) * 0.5 : 0.35;
    });
  }
  if (rewards) rewards.rotation.y = t * 1.1;
  if (boxes[3] && boxes[3].slot && boxes[3].slot.seated) boxes[3].slot.gear.rotation.y = t * 0.7;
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

(async function boot() {
  try { const r = await fetch('./data/curriculum.json'); if (r.ok) setData(await r.json()); } catch (e) { /* built-in templates */ }
  save = loadSave();
  if (!save.done && save.box >= 2 && save.box < 3 && save.items.includes('copperGear')) {
    addIds(save.solved, MECH_IDS.b3);
    save.box = 3;
  }
  persist();
  buildBoxes();
  cur = save.box;
  boxes.forEach((b, k) => {
    b.group.visible = k === cur;
    b.group.position.set(0, restY(b), 0);
    b.group.scale.setScalar(b.def.scale);
  });
  boxes[cur].mechs.forEach((m) => { if (save.solved.includes(m.id)) { m.solved = true; solveAnim(m, false); } });
  if (boxes[3].slot && save.used.includes('copperGear')) {
    boxes[3].slot.gear.visible = true;
    boxes[3].slot.empty.visible = false;
    boxes[3].slot.gear.position.y = 0.04;
    boxes[3].slot.seated = true;
  }
  pip = buildPip();
  resize();
  setOverview();
  camera.position.copy(cam.pos);
  camera.lookAt(cam.target);
  updatePip(0);
  refreshHud();
  refreshBag();
  frame();
  $('loading').classList.add('gone');
  if (save.done) {
    cur = 3;
    boxes.forEach((b, k) => { b.group.visible = k === 3; b.group.position.set(0, restY(b), 0); });
    boxes[3].lid.rotation.x = -1.95;
    boxes[3].mechs.forEach((m) => { m.solved = true; solveAnim(m, false); });
    if (boxes[3].slot) {
      boxes[3].slot.gear.visible = true;
      boxes[3].slot.empty.visible = false;
      boxes[3].slot.gear.position.y = 0.04;
      boxes[3].slot.seated = true;
    }
    showRewards(false);
    refreshHud();
    finish();
  } else if (boxes[cur].mechs.every((m) => m.solved)) onCleared();
  else {
    let intro = boxes[cur].def.intro;
    if (cur === 3 && save.used.includes('copperGear')) intro = 'The copper gear is seated. Turn the casket and tap each glowing lamp.';
    say(intro, 12000);
  }
  if (DEBUG && window.mbDebug) window.mbDebug.ready = true;
  if (!DEBUG && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();

if (DEBUG) {
  window.mbDebug = {
    ready: false,
    state: () => ({
      box: cur, mode, busy, clearing, solved: [...save.solved], done: !!save.done,
      current: current?.id || null, items: [...save.items], used: [...save.used],
      code: save.code, pending: pendingSlot, needs: blockerItem(),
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
      if (wrongFirst && !m.codeStage) {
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
  };
}
