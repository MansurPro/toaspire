// Balloon: the only control is the burner. Each layer of air blows its own way, so steering is choosing a height.
// One unit is 100 metres; time runs about twenty times fast.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);

// ---------- the air ----------
export const LAYERS = 5, DEEP = 1.2, TOP = LAYERS * DEEP, UP = .5, DOWN = .3, DRAG = .8, FUEL = 30, FIELD = 5, FLIGHTS = 3;
const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Do these winds, between them, let a balloon go any way over the ground? Only if no half of the compass is left empty.
export function spans(ws) { const a = ws.map(w => (w.a % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)).sort((p, q) => p - q); let gap = a[0] + 2 * Math.PI - a[a.length - 1]; for (let i = 1; i < a.length; i++) gap = Math.max(gap, a[i] - a[i - 1]); return gap < Math.PI * .9; }
// Five layers for one flight: each blows `a` radians round from north (east is a quarter turn) at `s` units a second, faster higher up, and turned well away from the layer below.
export function winds(seed) {
  for (const r = mulberry(seed); ;) {
    const out = []; let a = r() * 2 * Math.PI;
    for (let i = 0; i < LAYERS; i++) { out.push({ a, s: .26 + .08 * i }); a += (r() < .5 ? -1 : 1) * (50 + 70 * r()) * Math.PI / 180; }
    if (spans(out)) return out;
  }
}
const vec = w => [w.s * Math.sin(w.a), -w.s * Math.cos(w.a)];              // north is -z, east is +x
export const layerOf = h => Math.max(0, Math.min(LAYERS - 1, Math.floor(h / DEEP)));
// The wind at height h: each layer's own wind at its middle, shading into its neighbours between.
export function windAt(ws, h) { const f = Math.max(0, Math.min(LAYERS - 1, h / DEEP - .5)), i = Math.min(LAYERS - 2, Math.floor(f)), k = f - i, a = vec(ws[i]), b = vec(ws[i + 1]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
// Where the cross lies for a flight: 260 to 390 metres from the launch, any way round.
export function cross(seed) { const r = mulberry(seed ^ 0x5bd1e995), a = r() * 2 * Math.PI, d = 2.6 + 1.3 * r(); return [d * Math.sin(a), -d * Math.cos(a)]; }
// One moment of flight. Returns true at the moment the balloon comes back to the ground.
export function step(b, burn, dt, ws) {
  const on = burn && b.fuel > 0; if (on) b.fuel = Math.max(0, b.fuel - dt);
  b.v += ((on ? UP : -DOWN) - DRAG * b.v) * dt; b.h += b.v * dt;          // hot air lifts, cooling air sinks, and neither answers at once
  if (b.h >= TOP) { b.h = TOP; b.v = Math.min(0, b.v); }
  if (b.h <= 0) { b.h = 0; b.v = 0; return b.up || b.fuel <= 0; }         // down again; or never up, with the gas all spent
  if (b.h > .03) b.up = true;                                             // any hop is a flight
  const [wx, wz] = windAt(ws, b.h); b.x += wx * dt; b.z += wz * dt; return false;
}
const NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (dx, dz) => NAMES[Math.round(Math.atan2(dx, -dz) / (Math.PI / 4) + 8) % 8];

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('sky');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'pins']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -80, 80);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2, depthTest: false }), MAX = 700;      // ruled over the envelope, so it never hides an arrow
const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(MAX * 6)), rule); lines.frustumCulled = false; lines.renderOrder = 2; scene.add(lines);
const bag = new THREE.Mesh(new THREE.SphereGeometry(.72, 24, 16).scale(1, 1.12, 1), new THREE.MeshBasicMaterial({ color: css('--piece') })); scene.add(bag);      // the playing piece: the envelope
const LOOK = new THREE.Vector3();                                         // seen from the south, a little east, and above, with no perspective: a height is the same length everywhere

