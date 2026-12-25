import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- constants & helpers ----------
const CELL = 80, N = 10, HALF = CELL * N / 2;          // roads on x,z = k*80, blocks between them
const LIMIT = HALF + CELL - 4;
const NEON = [0xff2d95, 0x2de2ff, 0xffb02d, 0x9d4dff, 0x3dff9a];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angLerp = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const $ = id => document.getElementById(id);
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
const coarse = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1 : 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x2a0f4a, 0.0042);
const camera = new THREE.PerspectiveCamera(65, 1, 0.5, 1200);
scene.add(new THREE.HemisphereLight(0x9a8cff, 0x2a1440, 1.1));
const moon = new THREE.DirectionalLight(0xff9ad5, 0.7);
moon.position.set(-1, 2, -1.5);
scene.add(moon);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.75, 0.7, 0.72);
composer.addPass(bloom);
composer.addPass(new OutputPass());
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

function canvasTex(size, draw, h = size) {
  const c = document.createElement('canvas'); c.width = size; c.height = h;
  draw(c.getContext('2d'), size, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

// ---------- sky: gradient, stars, striped sun ----------
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(1000, 32, 16),
  new THREE.MeshBasicMaterial({
    side: THREE.BackSide, fog: false,
    map: canvasTex(2048, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#05021a'); gr.addColorStop(.38, '#1a0a4a'); gr.addColorStop(.49, '#c2267a'); gr.addColorStop(.5, '#ff7a3d'); gr.addColorStop(.52, '#2a0f4a'); gr.addColorStop(1, '#2a0f4a');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h * .42, 1.6, 1.6); }
      const sx = w * .25, sy = h * .47, sr = h * .1;
      const sg = g.createLinearGradient(0, sy - sr, 0, sy + sr);
      sg.addColorStop(0, '#fff3a0'); sg.addColorStop(.5, '#ff8a3d'); sg.addColorStop(1, '#ff2d95');
      g.save(); g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.clip();
      g.fillStyle = sg; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
      g.fillStyle = '#1a0a4a';
      for (let i = 0; i < 6; i++) g.fillRect(sx - sr, sy + i * sr * .17, sr * 2, 2 + i * 1.6);
      g.restore();
    }, 1024),
  }));
scene.add(sky);

