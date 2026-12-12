// Fixed 14×7×11 cutaway cabinet. Theme packs swap colour, crest, and side props.
import * as THREE from '../vendor/three.module.js';

export const SLOTS = [
  { x: -2.6, y: 1.16, z: -1.0, yaw: 18 * Math.PI / 180 },
  { x: 2.6, y: 1.16, z: -1.0, yaw: -18 * Math.PI / 180 },
  { x: -3.6, y: 2.55, z: -4.05, yaw: 14 * Math.PI / 180 },
  { x: 3.6, y: 2.55, z: -4.05, yaw: -14 * Math.PI / 180 },
];

const hex = (c) => new THREE.Color(c);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function woodTex(base, line) {
  return canvasTex(512, 512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = line;
      g.globalAlpha = 0.08 + (i % 5) * 0.03;
      g.lineWidth = 1 + (i % 3);
      g.beginPath();
      const y = (i * 37) % 512;
      g.moveTo(0, y);
      g.lineTo(512, y + ((i % 7) - 3) * 4);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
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
    g.font = `bold ${px}px Georgia`;
    while (g.measureText(text).width > w * 0.82 && px > 18) {
      px -= 4;
      g.font = `bold ${px}px Georgia`;
    }
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

function gearMesh(radius, teeth, mat, hole) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, Math.max(0.06, radius * 0.18), 20), mat));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, radius * 0.28, 12), hole));
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.28, radius * 0.16, radius * 0.2), mat);
    tooth.position.set(Math.cos(a) * (radius * 1.12), 0, Math.sin(a) * (radius * 1.12));
    tooth.rotation.y = -a;
    g.add(tooth);
  }
  return g;
}

