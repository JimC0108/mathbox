// Fixed 14×7×11 cutaway cabinet diorama. Theme packs swap palette, crest, and side props.
// No ceiling slab: the room is an open-top cutaway so nothing slices across the camera view.
import * as THREE from '../vendor/three.module.js';

const DEG = Math.PI / 180;
export const SLOTS = [
  { x: -2.5, y: 1.38, z: -0.7, yaw: 16 * DEG },
  { x: 2.5, y: 1.38, z: -0.7, yaw: -16 * DEG },
  { x: -3.4, y: 3.45, z: -4.3, yaw: 9 * DEG },
  { x: 3.4, y: 3.45, z: -4.3, yaw: -9 * DEG },
];

const WALL_Z = -5.26; // front face of the back wall
const BENCH_TOP = 1.13;

const hex = (c) => new THREE.Color(c);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

const shade = (base, d) => new THREE.Color(base).offsetHSL(0, 0, d).getStyle();

function grain(g, x0, y0, w, h, line, r, vertical, n = 14) {
  g.save();
  g.beginPath();
  g.rect(x0, y0, w, h);
  g.clip();
  for (let i = 0; i < n; i++) {
    g.strokeStyle = line;
    g.globalAlpha = 0.06 + r() * 0.16;
    g.lineWidth = 0.6 + r() * 1.8;
    g.beginPath();
    const off = r() * (vertical ? w : h);
    const amp = 1 + r() * 4;
    const f = 0.01 + r() * 0.03;
    const ph = r() * 6;
    const len = vertical ? h : w;
    for (let s = 0; s <= len; s += 6) {
      const d = off + Math.sin(s * f + ph) * amp;
      if (vertical) (s ? g.lineTo(x0 + d, y0 + s) : g.moveTo(x0 + d, y0 + s));
      else (s ? g.lineTo(x0 + s, y0 + d) : g.moveTo(x0 + s, y0 + d));
    }
    g.stroke();
  }
  if (r() < 0.5) {
    g.globalAlpha = 0.25;
    g.fillStyle = line;
    g.beginPath();
    g.ellipse(x0 + w * (0.25 + r() * 0.5), y0 + h * (0.2 + r() * 0.6), vertical ? 3 + r() * 3 : 7 + r() * 6, vertical ? 7 + r() * 6 : 3 + r() * 3, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  g.globalAlpha = 1;
}

function plankTex(base, line, { planks = 6, vertical = true, seed = 7, repeat = [1, 1] } = {}) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(seed);
    const step = (vertical ? w : h) / planks;
    for (let p = 0; p < planks; p++) {
      const fill = shade(base, (r() - 0.5) * 0.045);
      g.fillStyle = fill;
      if (vertical) g.fillRect(p * step, 0, step, h); else g.fillRect(0, p * step, w, step);
      if (vertical) grain(g, p * step, 0, step, h, line, r, true); else grain(g, 0, p * step, w, step, line, r, false);
      g.fillStyle = 'rgba(0,0,0,0.45)';
      if (vertical) g.fillRect(p * step, 0, 2.5, h); else g.fillRect(0, p * step, w, 2.5);
      g.fillStyle = 'rgba(255,230,190,0.08)';
      if (vertical) g.fillRect(p * step + 2.5, 0, 2, h); else g.fillRect(0, p * step + 2.5, w, 2);
      // staggered butt joints
      const j = r() * (vertical ? h : w);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      if (vertical) g.fillRect(p * step, j, step, 2); else g.fillRect(j, p * step, 2, step);
    }
  }, repeat);
}

function parquetTex(base, line, repeat) {
  return canvasTex(512, 512, (g) => {
    const r = rng(31);
    const s = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const vertical = (x + y) % 2 === 0;
        for (let k = 0; k < 4; k++) {
          const fill = shade(base, (r() - 0.5) * 0.09);
          g.fillStyle = fill;
          const px = x * s + (vertical ? k * 32 : 0);
          const py = y * s + (vertical ? 0 : k * 32);
          const pw = vertical ? 32 : s;
          const ph = vertical ? s : 32;
          g.fillRect(px, py, pw, ph);
          grain(g, px, py, pw, ph, line, r, vertical, 5);
          g.strokeStyle = 'rgba(0,0,0,0.4)';
          g.lineWidth = 1.5;
          g.strokeRect(px + 0.75, py + 0.75, pw - 1.5, ph - 1.5);
        }
      }
    }
  }, repeat);
}

function marbleTex(base, repeat) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(11);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = i % 3 ? 'rgba(40,52,60,0.16)' : 'rgba(255,255,255,0.22)';
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      let x = r() * w;
      let y = 0;
      g.moveTo(x, y);
      while (y < h) {
        x += (r() - 0.5) * 50;
        y += 18 + r() * 30;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }, repeat);
}

function engraved(text, w, h, color = '#f3d79a') {
  return canvasTex(w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6b4e22');
    gr.addColorStop(1, '#3d2a10');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d6aa50';
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let px = h * 0.62;
    g.font = 'bold ' + px + 'px Georgia';
    while (g.measureText(text).width > w * 0.82 && px > 18) {
      px -= 4;
      g.font = 'bold ' + px + 'px Georgia';
    }
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

export function glowSpriteTex(inner = 'rgba(255,236,190,0.95)', mid = 'rgba(255,170,70,0.45)', outer = 'rgba(255,140,40,0)') {
  return canvasTex(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.3, mid);
    grd.addColorStop(1, outer);
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  });
}

export function gearMesh(radius, teeth, mat, hole) {
  const g = new THREE.Group();
  const th = Math.max(0.06, radius * 0.18);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, th, 28), mat));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, th * 1.6, 14), hole));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.72, radius * 0.06, 6, 28), hole);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = th / 2;
  g.add(rim);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.3, th * 1.15, radius * 0.1), mat);
    spoke.rotation.y = (i / 4) * Math.PI;
    g.add(spoke);
  }
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.24, th, Math.min(0.5, (Math.PI * radius) / teeth)), mat);
    tooth.position.set(Math.cos(a) * (radius * 1.08), 0, Math.sin(a) * (radius * 1.08));
    tooth.rotation.y = -a;
    g.add(tooth);
  }
  return g;
}

// A gear standing upright that faces the camera (+z). Spin the returned pivot with rotation.z.
function wallGear(radius, teeth, mat, hole, dir = 1) {
  const pivot = new THREE.Group();
  const g = gearMesh(radius, teeth, mat, hole);
  g.rotation.x = Math.PI / 2;
  pivot.add(g);
  pivot.userData.dir = dir;
  return pivot;
}

function archPath(w, hs, shape = new THREE.Shape()) {
  const r = w / 2;
  shape.moveTo(-r, 0);
  shape.lineTo(r, 0);
  shape.lineTo(r, hs);
  shape.absarc(0, hs, r, 0, Math.PI, false);
  shape.lineTo(-r, 0);
  return shape;
}

function archFrame(ro, ri, hs) {
  const s = new THREE.Shape();
  s.moveTo(-ro, 0);
  s.lineTo(-ro, hs);
  s.absarc(0, hs, ro, Math.PI, 0, true);
  s.lineTo(ro, 0);
  s.lineTo(ri, 0);
  s.lineTo(ri, hs);
  s.absarc(0, hs, ri, 0, Math.PI, false);
  s.lineTo(-ri, 0);
  s.lineTo(-ro, 0);
  return s;
}

const extrude = (shape, depth, bevel = 0.03) => new THREE.ExtrudeGeometry(shape, {
  depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 24,
});

const PALETTE = {
  workshop: { bounce: 0xffa25a, bounceI: 3.2, niche: 0xffc27a, rim: 0xffcf86, panel: '#4a2c17', wallLine: '#2a170b', floorLine: '#3a2212' },
  counting: { bounce: 0xffbf6a, bounceI: 2.8, niche: 0xffd090, rim: 0xffd27a, panel: '#3d1a2b', wallLine: '#1c0a14', floorLine: '#4a2a14', plum: 0xc0609a },
  gallery: { bounce: 0xffc48a, bounceI: 2.6, niche: 0xffd6a0, rim: 0xffcf96, panel: '#1f3240', wallLine: '#0f1a22', floorLine: '#3a3a3a', cool: 0x8fc4ff },
};