// ---------- ground ----------
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry((N + 2) * CELL, (N + 2) * CELL),
  new THREE.MeshStandardMaterial({
    roughness: .55, metalness: .35,
    map: canvasTex(1024, (g, S) => {
      const s = S / CELL;
      g.fillStyle = '#17142a'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * .06})`; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
      for (const [x, y] of [[11, 11], [69, 11], [11, 69], [69, 69]]) {   // lamp light pools
        const r = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, 16 * s);
        r.addColorStop(0, 'rgba(255,120,220,.45)'); r.addColorStop(1, 'rgba(255,120,220,0)');
        g.fillStyle = r; g.fillRect(0, 0, S, S);
      }
      g.fillStyle = '#ffc93d';                                             // centre dashes (roads sit on tile edges)
      for (let t = 14; t < CELL - 14; t += 8) {
        g.fillRect(0, t * s, .22 * s, 4 * s); g.fillRect(S - .22 * s, t * s, .22 * s, 4 * s);
        g.fillRect(t * s, 0, 4 * s, .22 * s); g.fillRect(t * s, S - .22 * s, 4 * s, .22 * s);
      }
      g.fillStyle = 'rgba(255,255,255,.75)';                               // crosswalks
      for (let o = 1; o < 10; o += 2) for (const e of [o, CELL - o - 1]) {
        g.fillRect(e * s, 10.5 * s, 1 * s, 3 * s); g.fillRect(e * s, (CELL - 13.5) * s, 1 * s, 3 * s);
        g.fillRect(10.5 * s, e * s, 3 * s, 1 * s); g.fillRect((CELL - 13.5) * s, e * s, 3 * s, 1 * s);
      }
    }),
  }));
ground.material.map.repeat.set(N + 2, N + 2);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// ---------- city ----------
const blocks = new Map();                       // "k,l" -> [{x0,x1,z0,z1}]
const addBox = (k, l, x, z, hw, hd) => {
  const key = k + ',' + l;
  if (!blocks.has(key)) blocks.set(key, []);
  blocks.get(key).push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd });
};
// Pushes circle (p, r) out of the buildings of its block. Returns hit normal or null.
// Roads are 20 wide, so any r < 10 only ever touches the block of its own cell.
function collide(p, r, map = blocks) {
  const list = map.get(Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL));
  if (!list) return null;
  let hit = null;
  for (const b of list) {
    const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1);
    let dx = p.x - cx, dz = p.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); dx /= d; dz /= d; p.x = cx + dx * r; p.z = cz + dz * r; }
    else {                                      // centre is inside: leave by the nearest face
      const a = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = Math.min(...a);
      dx = dz = 0;
      if (m === a[0]) { dx = -1; p.x = b.x0 - r; } else if (m === a[1]) { dx = 1; p.x = b.x1 + r; }
      else if (m === a[2]) { dz = -1; p.z = b.z0 - r; } else { dz = 1; p.z = b.z1 + r; }
    }
    hit = { x: dx, z: dz };
  }
  return hit;
}

const winTex = () => canvasTex(256, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    if (Math.random() < .42) { g.fillStyle = `rgba(255,255,255,${rand(.35, 1)})`; g.fillRect(x * 32 + 6, y * 32 + 7, 20, 18); }
  }
});
const sideMats = NEON.concat([0xfff1c9, 0xfff1c9]).map(c => new THREE.MeshStandardMaterial({
  color: 0x3a3658, roughness: .6, metalness: .15, emissive: c, emissiveMap: winTex(), emissiveIntensity: .9,
}));
const roofMat = new THREE.MeshStandardMaterial({ color: 0x100e1c, roughness: .9 });
const unit = new THREE.BoxGeometry(1, 1, 1);

// Buildings are merged into one mesh per wall material and all trim into one instanced mesh,
// so the whole city costs a handful of draw calls instead of a couple of thousand.
const cityGeo = sideMats.map(() => []), trim = [];
function building(k, l, x, z, w, d, h) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv, ou = Math.random(), ov = Math.random();
  for (let i = 0; i < uv.count; i++) {
    if (i >= 8 && i < 16) uv.setXY(i, .01, .01);          // roof and floor sample an unlit texel
    else uv.setXY(i, uv.getX(i) * Math.round(w / 2.4) / 8 + ou, uv.getY(i) * Math.round(h / 3.2) / 8 + ov);
  }
  cityGeo[Math.random() * cityGeo.length | 0].push(geo.translate(x, h / 2, z));
  addBox(k, l, x, z, w / 2, d / 2);
  if (Math.random() < .55) trim.push([x, rand(4, h * .9), z, w + .5, .5, d + .5, pick(NEON)]);   // neon band
  if (h > 55) trim.push([x, h + 7, z, .4, 14, .4, 0x100e1c], [x, h + 14, z, 1, 1, 1, NEON[0]]);  // antenna + beacon
}
function finishCity() {
  cityGeo.forEach((g, i) => g.length && scene.add(new THREE.Mesh(mergeGeometries(g), sideMats[i])));
  const im = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial(), trim.length), M = new THREE.Matrix4(), col = new THREE.Color();
  trim.forEach(([x, y, z, sx, sy, sz, c], i) => { im.setMatrixAt(i, M.makeScale(sx, sy, sz).setPosition(x, y, z)); im.setColorAt(i, col.setHex(c)); });
  scene.add(im);
}

const slabGeo = new THREE.BoxGeometry(64, .16, 64);
const slabs = new THREE.InstancedMesh(slabGeo, new THREE.MeshStandardMaterial({ color: 0x2b2740, roughness: .8 }), (N + 2) ** 2);
const lampPole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .16, 7, 6), roofMat, (N + 2) ** 2 * 4);
const lampBulb = new THREE.InstancedMesh(new THREE.SphereGeometry(.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9ae6 }), (N + 2) ** 2 * 4);
scene.add(slabs, lampPole, lampBulb);
const trunkGeo = new THREE.CylinderGeometry(.3, .4, 3, 6), leafGeo = new THREE.ConeGeometry(2.2, 6, 7);
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2a4a }), leafMat = new THREE.MeshStandardMaterial({ color: 0x0f5a4a, emissive: 0x0a8a6a, emissiveIntensity: .35, flatShading: true });
{
  const M = new THREE.Matrix4(); let si = 0, li = 0;
  for (let k = -N / 2 - 1; k <= N / 2; k++) for (let l = -N / 2 - 1; l <= N / 2; l++) {
    const cx = k * CELL + 40, cz = l * CELL + 40;
    slabs.setMatrixAt(si++, M.makeTranslation(cx, .08, cz));
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      lampPole.setMatrixAt(li, M.makeTranslation(cx + sx * 31, 3.5, cz + sz * 31));
      lampBulb.setMatrixAt(li++, M.makeTranslation(cx + sx * 31, 7.2, cz + sz * 31));
    }
    const edge = k < -N / 2 || k >= N / 2 || l < -N / 2 || l >= N / 2;
    const r = Math.random();
    if (edge) building(k, l, cx, cz, 60, 60, rand(90, 170));           // skyline wall around the map
    else if (r < .14) {                                                 // park
      const lawn = new THREE.Mesh(unit, leafMat); lawn.scale.set(56, .1, 56); lawn.position.set(cx, .2, cz); scene.add(lawn);
      for (let i = 0; i < 9; i++) {
        const x = cx + rand(-24, 24), z = cz + rand(-24, 24);
        const t = new THREE.Mesh(trunkGeo, trunkMat); t.position.set(x, 1.5, z);
        const f = new THREE.Mesh(leafGeo, leafMat); f.position.set(x, 5.5, z);
        scene.add(t, f); addBox(k, l, x, z, .5, .5);
      }
    } else if (r < .4) building(k, l, cx, cz, 48, 48, rand(40, 110));
    else for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
      if (Math.random() < .88) building(k, l, cx + sx * 15, cz + sz * 15, 24, 24, rand(12, 80));
  }
  finishCity();
}

// ---------- stunt ramps (tent shaped, usable from both directions) ----------
const ramps = new Map();
const RAMP_L = 8, RAMP_W = 3.2, RAMP_H = 2.2;
{
  const sh = new THREE.Shape([new THREE.Vector2(-RAMP_L, 0), new THREE.Vector2(0, RAMP_H), new THREE.Vector2(RAMP_L, 0)]);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: RAMP_W * 2, bevelEnabled: false }).translate(0, 0, -RAMP_W);
  const mat = new THREE.MeshStandardMaterial({ color: 0x2a1f4a, emissive: 0xff2d95, emissiveIntensity: .18, roughness: .5 });
  const edge = new THREE.EdgesGeometry(geo), edgeMat = new THREE.LineBasicMaterial({ color: 0xff2d95 });
  for (let i = 0; i < 60 && ramps.size < 12; i++) {
    const a = Math.floor(rand(-N / 2 + 1, N / 2)) * CELL, b = Math.floor(rand(-N / 2, N / 2)) * CELL + 40, alongZ = Math.random() < .5;
    const x = alongZ ? a : b, z = alongZ ? b : a, key = Math.round(x / 40) + ',' + Math.round(z / 40);
    if (ramps.has(key) || Math.hypot(x, z - 20) < 70) continue;
    ramps.set(key, { x, z, alongZ });
    const m = new THREE.Mesh(geo, mat); m.add(new THREE.LineSegments(edge, edgeMat));
    m.position.set(x, 0, z); if (alongZ) m.rotation.y = Math.PI / 2;
    scene.add(m);
  }
}
// ponytail: side hits pop the car onto the ramp instead of blocking; add side walls if it feels cheap
function groundH(p, map = ramps) {
  const r = map.get(Math.round(p.x / 40) + ',' + Math.round(p.z / 40));
  if (!r) return 0;
  const u = r.alongZ ? p.z - r.z : p.x - r.x, w = r.alongZ ? p.x - r.x : p.z - r.z;
  return Math.abs(w) > RAMP_W || Math.abs(u) > RAMP_L ? 0 : RAMP_H * (1 - Math.abs(u) / RAMP_L);
}

const SKIDS = 900;
const skids = new THREE.InstancedMesh(new THREE.PlaneGeometry(.3, 1.2).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x030206, transparent: true, opacity: .55, depthWrite: false }), SKIDS);
skids.frustumCulled = false; skids.count = 0; scene.add(skids);
let skidI = 0;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
function dropSkid(c) {
  _q.setFromAxisAngle(_up, c.h);
  for (const sx of [-1, 1]) {
    _v.set(c.pos.x + Math.cos(c.h) * sx - Math.sin(c.h) * 1.4, .03, c.pos.z - Math.sin(c.h) * sx - Math.cos(c.h) * 1.4);
    skids.setMatrixAt(skidI++ % SKIDS, _m.compose(_v, _q, _one));
  }
  skids.count = Math.min(skidI, SKIDS); skids.instanceMatrix.needsUpdate = true;
}

// ---------- cars ----------
const G = {
  body: new THREE.BoxGeometry(2, .7, 4.4), cab: new THREE.BoxGeometry(1.7, .62, 2.2),
  wheel: new THREE.CylinderGeometry(.42, .42, .32, 12).rotateZ(Math.PI / 2),
  lamp: new THREE.BoxGeometry(.5, .18, .1), glow: new THREE.PlaneGeometry(2.8, 5.2).rotateX(-Math.PI / 2),
};
G.flame = new THREE.ConeGeometry(.22, 1.6, 8).rotateX(-Math.PI / 2).translate(0, 0, -.8);
const flameMat = new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a0a18, metalness: .9, roughness: .15 });
const tyreMat = new THREE.MeshStandardMaterial({ color: 0x08080c, roughness: .9 });
const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), tailMat = new THREE.MeshBasicMaterial({ color: 0xff1030 });
const glowTex = canvasTex(64, (g) => {
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
const cars = [];
const TYPES = [{ s: [1, 1, 1], acc: 1 }, { s: [1, 1, 1], acc: 1 }, { s: [1.02, .84, 1.08], acc: 1.3 }, { s: [1.12, 1.5, 1.12], acc: .72 }];   // sedan x2, sports, van
function makeCar(x, z, h, mode, cop = false) {
  const g = new THREE.Group(), color = cop ? 0x4466ff : pick(NEON), type = cop ? { s: [1, 1, 1], acc: 1.12 } : pick(TYPES);
  g.rotation.order = 'YXZ';
  const body = new THREE.Mesh(G.body, new THREE.MeshStandardMaterial({ color: cop ? 0xe8e8f0 : new THREE.Color(color).multiplyScalar(.55), metalness: .7, roughness: .25 }));
  body.position.y = .78;
  const cab = new THREE.Mesh(G.cab, glassMat); cab.position.set(0, 1.42, -.25);
  const wheels = [];
  body.scale.set(...type.s); cab.scale.set(type.s[0], type.s[1] ** 2, type.s[2]); body.position.y = .43 + .35 * type.s[1]; cab.position.y = body.position.y + .35 * type.s[1] + .3 * type.s[1] ** 2;
  const flame = new THREE.Mesh(G.flame, flameMat); flame.position.set(0, .6, -2.3); flame.visible = false;
  g.add(body, cab, flame);
  for (const sx of [-1, 1]) {
    for (const sz of [-1.4, 1.4]) { const w = new THREE.Mesh(G.wheel, tyreMat); w.position.set(sx, .42, sz); w.rotation.order = 'YXZ'; w.userData.front = sz > 0; g.add(w); wheels.push(w); }
    const hl = new THREE.Mesh(G.lamp, headMat); hl.position.set(sx * .65, .85, 2.21);
    const tl = new THREE.Mesh(G.lamp, tailMat); tl.position.set(sx * .65, .85, -2.21);
    g.add(hl, tl);
  }
  const glow = new THREE.Mesh(G.glow, new THREE.MeshBasicMaterial({ color, map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.y = .2; g.add(glow);
  let bar = null;
  if (cop) {
    bar = [0xff1030, 0x2060ff].map((col, i) => { const m = new THREE.Mesh(G.lamp, new THREE.MeshBasicMaterial({ color: col })); m.scale.set(1.5, 1.4, 3); m.position.set(i ? .45 : -.45, 1.82, -.25); g.add(m); return m; });
  }
  scene.add(g);
  const c = { mesh: g, pos: new THREE.Vector3(x, 0, z), h, vx: 0, vz: 0, mode, ai: null, bar, cop: null, vy: 0, acc: type.acc, flame, skidD: 0, wheels, fPrev: 0, hp: 100 };
  cars.push(c);
  return c;
}

// AI: follows road centre lines (offset to the right lane), picks a new direction at every intersection.
function aiInit(c, cx, cz, dx, dz) {
  c.mode = 'ai';
  c.ai = { cx, cz, dx, dz, speed: 0, cruise: rand(9, 15), stuck: 0, stun: 0 };
  c.h = Math.atan2(dx, dz);
}
function aiStep(c, dt) {
  const a = c.ai;
  if (a.stun > 0) { a.stun -= dt; return; }
  const rx = -a.dz, rz = a.dx;
  let blocked = false;
  if (a.stuck < 4) {
    const test = (q) => {
      const ex = q.x - c.pos.x, ez = q.z - c.pos.z, along = ex * a.dx + ez * a.dz;
      if (along > .5 && along < 11 && Math.abs(ex * rx + ez * rz) < 2.6) blocked = true;
    };
    for (const o of cars) if (o !== c) test(o.pos);
    if (!player.car) test(player.pos);
  }
  a.stuck = blocked ? a.stuck + dt : a.stuck >= 4 ? (a.stuck > 6 ? 0 : a.stuck + dt) : 0;  // ponytail: gridlock breaker = ignore blockers for 2s
  a.speed += ((blocked ? 0 : a.cruise) - a.speed) * Math.min(1, 3 * dt);
  const before = a.dx ? a.cx : a.cz, s = before + (a.dx + a.dz) * a.speed * dt;
  const node = (a.dx + a.dz) > 0 ? Math.ceil(before / CELL - 1e-6) * CELL : Math.floor(before / CELL + 1e-6) * CELL;
  if ((s - node) * (before - node) <= 0 && before !== node) {             // crossed an intersection
    if (a.dx) a.cx = node; else a.cz = node;
    const opts = [[a.dx, a.dz], [a.dx, a.dz], [a.dz, -a.dx], [-a.dz, a.dx]]
      .filter(([x, z]) => Math.abs(a.cx + x * CELL) <= HALF && Math.abs(a.cz + z * CELL) <= HALF);
    [a.dx, a.dz] = opts.length ? pick(opts) : [-a.dx, -a.dz];
    a.cx += a.dx * .01; a.cz += a.dz * .01;
  } else if (a.dx) a.cx = s; else a.cz = s;
  const k = 1 - Math.exp(-5 * dt);
  c.pos.x += (a.cx - a.dz * 4.6 - c.pos.x) * k;
  c.pos.z += (a.cz + a.dx * 4.6 - c.pos.z) * k;
  c.h = angLerp(c.h, Math.atan2(a.dx, a.dz), k);
}

// ---------- people ----------
const pedGeo = { torso: new THREE.BoxGeometry(.5, .75, .3), head: new THREE.BoxGeometry(.3, .3, .3), leg: new THREE.BoxGeometry(.2, .7, .22).translate(0, -.35, 0) };
function makePed(color) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .25 });
  const torso = new THREE.Mesh(pedGeo.torso, mat); torso.position.y = 1.1;
  const head = new THREE.Mesh(pedGeo.head, new THREE.MeshStandardMaterial({ color: 0xe8c9a8 })); head.position.y = 1.65;
  const legs = [-.14, .14].map(x => { const m = new THREE.Mesh(pedGeo.leg, tyreMat); m.position.set(x, .72, 0); return m; });
  g.add(torso, head, ...legs); g.userData.legs = legs;
  scene.add(g);
  return g;
}
const walkAnim = (mesh, t, moving) => mesh.userData.legs.forEach((l, i) => l.rotation.x = moving ? Math.sin(t * 10 + i * Math.PI) * .7 : 0);
// Position + heading on the sidewalk loop around block centre (cx,cz).
function perim(cx, cz, t) {
  const L = 63, P = 4 * L; t = ((t % P) + P) % P;
  const s = Math.floor(t / L), u = t % L - L / 2, h = L / 2;
  return s === 0 ? [cx + u, cz - h, Math.PI / 2] : s === 1 ? [cx + h, cz + u, 0] : s === 2 ? [cx - u, cz + h, -Math.PI / 2] : [cx - h, cz - u, Math.PI];
}
const peds = [];
for (let i = 0; i < 70; i++) {
  // ponytail: pedestrians only loop their own block and never cross streets; add crossing when it looks empty
  peds.push({ mesh: makePed(pick(NEON)), cx: (Math.floor(rand(-N / 2, N / 2))) * CELL + 40, cz: (Math.floor(rand(-N / 2, N / 2))) * CELL + 40, t: rand(0, 252), v: rand(1.2, 2.2) * pick([-1, 1]), down: 0 });
}

// ---------- player ----------
const player = { pos: new THREE.Vector3(6, 0, 30), h: 0, car: null, mesh: makePed(0xffffff), cash: +(localStorage.neonCash || 0) };
const headlight = new THREE.SpotLight(0xfff0d0, 900, 90, .5, .6, 1.6);
headlight.position.set(0, 1.2, 1.5); headlight.target.position.set(0, 0, 20);
const startCar = makeCar(4.6, 20, 0, 'parked');
for (let i = 0; i < 34; i++) {
  const onX = Math.random() < .5, road = Math.floor(rand(-N / 2, N / 2 + 1)) * CELL, along = rand(-HALF + 20, HALF - 20), dir = pick([-1, 1]);
  const c = makeCar(0, 0, 0, 'ai');
  if (onX) aiInit(c, along, road, dir, 0); else aiInit(c, road, along, 0, dir);
  c.pos.set(c.ai.cx - c.ai.dz * 4.6, 0, c.ai.cz + c.ai.dx * 4.6);
}
for (let i = 0; i < 14; i++) {                                           // parked along the kerb
  const road = Math.floor(rand(-N / 2, N / 2 + 1)) * CELL, along = Math.floor(rand(-N / 2, N / 2)) * CELL + rand(20, 60);
  Math.random() < .5 ? makeCar(road + 8.4, along, 0, 'parked') : makeCar(along, road - 8.4, Math.PI / 2, 'parked');
}

function enterCar(c) {
  player.car = c; c.mode = 'player'; c.ai = null; c.vx = c.vz = 0;
  player.mesh.visible = false;
  c.mesh.add(headlight, headlight.target);
  cam.offset = 0;
}
function exitCar() {
  drift = 0; $('drift').textContent = ''; screechGain?.gain.setTargetAtTime(0, actx.currentTime, .05);
  const c = player.car; c.mode = 'parked'; c.vx = c.vz = 0;
  c.pos.y = 0; c.mesh.rotation.x = 0; c.flame.visible = false;
  player.pos.set(c.pos.x + Math.cos(c.h) * 2.4, 0, c.pos.z - Math.sin(c.h) * 2.4);
  collide(player.pos, .5);
  player.h = c.h; player.car = null; player.mesh.visible = true;
  cam.free = cam.yaw;
}

// ---------- input: keyboard, gamepad and touch all feed one set of actions ----------
const K = {};
const input = { th: 0, st: 0, hb: false, boost: false };
const touch = { id: null, x0: 0, y0: 0, st: 0, th: 0, hb: false, boost: false };
let padY = false, padStart = false;
function toggleCar() {
  if (!started) return;
  if (player.car) { if (Math.hypot(player.car.vx, player.car.vz) < 6) exitCar(); else toast('slow down first'); return; }
  let best = null, bd = 5;
  for (const c of cars) { const d = c.pos.distanceTo(player.pos); if (d < bd) { bd = d; best = c; } }
  if (best) enterCar(best);
}
function readInput(dt) {
  let th = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) + touch.th;
  let st = (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0) + touch.st;
  let hb = !!K.Space || touch.hb, boost = !!K.ShiftLeft || touch.boost;
  const gp = navigator.getGamepads?.().find(g => g && g.buttons.length > 7);
  if (gp) {
    const dz = v => Math.abs(v) < .15 ? 0 : v;
    st -= dz(gp.axes[0]); th += gp.buttons[7].value - gp.buttons[6].value + (player.car ? 0 : -dz(gp.axes[1]));
    hb ||= gp.buttons[0].pressed; boost ||= gp.buttons[1].pressed || gp.buttons[5].pressed;
    if (gp.buttons[3].pressed && !padY) toggleCar();
    padY = gp.buttons[3].pressed;
    if (gp.buttons[9]?.pressed && !padStart) toggleGarage();
    padStart = !!gp.buttons[9]?.pressed;
    const look = dz(gp.axes[2] || 0) * 2.5 * dt;
    if (look) { if (player.car) { cam.offset -= look; cam.idle = 0; } else cam.free -= look; }
  }
  input.th = clamp(th, -1, 1); input.st = clamp(st, -1, 1); input.hb = hb; input.boost = boost;
}
// ponytail: touch has no camera look; the chase camera follows the car and on foot you steer relative to it
const stick = $('stick');
stick.addEventListener('pointerdown', e => { if (touch.id !== null) return; touch.id = e.pointerId; touch.x0 = e.clientX; touch.y0 = e.clientY; stick.setPointerCapture(e.pointerId); });
stick.addEventListener('pointermove', e => { if (e.pointerId === touch.id) { touch.st = -clamp((e.clientX - touch.x0) / 55, -1, 1); touch.th = clamp((touch.y0 - e.clientY) / 55, -1, 1); } });
for (const ev of ['pointerup', 'pointercancel']) stick.addEventListener(ev, e => { if (e.pointerId === touch.id) { touch.id = null; touch.st = touch.th = 0; } });
for (const [id, key] of [['tb-hb', 'hb'], ['tb-n2', 'boost']]) {
  $(id).addEventListener('pointerdown', () => touch[key] = true);
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(ev, () => touch[key] = false);
}
$('tb-f').addEventListener('pointerdown', toggleCar);
$('tb-g').addEventListener('pointerdown', () => toggleGarage());
$('shop').addEventListener('pointerdown', e => { const n = e.target.closest('[data-buy]')?.dataset.buy; if (n === '0') toggleGarage(); else if (n) shopKey(+n); });   // rows are tappable, so touch and pad players can shop
addEventListener('keydown', e => {
  K[e.code] = true;
  if (e.code === 'KeyF' && !e.repeat) toggleCar();
  if (e.code === 'Tab' && started) { e.preventDefault(); if (!e.repeat) toggleGarage(); }
  if (paused && /^Digit[1-5]$/.test(e.code)) shopKey(+e.code[5]);
  if (e.code === 'KeyM' && !e.repeat) { musicOn = !musicOn; toast(musicOn ? 'RADIO ON' : 'RADIO OFF'); }
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => K[e.code] = false);
addEventListener('blur', () => { for (const k in K) K[k] = false; touch.id = null; touch.st = touch.th = 0; touch.hb = touch.boost = false; });
document.addEventListener('visibilitychange', () => actx?.[document.hidden ? 'suspend' : 'resume']());
const cam = { yaw: Math.PI, pitch: .28, free: Math.PI, offset: 0, idle: 9, shake: 0 };
addEventListener('mousemove', e => {
  if (document.pointerLockElement !== renderer.domElement) return;
  if (player.car) { cam.offset -= e.movementX * .003; cam.idle = 0; } else cam.free -= e.movementX * .003;
  cam.pitch = clamp(cam.pitch + e.movementY * .002, .04, 1.2);
});
renderer.domElement.addEventListener('click', () => renderer.domElement.requestPointerLock?.()?.catch?.(() => {}));

// ---------- audio (all synthesised) ----------
let actx, engOsc, engGain, sirenOsc, sirenGain, rainGain, screechGain, musicGain, noiseBuf, nextNote = 0, mstep = 0, musicOn = true;
function audioInit() {
  actx = new AudioContext();
  engOsc = actx.createOscillator(); engOsc.type = 'sawtooth';
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  engGain = actx.createGain(); engGain.gain.value = 0;
  engOsc.connect(lp).connect(engGain).connect(actx.destination); engOsc.start();
  sirenOsc = actx.createOscillator(); sirenOsc.type = 'square';
  sirenGain = actx.createGain(); sirenGain.gain.value = 0;
  const sl = actx.createBiquadFilter(); sl.type = 'lowpass'; sl.frequency.value = 1400;
  sirenOsc.connect(sl).connect(sirenGain).connect(actx.destination); sirenOsc.start();
  noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ns = actx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
  const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 3;
  screechGain = actx.createGain(); screechGain.gain.value = 0;
  ns.connect(bp).connect(screechGain).connect(actx.destination); ns.start();
  const rs = actx.createBufferSource(); rs.buffer = noiseBuf; rs.loop = true;
  const rl = actx.createBiquadFilter(); rl.type = 'highpass'; rl.frequency.value = 2500;
  rainGain = actx.createGain(); rainGain.gain.value = 0; rs.connect(rl).connect(rainGain).connect(actx.destination); rs.start();
  musicGain = actx.createGain(); musicGain.gain.value = 0; musicGain.connect(actx.destination);
}
function beep(freq, dur = .12, type = 'square', vol = .06, when = 0) {
  if (!actx) return;
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
}
// Radio: a four-chord synth loop scheduled a little ahead of the audio clock.
const CHORDS = [[45, 57, 60, 64], [41, 53, 57, 60], [36, 55, 60, 64], [43, 55, 59, 62]];
const mtof = m => 440 * 2 ** ((m - 69) / 12);
function voice(freq, t, dur, type, vol, cut) {
  const o = actx.createOscillator(), g = actx.createGain(), f = actx.createBiquadFilter();
  o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = cut;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(f).connect(g).connect(musicGain); o.start(t); o.stop(t + dur);
  return o;
}
function hit(t, dur, vol, hp) {
  const n = actx.createBufferSource(), g = actx.createGain(), f = actx.createBiquadFilter();
  n.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  n.connect(f).connect(g).connect(musicGain); n.start(t, Math.random() * .5, dur);
}
function musicTick(inCar) {
  if (!actx) return;
  musicGain.gain.setTargetAtTime(musicOn ? (inCar ? .55 : .12) : 0, actx.currentTime, .3);
  if (nextNote < actx.currentTime - .2) nextNote = actx.currentTime + .05;
  while (nextNote < actx.currentTime + .15) {
    const t = nextNote, s = mstep % 16, ch = CHORDS[(mstep >> 4) % 4];
    if (s % 4 === 0) { const k = voice(140, t, .22, 'sine', .5, 900); k.frequency.exponentialRampToValueAtTime(42, t + .14); }
    if (s % 8 === 4) hit(t, .16, .22, 1400);
    if (s % 2 === 0) hit(t, .03, .07, 7000);
    if (s % 2 === 0) voice(mtof(ch[0] - 12), t, .2, 'sawtooth', .2, 420);
    voice(mtof(ch[[1, 2, 3, 2][s % 4]] + ((mstep >> 6) % 2 ? 12 : 0)), t, .13, 'square', .035, 2600);
    if (s === 0) for (const n of ch.slice(1)) voice(mtof(n), t, 2.2, 'sawtooth', .025, 900);
    nextNote += 60 / 104 / 4; mstep++;
  }
}
const chime = () => [660, 880, 1320].forEach((f, i) => beep(f, .18, 'triangle', .08, i * .09));
const thud = (v = .2) => { beep(70, .25, 'sawtooth', v); beep(45, .3, 'square', v); };

// ---------- HUD ----------
let toastT = 0;
function toast(s) { $('toast').textContent = s; $('toast').style.opacity = 1; toastT = 2.2; }
// ---------- the record: what you have done in this city, kept between visits ----------
const rec = Object.assign({ earned: 0, jobs: 0, drift: 0, air: 0, top: 0, busts: 0 }, JSON.parse(localStorage.neonRec || '{}'));
const RANKS = [[0, 'ROOKIE'], [1000, 'RUNNER'], [4000, 'COURIER'], [10000, 'NIGHT OWL'], [25000, 'DISTRICT LEGEND']];
const rankAt = earned => RANKS.findLast(r => earned >= r[0]);
function mark(key, value, best) {                                        // count something (best = false) or keep the best of it
  if (best && value <= rec[key]) return;
  const was = rankAt(rec.earned); rec[key] = best ? value : rec[key] + value; localStorage.neonRec = JSON.stringify(rec);
  const now = rankAt(rec.earned); if (now !== was) { toast(`NEW RANK · ${now[1]}`); chime(); }
}
function addCash(n) { player.cash = Math.max(0, player.cash + n); localStorage.neonCash = player.cash; $('cash').textContent = '$' + player.cash; if (n > 0) mark('earned', n); }
addCash(0);

// ---------- garage: TAB pauses and lets you spend cash ----------
const SHOP = [
  { key: 'engine', name: 'ENGINE', cost: [300, 700, 1500], note: 'more pull' },
  { key: 'tank', name: 'NITRO TANK', cost: [250, 600, 1200], note: 'burns slower' },
  { key: 'tyres', name: 'TYRES', cost: [200, 500, 1000], note: 'more grip' },
];
const up = Object.assign({ engine: 0, tank: 0, tyres: 0 }, JSON.parse(localStorage.neonUp || '{}'));
let paused = false;
function toggleGarage() {
  if (!started) return;
  paused = !paused; $('shop').style.display = paused ? 'block' : 'none';
  if (paused) { drawShop(); for (const g of [screechGain, sirenGain, engGain]) g?.gain.setTargetAtTime(0, actx.currentTime, .05); }   // nothing keeps sounding while time is stopped
}
function drawShop() {
  $('shop').innerHTML = '<h2>GARAGE</h2>' + SHOP.map((it, i) => {
    const lv = up[it.key], c = it.cost[lv];
    return `<p data-buy="${i + 1}"><b>${i + 1}</b> ${it.name} ${'■'.repeat(lv)}${'□'.repeat(3 - lv)} <i>${it.note}</i> <span>${c ? '$' + c : 'MAX'}</span></p>`;
  }).join('') + `<p data-buy="4"><b>4</b> PAY OFF THE HEAT <i>${Math.floor(heat) ? '★'.repeat(Math.floor(heat)) : 'none'}</i> <span>${Math.floor(heat) ? '$' + Math.floor(heat) * 200 : '-'}</span></p>` + `<p data-buy="5"><b>5</b> REPAIR THIS CAR <i>${player.car ? Math.round(player.car.hp) + '%' : 'on foot'}</i> <span>${player.car && player.car.hp < 100 ? '$150' : '-'}</span></p>` + `<p class="dim" data-buy="0">TAB or tap here to drive on · cash $${player.cash}</p>` + record();
}
function record() {
  const r = rankAt(rec.earned), next = RANKS[RANKS.indexOf(r) + 1];
  return `<h2>RECORD</h2><p class="rec"><b>${r[1]}</b> <i>${next ? `next rank ${next[1]} at $${next[0].toLocaleString('en')}` : 'top of the ladder'}</i> <span>earned $${rec.earned.toLocaleString('en')}</span></p>` +
    `<p class="rec"><i>JOBS ${rec.jobs} · BEST DRIFT $${rec.drift} · LONGEST AIR ${rec.air.toFixed(1)}s · TOP ${rec.top} KM/H · BUSTED ${rec.busts}</i></p>`;
}
function shopKey(n) {
  if (n === 5) {
    if (player.car && player.car.hp < 100 && player.cash >= 150) { addCash(-150); player.car.hp = 100; chime(); } else thud(.1);
  } else if (n === 4) {
    const stars = Math.floor(heat), c = stars * 200;
    if (stars && player.cash >= c) { addCash(-c); clearHeat(); chime(); } else if (stars) thud(.1);
  } else {
    const it = SHOP[n - 1], c = it.cost[up[it.key]];
    if (c && player.cash >= c) { addCash(-c); up[it.key]++; localStorage.neonUp = JSON.stringify(up); chime(); } else thud(.1);
  }
  drawShop();
}

// ---------- courier missions ----------
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 80, 20, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x2de2ff, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
beacon.position.y = 40; scene.add(beacon);
const job = { phase: 'pickup', kind: 'courier', legs: 1, target: new THREE.Vector3(), time: 0, reward: 0, car: null };
// A hot car pays by the state it arrives in: full price unmarked, nothing for scrap.
const payout = (reward, hp) => Math.round(reward * clamp(hp, 0, 100) / 1000) * 10;
function roadPoint(from, minD) {
  for (let i = 0; ; i++) {
    const a = Math.floor(rand(-N / 2 + 1, N / 2)) * CELL, b = Math.floor(rand(-N / 2, N / 2)) * CELL + 22;
    const p = Math.random() < .5 ? new THREE.Vector3(a, 0, b) : new THREE.Vector3(b, 0, a);
    if (i > 40 || p.distanceTo(from) > minD) return p;
  }
}
function setJob(phase) {
  const from = player.car ? player.car.pos : player.pos;
  if (phase === 'pickup') {
    const r = Math.random(), lots = cars.filter(c => c.mode === 'parked' && c !== player.car && c.hp > 60 && c.pos.distanceTo(from) > 70);      // a hot car job needs a healthy parked car some way off
    job.kind = r < .22 && lots.length ? 'lift' : r < .46 ? 'race' : r < .7 ? 'fare' : 'courier'; job.car = job.kind === 'lift' ? pick(lots) : null;
    job.legs = job.kind === 'race' ? 5 : 1; job.reward = 0;
  }
  job.phase = phase;
  if (job.kind === 'lift' && phase === 'pickup') job.target.copy(job.car.pos); else job.target.copy(roadPoint(from, phase === 'pickup' ? 90 : job.kind === 'race' ? 150 : 240));
  beacon.position.x = job.target.x; beacon.position.z = job.target.z;
  beacon.material.color.setHex(phase === 'pickup' ? (job.kind === 'race' ? 0xffb02d : job.kind === 'fare' ? 0x3dff9a : job.kind === 'lift' ? 0x9d4dff : 0x2de2ff) : 0xff2d95);
  // a fare is a person waiting at the kerb: they are only there while you are on your way to them
  fareWaiting.visible = job.kind === 'fare' && phase === 'pickup'; fareWaiting.position.set(job.target.x + 2.2, 0, job.target.z + 2.2);
  if (phase === 'drop') { const d = job.target.distanceTo(from); job.time = (job.legs === (job.kind === 'race' ? 5 : 1) ? 12 : Math.max(0, job.time)) + d / (job.kind === 'race' ? 16 : 11); job.reward += Math.round(d * (job.kind === 'race' ? 1.2 : job.kind === 'fare' ? 2.4 : job.kind === 'lift' ? 3.2 : 2) / 10) * 10; }
  $('mtext').textContent = phase === 'pickup'
    ? (job.kind === 'race' ? 'STREET SPRINT · start at the amber beam' : job.kind === 'fare' ? 'FARE WAITING · stop at the green beam' : job.kind === 'lift' ? 'HOT CAR · take the one under the violet beam' : 'PICK UP THE PACKAGE · follow the cyan beam')
    : job.kind === 'race' ? `CHECKPOINT ${6 - job.legs}/5 · $${job.reward}` : job.kind === 'fare' ? `DROP THE FARE · $${job.reward}` : job.kind === 'lift' ? `BRING IT IN CLEAN · up to $${job.reward}` : `DELIVER · $${job.reward}`;
  if (phase === 'pickup') $('timer').textContent = '';
}
const fareWaiting = makePed(0x3dff9a); fareWaiting.visible = false;
setJob('pickup');
// ---------- tapes: two dozen collectibles, some only reachable off a ramp ----------
const TAPES = 24, tapeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .65, .16), new THREE.MeshBasicMaterial({ color: 0x3dff9a }), TAPES);
const tapes = [];
{
  const over = [...ramps.values()].slice(0, 8);
  for (let i = 0; i < TAPES; i++) {
    if (i < over.length) tapes.push({ x: over[i].x, y: 4.6, z: over[i].z, got: false });        // hangs above the ramp's peak
    else { const [x, z] = perim(Math.floor(rand(-N / 2, N / 2)) * CELL + 40, Math.floor(rand(-N / 2, N / 2)) * CELL + 40, rand(0, 252)); tapes.push({ x, y: 1.3, z, got: false }); }
  }
  tapeMesh.frustumCulled = false; scene.add(tapeMesh);
}
let tapesGot = 0;
function tapeStep(p) {
  tapes.forEach((t, i) => {
    if (!t.got && Math.abs(p.x - t.x) < 2.6 && Math.abs(p.z - t.z) < 2.6 && Math.abs(p.y + 1 - t.y) < 2.6) {
      t.got = true; tapesGot++; chime(); addCash(75);
      toast(tapesGot === TAPES ? 'EVERY TAPE FOUND  +$2000' : `TAPE ${tapesGot}/${TAPES}  +$75`);
      if (tapesGot === TAPES) addCash(2000);
      $('tapes').textContent = `TAPES ${tapesGot}/${TAPES}`;
    }
    _q.setFromAxisAngle(_up, time * 2 + i); _v.set(t.x, t.got ? -50 : t.y + Math.sin(time * 3 + i) * .15, t.z);
    tapeMesh.setMatrixAt(i, _m.compose(_v, _q, _one));
  });
  tapeMesh.instanceMatrix.needsUpdate = true;
}
function jobStep(dt, p) {
  if (job.phase === 'drop') {
    job.time -= dt;
    $('timer').textContent = Math.max(0, job.time).toFixed(1);
    if (job.time <= 0) { toast(job.kind === 'race' ? 'OUT OF TIME' : job.kind === 'fare' ? 'TOO SLOW · the fare got out' : job.kind === 'lift' ? 'TOO SLOW · the buyer left' : 'TOO SLOW · package returned'); thud(.1); setJob('pickup'); return; }
  }
  if (job.kind === 'lift') {                                               // a hot car: get into the marked car, then bring that same car in; it pays by its condition
    if (job.phase === 'pickup') {
      beacon.position.x = job.target.x = job.car.pos.x; beacon.position.z = job.target.z = job.car.pos.z;
      if (player.car === job.car) { chime(); toast('IT IS YOURS NOW · keep it clean'); addHeat(1); setJob('drop'); }
      return;
    }
    if (job.car.hp <= 0) { toast('WRECKED · nobody pays for scrap'); thud(.1); setJob('pickup'); return; }
    if (Math.hypot(p.x - job.target.x, p.z - job.target.z) < 5.5) {
      if (player.car !== job.car) { $('mtext').textContent = 'BRING THE HOT CAR · not this one'; return; }
      const paid = payout(job.reward, job.car.hp); chime(); toast(`HOT CAR SOLD  +$${paid}${job.car.hp < 99 ? '  ·  marked down for the dents' : ''}`); addCash(paid); mark('jobs', 1); setJob('pickup');
    }
    return;
  }
  if (Math.hypot(p.x - job.target.x, p.z - job.target.z) < 5.5) {
    chime();
    if (job.phase === 'pickup') {
      if (job.kind === 'fare' && Math.hypot(player.car?.vx ?? 99, player.car?.vz ?? 99) > 5) { $('mtext').textContent = 'FARE WAITING · stop for them'; return; }   // a fare needs a car that has stopped
      toast(job.kind === 'race' ? 'GO GO GO' : job.kind === 'fare' ? 'FARE ON BOARD' : 'PACKAGE ON BOARD'); setJob('drop');
    }
    else if (--job.legs > 0) setJob('drop');
    else { toast(`${job.kind === 'race' ? 'SPRINT WON' : job.kind === 'fare' ? 'FARE PAID' : 'DELIVERED'}  +$${job.reward}`); addCash(job.reward); mark('jobs', 1); setJob('pickup'); }
  }
}

// ---------- minimap ----------
const mctx = $('map').getContext('2d');
function drawMap(p, h) {
  const S = 180, sc = .3, g = mctx;
  g.clearRect(0, 0, S, S);
  g.save(); g.translate(S / 2, S / 2);
  g.fillStyle = '#3a2a6a';
  for (let k = -N / 2 - 1; k <= N / 2; k++) for (let l = -N / 2 - 1; l <= N / 2; l++) {
    const x = (k * CELL + 10 - p.x) * sc, y = (l * CELL + 10 - p.z) * sc;
    if (Math.abs(x) < S && Math.abs(y) < S) g.fillRect(-x - 60 * sc, y, 60 * sc, 60 * sc);       // x mirrored: +x is screen-left when facing +z
  }
  for (const c of cars) if (c !== player.car) g.fillStyle = c.mode === 'cop' ? '#ff3050' : '#fff8', g.fillRect(-(c.pos.x - p.x) * sc - 1.5, (c.pos.z - p.z) * sc - 1.5, 3, 3);
  g.fillStyle = '#3dff9a';
  for (const t of tapes) if (!t.got) g.fillRect(-(t.x - p.x) * sc - 1, (t.z - p.z) * sc - 1, 2.5, 2.5);
  let tx = -(job.target.x - p.x) * sc, ty = (job.target.z - p.z) * sc;
  const m = Math.max(Math.abs(tx), Math.abs(ty)) / (S / 2 - 8);
  if (m > 1) { tx /= m; ty /= m; }
  g.fillStyle = job.phase === 'pickup' ? (job.kind === 'race' ? '#ffb02d' : job.kind === 'fare' ? '#3dff9a' : job.kind === 'lift' ? '#9d4dff' : '#2de2ff') : '#ff2d95';      // the map's target wears the beam's colour
  g.beginPath(); g.arc(tx, ty, 5, 0, 7); g.fill();
  g.rotate(Math.PI - h); g.fillStyle = '#fff';                                                     // player arrow
  g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(-5, 6); g.fill();
  g.restore();
}

// ---------- simulation ----------
let nitro = 1, drift = 0, driftT = 0, airT = 0;
// ---------- damage: hard knocks wear the car out; a wreck smokes and has to be swapped or repaired ----------
function hurt(c, amount) {
  const before = c.hp; c.hp = Math.max(0, c.hp - amount);
  if (before > 0 && c.hp === 0) toast('ENGINE DEAD  ·  find another car or repair in the garage');
  else if (before >= 35 && c.hp < 35) toast('SHE IS SMOKING');
}
const puffGeo = new THREE.SphereGeometry(.5, 6, 5), puffs = Array.from({ length: 14 }, () => {
  const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0x6f6880, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 9 };
});
let puffI = 0, puffT = 0;
function smokeStep(c, dt) {
  if (c.hp < 35 && (puffT -= dt) < 0) {                           // the worse the engine, the thicker the smoke
    puffT = c.hp <= 0 ? .05 : .16; const p = puffs[puffI++ % puffs.length];
    p.t = 0; p.m.visible = true; p.m.position.set(c.pos.x + Math.sin(c.h) * 1.9, c.pos.y + 1.1, c.pos.z + Math.cos(c.h) * 1.9);
  }
  for (const p of puffs) if (p.m.visible) { p.t += dt; p.m.position.y += 2.2 * dt; p.m.scale.setScalar(.35 + p.t * .9); p.m.material.opacity = .32 * (1 - p.t / 1.6); if (p.t > 1.6) p.m.visible = false; }
}
function driveStep(c, dt, th, st, hb, isPlayer) {
  const gy = isPlayer ? groundH(c.pos) : 0, air = c.pos.y > gy + .05;
  const fx = Math.sin(c.h), fz = Math.cos(c.h), rx = -fz, rz = fx;
  let f = c.vx * fx + c.vz * fz, lat = c.vx * rx + c.vz * rz;
  if (isPlayer && c.hp <= 0) th = Math.min(th, 0);              // a wrecked engine only coasts and brakes
  const boost = !!(isPlayer && input.boost && nitro > 0 && th > 0 && !air);
  if (isPlayer) { nitro = clamp(nitro + (boost ? -.3 + up.tank * .05 : .06) * dt, 0, 1); c.flame.visible = boost; c.flame.scale.z = rand(.7, 1.3); }
  if (!air) {
    f += th * (th * f < 0 ? 34 : 17 * c.acc * (isPlayer ? 1 + up.engine * .12 : 1) + (boost ? 20 : 0)) * dt;
    f *= Math.exp(-(hb ? 1.1 : .36) * dt);
    if (!th && Math.abs(f) < .4) f = 0;
    lat *= Math.exp(-(hb ? 1.3 : (6.5 + (isPlayer ? up.tyres : 0)) * (1 - wet * .4)) * dt);
    c.h += st * 2.4 * clamp(f / 7, -1, 1) * (hb ? 1.5 : 1) / (1 + Math.abs(f) / 55) * dt;
  } else c.h += st * .5 * dt;
  c.vx = fx * f + rx * lat; c.vz = fz * f + rz * lat;
  c.pos.x = clamp(c.pos.x + c.vx * dt, -LIMIT, LIMIT); c.pos.z = clamp(c.pos.z + c.vz * dt, -LIMIT, LIMIT);
  if (isPlayer) {                                      // height: ride the ramp, fly off its peak
    const g2 = groundH(c.pos);
    if (c.pos.y <= g2 + .01) {
      if (airT > .7) { const b = Math.round(airT * 100 / 10) * 10; toast(`AIR TIME ${airT.toFixed(1)}s  +$${b}`); addCash(b); mark('air', +airT.toFixed(1), true); thud(.15); cam.shake = .5; }
      airT = 0;
      c.vy = clamp((g2 - c.pos.y) / dt, 0, 13); c.pos.y = g2;
    } else { c.vy -= 24 * dt; c.pos.y = Math.max(g2, c.pos.y + c.vy * dt); airT += dt; }
    const squat = clamp(-(f - c.fPrev) / dt * .004, -.06, .06); c.fPrev = f;               // nose lifts under power, dips under braking
    c.mesh.rotation.x += (clamp(-Math.atan2(c.vy, Math.abs(f) + 4), -.5, .5) + squat - c.mesh.rotation.x) * Math.min(1, 10 * dt);
  }
  const bounce = (n, k) => {
    const vn = c.vx * n.x + c.vz * n.z;
    if (vn >= 0) return 0;
    c.vx -= (1 + k) * vn * n.x; c.vz -= (1 + k) * vn * n.z;
    return -vn;
  };
  const n = collide(c.pos, 1.7);
  if (n) { const imp = bounce(n, .25); if (isPlayer && imp > 6) { cam.shake = Math.min(1, imp / 25); thud(Math.min(.3, imp / 80)); drift = 0; hurt(c, imp * 1.1); } }
  if (isPlayer && c.pos.y < 1.2) for (const o of cars) {
    if (o === c) continue;
    const dx = c.pos.x - o.pos.x, dz = c.pos.z - o.pos.z, d = Math.hypot(dx, dz);
    if (d < 3.4 && d > 1e-4) {
      const nn = { x: dx / d, z: dz / d };
      c.pos.x = o.pos.x + nn.x * 3.4; c.pos.z = o.pos.z + nn.z * 3.4;
      const imp = bounce(nn, .3);
      if (imp > 4) {
        cam.shake = Math.min(1, imp / 25); thud(.2); drift = 0; hurt(c, imp * .7);
        if (o.ai) o.ai.stun = 2;
        o.pos.x -= nn.x * .6; o.pos.z -= nn.z * .6; collide(o.pos, 1.7);
        if (o.mode === 'cop') { o.vx -= nn.x * imp * .6; o.vz -= nn.z * imp * .6; addHeat(.5); } else if (imp > 12) addHeat(.5);
      }
    }
  }
  c.mesh.rotation.z = clamp(lat * .012, -.12, .12);
  const slip = !air && Math.abs(lat) > 4 && Math.abs(f) > 8;
  if (slip || (hb && !air && Math.abs(f) > 6)) { c.skidD += Math.hypot(c.vx, c.vz) * dt; if (c.skidD > .9) { c.skidD = 0; dropSkid(c); } }
  if (isPlayer) {
    if (slip) { drift += Math.abs(lat) * dt * 5; driftT = .9; }
    else if (drift > 0 && (driftT -= dt) <= 0) { if (drift >= 25) { const b = Math.round(drift / 5) * 5; toast(`DRIFT  +$${b}`); addCash(b); mark('drift', b, true); } drift = 0; }
    $('drift').textContent = drift >= 10 ? `DRIFT ${Math.round(drift)}` : '';
    $('nitro').style.width = nitro * 100 + '%'; $('hp').style.width = c.hp + '%';
    smokeStep(c, dt);
    if (screechGain) screechGain.gain.setTargetAtTime(slip ? clamp(Math.abs(lat) * .006, 0, .07) : 0, actx.currentTime, .05);
  }
  return f;
}

// ---------- weather: rain comes and goes, and wet roads have less grip ----------
const RAIN = 2200;
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: RAIN * 6 }, (_, i) => i % 6 < 3 ? Math.random() : -1), 3));
{ const p = rainGeo.attributes.position.array; for (let i = 0; i < RAIN; i++) for (let k = 0; k < 3; k++) p[i * 6 + 3 + k] = p[i * 6 + k]; }
rainGeo.setAttribute('tail', new THREE.Float32BufferAttribute(Float32Array.from({ length: RAIN * 2 }, (_, i) => i % 2), 1));
const rainMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uWet: { value: 0 } },
  vertexShader: `
    attribute float tail; uniform vec3 uCam; uniform float uT;
    void main() {
      vec3 p = position * vec3(90., 45., 90.);
      p.y = mod(p.y - uT * 48., 45.);
      p.xz = mod(p.xz - uCam.xz + 45., 90.) - 45. + uCam.xz;        // the rain box follows the camera
      p.y += tail * 1.5; p.x += tail * .25;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }`,
  fragmentShader: 'uniform float uWet; void main(){ gl_FragColor = vec4(.75, .82, 1., .32 * uWet); }',
});
const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
let wet = 0, weatherT = 70;
function weatherStep(dt) {
  weatherT -= dt;
  if (weatherT < 0) weatherT += 150;
  const raining = weatherT < 50;                        // 50 s of rain in every 150
  if (raining && wet === 0) toast('RAIN  ·  roads are slick');
  wet = clamp(wet + (raining ? .25 : -.2) * dt, 0, 1);
  rainMat.uniforms.uWet.value = wet; rainMat.uniforms.uT.value = time; rainMat.uniforms.uCam.value.copy(camera.position);
  rain.visible = wet > 0;
  scene.fog.density = .0042 + wet * .0035;
  if (rainGain) rainGain.gain.setTargetAtTime(wet * .05, actx.currentTime, .3);
}

// ---------- heat & police ----------
let heat = 0, calm = 0, bustT = 0;
function addHeat(n) {
  const before = Math.floor(heat);
  heat = clamp(heat + n, 0, 5); calm = 0;
  if (Math.floor(heat) > before) { toast('★'.repeat(Math.floor(heat)) + '  POLICE ALERTED'); beep(900, .3, 'sawtooth', .05); }
  $('heat').textContent = '★'.repeat(Math.floor(heat));
}
function clearHeat() {
  heat = 0; calm = 0; bustT = 0; $('heat').textContent = '';
  for (const c of cars.filter(c => c.mode === 'cop')) { scene.remove(c.mesh); cars.splice(cars.indexOf(c), 1); }
  sirenGain?.gain.setTargetAtTime(0, actx.currentTime, .2);
}
function spawnCop(p) {
  for (let i = 0; i < 30; i++) {                       // an intersection 2-3 blocks away from the player
    const x = (Math.round(p.x / CELL) + Math.round(rand(-3, 3))) * CELL, z = (Math.round(p.z / CELL) + Math.round(rand(-3, 3))) * CELL;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < 150 || d > 280 || Math.abs(x) > HALF || Math.abs(z) > HALF) continue;
    const c = makeCar(x, z, Math.atan2(p.x - x, p.z - z), 'cop', true);
    c.cop = { nx: x, nz: z, stuck: 0, rev: 0 };
    return;
  }
}
function copStep(c, dt, p) {
  const k = c.cop, dp = Math.hypot(p.x - c.pos.x, p.z - c.pos.z);
  let tx = p.x, tz = p.z;
  if (dp > 45) {                                       // far: hop intersection to intersection, always the one nearest the player
    if (Math.hypot(k.nx - c.pos.x, k.nz - c.pos.z) < 9) {
      let best = 1e9; const ox = k.nx, oz = k.nz;
      for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = ox + ax * CELL, z = oz + az * CELL, d = Math.hypot(x - p.x, z - p.z);
        if (Math.abs(x) <= HALF && Math.abs(z) <= HALF && d < best) { best = d; k.nx = x; k.nz = z; }
      }
    }
    tx = k.nx; tz = k.nz;
  } else { k.nx = Math.round(c.pos.x / CELL) * CELL; k.nz = Math.round(c.pos.z / CELL) * CELL; }
  const diff = Math.atan2(Math.sin(Math.atan2(tx - c.pos.x, tz - c.pos.z) - c.h), Math.cos(Math.atan2(tx - c.pos.x, tz - c.pos.z) - c.h));
  const sp = Math.hypot(c.vx, c.vz);
  k.stuck = sp < 1.5 && dp > 7 ? k.stuck + dt : 0;
  if (k.stuck > 1.2) { k.rev = 1.1; k.stuck = 0; }
  if (k.rev > 0) { k.rev -= dt; driveStep(c, dt, -1, -Math.sign(diff), false, false); }
  else driveStep(c, dt, dp < 7 ? 0 : Math.abs(diff) > 1.1 ? .45 : 1, clamp(diff * 2.5, -1, 1), dp < 7, false);
  const on = Math.floor(time * 6) % 2;
  c.bar[0].visible = !!on; c.bar[1].visible = !on;
  return dp;
}
function policeStep(dt, p, speed) {
  const cops = cars.filter(c => c.mode === 'cop');
  if (heat >= 1 && cops.length < Math.floor(heat) + 1) spawnCop(p);
  let near = 1e9;
  for (const c of cops) near = Math.min(near, copStep(c, dt, p));
  if (heat > 0) {
    calm = near > 75 ? calm + dt : 0;
    if (calm > 9) { const had = heat >= 1; heat = Math.max(0, Math.floor(heat) - 1); calm = 0; $('heat').textContent = '★'.repeat(heat); if (!heat && had) toast('YOU LOST THEM'); }
    bustT = heat >= 1 && near < 6 && Math.abs(speed) < 2.5 ? bustT + dt : 0;
    if (bustT > 2.2) {
      const fine = Math.min(player.cash, 100 + Math.round(player.cash * .2));
      toast(`BUSTED  -$${fine}`); addCash(-fine); mark('busts', 1); thud(.25);
      heat = 0; bustT = 0; $('heat').textContent = ''; setJob('pickup');
      for (const c of cops) { scene.remove(c.mesh); cars.splice(cars.indexOf(c), 1); }
      sirenGain?.gain.setTargetAtTime(0, actx.currentTime, .2);
      return;
    }
  }
  if (heat < 1) for (const c of cops) {                // stand down: drop out of the world once out of sight
    if (Math.hypot(c.pos.x - p.x, c.pos.z - p.z) > 60) { scene.remove(c.mesh); cars.splice(cars.indexOf(c), 1); }
  }
  if (sirenGain) {
    sirenGain.gain.setTargetAtTime(cops.length && heat >= 1 ? clamp(.05 - near * .0004, .005, .05) : 0, actx.currentTime, .2);
    sirenOsc.frequency.setTargetAtTime(Math.floor(time * 1.6) % 2 ? 660 : 880, actx.currentTime, .08);
  }
}

function walkStep(dt, t) {
  const fwd = input.th, side = -input.st;
  const moving = Math.abs(fwd) + Math.abs(side) > .1;
  if (moving) {
    const a = cam.yaw + Math.PI + Math.atan2(-side, fwd), sp = input.boost ? 9 : 4.5;
    player.pos.x = clamp(player.pos.x + Math.sin(a) * sp * dt, -LIMIT, LIMIT);
    player.pos.z = clamp(player.pos.z + Math.cos(a) * sp * dt, -LIMIT, LIMIT);
    player.h = angLerp(player.h, a, Math.min(1, 12 * dt));
    collide(player.pos, .5);
  }
  player.mesh.position.copy(player.pos); player.mesh.rotation.y = player.h;
  walkAnim(player.mesh, t, moving);
}

let started = false, last = performance.now(), time = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; time += dt;
  if (dt <= 0) return;                                   // two frames can share a timestamp; dividing by it would poison the physics
  let speed = 0;
  if (started && paused) readInput(dt);
  if (!started) for (const c of cars) if (c.mode === 'ai') aiStep(c, dt);
  if (started && !paused) {
    readInput(dt);
    if (player.car) speed = driveStep(player.car, dt, input.th, input.st, input.hb, true);
    else walkStep(dt, time);
    policeStep(dt, player.car ? player.car.pos : player.pos, speed);
    weatherStep(dt);
    for (const c of cars) if (c.mode === 'ai') aiStep(c, dt);
    jobStep(dt, player.car ? player.car.pos : player.pos);
    tapeStep(player.car ? player.car.pos : player.pos);
  }
  for (const c of cars) {
    c.mesh.position.copy(c.pos); c.mesh.rotation.y = c.h;
    const fs = c.ai ? c.ai.speed : c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
    for (const w of c.wheels) { w.rotation.x += fs * dt / .42; if (w.userData.front) w.rotation.y = c === player.car ? input.st * .45 : 0; }
  }

  const pc = player.car;
  for (const p of peds) {
    if (p.down > 0) { p.down -= dt; if (p.down <= 0) { p.mesh.rotation.x = 0; p.mesh.position.y = 0; } continue; }
    p.t += p.v * dt;
    const [x, z, h] = perim(p.cx, p.cz, p.t);
    p.mesh.position.set(x, .16, z); p.mesh.rotation.y = h + (p.v < 0 ? Math.PI : 0);
    walkAnim(p.mesh, time * Math.abs(p.v) / 2 + p.cx, true);
    if (pc && Math.abs(speed) > 4 && Math.hypot(x - pc.pos.x, z - pc.pos.z) < 2.2) {
      p.down = 5; p.mesh.rotation.x = -Math.PI / 2; p.mesh.position.y = .4;
      thud(.12); toast('WATCH IT!  -$50 medical bill'); addCash(-50); addHeat(1);
    }
  }

  // camera
  const tgt = pc ? pc.pos : player.pos;
  cam.idle += dt;
  if (pc) {
    if (cam.idle > 1.2) cam.offset *= Math.exp(-3 * dt);
    cam.yaw = angLerp(cam.yaw, pc.h + Math.PI + cam.offset, 1 - Math.exp(-5 * dt));
  } else cam.yaw = cam.free;
  const dist = pc ? 9.5 + Math.abs(speed) * .08 : 5.5, cp = Math.cos(cam.pitch);
  camera.position.set(tgt.x + Math.sin(cam.yaw) * cp * dist, 1.6 + tgt.y * .7 + Math.sin(cam.pitch) * dist, tgt.z + Math.cos(cam.yaw) * cp * dist);
  collide(camera.position, 1.5);
  cam.shake *= Math.exp(-6 * dt);
  if (!lessMotion) { camera.position.x += (Math.random() - .5) * cam.shake; camera.position.y += (Math.random() - .5) * cam.shake; }      // no camera shake for visitors who ask for less motion
  camera.lookAt(tgt.x, 1.6 + tgt.y, tgt.z);
  if (!started) { camera.position.set(Math.sin(time * .06) * 250, 120, Math.cos(time * .06) * 250); camera.lookAt(0, 25, 0); }   // title screen: a slow circle above the city
  const fov = 65 + Math.abs(speed) * .35;
  if (Math.abs(fov - camera.fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, 4 * dt); camera.updateProjectionMatrix(); }
  sky.position.copy(camera.position);

  beacon.scale.x = beacon.scale.z = 1 + Math.sin(time * 4) * .15;
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0;
  $('speed').firstChild.textContent = Math.round(Math.abs(speed) * 3.6);
  if (Math.abs(speed) * 3.6 > rec.top + 5) mark('top', Math.round(Math.abs(speed) * 3.6), true);       // in steps of 5, so a long straight does not write to storage every frame
  if (engGain) {
    engOsc.frequency.setTargetAtTime(48 + Math.abs(speed) * 4.2, actx.currentTime, .05);
    engGain.gain.setTargetAtTime(pc ? .035 + Math.abs(speed) * .0006 : 0, actx.currentTime, .1);
  }
  musicTick(!!pc);
  drawMap(tgt, pc ? pc.h : player.h);
  composer.render();
}

$('start').addEventListener('click', () => {
  $('start').remove(); started = true;
  audioInit(); renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
  enterCar(startCar);
  toast('find the cyan beam');
});

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const m = new Map([['0,0', [{ x0: 10, x1: 70, z0: 10, z1: 70 }]]]);
  const a = new THREE.Vector3(9, 0, 40); const n1 = collide(a, 2, m);
  console.assert(n1 && n1.x === -1 && a.x === 8, 'side push-out', a, n1);
  const b = new THREE.Vector3(12, 0, 40); collide(b, 2, m);
  console.assert(b.x === 8, 'inside push-out', b);
  console.assert(collide(new THREE.Vector3(5, 0, 5), 2, m) === null, 'free road is free');
  const [px, pz, ph] = perim(40, 40, 0);
  console.assert(px === 8.5 && pz === 8.5 && ph === Math.PI / 2, 'perimeter start', px, pz, ph);
  const tc = makeCar(0, 0, 0, 'ai'); aiInit(tc, 0, 70, 0, 1);
  for (let i = 0; i < 4000; i++) aiStep(tc, .05);
  console.assert(Math.abs(tc.ai.cx) <= HALF + 1 && Math.abs(tc.ai.cz) <= HALF + 1 && (tc.ai.cx % CELL === 0 || tc.ai.cz % CELL === 0 || Math.abs(tc.ai.cx % CELL) < .1 || Math.abs(tc.ai.cz % CELL) < .1), 'AI stays on the road grid', tc.ai);
  const rm = new Map([['0,1', { x: 0, z: 40, alongZ: true }]]);
  console.assert(groundH({ x: 0, z: 40 }, rm) === RAMP_H && groundH({ x: 0, z: 44 }, rm) === RAMP_H / 2 && groundH({ x: 5, z: 40 }, rm) === 0 && groundH({ x: 0, z: 49 }, rm) === 0, 'ramp height profile');
  console.assert(rankAt(0)[1] === 'ROOKIE' && rankAt(999)[1] === 'ROOKIE' && rankAt(1000)[1] === 'RUNNER' && rankAt(1e6)[1] === 'DISTRICT LEGEND', 'ranks follow money earned');
  console.assert(payout(400, 100) === 400 && payout(400, 50) === 200 && payout(400, 0) === 0 && payout(400, 140) === 400, 'a hot car pays by its condition');
  console.log('SELFTEST DONE');
}

addEventListener('gamepadconnected', () => { $('hint').textContent += ' · pad: Y car, START garage'; }, { once: true });      // the pad's buttons are named only once a pad is there
window.game = { player, cars, peds, job, cam, enterCar, setJob, scene, camera, addHeat, ramps, set weatherT(v) { weatherT = v; }, get wet() { return wet; }, get heat() { return heat; } };
requestAnimationFrame(frame);
