// MathBox v0.1 — Prologue: The Welcome Workshop. Plain JS + local Three.js, no build step.
import * as THREE from './vendor/three.module.js';
import { generate, setData, fmt } from './questions.js';

const DEBUG = new URLSearchParams(location.search).has('debug');
const SAVE_KEY = 'mathbox.v0.1.save';
const $ = (id) => document.getElementById(id);

// ---------- Story + level data ----------
const BOXES = [
  { id: 'b1', name: 'The Greeting Dial', tint: 0xffffff, scale: 1,
    intro: "Hello, Junior Curator! I'm Pip. Maestro Numerio built this Greeting Dial to welcome visitors who understand place value. Drag to turn the box, then tap a glowing part to look closer.",
    opened: 'Click! The lid lifts… and there is another box inside!',
    mechs: [
      { id: 'b1m1', face: 'front', type: 'dial', n: 4, gen: 'pvCompose', title: 'The Greeting Dial' },
      { id: 'b1m2', face: 'right', type: 'slider', gen: 'slider', title: 'The Place-Value Track' },
      { id: 'b1m3', face: 'left', type: 'choice', style: 'key', gen: 'round10', title: 'The Rounding Keys' },
    ] },
  { id: 'b2', name: 'The Apprentice Ledger', tint: 0xe0a47c, scale: 0.75,
    intro: "This is the Apprentice Ledger. Numerio's apprentices kept his workshop accounts here, adding every delivery carefully. Let's bring it back to life!",
    opened: 'The ledger balances! Something small and heavy rattles inside…',
    mechs: [
      { id: 'b2m1', face: 'front', type: 'counters', gen: 'countersAdd', title: 'The Ledger Abacus' },
      { id: 'b2m2', face: 'right', type: 'choice', style: 'gear', gen: 'missing', title: 'The Gear Lock' },
      { id: 'b2m3', face: 'left', type: 'dial', n: 3, gen: 'add3', title: 'The Ledger Drawer', drawer: true },
    ] },
  { id: 'b3', name: 'The Workshop Strongbox', tint: 0x9a7556, scale: 0.56,
    intro: 'The Workshop Strongbox! Numerio kept his most precious find in here. Use everything you have learned: place value and adding.',
    opened: 'The Strongbox opens with a soft chime. A glowing piece of the Archive rises out…',
    mechs: [
      { id: 'b3m1', face: 'front', type: 'dial', n: 4, gen: 'expanded4', title: 'The Strongbox Dial' },
      { id: 'b3m2', face: 'right', type: 'choice', style: 'key', gen: 'round100', title: 'The Hundreds Keys' },
      { id: 'b3m3', face: 'left', type: 'slider', gen: 'slider', title: 'The Vault Track' },
      { id: 'b3m4', face: 'top', type: 'dial', n: 4, gen: 'word4', title: 'The Casket Lid' },
    ] },
];
const ENDING = 'You found the first Archive Fragment! It shows a tiny piece of Maestro Numerio\'s map. The Welcome Workshop is awake again, and the Grand Counting Room is next.';
const HOW = { dial: 'Tap a drum (or ▲) to count up, ▼ to count down. Then press Try it.', slider: 'Drag the brass token (or tap a column). Then press Try it.',
  counters: 'Tap a rod to add a bead, ▼ to take one away. Then press Try it.', choice: 'Tap the key or gear you think is right.' };

// ---------- Save ----------
let save = { box: 0, solved: [], done: false };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s.box === 'number') save = { box: Math.min(2, Math.max(0, s.box)), solved: Array.isArray(s.solved) ? s.solved : [], done: !!s.done }; } catch (e) { /* fresh */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };

// ---------- Audio (synthesized) ----------
const Snd = (() => {
  let ctx = null, on = localStorage.getItem('mathbox.sound') !== 'off';
  const unlock = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } } if (ctx.state === 'suspended') ctx.resume(); };
  const tone = (f, t0, dur, type = 'sine', vol = 0.15, f2) => {
    if (!ctx || !on) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  };
  const noise = (t0, dur, freq, vol = 0.2) => {
    if (!ctx || !on) return; const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2; g.gain.value = vol;
    s.connect(f).connect(g).connect(ctx.destination); s.start(ctx.currentTime + t0);
  };
  return { unlock, get on() { return on; }, toggle() { on = !on; localStorage.setItem('mathbox.sound', on ? 'on' : 'off'); return on; },
    tick() { noise(0, 0.05, 3200, 0.35); tone(1800, 0, 0.03, 'square', 0.03); },
    click() { noise(0, 0.08, 1400, 0.5); tone(220, 0, 0.08, 'triangle', 0.08); },
    wrong() { tone(330, 0, 0.18, 'triangle', 0.1, 260); tone(262, 0.16, 0.25, 'triangle', 0.08, 220); },
    chime() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.6, 'sine', 0.12)); },
    open() { tone(90, 0, 0.9, 'sawtooth', 0.03, 140); noise(0, 0.5, 600, 0.25); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5 + i * 0.12, 0.9, 'sine', 0.1)); },
  };
})();

