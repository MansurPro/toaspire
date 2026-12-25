// Stool: a drafting sheet for a wooden stool. Four views of one model, and a cut list worked out from the same numbers.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);

// ---------- the stool, in millimetres ----------
const WIDE = 340, THICK = 30, LEG = 32, BAR = 22;                        // the seat across its flats, its thickness, the legs' square section, the stretchers' square section
// Which way leg `i` of `n` stands from the middle. Three legs are turned so that one points straight back and the front view is symmetric.
export const bearing = (i, n) => (i + .5) / n * 2 * Math.PI + (n === 3 ? Math.PI / 6 : 0);
// How far the eight-sided seat reaches from its middle in direction `phi`: 170 square on to a flat, 184 towards a corner.
export const seatReach = phi => { let r = 0; for (let k = 0; k < 8; k++) r = Math.max(r, WIDE / 2 / Math.cos(Math.PI / 8) * Math.cos(phi - Math.PI / 8 - k * Math.PI / 4)); return r; };
// Everything the sheet needs to know about a stool with `n` legs, a seat `high` off the floor and legs splayed `splay` degrees.
export function plan(n, high, splay) {
  const rad = splay * Math.PI / 180, drop = high - THICK, t = Math.tan(rad), top = WIDE * (n === 3 ? .4 : .42);      // how far the legs come down, and how far out from the middle each one meets the seat
  const foot = top + drop * t, rung = drop * .35, at = top + (drop - rung) * t;      // how far out each foot stands, how high the stretchers sit, and how far out the legs are there
  let margin = Infinity;                                                // a stool tips over the line between two neighbouring feet: how far that line stands outside the seat's edge, at its worst
  for (let i = 0; i < n; i++) margin = Math.min(margin, foot * Math.cos(Math.PI / n) + LEG / 2 - seatReach((bearing(i, n) + bearing(i + 1, n)) / 2));
  const xs = Array.from({ length: n }, (_, i) => Math.cos(bearing(i, n)) * foot);
  return {
    n, high, splay, drop, top, foot, rung, at, length: drop / Math.cos(rad), chord: 2 * at * Math.sin(Math.PI / n),
    leg: Math.round(drop / Math.cos(rad)),                               // a leg, measured along one edge; both ends are cut parallel at the splay
    bar: Math.round(2 * at * Math.sin(Math.PI / n) - LEG * (Math.sin(Math.PI / n) + Math.cos(Math.PI / n))),      // a stretcher between the legs' near corners, before its tenons
    margin: Math.round(margin), spread: Math.round(Math.max(...xs) - Math.min(...xs)),      // spread: feet apart, centre to centre, as the front view sees them
  };
}
export const cutList = s => [
  [s.n, 'legs', `${LEG} × ${LEG}`, `${s.leg} along an edge${s.splay ? `, both ends cut parallel at ${s.splay}°` : ', ends square'}`],
  [s.n, 'stretchers', `${BAR} × ${BAR}`, `${s.bar} between the legs, plus tenons`],
  [1, 'seat', `${WIDE} across the flats`, `${THICK} thick`],
];
export const stands = s => s.margin >= 0 ? `Won't tip: the feet stand ${s.margin} mm outside the seat's edge` : `Can tip: the feet stop ${-s.margin} mm inside the seat's edge, so weight on the rim can tip it`;

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('sheet');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'pins']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene();
renderer.setClearColor(ground); renderer.autoClear = false;
const rule = new LineMaterial({ color: ink, linewidth: 2 }), paper = new THREE.MeshBasicMaterial({ color: ground, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });      // faces are the paper's own colour: they only hide the lines behind them
const U = .01;                                                          // drawing units to a millimetre
const model = new THREE.Group(), marks = new THREE.Group(); scene.add(model, marks);
const part = (geo, out) => {                                            // a solid drawn as its edges; `out` is the way it travels when the stool is pulled apart
  const m = new THREE.Mesh(geo, paper); m.add(new LineSegments2(new LineSegmentsGeometry().setPositions(new THREE.EdgesGeometry(geo, 20).attributes.position.array), rule));
  m.userData.out = out; m.userData.home = new THREE.Vector3(); model.add(m); return m;
};
const lineOf = (pts, layer) => { const l = new LineSegments2(new LineSegmentsGeometry().setPositions(pts), rule); l.layers.set(layer); l.frustumCulled = false; marks.add(l); return l; };
const Y = new THREE.Vector3(0, 1, 0);
let s = plan(4, 450, 12), apart = 0, yaw = .7, dims = {};
function build() {
  for (const g of [model, marks]) { for (const m of g.children) { m.geometry.dispose(); m.children[0]?.geometry.dispose(); } g.clear(); }
  const seat = part(new THREE.CylinderGeometry(WIDE / 2 / Math.cos(Math.PI / 8) * U, WIDE / 2 / Math.cos(Math.PI / 8) * U, THICK * U, 8).rotateY(Math.PI / 8), new THREE.Vector3(0, 1, 0));
  seat.userData.home.set(0, (s.drop + THICK / 2) * U, 0);
  const t = Math.tan(s.splay * Math.PI / 180);
  for (let i = 0; i < s.n; i++) {
    const a = bearing(i, s.n), dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const up = new THREE.Vector3(Math.cos(a) * (s.top - s.foot), s.drop, Math.sin(a) * (s.top - s.foot)).normalize();      // from foot to seat
    const box = new THREE.BoxGeometry(LEG * U, s.length * U, LEG * U), at = box.attributes.position;
    for (let k = 0; k < at.count; k++) at.setY(k, at.getY(k) - at.getX(k) * t);      // both ends cut parallel at the splay, so the foot sits flat on the floor and the top flat under the seat
    const leg = part(box, dir);
    leg.quaternion.setFromUnitVectors(Y, up).multiply(new THREE.Quaternion().setFromAxisAngle(Y, -a)); leg.userData.home.set(dir.x * (s.top + s.foot) / 2 * U, s.drop / 2 * U, dir.z * (s.top + s.foot) / 2 * U);
    const b = bearing(i + 1, s.n), mid = (a + b) / 2, away = new THREE.Vector3(Math.cos(mid), 0, Math.sin(mid));      // the stretcher to the next leg round, drawn centre to centre so the legs' faces hide its ends
    const bar = part(new THREE.BoxGeometry(BAR * U, s.chord * U, BAR * U), away.clone().multiplyScalar(1.7));
    bar.quaternion.setFromUnitVectors(Y, new THREE.Vector3(Math.cos(b) - Math.cos(a), 0, Math.sin(b) - Math.sin(a)).normalize()); bar.userData.home.copy(away).multiplyScalar(s.at * Math.cos(Math.PI / s.n) * U).setY(s.rung * U);
  }
  const reach = Math.max(s.foot, WIDE / 2) * U + .7, half = WIDE / 2 * U, hi = s.high * U, k = .1;
  const xs = Array.from({ length: s.n }, (_, i) => Math.cos(bearing(i, s.n)) * s.foot * U), x0 = Math.min(...xs), x1 = Math.max(...xs);
  dims = { reach, x0, x1 };
  lineOf([-7, 0, 0, 7, 0, 0], 1); lineOf([0, 0, -7, 0, 0, 7], 2);          // the floor, in the front view and the side view
  // Dimensions: a line with a tick at each end, and witness lines carrying it out from what it measures.
  lineOf([-reach, 0, 0, -reach, hi, 0, -reach - k, 0, 0, -reach + k, 0, 0, -reach - k, hi, 0, -reach + k, hi, 0, -half - .08, hi, 0, -reach - k, hi, 0], 1);      // seat height, front view
  lineOf([x0, -.42, 0, x1, -.42, 0, x0, -.42 - k, 0, x0, -.42 + k, 0, x1, -.42 - k, 0, x1, -.42 + k, 0, x0, -.06, 0, x0, -.42 - k, 0, x1, -.06, 0, x1, -.42 - k, 0], 1);      // feet apart, front view
  lineOf([-half, 0, -reach, half, 0, -reach, -half, 0, -reach - k, -half, 0, -reach + k, half, 0, -reach - k, half, 0, -reach + k, -half, 0, -half * .42 - .08, -half, 0, -reach - k, half, 0, -half * .42 - .08, half, 0, -reach - k], 3);      // seat across the flats, plan
  pose();
}
function pose() {
  for (const m of model.children) m.position.copy(m.userData.home).addScaledVector(m.userData.out, apart * 1.5);
  marks.children.forEach((l, i) => { l.visible = i < 2 || !apart; }); for (const id of ['pinHigh', 'pinWide', 'pinFeet']) $(id).hidden = !!apart;      // the dimensions belong to the stool put together
}