export function buildRoom(theme) {
  const owned = [];
  const textures = [];
  const trackGeo = (geo) => { owned.push(geo); return geo; };
  const trackMat = (mat) => { owned.push(mat); return mat; };
  const trackTex = (t) => { textures.push(t); return t; };

  const root = new THREE.Group();
  const wall = hex(theme.wall);
  const floorC = hex(theme.floor);
  const trimC = hex(theme.trim);
  const doorC = hex(theme.door);
  const accent = hex(theme.accent);

  const brass = trackMat(new THREE.MeshStandardMaterial({ color: trimC, metalness: 0.82, roughness: 0.34 }));
  const wood = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: trackTex(woodTex(theme.wall, '#3a2416')), roughness: 0.72, metalness: 0.04 }));
  const floorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: trackTex(woodTex(theme.floor, '#3a2414')), roughness: 0.8 }));
  const doorMat = trackMat(new THREE.MeshStandardMaterial({ color: doorC, emissive: doorC, emissiveIntensity: 0.22, roughness: 0.48, metalness: 0.08 }));
  const iron = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2420, metalness: 0.5, roughness: 0.62 }));
  const stone = trackMat(new THREE.MeshStandardMaterial({ color: theme.bench === 'stone' ? 0x9aa6ae : floorC, roughness: 0.7, metalness: 0.08 }));

  const add = (geo, mat, x, y, z, parent = root) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  add(new THREE.BoxGeometry(16, 0.16, 28), floorMat, 0, 0.04, 6);
  add(new THREE.BoxGeometry(0.28, 7, 11), wood, -6.86, 3.5, 0);
  add(new THREE.BoxGeometry(0.28, 7, 11), wood, 6.86, 3.5, 0);
  add(new THREE.BoxGeometry(14, 0.24, 11), wood, 0, 6.9, 0);
  add(new THREE.BoxGeometry(14, 7, 0.18), wood, 0, 3.5, -5.35);

  const benchMat = theme.bench === 'stone' ? stone : floorMat;
  const bench = add(new THREE.BoxGeometry(11.2, 0.86, 2.15), benchMat, 0, 0.7, -0.9);
  bench.castShadow = true;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(new THREE.BoxGeometry(0.28, 0.18, 0.28), brass, sx * 5.45, 1.16, -0.9 + sz * 0.95);
    }
  }
  const lamp = new THREE.Group();
  lamp.position.set(-5.05, 1.16, -1.0);
  add(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), brass, 0, 0.06, 0, lamp);
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), brass, 0.15, 0.45, 0, lamp);
  const shade = add(new THREE.ConeGeometry(0.38, 0.36, 16, 1, true), brass, 0.42, 0.78, 0.05, lamp);
  shade.rotation.z = 0.7;
  root.add(lamp);
  const lampLight = new THREE.PointLight(0xffd08a, theme.props === 'workshop' ? 2.4 : 0, 4.2);
  lampLight.position.set(-4.5, 2.05, -0.7);
  lampLight.castShadow = false;
  root.add(lampLight);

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

  for (const s of SLOTS) {
    add(new THREE.CylinderGeometry(0.72, 0.78, 0.08, 6), brass, s.x, s.y - 0.04, s.z);
  }

  [-3.6, 3.6].forEach((x) => {
    add(new THREE.BoxGeometry(2.35, 0.12, 0.7), brass, x, 2.48, -4.15);
    add(new THREE.BoxGeometry(2.45, 2.55, 0.08), brass, x, 3.7, -4.55);
    add(new THREE.BoxGeometry(2.15, 2.25, 0.06), iron, x, 3.7, -4.5);
    const glow = add(new THREE.PlaneGeometry(1.9, 2.0), trackMat(new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.16 })), x, 3.65, -4.46);
    glow.userData.glow = true;
  });

  const hingeX = -1.28;
  const door = new THREE.Group();
  door.position.set(hingeX, 0, -4.62);
  door.userData.door = true;
  root.add(door);
  add(new THREE.BoxGeometry(2.5, 3.35, 0.12), doorMat, 1.28, 1.7, 0, door);
  add(new THREE.BoxGeometry(2.62, 3.48, 0.06), wood, 1.28, 1.7, -0.02, door);
  add(new THREE.BoxGeometry(1.05, 2.5, 0.04), doorMat, 0.7, 1.55, 0.08, door);
  add(new THREE.BoxGeometry(1.05, 2.5, 0.04), doorMat, 1.86, 1.55, 0.08, door);
  const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.28, 0.07, 8, 28, Math.PI)), brass);
  arch.position.set(1.28, 3.35, 0.08);
  door.add(arch);
  const plaque = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 6)), brass);
  plaque.rotation.x = Math.PI / 2;
  plaque.position.set(0, 4.42, -4.52);
  root.add(plaque);
  const plaqueFace = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.3, 6)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(engraved(theme.numeral || 'I', 256, 256)) })),
  );
  plaqueFace.position.set(0, 4.42, -4.44);
  root.add(plaqueFace);

  const crest = new THREE.Group();
  crest.position.set(1.28, 1.85, 0.12);
  door.add(crest);
  const crestMat = trackMat(new THREE.MeshStandardMaterial({
    color: theme.crest === 'diamond' ? 0x9adfd4 : trimC,
    emissive: 0x12332e,
    emissiveIntensity: 0.15,
    metalness: 0.45,
    roughness: 0.28,
  }));
  if (theme.crest === 'hex') {
    const hexM = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 6)), crestMat);
    hexM.rotation.x = Math.PI / 2;
    crest.add(hexM);
  } else if (theme.crest === 'cog') {
    crest.add(gearMesh(0.3, 8, crestMat, iron));
    crest.children[0].rotation.x = Math.PI / 2;
  } else {
    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28)), crestMat);
    gem.scale.set(0.85, 1.15, 0.35);
    crest.add(gem);
  }
  const socket = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 12, 10)), trackMat(new THREE.MeshStandardMaterial({
    color: 0x10221f, emissive: 0x0b2e2a, emissiveIntensity: 0.4, roughness: 0.4,
  })));
  socket.position.z = 0.12;
  crest.add(socket);

  const movers = [];
  if (theme.props === 'workshop') buildWorkshop(add, brass, iron, wood, movers, accent);
  if (theme.props === 'counting') buildCounting(add, brass, iron, wood, movers, trackMat, trackGeo, trackTex);
  if (theme.props === 'gallery') buildGallery(add, brass, iron, wood, movers, accent, trackMat, trackGeo);

  const stair = new THREE.Group();
  stair.visible = false;
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(1.4, 0.16, 0.55), iron, 0, 0.2 + i * 0.28, -0.4 - i * 0.42, stair);
  stair.position.set(0, 0.2, -5.05);
  root.add(stair);

  const skylight = theme.props === 'counting'
    ? add(new THREE.PlaneGeometry(3.2, 0.45), trackMat(new THREE.MeshBasicMaterial({ color: 0xfff1d6 })), 0, 6.7, -2.2)
    : null;
  if (skylight) skylight.rotation.x = Math.PI / 2;

  function dispose() {
    root.removeFromParent();
    const mats = new Set();
    const maps = new Set();
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const list = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
      list.forEach((m) => mats.add(m));
    });
    mats.forEach((m) => {
      if (m.map) maps.add(m.map);
      m.dispose();
    });
    maps.forEach((t) => t.dispose());
    spots.forEach((s) => s.dispose());
    lampLight.dispose();
  }

  return { root, door, crest, crestMat, socket, plaque, spots, lampLight, movers, stair, skylight, dispose };
}