// ---------- Renderer / scene ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: DEBUG });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120d0a); scene.fog = new THREE.Fog(0x120d0a, 14, 34);
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 100);

(function envMap() { // simple procedural "workshop" reflections so brass looks metallic
  const es = new THREE.Scene(); const box = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x2a1c10, side: THREE.BackSide })); es.add(box);
  const lamp = (c, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  lamp(0xfff0d0, 0, 4.9, 0, 6, 3); lamp(0xffc080, 4.9, 1, 2, 3, 3); lamp(0x80d0ff, -4.9, 0.5, -1, 2, 4); lamp(0x806040, 0, -4.9, 0, 8, 8);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.04).texture; pm.dispose();
})();
scene.add(new THREE.HemisphereLight(0xffe8c8, 0x2a1a0e, 0.6));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(4, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); scene.add(sun);
const fill = new THREE.PointLight(0x7fd8ff, 6, 12); fill.position.set(-4, 3, 3); scene.add(fill);

// ---------- Procedural textures ----------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); } return t; }
function woodCanvas(base, line) {
  const [c, g] = cv(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) {
    g.strokeStyle = line; g.globalAlpha = 0.05 + Math.random() * 0.18; g.lineWidth = 0.6 + Math.random() * 2.4; g.beginPath();
    const y0 = Math.random() * 512, a = 2 + Math.random() * 8, f = 0.004 + Math.random() * 0.01, ph = Math.random() * 6;
    for (let x = 0; x <= 512; x += 8) { const y = y0 + Math.sin(x * f + ph) * a + Math.sin(x * 0.05 + i) * 0.8; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  g.globalAlpha = 1; return c;
}
const woodTex = tex(woodCanvas('#b9844f', '#4a2810'), 1);
const tableTex = tex(woodCanvas('#5a3a22', '#1e1008'), 5);
function engraved(text, w, h, { size = 0.6, bg = true, color = '#f3d79a', font = 'Georgia' } = {}) {
  const [c, g] = cv(w, h);
  if (bg) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6b4e22'); gr.addColorStop(1, '#3d2a10'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#d6aa50'; g.lineWidth = Math.max(3, h * 0.04); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = h * size; g.font = `bold ${px}px ${font}`; while (g.measureText(text).width > w * 0.9 && px > 8) { px -= 2; g.font = `bold ${px}px ${font}`; }
  g.fillStyle = '#00000099'; g.fillText(text, w / 2 + 2, h / 2 + 3); g.fillStyle = color; g.fillText(text, w / 2, h / 2);
  return tex(c);
}
const M = {
  brass: new THREE.MeshStandardMaterial({ color: 0xd4a548, metalness: 0.85, roughness: 0.32 }),
  darkBrass: new THREE.MeshStandardMaterial({ color: 0x7a5a24, metalness: 0.8, roughness: 0.45 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x2b2622, metalness: 0.6, roughness: 0.6 }),
  felt: new THREE.MeshStandardMaterial({ color: 0x3a1418, roughness: 0.95 }),
  bead: new THREE.MeshStandardMaterial({ color: 0xc23b2a, roughness: 0.35, metalness: 0.1 }),
  hit: new THREE.MeshBasicMaterial({ visible: false }),
};
const plateMat = (text, w, h, opt) => new THREE.MeshStandardMaterial({ map: engraved(text, w, h, opt), metalness: 0.55, roughness: 0.45 });
const labelMat = (text, w = 256, h = 96, size = 0.7) => new THREE.MeshBasicMaterial({ map: engraved(text, w, h, { bg: false, size }), transparent: true, depthWrite: false });

// table
const table = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.8 }));
table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

// ---------- Tweens ----------
const tweens = [];
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
function tween(ms, fn, e = ease) { return new Promise((res) => tweens.push({ t0: performance.now(), ms, fn, e, res })); }
const wait = (ms) => tween(ms, () => {});
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Mechanisms ----------
const S = 2.4, T = 0.08; // nominal box size and wall thickness (smaller boxes are scaled groups)
function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, tag) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; if (tag) m.userData.tag = tag; parent.add(m); return m; }