export function buildRoom(theme) {
  const root = new THREE.Group();
  const pal = PALETTE[theme.props] || PALETTE.workshop;
  const wallC = theme.wall;
  const trimC = hex(theme.trim);
  const doorC = hex(theme.door);
  const accent = hex(theme.accent);
  const lights = [];
  const keepLight = (l) => { lights.push(l); return l; };

  const brass = new THREE.MeshStandardMaterial({ color: trimC, metalness: 0.85, roughness: 0.3 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: new THREE.Color(trimC).multiplyScalar(0.55), metalness: 0.8, roughness: 0.42 });
  const wood = new THREE.MeshStandardMaterial({ map: plankTex(wallC, pal.wallLine, { planks: 6, seed: 3, repeat: [4, 1.4] }), roughness: 0.74, metalness: 0.03 });
  const sideWood = new THREE.MeshStandardMaterial({ map: plankTex(shade(wallC, -0.03), pal.wallLine, { planks: 6, seed: 5, repeat: [3, 1.4] }), roughness: 0.76 });
  const panelWood = new THREE.MeshStandardMaterial({ map: plankTex(pal.panel, '#000000', { planks: 3, seed: 9, vertical: false }), roughness: 0.62, metalness: 0.04 });
  const trimWood = new THREE.MeshStandardMaterial({ color: new THREE.Color(wallC).multiplyScalar(0.62), roughness: 0.55, metalness: 0.05 });
  const floorMat = new THREE.MeshStandardMaterial({ map: plankTex(shade(theme.floor, theme.props === 'counting' ? -0.2 : -0.12), pal.floorLine, { planks: 6, seed: 23, repeat: [9, 7] }), roughness: 0.62, metalness: 0.04 });
  const benchWood = new THREE.MeshStandardMaterial({ map: plankTex(shade(theme.floor, -0.1), pal.floorLine, { planks: 5, vertical: false, seed: 13, repeat: [3, 1] }), roughness: 0.55, metalness: 0.04 });
  const benchTop = theme.bench === 'stone'
    ? new THREE.MeshStandardMaterial({ map: marbleTex('#aab7c0', [3, 1]), roughness: 0.32, metalness: 0.05 })
    : new THREE.MeshStandardMaterial({ map: plankTex(shade(theme.floor, -0.02), pal.floorLine, { planks: 4, vertical: false, seed: 17, repeat: [3, 1] }), roughness: 0.45, metalness: 0.05 });
  const doorMat = new THREE.MeshStandardMaterial({ color: doorC, emissive: doorC, emissiveIntensity: 0.12, roughness: 0.5, metalness: 0.1 });
  const doorPanel = new THREE.MeshStandardMaterial({ color: new THREE.Color(doorC).offsetHSL(0, 0.02, 0.06), emissive: doorC, emissiveIntensity: 0.1, roughness: 0.42, metalness: 0.12 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2420, metalness: 0.5, roughness: 0.62 });
  const warmGlass = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa040, emissiveIntensity: 2.2, roughness: 0.2, transparent: true, opacity: 0.92 });
  const glowMap = glowSpriteTex();

  const add = (geo, mat, x, y, z, parent = root, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const glow = (x, y, z, s, parent = root, map = glowMap, opacity = 0.75) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity }));
    sp.position.set(x, y, z);
    sp.scale.set(s, s, s);
    parent.add(sp);
    return sp;
  };

  // ---- Shell: floor, walls, wainscoting, crown molding (no ceiling slab) ----
  add(new THREE.BoxGeometry(16, 0.16, 28), floorMat, 0, 0.0, 6, root, false);
  add(new THREE.BoxGeometry(14.3, 7.2, 0.18), wood, 0, 3.6, WALL_Z - 0.09, root, false);
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.22, 7.2, 11), sideWood, sx * 7.02, 3.6, 0, root, false);
    // side wainscot + chair rail + crown
    add(new THREE.BoxGeometry(0.1, 1.5, 11), panelWood, sx * 6.88, 0.83, 0);
    add(new THREE.BoxGeometry(0.18, 0.1, 11), trimWood, sx * 6.84, 1.62, 0);
    add(new THREE.BoxGeometry(0.34, 0.28, 11), trimWood, sx * 6.8, 7.0, 0);
  }
  // back wainscot with raised panels
  add(new THREE.BoxGeometry(14, 1.5, 0.08), panelWood, 0, 0.83, WALL_Z + 0.04);
  for (let i = 0; i < 9; i++) {
    const x = -6.2 + i * 1.55;
    if (Math.abs(x) < 1.9) continue;
    add(new THREE.BoxGeometry(1.15, 0.95, 0.05), trimWood, x, 0.85, WALL_Z + 0.1);
    add(new THREE.BoxGeometry(0.95, 0.75, 0.04), panelWood, x, 0.85, WALL_Z + 0.14);
  }
  add(new THREE.BoxGeometry(14, 0.12, 0.16), trimWood, 0, 1.62, WALL_Z + 0.08);
  add(new THREE.BoxGeometry(14, 0.04, 0.05), brass, 0, 1.69, WALL_Z + 0.15);
  add(new THREE.BoxGeometry(14, 0.22, 0.12), trimWood, 0, 0.19, WALL_Z + 0.08);
  // crown molding
  add(new THREE.BoxGeometry(14.4, 0.3, 0.42), trimWood, 0, 7.02, WALL_Z + 0.16);
  add(new THREE.BoxGeometry(14.4, 0.12, 0.28), trimWood, 0, 6.8, WALL_Z + 0.12);
  add(new THREE.BoxGeometry(14.4, 0.04, 0.05), brass, 0, 6.72, WALL_Z + 0.26);
  // corner pilasters
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.3, 7, 0.3), trimWood, sx * 6.78, 3.5, WALL_Z + 0.12);

  // ---- Workbench with molded top, drawers, and brass corner caps ----
  const BZ = -0.8;
  add(new THREE.BoxGeometry(11.2, 0.86, 2.3), benchWood, 0, 0.5, BZ);
  add(new THREE.BoxGeometry(11.55, 0.08, 2.5), trimWood, 0, 0.96, BZ);
  add(new THREE.BoxGeometry(11.8, 0.14, 2.7), benchTop, 0, BENCH_TOP - 0.07, BZ);
  add(new THREE.BoxGeometry(11.82, 0.03, 0.04), brass, 0, BENCH_TOP - 0.13, BZ + 1.36);
  add(new THREE.BoxGeometry(11.3, 0.1, 2.35), trimWood, 0, 0.12, BZ);
  [-4.2, -1.4, 1.4, 4.2].forEach((x) => {
    add(new THREE.BoxGeometry(2.3, 0.52, 0.05), benchWood, x, 0.52, BZ + 1.17);
    add(new THREE.BoxGeometry(2.42, 0.62, 0.03), trimWood, x, 0.52, BZ + 1.155);
    add(new THREE.BoxGeometry(0.5, 0.07, 0.07), brass, x, 0.55, BZ + 1.24);
    add(new THREE.BoxGeometry(0.2, 0.12, 0.02), brass, x, 0.7, BZ + 1.2);
  });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * 5.82;
      const cz = BZ + sz * 1.27;
      add(new THREE.BoxGeometry(0.55, 0.2, 0.1), brass, cx - sx * 0.2, BENCH_TOP - 0.07, cz + sz * 0.06);
      add(new THREE.BoxGeometry(0.1, 0.2, 0.55), brass, cx + sx * 0.06, BENCH_TOP - 0.07, cz - sz * 0.2);
      add(new THREE.SphereGeometry(0.035, 8, 6), brass, cx - sx * 0.12, BENCH_TOP - 0.07, cz + sz * 0.12);
    }
    // carved bench legs at the ends
    add(new THREE.BoxGeometry(0.32, 1.0, 2.4), trimWood, sx * 5.6, 0.5, BZ);
  }

  // ---- Plinths under the front boxes ----
  for (const s of SLOTS.slice(0, 2)) {
    add(new THREE.CylinderGeometry(1.12, 1.2, 0.07, 40), trimWood, s.x, BENCH_TOP + 0.035, s.z);
    add(new THREE.CylinderGeometry(0.98, 1.06, 0.13, 40), benchWood, s.x, BENCH_TOP + 0.135, s.z);
    add(new THREE.TorusGeometry(1.02, 0.025, 8, 48), brass, s.x, BENCH_TOP + 0.2, s.z).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(1.02, 1.02, 0.04, 40), brass, s.x, s.y - 0.02, s.z);
  }

  // ---- Rear alcoves: arched wood niches with warm rim glow ----
  const nicheRim = new THREE.MeshBasicMaterial({ color: pal.rim, transparent: true, opacity: 0.85 });
  const nicheBack = new THREE.MeshStandardMaterial({ color: new THREE.Color(theme.door).multiplyScalar(0.3), emissive: new THREE.Color(theme.door).multiplyScalar(0.35), emissiveIntensity: 0.5, roughness: 0.85 });
  SLOTS.slice(2).forEach((s) => {
    const g = new THREE.Group();
    g.position.set(s.x, s.y - 0.18, 0);
    root.add(g);
    const depth = 1.85;
    const frame = new THREE.Mesh(extrude(archFrame(1.36, 1.14, 1.75), depth, 0.04), trimWood);
    frame.position.z = WALL_Z;
    frame.castShadow = true;
    frame.receiveShadow = true;
    g.add(frame);
    const face = new THREE.Mesh(extrude(archFrame(1.42, 1.3, 1.75), 0.05, 0.02), brass);
    face.position.z = WALL_Z + depth + 0.02;
    g.add(face);
    const rim = new THREE.Mesh(new THREE.ShapeGeometry(archFrame(1.14, 1.08, 1.75), 24), nicheRim);
    rim.position.z = WALL_Z + depth + 0.045;
    g.add(rim);
    const back = new THREE.Mesh(new THREE.ShapeGeometry(archPath(2.3, 1.75), 24), nicheBack);
    back.position.z = WALL_Z + 0.02;
    g.add(back);
    add(new THREE.BoxGeometry(2.42, 0.18, depth + 0.1), trimWood, 0, 0.09, WALL_Z + depth / 2, g);
    add(new THREE.BoxGeometry(2.46, 0.05, 0.06), brass, 0, 0.17, WALL_Z + depth + 0.05, g);
    add(new THREE.CylinderGeometry(0.98, 0.98, 0.04, 40), brass, 0, 0.16, s.z, g);
    for (const sx of [-1, 1]) {
      const br = add(new THREE.BoxGeometry(0.1, 0.5, 0.1), brass, sx * 0.9, -0.22, WALL_Z + 1.2, g);
      br.rotation.x = 0.7;
    }
    const keystone = add(new THREE.BoxGeometry(0.26, 0.3, 0.12), brass, 0, 1.75 + 1.38, WALL_Z + depth + 0.06, g);
    keystone.rotation.z = Math.PI / 4;
    const nl = keepLight(new THREE.PointLight(pal.niche, 1.4, 3.0, 1.6));
    nl.position.set(0, 2.5, WALL_Z + 1.4);
    g.add(nl);
  });

  // ---- Arched paneled door ----
  const frameDoor = new THREE.Mesh(extrude(archFrame(1.66, 1.27, 2.35), 0.3, 0.05), trimWood);
  frameDoor.position.set(0, 0, WALL_Z);
  frameDoor.castShadow = true;
  frameDoor.receiveShadow = true;
  root.add(frameDoor);
  const lip = new THREE.Mesh(extrude(archFrame(1.36, 1.25, 2.35), 0.04, 0.015), brass);
  lip.position.set(0, 0, WALL_Z + 0.33);
  root.add(lip);
  const outerTrim = new THREE.Mesh(extrude(archFrame(1.74, 1.64, 2.35), 0.05, 0.015), brass);
  outerTrim.position.set(0, 0, WALL_Z + 0.3);
  root.add(outerTrim);
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.44, 0.18, 0.42), brass, sx * 1.46, 0.09, WALL_Z + 0.2);
    add(new THREE.BoxGeometry(0.38, 0.12, 0.4), trimWood, sx * 1.46, 2.35, WALL_Z + 0.2);
    const gem = add(new THREE.OctahedronGeometry(0.11), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.2 }), sx * 1.46, 2.35, WALL_Z + 0.44);
    gem.scale.set(1, 1.3, 0.5);
  }
  const doorway = new THREE.Mesh(new THREE.ShapeGeometry(archPath(2.56, 2.35), 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.accent).multiplyScalar(0.55) }));
  doorway.position.set(0, 0.01, WALL_Z + 0.015);
  root.add(doorway);

  const hingeX = -1.25;
  const door = new THREE.Group();
  door.position.set(hingeX, 0, WALL_Z + 0.06);
  door.userData.door = true;
  root.add(door);
  const leafGeo = extrude(archPath(2.48, 2.35), 0.1, 0.02);
  leafGeo.translate(1.25, 0, 0);
  add(leafGeo, doorMat, 0, 0, 0, door);
  const leafTrim = extrude(archFrame(1.24, 1.15, 2.35), 0.03, 0.01);
  leafTrim.translate(1.25, 0, 0);
  add(leafTrim, brass, 0, 0, 0.11, door);
  add(new THREE.BoxGeometry(0.035, 3.55, 0.03), iron, 1.25, 1.78, 0.13, door);
  add(new THREE.BoxGeometry(0.06, 3.5, 0.025), brass, 1.25, 1.78, 0.115, door);
  for (const sx of [-1, 1]) {
    const cx = 1.25 + sx * 0.6;
    const low = add(extrude(new THREE.Shape().moveTo(-0.38, 0).lineTo(0.38, 0).lineTo(0.38, 0.9).lineTo(-0.38, 0.9).lineTo(-0.38, 0), 0.04, 0.03), doorPanel, cx, 0.3, 0.12, door);
    low.castShadow = false;
    const up = add(extrude(archPath(0.76, 1.05), 0.04, 0.03), doorPanel, cx, 1.45, 0.12, door);
    up.castShadow = false;
    add(new THREE.TorusGeometry(0.08, 0.018, 8, 18), brass, 1.25 + sx * 0.16, 1.35, 0.22, door);
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 10), brass, 1.25 + sx * 0.16, 1.45, 0.18, door).rotation.x = Math.PI / 2;
  }
  [0.55, 1.75, 2.95].forEach((y) => {
    add(new THREE.BoxGeometry(0.42, 0.09, 0.03), brass, 0.25, y, 0.13, door);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), brass, 0.02, y, 0.1, door);
  });

  const plaque = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 6), brass);
  plaque.rotation.x = Math.PI / 2;
  plaque.rotation.y = Math.PI / 6;
  plaque.position.set(0, 4.55, WALL_Z + 0.08);
  root.add(plaque);
  const plaqueFace = new THREE.Mesh(new THREE.CircleGeometry(0.36, 6), new THREE.MeshBasicMaterial({ map: engraved(theme.numeral || 'I', 256, 256) }));
  plaqueFace.rotation.z = Math.PI / 6;
  plaqueFace.position.set(0, 4.55, WALL_Z + 0.14);
  root.add(plaqueFace);
  for (const sx of [-1, 1]) {
    const scroll = add(new THREE.TorusGeometry(0.16, 0.03, 8, 20, Math.PI * 1.4), brass, sx * 0.68, 4.45, WALL_Z + 0.08);
    scroll.rotation.z = sx > 0 ? -0.4 : Math.PI + 0.4;
  }

  // recessed glowing crest medallion
  const crest = new THREE.Group();
  crest.position.set(1.25, 2.15, 0.2);
  door.add(crest);
  add(new THREE.CylinderGeometry(0.36, 0.38, 0.06, 36), iron, 0, 0, -0.04, crest).rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(0.36, 0.045, 10, 36), brass, 0, 0, 0, crest);
  const crestMat = new THREE.MeshStandardMaterial({
    color: theme.crest === 'diamond' ? 0x9adfd4 : trimC,
    emissive: theme.crest === 'diamond' ? 0x1fa894 : new THREE.Color(trimC).multiplyScalar(0.5),
    emissiveIntensity: 0.55,
    metalness: 0.45,
    roughness: 0.28,
  });
  if (theme.crest === 'hex') {
    const hexM = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 6), crestMat);
    hexM.rotation.x = Math.PI / 2;
    crest.add(hexM);
  } else if (theme.crest === 'cog') {
    const cg = gearMesh(0.22, 10, crestMat, iron);
    cg.rotation.x = Math.PI / 2;
    crest.add(cg);
  } else {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), crestMat);
    gem.scale.set(0.8, 1.15, 0.4);
    crest.add(gem);
  }
  const socket = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshStandardMaterial({
    color: 0x10221f, emissive: 0x0b2e2a, emissiveIntensity: 0.4, roughness: 0.4,
  }));
  socket.position.z = 0.1;
  crest.add(socket);
  glow(0, 0, 0.05, 1.1, crest, glowSpriteTex('rgba(220,255,245,0.6)', 'rgba(80,220,200,0.25)', 'rgba(40,200,180,0)'), 0.6);

  // ---- Hanging brass lanterns flanking the door ----
  const lanterns = [-1, 1].map((sx) => {
    const g = new THREE.Group();
    g.position.set(sx * 1.78, 4.95, WALL_Z + 0.62);
    root.add(g);
    add(new THREE.BoxGeometry(0.06, 0.06, 0.62), brass, 0, 0.78, -0.31, g);
    add(new THREE.TorusGeometry(0.14, 0.02, 6, 16, Math.PI), brass, 0, 0.66, -0.55, g).rotation.y = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), iron, 0, 0.62, 0, g);
    add(new THREE.ConeGeometry(0.24, 0.2, 4), brass, 0, 0.39, 0, g).rotation.y = Math.PI / 4;
    add(new THREE.SphereGeometry(0.04, 8, 6), brass, 0, 0.5, 0, g);
    add(new THREE.BoxGeometry(0.3, 0.42, 0.3), warmGlass, 0, 0.08, 0, g, false);
    for (const px of [-1, 1]) for (const pz of [-1, 1]) add(new THREE.BoxGeometry(0.035, 0.46, 0.035), brass, px * 0.155, 0.08, pz * 0.155, g);
    add(new THREE.BoxGeometry(0.36, 0.05, 0.36), brass, 0, -0.15, 0, g);
    add(new THREE.ConeGeometry(0.08, 0.12, 4), brass, 0, -0.23, 0, g).rotation.x = Math.PI;
    glow(0, 0.08, 0.1, 1.7, g, glowMap, 0.8);
    const l = keepLight(new THREE.PointLight(0xffb45a, 3.2, 6.5, 1.5));
    l.position.set(0, 0.08, 0.25);
    g.add(l);
    return g;
  });

  // ---- Curved brass gooseneck desk lamp ----
  const lamp = new THREE.Group();
  lamp.position.set(-4.75, BENCH_TOP, -0.55);
  root.add(lamp);
  add(new THREE.CylinderGeometry(0.26, 0.32, 0.08, 28), brass, 0, 0.04, 0, lamp);
  add(new THREE.CylinderGeometry(0.12, 0.16, 0.08, 20), darkBrass, 0, 0.11, 0, lamp);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0, 0.55, 0), new THREE.Vector3(0.05, 0.95, -0.02),
    new THREE.Vector3(0.28, 1.2, 0.02), new THREE.Vector3(0.56, 1.18, 0.08),
  ]);
  add(new THREE.TubeGeometry(neckCurve, 40, 0.032, 10, false), brass, 0, 0, 0, lamp);
  add(new THREE.SphereGeometry(0.05, 10, 8), darkBrass, 0.05, 0.95, -0.02, lamp);
  const shadeG = new THREE.Group();
  shadeG.position.set(0.6, 1.14, 0.09);
  shadeG.rotation.z = -0.55;
  lamp.add(shadeG);
  const bellPts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    bellPts.push(new THREE.Vector2(0.05 + 0.27 * Math.pow(t, 1.6), 0.22 - t * 0.34));
  }
  const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 32), new THREE.MeshStandardMaterial({ color: trimC, metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide }));
  bell.castShadow = true;
  shadeG.add(bell);
  add(new THREE.TorusGeometry(0.32, 0.015, 6, 32), brass, 0, -0.12, 0, shadeG).rotation.x = Math.PI / 2;
  const bulb = add(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd080, emissiveIntensity: 2.6 }), 0, -0.06, 0, shadeG, false);
  bulb.castShadow = false;
  glow(0, -0.12, 0, 0.9, shadeG, glowMap, 0.9);
  const lampLight = new THREE.PointLight(0xffd08a, 2.4, 4.6, 1.4);
  lampLight.position.set(-4.05, 2.0, -0.4);
  lampLight.castShadow = false;
  root.add(lampLight);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(-4.05, BENCH_TOP + 0.005, -0.45);
  root.add(pool);

  // ---- Spot lights for the active box ----
  const spots = SLOTS.map((s) => {
    const spot = new THREE.SpotLight(0xffb45a, 0, 7.5, 0.55, 0.45, 1);
    spot.position.set(s.x, s.y + 2.4, s.z + 1.6);
    spot.castShadow = false;
    const target = new THREE.Object3D();
    target.position.set(s.x, s.y + 0.4, s.z);
    root.add(target);
    spot.target = target;
    root.add(spot);
    return spot;
  });

  // ---- Theme bounce lighting ----
  const bounce = keepLight(new THREE.PointLight(pal.bounce, pal.bounceI, 18, 1.2));
  bounce.position.set(0, 5.2, 2.5);
  root.add(bounce);
  if (pal.plum) {
    const plum = keepLight(new THREE.PointLight(pal.plum, 2.2, 12, 1.3));
    plum.position.set(-4.5, 4.5, -2.5);
    root.add(plum);
  }
  if (pal.cool) {
    const cool = keepLight(new THREE.PointLight(pal.cool, 1.6, 12, 1.3));
    cool.position.set(4.5, 5, -2.5);
    root.add(cool);
  }

  const ctx = { add, glow, brass, darkBrass, iron, wood, trimWood, panelWood, benchWood, accent, root, glowMap, theme };
  const movers = [];
  if (theme.props === 'workshop') buildWorkshop(ctx, movers);
  if (theme.props === 'counting') buildCounting(ctx, movers);
  if (theme.props === 'gallery') buildGallery(ctx, movers);

  const stair = new THREE.Group();
  stair.visible = false;
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(1.4, 0.16, 0.55), iron, 0, 0.2 + i * 0.28, -0.4 - i * 0.42, stair);
  stair.position.set(0, 0.2, -5.05);
  root.add(stair);

  function dispose() {
    root.removeFromParent();
    const mats = new Set();
    const maps = new Set();
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const list = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
      list.forEach((m) => mats.add(m));
      if (obj.isLight && obj.dispose) obj.dispose();
    });
    mats.forEach((m) => {
      if (m.map) maps.add(m.map);
      m.dispose();
    });
    maps.forEach((t) => t.dispose());
  }

  return { root, door, crest, crestMat, socket, plaque, spots, lampLight, movers, stair, skylight: null, lanterns, lights, dispose };
}

