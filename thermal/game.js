// Thermal: an engine-less glider over endless procedural islands.
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- terrain function (pure: the same x,z always gives the same height) ----------
function hash2(x, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v);
}
function fbm(x, z, oct) {
  let a = .5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x, z); n += a; x = x * 2.03 + 17.1; z = z * 2.03 + 9.7; a *= .5; }
  return s / n;
}
export function height(x, z) {
  // a slow "is there an island here" layer plus a faster hills layer; below zero is sea floor
  const h = (fbm(x / 2400 + 3.3, z / 2400 + 8.1, 3) * 1.25 + fbm(x / 700, z / 700, 5) * .55 - 1.0) * 640;
  return h > 0 ? h + (h / 270) ** 2 * 110 : Math.max(h, -40);
}
const ground = (x, z) => Math.max(0, height(x, z));

// ---------- renderer, sky, light ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.25 : 2));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const HORIZON = new THREE.Color(0xffdcb0), MID = new THREE.Color(0x8cc4ec), ZENITH = new THREE.Color(0x2c6cb8);
scene.fog = new THREE.Fog(HORIZON, 500, 1750);
const camera = new THREE.PerspectiveCamera(60, 1, 1, 7000);
const sunDir = new THREE.Vector3(-.45, .32, .83).normalize();
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6a7a55, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2b0, 2.1);
sun.position.copy(sunDir); scene.add(sun);
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 12), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uH: { value: HORIZON }, uM: { value: MID }, uZ: { value: ZENITH }, uSun: { value: sunDir }, uNight: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform vec3 uH, uM, uZ, uSun; uniform float uNight; varying vec3 vD;
    void main() {
      vec3 d = normalize(vD); float h = max(d.y, 0.);
      vec3 c = mix(mix(uH, uM, smoothstep(0., .22, h)), uZ, smoothstep(.15, .85, h));
      float s = max(dot(d, uSun), 0.);
      c += mix(vec3(1., .86, .6), vec3(.75, .82, 1.), uNight) * (pow(s, 900.) * 4. + pow(s, 10.) * .3 * (1. - uNight * .7));
      vec3 q = floor(d * 240.);
      c += step(.9982, fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453)) * uNight * smoothstep(.02, .3, h);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
}));
scene.add(sky);
// The day turns slowly: golden hour, dusk, night, dawn, and round again (seven minutes each).
const SKIES = [
  { h: 0xffdcb0, m: 0x8cc4ec, z: 0x2c6cb8, sun: 2.1, hemi: 1.15, night: 0 },
  { h: 0xff9a7a, m: 0x9a6aa8, z: 0x2a2f6e, sun: 1.0, hemi: .8, night: .25 },
  { h: 0x2c3c68, m: 0x151d46, z: 0x070a20, sun: .3, hemi: .42, night: 1 },
  { h: 0xffc6a0, m: 0x9fb8e0, z: 0x3a5fa8, sun: 1.4, hemi: 1.0, night: .15 },
].map(k => ({ ...k, h: new THREE.Color(k.h), m: new THREE.Color(k.m), z: new THREE.Color(k.z) }));
const DAY_PART = 420;
function turnSky(time) {
  const t = ((time / DAY_PART) % 4 + 4) % 4, i = Math.floor(t), a = SKIES[i], b = SKIES[(i + 1) % 4], f = clamp((t - i - .55) / .45, 0, 1), e = f * f * (3 - 2 * f);   // hold, then blend
  HORIZON.lerpColors(a.h, b.h, e); MID.lerpColors(a.m, b.m, e); ZENITH.lerpColors(a.z, b.z, e);
  scene.fog.color.copy(HORIZON);
  sun.intensity = lerp(a.sun, b.sun, e); hemi.intensity = lerp(a.hemi, b.hemi, e);
  const night = lerp(a.night, b.night, e);
  sky.material.uniforms.uNight.value = night;
  sun.color.setHex(0xffe2b0).lerp(MOONLIGHT, night);
  return night;
}
const MOONLIGHT = new THREE.Color(0x9fb4ff);
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- terrain chunks ----------
const CH = 400, SEG = 20, R = 4;
const PAL = { sand: 0xead9a0, grassA: 0x86b96a, grassB: 0x64a258, rock: 0x928a7c, snow: 0xf8f5ee, floor: 0x3f9c9a };
const palette = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, new THREE.Color(v)]));
const landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const treeGeo = new THREE.ConeGeometry(5, 16, 5).translate(0, 8, 0), treeMat = new THREE.MeshLambertMaterial({ color: 0x3f7d4a, flatShading: true });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

