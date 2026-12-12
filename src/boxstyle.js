// MathBox — painted-chest styling for the 3D Puzzle Boxes (Floors 1–3).
// Procedural weathered panels, antique-brass corner plates with domed rivets, gem accents and velvet linings,
// so the box you open looks like the painted chest you clicked in the room art.
import * as THREE from './vendor/three.module.js';

const rngOf = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const css = (c, d = 0, s = 0) => new THREE.Color(c).offsetHSL(0, s, d).getStyle();
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

export const PALETTES = {
  teal: { base: 0x215c63, dark: 0x0d2c33, light: 0x37868a, gem: 0x14b8ab, gemEmit: 0x077a72, lining: 0x0a1f26, plate: 0x0d2a2f, plateTop: '#17464e', plateBot: '#0a252b', rough: 0.62, metal: 0.28, brass: 0xcf9f3e, wear: '#d2a94e' },
  teal2: { base: 0x215864, dark: 0x0a2128, light: 0x37838f, gem: 0x14b8ab, gemEmit: 0x077a72, lining: 0x08181e, plate: 0x0b2429, plateTop: '#14404a', plateBot: '#08212a', rough: 0.52, metal: 0.3, brass: 0xcf9f3e, wear: '#d2a94e' },
  plum: { base: 0x5e2c5a, dark: 0x30112f, light: 0x82507b, gem: 0xe89a2a, gemEmit: 0x8a4e06, lining: 0x2a0c22, plate: 0x2a1024, plateTop: '#47213f', plateBot: '#25101f', rough: 0.5, metal: 0.3, brass: 0xcf9f3e, wear: '#d9ae56' },
  plum2: { base: 0x6a3d7a, dark: 0x371850, light: 0x8e64a0, gem: 0xe89a2a, gemEmit: 0x8a4e06, lining: 0x2a0f2e, plate: 0x2b1230, plateTop: '#472460', plateBot: '#27122f', rough: 0.58, metal: 0.26, brass: 0xcf9f3e, wear: '#d9ae56' },
  slate: { base: 0x2b4263, dark: 0x14223a, light: 0x48698f, gem: 0x14b8ab, gemEmit: 0x077a72, lining: 0x0e1a2c, plate: 0x131b2a, plateTop: '#222f44', plateBot: '#10161f', rough: 0.58, metal: 0.3, brass: 0xb98b46, wear: '#c99a52' },
  charcoal: { base: 0x3b3f47, dark: 0x1c1e23, light: 0x5c636e, gem: 0x14b8ab, gemEmit: 0x077a72, lining: 0x14151a, plate: 0x1a1a1c, plateTop: '#2a2926', plateBot: '#161514', rough: 0.55, metal: 0.34, brass: 0xb98b46, wear: '#c99a52' },
};

// What each painted chest in each room carries (matches assets/scenes/floor-1|2|3.webp).
const LOOKS = {
  1: [
    { pal: 'teal', walnut: true, straps: true, gems: 'gem', lid: 'medallion' },
    { pal: 'teal2', lid: 'diamond' },
    { pal: 'teal', gems: 'gem', lid: 'diamond' },
    { pal: 'teal', gems: 'gem', lid: 'diamond' },
  ],
  2: [
    { pal: 'plum', straps: true, gems: 'gem', lid: 'medallion' },
    { pal: 'plum2', lid: 'diamond' },
    { pal: 'plum', gems: 'gem', lid: 'diamond' },
    { pal: 'plum', gems: 'gem', lid: 'diamond' },
  ],
  3: [
    { pal: 'slate', straps: true, gems: 'gem', lid: 'cogring' },
    { pal: 'charcoal', lid: 'lattice' },
    { pal: 'slate', gems: 'cog', lid: 'cogring' },
    { pal: 'slate', gems: 'cog', lid: 'cogring' },
  ],
};

// ---------- shared materials ----------
const shared = new Set();
const keep = (m) => { shared.add(m); return m; };
export const isShared = (m) => shared.has(m);

const brassCache = {};
function brassSet(hex) {
  if (brassCache[hex]) return brassCache[hex];
  const set = {
    brass: keep(new THREE.MeshStandardMaterial({ color: hex, metalness: 0.88, roughness: 0.34 })),
    dark: keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).multiplyScalar(0.55), metalness: 0.85, roughness: 0.5 })),
    rivet: keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).offsetHSL(0, 0, 0.06), metalness: 0.92, roughness: 0.24 })),
  };
  brassCache[hex] = set;
  return set;
}

