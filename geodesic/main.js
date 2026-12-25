// Geodesic: a ball of triangles is one face of an icosahedron, cut into smaller triangles, pushed out to the sphere, and repeated twenty times.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);

// ---------- the solid ----------
const PHI = (1 + Math.sqrt(5)) / 2, unit = p => { const l = Math.hypot(...p); return p.map(c => c / l); };
// The twelve corners of an icosahedron on a sphere of radius 1, and its twenty faces.
export const CORNERS = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map(unit);
export const FACES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
// One face with each side cut into `n` parts: its points (flat, on the face; `ij` says how far each stands from corner A towards B and C), and the edges and small triangles between them as pairs and triples of point numbers.
export function cut(face, n) {
  const [A, B, C] = face.map(k => CORNERS[k]), at = (i, j) => i * (n + 1) - i * (i - 1) / 2 + j, pts = [], ij = [], edges = [], tris = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) ij.push([i, j]), pts.push(A.map((a, k) => (a * (n - i - j) + B[k] * i + C[k] * j) / n));
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
    const p = at(i, j), q = at(i + 1, j), r = at(i, j + 1); edges.push([p, q], [q, r], [r, p]); tris.push([p, q, r]);      // every edge belongs to exactly one triangle that points the way the face does
    if (i + j < n - 1) tris.push([q, at(i + 1, j + 1), r]);
  }
  return { pts, ij, edges, tris };
}
// A flat point moved `round` of the way out to the sphere (0 leaves it on the face, 1 puts it on the sphere).
export const push = (p, round) => { const u = unit(p); return p.map((c, k) => c + (u[k] - c) * round); };
// The whole ball at frequency n: how many corners, struts and triangles, and the different strut lengths as parts of the radius, each with how many of it.
export function census(n) {
  const key = p => p.map(c => Math.round(c * 1e5)).join(','), corners = new Set(), struts = new Map(), kinds = new Map();
  for (const f of FACES) { const { pts, edges } = cut(f, n), on = pts.map(p => push(p, 1)); on.forEach(p => corners.add(key(p))); for (const [a, b] of edges) struts.set(key(on[a].map((c, k) => (c + on[b][k]) / 2)), Math.hypot(...on[a].map((c, k) => c - on[b][k]))); }
  for (const len of struts.values()) { const k = len.toFixed(4); kinds.set(k, (kinds.get(k) || 0) + 1); }      // told apart to a ten-thousandth of the radius
  return { corners: corners.size, struts: struts.size, triangles: 20 * n * n, kinds: [...kinds].map(([len, count]) => ({ len: +len, count })).sort((a, b) => a.len - b.len) };
}
const LETTERS = 'ABCDEFGHIJ';

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('ball');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'pins']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
renderer.setClearColor(ground);
const MAX = 3200, ruled = (color, order) => { const m = new LineMaterial({ color, linewidth: 2, depthTest: false }), l = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(MAX * 6)), m); l.frustumCulled = false; l.renderOrder = order; scene.add(l); return l; };
const others = ruled(ink, 0), own = ruled(ground, 2);                      // nineteen faces ruled in ink; the one face filled in ink, with its cuts ruled in the wall's colour
const fill = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide, depthTest: false })); fill.renderOrder = 1; fill.frustumCulled = false; scene.add(fill);

// ---------- state ----------
let n = 3, round = 1, parts = FACES.map(f => cut(f, n)), count = census(n), zoom = 200, cx = 0, cy = 0, drag = null, dirty = true, facing = true, touched = false, spoken = '';
const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.45, .5, 0)), v = new THREE.Vector3(), keys = new Set();
// The face that is filled: whichever starts most squarely facing the visitor.
const OWN = FACES.map((f, i) => [f.reduce((z, k) => z + v.set(...CORNERS[k]).applyQuaternion(turn).z, 0), i]).sort((p, q) => q[0] - p[0])[0][1];