function buildMech(def, box) {
  const m = { ...def, box, solved: false, wrong: 0, value: 0, group: new THREE.Group(), inner: new THREE.Group() };
  m.q = generate(def.gen);
  const g = m.inner; m.group.add(g);
  const W = def.type === 'counters' ? 1.5 : 1.8, H = def.type === 'counters' ? 1.5 : (def.type === 'choice' ? 1.05 : 1.2);
  m.w = W; m.h = H;
  addMesh(g, new THREE.BoxGeometry(W, H, 0.05), M.darkBrass, 0, 0, 0.025);
  addMesh(g, new THREE.BoxGeometry(W - 0.08, H - 0.08, 0.02), M.felt, 0, 0, 0.055);
  addMesh(g, new THREE.PlaneGeometry(W * 0.8, 0.17), plateMat(def.title.toUpperCase(), 512, 64, { size: 0.55 }), 0, H / 2 - 0.15, 0.067);
  m.lampMat = new THREE.MeshStandardMaterial({ color: 0x3a2a10, emissive: 0xffa630, emissiveIntensity: 1 });
  addMesh(g, new THREE.SphereGeometry(0.045, 16, 12), m.lampMat, W / 2 - 0.1, H / 2 - 0.1, 0.07);
  const base = 0.065;
  if (def.type === 'dial') {
    const n = def.n, sp = 0.36, x0 = -((n - 1) * sp) / 2, labels = ['Th', 'H', 'T', 'O'].slice(4 - n);
    const [c, cx] = cv(1024, 264); const gr = cx.createLinearGradient(0, 0, 0, 264); gr.addColorStop(0, '#2a1d0c'); gr.addColorStop(0.5, '#e8d5a8'); gr.addColorStop(1, '#2a1d0c');
    cx.fillStyle = gr; cx.fillRect(0, 0, 1024, 264); cx.font = 'bold 170px Georgia'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) { cx.fillStyle = '#2b1a08'; cx.fillText(String(i), (i + 0.5) * 102.4, 140); cx.fillStyle = '#8a6a32'; cx.fillRect(i * 102.4, 0, 3, 264); }
    const drumMat = new THREE.MeshStandardMaterial({ map: tex(c), metalness: 0.2, roughness: 0.5 });
    m.digits = Array(n).fill(0); m.drums = []; m.angles = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * sp;
      const d = addMesh(g, new THREE.CylinderGeometry(0.16, 0.16, 0.26, 40), [drumMat, M.brass, M.brass], x, -0.02, base + 0.17, { a: 'inc', i });
      d.rotation.y = -(0.5 / 10) * Math.PI * 2; m.angles[i] = d.rotation.y; m.drums.push(d);
      const up = addMesh(g, new THREE.ConeGeometry(0.07, 0.1, 3), M.brass, x, 0.21, base + 0.1, { a: 'inc', i });
      const dn = addMesh(g, new THREE.ConeGeometry(0.07, 0.1, 3), M.brass, x, -0.25, base + 0.1, { a: 'dec', i }); dn.rotation.z = Math.PI;
      addMesh(g, new THREE.BoxGeometry(0.3, 0.16, 0.12), M.hit, x, 0.21, base + 0.1, { a: 'inc', i }); // bigger touch targets
      addMesh(g, new THREE.BoxGeometry(0.3, 0.16, 0.12), M.hit, x, -0.25, base + 0.1, { a: 'dec', i });
      addMesh(g, new THREE.PlaneGeometry(0.3, 0.12), labelMat(labels[i], 128, 48), x, -0.43, base + 0.01);
      for (const sx of [-1, 1]) addMesh(g, new THREE.BoxGeometry(0.12, 0.32, 0.03), M.darkBrass, x + sx * 0.12, -0.02, base + 0.345, { a: 'inc', i }); // window bezel: one digit shows
    }
    m.setValue = (v, anim = true) => { const s = String(v).padStart(n, '0').slice(-n); for (let i = 0; i < n; i++) { const target = +s[i]; while (m.digits[i] !== target) m.act({ a: 'inc', i }, anim, true); } };
    m.act = ({ a, i }, anim = true, silent = false) => {
      const step = (Math.PI * 2) / 10; const dir = a === 'inc' ? 1 : -1;
      m.digits[i] = (m.digits[i] + dir + 10) % 10; m.angles[i] -= dir * step; const d = m.drums[i], from = d.rotation.y, to = m.angles[i];
      if (anim) tween(160, (p) => { d.rotation.y = lerp(from, to, p); }); else d.rotation.y = to;
      if (!silent) Snd.tick(); m.value = +m.digits.join('');
    };
  } else if (def.type === 'slider') {
    const labels = m.q.labels, cw = 0.38, x0 = -1.5 * cw, ty = -0.27;
    addMesh(g, new THREE.PlaneGeometry(1.1, 0.3), plateMat(m.q.number, 384, 104, { size: 0.75 }), 0, 0.17, base + 0.005);
    addMesh(g, new THREE.BoxGeometry(cw * 4 + 0.08, 0.42, 0.03), M.iron, 0, ty, base + 0.015);
    m.cells = [];
    for (let i = 0; i < 4; i++) {
      const x = x0 + i * cw;
      addMesh(g, new THREE.PlaneGeometry(cw - 0.03, 0.38), new THREE.MeshStandardMaterial({ color: 0x5a3e1c, metalness: 0.4, roughness: 0.6 }), x, ty, base + 0.032, { a: 'cell', i });
      addMesh(g, new THREE.PlaneGeometry(cw - 0.04, 0.14), labelMat(labels[i], 128, 56), x, ty + 0.1, base + 0.034);
      m.cells.push(x);
    }
    m.token = addMesh(g, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 28), M.brass, m.cells[0], ty - 0.07, base + 0.06, { a: 'token' });
    m.token.rotation.x = Math.PI / 2; m.value = 0;
    m.moveTo = (i, anim = true) => { const from = m.token.position.x, to = m.cells[i]; m.value = i; if (anim) tween(180, (p) => { m.token.position.x = lerp(from, to, p); }); else m.token.position.x = to; };
    m.setValue = (v) => m.moveTo(v, true);
    m.act = ({ a, i }) => { if (a === 'cell') { m.moveTo(i); Snd.tick(); } };
    m.dragX = (lx) => { m.token.position.x = Math.max(m.cells[0], Math.min(m.cells[3], lx)); };
    m.dragEnd = () => { let best = 0; m.cells.forEach((x, i) => { if (Math.abs(x - m.token.position.x) < Math.abs(m.cells[best] - m.token.position.x)) best = i; }); m.moveTo(best); Snd.tick(); };
  } else if (def.type === 'choice') {
    m.keys = [];
    m.q.choices.forEach((v, i) => {
      const x = (i - 1) * 0.56, k = new THREE.Group(); k.position.set(x, -0.08, base); g.add(k);
      if (def.style === 'gear') {
        const gear = new THREE.Group(); k.add(gear);
        addMesh(gear, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 32), M.brass, 0, 0, 0.05, { a: 'choice', i }).rotation.x = Math.PI / 2;
        for (let t = 0; t < 12; t++) { const a = (t / 12) * Math.PI * 2; const tt = addMesh(gear, new THREE.BoxGeometry(0.06, 0.07, 0.07), M.brass, Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0.05, { a: 'choice', i }); tt.rotation.z = a; }
        addMesh(gear, new THREE.CircleGeometry(0.15, 32), plateMat(fmt(v), 256, 256, { size: 0.32 }), 0, 0, 0.087, { a: 'choice', i });
        k.userData.spin = gear;
      } else {
        addMesh(k, new THREE.BoxGeometry(0.5, 0.34, 0.08), M.brass, 0, 0, 0.05, { a: 'choice', i });
        addMesh(k, new THREE.PlaneGeometry(0.44, 0.28), plateMat(fmt(v), 320, 200, { size: 0.42 }), 0, 0, 0.092, { a: 'choice', i });
      }
      m.keys.push(k);
    });
    m.setValue = (v) => { m.value = v; };
    m.act = ({ i }) => { const k = m.keys[i]; Snd.click(); tween(120, (p) => { k.position.z = base - 0.04 * Math.sin(p * Math.PI); }); if (k.userData.spin) { const s = k.userData.spin; const r0 = s.rotation.z; tween(500, (p) => { s.rotation.z = r0 - p * 1.2; }); } m.value = m.q.choices[i]; submit(m); };
  } else if (def.type === 'counters') {
    const rods = ['H', 'T', 'O'], sp = 0.42; m.counts = [0, 0, 0]; m.beads = [];
    rods.forEach((lab, r) => {
      const x = (r - 1) * sp;
      addMesh(g, new THREE.CylinderGeometry(0.018, 0.018, 0.95, 10), M.brass, x, 0.02, base + 0.08);
      addMesh(g, new THREE.BoxGeometry(0.3, 0.98, 0.16), M.hit, x, 0.02, base + 0.08, { a: 'inc', i: r });
      const bs = [];
      for (let b = 0; b < 9; b++) { const bead = addMesh(g, new THREE.SphereGeometry(0.055, 18, 12), M.bead, x, -0.4 + b * 0.1, base + 0.08, { a: 'inc', i: r }); bead.scale.set(1.5, 0.85, 1.2); bead.visible = false; bs.push(bead); }
      m.beads.push(bs);
      addMesh(g, new THREE.PlaneGeometry(0.3, 0.12), labelMat(lab, 128, 48), x, -0.52, base + 0.01);
      const dn = addMesh(g, new THREE.ConeGeometry(0.06, 0.09, 3), M.brass, x, -0.63, base + 0.08, { a: 'dec', i: r }); dn.rotation.z = Math.PI;
      addMesh(g, new THREE.BoxGeometry(0.3, 0.14, 0.12), M.hit, x, -0.63, base + 0.08, { a: 'dec', i: r });
    });
    const show = () => { m.beads.forEach((bs, r) => bs.forEach((b, j) => { b.visible = j < m.counts[r]; })); m.value = m.counts[0] * 100 + m.counts[1] * 10 + m.counts[2]; };
    m.act = ({ a, i }) => { m.counts[i] = (m.counts[i] + (a === 'inc' ? 1 : 9)) % 10; show(); Snd.tick(); };
    m.setValue = (v) => { const s = String(v).padStart(3, '0'); m.counts = [+s[0], +s[1], +s[2]]; show(); };
  }
  m.group.traverse((o) => { o.userData.mech = m; });
  return m;
}