function woodTexture() {
  const [c, g] = mkCanvas(256, 256);
  const R = rngOf(77);
  g.fillStyle = '#6a3d1e';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = R() < 0.5 ? '#2e170a' : '#8a5530';
    g.globalAlpha = 0.08 + R() * 0.2;
    g.lineWidth = 0.6 + R() * 2.2;
    g.beginPath();
    const x0 = R() * 256;
    for (let y = 0; y <= 256; y += 8) { const x = x0 + Math.sin(y * 0.03 + i) * 3; y ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function panelTextures(pal, seed) {
  const N = 512;
  const R = rngOf(seed);
  const [c, g] = mkCanvas(N, N);
  const [bc, bg] = mkCanvas(N, N);
  const [rc, rg] = mkCanvas(N, N);
  const gr = g.createLinearGradient(0, 0, N, N);
  gr.addColorStop(0, css(pal.base, 0.05));
  gr.addColorStop(1, css(pal.base, -0.04));
  g.fillStyle = gr;
  g.fillRect(0, 0, N, N);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, N, N);
  const rv = Math.round(pal.rough * 255);
  rg.fillStyle = 'rgb(' + rv + ',' + rv + ',' + rv + ')';
  rg.fillRect(0, 0, N, N);
  // painterly brushwork
  g.lineCap = bg.lineCap = 'round';
  for (let i = 0; i < 380; i++) {
    const x = R() * N, y = R() * N, len = 24 + R() * 110, wid = 2 + R() * 9;
    const ang = (R() < 0.62 ? Math.PI / 2 : 0) + (R() - 0.5) * 0.35;
    const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
    const light = R() < 0.45;
    g.strokeStyle = light ? css(pal.light, 0.04 * R()) : css(pal.dark, 0.02 * R());
    g.globalAlpha = 0.05 + R() * 0.13;
    g.lineWidth = wid;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
    bg.strokeStyle = light ? '#b0b0b0' : '#505050';
    bg.globalAlpha = 0.06 + R() * 0.1;
    bg.lineWidth = wid * 0.7;
    bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x + dx, y + dy); bg.stroke();
  }
  g.globalAlpha = bg.globalAlpha = 1;
  for (let i = 0; i < 5200; i++) {
    const x = R() * N, y = R() * N, s = 0.6 + R() * 1.6;
    g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    g.fillRect(x, y, s, s);
    bg.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.18)';
    bg.fillRect(x, y, s, s);
  }
  // carved recessed geometric panel border
  const oct = (ctx, i, ch) => {
    ctx.beginPath();
    ctx.moveTo(i + ch, i); ctx.lineTo(N - i - ch, i); ctx.lineTo(N - i, i + ch); ctx.lineTo(N - i, N - i - ch);
    ctx.lineTo(N - i - ch, N - i); ctx.lineTo(i + ch, N - i); ctx.lineTo(i, N - i - ch); ctx.lineTo(i, i + ch); ctx.closePath();
  };
  // slightly raised inner field in the bump map
  oct(bg, 52, 34); bg.fillStyle = '#9a9a9a'; bg.fill();
  oct(g, 46, 34); g.strokeStyle = css(pal.dark, -0.12); g.globalAlpha = 0.9; g.lineWidth = 7; g.stroke();
  oct(g, 50.5, 34); g.strokeStyle = css(pal.light, 0.1); g.globalAlpha = 0.55; g.lineWidth = 2; g.stroke();
  oct(g, 41, 34); g.strokeStyle = css(pal.light, 0.06); g.globalAlpha = 0.35; g.lineWidth = 2; g.stroke();
  oct(g, 68, 24); g.strokeStyle = css(pal.dark, -0.1); g.globalAlpha = 0.6; g.lineWidth = 3; g.stroke();
  g.globalAlpha = 1;
  oct(bg, 46, 34); bg.strokeStyle = '#000'; bg.lineWidth = 8; bg.stroke();
  oct(bg, 68, 24); bg.strokeStyle = '#202020'; bg.lineWidth = 4; bg.stroke();
  // circuit-like geometric inlay between the grooves
  g.strokeStyle = pal.wear; g.globalAlpha = 0.28; g.lineWidth = 2; g.fillStyle = pal.wear;
  for (const [x0, y0, x1, y1] of [[N / 2, 46, N / 2, 100], [N / 2, N - 46, N / 2, N - 100], [46, N / 2, 100, N / 2], [N - 46, N / 2, N - 100, N / 2]]) {
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.beginPath(); g.arc(x1, y1, 4, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // edge ambient occlusion
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, 0, 44, 0, 0, N, 44], [0, N, 0, N - 44, 0, N - 44, N, 44], [0, 0, 44, 0, 0, 0, 44, N], [N, 0, N - 44, 0, N - 44, 0, 44, N]]) {
    const ao = g.createLinearGradient(x0, y0, x1, y1);
    ao.addColorStop(0, 'rgba(0,0,0,0.55)'); ao.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ao; g.fillRect(rx, ry, rw, rh);
  }
  // corner wear and scratches (brass showing through)
  for (let i = 0; i < 46; i++) {
    const cx = R() < 0.5 ? 0 : N, cy = R() < 0.5 ? 0 : N;
    const x = cx + (cx ? -1 : 1) * R() * 130, y = cy + (cy ? -1 : 1) * R() * 130;
    const a = R() * 6.28, l = 6 + R() * 30;
    g.strokeStyle = R() < 0.55 ? pal.wear : css(pal.light, 0.18);
    g.globalAlpha = 0.18 + R() * 0.3; g.lineWidth = 0.8 + R() * 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    rg.strokeStyle = '#d8d8d8'; rg.globalAlpha = 0.6; rg.lineWidth = 1.4;
    rg.beginPath(); rg.moveTo(x, y); rg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); rg.stroke();
  }
  g.globalAlpha = rg.globalAlpha = 1;
  // slightly glossier centre field, rougher rim
  const sheen = rg.createRadialGradient(N / 2, N / 2, 40, N / 2, N / 2, N * 0.7);
  sheen.addColorStop(0, 'rgba(0,0,0,0.18)'); sheen.addColorStop(1, 'rgba(255,255,255,0.12)');
  rg.fillStyle = sheen; rg.fillRect(0, 0, N, N);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, bump: new THREE.CanvasTexture(bc), rough: new THREE.CanvasTexture(rc) };
}

