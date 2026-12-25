// Signal Box: lay the road on a track diagram so that each lettered wagon runs into the siding with its letter.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);

// ---------- the diagram ----------
const IN = -8, P1 = -1, P2 = 2, FAN = 5, END = 8, LONG = 1.15, HIGH = .66, HOME = END - LONG / 2 - .1, NAMES = 'ABCD', FAULTS = 3;      // where the line comes into view, the first points, the second points, where the fan has opened, the buffer stops, a wagon's size, where its middle is when it stands at a stop, the sidings' letters, faults in a shift
// The three sets of points: +1 lies towards A, -1 towards D. [first, upper second, lower second]
// The siding a road leads to, 0 (A) to 3 (D).
export const leadsTo = pts => pts[0] > 0 ? (pts[1] > 0 ? 0 : 1) : (pts[2] > 0 ? 2 : 3);
// Set every set of points on the way to siding `i`; the points off that road are left as they lie.
export function setRoad(pts, i) { pts[0] = i < 2 ? 1 : -1; if (i < 2) pts[1] = i === 0 ? 1 : -1; else pts[2] = i === 2 ? 1 : -1; return pts; }
// A stroke at the place (x, y) throws the points it has passed, the way it passed them. On a line itself it chooses nothing, so tracing a road already set leaves it set.
export function stroke(pts, x, y) {
  if (x >= P1 && Math.abs(y) > .3) pts[0] = y > 0 ? 1 : -1;
  if (x > P2) { if (y > 0 && Math.abs(y - 2) > .25) pts[1] = y > 2 ? 1 : -1; if (y < 0 && Math.abs(y + 2) > .25) pts[2] = y > -2 ? 1 : -1; }
  return pts;
}
// Move a wagon on by `dx`. It takes each set of points the way they lie at the moment it reaches them, and keeps that way afterwards.
export function run(w, dx, pts) {
  w.x = Math.min(HOME, w.x + dx);
  if (w.b1 == null && w.x >= P1) w.b1 = pts[0];
  if (w.b2 == null && w.x >= P2) w.b2 = w.b1 > 0 ? pts[1] : pts[2];
}
export const height = w => w.x < P1 ? 0 : w.x < P2 ? w.b1 * 2 * (w.x - P1) / (P2 - P1) : w.b1 * 2 + w.b2 * Math.min(1, (w.x - P2) / (FAN - P2));
export const siding = w => w.b1 > 0 ? (w.b2 > 0 ? 0 : 1) : (w.b2 > 0 ? 2 : 3);
const SY = [3, 1, -1, -3];

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('box');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'sidings', 'tags']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), cream = css('--piece'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2, side: THREE.DoubleSide }), MAX = 200, POOL = 10;      // both sides, because a tall window shows the diagram mirrored
const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(MAX * 6)), rule); lines.frustumCulled = false; scene.add(lines);
const edges = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(POOL * 4 * 6)), rule); edges.frustumCulled = false; edges.position.z = 2; scene.add(edges);      // the wagons' outlines, drawn over their bodies, which are drawn over the track
const bodies = Array.from({ length: POOL }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(LONG, HIGH), new THREE.MeshBasicMaterial({ color: cream, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; });      // the playing pieces: the wagons
for (const [x, y] of [[P1, 0], [P2, 2], [P2, -2]]) { const dot = new THREE.Mesh(new THREE.CircleGeometry(.13, 20), new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide })); dot.position.set(x, y, .5); scene.add(dot); }      // a dot at each set of points: where a wagon commits
$('tags').innerHTML = Array.from({ length: POOL }, (_, i) => `<span class="tag" id="tag${i}" hidden></span>`).join('');
const buttons = [...document.querySelectorAll('.siding')];