function buildChunk(cx, cz) {
  const n = SEG + 1, hs = new Float32Array(n * n), x0 = cx * CH, z0 = cz * CH, st = CH / SEG;
  let top = -1e9;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) top = Math.max(top, hs[j * n + i] = height(x0 + i * st, z0 + j * st));
  const c = { cx, cz, mesh: null, trees: null, thermal: null };
  if (top < -3) return c;                                   // open sea: nothing to draw
  const pos = [], col = [];
  const tri = (ia, ja, ib, jb, ic, jc) => {
    const ha = hs[ja * n + ia], hb = hs[jb * n + ib], hc = hs[jc * n + ic], avg = (ha + hb + hc) / 3;
    const steep = (Math.max(ha, hb, hc) - Math.min(ha, hb, hc)) / st;
    const k = avg < 0 ? palette.floor : avg < 5 ? palette.sand : steep > .95 || avg > 205 + hash2(ia + cx * SEG, ja - cz * SEG) * 70 ? (avg > 300 ? palette.snow : palette.rock)
      : hash2(ia + cx * SEG, ja + cz * SEG) < .5 ? palette.grassA : palette.grassB;
    const shade = .92 + hash2(ia * 7 + ib, ja * 13 + jc + cx) * .16;
    pos.push(x0 + ia * st, ha, z0 + ja * st, x0 + ib * st, hb, z0 + jb * st, x0 + ic * st, hc, z0 + jc * st);
    for (let v = 0; v < 3; v++) col.push(k.r * shade, k.g * shade, k.b * shade);
  };
  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { tri(i, j, i, j + 1, i + 1, j); tri(i + 1, j, i, j + 1, i + 1, j + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();                                   // non-indexed, so every face stays flat
  c.mesh = new THREE.Mesh(g, landMat); scene.add(c.mesh);

  const spots = [];
  for (let t = 0; t < 70; t++) {
    const x = x0 + hash2(cx * 31 + t, cz * 17 - t) * CH, z = z0 + hash2(cx * 13 - t, cz * 29 + t) * CH, h = height(x, z);
    if (h > 7 && h < 150 && fbm(x / 160, z / 160, 2) > .52) spots.push([x, h, z, .6 + hash2(t, cx ^ cz) * .9]);
  }
  if (spots.length) {
    c.trees = new THREE.InstancedMesh(treeGeo, treeMat, spots.length);
    spots.forEach(([x, h, z, s], i) => c.trees.setMatrixAt(i, _m.compose(_p.set(x, h - 1, z), _q, _s.set(s, s, s))));
    scene.add(c.trees);
  }
  // warm land breeds thermals: at most one per chunk, always over ground
  const tx = x0 + (.25 + hash2(cx + 91, cz - 37) * .5) * CH, tz = z0 + (.25 + hash2(cx - 53, cz + 71) * .5) * CH, th = height(tx, tz);
  if (th > 12 && hash2(cx * 5 + 1, cz * 3 + 2) < .55) {
    c.thermal = { x: tx, z: tz, y: th, mesh: new THREE.Points(thermalGeo, thermalMat) };
    c.thermal.mesh.position.set(tx, th, tz); scene.add(c.thermal.mesh); addBirds(c.thermal);
  }
  return c;
}
function dropChunk(c) {
  if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); }
  if (c.trees) { scene.remove(c.trees); c.trees.dispose(); }
  if (c.thermal) scene.remove(c.thermal.mesh, ...c.thermal.birds);
}
const chunks = new Map();
let queue = [], lastKey = '';
function updateChunks(px, pz, all = false) {
  const pcx = Math.floor(px / CH), pcz = Math.floor(pz / CH), key = pcx + ',' + pcz;
  if (key !== lastKey) {
    lastKey = key; queue = [];
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++)
      if (!chunks.has((pcx + dx) + ',' + (pcz + dz))) queue.push([pcx + dx, pcz + dz, dx * dx + dz * dz]);
    queue.sort((a, b) => b[2] - a[2]);                         // nearest last, so pop() builds it first
    for (const [k, c] of chunks) if (Math.abs(c.cx - pcx) > R + 1 || Math.abs(c.cz - pcz) > R + 1) { dropChunk(c); chunks.delete(k); }
  }
  for (let i = 0; (all || i < 2) && queue.length; i++) { const [cx, cz] = queue.pop(); chunks.set(cx + ',' + cz, buildChunk(cx, cz)); }
}

