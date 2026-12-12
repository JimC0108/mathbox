// Illustrated 2.5D diorama layer: painted room art, aligned hotspots, lamp glows, dust and the Prologue effects.
// Every coordinate is a percentage of the artwork (x of width, y of height). The image, the effects canvas and
// the hotspots all live inside one aspect-locked stage, so a point stays pinned to its prop at any window size.

const AR = 16 / 9;
const BUFFER = 1.03; // ~1.5% each side so parallax never shows an edge

const ROOM_SPOTS = {
  // box order matches each floor's boxes[]: two on the workbench, then the two wall niches
  boxes: [
    { x: 36.6, y: 63.8, w: 19, h: 31 },
    { x: 65.0, y: 63.6, w: 19.5, h: 30 },
    { x: 30.4, y: 27.0, w: 12.5, h: 21 },
    { x: 70.0, y: 27.0, w: 12.5, h: 21 },
  ],
  door: { x: 50.6, y: 36.5, w: 16, h: 43 },
  crest: { x: 50.6, y: 7 },
  pip: { x: 20.2, y: 63.2, w: 8.5, h: 15 },
};
const ROOM_LAMPS = [
  { x: 3.2, y: 30, r: 9, c: [255, 176, 80] },
  { x: 96, y: 27.5, r: 9, c: [255, 176, 80] },
  { x: 27, y: 52, r: 7.5, c: [255, 190, 100] },
];

export const SCENES = {
  prologue: {
    src: './assets/scenes/prologue.webp',
    lamps: [{ x: 4.6, y: 35, r: 10, c: [255, 176, 80] }, { x: 94.6, y: 35, r: 10, c: [255, 176, 80] }],
    heart: { x: 50, y: 44 },
    ring: { x: 49.9, y: 48, rx: 8.8, ry: 18 },
    pip: { x: 24.5, y: 63 },
    door: { x: 50, y: 50 },
  },
  1: { src: './assets/scenes/floor-1.webp', ...ROOM_SPOTS, lamps: ROOM_LAMPS, glow: [80, 230, 210] },
  2: { src: './assets/scenes/floor-2.webp', ...ROOM_SPOTS, lamps: ROOM_LAMPS, glow: [255, 200, 120] },
  3: { src: './assets/scenes/floor-3.webp', ...ROOM_SPOTS, lamps: ROOM_LAMPS, glow: [120, 220, 255] },
};
export const SCENE_FILES = Object.values(SCENES).map((s) => s.src);

const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = (p) => 1 - (1 - p) ** 3;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