// ---------- state ----------
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const pts = [1, 1, -1];
let state = 'idle', wagons = [], sorted = 0, faults = 0, due = 0, away = false, shown = '', asked = 0, down = false, overAt = 0, ext = 12;
let best = Math.max(0, parseInt(store.get('signalBest')) || 0);
const said = msg => { $('said').textContent = msg; };
const wagon = x => ({ x, b1: null, b2: null, to: Math.floor(Math.random() * 4), stood: 0, ok: true });
function tell() {
  const text = `<span>${sorted} sorted</span> <span>${FAULTS - faults} ${FAULTS - faults === 1 ? 'fault' : 'faults'} left</span> <span>best ${best}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const to = leadsTo(pts); buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === to));
}
const place = (el, x, y) => { const v = new THREE.Vector3(x, y, 0).project(camera); el.style.left = (v.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - v.y) / 2 * innerHeight + 'px'; };

function draw() {
  const arr = lines.geometry.attributes.instanceStart.data.array, earr = edges.geometry.attributes.instanceStart.data.array; let n = 0, en = 0;
  const seg = (x1, y1, x2, y2) => { if (n >= MAX) return; arr.set([x1, y1, 0, x2, y2, 0], n++ * 6); };
  const road = (x1, y1, x2, y2, set) => { const t = set ? 0 : .24; seg(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, x2, y2); };      // a road that is not set stops short of its points
  seg(-ext, 0, P1, 0);                                                    // the line in, from off the sheet
  for (const s of [1, -1]) {
    road(P1, 0, P2, s * 2, pts[0] === s);
    for (const t of [1, -1]) road(P2, s * 2, FAN, s * 2 + t, (s > 0 ? pts[1] : pts[2]) === t);
  }
  for (const y of SY) { seg(FAN, y, END, y); seg(END, y - .35, END, y + .35); }      // the sidings and their buffer stops
  bodies.forEach((m, i) => {
    const w = wagons[i], tag = $('tag' + i); m.visible = !!w; tag.hidden = !w; if (!w) return;
    const y = height(w), a = Math.atan2(height({ ...w, x: w.x + .05 }) - height({ ...w, x: w.x - .05 }), .1), c = Math.cos(a), s = Math.sin(a);
    m.position.set(w.x, y, 1); m.rotation.z = a; m.material.color.copy(w.ok ? cream : ink);      // a wagon in the wrong siding stands inside out
    const k = [[-LONG / 2, -HIGH / 2], [LONG / 2, -HIGH / 2], [LONG / 2, HIGH / 2], [-LONG / 2, HIGH / 2]].map(([u, v]) => [w.x + u * c - v * s, y + u * s + v * c]);
    k.forEach((p, j) => { earr.set([...p, 0, ...k[(j + 1) % 4], 0], en++ * 6); });
    tag.textContent = NAMES[w.to]; tag.classList.toggle('wrong', !w.ok); place(tag, w.x, y);
  });
  buttons.forEach((b, i) => place(b, END + 1, SY[i]));
  lines.geometry.instanceCount = n; lines.geometry.attributes.instanceStart.data.needsUpdate = true;
  edges.geometry.instanceCount = en; edges.geometry.attributes.instanceStart.data.needsUpdate = true; edges.visible = en > 0;
  renderer.render(scene, camera);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), high = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect();
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, high ? rail.bottom : read.bottom) + 10, bottom = (high ? read.top : rail.top) - 10;
  const w = innerWidth, h = Math.max(120, bottom - top), cy = top + h / 2, upright = h > w * 1.1;
  const z = Math.min((upright ? h : w) / 19.4, (upright ? w : h) / 8.4), mx = .6, side = upright ? -1 : 1;      // pixels to a unit; the whole fan and its letters fitted in
  ext = (upright ? innerHeight : w) / z + 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, innerHeight, false); rule.resolution.set(w, innerHeight);
  camera.left = -side * w / 2 / z; camera.right = side * w / 2 / z; camera.top = cy / z; camera.bottom = -(innerHeight - cy) / z;      // in a tall window the line comes in at the top; the view is mirrored there so the sidings still read A to D from the left
  camera.up.set(upright ? -1 : 0, upright ? 0 : 1, 0); camera.position.set(mx, 0, 10); camera.lookAt(mx, 0, 0); camera.updateProjectionMatrix();
  $('tags').style.fontSize = Math.max(16, z * .42) + 'px';
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- hands ----------
const begin = () => { if (state === 'idle' || (state === 'over' && performance.now() - overAt > 1500)) start(); };      // a stray tap just after the shift ends does not wipe its result
const point = e => new THREE.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0).unproject(camera);
// A stroke across the diagram lays the road: each set of points falls the way the stroke passes it.
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; down = true; try { canvas.setPointerCapture(e.pointerId); } catch { /* the stroke still counts */ } const v = point(e); stroke(pts, v.x, v.y); begin(); tell(); draw(); });
canvas.addEventListener('pointermove', e => { if (!down || !e.isPrimary) return; const v = point(e); stroke(pts, v.x, v.y); tell(); draw(); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { down = false; });
buttons.forEach((b, i) => b.addEventListener('click', () => { setRoad(pts, i); begin(); tell(); draw(); }));
addEventListener('keydown', e => {
  const i = 'abcd'.indexOf(e.key.toLowerCase()), j = i >= 0 ? i : '1234'.indexOf(e.key); if (j < 0 || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  e.preventDefault(); setRoad(pts, j); begin(); tell(); draw();
});
addEventListener('blur', () => { down = false; away = true; }); addEventListener('focus', () => { away = false; });
function start() {
  if (state === 'play' || !wagons.length) wagons = [wagon(IN + .8)];       // the wagon that was waiting is the first of the shift
  state = 'play'; sorted = faults = 0; asked = 0; due = 2.4; $('go').textContent = 'Start again'; $('call').textContent = `${NAMES[wagons[0].to]} coming in.`;
  said('Each wagon takes the points as they lie when it reaches them. Change them behind the wagon ahead.'); tell();
}
$('go').addEventListener('click', () => {
  if (state === 'play' && performance.now() - asked > 3000) { asked = performance.now(); return said('Press again to give up this shift and start another.'); }
  start();
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away || state !== 'play') return;
  const speed = Math.min(4.4, 2.8 + .08 * sorted);                        // wagons come faster and closer together as the shift goes on
  if ((due -= dt) <= 0 && wagons.length < POOL) { const w = wagon(IN); wagons.push(w); due = Math.max(1, 3 - .1 * sorted); $('call').textContent = `${NAMES[w.to]} coming in.`; }
  for (const w of [...wagons]) {
    if (w.stood) { if ((w.stood -= dt) <= 0) wagons.splice(wagons.indexOf(w), 1); continue; }      // it stands at its buffer stop for half a second, then is taken away
    run(w, speed * dt, pts); if (w.x < HOME) continue;
    const got = siding(w); w.stood = .5; w.ok = got === w.to;
    if (w.ok) { sorted++; said(`${NAMES[w.to]} is home. ${sorted} sorted.`); }
    else { faults++; said(`${NAMES[w.to]} ran into ${NAMES[got]}. ${FAULTS - faults} ${FAULTS - faults === 1 ? 'fault' : 'faults'} left.`); }
    if (faults >= FAULTS) {
      state = 'over'; overAt = performance.now(); wagons = [wagon(IN + .8)]; const record = sorted > best; if (record) { best = sorted; store.set('signalBest', best); } $('go').textContent = 'Start the shift';
      said(`Shift over after three faults: ${sorted} sorted${record ? ', your best yet' : ''}. Start the shift for another.`); break;
    }
  }
  tell(); draw();
}
wagons = [wagon(IN + .8)]; tell(); resize(); requestAnimationFrame(frame);
said('Each wagon carries a letter. Lay the road to its siding: stroke across the diagram, press a letter, or use keys 1 to 4 or A to D.');

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (let i = 0; i < 4; i++) { const p = setRoad([-1, -1, 1], i), w = { x: IN, b1: null, b2: null }; while (w.x < HOME) run(w, .05, p); console.assert(leadsTo(p) === i && siding(w) === i && Math.abs(height(w) - SY[i]) < 1e-9, 'a road set for a siding leads a wagon into it', i); }
  const late = { x: IN, b1: null, b2: null }, p = setRoad([1, 1, 1], 0); while (late.x < P1 + .5) run(late, .05, p); setRoad(p, 3); while (late.x < HOME) run(late, .05, p);
  console.assert(late.b1 === 1 && siding(late) < 2 && late.x === HOME, 'points thrown behind a wagon do not move it; it keeps the way it took and stops at the buffers');
  console.assert(stroke([1, 1, 1], P1 - 2, -3)[0] === 1 && stroke([1, 1, 1], P1, -1)[0] === -1 && leadsTo(stroke([1, 1, 1], 6, -2.6)) === 3 && leadsTo(stroke([-1, -1, -1], 6, 2.4)) === 0 && leadsTo(stroke([-1, 1, -1], 6, .8)) === 1, 'a stroke throws only the points it has passed, the way it passes them');
  let traced = [1, 1, -1]; for (let x = IN; x <= END; x += .1) stroke(traced, x, height({ x, b1: 1, b2: 1 }));
  console.assert(leadsTo(traced) === 0 && stroke([-1, 1, -1], -4.5, 0)[0] === -1, 'tracing a road that is set leaves it set, and a touch on the line in changes nothing');
  console.assert(Math.abs(height({ x: (P1 + P2) / 2, b1: -1, b2: null }) + 1) < 1e-9 && height({ x: IN, b1: null, b2: null }) === 0, 'a wagon stands on the line it has taken');
  console.assert((P2 - P1) / 4.4 < 1 && (P1 - IN) / 4.4 > 1.4, 'at full pace there is more than a second to read a letter, and the wagons follow closer than the points are apart in time');
  console.log('SIGNAL SELFTEST DONE', $('readout').textContent);
}
window.signal = { leadsTo, setRoad, stroke, run, height, siding, pts, get state() { return state; }, get wagons() { return wagons; } };