const WZ = WALL_Z;

function buildWorkshop(c, movers) {
  const { add, brass, darkBrass, iron, trimWood, root } = c;
  // Pegboard with brass tools (left of the back wall)
  const peg = new THREE.MeshStandardMaterial({
    map: canvasTex(256, 320, (g, w, h) => {
      g.fillStyle = '#b58650';
      g.fillRect(0, 0, w, h);
      const r = rng(4);
      grain(g, 0, 0, w, h, '#6a4320', r, false, 18);
      g.fillStyle = '#3a2412';
      for (let y = 12; y < h; y += 20) for (let x = 12; x < w; x += 20) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill(); }
    }),
    roughness: 0.7,
  });
  const px = -5.75;
  const py = 3.75;
  add(new THREE.BoxGeometry(1.9, 2.5, 0.06), trimWood, px, py, WZ + 0.05);
  add(new THREE.BoxGeometry(1.72, 2.32, 0.03), peg, px, py, WZ + 0.1);
  for (const [w, h, x, y] of [[1.92, 0.07, 0, 1.25], [1.92, 0.07, 0, -1.25], [0.07, 2.5, -0.95, 0], [0.07, 2.5, 0.95, 0]]) add(new THREE.BoxGeometry(w, h, 0.05), brass, px + x, py + y, WZ + 0.12);
  // hammer
  add(new THREE.BoxGeometry(0.07, 0.75, 0.05), trimWood, px - 0.55, py + 0.35, WZ + 0.16);
  add(new THREE.BoxGeometry(0.34, 0.12, 0.08), iron, px - 0.55, py + 0.72, WZ + 0.16);
  // wrench
  add(new THREE.BoxGeometry(0.08, 0.7, 0.04), brass, px - 0.15, py + 0.35, WZ + 0.16);
  add(new THREE.TorusGeometry(0.1, 0.035, 8, 16, Math.PI * 1.5), brass, px - 0.15, py + 0.76, WZ + 0.16).rotation.z = -Math.PI * 0.25;
  // set-square triangle and ruler
  const tri = new THREE.Shape().moveTo(0, 0).lineTo(0.6, 0).lineTo(0, 0.6).lineTo(0, 0);
  tri.holes.push(new THREE.Path().moveTo(0.1, 0.1).lineTo(0.38, 0.1).lineTo(0.1, 0.38).lineTo(0.1, 0.1));
  add(extrude(tri, 0.02, 0.01), brass, px + 0.2, py + 0.1, WZ + 0.13);
  add(new THREE.BoxGeometry(0.09, 0.9, 0.03), brass, px + 0.62, py - 0.05, WZ + 0.15).rotation.z = 0.12;
  // calipers / screwdrivers
  for (let i = 0; i < 3; i++) {
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), i === 1 ? new THREE.MeshStandardMaterial({ color: 0x2f9f8f, roughness: 0.4 }) : trimWood, px - 0.6 + i * 0.25, py - 0.55, WZ + 0.17);
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), iron, px - 0.6 + i * 0.25, py - 0.83, WZ + 0.17);
  }
  const hung = wallGear(0.2, 10, brass, darkBrass);
  hung.position.set(px + 0.45, py - 0.65, WZ + 0.18);
  root.add(hung);
  // small gear above pegboard
  const g0 = wallGear(0.36, 12, brass, darkBrass, -1);
  g0.position.set(-5.7, 5.75, WZ + 0.12);
  root.add(g0);
  movers.push(g0);

  // Shelves with scrolls, jars and small gears (right of the back wall)
  const sx = 5.8;
  const shelfYs = [2.35, 3.45, 4.55];
  add(new THREE.BoxGeometry(0.08, 2.75, 0.5), trimWood, sx - 0.95, 3.5, WZ + 0.25);
  add(new THREE.BoxGeometry(0.08, 2.75, 0.5), trimWood, sx + 0.95, 3.5, WZ + 0.25);
  const parchment = new THREE.MeshStandardMaterial({ color: 0xead2a0, roughness: 0.85 });
  const jarGlass = new THREE.MeshStandardMaterial({ color: 0x5fc8b8, emissive: 0x1a6a60, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
  const bookCols = [0x6b2a20, 0x2c4a3a, 0x7a5a2a, 0x2a3550, 0x5a2a40];
  shelfYs.forEach((y, row) => {
    add(new THREE.BoxGeometry(2.0, 0.07, 0.55), trimWood, sx, y, WZ + 0.27);
    add(new THREE.BoxGeometry(2.0, 0.03, 0.03), brass, sx, y + 0.02, WZ + 0.55);
    if (row === 0) {
      for (let i = 0; i < 3; i++) {
        const s = add(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 12), parchment, sx - 0.6 + i * 0.12, y + 0.11 + (i === 2 ? 0.13 : 0), WZ + 0.3);
        s.rotation.z = Math.PI / 2;
        s.rotation.y = 0.3;
      }
      add(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 16), jarGlass, sx + 0.3, y + 0.2, WZ + 0.3);
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16), brass, sx + 0.3, y + 0.39, WZ + 0.3);
      add(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 16), jarGlass, sx + 0.66, y + 0.15, WZ + 0.3);
      add(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16), brass, sx + 0.66, y + 0.29, WZ + 0.3);
    } else if (row === 1) {
      for (let i = 0; i < 6; i++) {
        const h = 0.36 + ((i * 7) % 4) * 0.05;
        const b = add(new THREE.BoxGeometry(0.11, h, 0.34), new THREE.MeshStandardMaterial({ color: bookCols[i % 5], roughness: 0.7 }), sx - 0.75 + i * 0.13, y + 0.035 + h / 2, WZ + 0.3);
        if (i === 5) b.rotation.z = -0.25;
      }
      const gg = wallGear(0.17, 9, brass, darkBrass);
      gg.position.set(sx + 0.55, y + 0.22, WZ + 0.35);
      root.add(gg);
    } else {
      const gl = wallGear(0.13, 8, brass, darkBrass);
      gl.position.set(sx - 0.55, y + 0.17, WZ + 0.35);
      root.add(gl);
      add(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshStandardMaterial({ color: 0xb8863a, metalness: 0.7, roughness: 0.35 }), sx + 0.05, y + 0.2, WZ + 0.3).scale.set(1, 1.2, 1);
      add(new THREE.CylinderGeometry(0.05, 0.09, 0.14, 12), brass, sx + 0.05, y + 0.45, WZ + 0.3);
      const s = add(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 12), parchment, sx + 0.6, y + 0.11, WZ + 0.3);
      s.rotation.z = Math.PI / 2;
    }
  });
  // meshing gears above the shelves (spin when the floor's Fragment is placed)
  const g1 = wallGear(0.48, 14, brass, darkBrass, 1);
  g1.position.set(5.45, 5.85, WZ + 0.12);
  root.add(g1);
  movers.push(g1);
  const g2 = wallGear(0.3, 10, brass, darkBrass, -1);
  g2.position.set(6.28, 5.2, WZ + 0.14);
  root.add(g2);
  movers.push(g2);
}