// ---------- Boxes ----------
const FACE = { front: { p: [0, -0.1, S / 2], r: [0, 0, 0], n: [0, 0, 1], az: 0, el: 0.12 },
  right: { p: [S / 2, -0.1, 0], r: [0, Math.PI / 2, 0], n: [1, 0, 0], az: Math.PI / 2, el: 0.12 },
  left: { p: [-S / 2, -0.1, 0], r: [0, -Math.PI / 2, 0], n: [-1, 0, 0], az: -Math.PI / 2, el: 0.12 },
  top: { n: [0, 1, 0], az: 0, el: 1.45 } };
let boxes = [];
function buildBoxes() { boxes = BOXES.map((def, k) => {
  const b = { def, k, group: new THREE.Group(), mechs: [] };
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, color: def.tint, roughness: 0.62, metalness: 0.05 });
  const G = b.group; G.scale.setScalar(def.scale);
  const body = new THREE.Group(); G.add(body); b.body = body;
  addMesh(body, new THREE.BoxGeometry(S, T, S), wood, 0, -S / 2 + T / 2, 0).receiveShadow = true;
  const wh = S - 2 * T, wy = -S / 2 + T + wh / 2;
  addMesh(body, new THREE.BoxGeometry(S, wh, T), wood, 0, wy, S / 2 - T / 2); addMesh(body, new THREE.BoxGeometry(S, wh, T), wood, 0, wy, -S / 2 + T / 2);
  addMesh(body, new THREE.BoxGeometry(T, wh, S - 2 * T), wood, S / 2 - T / 2, wy, 0); addMesh(body, new THREE.BoxGeometry(T, wh, S - 2 * T), wood, -S / 2 + T / 2, wy, 0);
  addMesh(body, new THREE.BoxGeometry(S - 2 * T, 0.02, S - 2 * T), M.felt, 0, -S / 2 + T + 0.01, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addMesh(body, new THREE.BoxGeometry(0.12, S - T, 0.12), M.brass, sx * (S / 2 - 0.03), -T / 2, sz * (S / 2 - 0.03));
  addMesh(body, new THREE.PlaneGeometry(1.6, 0.36), plateMat(def.name.toUpperCase(), 640, 144, { size: 0.42 }), 0, 0.2, -S / 2 - 0.002).rotation.y = Math.PI;
  addMesh(body, new THREE.PlaneGeometry(0.9, 0.9), plateMat('M', 256, 256, { size: 0.7 }), 0, -0.55, -S / 2 - 0.002).rotation.y = Math.PI;
  // lid hinged at the back edge
  const lid = new THREE.Group(); lid.position.set(0, S / 2 - T, -S / 2); G.add(lid); b.lid = lid;
  addMesh(lid, new THREE.BoxGeometry(S + 0.04, T, S + 0.04), wood, 0, T / 2, S / 2);
  addMesh(lid, new THREE.BoxGeometry(S + 0.08, 0.06, S + 0.08), M.brass, 0, 0.01, S / 2);
  if (!def.mechs.some((x) => x.face === 'top')) addMesh(lid, new THREE.CircleGeometry(0.5, 40), plateMat('✦', 256, 256, { size: 0.6 }), 0, T + 0.003, S / 2).rotation.x = -Math.PI / 2;
  def.mechs.forEach((md) => {
    const m = buildMech(md, b); b.mechs.push(m);
    if (md.face === 'top') { m.group.position.set(0, T + 0.002, S / 2); m.group.rotation.x = -Math.PI / 2; lid.add(m.group); }
    else { const f = FACE[md.face]; m.group.position.set(...f.p); m.group.rotation.set(...f.r); body.add(m.group); }
  });
  scene.add(G); G.visible = false;
  return b;
}); }
const sizeOf = (b) => S * b.def.scale;
const restY = (b) => sizeOf(b) / 2;