function liningTexture(pal) {
  const [c, g] = mkCanvas(256, 256);
  const R = rngOf(31);
  g.fillStyle = css(pal.lining, 0.0);
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = css(pal.lining, 0.07);
  g.lineWidth = 2; g.globalAlpha = 0.9;
  for (let k = -256; k < 512; k += 42) {
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke();
    g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.10)'; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

export function patinaTexture(pal) {
  const [c, g] = mkCanvas(256, 256);
  const R = rngOf(5);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, css(pal.plate, 0.035));
  gr.addColorStop(1, css(pal.plate, -0.015));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = R() < 0.5 ? 'rgba(255,225,170,0.06)' : 'rgba(0,0,0,0.16)';
    g.lineWidth = 0.6 + R() * 1.4;
    const y = R() * 256; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + (R() - 0.5) * 6); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const kitCache = {};
function getKitFor(palName, seed, walnut) {
  const key = palName + (walnut ? '+w' : '');
  if (kitCache[key]) return kitCache[key];
  const pal = PALETTES[palName];
  const tx = panelTextures(pal, seed);
  const b = brassSet(pal.brass);
  const kit = {
    key, pal, ...b,
    panel: keep(new THREE.MeshStandardMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 2.2, roughnessMap: tx.rough, roughness: 1, metalness: pal.metal })),
    edge: keep(new THREE.MeshStandardMaterial({ color: pal.dark, roughness: 0.5, metalness: 0.35 })),
    lining: keep(new THREE.MeshStandardMaterial({ map: liningTexture(pal), roughness: 0.96, metalness: 0 })),
    patina: keep(new THREE.MeshStandardMaterial({ map: patinaTexture(pal), roughness: 0.78, metalness: 0.22 })),
    gem: keep(new THREE.MeshStandardMaterial({ color: pal.gem, emissive: pal.gemEmit, emissiveIntensity: 0.75, roughness: 0.12, metalness: 0.1 })),
    frame: null,
  };
  kit.frame = walnut
    ? keep(new THREE.MeshStandardMaterial({ map: woodTexture(), color: 0xa88055, roughness: 0.55, metalness: 0.05 }))
    : keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(pal.dark).offsetHSL(0, 0, 0.03), roughness: 0.4, metalness: 0.5 }));
  kit.bronze = keep(new THREE.MeshStandardMaterial({ color: 0xb4783a, metalness: 0.88, roughness: 0.36 }));
  kitCache[key] = kit;
  return kit;
}