// ---------- thermals: a column of rising specks ----------
const TH_R = 55, TH_TOP = 620, TH_LIFT = 13;
const thermalGeo = new THREE.BufferGeometry();
thermalGeo.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: 150 * 3 }, Math.random), 3));
thermalGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, TH_TOP / 2, 0), TH_TOP);
const thermalMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uPx: { value: 1 } },
  vertexShader: `
    uniform float uT, uPx; varying float vA;
    void main() {
      float y = mod(position.y * ${TH_TOP}. + uT * 16., ${TH_TOP}.), a = position.x * 6.283 + uT * .5 + y * .012;
      float r = ${TH_R}. * (.25 + position.z * .7) * (.7 + y / ${TH_TOP}. * .5);
      vec4 mv = modelViewMatrix * vec4(cos(a) * r, y, sin(a) * r, 1.);
      vA = smoothstep(0., 60., y) * (1. - smoothstep(${TH_TOP - 120}., ${TH_TOP}., y));
      gl_PointSize = uPx * 2400. / -mv.z; gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(1., .98, .9, vA * .75); }',
});
// birds know where the lift is: a few circle near the top of every thermal
const birdGeo = new THREE.BufferGeometry();
birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .7, 2.4, 1, 0, 0, 0, -.5, 0, 0, .7, 0, 0, -.5, -2.4, 1, 0], 3));
const birdMat = new THREE.MeshBasicMaterial({ color: 0x1d2b3a, side: THREE.DoubleSide });
function addBirds(t) {
  t.birds = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(birdGeo, birdMat); m.userData = { a: i * 1.6 + t.x, r: 22 + i * 7, h: 230 + i * 28 }; scene.add(m); return m; });
}
function flyBirds(time) {
  for (const c of chunks.values()) {
    if (!c.thermal) continue;
    for (const b of c.thermal.birds) {
      const u = b.userData, a = u.a + time * (.5 - u.r * .004);
      b.position.set(c.thermal.x + Math.cos(a) * u.r, c.thermal.y + u.h + Math.sin(time * .7 + u.a) * 6, c.thermal.z + Math.sin(a) * u.r);
      b.rotation.y = -a; b.scale.set(1.8, Math.sin(time * 7 + u.a * 3) * 1.5, 1.8);
    }
  }
}
function liftAt(p) {
  let best = 0;
  for (const c of chunks.values()) {
    const t = c.thermal; if (!t || p.y > t.y + TH_TOP) continue;
    const d = Math.hypot(p.x - t.x, p.z - t.z);
    if (d < TH_R) best = Math.max(best, TH_LIFT * (1 - (d / TH_R) ** 2));
  }
  return best;
}

// ---------- sea and clouds ----------
const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a93a4, transparent: true, opacity: .86 }));
scene.add(sea);
const CLOUDS = 46, PUFFS = 5, TILE = 3600;
const clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xa9a39a, flatShading: true }), CLOUDS * PUFFS);
clouds.frustumCulled = false; scene.add(clouds);
const puffs = [];
for (let i = 0; i < CLOUDS; i++) {
  const bx = Math.random() * TILE, by = 420 + Math.random() * 260, bz = Math.random() * TILE;
  for (let j = 0; j < PUFFS; j++) puffs.push([bx + (Math.random() - .5) * 150, by + (Math.random() - .5) * 22, bz + (Math.random() - .5) * 90, 34 + Math.random() * 44]);
}
function placeClouds(px, pz, t) {
  puffs.forEach(([bx, by, bz, s], i) => {
    const wrap = v => ((v % TILE) + TILE) % TILE - TILE / 2;
    clouds.setMatrixAt(i, _m.compose(_p.set(px + wrap(bx + t * 6 - px), by, pz + wrap(bz - pz)), _q, _s.set(s * 1.5, s * .62, s)));
  });
  clouds.instanceMatrix.needsUpdate = true;
}

// ---------- glider ----------
const white = new THREE.MeshLambertMaterial({ color: 0xfdfbf5, emissive: 0x6a6660, flatShading: true }), orange = new THREE.MeshLambertMaterial({ color: 0xff6a3d, emissive: 0x551a08, flatShading: true });
const glider = new THREE.Group();
glider.rotation.order = 'YXZ';
{
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); glider.add(m); };
  add(new THREE.ConeGeometry(.5, 6.4, 6).rotateX(Math.PI / 2), white, 0, 0, 0);           // nose points along +z
  add(new THREE.BoxGeometry(12.4, .12, 1.25), white, 0, .28, .5);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(1.3, .14, 1.25), orange, s * 6.85, .28, .5);
  add(new THREE.BoxGeometry(3.2, .1, .8), white, 0, .15, -2.8);
  add(new THREE.BoxGeometry(.1, 1.2, .9), orange, 0, .7, -2.8);
}
scene.add(glider);
// wingtip trails: the last TRAIL positions of each tip, drawn as a fading line when flying fast
const TRAIL = 48, trails = [-1, 1].map(side => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
  l.frustumCulled = false; scene.add(l);
  return { side, line: l, tip: new THREE.Vector3() };
});
function updateTrails(reset) {
  glider.updateMatrixWorld();
  for (const t of trails) {
    const a = t.line.geometry.attributes.position.array;
    glider.localToWorld(t.tip.set(t.side * 7.4, .28, .5));
    if (reset) for (let i = 0; i < TRAIL; i++) t.tip.toArray(a, i * 3);
    else { a.copyWithin(3, 0, (TRAIL - 1) * 3); t.tip.toArray(a, 0); }
    t.line.geometry.attributes.position.needsUpdate = true;
    t.line.material.opacity = clamp((craft.v - 30) / 40, 0, .6);
  }
}
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x10202a, transparent: true, opacity: .35, depthWrite: false }));
scene.add(shadow);

// Flight model: speed is traded against height through pitch; bank turns; drag bleeds energy.
const G = 9.81;
export const craft = { pos: new THREE.Vector3(0, 240, 0), yaw: 0, pitch: -.05, roll: 0, v: 32 };
export function fly(c, dt, pitchIn, rollIn, lift = 0) {
  c.roll += (rollIn * 1.05 - c.roll) * Math.min(1, 3.2 * dt);
  c.pitch = clamp(c.pitch + pitchIn * .6 * dt - (pitchIn ? 0 : (c.pitch + .06) * .5 * dt), -.9, .7);
  if (c.v < 14) c.pitch -= (14 - c.v) * .12 * dt;                          // stall: the nose drops on its own
  c.yaw -= Math.sin(c.roll) * G / Math.max(c.v, 12) * 1.25 * dt;
  c.v = clamp(c.v + (-G * Math.sin(c.pitch) - (.00045 * c.v * c.v + .32 + Math.abs(c.roll) * .5)) * dt, 6, 95);
  const cp = Math.cos(c.pitch);
  c.pos.x += Math.sin(c.yaw) * cp * c.v * dt;
  c.pos.z += Math.cos(c.yaw) * cp * c.v * dt;
  c.pos.y += (Math.sin(c.pitch) * c.v + lift - Math.max(0, 14 - c.v) * .7) * dt;
}

// ---------- rings: an endless course generated one ring ahead of the last ----------
const RING_R = 22;
const ringGeo = new THREE.TorusGeometry(RING_R, 1.3, 8, 28), ringNext = new THREE.MeshBasicMaterial({ color: 0xffb21a }), ringLater = new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: .7 });
const rings = [];
function ringAfter(prev, i) {
  const yaw = prev.yaw + (hash2(i, 77) - .5) * 1.3, d = 380 + hash2(i, 191) * 160;
  const x = prev.pos.x + Math.sin(yaw) * d, z = prev.pos.z + Math.cos(yaw) * d;
  const y = clamp(prev.pos.y + (hash2(i, 5) - .5) * 90, ground(x, z) + 55, 540);
  const mesh = new THREE.Mesh(ringGeo, ringLater); mesh.position.set(x, y, z); mesh.rotation.y = yaw; scene.add(mesh);
  return { i, pos: mesh.position, yaw, mesh };
}
// Did the move from a to b go through the ring? 1 = through it, -1 = passed outside, 0 = not there yet.
export function ringPass(ring, a, b) {
  const nx = Math.sin(ring.yaw), nz = Math.cos(ring.yaw);
  const da = (a.x - ring.pos.x) * nx + (a.z - ring.pos.z) * nz, db = (b.x - ring.pos.x) * nx + (b.z - ring.pos.z) * nz;
  if (!(da < 0 && db >= 0)) return 0;
  return Math.hypot(b.x - ring.pos.x - nx * db, b.y - ring.pos.y, b.z - ring.pos.z - nz * db) < RING_R - 1 ? 1 : -1;
}
let passed = 0, chain = 0, best = +(localStorage.thermalBest || 0), home = { pos: craft.pos.clone(), yaw: 0 };
function fillRings() {
  while (rings.length < 6) rings.push(ringAfter(rings.at(-1) || { pos: new THREE.Vector3(0, 250, -60), yaw: 0 }, (rings.at(-1)?.i ?? -1) + 1));
  rings.forEach((r, n) => r.mesh.material = n === 0 ? ringNext : ringLater);
}

// ---------- input: keyboard, gamepad, touch ----------
const K = {}, touch = { id: null, x0: 0, y0: 0, p: 0, r: 0 };
addEventListener('keydown', e => {
  K[e.code] = true;
  if (e.code === 'KeyM' && !e.repeat) { muted = !muted; toast(muted ? 'Sound off' : 'Sound on'); }
  if ((e.code.startsWith('Arrow') || e.code === 'Space') && !e.target.closest?.('a, button')) e.preventDefault();      // a focused button still answers Space
});
addEventListener('keyup', e => K[e.code] = false);
addEventListener('blur', () => { for (const k in K) K[k] = false; touch.id = null; touch.p = touch.r = 0; });
document.addEventListener('visibilitychange', () => actx?.[document.hidden ? 'suspend' : 'resume']());
const stick = $('stick');
stick.addEventListener('pointerdown', e => { if (touch.id !== null) return; touch.id = e.pointerId; touch.x0 = e.clientX; touch.y0 = e.clientY; });
stick.addEventListener('pointermove', e => { if (e.pointerId === touch.id) { touch.r = clamp((e.clientX - touch.x0) / 70, -1, 1); touch.p = clamp((e.clientY - touch.y0) / 70, -1, 1); } });
for (const ev of ['pointerup', 'pointercancel']) stick.addEventListener(ev, e => { if (e.pointerId === touch.id) { touch.id = null; touch.p = touch.r = 0; } });
function readInput() {
  let p = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0) + touch.p;       // pull back = nose up
  let r = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + touch.r;
  const gp = navigator.getGamepads?.().find(g => g && g.axes.length > 1);
  if (gp) { const dz = v => Math.abs(v) < .15 ? 0 : v; p += dz(gp.axes[1]); r += dz(gp.axes[0]); }
  return [clamp(p, -1, 1), clamp(r, -1, 1)];
}

// ---------- sound: wind, a variometer that beeps faster as you climb, a quiet drone ----------
let actx, windF, windG, varioO, varioG, muted = false, master;
function audioInit() {
  actx = new AudioContext(); master = actx.createGain(); master.connect(actx.destination);
  const buf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = actx.createBufferSource(); n.buffer = buf; n.loop = true;
  windF = actx.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = .7;
  windG = actx.createGain(); windG.gain.value = 0; n.connect(windF).connect(windG).connect(master); n.start();
  varioO = actx.createOscillator(); varioO.type = 'sine'; varioG = actx.createGain(); varioG.gain.value = 0;
  varioO.connect(varioG).connect(master); varioO.start();
  for (const f of [110, 164.8, 220.6]) { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = .012; o.connect(g).connect(master); o.start(); }
}
function chime(up) {
  if (!actx) return;
  (up ? [523, 659, 784, 1046] : [330, 247]).forEach((f, i) => {
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * .07;
    o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.0001, t + .5);
    o.connect(g).connect(master); o.start(t); o.stop(t + .5);
  });
}

// ---------- HUD ----------
let toastT = 0;
function toast(s) { $('toast').textContent = s; $('toast').style.opacity = 1; toastT = 2.4; }
function showScore() { $('rings').textContent = passed; $('chain').textContent = chain > 1 ? `chain ×${chain}` : best ? `best ${best}` : ''; }

// ---------- loop ----------
let started = false, last = performance.now(), time = 0, climb = 0, toldThermal = false, trailReset = true, skyShift = 0;
const prev = new THREE.Vector3(), camGoal = new THREE.Vector3(), look = new THREE.Vector3();
function respawn(msg) {
  craft.pos.copy(home.pos); craft.yaw = home.yaw; craft.pitch = -.03; craft.roll = 0; craft.v = 32; chain = 0;
  toast(msg); chime(false); showScore(); trailReset = true;
  camera.position.set(craft.pos.x - Math.sin(craft.yaw) * 22, craft.pos.y + 7, craft.pos.z - Math.cos(craft.yaw) * 22);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; time += dt;
  if (started) {
    prev.copy(craft.pos);
    const [p, r] = readInput(), lift = liftAt(craft.pos);
    fly(craft, dt, p, r, lift);
    if (lift > 4 && !toldThermal) { toldThermal = true; toast('Thermal. Circle inside it to climb.'); }
    if (dt > 0) climb += ((craft.pos.y - prev.y) / dt - climb) * Math.min(1, 4 * dt);
    const hit = ringPass(rings[0], prev, craft.pos);
    if (hit) {
      const r0 = rings.shift();
      if (hit > 0) {
        passed++; chain++; craft.v = Math.min(95, craft.v + 12); home = { pos: r0.pos.clone(), yaw: r0.yaw };
        if (passed > best) localStorage.thermalBest = best = passed;
        chime(true); if (chain > 1 && chain % 5 === 0) toast(`${chain} in a row`);
      } else { chain = 0; toast('Missed'); }
      scene.remove(r0.mesh); fillRings(); showScore();
    }
    const gy = height(craft.pos.x, craft.pos.z);
    if (craft.pos.y < Math.max(gy, 0) + 1.2) respawn(gy > 0 ? 'Back to the last ring' : 'Splash. Back to the last ring');
  } else { craft.yaw += dt * .05; craft.pos.x += Math.sin(craft.yaw) * 20 * dt; craft.pos.z += Math.cos(craft.yaw) * 20 * dt; }

  glider.position.copy(craft.pos); glider.rotation.set(-craft.pitch, craft.yaw, craft.roll);
  updateTrails(trailReset); trailReset = false;
  const fx = Math.sin(craft.yaw), fz = Math.cos(craft.yaw);
  camGoal.set(craft.pos.x - fx * 20, craft.pos.y + 6.5 - craft.pitch * 7, craft.pos.z - fz * 20);
  camera.position.lerp(camGoal, 1 - Math.exp(-5 * dt));
  const floorY = ground(camera.position.x, camera.position.z) + 3;
  if (camera.position.y < floorY) camera.position.y = floorY;
  camera.up.set(Math.sin(craft.roll * .15) * -fz, 1, Math.sin(craft.roll * .15) * fx).normalize();
  camera.lookAt(look.set(craft.pos.x + fx * 14, craft.pos.y + 1.5, craft.pos.z + fz * 14));
  const fov = 58 + craft.v * .22;
  if (Math.abs(fov - camera.fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, 3 * dt); camera.updateProjectionMatrix(); }

  updateChunks(craft.pos.x, craft.pos.z);
  sky.position.copy(camera.position);
  sea.position.set(Math.round(craft.pos.x / 100) * 100, 0, Math.round(craft.pos.z / 100) * 100);
  placeClouds(craft.pos.x, craft.pos.z, time); flyBirds(time);
  const night = turnSky(time + skyShift); clouds.material.emissive.setScalar(.66 - night * .5);
  thermalMat.uniforms.uT.value = time; thermalMat.uniforms.uPx.value = renderer.getPixelRatio();
  const sy = ground(craft.pos.x, craft.pos.z), alt = craft.pos.y - sy;
  shadow.position.set(craft.pos.x, sy + .6, craft.pos.z); shadow.scale.setScalar(clamp(7 - alt * .012, 2.5, 7)); shadow.material.opacity = clamp(.45 - alt * .0012, .08, .45);
  rings[0].mesh.scale.setScalar(1 + Math.sin(time * 5) * .04);

  $('spd').textContent = Math.round(craft.v * 3.6); $('alt').textContent = Math.round(craft.pos.y);
  $('var').textContent = (climb >= 0 ? '+' : '') + climb.toFixed(1);
  const r0 = rings[0], bearing = Math.atan2(r0.pos.x - craft.pos.x, r0.pos.z - craft.pos.z) - craft.yaw;
  $('needle').style.rotate = -bearing + 'rad'; $('dist').textContent = Math.round(r0.pos.distanceTo(craft.pos));
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0;
  if (actx) {
    master.gain.setTargetAtTime(muted ? 0 : 1, actx.currentTime, .05);
    windF.frequency.setTargetAtTime(260 + craft.v * 14, actx.currentTime, .1); windG.gain.setTargetAtTime(started ? clamp(craft.v * .0022, 0, .16) : 0, actx.currentTime, .1);
    varioO.frequency.setTargetAtTime(520 + climb * 55, actx.currentTime, .05);
    varioG.gain.setTargetAtTime(started && climb > .6 && Math.sin(time * (9 + climb * 2.5)) > 0 ? .035 : 0, actx.currentTime, .01);
  }
  renderer.render(scene, camera);
}

craft.pos.y = Math.max(240, ground(0, 0) + 90); home.pos.copy(craft.pos);
updateChunks(craft.pos.x, craft.pos.z, true);
fillRings(); showScore();
camera.position.set(0, craft.pos.y + 7, -22);
$('go').addEventListener('click', () => { $('start').remove(); started = true; audioInit(); toast('Follow the arrow to the first ring'); });

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(height(123.4, -987.6) === height(123.4, -987.6) && Math.abs(height(400, 800) - height(400.001, 800)) < .05, 'height is deterministic and continuous');
  const a = { pos: new THREE.Vector3(0, 300, 0), yaw: 0, pitch: -.08, roll: 0, v: 30 }, e0 = G * 300 + 30 * 30 / 2;
  for (let i = 0; i < 1200; i++) fly(a, 1 / 60, 0, 0);
  console.assert(G * a.pos.y + a.v * a.v / 2 < e0 && a.pos.y < 300 && a.pos.z > 300, 'a hands-off glide loses energy and moves forward', a);
  const b = { pos: new THREE.Vector3(0, 300, 0), yaw: 0, pitch: 0, roll: 0, v: 30 };
  for (let i = 0; i < 300; i++) fly(b, 1 / 60, 0, 1);
  console.assert(b.yaw < -.5, 'banking right turns right (yaw decreases)', b.yaw);
  const ring = { pos: new THREE.Vector3(0, 100, 50), yaw: 0 };
  console.assert(ringPass(ring, new THREE.Vector3(3, 104, 49), new THREE.Vector3(3, 104, 51)) === 1, 'through the ring');
  console.assert(ringPass(ring, new THREE.Vector3(40, 100, 49), new THREE.Vector3(40, 100, 51)) === -1, 'outside the ring');
  console.assert(ringPass(ring, new THREE.Vector3(0, 100, 10), new THREE.Vector3(0, 100, 12)) === 0, 'not there yet');
  console.log('THERMAL SELFTEST DONE');
}
window.game = { craft, rings, chunks, height, set skyShift(v) { skyShift = v; } };
requestAnimationFrame(frame);
