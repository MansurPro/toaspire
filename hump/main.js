// Hump Yard: wagons roll off a railway hump by gravity; hold the retarder just long enough for each to couple gently.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);

// ---------- the yard, in metres and seconds ----------
const G = 9.81, HIGH = 1.6, SLOPE = 40, RET = [28, 58], BRAKE = .5, BUFFER = 215, LONG = 12, LIMIT = 2, WAGONS = 10;      // gravity, the hump's height, the length of its slope, where the retarder lies, how hard it brakes (m/s²), where the buffer stop is, a wagon's length, the fastest gentle coupling (m/s), wagons in a shift
const RUNS = [['free', .0015], ['fair', .0025], ['stiff', .004]];         // how freely a wagon runs: its rolling resistance as a fraction of its weight
export const height = x => x <= 0 ? HIGH : x >= SLOPE ? 0 : HIGH * (1 - x / SLOPE);
const grade = x => x > 0 && x < SLOPE ? -HIGH / SLOPE : 0;
// One step of a rolling wagon: gravity down the slope, rolling resistance, and the retarder if it is held while the wagon is in it.
export function roll(w, dt, braking) {
  if (w.x < 0) { w.x += w.v * dt; return; }                             // still being pushed up to the crest
  const a = -G * grade(w.x) - w.r * G - (braking && w.x >= RET[0] && w.x <= RET[1] ? BRAKE : 0);
  w.v = Math.max(0, w.v + a * dt); w.x += w.v * dt;
}
// The wagon's energy, as a height above the level yard: where it is on the slope plus what its speed is worth.
export const head = w => height(w.x) + w.v * w.v / (2 * G);
// What happens if the brake is left alone from here: the speed it reaches `end` with, or how far short of it the wagon stops.
export function fate(w, end) {
  const left = head(w) - w.r * (end - Math.max(0, w.x));                // rolling resistance takes its fraction of a metre of height for every metre run under its own weight
  return left > 0 ? { speed: Math.sqrt(2 * G * left) } : { short: -left / w.r };
}

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('yard');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'pins']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2 }), MAX = 600, BODY = 4.5, WHEEL = 1, AXLE = 3.4;      // a wagon's body, wheels and axle spacing are drawn in metres at the horizontal scale
let tall = 12;                                                          // heights are drawn this many times too tall, as on an engineer's profile; fitted to the window
const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(MAX * 6)), rule); lines.frustumCulled = false; scene.add(lines);
const piece = new THREE.Mesh(new THREE.PlaneGeometry(LONG - 1, BODY), new THREE.MeshBasicMaterial({ color: css('--piece') })); scene.add(piece);      // the playing piece: the rolling wagon