// Is the strut between points a and b of a face part of the icosahedron's own edge?
const rim = (ij, a, b) => (!ij[a][0] && !ij[b][0]) || (!ij[a][1] && !ij[b][1]) || (ij[a][0] + ij[a][1] === n && ij[b][0] + ij[b][1] === n);
function draw() {
  dirty = false;
  const a0 = others.geometry.attributes.instanceStart.data.array, a1 = own.geometry.attributes.instanceStart.data.array, k = [0, 0], solid = [], labels = [], gap = 3 / zoom; let square = 0;
  parts.forEach(({ pts, ij, edges, tris }, f) => {
    const at = pts.map(p => { v.set(...push(p, round)).applyQuaternion(turn); return [v.x, v.y, v.z]; }), mine = f === OWN, arr = mine ? a1 : a0, w = mine ? 1 : 0;
    const seg = (x1, y1, z1, x2, y2, z2) => { if (k[w] < MAX) arr.set([x1, y1, z1, x2, y2, z2], k[w]++ * 6); };
    for (const [a, b, c] of tris) {                                       // a small triangle is ruled only if it faces the visitor: on a ball that is all the hidden-line removal there is
      const P = at[a], Q = at[b], R = at[c], nz = (Q[0] - P[0]) * (R[1] - P[1]) - (Q[1] - P[1]) * (R[0] - P[0]), nx = (Q[1] - P[1]) * (R[2] - P[2]) - (Q[2] - P[2]) * (R[1] - P[1]), ny = (Q[2] - P[2]) * (R[0] - P[0]) - (Q[0] - P[0]) * (R[2] - P[2]);
      const out = nx * (P[0] + Q[0] + R[0]) + ny * (P[1] + Q[1] + R[1]) + nz * (P[2] + Q[2] + R[2]) > 0 ? 1 : -1; if (nz * out <= 1e-9) continue;
      if (mine) solid.push(...P, ...Q, ...R);
      for (const [u, t] of [[a, b], [b, c], [c, a]]) {
        const U = at[u], T = at[t];
        if (!rim(ij, u, t)) { seg(...U, ...T); continue; }
        const dx = T[0] - U[0], dy = T[1] - U[1], l = Math.hypot(dx, dy) || 1, ox = -dy / l * gap, oy = dx / l * gap;      // an edge of the icosahedron itself is ruled double, so the twenty faces can still be told apart on the ball
        seg(U[0] + ox, U[1] + oy, U[2], T[0] + ox, T[1] + oy, T[2]); seg(U[0] - ox, U[1] - oy, U[2], T[0] - ox, T[1] - oy, T[2]);
      }
    }
    if (mine) {
      square = at.reduce((z, p) => z + p[2], 0) / at.length;            // how squarely the filled face looks at the visitor
      if (square > .62 && round > .98 && count.kinds[0].len * zoom > 46) for (const [a, b] of edges) {      // (and only while a strut is long enough on the screen to carry one)      // its struts wear the letters of their lengths: all of them while they are few, one sixth of the face (the rest repeat it) when they are many
        const m = [0, 1].map(c => (ij[a][c] + ij[b][c]) / 2), wA = n - m[0] - m[1];
        if (n <= 3 || (wA >= m[0] - 1e-9 && m[0] >= m[1] - 1e-9)) labels.push([(at[a][0] + at[b][0]) / 2, (at[a][1] + at[b][1]) / 2, Math.hypot(...push(pts[a], 1).map((c, i) => c - push(pts[b], 1)[i]))]);
      }
    }
  });
  fill.geometry.setAttribute('position', new THREE.Float32BufferAttribute(solid, 3)); fill.visible = solid.length > 0;
  others.geometry.instanceCount = k[0]; others.geometry.attributes.instanceStart.data.needsUpdate = true; own.geometry.instanceCount = k[1]; own.geometry.attributes.instanceStart.data.needsUpdate = true; own.visible = k[1] > 0;
  const pins = $('pins').children;
  for (let i = 0; i < pins.length; i++) { const l = labels[i]; pins[i].hidden = !l; if (l) { pins[i].textContent = LETTERS[count.kinds.reduce((best, kd, i) => Math.abs(kd.len - l[2]) < Math.abs(count.kinds[best].len - l[2]) ? i : best, 0)]; pins[i].style.left = cx + l[0] * zoom + 'px'; pins[i].style.top = cy - l[1] * zoom + 'px'; } }
  if ((square > 0) !== facing) { facing = square > 0; tell(); }
  renderer.render(scene, camera);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, w = side ? rail.left : innerWidth;
  zoom = Math.max(60, Math.min(w - 24, bottom - top) / 2 / 1.02); cx = w / 2; cy = (top + bottom) / 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); for (const l of [others, own]) l.material.resolution.set(innerWidth, innerHeight);
  camera.left = -cx / zoom; camera.right = (innerWidth - cx) / zoom; camera.top = cy / zoom; camera.bottom = -(innerHeight - cy) / zoom; camera.updateProjectionMatrix();
  draw();
}
function tell() {
  const k = count.kinds, flat = round === 0 || n === 1;
  $('readout').innerHTML = `<span>${n * n} ${n === 1 ? 'triangle' : 'triangles'} a face</span> <span>${count.triangles} in the ball</span> <span>${count.struts} struts${round === 1 ? ` of ${k.length} ${k.length === 1 ? 'length' : 'lengths'}` : round === 0 ? ', all one length' : ', their lengths changing'}</span>`;
  $('round').disabled = n === 1;                                          // an uncut face has nothing to push: its three corners are on the sphere already
  $('roundv').textContent = n === 1 ? 'nothing to push' : round === 0 ? 'flat' : round === 1 ? 'round' : Math.round(round * 100) + '%'; $('round').setAttribute('aria-valuetext', round === 0 ? 'flat: the faces of the icosahedron' : round === 1 ? 'round: every corner on the sphere' : `${Math.round(round * 100)}% of the way out to the sphere`);
  const text = (n === 1 ? 'The icosahedron itself: twenty flat faces, thirty edges of one length, and its twelve corners on the sphere already. Cut each side into parts to make it rounder.'
    : round < 1 ? `Each face cut into ${n * n}${round ? ' and pushed part of the way out' : ', and still flat: every strut the same length'}. Push it all the way and every corner stands on the sphere.`
      : `On the sphere. Strut lengths as parts of the radius: ${k.map((kd, i) => `${LETTERS[i]} ${kd.len.toFixed(4)} × ${kd.count}`).join(', ')}.`)
    + (facing ? '' : ' The filled face is round the back: turn the ball to bring it home.') + (touched ? '' : ' Pull the slider back to flatten the ball; drag it to turn it.');
  if (text !== spoken) $('said').textContent = spoken = text;             // said only when it changes, so a slider held down does not repeat it
  canvas.setAttribute('aria-label', `A ball built of triangles, seen from one side: the twenty faces of an icosahedron, ${n === 1 ? 'each left whole' : `each cut into ${n * n} smaller triangles${round === 1 ? ' with every corner pushed out to the sphere' : round ? ' and pushed part of the way out to the sphere' : ', still flat'}`}. One face is filled. ${count.corners} corners, ${count.struts} struts, ${count.triangles} triangles. Drag, or use the arrow keys, to turn it.`);
}
function set() { parts = FACES.map(f => cut(f, n)); count = census(n); tell(); dirty = true; }

