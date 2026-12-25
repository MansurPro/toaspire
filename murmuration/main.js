// Murmuration: a starling flock simulated on the GPU. Every bird reads every other bird each frame (brute force, no grid).
import * as THREE from 'three/webgpu';
import { Fn, If, Loop, Continue, instancedArray, instanceIndex, uniform, uint, float, vec3, hash, positionLocal, normalize, cross, length, dot, max, clamp, sin, time } from 'three/tsl';
import WebGPU from 'three/addons/capabilities/WebGPU.js';

const $ = id => document.getElementById(id);
const fail = () => { $('nogpu').style.display = 'grid'; for (const id of ['title', 'rules', 'back']) $(id).style.display = 'none'; };
const asked = +new URLSearchParams(location.search).get('n');
const COUNT = [2048, 4096, 8192].includes(asked) ? asked : 4096;
for (const a of document.querySelectorAll('#flock a')) if (a.getAttribute('href') === '?n=' + COUNT) a.setAttribute('aria-current', 'true');

if (!WebGPU.isAvailable()) { fail(); throw new Error('WebGPU is not available'); }
const renderer = new THREE.WebGPURenderer({ antialias: true, requiredLimits: { maxStorageBuffersInVertexStage: 2 } });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.prepend(renderer.domElement);
await renderer.init();
if (renderer.backend.isWebGPUBackend !== true) { fail(); throw new Error('three.js fell back to WebGL2'); }   // the compute pass below has no WebGL path

// ---------- dusk ----------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 1, 3000);
{
  const g = new THREE.SphereGeometry(1500, 32, 24), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const stops = [[-1, 0x241a3a], [0, 0xff9a5c], [.07, 0xf0667a], [.22, 0x8a4a92], [.5, 0x2c2a66], [1, 0x12143a]];
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / 1500; let k = 0; while (k < stops.length - 2 && h > stops[k + 1][0]) k++;
    const [h0, c0] = stops[k], [h1, c1] = stops[k + 1];
    c.setHex(c0).lerp(new THREE.Color(c1), THREE.MathUtils.clamp((h - h0) / (h1 - h0), 0, 1)).toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sun = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshBasicMaterial({ color: 0xffe2b0 })); sun.position.set(0, 46, -1400); scene.add(sun);
  const land = new THREE.Mesh(new THREE.CircleGeometry(1500, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x15102a })); land.position.y = -42; scene.add(land);
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0x15102a }), 260), M = new THREE.Matrix4();
  for (let i = 0; i < 260; i++) { const a = Math.random() * 6.283, r = 330 + Math.random() * 520, s = 9 + Math.random() * 26; trees.setMatrixAt(i, M.makeScale(s * .35, s, s * .35).setPosition(Math.cos(a) * r, -42, Math.sin(a) * r)); }
  scene.add(trees);
}

// ---------- the flock ----------
const positions = instancedArray(COUNT, 'vec3'), velocities = instancedArray(COUNT, 'vec3');
const dt = uniform(0), cohesion = uniform(1.1), align = uniform(2.6), apart = uniform(26);
const lure = uniform(new THREE.Vector3()), rayO = uniform(new THREE.Vector3()), rayD = uniform(new THREE.Vector3(0, 0, -1)), fear = uniform(0), fearR = uniform(22);
const SEE = 11, NEAR = 3.2, ROOST = new THREE.Vector3(150, 42, 150), SLOW = 16, FAST = 34;

const rand = k => hash(instanceIndex.mul(6).add(k)).sub(0.5);
const computeInit = Fn(() => {
  positions.element(instanceIndex).assign(vec3(rand(0).mul(180), rand(1).mul(50), rand(2).mul(180)));
  velocities.element(instanceIndex).assign(vec3(rand(3), rand(4).mul(.3), rand(5)).mul(40));
})().compute(COUNT);

const computeVelocity = Fn(() => {
  const self = instanceIndex.toConst();
  const p = positions.element(self).toVar(), v = velocities.element(self).toVar();
  const centre = vec3(0).toVar(), heading = vec3(0).toVar(), push = vec3(0).toVar(), n = float(0).toVar();
  Loop({ start: uint(0), end: uint(COUNT), type: 'uint', condition: '<' }, ({ i }) => {
    If(i.equal(self), () => { Continue(); });
    const d = positions.element(i).sub(p).toVar(), d2 = dot(d, d).toVar();
    If(d2.lessThan(SEE * SEE), () => {
      centre.addAssign(d); heading.addAssign(velocities.element(i)); n.addAssign(1);
      If(d2.lessThan(NEAR * NEAR), () => { push.subAssign(d.div(d2.add(.05))); });
    });
  });
  If(n.greaterThan(0), () => {
    v.addAssign(centre.div(n).mul(cohesion).mul(dt));                      // stay close: drift to the middle of the birds in view
    v.addAssign(heading.div(n).sub(v).mul(align).mul(dt));                 // fly in step: match their heading
  });
  v.addAssign(push.mul(apart).mul(dt));                                    // keep apart
  v.addAssign(normalize(lure.sub(p).add(vec3(.001))).mul(9).mul(dt));      // a slow wandering point keeps the whole flock turning
  const over = max(length(p.div(vec3(ROOST.x, ROOST.y, ROOST.z))).sub(1), 0);
  v.subAssign(p.mul(over).mul(1.6).mul(dt));                               // stay over the roost
  const away = p.sub(rayO.add(rayD.mul(dot(p.sub(rayO), rayD)))).toVar(), ad = length(away).toVar();
  If(ad.lessThan(fearR), () => { v.addAssign(away.div(ad.add(.01)).mul(fearR.sub(ad)).mul(fear).mul(dt)); });   // the falcon's line of flight
  const speed = length(v).toVar();
  v.assign(v.div(speed.add(.0001)).mul(clamp(speed, SLOW, FAST)));
  velocities.element(self).assign(v);
})().compute(COUNT);