// ---------- Camera rig ----------
const cam = { az: 0.55, el: 0.36, dist: 8, target: new THREE.Vector3(), pos: new THREE.Vector3(), offY: 0 };
let mode = 'overview', current = null, busy = false, cur = 0;
function overviewDist(b) {
  const s = sizeOf(b) * 1.75, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max((s / 2) / t, (s / 2) / (t * camera.aspect)) * 1.12;
}
function orbitPos(out = new THREE.Vector3()) {
  return out.set(Math.sin(cam.az) * Math.cos(cam.el), Math.sin(cam.el), Math.cos(cam.az) * Math.cos(cam.el)).multiplyScalar(cam.dist).add(cam.target);
}
function setOverview() { const b = boxes[cur]; cam.target.set(0, restY(b) * 0.85, 0); cam.dist = overviewDist(b); orbitPos(cam.pos); }
function resize() {
  if (!boxes.length) return;
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (mode === 'overview' && !busy) setOverview(); else if (mode === 'zoom' && current && !busy) { const z = zoomPose(current); cam.pos.copy(z.pos); cam.target.copy(z.target); cam.offY = z.offY; }
}
function zoomPose(m) {
  const panelH = $('panel').getBoundingClientRect().height || innerHeight * 0.4, H = innerHeight;
  const sc = m.box.def.scale, w = m.w * sc, h = m.h * sc, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const avail = Math.max(0.35, (H - panelH - 50) / H);
  const d = Math.max((h * 1.15 / 2) / t / avail, (w * 1.12 / 2) / (t * camera.aspect));
  const c = new THREE.Vector3(); m.inner.getWorldPosition(c);
  const n = new THREE.Vector3(...FACE[m.face].n);
  const pos = c.clone().addScaledVector(n, d + 0.06 * sc); if (m.face === 'top') pos.z += d * 0.02;
  return { pos, target: c, offY: (panelH - 50) / 2 };
}