export function kitFor(floorNum, index) {
  const look = (LOOKS[floorNum] || LOOKS[1])[index] || LOOKS[1][0];
  const kit = getKitFor(look.pal, 11 + floorNum * 7 + index * 3, !!look.walnut);
  return { ...kit, look };
}

// ---------- geometry helpers ----------
const geoCache = {};
const cached = (k, f) => geoCache[k] || (geoCache[k] = f());
const lGeo = (arm, w, th) => cached('L' + arm + w + th, () => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(arm, 0); s.lineTo(arm, w); s.lineTo(w, w); s.lineTo(w, arm); s.lineTo(0, arm); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 1 });
});
const domeGeo = (r) => cached('dome' + r, () => new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2));

function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

// A group whose local +z points out of a face and local x/y run along the face.
function faceGroup(parent, axis, sign, dist, ox = 0, oy = 0, oz = 0) {
  const g = new THREE.Group();
  const n = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  if (axis === 'z') { n.set(0, 0, sign); u.set(1, 0, 0); v.set(0, 1, 0); }
  else if (axis === 'x') { n.set(sign, 0, 0); u.set(0, 0, 1); v.set(0, 1, 0); }
  else { n.set(0, sign, 0); u.set(1, 0, 0); v.set(0, 0, 1); }
  const m = new THREE.Matrix4().makeBasis(u, v, n).setPosition(n.x * dist + ox, n.y * dist + oy, n.z * dist + oz);
  m.decompose(g.position, g.quaternion, g.scale);
  parent.add(g);
  return g;
}

// L-shaped antique-brass bracket with three domed rivets, hugging a corner of a face.
function lBracket(face, pu, pv, su, sv, kit, arm = 0.3, w = 0.14, th = 0.045) {
  const g = new THREE.Group();
  g.position.set(pu, pv, 0);
  g.scale.set(-su, -sv, 1);
  face.add(g);
  mesh(g, lGeo(arm, w, th), kit.brass);
  const top = th + 0.012;
  for (const [x, y] of [[w / 2, w / 2], [arm - 0.045, w / 2], [w / 2, arm - 0.045]]) {
    mesh(g, domeGeo(0.03), kit.rivet, x, y, top);
  }
  return g;
}

function gearY(radius, teeth, mat, thick = 0.05, hubMat) {
  const g = new THREE.Group();
  mesh(g, cached('gc' + radius + thick, () => new THREE.CylinderGeometry(radius, radius, thick, 24)), mat);
  const tg = cached('gt' + radius + thick, () => new THREE.BoxGeometry(radius * 0.36, thick, radius * 0.26));
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = mesh(g, tg, mat, Math.cos(a) * radius * 1.08, 0, Math.sin(a) * radius * 1.08);
    t.rotation.y = -a;
  }
  if (hubMat) mesh(g, cached('gh' + radius, () => new THREE.SphereGeometry(radius * 0.36, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), hubMat, 0, thick / 2, 0);
  return g;
}

function gemCab(parent, kit, x, y, z, r = 0.07) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  mesh(g, cached('bez' + r, () => new THREE.TorusGeometry(r * 1.12, r * 0.28, 8, 20)), kit.brass, 0, 0, 0.012);
  const gm = mesh(g, cached('cab' + r, () => new THREE.SphereGeometry(r, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)), kit.gem, 0, 0, 0.01);
  gm.scale.z = 0.7;
  return g;
}