const computePosition = Fn(() => {
  positions.element(instanceIndex).addAssign(velocities.element(instanceIndex).mul(dt));
})().compute(COUNT);

// two triangles per bird; the wingtips (y = 1 in the model) beat, each bird on its own phase
const wing = new THREE.BufferGeometry();
wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .7, 1.6, 1, -.12, 0, 0, -.45, 0, 0, .7, 0, 0, -.45, -1.6, 1, -.12], 3));
const feathers = new THREE.MeshBasicNodeMaterial({ color: 0x120e22, side: THREE.DoubleSide });
feathers.positionNode = Fn(() => {
  const f = normalize(velocities.element(instanceIndex)).toVar();
  const r = normalize(cross(vec3(0, 1, 0), f)).toVar(), u = cross(f, r);
  const beat = sin(time.mul(13).add(hash(instanceIndex).mul(6.283))).mul(.55);
  return r.mul(positionLocal.x).add(u.mul(positionLocal.y.mul(beat))).add(f.mul(positionLocal.z)).add(positions.element(instanceIndex));
})();
const flock = new THREE.InstancedMesh(wing, feathers, COUNT);
flock.frustumCulled = false; scene.add(flock);

// ---------- the falcon ----------
const ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
let hunting = false, stoop = 0;
addEventListener('pointermove', e => { if (e.target.closest?.('.hud')) return; ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); hunting = true; });
addEventListener('pointerdown', e => { if (!e.target.closest?.('.hud')) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); hunting = true; stoop = 1; } });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerType === 'touch') hunting = false; });     // a lifted finger is a falcon gone
document.documentElement.addEventListener('mouseleave', () => hunting = false);
for (const [id, u] of [['r-c', cohesion], ['r-a', align], ['r-s', apart]]) $(id).addEventListener('input', e => u.value = +e.target.value);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ---------- loop ----------
renderer.compute(computeInit);
let last = performance.now(), t = 0, frames = 0, slow = 0;
renderer.setAnimationLoop(async () => {
  const now = performance.now(), raw = (now - last) / 1000, step = Math.min(raw, 1 / 30); last = now; t += step;
  // if the machine cannot keep up, say so once and point at a smaller flock
  if (COUNT > 2048 && frames > 60 && (slow = raw > .034 ? slow + 1 : Math.max(0, slow - 2)) > 90) { $('slow').hidden = false; slow = -1e9; }
  camera.position.set(Math.sin(t * .03) * 225, -24, Math.cos(t * .03) * 225); camera.lookAt(0, 30, 0);   // low, looking up: mostly sky
  lure.value.set(Math.sin(t * .21) * 95, Math.sin(t * .33) * 20 + 8, Math.cos(t * .17) * 95);
  ray.setFromCamera(ndc, camera); rayO.value.copy(ray.ray.origin); rayD.value.copy(ray.ray.direction);
  stoop *= Math.exp(-step * 2.2);
  fear.value = hunting ? 7 + stoop * 16 : 0; fearR.value = 20 + stoop * 26;
  dt.value = step;
  renderer.compute(computeVelocity); renderer.compute(computePosition);
  renderer.render(scene, camera);

  // self-check: open index.html?test (reads the bird positions back from the GPU once)
  if (++frames === 120 && location.search.includes('test')) {
    const a = new Float32Array(await renderer.getArrayBufferAsync(positions.value));     // vec3 storage is padded to 4 floats
    let far = 0, bad = 0, sx = 0;
    for (let i = 0; i < COUNT; i++) { const x = a[i * 4], y = a[i * 4 + 1], z = a[i * 4 + 2]; if (![x, y, z].every(Number.isFinite)) bad++; far = Math.max(far, Math.hypot(x, y, z)); sx += Math.abs(x); }
    console.assert(bad === 0, 'every bird has a finite position', bad);
    console.assert(far < 420 && sx / COUNT > 1, 'the flock stays over the roost and has not collapsed to a point', far, sx / COUNT);
    console.log(`MURMURATION SELFTEST DONE birds=${COUNT} far=${far.toFixed(0)}`);
  }
});