// ---------- UI ----------
const ui = { pip: $('pip'), piptext: $('piptext'), panel: $('panel'), tip: $('tip') };
let pipTimer = 0;
function say(text, ms = 9000) { ui.piptext.textContent = text; ui.pip.classList.remove('hide'); clearTimeout(pipTimer); if (ms) pipTimer = setTimeout(() => ui.pip.classList.add('hide'), ms); }
ui.pip.addEventListener('click', () => ui.pip.classList.add('hide'));
function refreshHud() {
  const b = boxes[cur]; $('boxname').textContent = `Box ${cur + 1} of 3 · ${b.def.name}`;
  $('lamps').innerHTML = b.mechs.map((m) => `<span class="${m.solved ? 'on' : ''}"></span>`).join('');
}
function feedback(text, cls = '') { const f = $('pfb'); f.textContent = text; f.className = cls; }

// ---------- Zoom ----------
async function zoomTo(m) {
  if (busy || mode !== 'overview' || m.solved) return;
  busy = true; current = m; mode = 'zoom'; Snd.click();
  $('ptitle').textContent = m.title; $('pcomp').textContent = m.q.competency; $('pq').textContent = m.q.prompt; $('phow').textContent = HOW[m.type];
  feedback(''); $('try').hidden = m.type === 'choice'; $('try').disabled = false;
  ui.panel.hidden = false; ui.tip.hidden = true; ui.pip.classList.add('hide');
  const f = FACE[m.face]; const az0 = cam.az, el0 = cam.el;
  let daz = f.az - az0; daz = Math.atan2(Math.sin(daz), Math.cos(daz));
  await tween(420, (p) => { cam.az = az0 + daz * p; cam.el = lerp(el0, f.el, p); orbitPos(cam.pos); });
  const z = zoomPose(m), p0 = cam.pos.clone(), t0 = cam.target.clone();
  await tween(650, (p) => { cam.pos.lerpVectors(p0, z.pos, p); cam.target.lerpVectors(t0, z.target, p); cam.offY = z.offY * p; });
  busy = false;
}
async function zoomOut() {
  if (mode !== 'zoom') return;
  busy = true; ui.panel.hidden = true; ui.tip.hidden = false;
  const p0 = cam.pos.clone(), t0 = cam.target.clone(), o0 = cam.offY, el0 = cam.el;
  const b = boxes[cur]; const tt = new THREE.Vector3(0, restY(b) * 0.85, 0);
  cam.dist = overviewDist(b);
  await tween(600, (p) => { cam.el = lerp(el0, 0.36, p); const save = cam.target.clone(); cam.target.copy(tt); const op = orbitPos(); cam.target.copy(save);
    cam.pos.lerpVectors(p0, op, p); cam.target.lerpVectors(t0, tt, p); cam.offY = o0 * (1 - p); });
  mode = 'overview'; current = null; busy = false;
}