// Dresses an (empty) body group and lid group. Dimensions: box is S wide, wall thickness T, centred on the origin;
// the lid group hinges at its back edge (0, S/2 - T, -S/2) and spans z = 0..S.
export function dressBox(kit, body, lid, S, T, { backMech = false, topFree = true } = {}) {
  const look = kit.look;
  const h = S / 2;
  const wh = S - 2 * T;
  const wy = -h + T + wh / 2;
  const E = kit.edge, P = kit.panel, L = kit.lining;
  const wall = (sx, sy, sz, x, y, z, mats) => mesh(body, new THREE.BoxGeometry(sx, sy, sz), mats, x, y, z);
  wall(S, T, S, 0, -h + T / 2, 0, [E, E, L, P, E, E]).receiveShadow = true; // floor: lining inside, panel below
  wall(S, wh, T, 0, wy, h - T / 2, [E, E, E, E, P, L]);           // front: panel outside (+z), lining inside
  wall(S, wh, T, 0, wy, -h + T / 2, [E, E, E, E, L, P]);          // back
  wall(T, wh, S - 2 * T, h - T / 2, wy, 0, [P, L, E, E, E, E]);   // right
  wall(T, wh, S - 2 * T, -h + T / 2, wy, 0, [L, P, E, E, E, E]);  // left
  // velvet-lined cavity floor (slightly raised so it reads as a cushion)
  const cush = mesh(body, new THREE.BoxGeometry(S - 2 * T - 0.02, 0.04, S - 2 * T - 0.02), L, 0, -h + T + 0.02, 0);
  cush.receiveShadow = true;
  // vertical corner posts: carved walnut framing on the Greeting Dial, thin brass edge rails elsewhere
  const pw = look.walnut ? 0.17 : 0.085;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mesh(body, new THREE.BoxGeometry(pw, S - T, pw), look.walnut ? kit.frame : kit.brass, sx * (h - pw / 2 + 0.012), -T / 2, sz * (h - pw / 2 + 0.012));
  }
  // L-shaped brackets on every vertical face at the 8 body corners
  const topY = h - T;
  for (const cx of [-1, 1]) for (const cy of [-1, 1]) for (const cz of [-1, 1]) {
    const y = cy > 0 ? topY : -h;
    for (const [axis, sign, pu, pv, su, sv] of [['z', cz, cx * h, y, cx, cy], ['x', cx, cz * h, y, cz, cy]]) {
      const f = faceGroup(body, axis, sign, h);
      lBracket(f, pu, pv, su, sv, kit);
    }
    // tiny domed corner knob where the three plates meet
    const k = mesh(body, cached('knob', () => new THREE.SphereGeometry(0.055, 12, 8)), kit.rivet, cx * (h + 0.02), y + (cy > 0 ? -0.03 : 0.03), cz * (h + 0.02));
    k.castShadow = false;
  }
  // brass strap + gems/cogs on each side wall
  const side = [['z', 1], ['z', -1], ['x', 1], ['x', -1]];
  const strapY = 0.88;
  if (look.straps) {
    for (const [axis, sign] of side) {
      const f = faceGroup(body, axis, sign, h);
      const plateLen = h - 0.22;
      mesh(f, cached('strap' + plateLen, () => new THREE.BoxGeometry(plateLen * 2, 0.14, 0.03)), kit.brass, 0, strapY, 0.015);
      for (const sx of [-1, 1]) for (const dx of [0.55, 0.85]) mesh(f, domeGeo(0.022), kit.rivet, sx * dx, strapY + 0.04, 0.03);
      for (const sx of [-1, 1]) for (const dx of [0.55, 0.85]) mesh(f, domeGeo(0.022), kit.rivet, sx * dx, strapY - 0.04, 0.03);
    }
  }
  if (look.gems) {
    for (const [axis, sign] of side) {
      if (backMech && axis === 'z' && sign < 0) continue;
      const f = faceGroup(body, axis, sign, h);
      if (look.gems === 'cog') {
        const cg = gearY(0.12, 10, kit.bronze, 0.04, kit.gem);
        cg.rotation.x = Math.PI / 2; cg.position.set(0, strapY, 0.035);
        f.add(cg);
        cg.traverse((o) => { o.castShadow = false; });
      } else gemCab(f, kit, 0, strapY, look.straps ? 0.03 : 0.012, 0.07);
    }
  }
  // lid: lined underside, panel top
  const lp = new THREE.Group();
  lp.position.set(0, 0, h);
  lid.add(lp);
  mesh(lp, new THREE.BoxGeometry(S + 0.04, T, S + 0.04), [E, E, P, L, E, E], 0, T / 2, 0);
  const lh = h + 0.02;
  const rail = look.walnut ? kit.frame : kit.brass;
  for (const sz of [-1, 1]) mesh(lp, new THREE.BoxGeometry(S + 0.08, 0.05, 0.075), rail, 0, T + 0.005, sz * lh);
  for (const sx of [-1, 1]) mesh(lp, new THREE.BoxGeometry(0.075, 0.05, S + 0.04), rail, sx * lh, T + 0.005, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const f = faceGroup(lp, 'y', 1, T);
    lBracket(f, sx * lh, sz * lh, sx, sz, kit, 0.34, 0.15, 0.04);
  }
  if (topFree) {
    const top = new THREE.Group();
    top.position.set(0, T + 0.003, 0);
    lp.add(top);
    const dec = look.lid;
    if (dec === 'medallion' || dec === 'cogring') {
      if (dec === 'cogring') {
        const gg = gearY(0.46, 14, kit.bronze, 0.06);
        gg.position.y = 0.03;
        top.add(gg);
        gg.traverse((o) => { o.castShadow = false; });
      }
      const ring = mesh(top, new THREE.TorusGeometry(0.4, 0.05, 10, 36), kit.brass, 0, 0.04, 0);
      ring.rotation.x = Math.PI / 2;
      const ring2 = mesh(top, new THREE.TorusGeometry(0.24, 0.03, 8, 28), kit.dark, 0, 0.045, 0);
      ring2.rotation.x = Math.PI / 2;
      const disc = mesh(top, new THREE.CylinderGeometry(0.36, 0.36, 0.03, 30), kit.edge, 0, 0.025, 0);
      disc.castShadow = false;
      const g = new THREE.Group();
      g.rotation.x = -Math.PI / 2; g.position.y = 0.04;
      top.add(g);
      gemCab(g, kit, 0, 0, 0.0, 0.12);
    } else if (dec === 'diamond') {
      const d = mesh(top, cached('dia', () => new THREE.BoxGeometry(0.56, 0.05, 0.56)), kit.brass, 0, 0.025, 0);
      d.rotation.y = Math.PI / 4;
      const d2 = mesh(top, cached('dia2', () => new THREE.BoxGeometry(0.42, 0.06, 0.42)), kit.edge, 0, 0.03, 0);
      d2.rotation.y = Math.PI / 4;
      const g = new THREE.Group();
      g.rotation.x = -Math.PI / 2; g.position.y = 0.06;
      top.add(g);
      if (look.gems) gemCab(g, kit, 0, 0, 0, 0.08);
      else mesh(g, domeGeo(0.06), kit.rivet, 0, 0, 0);
    } else if (dec === 'lattice') {
      mesh(top, new THREE.BoxGeometry(1.0, 0.04, 0.68), kit.edge, 0, 0.02, 0);
      for (let i = -4; i <= 4; i++) mesh(top, new THREE.BoxGeometry(0.035, 0.07, 0.68), kit.brass, i * 0.11, 0.05, 0);
      for (let j = -3; j <= 3; j++) mesh(top, new THREE.BoxGeometry(1.0, 0.07, 0.035), kit.brass, 0, 0.05, j * 0.1);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(top, new THREE.BoxGeometry(0.06, 0.09, 0.06), kit.rivet, sx * 0.5, 0.05, sz * 0.34);
    }
  }
}