function buildCounting(c, movers) {
  const { add, brass, darkBrass, iron, trimWood, root } = c;
  // Brass counting wheels framing the arch (clear of the II plaque)
  const R = 2.05;
  const cx = 0;
  const cy = 2.35;
  [15, 40, 64].forEach((deg, k) => {
    for (const sgn of [-1, 1]) {
      const a = deg * DEG;
      const x = cx + sgn * Math.cos(a) * R;
      const y = cy + Math.sin(a) * R;
      const r = k === 1 ? 0.3 : 0.24;
      const pivot = new THREE.Group();
      pivot.position.set(x, y, WZ + 0.14);
      pivot.userData.dir = sgn;
      root.add(pivot);
      add(new THREE.TorusGeometry(r, 0.045, 10, 26), brass, 0, 0, 0, pivot);
      for (let s = 0; s < 6; s++) {
        const sp = add(new THREE.BoxGeometry(r * 1.9, 0.025, 0.02), darkBrass, 0, 0, -0.02, pivot);
        sp.rotation.z = (s / 6) * Math.PI;
      }
      for (let t = 0; t < 10; t++) {
        const ang = (t / 10) * Math.PI * 2;
        add(new THREE.SphereGeometry(0.03, 6, 5), brass, Math.cos(ang) * (r + 0.05), Math.sin(ang) * (r + 0.05), 0, pivot);
      }
      movers.push(pivot);
      const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.55, 20), new THREE.MeshBasicMaterial({ map: engraved(String((k * 3 + (sgn > 0 ? 4 : 1)) % 10), 128, 128) }));
      face.position.set(x, y, WZ + 0.2);
      root.add(face);
    }
  });

  // Tall framed wall abacus (left)
  const ax = -5.8;
  const ay = 3.85;
  add(new THREE.BoxGeometry(1.85, 3.1, 0.12), trimWood, ax, ay, WZ + 0.07);
  add(new THREE.BoxGeometry(1.55, 2.8, 0.04), new THREE.MeshStandardMaterial({ color: 0xe8d6b0, roughness: 0.8 }), ax, ay, WZ + 0.14);
  for (const [w, h, x, y] of [[1.95, 0.12, 0, 1.55], [1.95, 0.12, 0, -1.55], [0.12, 3.15, -0.92, 0], [0.12, 3.15, 0.92, 0]]) add(new THREE.BoxGeometry(w, h, 0.16), brass, ax + x, ay + y, WZ + 0.16);
  add(new THREE.BoxGeometry(1.6, 0.06, 0.08), brass, ax, ay + 0.55, WZ + 0.22);
  const beadA = new THREE.MeshStandardMaterial({ color: 0xa8402c, roughness: 0.35, metalness: 0.1 });
  const beadB = new THREE.MeshStandardMaterial({ color: 0xd9a54a, roughness: 0.3, metalness: 0.5 });
  const beadC = new THREE.MeshStandardMaterial({ color: 0x5a2a40, roughness: 0.4, metalness: 0.1 });
  const counts = [3, 7, 1, 5, 9, 2, 6, 4, 8];
  for (let i = 0; i < 9; i++) {
    const y = ay + 1.3 - i * 0.3 - (i >= 3 ? 0.08 : 0);
    const rod = add(new THREE.CylinderGeometry(0.012, 0.012, 1.55, 6), brass, ax, y, WZ + 0.22);
    rod.rotation.z = Math.PI / 2;
    const n = counts[i];
    for (let b = 0; b < 10; b++) {
      const left = b < n;
      const x = left ? ax - 0.7 + b * 0.12 : ax + 0.7 - (9 - b) * 0.12;
      const bead = add(new THREE.SphereGeometry(0.075, 12, 10), i % 3 === 0 ? beadA : i % 3 === 1 ? beadB : beadC, x, y, WZ + 0.22);
      bead.scale.set(0.75, 1, 1);
    }
  }

  // Pigeonhole ledger shelves with scrolls (right)
  const lx = 5.8;
  const ly = 3.7;
  add(new THREE.BoxGeometry(2.0, 3.0, 0.06), trimWood, lx, ly, WZ + 0.04);
  const parchment = new THREE.MeshStandardMaterial({ color: 0xead2a0, roughness: 0.85 });
  const ribbon = new THREE.MeshStandardMaterial({ color: 0x8a2a3a, roughness: 0.6 });
  for (let r = 0; r <= 5; r++) add(new THREE.BoxGeometry(2.0, 0.06, 0.55), trimWood, lx, ly - 1.5 + r * 0.6, WZ + 0.3);
  for (let col = 0; col <= 3; col++) add(new THREE.BoxGeometry(0.06, 3.0, 0.55), trimWood, lx - 0.97 + col * 0.647, ly, WZ + 0.3);
  add(new THREE.BoxGeometry(2.1, 0.05, 0.05), brass, lx, ly + 1.53, WZ + 0.58);
  add(new THREE.BoxGeometry(2.1, 0.05, 0.05), brass, lx, ly - 1.53, WZ + 0.58);
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 3; col++) {
      const cxp = lx - 0.65 + col * 0.647;
      const cyp = ly - 1.2 + r * 0.6;
      const k = (r * 3 + col) % 4;
      if (k === 3) {
        for (let b = 0; b < 3; b++) add(new THREE.BoxGeometry(0.1, 0.42, 0.4), new THREE.MeshStandardMaterial({ color: [0x5a2a40, 0x7a5a2a, 0x2c3a4a][b], roughness: 0.7 }), cxp - 0.15 + b * 0.12, cyp - 0.06, WZ + 0.3);
        continue;
      }
      const n = k + 1;
      for (let s = 0; s < n; s++) {
        const sc = add(new THREE.CylinderGeometry(0.07, 0.07, 0.48, 12), parchment, cxp - 0.15 + (s % 3) * 0.15, cyp - 0.17 + Math.floor(s / 3) * 0.14, WZ + 0.33);
        sc.rotation.x = Math.PI / 2;
        const rb = add(new THREE.CylinderGeometry(0.074, 0.074, 0.05, 12), ribbon, sc.position.x, sc.position.y, WZ + 0.4);
        rb.rotation.x = Math.PI / 2;
      }
    }
  }
}