// ---------- Answer flow ----------
let lastSubmit = 0;
async function submit(m) {
  const now = performance.now();
  if (m.solved || mode !== 'zoom' || current !== m || now - lastSubmit < 450) return;
  lastSubmit = now;
  if (m.value === m.q.answer) {
    m.solved = true; busy = true; $('try').disabled = true; Snd.chime();
    feedback('Unlocked! Well done, Curator.', 'good');
    save.solved = [...new Set([...save.solved, m.id])]; persist(); refreshHud();
    await solveAnim(m, true);
    await wait(500); busy = false; await zoomOut();
    if (boxes[cur].mechs.every((x) => x.solved)) await openBox();
    else say(pick(['Nice! Look around the box for another glowing lamp.', 'That part is open. Turn the box to find the next one.', 'Great reasoning! What else is still locked?']), 5000);
  } else {
    m.wrong++; Snd.wrong();
    const h = m.q.hints[Math.min(m.wrong - 1, m.q.hints.length - 1)];
    feedback(`Not quite. Pip's hint: ${h}`, 'bad');
    const g = m.inner; tween(380, (p) => { g.position.x = Math.sin(p * Math.PI * 6) * 0.02 * (1 - p); });
  }
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function solveAnim(m, anim) {
  m.lampMat.emissive.setHex(0x3ff0d0); m.lampMat.emissiveIntensity = 2.2;
  const dz = m.drawer ? 0.45 : -0.03; const g = m.inner;
  if (!anim) { g.position.z = dz; return Promise.resolve(); }
  return tween(m.drawer ? 800 : 350, (p) => { g.position.z = dz * p; });
}

// ---------- Box opening / nesting ----------
let fragment = null;
async function openBox() {
  busy = true; const b = boxes[cur];
  await wait(250);
  const op = cam.pos.clone(), ot = cam.target.clone(), az0 = cam.az, el0 = cam.el;
  await tween(600, (p) => { cam.az = lerp(az0, 0.35, p); cam.el = lerp(el0, 0.42, p); cam.pos.lerp(orbitPos(), p); cam.target.lerp(ot, 1); });
  Snd.open(); say(b.def.opened, 7000);
  await tween(1100, (p) => { b.lid.rotation.x = -1.95 * p; });
  if (cur < 2) {
    const nb = boxes[cur + 1], sc = b.def.scale, inside = (-S / 2 + T + 0.02) * sc + restY(nb);
    nb.group.position.set(0, restY(b) + inside, 0); nb.group.visible = true;
    const lift = sizeOf(b) + restY(nb) + 0.25;
    await tween(1200, (p) => { nb.group.position.y = lerp(restY(b) + inside, lift, p); });
    const t0 = cam.target.clone(), d0 = cam.dist;
    await tween(800, (p) => { b.group.scale.setScalar(sc * (1 - p * 0.999)); b.group.position.y = 0; b.group.position.x = -p * 0.4; });
    b.group.visible = false;
    cur++; save.box = cur; persist();
    const tt = new THREE.Vector3(0, restY(nb) * 0.85, 0), d1 = overviewDist(nb);
    await tween(900, (p) => { nb.group.position.y = lerp(lift, restY(nb), p); cam.target.lerpVectors(t0, tt, p); cam.dist = lerp(d0, d1, p); cam.el = lerp(0.42, 0.36, p); cam.az = 0.35 + p * 0.2; orbitPos(cam.pos); });
    refreshHud(); say(nb.def.intro, 12000);
  } else {
    showFragment(true);
    const f = fragment, top = sizeOf(b) + 0.15;
    await tween(1600, (p) => { f.position.y = lerp(restY(b), top + 0.5, p); });
    await wait(900); finish();
  }
  busy = false;
}
function showFragment(anim) {
  if (fragment) return;
  fragment = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshStandardMaterial({ color: 0x9ffff0, emissive: 0x2fd6bd, emissiveIntensity: 1.4, metalness: 0.2, roughness: 0.15 }));
  gem.scale.set(0.8, 1.3, 0.8); fragment.add(gem); fragment.add(new THREE.PointLight(0x3ff0d0, 8, 5));
  fragment.position.y = anim ? restY(boxes[2]) : sizeOf(boxes[2]) + 0.65; scene.add(fragment);
}
function finish() { save.done = true; persist(); $('donetext').textContent = ENDING; $('done').hidden = false; say(ENDING, 0); ui.pip.classList.add('hide'); }