// ---------- state ----------
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const coarse = matchMedia('(pointer: coarse)').matches;
let seed = (Date.now() / 1000 | 0) % 100000, flight = 0, total = 0, ws = winds(seed), mark = cross(seed), state = 'ready', burn = false, away = false, track = [], laid = 0, shown = '', heard = -1;
let best = Math.max(0, parseFloat(store.get('balloonBest')) || 0), zoom = 30;
const b = { x: 0, z: 0, h: 0, v: 0, fuel: FUEL, up: false };
const said = msg => { $('said').textContent = msg; };
const off = () => Math.round(Math.hypot(b.x - mark[0], b.z - mark[1]) * 100);      // metres from the cross, over the ground
function tell() {
  const text = `<span>flight ${Math.min(FLIGHTS, flight + 1)} of ${FLIGHTS}</span> <span>fuel ${Math.round(b.fuel / FUEL * 100)}%</span> <span>${off()} m off</span> <span>${best ? 'best ' + best + ' m' : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
}
// What a pilot would be told at each change of layer: which way the air is going here, and where the cross lies.
function call() {
  const k = layerOf(b.h); if (k === heard || state !== 'flying') return; heard = k;
  $('call').textContent = `Layer ${k + 1} of ${LAYERS}: the wind blows to the ${NAMES[Math.round(ws[k].a / (Math.PI / 4) + 80) % 8]}. The cross is ${off()} metres to the ${compass(mark[0] - b.x, mark[1] - b.z)}.`;
}
const pinAt = (id, x, y, z, dy = 0) => { const v = new THREE.Vector3(x, y, z).project(camera), el = $(id); el.style.left = (v.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - v.y) / 2 * innerHeight + dy + 'px'; };

function draw() {
  const arr = lines.geometry.attributes.instanceStart.data.array; let k = 0;
  const seg = (x1, y1, z1, x2, y2, z2) => { if (k < MAX) arr.set([x1, y1, z1, x2, y2, z2], k++ * 6); };
  const ring = (x, z, r, n) => { for (let i = 0; i < n; i++) { const p = i / n * 2 * Math.PI, q = (i + 1) / n * 2 * Math.PI; seg(x + r * Math.cos(p), 0, z + r * Math.sin(p), x + r * Math.cos(q), 0, z + r * Math.sin(q)); } };
  const F = FIELD; seg(-F, 0, -F, F, 0, -F); seg(F, 0, -F, F, 0, F); seg(F, 0, F, -F, 0, F); seg(-F, 0, F, -F, 0, -F);      // the field
  for (let t = -F + 2; t < F; t += 2) { seg(t, 0, -F, t, 0, -F + .3); seg(t, 0, F, t, 0, F - .3); seg(-F, 0, t, -F + .3, 0, t); seg(F, 0, t, F - .3, 0, t); }      // every 200 m along its edges
  const nx = -F + .8; seg(nx, 0, -F + 1.9, nx, 0, -F + .6); seg(nx, 0, -F + .6, nx - .25, 0, -F + 1); seg(nx, 0, -F + .6, nx + .25, 0, -F + 1);      // north, in the far left corner
  seg(-.2, 0, -.2, .2, 0, -.2); seg(.2, 0, -.2, .2, 0, .2); seg(.2, 0, .2, -.2, 0, .2); seg(-.2, 0, .2, -.2, 0, -.2);      // the launch
  const [mx, mz] = mark; seg(mx - .55, 0, mz, mx + .55, 0, mz); seg(mx, 0, mz - .55, mx, 0, mz + .55); ring(mx, mz, .8, 28);      // the cross and its ring
  for (let i = 1; i < track.length; i += 2) seg(track[i - 1][0], 0, track[i - 1][1], track[i][0], 0, track[i][1]);      // where the balloon has been, over the ground
  ring(b.x, b.z, .3, 14); seg(b.x, 0, b.z, b.x, TOP, b.z);               // its shadow, and the tower of air it hangs in
  const now = layerOf(b.h);
  for (let i = 0; i < LAYERS; i++) {                                      // each layer's wind, drawn on the tower at that layer's middle, as long as it is strong
    const y = (i + .5) * DEEP, [wx, wz] = vec(ws[i]), L = 3.2, ex = b.x + wx * L, ez = b.z + wz * L, s = Math.hypot(wx, wz), ux = wx / s, uz = wz / s, hd = 10 / zoom, mine = i === now && state !== 'ready', o = mine ? 4 / zoom : 0;
    if (mine) { seg(b.x - uz * o, y, b.z + ux * o, ex - ux * hd - uz * o, y, ez - uz * hd + ux * o); seg(b.x + uz * o, y, b.z - ux * o, ex - ux * hd + uz * o, y, ez - uz * hd - ux * o); }      // the layer the balloon is in: its arrow ruled double, its head closed
    else seg(b.x, y, b.z, ex, y, ez);
    const lx = ex - ux * hd - uz * hd * .6, lz = ez - uz * hd + ux * hd * .6, rx = ex - ux * hd + uz * hd * .6, rz = ez - uz * hd - ux * hd * .6;
    seg(ex, y, ez, lx, y, lz); seg(ex, y, ez, rx, y, rz);
    if (mine) seg(lx, y, lz, rx, y, rz);
    if (i) seg(b.x - .12, i * DEEP, b.z, b.x + .12, i * DEEP, b.z);       // where one layer gives way to the next
  }
  if (state === 'flying' && b.h > 0) {                                    // where this air is taking her now, ruled on the ground from her shadow: the next eight seconds of drift
    const [wx, wz] = windAt(ws, b.h), s = Math.hypot(wx, wz) || 1, ux = wx / s, uz = wz / s, ex = b.x + wx * 8, ez = b.z + wz * 8, hd = 10 / zoom;
    seg(b.x + ux * .3, 0, b.z + uz * .3, ex, 0, ez); seg(ex, 0, ez, ex - ux * hd - uz * hd * .6, 0, ez - uz * hd + ux * hd * .6); seg(ex, 0, ez, ex - ux * hd + uz * hd * .6, 0, ez - uz * hd - ux * hd * .6);
  }
  const y = b.h; bag.position.set(b.x, y + 1.3, b.z);
  seg(b.x - .14, y, b.z, b.x + .14, y, b.z); seg(b.x - .14, y + .2, b.z, b.x + .14, y + .2, b.z); seg(b.x - .14, y, b.z, b.x - .14, y + .2, b.z); seg(b.x + .14, y, b.z, b.x + .14, y + .2, b.z);      // the basket
  seg(b.x - .14, y + .2, b.z, b.x - .38, y + .75, b.z); seg(b.x + .14, y + .2, b.z, b.x + .38, y + .75, b.z);      // its ropes
  if (burn && b.fuel > 0 && state !== 'landed' && state !== 'over') { seg(b.x - .07, y + .26, b.z, b.x, y + .5, b.z); seg(b.x + .07, y + .26, b.z, b.x, y + .5, b.z); }      // the flame
  pinAt('pinNorth', nx + 1, 0, -FIELD + 1.25); pinAt('pinCross', mx, 0, mz + 1.15, 10); $('pinCross').hidden = state !== 'ready';      // the cross is named until the balloon leaves the ground
  lines.geometry.instanceCount = k; lines.geometry.attributes.instanceStart.data.needsUpdate = true;
  renderer.render(scene, camera);
}
function resize() {
  const go = $('go'), was = go.hidden; go.hidden = false;                 // measured with its button showing, so the button's arrival does not move the drawing
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.left > innerWidth / 2, read = $('readout').getBoundingClientRect(); go.hidden = was;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, side ? 0 : read.bottom) + 10, bottom = (side ? read.top : rail.top) - 10;
  const w = side ? rail.left : innerWidth, h = Math.max(120, bottom - top), cy = top + h / 2;
  LOOK.set(2.5, h > w ? 12 : 8.5, 10).normalize();                        // steeper in a tall window, where the field would otherwise be a sliver
  camera.position.copy(LOOK).multiplyScalar(40); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;       // what must be in the picture, as the camera sees it: the whole field, and the air over all but its far edge
  for (const [x, y, z] of [-FIELD - .4, FIELD + .4].flatMap(x => [[x, 0, -FIELD - .3], [x, 0, FIELD + .2], [x, TOP + 1.6, -1.5], [x, TOP + 1.6, FIELD]])) { const v = new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
  const z = zoom = Math.min((w - 20) / (x1 - x0), h / (y1 - y0)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); rule.resolution.set(innerWidth, innerHeight);
  camera.left = mx - w / 2 / z; camera.right = mx + (innerWidth - w / 2) / z; camera.top = my + cy / z; camera.bottom = my - (innerHeight - cy) / z; camera.updateProjectionMatrix();
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize);

// ---------- hands ----------
const hold = on => { burn = on; $('burn').setAttribute('aria-pressed', on); if (on && state === 'ready') { state = 'flying'; said('Up she goes. Let go to cool and sink; each layer of air will carry you its own way.'); } };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still burns */ } hold(true); });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => hold(false));
$('burn').addEventListener('pointerdown', e => { if (e.button > 0) return; try { $('burn').setPointerCapture(e.pointerId); } catch { /* still burns */ } hold(true); });
for (const t of ['pointerup', 'pointercancel']) $('burn').addEventListener(t, () => hold(false));
$('burn').addEventListener('contextmenu', e => e.preventDefault());
$('burn').addEventListener('click', e => { if (e.detail === 0 && !keyed) hold(!burn); });      // pressed with neither pointer nor key (a switch, a screen reader): the burner latches on, and the next press lets go
let keyed = false;                                                        // a key is holding the burner
const key = e => !e.ctrlKey && !e.metaKey && !e.altKey && (e.target.id === 'burn' ? [' ', 'ArrowUp', 'Enter'].includes(e.key) : [' ', 'ArrowUp'].includes(e.key) && !e.target.closest?.('a, button'));
addEventListener('keydown', e => { if (e.repeat && e.target.id === 'go') return e.preventDefault(); if (key(e)) { e.preventDefault(); keyed = true; if (!e.repeat) hold(true); } });      // a key still down from the flight must not press the next button
addEventListener('keyup', e => { if (keyed && [' ', 'ArrowUp', 'Enter'].includes(e.key)) { e.preventDefault(); hold(false); setTimeout(() => { keyed = false; }); } });      // the release must not click whatever has the focus
addEventListener('blur', () => { away = true; hold(false); }); addEventListener('focus', () => { away = false; last = performance.now(); });

function launch(fresh) {
  if (fresh) { flight = 0; total = 0; }
  seed = (seed * 7 + 13) % 100003; ws = winds(seed); mark = cross(seed); Object.assign(b, { x: 0, z: 0, h: 0, v: 0, fuel: FUEL, up: false }); track = [[0, 0]]; laid = 0; heard = -1; state = 'ready'; const had = document.activeElement === $('go'); $('go').hidden = true; $('burn').hidden = false; if (had) $('burn').focus({ preventScroll: true });
  $('call').textContent = `The winds, from the ground up, blow to the ${ws.map(w => NAMES[Math.round(w.a / (Math.PI / 4) + 80) % 8]).join(', ')}. The cross is ${off()} metres to the ${compass(mark[0], mark[1])}.`;
  said(`${flight ? `Flight ${flight + 1}. New air, a new cross.` : 'Land on the cross.'} ${coarse ? 'Hold the burner, or anywhere on the sky, to climb' : 'Hold the burner, the sky or the space bar to climb'}; let go to sink. The arrows on the tower show which way each layer of air will carry you.`);
  tell(); draw();
}
function land(how = 'Down') {
  const d = off(); total += d; flight++; state = flight < FLIGHTS ? 'landed' : 'over'; hold(false); $('burn').hidden = true; $('go').hidden = false;
  if (state === 'over') { const won = !best || total < best; if (won) { best = total; store.set('balloonBest', best); } $('go').textContent = 'Fly again'; said(`${how}, ${d} m from the cross. Three flights: ${total} m in all${won ? ', your best yet' : `; your best is ${best} m`}.`); }
  else { $('go').textContent = 'Next flight'; said(`${how}, ${d} m from the cross${d < 80 ? ', inside the ring' : ''}. ${total} m so far.`); }
  tell(); $('go').focus({ preventScroll: true });
}
$('go').addEventListener('click', () => launch(state === 'over'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away) return;
  if (state === 'flying') {
    for (let t = dt; t > 0; t -= .01) if (step(b, burn, Math.min(.01, t), ws)) { land(); break; }
    if (state === 'flying') {
      laid += dt; if (laid > .22) { laid = 0; track.push([b.x, b.z]); if (track.length > 400) track.shift(); }
      if (Math.max(Math.abs(b.x), Math.abs(b.z)) > FIELD + 3) land('Carried clean out of the field');
      else if (b.fuel <= 0 && burn) said('The gas is gone. She will come down where this air takes her.');
      call(); tell();
    }
  }
  draw();
}
resize(); launch(true); new ResizeObserver(resize).observe(document.querySelector('.rail')); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (let s = 1; s < 200; s++) { const w = winds(s), [cx, cz] = cross(s), d = Math.hypot(cx, cz); console.assert(w.length === LAYERS && spans(w) && w[4].s > w[0].s && d >= 2.6 && d <= 3.9, 'every flight has five winds that between them reach any way, faster aloft, and a cross on the field'); }
  console.assert(!spans([{ a: 0 }, { a: .5 }, { a: 1 }]) && spans([{ a: 0 }, { a: 2.1 }, { a: 4.2 }]), 'three winds all blowing northish cannot bring a balloon back south');
  const w = [0, 1, 2, 3, 4].map(i => ({ a: i * Math.PI / 2, s: 1 })); let v = windAt(w, .6); console.assert(Math.abs(v[0]) < 1e-9 && Math.abs(v[1] + 1) < 1e-9, 'a wind of bearing nought blows to the north');
  v = windAt(w, 1.8); console.assert(Math.abs(v[0] - 1) < 1e-9 && Math.abs(v[1]) < 1e-9 && compass(v[0], v[1]) === 'east' && compass(-1, 1) === 'south-west' && layerOf(1.8) === 1 && layerOf(99) === 4, 'a quarter turn on, the second layer blows east');
  v = windAt(w, 1.2); console.assert(Math.abs(v[0] - .5) < 1e-9 && Math.abs(v[1] + .5) < 1e-9, 'between two layers the wind is half of each');
  const p = { x: 0, z: 0, h: 0, v: 0, fuel: 1, up: false }; let down = false, peak = 0; for (let i = 0; i < 400; i++) { step(p, true, .01, w); peak = Math.max(peak, p.h); } console.assert(p.fuel === 0 && p.up && p.v < UP / DRAG, 'the burner lifts her until the gas is gone');
  for (let i = 0; i < 6000 && !down; i++) { down = step(p, true, .01, w); peak = Math.max(peak, p.h); } console.assert(down && p.h === 0 && peak > .2 && peak < TOP && Math.hypot(p.x, p.z) > .1, 'with no gas she sinks, drifting, and lands once');
  console.assert(step(p, false, .01, w) === true && step({ x: 0, z: 0, h: 0, v: 0, fuel: 9, up: false }, false, .01, w) === false, 'a balloon that never left the ground has not landed');
  console.log('BALLOON SELFTEST DONE', $('readout').textContent);
}
window.balloon = { winds, windAt, step, cross, compass, spans, b, camera, get state() { return state; }, get ws() { return ws; }, get mark() { return mark; } };