function buildWorkshop(add, brass, iron, wood, movers) {
  const board = add(new THREE.BoxGeometry(1.7, 2.2, 0.08), wood, -6.55, 3.6, -0.4);
  board.material = iron;
  [[-0.4, 0.5], [0.35, 0.2], [-0.2, -0.45]].forEach(([x, y], i) => {
    const tool = add(new THREE.BoxGeometry(0.12, 0.7 - i * 0.12, 0.06), brass, -6.48, 3.6 + y, -0.4 + x);
    tool.rotation.z = (i - 1) * 0.4;
  });
  add(new THREE.BoxGeometry(1.5, 1.35, 0.7), wood, -5.7, 0.75, 1.6);
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.28, 0.08, 0.08), brass, -5.35, 0.35 + i * 0.28, 1.95);
  const spin = gearMesh(0.55, 10, brass, iron);
  spin.position.set(6.15, 4.3, -0.6);
  spin.rotation.z = Math.PI / 2;
  board.parent.add(spin);
  movers.push(spin);
  const idle = gearMesh(0.34, 8, brass, iron);
  idle.position.set(6.2, 3.15, 0.55);
  idle.rotation.z = Math.PI / 2;
  board.parent.add(idle);
  [-0.8, 1.1].forEach((z) => {
    add(new THREE.BoxGeometry(0.28, 0.42, 0.28), brass, 6.45, 5.3, z);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({
      color: 0xffe0a0, emissive: 0xffb45a, emissiveIntensity: 0.8,
    }));
    glow.position.set(6.45, 4.95, z);
    board.parent.add(glow);
  });
}

function buildCounting(add, brass, iron, wood, movers, trackMat, trackGeo, trackTex) {
  for (let i = 0; i < 7; i++) {
    const r = 0.28 + (i % 3) * 0.12;
    const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 0.045, 8, 18)), brass);
    wheel.position.set(-1.6 + (i % 4) * 0.95, 4.6 + Math.floor(i / 4) * 0.85, -4.95);
    boardSafe(add, wheel);
    movers.push(wheel);
    const face = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(r * 0.55, 16)),
      trackMat(new THREE.MeshBasicMaterial({ map: trackTex(engraved(String((i * 3 + 1) % 10), 128, 128)), transparent: true })),
    );
    face.position.copy(wheel.position);
    face.position.z += 0.05;
    wheel.parent.add(face);
  }
  add(new THREE.BoxGeometry(1.3, 2.4, 0.08), wood, -6.5, 3.2, -1.2);
  for (let i = 0; i < 8; i++) add(new THREE.BoxGeometry(0.08, 0.16, 0.04), brass, -6.42, 2.3 + (i % 4) * 0.28, -1.5 + Math.floor(i / 4) * 0.35);
  add(new THREE.BoxGeometry(0.12, 2.2, 0.5), wood, -5.5, 1.2, 2.2);
  add(new THREE.BoxGeometry(1.6, 1.5, 0.4), wood, 6.2, 2.6, 0.2);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) add(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), brass, 5.7 + c * 0.28, 2.2 + r * 0.35, 0.42);
  }
  const frame = add(new THREE.BoxGeometry(0.1, 1.3, 0.9), brass, 6.35, 4.5, -1.5);
  for (let i = 0; i < 4; i++) {
    add(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 6), brass, 6.35, 4.1 + i * 0.22, -1.5);
    for (let b = 0; b < 5; b++) add(new THREE.SphereGeometry(0.045, 8, 6), i % 2 ? iron : brass, 6.35, 4.1 + i * 0.22, -1.82 + b * 0.16);
  }
  frame.visible = true;
}

function boardSafe(add, mesh) {
  const anchor = add(new THREE.BoxGeometry(0.001, 0.001, 0.001), mesh.material, 0, -8, 0);
  anchor.visible = false;
  anchor.raycast = () => {};
  anchor.parent.add(mesh);
}

function buildGallery(add, brass, iron, wood, movers, accent, trackMat, trackGeo) {
  const sizes = [0.7, 0.48, 0.62];
  sizes.forEach((r, i) => {
    const g = gearMesh(r, 8 + i * 2, brass, iron);
    g.rotation.y = Math.PI / 2;
    g.position.set(-2.15 + i * 2.15, 4.55, -5.05);
    boardSafe(add, g);
    movers.push(g);
  });
  [-6.45, 6.45].forEach((x, i) => {
    const frame = add(new THREE.BoxGeometry(1.15, 1.35, 0.08), brass, x, 3.5, i ? 0.4 : -0.2);
    frame.material = iron;
    const glass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.9, 1.05)), trackMat(new THREE.MeshBasicMaterial({
      color: accent, transparent: true, opacity: 0.18,
    })));
    glass.position.set(x, 3.5, (i ? 0.4 : -0.2) + (i ? -0.06 : 0.06));
    frame.parent.add(glass);
  });
  add(new THREE.BoxGeometry(1.2, 0.7, 0.45), wood, -5.6, 1.15, 1.8);
  const train = gearMesh(0.42, 9, brass, iron);
  train.position.set(6.15, 2.4, 1.3);
  train.rotation.z = Math.PI / 2;
  boardSafe(add, train);
  movers.push(train);
  const train2 = gearMesh(0.26, 7, brass, iron);
  train2.position.set(6.15, 3.15, 1.7);
  train2.rotation.z = Math.PI / 2;
  boardSafe(add, train2);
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