function buildGallery(c, movers) {
  const { add, brass, darkBrass, iron, trimWood, root, accent } = c;
  const bronze = brass;
  // Giant wall gears flush against the back wall, facing the camera
  [[-1, -5.65, 5.3, 0.78, 16], [-1, -4.75, 6.28, 0.4, 10], [1, 5.65, 5.3, 0.78, 16], [1, 4.75, 6.28, 0.4, 10]].forEach(([side, x, y, r, t], i) => {
    const g = wallGear(r, t, bronze, darkBrass, i % 2 ? -1 : 1);
    g.position.set(x, y, WZ + 0.14);
    root.add(g);
    movers.push(g);
    add(new THREE.CylinderGeometry(r * 0.12, r * 0.12, 0.3, 12), iron, x, y, WZ + 0.15).rotation.x = Math.PI / 2;
  });
  // small gears ringing the plaque
  for (const sx of [-1, 1]) {
    const g = wallGear(0.22, 9, bronze, darkBrass, sx);
    g.position.set(sx * 0.95, 4.72, WZ + 0.12);
    root.add(g);
    movers.push(g);
  }
  // Framed Teeth Chart (right) and gear display (left)
  const chart = canvasTex(320, 384, (g, w, h) => {
    g.fillStyle = '#efe2c4';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a5a2a';
    g.lineWidth = 6;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#4a2a14';
    g.font = 'bold 30px Georgia';
    g.textAlign = 'center';
    g.fillText('TEETH CHART', w / 2, 52);
    g.font = 'italic 16px Georgia';
    g.fillText('— Maestro Numerio —', w / 2, 76);
    const gear = (x, y, r, teeth) => {
      g.fillStyle = '#b8794a';
      g.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const rr = i % 2 ? r : r * 1.22;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.closePath();
      g.fill();
      g.fillStyle = '#efe2c4';
      g.beginPath();
      g.arc(x, y, r * 0.3, 0, Math.PI * 2);
      g.fill();
    };
    gear(90, 140, 34, 8);
    gear(230, 150, 26, 6);
    gear(100, 260, 26, 10);
    gear(225, 275, 40, 12);
    g.strokeStyle = '#6a4a2a';
    g.lineWidth = 2;
    for (let y = 200; y <= 330; y += 130) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); }
  });
  const fx = 5.8;
  const fy = 3.0;
  add(new THREE.BoxGeometry(1.6, 1.9, 0.1), trimWood, fx, fy, WZ + 0.06);
  for (const [w, h, x, y] of [[1.66, 0.08, 0, 0.95], [1.66, 0.08, 0, -0.95], [0.08, 1.95, -0.8, 0], [0.08, 1.95, 0.8, 0]]) add(new THREE.BoxGeometry(w, h, 0.12), brass, fx + x, fy + y, WZ + 0.13);
  add(new THREE.PlaneGeometry(1.4, 1.68), new THREE.MeshStandardMaterial({ map: chart, roughness: 0.8 }), fx, fy, WZ + 0.12);

  const dx = -5.8;
  const dy = 3.0;
  add(new THREE.BoxGeometry(1.6, 1.9, 0.1), trimWood, dx, dy, WZ + 0.06);
  for (const [w, h, x, y] of [[1.66, 0.08, 0, 0.95], [1.66, 0.08, 0, -0.95], [0.08, 1.95, -0.8, 0], [0.08, 1.95, 0.8, 0]]) add(new THREE.BoxGeometry(w, h, 0.12), brass, dx + x, dy + y, WZ + 0.13);
  add(new THREE.PlaneGeometry(1.4, 1.68), new THREE.MeshStandardMaterial({ color: 0x1d2e3a, roughness: 0.9 }), dx, dy, WZ + 0.12);
  [[-0.3, 0.4, 0.3, 10], [0.28, 0.12, 0.22, 8], [-0.15, -0.42, 0.26, 9], [0.38, -0.5, 0.14, 6]].forEach(([x, y, r, t], i) => {
    const g = wallGear(r, t, i % 2 ? darkBrass : brass, iron);
    g.position.set(dx + x, dy + y, WZ + 0.2);
    root.add(g);
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.68), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.08 }));
  glass.position.set(dx, dy, WZ + 0.3);
  root.add(glass);
}