// ---------- Input ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let pd = null, dragMech = null;
function pickAt(e) {
  const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const vis = boxes[cur].group; const hits = ray.intersectObject(vis, true);
  for (const h of hits) { if (!h.object.visible && h.object.material !== M.hit) continue; return { obj: h.object, point: h.point, mech: h.object.userData.mech, tag: h.object.userData.tag }; }
  return null;
}
canvas.addEventListener('pointerdown', (e) => {
  Snd.unlock(); if (pd) return; // ignore second finger
  pd = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, moved: 0 };
  canvas.setPointerCapture(e.pointerId);
  if (mode === 'zoom' && !busy) { const h = pickAt(e); if (h && h.mech === current && h.tag?.a === 'token') dragMech = current; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!pd || e.pointerId !== pd.id) return;
  const dx = e.clientX - pd.x, dy = e.clientY - pd.y; pd.moved += Math.abs(dx) + Math.abs(dy);
  pd.x = e.clientX; pd.y = e.clientY;
  if (dragMech) { // project pointer onto the mechanism plane
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(dragMech.inner.matrixWorld), p0 = new THREE.Vector3(); dragMech.inner.getWorldPosition(p0);
    const hit = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, p0), hit)) dragMech.dragX(dragMech.inner.worldToLocal(hit).x);
  } else if (mode === 'overview' && !busy) {
    cam.az -= dx * 0.009; cam.el = Math.max(0.05, Math.min(1.25, cam.el + dy * 0.006)); orbitPos(cam.pos);
  }
});
function endPointer(e) {
  if (!pd || e.pointerId !== pd.id) return;
  const tap = pd.moved < 10 && performance.now() - pd.t < 700;
  if (dragMech) { const m = dragMech; dragMech = null; if (tap) { const h = pickAt(e); if (h?.tag) m.act(h.tag); } else m.dragEnd(); }
  else if (tap && e.type === 'pointerup') onTap(e);
  pd = null;
}
canvas.addEventListener('pointerup', endPointer); canvas.addEventListener('pointercancel', endPointer);
function onTap(e) {
  if (busy) return;
  const h = pickAt(e);
  if (mode === 'overview') {
    if (!h?.mech) return;
    if (h.mech.solved) { say('That part is already open. Find a lamp that is still glowing orange.', 4000); return; }
    zoomTo(h.mech);
  } else if (mode === 'zoom' && h?.mech === current && h.tag && !current.solved) current.act(h.tag);
}
$('back').addEventListener('click', () => { if (!busy) zoomOut(); });
$('try').addEventListener('click', () => { if (!busy && current) submit(current); });
$('snd').textContent = Snd.on ? '🔊' : '🔇';
$('snd').addEventListener('click', () => { $('snd').textContent = Snd.toggle() ? '🔊' : '🔇'; });
let armed = 0;
$('restart').addEventListener('click', () => {
  if (performance.now() - armed < 3000) { localStorage.removeItem(SAVE_KEY); location.reload(); return; }
  armed = performance.now(); $('restart').classList.add('arm'); say('Tap ↺ again to restart the Prologue from the first box.', 3000);
  setTimeout(() => $('restart').classList.remove('arm'), 3000);
});
$('again').addEventListener('click', () => { localStorage.removeItem(SAVE_KEY); location.reload(); });
addEventListener('resize', resize);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy) zoomOut(); });

// ---------- Loop ----------
const clock = new THREE.Clock();
function frame() {
  const now = performance.now();
  for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; const p = Math.min(1, (now - tw.t0) / tw.ms); tw.fn(tw.e(p)); if (p >= 1) { tweens.splice(i, 1); tw.res(); } }
  const t = clock.getElapsedTime();
  boxes[cur].mechs.forEach((m) => { if (!m.solved) m.lampMat.emissiveIntensity = 0.7 + Math.sin(t * 3) * 0.5; });
  if (fragment) fragment.rotation.y = t * 1.2;
  camera.position.copy(cam.pos); camera.lookAt(cam.target);
  if (cam.offY > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, cam.offY, innerWidth, innerHeight); else if (camera.view?.enabled) camera.clearViewOffset();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------- Boot ----------
(async function boot() {
  try { const r = await fetch('./data/curriculum.json'); if (r.ok) setData(await r.json()); } catch (e) { /* use built-in templates */ }
  buildBoxes();
  cur = save.box;
  boxes.forEach((b, k) => { b.group.visible = k === cur; b.group.position.set(0, restY(b), 0); });
  boxes[cur].mechs.forEach((m) => { if (save.solved.includes(m.id)) { m.solved = true; solveAnim(m, false); } });
  resize(); setOverview(); refreshHud(); frame();
  $('loading').classList.add('gone');
  if (save.done) { boxes[2].lid.rotation.x = -1.95; boxes[2].mechs.forEach((m) => { m.solved = true; solveAnim(m, false); }); showFragment(false); refreshHud(); finish(); }
  else if (boxes[cur].mechs.every((m) => m.solved)) openBox();
  else say(boxes[cur].def.intro, 12000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
// ---------- Debug helper (?debug=1 only) ----------
if (DEBUG) {
  window.mbDebug = {
    state: () => ({ box: cur, mode, busy, solved: [...save.solved], done: save.done, current: current?.id || null }),
    async solveCurrent(wrongFirst = false) {
      const m = boxes[cur].mechs.find((x) => !x.solved); if (!m) return 'none';
      while (busy) await wait(50);
      if (mode === 'zoom' && current !== m) await zoomOut();
      if (mode !== 'zoom') await zoomTo(m);
      if (wrongFirst) { m.setValue(m.type === 'slider' ? (m.q.answer + 1) % 4 : m.q.answer + (m.type === 'choice' ? 0 : 1)); if (m.type === 'choice') m.value = -1; lastSubmit = 0; await submit(m); await wait(500); }
      if (m.type === 'choice') { const i = m.q.choices.indexOf(m.q.answer); lastSubmit = 0; m.act({ a: 'choice', i }); }
      else { m.setValue(m.q.answer); await wait(300); lastSubmit = 0; submit(m); }
      await wait(100); while (busy) await wait(50);
      return m.id;
    },
    mech: (id) => boxes[cur].mechs.find((m) => m.id === id), submitCurrent: () => { lastSubmit = 0; return submit(current); },
    zoomTo: (id) => zoomTo(boxes[cur].mechs.find((m) => m.id === id)), zoomOut, answers: () => boxes[cur].mechs.map((m) => [m.id, m.q.answer]),
  };
}