// A patina-and-brass frame for the mechanism faceplate. W/H are the plate size; returns nothing (adds to g).
export function dressFaceplate(kit, g, W, H) {
  mesh(g, new THREE.BoxGeometry(W, H, 0.05), kit.dark, 0, 0, 0.025);
  mesh(g, new THREE.BoxGeometry(W - 0.08, H - 0.08, 0.02), kit.patina, 0, 0, 0.055);
  const railOuter = 0.05, railInner = 0.026;
  for (const sy of [-1, 1]) {
    mesh(g, new THREE.BoxGeometry(W, railOuter, 0.014), kit.brass, 0, sy * (H / 2 - railOuter / 2), 0.056).castShadow = false;
    mesh(g, new THREE.BoxGeometry(W - 0.1, railInner, 0.024), kit.brass, 0, sy * (H / 2 - railOuter / 2), 0.058).castShadow = false;
  }
  for (const sx of [-1, 1]) {
    mesh(g, new THREE.BoxGeometry(railOuter, H, 0.014), kit.brass, sx * (W / 2 - railOuter / 2), 0, 0.056).castShadow = false;
    mesh(g, new THREE.BoxGeometry(railInner, H - 0.1, 0.024), kit.brass, sx * (W / 2 - railOuter / 2), 0, 0.058).castShadow = false;
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const m = mesh(g, domeGeo(0.026), kit.rivet, sx * (W / 2 - 0.028), sy * (H / 2 - 0.028), 0.07);
    m.castShadow = false;
  }
}