export function fragmentCrystal(kind) {
  const mat = new THREE.MeshStandardMaterial({
    color: kind === 'hex' ? 0xf2d48a : kind === 'cog' ? 0x9fd7e8 : 0x9ffff0,
    emissive: kind === 'hex' ? 0xc4922a : kind === 'cog' ? 0x2a6f88 : 0x2fd6bd,
    emissiveIntensity: 1.35,
    metalness: 0.25,
    roughness: 0.18,
  });
  let mesh;
  if (kind === 'hex') mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 6), mat);
  else if (kind === 'cog') {
    mesh = gearMesh(0.18, 6, mat, mat);
  } else {
    mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), mat);
    mesh.scale.set(0.8, 1.25, 0.8);
  }
  return mesh;
}

// ---- Prologue: the cracked Heartstone at the Archive Door ----
export function buildPrologue() {
  const root = new THREE.Group();
  const add = (geo, mat, x, y, z, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const glowMap = glowSpriteTex();
  const tealGlow = glowSpriteTex('rgba(220,255,248,0.95)', 'rgba(63,240,208,0.45)', 'rgba(63,240,208,0)');
  const sprite = (map, x, y, z, s, op = 0.8, parent = root) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op }));
    sp.position.set(x, y, z);
    sp.scale.set(s, s, s);
    parent.add(sp);
    return sp;
  };
  const brass = new THREE.MeshStandardMaterial({ color: 0xd4a548, metalness: 0.85, roughness: 0.3 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x7a5a24, metalness: 0.8, roughness: 0.45 });
  const wallWood = new THREE.MeshStandardMaterial({ map: plankTex('#4a2c18', '#1e1008', { planks: 6, seed: 21, repeat: [4, 1.2] }), roughness: 0.75 });
  const trimWood = new THREE.MeshStandardMaterial({ color: 0x3a2312, roughness: 0.55 });
  const floorMat = new THREE.MeshStandardMaterial({ map: parquetTex('#5a3620', '#2a160a', [6, 4]), roughness: 0.7 });
  const teal = new THREE.MeshStandardMaterial({ color: 0x1f6a66, emissive: 0x0f4a46, emissiveIntensity: 0.35, roughness: 0.45, metalness: 0.1 });
  const tealPanel = new THREE.MeshStandardMaterial({ color: 0x2a8a82, emissive: 0x0f4a46, emissiveIntensity: 0.3, roughness: 0.4, metalness: 0.1 });

  add(new THREE.BoxGeometry(14, 0.1, 8), floorMat, 0, -0.05, 1);
  add(new THREE.BoxGeometry(14, 7, 0.2), wallWood, 0, 3.5, -1.1);
  // big arched Archive Door
  const frame = add(extrude(archFrame(2.45, 2.0, 2.6), 0.35, 0.05), trimWood, 0, 0, -1.0);
  frame.castShadow = true;
  add(extrude(archFrame(2.56, 2.45, 2.6), 0.05, 0.02), brass, 0, 0, -0.62);
  add(extrude(archFrame(2.05, 1.96, 2.6), 0.05, 0.02), brass, 0, 0, -0.66);
  add(extrude(archPath(3.98, 2.6), 0.1, 0.02), teal, 0, 0, -0.98);
  for (const sx of [-1, 1]) {
    add(extrude(new THREE.Shape().moveTo(-0.6, 0).lineTo(0.6, 0).lineTo(0.6, 1.0).lineTo(-0.6, 1.0).lineTo(-0.6, 0), 0.04, 0.03), tealPanel, sx * 1.0, 0.25, -0.86);
    add(extrude(archPath(1.2, 1.6), 0.04, 0.03), tealPanel, sx * 1.0, 1.5, -0.86);
  }
  add(new THREE.BoxGeometry(0.05, 4.4, 0.03), darkBrass, 0, 2.2, -0.84);
  // diamond studs on the frame
  for (const [x, y] of [[-2.22, 2.6], [2.22, 2.6], [-2.22, 0.6], [2.22, 0.6], [0, 4.82]]) {
    const d = add(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: 0x5fe0d0, emissive: 0x1fa894, emissiveIntensity: 0.8, metalness: 0.3, roughness: 0.2 }), x, y, -0.55);
    d.scale.set(1, 1.3, 0.5);
    add(new THREE.BoxGeometry(0.34, 0.34, 0.06), brass, x, y, -0.6).rotation.z = Math.PI / 4;
  }

  // brass ring with 10 sockets around the Heartstone
  const ringC = new THREE.Vector3(0, 2.35, -0.55);
  const ring = add(new THREE.TorusGeometry(1.45, 0.13, 14, 64), brass, ringC.x, ringC.y, ringC.z);
  ring.castShadow = true;
  add(new THREE.CylinderGeometry(1.36, 1.36, 0.08, 48), new THREE.MeshStandardMaterial({ color: 0x5a3a1e, metalness: 0.4, roughness: 0.5 }), ringC.x, ringC.y, ringC.z - 0.08).rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(1.1, 0.05, 10, 56), darkBrass, ringC.x, ringC.y, ringC.z + 0.02);
  const socketGlowMat = new THREE.MeshStandardMaterial({ color: 0x8a5a18, emissive: 0xff9a20, emissiveIntensity: 0.8 });
  const sockets = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 - (i / 10) * Math.PI * 2;
    const x = ringC.x + Math.cos(a) * 1.45;
    const y = ringC.y + Math.sin(a) * 1.45;
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 20), darkBrass, x, y, ringC.z + 0.12).rotation.x = Math.PI / 2;
    const core = add(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 20), socketGlowMat.clone(), x, y, ringC.z + 0.18);
    core.rotation.x = Math.PI / 2;
    sockets.push({ core, pos: new THREE.Vector3(x, y, ringC.z + 0.3) });
  }

  // the Heartstone
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -1);
  heartShape.bezierCurveTo(0.2, -0.7, 1.0, -0.35, 1.0, 0.2);
  heartShape.bezierCurveTo(1.0, 0.65, 0.55, 0.92, 0.3, 0.85);
  heartShape.bezierCurveTo(0.12, 0.82, 0.02, 0.7, 0, 0.55);
  heartShape.bezierCurveTo(-0.02, 0.7, -0.12, 0.82, -0.3, 0.85);
  heartShape.bezierCurveTo(-0.55, 0.92, -1.0, 0.65, -1.0, 0.2);
  heartShape.bezierCurveTo(-1.0, -0.35, -0.2, -0.7, 0, -1);
  const heart = new THREE.Group();
  heart.position.set(ringC.x, ringC.y, ringC.z + 0.05);
  root.add(heart);
  const heartBrass = new THREE.Mesh(extrude(heartShape, 0.12, 0.06), brass);
  heartBrass.scale.set(0.8, 0.8, 1);
  heartBrass.position.z = -0.05;
  heart.add(heartBrass);
  const heartMat = new THREE.MeshStandardMaterial({ color: 0x2fb8a6, emissive: 0x12a08e, emissiveIntensity: 0.7, metalness: 0.15, roughness: 0.18 });
  const stone = new THREE.Mesh(extrude(heartShape, 0.16, 0.1), heartMat);
  stone.scale.set(0.64, 0.64, 1);
  stone.position.z = 0.08;
  heart.add(stone);
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x0d3a36 });
  const cracks = new THREE.Group();
  cracks.position.z = 0.37;
  heart.add(cracks);
  const crackPaths = [
    [[0, 0.32], [0.06, 0.12], [-0.05, -0.05], [0.08, -0.25], [0, -0.45]],
    [[-0.05, -0.05], [-0.25, 0.02], [-0.38, 0.2]],
    [[0.08, -0.25], [0.28, -0.18], [0.4, -0.02]],
    [[0.06, 0.12], [0.22, 0.25]],
  ];
  crackPaths.forEach((pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const seg = add(new THREE.BoxGeometry(len + 0.02, 0.028, 0.02), crackMat, (x1 + x2) / 2, (y1 + y2) / 2, 0, cracks);
      seg.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    }
  });
  cracks.visible = false;
  const heartGlow = sprite(tealGlow, ringC.x, ringC.y, ringC.z + 0.6, 2.6, 0.45);
  const heartLight = new THREE.PointLight(0x3ff0d0, 2.5, 6, 1.6);
  heartLight.position.set(ringC.x, ringC.y, ringC.z + 1.2);
  root.add(heartLight);

  // 10 golden Fragments (start in the sockets, scatter outward/upward)
  const fragMat = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff9a18, emissiveIntensity: 1.0, metalness: 0.4, roughness: 0.15 });
  const r = rng(77);
  const frags = sockets.map((s, i) => {
    const g = new THREE.Group();
    g.position.copy(s.pos);
    root.add(g);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), fragMat);
    m.scale.set(0.85, 1.35, 0.7);
    g.add(m);
    sprite(glowMap, 0, 0, 0, 0.8, 0.6, g);
    const a = Math.PI / 2 - (i / 10) * Math.PI * 2;
    const to = new THREE.Vector3(
      Math.cos(a) * (2.6 + r() * 1.3) * (1.05 + (i % 2) * 0.15),
      ringC.y + 0.6 + Math.sin(a) * 1.4 + r() * 1.3,
      ringC.z + 0.6 + r() * 1.4,
    );
    g.visible = false;
    return { g, from: s.pos.clone(), to, spin: 0.5 + r(), ph: r() * 6 };
  });

  // side shelves and lanterns for atmosphere
  const books = [0x6b2a20, 0x2c4a3a, 0x7a5a2a, 0x2a3550, 0x5a2a40];
  for (const sx of [-1, 1]) {
    const bx = sx * 4.6;
    add(new THREE.BoxGeometry(2.0, 4.6, 0.6), trimWood, bx, 2.3, -0.75);
    for (let row = 0; row < 4; row++) {
      add(new THREE.BoxGeometry(1.9, 0.07, 0.6), wallWood, bx, 0.6 + row * 1.05, -0.45);
      for (let i = 0; i < 9; i++) {
        const h = 0.55 + ((i * 5 + row) % 4) * 0.08;
        add(new THREE.BoxGeometry(0.16, h, 0.4), new THREE.MeshStandardMaterial({ color: books[(i + row) % 5], roughness: 0.7 }), bx - 0.75 + i * 0.18, 0.64 + row * 1.05 + h / 2, -0.4);
      }
    }
    const L = new THREE.Group();
    L.position.set(sx * 3.05, 3.7, -0.3);
    root.add(L);
    add(new THREE.BoxGeometry(0.3, 0.42, 0.3), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa040, emissiveIntensity: 2.2 }), 0, 0, 0, L);
    add(new THREE.ConeGeometry(0.24, 0.2, 4), brass, 0, 0.31, 0, L).rotation.y = Math.PI / 4;
    add(new THREE.BoxGeometry(0.36, 0.05, 0.36), brass, 0, -0.23, 0, L);
    for (const px of [-1, 1]) for (const pz of [-1, 1]) add(new THREE.BoxGeometry(0.035, 0.46, 0.035), brass, px * 0.155, 0, pz * 0.155, L);
    add(new THREE.BoxGeometry(0.05, 0.05, 0.6), brass, 0, 0.62, -0.3, L);
    sprite(glowMap, 0, 0, 0.1, 1.8, 0.8, L);
    const ll = new THREE.PointLight(0xffb45a, 3.5, 7, 1.4);
    ll.position.set(0, 0, 0.3);
    L.add(ll);
  }
  // drifting dust motes
  const motes = [];
  for (let i = 0; i < 24; i++) {
    const m = sprite(glowMap, (r() - 0.5) * 9, 0.5 + r() * 4.5, -0.2 + r() * 2.5, 0.08 + r() * 0.1, 0.6);
    motes.push({ m, ph: r() * 6, sp: 0.2 + r() * 0.4, y0: m.position.y });
  }

  let stage = 'heart';
  let stageT = 0;
  const camera = { pos: new THREE.Vector3(0, 2.7, 10.2), target: new THREE.Vector3(0, 2.55, 0), fov: 40 };
  function setStage(name, t) {
    stage = name;
    stageT = t;
    if (name === 'scatter' || name === 'wake') {
      cracks.visible = true;
      frags.forEach((f) => { f.g.visible = true; });
    }
    if (name === 'heart') frags.forEach((f) => { f.g.visible = false; });
  }
  function update(t) {
    const st = t - stageT;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    if (stage === 'heart') {
      heartMat.emissiveIntensity = 0.55 + pulse * 0.55;
      heartLight.intensity = 2 + pulse * 2;
      heartGlow.material.opacity = 0.3 + pulse * 0.3;
      heart.scale.setScalar(1 + pulse * 0.04);
      sockets.forEach((s) => { s.core.material.emissiveIntensity = 0.7 + pulse * 0.5; });
    } else {
      const flash = Math.max(0, 1 - st * 1.6);
      heartMat.emissiveIntensity = 0.45 + pulse * 0.3 + flash * 1.5;
      heartLight.intensity = 1.6 + pulse * 1 + flash * 5;
      heartGlow.material.opacity = 0.25 + pulse * 0.15 + flash * 0.4;
      heart.scale.setScalar(1 + flash * 0.08);
      sockets.forEach((s) => { s.core.material.emissiveIntensity = 0.05; });
      const p = stage === 'scatter' ? Math.min(1, st / 1.5) : 1;
      const e = 1 - Math.pow(1 - p, 3);
      frags.forEach((f, i) => {
        f.g.position.lerpVectors(f.from, f.to, e);
        f.g.position.y += Math.sin(e * Math.PI) * 0.8 + Math.sin(t * 1.6 + f.ph) * 0.08 * e;
        f.g.rotation.y = t * f.spin;
        f.g.rotation.z = Math.sin(t + i) * 0.3;
      });
    }
    motes.forEach((m) => {
      m.m.position.y = m.y0 + Math.sin(t * m.sp + m.ph) * 0.3;
      m.m.material.opacity = 0.35 + 0.3 * Math.sin(t * 1.3 + m.ph);
    });
  }
  function pipPose(out) {
    if (stage === 'wake') return { pos: out.set(-2.0, 2.05, 2.8), scale: 1.5, dim: false };
    return { pos: out.set(-2.45, 1.05, 2.6), scale: 1.4, dim: true };
  }
  return { root, camera, setStage, update, pipPose, stage: () => stage };
}