export function createArt({ onBox, onDoor, onPip, canAct }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = el('div', '', null);
  root.id = 'art';
  const bg = el('div', 'artbg', root);
  const cam = el('div', 'artcam', root);
  const stage = el('div', 'artstage', cam);
  const img = el('img', 'artimg', stage);
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  const fx = el('canvas', 'artfx', stage);
  const ctx = fx.getContext('2d');
  const spots = el('div', 'hotspots', stage);
  spots.setAttribute('role', 'group');
  spots.setAttribute('aria-label', 'Room');
  const actions = new WeakMap();
  // One delegated handler: pointer down/up can land on different children while the stage breathes,
  // so resolve the hotspot from the event target or, failing that, from the point itself.
  spots.addEventListener('click', (e) => {
    let b = e.target.closest && e.target.closest('.hs');
    if (!b && e.clientX) { const hit = document.elementFromPoint(e.clientX, e.clientY); b = hit && hit.closest && hit.closest('.hs'); }
    if (!b || !actions.has(b)) return;
    e.stopPropagation();
    if (dragged) return;
    if (canAct && !canAct()) return;
    actions.get(b)();
  });
  el('div', 'artvignette', root);
  document.body.insertBefore(root, document.body.firstChild);

  let key = null;
  let def = null;
  let geo = { left: 0, top: 0, w: 1, h: 1, portrait: false };
  const par = { x: 0, y: 0, tx: 0, ty: 0, dragX: 0, dragY: 0 };
  let boxEls = [];
  let doorEl = null;
  let pipEl = null;
  let states = [];
  let doorOpen = false;
  let zoomIdx = -1;
  let pro = null; // prologue fx state
  let ready = Promise.resolve();
  const dust = [];
  const bursts = [];

  // ---------- geometry ----------
  function layout() {
    const vw = innerWidth;
    const vh = innerHeight;
    const portrait = vw / vh < 0.9;
    let w;
    let h;
    if (portrait) {
      w = vw * 1.5;
      h = w / AR;
    } else {
      if (vw / vh > AR) { w = vw; h = vw / AR; } else { h = vh; w = vh * AR; }
      w *= BUFFER;
      h *= BUFFER;
    }
    const left = portrait ? vw / 2 - w * 0.47 : (vw - w) / 2;
    const top = portrait ? clamp(vh * 0.52 - h / 2, 150, vh - h - 60) : (vh - h) / 2;
    geo = { left, top, w, h, portrait };
    Object.assign(stage.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
    root.classList.toggle('portrait', portrait);
    const dpr = Math.min(1.5, window.devicePixelRatio || 1, 2400 / w);
    fx.width = Math.round(w * dpr);
    fx.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const P = (p) => ({ x: (p.x / 100) * geo.w, y: (p.y / 100) * geo.h });
  function screenPoint(p) {
    const s = P(p);
    return { x: geo.left + s.x + par.x, y: geo.top + s.y + par.y };
  }

  // ---------- hotspots ----------
  function makeSpot(cls, spot, label, onClick) {
    const b = el('button', 'hs ' + cls, spots);
    b.type = 'button';
    Object.assign(b.style, { left: spot.x + '%', top: spot.y + '%', width: spot.w + '%', height: spot.h + '%' });
    el('span', 'ring', b);
    const pill = el('span', 'pill', b);
    pill.textContent = label;
    el('span', 'check', b).textContent = '✓';
    actions.set(b, onClick);
    return b;
  }
  function buildSpots(names) {
    spots.innerHTML = '';
    boxEls = [];
    doorEl = null;
    pipEl = null;
    if (!def || !def.boxes) return;
    boxEls = def.boxes.map((s, i) => makeSpot('hs-box' + (i >= 2 ? ' niche' : ''), s, names[i] || 'Box ' + (i + 1), () => onBox(i)));
    doorEl = makeSpot('hs-door', def.door, 'Floor door', () => onDoor());
    el('span', 'shimmer', doorEl);
    pipEl = makeSpot('hs-pip', def.pip, 'Pip', () => onPip());
    pipEl.setAttribute('aria-label', 'Pip, your guide. Ask for a hint');
  }
  let names = [];
  function update(opt) {
    const nameKey = (opt.names || []).join('|');
    if (opt.floor !== key && SCENES[opt.floor]) setScene(opt.floor);
    if (nameKey !== names.join('|') || !boxEls.length) { names = opt.names || []; buildSpots(names); }
    states = opt.states || [];
    doorOpen = !!opt.doorOpen;
    boxEls.forEach((b, i) => {
      const st = states[i] || 'dormant';
      b.dataset.state = st;
      const word = st === 'solved' ? 'solved' : st === 'active' ? 'ready — open it' : 'asleep';
      b.querySelector('.pill').innerHTML = '<i>' + (i + 1) + '</i>' + escapeHtml(names[i] || '') + (st === 'active' ? '<em>Open ▸</em>' : st === 'solved' ? '<em>✓</em>' : '<em>Asleep</em>');
      b.setAttribute('aria-label', 'Box ' + (i + 1) + ' of 4: ' + (names[i] || '') + ', ' + word);
    });
    if (doorEl) {
      doorEl.classList.toggle('open', doorOpen);
      doorEl.querySelector('.pill').textContent = doorOpen ? (opt.nextLabel || 'Go up ▸') : 'Floor door · locked';
      doorEl.setAttribute('aria-label', doorOpen ? 'Floor door: open. ' + (opt.nextLabel || 'Go up') : 'Floor door: locked until this floor\'s Fragment is found');
    }
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function setScene(k) {
    if (!SCENES[k]) return ready;
    key = k;
    def = SCENES[k];
    root.dataset.scene = String(k);
    names = [];
    spots.innerHTML = '';
    boxEls = [];
    if (img.getAttribute('src') !== def.src) {
      img.src = def.src;
      bg.style.backgroundImage = 'url("' + def.src + '")';
      ready = (img.decode ? img.decode() : Promise.resolve()).catch(() => {});
    }
    if (def.glow) root.style.setProperty('--glow', def.glow.join(','));
    return ready;
  }

  // ---------- mode / zoom ----------
  function setMode(m) {
    root.dataset.mode = m;
    const interactive = m === 'room';
    spots.inert = !interactive;
    if (!interactive) spots.setAttribute('aria-hidden', 'true'); else spots.removeAttribute('aria-hidden');
  }
  function zoomTo(i) {
    const s = def && def.boxes && def.boxes[i];
    zoomIdx = i;
    if (s) {
      const p = screenPoint(s);
      cam.style.transformOrigin = p.x + 'px ' + p.y + 'px';
    }
    // force the origin to apply before the scale transition starts
    void cam.offsetWidth;
    root.classList.add('zoomed');
    return wait(reduce ? 0 : 680);
  }
  function zoomOut() {
    root.classList.remove('zoomed');
    zoomIdx = -1;
    return wait(reduce ? 0 : 680);
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function shake(i) {
    const b = boxEls[i];
    if (!b) return;
    b.classList.remove('shake');
    void b.offsetWidth;
    b.classList.add('shake');
    setTimeout(() => b.classList.remove('shake'), 520);
  }

  // ---------- flying prizes ----------
  function flyer(cls) {
    const f = el('div', 'flyer ' + cls, stage);
    return f;
  }
  async function fly(fromIdx, toIdx) {
    if (!def || !def.boxes) return;
    const a = def.boxes[fromIdx];
    const b = def.boxes[toIdx];
    if (!a || !b) return;
    await flyPath(a, b, 'prize', 900);
    burst(b, 18, [255, 214, 120]);
  }
  async function flyToDoor(fromIdx) {
    if (!def || !def.boxes) return;
    const a = def.boxes[fromIdx];
    await flyPath(a, def.crest, 'fragment', 1250);
    burst(def.crest, 34, [140, 255, 236]);
  }
  function flyPath(a, b, cls, ms) {
    const f = flyer(cls);
    const lift = Math.min(18, Math.abs(a.y - b.y) * 0.5 + 10);
    const frames = [];
    for (let k = 0; k <= 12; k++) {
      const p = k / 12;
      const e = easeInOut(p);
      const x = a.x + (b.x - a.x) * e;
      const y = a.y + (b.y - a.y) * e - Math.sin(p * Math.PI) * lift;
      frames.push({ left: x + '%', top: y + '%', transform: 'translate(-50%,-50%) rotate(' + (p * 540) + 'deg) scale(' + (1 + Math.sin(p * Math.PI) * 0.35) + ')' });
    }
    const anim = f.animate(frames, { duration: reduce ? 1 : ms, easing: 'linear', fill: 'forwards' });
    const trail = setInterval(() => {
      const r = f.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      if (!sr.width) return;
      burst({ x: ((r.left + r.width / 2 - sr.left) / sr.width) * 100, y: ((r.top + r.height / 2 - sr.top) / sr.height) * 100 }, 2, cls === 'fragment' ? [140, 255, 236] : [255, 214, 120], 0.4);
    }, 45);
    return anim.finished.catch(() => {}).then(() => { clearInterval(trail); f.remove(); });
  }
  async function openDoor() {
    if (!doorEl) return;
    doorEl.classList.add('opening');
    burst(def.door, 40, [255, 220, 140]);
    await wait(reduce ? 0 : 1000);
    doorEl.classList.remove('opening');
  }

  // ---------- particles ----------
  function seedDust() {
    dust.length = 0;
    const n = reduce ? 18 : 64;
    for (let i = 0; i < n; i++) {
      dust.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 1.9, v: 0.004 + Math.random() * 0.012, ph: Math.random() * 6.28, cyan: Math.random() < 0.18 });
    }
  }
  function burst(p, n, c, speed = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.04 + Math.random() * 0.12) * speed;
      bursts.push({ x: p.x / 100, y: p.y / 100, vx: Math.cos(a) * v, vy: Math.sin(a) * v * AR - 0.03, life: 0, max: 0.6 + Math.random() * 0.7, c, s: 1 + Math.random() * 2 });
    }
  }

  function glow(x, y, r, c, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + c + ',' + a + ')');
    g.addColorStop(0.35, 'rgba(' + c + ',' + a * 0.45 + ')');
    g.addColorStop(1, 'rgba(' + c + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function diamond(x, y, s, rot, fill, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.4);
    ctx.lineTo(s * 0.8, 0);
    ctx.lineTo(0, s * 1.4);
    ctx.lineTo(-s * 0.8, 0);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.15);
    ctx.strokeStyle = 'rgba(255,250,220,0.9)';
    ctx.stroke();
    ctx.restore();
  }

  let last = performance.now();
  const nowS = () => performance.now() / 1000;
  function draw(now) {
    requestAnimationFrame(draw);
    try { drawFrame(now); } catch (e) { /* never let one bad frame stop the room */ }
  }
  function drawFrame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const W = geo.w;
    const H = geo.h;
    // smooth parallax: pointer target + gentle idle breathing
    const breatheX = reduce ? 0 : Math.sin(t * 0.23) * 0.0035;
    const breatheY = reduce ? 0 : Math.cos(t * 0.19) * 0.0025;
    const maxX = geo.portrait ? 0.08 : 0.012;
    const tx = clamp(par.tx + par.dragX + breatheX, -maxX, maxX) * W;
    const ty = clamp(par.ty + par.dragY + breatheY, -0.009, 0.009) * H;
    par.x += (tx - par.x) * Math.min(1, dt * 3.2);
    par.y += (ty - par.y) * Math.min(1, dt * 3.2);
    const breatheS = reduce ? 1 : 1 + Math.sin(t * 0.31) * 0.004;
    stage.style.transform = 'translate3d(' + par.x.toFixed(2) + 'px,' + par.y.toFixed(2) + 'px,0) scale(' + breatheS.toFixed(4) + ')';

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    if (def) {
      // lamps
      (def.lamps || []).forEach((l, i) => {
        const p = P(l);
        const flick = 0.82 + Math.sin(t * 2.1 + i * 1.7) * 0.1 + Math.sin(t * 9.3 + i) * 0.04;
        glow(p.x, p.y, (l.r / 100) * W * (0.95 + flick * 0.1), l.c.join(','), 0.34 * flick);
        glow(p.x, p.y, (l.r / 100) * W * 0.32, '255,236,190', 0.32 * flick);
      });
      // the lit box breathes a soft magic light
      if (def.boxes && key !== 'prologue' && root.dataset.mode !== 'title') {
        def.boxes.forEach((s, i) => {
          const st = states[i];
          if (st !== 'active' && st !== 'solved') return;
          const p = P(s);
          const c = st === 'active' ? (def.glow || [255, 200, 120]).join(',') : '255,214,120';
          const a = st === 'active' ? 0.16 + Math.sin(t * 2.4) * 0.07 : 0.1;
          glow(p.x, p.y, (s.w / 100) * W * 0.75, c, a);
          if (st === 'active' && !reduce && Math.random() < dt * 9) {
            bursts.push({ x: (s.x + (Math.random() - 0.5) * s.w * 0.8) / 100, y: (s.y + s.h * 0.3) / 100, vx: (Math.random() - 0.5) * 0.01, vy: -0.05 - Math.random() * 0.05, life: 0, max: 1.4 + Math.random(), c: def.glow || [255, 200, 120], s: 1 + Math.random() * 1.6 });
          }
        });
        if (doorOpen && def.door) {
          const p = P(def.door);
          glow(p.x, p.y, (def.door.w / 100) * W * 1.1, '255,214,140', 0.22 + Math.sin(t * 1.8) * 0.06);
          const c = P(def.crest);
          glow(c.x, c.y, W * 0.05, '140,255,236', 0.5 + Math.sin(t * 2.6) * 0.15);
        }
      }
      if (pro) drawPrologue(t, W, H);
    }
    // dust
    dust.forEach((d) => {
      d.y -= d.v * dt;
      d.x += Math.sin(t * 0.6 + d.ph) * 0.0006;
      if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); }
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + d.ph));
      const r = d.s * (W / 1280);
      ctx.fillStyle = d.cyan ? 'rgba(140,255,236,' + 0.55 * tw + ')' : 'rgba(255,214,140,' + 0.6 * tw + ')';
      ctx.beginPath();
      ctx.arc(d.x * W, d.y * H, r, 0, 6.283);
      ctx.fill();
      if (d.s > 1.9) glow(d.x * W, d.y * H, r * 5, d.cyan ? '140,255,236' : '255,214,140', 0.12 * tw);
    });
    // bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life += dt;
      if (b.life > b.max) { bursts.splice(i, 1); continue; }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.985;
      b.vy *= 0.985;
      const a = 1 - b.life / b.max;
      const r = b.s * (W / 1280);
      glow(b.x * W, b.y * H, r * 4, b.c.join(','), 0.5 * a);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- prologue effects ----------
  function prologueStage(stageName) {
    if (key !== 'prologue') setScene('prologue');
    const t = performance.now() / 1000;
    if (!pro) pro = { stage: stageName, t0: t, shards: [] };
    pro.stage = stageName;
    pro.t0 = t;
    if (stageName === 'scatter') {
      const ring = SCENES.prologue.ring;
      pro.shards = [];
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI * 2) / 10;
        const sx = ring.x + Math.cos(a) * ring.rx;
        const sy = ring.y + Math.sin(a) * ring.ry;
        const dist = 15 + Math.random() * 14;
        let ex = sx + Math.cos(a) * dist;
        let ey = sy + Math.sin(a) * dist * AR * 0.9;
        ex = clamp(ex, 10, 90);
        ey = clamp(ey, 8, 74);
        pro.shards.push({ sx, sy, ex, ey, rot: Math.random() * 6, spin: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3), ph: Math.random() * 6 });
      }
      pro.cracks = [];
      for (let k = 0; k < 7; k++) {
        const a = Math.random() * Math.PI * 2;
        const pts = [[0, 0]];
        let x = 0;
        let y = 0;
        for (let j = 0; j < 5; j++) { x += Math.cos(a + (Math.random() - 0.5) * 0.9) * 1.6; y += Math.sin(a + (Math.random() - 0.5) * 0.9) * 2.6; pts.push([x, y]); }
        pro.cracks.push(pts);
      }
    }
    if (stageName === 'wake') burst(SCENES.prologue.pip, 30, [140, 255, 236]);
  }
  function endPrologue() { pro = null; }
  function drawPrologue(t, W, H) {
    const S = SCENES.prologue;
    const s = Math.max(0, t - pro.t0);
    const hp = P(S.heart);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
    if (pro.stage === 'heart') {
      glow(hp.x, hp.y, W * (0.1 + pulse * 0.03), '120,255,236', 0.45 + pulse * 0.25);
      glow(hp.x, hp.y, W * 0.035, '230,255,250', 0.5 + pulse * 0.3);
      return;
    }
    // after the crack: a dimmer, flickering heart
    glow(hp.x, hp.y, W * 0.07, '120,255,236', 0.18 + pulse * 0.1);
    if (pro.stage === 'scatter' || pro.stage === 'wake') {
      const sc = pro.stage === 'scatter' ? s : 99;
      if (sc < 0.7) {
        const a = 1 - sc / 0.7;
        glow(hp.x, hp.y, W * (0.25 + sc * 0.9), '255,236,170', 0.95 * a);
      }
      if (sc < 1.4 && pro.cracks) {
        const grow = clamp(sc / 0.25, 0, 1);
        const a = 1 - clamp((sc - 0.5) / 0.9, 0, 1);
        ctx.strokeStyle = 'rgba(255,220,120,' + a + ')';
        ctx.lineWidth = Math.max(1.5, W * 0.0022);
        ctx.shadowColor = 'rgba(255,200,90,' + a + ')';
        ctx.shadowBlur = 12;
        pro.cracks.forEach((pts) => {
          ctx.beginPath();
          const n = Math.max(1, Math.round(grow * (pts.length - 1)));
          for (let j = 0; j <= n; j++) {
            const x = hp.x + (pts[j][0] / 100) * W;
            const y = hp.y + (pts[j][1] / 100) * H;
            if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
        ctx.shadowBlur = 0;
      }
      if (sc < 1.2) {
        const p = easeOut(clamp(sc / 1.2, 0, 1));
        ctx.strokeStyle = 'rgba(255,226,150,' + (1 - p) * 0.85 + ')';
        ctx.lineWidth = W * 0.006 * (1 - p) + 1;
        ctx.beginPath();
        ctx.ellipse(hp.x, hp.y, W * 0.6 * p, W * 0.6 * p * 0.62, 0, 0, 6.283);
        ctx.stroke();
      }
      (pro.shards || []).forEach((sh, k) => {
        const p = easeOut(clamp((sc - 0.08 - k * 0.025) / 1.3, 0, 1));
        const x = ((sh.sx + (sh.ex - sh.sx) * p) / 100) * W;
        const y = ((sh.sy + (sh.ey - sh.sy) * p) / 100) * H + Math.sin(t * 1.6 + sh.ph) * H * 0.008 * p;
        const size = W * 0.009;
        glow(x, y, size * 6, '255,206,110', 0.55);
        ctx.globalCompositeOperation = 'source-over';
        diamond(x, y, size, sh.rot + t * sh.spin * (1 - p * 0.8), '#ffd36a', 0.95);
        ctx.globalCompositeOperation = 'lighter';
        if (p < 1 && Math.random() < 0.5) bursts.push({ x: x / W, y: y / H, vx: 0, vy: 0.01, life: 0, max: 0.5, c: [255, 206, 110], s: 1.4 });
      });
    }
    if (pro.stage === 'wake') {
      const pp = P(S.pip);
      const a = clamp(s / 0.5, 0, 1);
      glow(pp.x, pp.y, W * (0.07 + 0.012 * Math.sin(t * 4)), '140,255,236', 0.5 * a);
      if (s < 1.6) {
        const p = easeOut(s / 1.6);
        ctx.strokeStyle = 'rgba(160,255,240,' + (1 - p) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, W * 0.12 * p, 0, 6.283);
        ctx.stroke();
      }
      for (let k = 0; k < 8; k++) {
        const ang = t * 1.4 + (k * Math.PI) / 4;
        const rr = W * 0.05;
        glow(pp.x + Math.cos(ang) * rr, pp.y + Math.sin(ang) * rr * 0.7, W * 0.008, '200,255,246', 0.8 * a);
      }
      const ca = clamp(s / 0.6, 0, 1) * (1 - clamp((s - 3.2) / 0.8, 0, 1));
      if (ca > 0) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = 'italic ' + Math.round(W * 0.016) + 'px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(214,255,248,' + ca + ')';
        ctx.shadowColor = 'rgba(60,240,210,' + ca + ')';
        ctx.shadowBlur = 14;
        ctx.fillText('✦ Pip wakes up! ✦', pp.x, pp.y - H * 0.14 - s * 4);
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'lighter';
      }
    }
  }

  // ---------- input: pointer parallax + drag to look around ----------
  let drag = null;
  let dragged = false;
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      par.tx = -((e.clientX / innerWidth) - 0.5) * 0.018;
      par.ty = -((e.clientY / innerHeight) - 0.5) * 0.012;
    }
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) dragged = true;
      par.dragX = clamp(drag.px + dx / geo.w, geo.portrait ? -0.08 : -0.03, geo.portrait ? 0.08 : 0.03);
      par.dragY = clamp(drag.py + dy / geo.h, -0.01, 0.01);
    }
  });
  root.addEventListener('pointerdown', (e) => {
    dragged = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, px: par.dragX, py: par.dragY };
  });
  const endDrag = () => {
    drag = null;
    setTimeout(() => { dragged = false; }, 0);
    if (!geo.portrait) { par.dragX *= 0.4; par.dragY *= 0.4; }
  };
  root.addEventListener('pointerup', endDrag);
  root.addEventListener('pointercancel', endDrag);
  root.addEventListener('pointerleave', () => { par.tx = 0; par.ty = 0; });

  addEventListener('resize', () => { layout(); if (zoomIdx >= 0 && def.boxes) { const p = screenPoint(def.boxes[zoomIdx]); cam.style.transformOrigin = p.x + 'px ' + p.y + 'px'; } });
  layout();
  seedDust();
  setMode('room');
  requestAnimationFrame(draw);

  return {
    root,
    setScene,
    update,
    setMode,
    zoomTo,
    zoomOut,
    shake,
    fly,
    flyToDoor,
    openDoor,
    prologueStage,
    endPrologue,
    get ready() { return ready; },
    // debug: where each hotspot centre is on screen
    debugSpots() {
      if (!def || !def.boxes) return null;
      const r = (b) => { const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width, h: q.height }; };
      return { boxes: boxEls.map(r), door: doorEl && r(doorEl), pip: pipEl && r(pipEl), stage: { ...geo } };
    },
  };
}