// ---------- the four views ----------
const cam = () => new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
const views = [
  { name: 'pinPlan', cam: cam(), eye: [0, 1, 0], up: [0, 0, -1], layer: 3, mid: () => [0, 0, 0] },
  { name: 'pinFront', cam: cam(), eye: [0, 0, 1], up: [0, 1, 0], layer: 1, mid: () => [0, s.high * U / 2, 0] },
  { name: 'pinSide', cam: cam(), eye: [1, 0, 0], up: [0, 1, 0], layer: 2, mid: () => [0, s.high * U / 2, 0] },
  { name: 'pinTurn', cam: cam(), eye: [0, 0, 0], up: [0, 1, 0], layer: 4, mid: () => [0, s.high * U / 2, 0] },      // the pictorial view: its eye is set from the yaw
];
let cells = [];
const pin = (id, v, x, y, z, text) => {                                 // stand a word on a point of one view
  const p = new THREE.Vector3(x, y, z).project(v.cam), el = $(id); if (text != null) el.textContent = text;
  el.style.left = v.rect.x + (p.x + 1) / 2 * v.rect.w + 'px'; el.style.top = v.rect.y + (1 - p.y) / 2 * v.rect.h + 'px';
};
function draw() {
  renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true);
  views.forEach((v, i) => {
    const r = v.rect = cells[i], z = v.zoom, m = v.mid(); if (i === 3) v.eye = [Math.sin(yaw), .62, Math.cos(yaw)];
    v.cam.left = -r.w / 2 / z; v.cam.right = r.w / 2 / z; v.cam.top = r.h / 2 / z; v.cam.bottom = -r.h / 2 / z;
    v.cam.position.set(m[0] + v.eye[0] * 20, m[1] + v.eye[1] * 20, m[2] + v.eye[2] * 20); v.cam.up.set(...v.up); v.cam.lookAt(...m); v.cam.updateProjectionMatrix(); v.cam.updateMatrixWorld();
    v.cam.layers.set(0); v.cam.layers.enable(v.layer);
    renderer.setViewport(r.x, innerHeight - r.y - r.h, r.w, r.h); renderer.setScissor(r.x, innerHeight - r.y - r.h, r.w, r.h); rule.resolution.set(r.w, r.h);
    renderer.render(scene, v.cam);
    $(v.name).style.left = r.x + r.w / 2 + 'px'; $(v.name).style.top = r.y + r.h - 12 + 'px';      // each view's name stands under it
  });
  pin('pinHigh', views[1], -dims.reach, s.high * U / 2, 0, s.high); pin('pinFeet', views[1], (dims.x0 + dims.x1) / 2, -.42, 0, s.spread); pin('pinWide', views[0], 0, 0, -dims.reach, WIDE);
}
function resize() {
  const top = Math.max(...[...document.querySelectorAll('.intro, .readout')].map(el => el.getBoundingClientRect().bottom)) + 8, bottom = document.querySelector('.rail').getBoundingClientRect().top - 8;
  const w = innerWidth - 24, h = Math.max(120, bottom - top), row = w / h > 2.4, cols = row ? 4 : 2, rows = row ? 1 : 2, ch = h / rows, cw = Math.min(w / cols, ch * 1.15), x0 = (innerWidth - cols * cw) / 2;      // a wide sheet lays the four views in a row; otherwise two by two, plan above front; the views keep together as one sheet
  const order = row ? [0, 1, 2, 3] : [0, 3, 1, 2];                        // which view sits in each cell, reading across then down
  cells = []; order.forEach((v, k) => { cells[v] = { x: x0 + (k % cols) * cw, y: top + Math.floor(k / cols) * ch, w: cw, h: ch }; });
  const zoom = Math.min(cw / 7.4, ch / 10); views.forEach((v, i) => { v.zoom = zoom * (i === 3 ? .88 : 1); });      // one scale for the three flat views, so they agree; room for the tallest stool, its dimensions and the view's name
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- hands ----------
const spoken = () => `Cut list in millimetres: ${cutList(s).map(r => `${r[0]} ${r[1]}, ${r[2]}, ${r[3]}`).join('; ')}. ${stands(s)}.${s.n === 3 ? ' Three legs never rock on an uneven floor.' : ''}`;
function tell() {
  $('readout').innerHTML = `<span>Seat ${s.high} high</span> <span>legs ${s.leg}</span> <span>${s.margin >= 0 ? "won't tip" : 'can tip'}: feet ${Math.abs(s.margin)} mm ${s.margin >= 0 ? 'outside' : 'inside'} the seat's edge</span>`;
  $('highv').textContent = s.high + ' mm'; $('splayv').textContent = s.splay + '°'; $('apartv').textContent = apart ? Math.round(apart * 100) + '%' : 'together';
  $('high').setAttribute('aria-valuetext', `${s.high} millimetres`); $('splay').setAttribute('aria-valuetext', `${s.splay} degrees`); $('apart').setAttribute('aria-valuetext', apart ? `${Math.round(apart * 100)} percent apart` : 'together');
  $('cut').innerHTML = cutList(s).map(r => `<tr><td>${r[0]}</td><th scope="row">${r[1]}</th><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('');
  $('note').textContent = `${s.n === 3 ? 'Three legs never rock on an uneven floor. ' : ''}Joints are not drawn: allow for tenons, and stagger the stretchers where two meet in a leg.`;
}
const remake = () => { s = plan(+document.querySelector('input[name=legs]:checked').value, +$('high').value, +$('splay').value); build(); tell(); draw(); };
const say = () => { $('said').textContent = spoken(); };                 // spoken once a control comes to rest, not at every step of a slider
$('rail').addEventListener('submit', e => e.preventDefault());
for (const r of document.querySelectorAll('input[name=legs]')) r.addEventListener('change', () => { remake(); say(); });
for (const id of ['high', 'splay']) { $(id).addEventListener('input', remake); $(id).addEventListener('change', say); }
$('apart').addEventListener('input', e => { apart = e.target.value / 100; pose(); tell(); draw(); });
const over = e => { const r = cells[3]; return r && e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h; };      // only the pictorial view turns
let grip = null;
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || !over(e)) return; grip = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = grip != null ? 'grabbing' : over(e) ? 'grab' : ''; if (grip == null || !e.isPrimary) return; yaw -= (e.clientX - grip) * .01; grip = e.clientX; draw(); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { grip = null; });
canvas.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); yaw += d * .15; draw(); });

if (matchMedia('(pointer: coarse), (max-width: 760px)').matches) $('pinTurn').textContent = 'drag to turn';
build(); tell(); say(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const up = plan(4, 450, 0), out = plan(4, 450, 10), three = plan(3, 450, 10);
  console.assert(up.leg === 420 && up.foot === up.top && up.bar === Math.round(2 * up.top * Math.SQRT1_2 - LEG * Math.SQRT2), 'with no splay a leg is the height less the seat, and a stretcher runs between the near corners of two legs set on the diagonal');
  console.assert(out.leg > up.leg && out.foot > out.top && out.bar > up.bar && out.margin > up.margin && out.spread > up.spread, 'splay lengthens the legs and the stretchers and carries the feet outward');
  console.assert(Math.abs(out.length * Math.cos(10 * Math.PI / 180) - 420) < 1e-9, 'a splayed leg still comes down exactly the height less the seat');
  console.assert(Math.abs(seatReach(0) - 170) < 1e-9 && Math.abs(seatReach(Math.PI / 8) - 170 / Math.cos(Math.PI / 8)) < 1e-9, 'the seat reaches 170 square on to a flat and further towards a corner');
  console.assert(three.margin < out.margin && plan(3, 450, 0).margin < 0 && plan(4, 450, 12).margin > 0, 'three legs give a smaller footing than four, and unsplayed they stop inside the seat');
  const feet = Array.from({ length: 3 }, (_, i) => Math.cos(bearing(i, 3))); console.assert(Math.abs(feet[0] + feet[2]) < 1e-9 || Math.abs(feet[0] + feet[1]) < 1e-9 || Math.abs(feet[1] + feet[2]) < 1e-9, 'three legs stand symmetric in the front view');
  let level = true; for (const m of model.children) { m.updateMatrixWorld(); const p = m.geometry.attributes.position, v = new THREE.Vector3(); for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld); if (v.y < -1e-6 || v.y > s.high * U + 1e-6) level = false; } }
  console.assert(level && model.children.length === 1 + 2 * s.n, 'no part goes through the floor or above the seat, and the drawing has the pieces the list names');
  console.log('STOOL SELFTEST DONE', $('readout').textContent);
}
window.stool = { plan, cutList, stands, bearing, seatReach };