// ---------- state ----------
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
let state = 'idle', n = 0, end = BUFFER - 3 * LONG, stood = [], w = null, clean = 0, rough = 0, short = 0, wait = 0, braking = false, away = false, shown = '', asked = 0;
let best = Math.max(0, parseInt(store.get('humpBest')) || 0);
const said = msg => { $('said').textContent = msg; };
const fresh = () => { end = BUFFER - 3 * LONG; stood = [0, 1, 2].map(k => BUFFER - LONG / 2 - k * LONG); };      // three wagons already stand against the buffer stop
const send = () => { const [name, r] = RUNS[Math.floor(Math.random() * RUNS.length)]; w = { x: -14, v: 1.2, r, name }; };
function tell() {
  const text = state === 'idle' ? `<span>${WAGONS} wagons to sort</span> <span>best ${best}</span>` : `<span>${w ? `Wagon ${n} of ${WAGONS}, runs ${w.name}` : `${n} of ${WAGONS} sorted`}</span> <span>${clean} clean</span> <span>best ${best}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
}
const pinAt = (id, x, y, on = true, dx = 0, dy = 0) => { const v = new THREE.Vector3(x, y, 0).project(camera), el = $(id); el.hidden = !on; el.style.left = (v.x + 1) / 2 * innerWidth + dx + 'px'; el.style.top = (1 - v.y) / 2 * innerHeight + dy + 'px'; };

let view = { follow: false, half: 129 };
function draw() {
  const mx = view.follow ? Math.max(-30 + view.half, Math.min(222 - view.half, (w ? w.x : -14) + view.half * .55)) : 96;      // in a narrow window the wagon keeps a place a little left of the middle, with the road ahead in view
  camera.left = mx - view.half; camera.right = mx + view.half; camera.updateProjectionMatrix();
  const arr = lines.geometry.attributes.instanceStart.data.array; let k = 0;
  const seg = (x1, y1, x2, y2) => { if (k >= MAX) return; arr.set([x1, y1, 0, x2, y2, 0], k++ * 6); };
  const Y = x => height(x) * tall;
  const wagon = x => {                                                  // a wagon standing on the rail at x, each axle on its own piece of rail: its body's outline and two wheels
    const y1 = Y(x - AXLE), y2 = Y(x + AXLE), a = Math.atan2(y2 - y1, 2 * AXLE), c = Math.cos(a), s = Math.sin(a), y = (y1 + y2) / 2, at = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    const box = [at(-LONG / 2 + .5, WHEEL * 2), at(LONG / 2 - .5, WHEEL * 2), at(LONG / 2 - .5, WHEEL * 2 + BODY), at(-LONG / 2 + .5, WHEEL * 2 + BODY)];
    box.forEach((p, i) => seg(...p, ...box[(i + 1) % 4]));
    for (const u of [-AXLE, AXLE]) for (let i = 0; i < 12; i++) { const p = i / 12 * 6.2832, q = (i + 1) / 12 * 6.2832; seg(...at(u + Math.cos(p) * WHEEL, WHEEL + Math.sin(p) * WHEEL), ...at(u + Math.cos(q) * WHEEL, WHEEL + Math.sin(q) * WHEEL)); }
    return { centre: at(0, WHEEL * 2 + BODY / 2), a, face: at(LONG / 2 - .5, 0) };
  };
  seg(-30, Y(-30), 0, Y(0)); seg(0, Y(0), SLOPE, 0); seg(SLOPE, 0, BUFFER, 0);      // the rail: over the hump, down the slope, along the level yard
  for (let x = 0; x <= 200; x += 50) seg(x, Y(x), x, Y(x) - 1.6);          // distance from the crest, ticked every fifty metres
  seg(BUFFER, 0, BUFFER, WHEEL * 2 + BODY * .7); seg(BUFFER, WHEEL * 2 + BODY * .7, BUFFER + 4, 0);      // the buffer stop
  const under = braking && w && state === 'roll' && w.x >= RET[0] && w.x <= RET[1], gap = under ? .7 : 2.2;
  seg(RET[0], Y(RET[0]) - gap, SLOPE, -gap); seg(SLOPE, -gap, RET[1], -gap);      // the retarder: a beam beside the rail that closes on the wheels while it grips
  if (under) { seg(RET[0], Y(RET[0]) - gap - .7, SLOPE, -gap - .7); seg(SLOPE, -gap - .7, RET[1], -gap - .7); }
  for (const x of [RET[0], RET[1]]) seg(x, Y(x) - gap, x, Y(x) - 2.9);
  for (const x of stood) wagon(x);
  const hi = LIMIT * LIMIT / (2 * G) * tall;                             // the bracket: an energy line that ends inside it means a coupling under the limit
  seg(end, 0, end, hi); seg(end - 3, hi, end, hi);
  if (w) {
    const { centre, a, face } = wagon(w.x); piece.visible = true; piece.position.set(centre[0], centre[1], -1); piece.rotation.z = a;
    const lead = w.x + LONG / 2, top = head(w) * tall, f = fate(w, end - LONG / 2), to = f.speed != null ? end : end - f.short, fall = f.speed != null ? f.speed * f.speed / (2 * G) * tall : 0;
    seg(face[0], face[1], lead, Math.max(top, face[1]));                 // the stalk at the wagon's leading face: what its speed is worth as height
    const len = Math.hypot(to - lead, fall - top), dx = (to - lead) / len, dy = (fall - top) / len;      // the energy line: dashed, falling at the wagon's rolling resistance to where it will couple or stop
    for (let d = 0; d < len; d += 4) seg(lead + dx * d, top + dy * d, lead + dx * Math.min(len, d + 2.2), top + dy * Math.min(len, d + 2.2));
    pinAt('pinSpeed', w.x, Math.max(top, centre[1] + BODY / 2), true, 0, -16); $('pinSpeed').textContent = w.v.toFixed(1) + ' m/s';
    $('pinFate').textContent = f.speed != null ? `couples at ${f.speed.toFixed(1)}` : `stops ${Math.round(f.short)} m short`; pinAt('pinFate', to, fall, true, f.speed != null ? -52 : 0, -16); { const el = $('pinFate'), half = el.offsetWidth / 2 + 6; el.style.left = Math.max(half, Math.min(innerWidth - half, parseFloat(el.style.left))) + 'px'; }      // the outcome stays readable when the line's end is off the sheet
  } else { piece.visible = false; $('pinSpeed').hidden = $('pinFate').hidden = true; }
  const wide = innerWidth > 760;
  pinAt('pinHump', -14, Y(0), true, 0, 18); pinAt('pinRet', (RET[0] + RET[1]) / 2, 0, true, 0, 30); pinAt('pinGate', end, hi, wide && state !== 'roll', -62, -14); pinAt('pinScale', 150, 0, wide, 0, 30);
  for (const x of [0, 100, 200]) pinAt('pinAt' + x, x, Y(x), wide, 0, 22);      // every other tick carries its figure
  lines.geometry.instanceCount = k; lines.geometry.attributes.instanceStart.data.needsUpdate = true;
  renderer.render(scene, camera);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), high = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect();
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, high ? rail.bottom : read.bottom) + 10, bottom = (high ? read.top : rail.top) - 10;
  const wide = innerWidth, h = Math.max(100, bottom - top), cy = top + h / 2, follow = wide <= 760, z = wide / (follow ? 132 : 258);      // pixels to a metre: the whole yard fits across a wide window; a narrow one shows about half of it and follows the wagon
  tall = Math.round(Math.max(8, Math.min(wide > 760 ? 20 : 34, (h / z * .72 - 16) / HIGH))); $('pinScale').textContent = `heights drawn ${tall} times too tall`;      // and the heights take what room the window has
  const my = (HIGH * tall + 10) / 2 - 5; view = { follow, half: wide / 2 / z };
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(wide, innerHeight, false); rule.resolution.set(wide, innerHeight);
  camera.top = my + cy / z; camera.bottom = my - (innerHeight - cy) / z;
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- hands ----------
const grip = on => { braking = on; $('brake').setAttribute('aria-pressed', on); };
let overAt = 0;
const begin = () => { if (state === 'idle' || (state === 'over' && performance.now() - overAt > 1500)) start(); };      // a brake still held as the shift ends does not wipe its result
for (const el of [$('brake'), canvas]) {
  el.addEventListener('pointerdown', e => { if (!e.isPrimary) return; try { el.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be captured still brakes */ } grip(true); begin(); });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => grip(false));
}
$('brake').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) { grip(true); begin(); } }); $('brake').addEventListener('keyup', e => { if (e.key === 'Enter') grip(false); });
addEventListener('keydown', e => { if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (!e.repeat) { grip(true); begin(); } });
addEventListener('keyup', e => { if (e.code === 'Space') { e.preventDefault(); grip(false); } });      // the space bar is the brake wherever the focus is, so its release must not press a button
addEventListener('blur', () => { grip(false); away = true; }); addEventListener('focus', () => { away = false; });
function start() {
  state = 'roll'; n = 1; clean = rough = short = 0; asked = 0; fresh(); send(); $('go').textContent = 'Start again';
  said(`Hold Brake while the wagon is in the retarder. Let go when the dashed line ends in the bracket: under ${LIMIT} m/s.`); tell();
}
$('go').addEventListener('click', () => {
  if ((state === 'roll' || state === 'wait') && performance.now() - asked > 3000) { asked = performance.now(); return said('Press again to give up this shift and start another.'); }
  start();
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away) return;
  if (state === 'wait' && (wait -= dt) <= 0) {
    if (n >= WAGONS) {
      state = 'over'; overAt = performance.now(); const record = clean > best; if (record) { best = clean; store.set('humpBest', best); }
      said(`Shift over: ${clean} clean, ${rough} rough, ${short} short${record ? '. Your best yet' : ''}. Start the shift for another.`); $('go').textContent = 'Start the shift';
    } else { state = 'roll'; n++; send(); }
  }
  if (state === 'roll') {
    const lapse = 6 + .8 * n;                                           // the yard is shown speeded up, and more with every wagon
    for (let t = dt * lapse; t > 0; t -= .02) {
      roll(w, Math.min(.02, t), braking);
      const hit = w.x + LONG / 2 >= end, still = w.v === 0 && w.x >= 0 && !(grade(w.x) && !braking);      // at rest with nothing left to move it: on the level, or held on the slope
      if (!hit && !(still && (w.x >= SLOPE || braking))) continue;
      if (hit) { if (w.v <= LIMIT) { clean++; said(`Coupled at ${w.v.toFixed(1)} m/s. Clean.`); } else { rough++; said(`Rough shunt: ${w.v.toFixed(1)} m/s is over the ${LIMIT} m/s limit. Brake longer.`); } }
      else { short++; said(`Stopped ${Math.round(end - w.x - LONG / 2)} m short. The pilot engine shoves it up to the others. Let go sooner.`); }
      stood.push(end - LONG / 2); end -= LONG; w = null; state = 'wait'; wait = 1.3; break;
    }
  }
  tell(); draw();
}
fresh(); send(); tell(); resize(); requestAnimationFrame(frame);
said(matchMedia('(pointer: coarse)').matches ? 'Wagons roll off the hump by gravity. Hold Brake, or press anywhere on the yard, while each one is in the retarder.' : 'Wagons roll off the hump by gravity. Hold Brake, or the space bar, while each one is in the retarder.');

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const near = (p, q, e) => Math.abs(p - q) < e;
  console.assert(height(-5) === HIGH && height(SLOPE / 2) === HIGH / 2 && height(100) === 0, 'the hump stands, slopes evenly and levels out');
  const free = { x: 0, v: 1, r: 0 }; while (free.x < SLOPE) roll(free, .001, false);
  console.assert(near(free.v, Math.sqrt(1 + 2 * G * HIGH), .02), 'with no resistance a wagon leaves the slope with exactly the speed the height is worth');
  const a = { x: -14, v: 1.2, r: .0025 }, said0 = fate(a, 150); while (a.x < 150 && a.v > 0) roll(a, .001, false);
  console.assert(said0.speed != null && near(a.v, said0.speed, .03), 'the energy line says beforehand, even from behind the crest, what speed a wagon arrives with');
  const b = { x: 60, v: 1, r: .004 }, said1 = fate(b, 200); while (b.v > 0) roll(b, .001, false);
  console.assert(said1.short != null && near(200 - b.x, said1.short, .2), 'or how far short it stops');
  const c = { x: 0, v: 1.2, r: .0025 }; while (c.x < 150 && c.v > 0) roll(c, .001, true);
  console.assert(c.v < a.v && c.x < 150, 'holding the brake through the whole retarder stops a fair runner short of the yard');
  for (const [, r] of RUNS) { const u = { x: -14, v: 1.2, r }; console.assert(fate(u, BUFFER - 3 * LONG - LONG / 2).speed > LIMIT && fate(u, BUFFER - (2 + WAGONS) * LONG - LONG / 2).speed > LIMIT, 'every wagon needs the brake, the first and the last'); }
  console.log('HUMP SELFTEST DONE', $('readout').textContent);
}
window.hump = { height, roll, head, fate, get state() { return state; }, get wagon() { return w; }, get end() { return end; } };