// ---------- hands ----------
const spin = (dx, dy) => { touched = true; turn.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dy, dx, 0))).normalize(); dirty = true; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still turns */ } drag = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => { if (!drag || !e.isPrimary) return; spin((e.clientX - drag[0]) / zoom, (e.clientY - drag[1]) / zoom); drag = [e.clientX, e.clientY]; });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });
canvas.addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); keys.add(e.key); } });
addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear());
$('rail').addEventListener('input', e => { if (e.target.id === 'round') { touched = true; round = e.target.value / 100; tell(); dirty = true; } });
$('rail').addEventListener('change', e => { if (e.target.name === 'freq') { n = +e.target.value; set(); } });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (keys.size) spin(((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * dt * 1.4, ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * dt * 1.4);
  if (dirty) draw();
}
for (let i = 0; i < 24; i++) { const el = document.createElement('span'); el.className = 'pin'; el.hidden = true; $('pins').append(el); }
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (let f = 1; f <= 6; f++) { const c = census(f); console.assert(c.corners === 10 * f * f + 2 && c.struts === 30 * f * f && c.triangles === 20 * f * f && c.corners - c.struts + c.triangles === 2, `frequency ${f}: corners less struts plus triangles makes two, as for any ball`); console.assert(c.kinds.reduce((s, k) => s + k.count, 0) === c.struts, 'every strut is of one of the lengths listed'); }
  console.assert(census(1).kinds.length === 1 && Math.abs(census(1).kinds[0].len - 1.0515) < 1e-3, 'the icosahedron has one length of edge, a little more than its radius');
  const two = census(2).kinds, three = census(3).kinds; console.assert(two.length === 2 && Math.abs(two[0].len - .5465) < 1e-3 && Math.abs(two[1].len - .618) < 1e-3 && two[0].count === 60 && two[1].count === 60, 'frequency two needs two lengths, sixty of each');
  console.assert(three.length === 3 && Math.abs(three[0].len - .3486) < 1e-3 && Math.abs(three[1].len - .4035) < 1e-3 && Math.abs(three[2].len - .4124) < 1e-3 && three.map(k => k.count).join() === '60,90,120', 'frequency three needs three: the dome builder\'s A, B and C');
  const one = cut(FACES[0], 3); console.assert(one.pts.length === 10 && one.edges.length === 18 && one.tris.length === 9, 'a face cut three ways has ten points, eighteen edges and nine triangles');
  console.assert(Math.abs(Math.hypot(...push([.3, .2, .1], 1)) - 1) < 1e-9 && push([.3, .2, .1], 0).join() === '0.3,0.2,0.1', 'pushed all the way a point is on the sphere, and not at all it stays put');
  console.log('GEODESIC SELFTEST DONE', $('readout').textContent);
}
window.geodesic = { cut, push, census, get n() { return n; }, get round() { return round; }, turn };
