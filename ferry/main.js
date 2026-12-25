// Ferry: a two-minute shift working a boat across a river that runs fastest in midstream.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the river ----------
const H = 5, LONG = 8, SPEED = 2.4, TURN = 2.6, SHIFT = 120, REACH = .6;  // half the river's width, half the reach's length (the weir stands at +LONG), the boat's speed through the water, how fast it turns (radians a second), a shift in seconds, and how near a jetty's end counts as landed
const TIP = H - .9, BOW = .9;                                            // how far from midstream a jetty's end stands, and how far ahead of its middle the boat's bow is
// The current at `y` across the river when it runs at `c` in midstream: fastest in the middle, still at the banks.
export const current = (y, c) => c * Math.max(0, 1 - (y / H) ** 2);
// How hard the river runs after `n` crossings: it stiffens all shift long, but never outruns the boat.
export const stiffness = n => Math.min(2, .6 + .07 * n);
// The angle to point upstream of straight across so that a current `c` does not carry the boat down at all.
export const crab = c => Math.asin(Math.min(1, c / SPEED));
// One step of the boat: turn, push through the water, and be carried by it. True when it has been swept over the weir.
export function step(b, dt, turn, c) {
  b.a += turn * TURN * dt;
  b.x += (Math.cos(b.a) * SPEED * b.throttle + current(b.y, c)) * dt; b.y += Math.sin(b.a) * SPEED * b.throttle * dt;
  const sin = Math.sin(b.a), up = Math.max(.3, sin * BOW + .1, -sin * .5 + .1), down = Math.max(.3, -sin * BOW + .1, sin * .5 + .1);      // neither bow nor stern goes through a bank
  b.y = Math.max(-H + down, Math.min(H - up, b.y)); b.x = Math.max(-LONG, b.x);
  return b.x > LONG;
}
// Where the boat will go if it holds this heading at full engine: points until it reaches the far jetty line, the weir, or half a minute.
export function track(b, c, side) {
  const p = { ...b, throttle: 1 }, out = [p.x, p.y];
  for (let i = 0; i < 300 && p.y * side < TIP - .12 && !step(p, .1, 0, c); i++) out.push(p.x, p.y);      // a boat nosed straight in stops just short of the jetty line, so the line to reach is a little nearer
  return out;
}
const landed = (b, j) => Math.hypot(b.x - j.x, b.y - j.side * TIP) < REACH;

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('river');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'pins']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2 }), MAX = 700;
const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(MAX * 6)), rule); lines.frustumCulled = false; scene.add(lines);
const hull = new THREE.Shape([[BOW, 0], [.35, .3], [-.5, .22], [-.5, -.22], [.35, -.3]].map(([x, y]) => new THREE.Vector2(x, y)));
const boat = new THREE.Mesh(new THREE.ShapeGeometry(hull), new THREE.MeshBasicMaterial({ color: css('--piece') })); scene.add(boat);      // the playing piece: the one thing on the wall in a third colour

// ---------- state ----------
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
let ext = 9;                                                            // how far up and down the river the window shows, from the middle of the reach
let state = 'moored', left = SHIFT, crossings = 0, best = Math.max(0, parseInt(store.get('ferryBest')) || 0), asked = 0, away = false, shown = '';
const b = { x: 0, y: 0, a: Math.PI / 2, throttle: 0 }, from = { x: 0, side: -1 }, to = { x: 0, side: 1 }, keys = new Set();
let hold = null;                                                        // a pointer held on the water: where it went down and where it is now
const marks = Array.from({ length: 90 }, () => ({ x: (Math.random() * 2 - 1) * 20, y: (Math.random() * 2 - 1) * (H - .5) }));
const said = msg => { $('said').textContent = msg; };
const many = n => `${n} ${n === 1 ? 'crossing' : 'crossings'}`;
const moor = j => { b.x = j.x; b.y = j.side * TIP; b.a = -j.side * Math.PI / 2; b.throttle = 0; };
function berth(first) {                                                 // choose the next jetty to reach, on the far bank
  if (first) { from.side = -1; from.x = -LONG * .35; } else { from.side = to.side; from.x = to.x; }
  to.side = -from.side; to.x = (Math.random() * 1.1 - .6) * LONG;
}
function tell() {
  const t = Math.ceil(left), text = `<span>${many(crossings)}</span> <span>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} left</span> <span>best ${best}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
}
const pinAt = (id, x, y, on = true) => { const v = new THREE.Vector3(x, y, 0).project(camera), el = $(id); el.hidden = !on; el.style.left = (v.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - v.y) / 2 * innerHeight + 'px'; };

function draw() {
  const arr = lines.geometry.attributes.instanceStart.data.array; let n = 0;
  const seg = (x1, y1, x2, y2) => { if (n >= MAX) return; arr.set([x1, y1, 0, x2, y2, 0], n++ * 6); };
  const arrow = (x, y, dx, dy) => {
    const len = Math.hypot(dx, dy); if (len < .05) return; const ux = dx / len, uy = dy / len, head = Math.min(.22, len * .6);
    seg(x, y, x + dx, y + dy); for (const k of [1, -1]) seg(x + dx, y + dy, x + dx - ux * head - uy * head * .6 * k, y + dy - uy * head + ux * head * .6 * k);
  };
  const c = stiffness(crossings);
  for (const s of [-1, 1]) { seg(-ext, s * H, ext, s * H); for (let x = Math.ceil(-ext / .7) * .7; x < ext; x += .7) seg(x, s * H, x - .25, s * (H + .3)); }      // the banks, hatched on the land side
  for (let y = -H; y < H - .05; y += .5) seg(LONG, y, LONG, y + .25);      // the weir
  for (let k = -5; k <= 5; k++) { const y = k * (H - .6) / 5; arrow(-LONG, y, current(y, c) * .8, 0); } seg(-LONG, -H, -LONG, H);      // the comb at the top of the reach: how fast the water runs at each place across, and it grows as the river stiffens
  for (const j of [from, to]) { seg(j.x, j.side * H, j.x, j.side * TIP); seg(j.x - .25, j.side * TIP, j.x + .25, j.side * TIP); }
  for (let k = 0; k < 28; k++) { const p = k / 28 * 6.2832, q = (k + 1) / 28 * 6.2832; seg(to.x + Math.cos(p) * REACH, to.side * TIP + Math.sin(p) * REACH, to.x + Math.cos(q) * REACH, to.side * TIP + Math.sin(q) * REACH); }      // the ring round the jetty to reach
  for (const m of marks) { if (Math.abs(m.x) > ext || (m.x > -LONG && m.x < -LONG + 2) || Math.hypot(m.x - to.x, m.y - to.side * TIP) < REACH + .3) continue; const len = .12 + current(m.y, c) * .3; seg(m.x - len, m.y, m.x, m.y); }      // flow marks: longer where the water runs faster
  const going = state !== 'over';
  if (going) {
    const t = track(b, c, to.side);                                     // the track: dashed, to where this heading will really take the boat
    for (let i = 2; i + 3 < t.length; i += 4) seg(t[i], t[i + 1], t[i + 2], t[i + 3]);
    const bx = b.x + Math.cos(b.a) * BOW, by = b.y + Math.sin(b.a) * BOW, px = Math.cos(b.a) * SPEED * b.throttle * .6, py = Math.sin(b.a) * SPEED * b.throttle * .6, cx = current(b.y, c) * .6;
    arrow(bx, by, px, py); arrow(bx + px, by + py, cx, 0);               // from the bow: the engine's push, then the current
    const lab = innerWidth > 760 || state === 'moored';                 // on a phone the words step aside once the boat is under way
    pinAt('pinEngine', bx + px / 2 - Math.sin(b.a) * .5, by + py / 2 + Math.cos(b.a) * .5, lab && b.throttle > .3); pinAt('pinCurrent', bx + px + cx / 2, by + py - .45, lab && cx > .5);
    pinAt('pinTrack', t[t.length - 2], t[t.length - 1] - to.side * .5, lab && t.length > 12);
  } else for (const id of ['pinEngine', 'pinCurrent', 'pinTrack']) $(id).hidden = true;
  pinAt('pinWeir', LONG, 0);
  if (hold) arrow(hold.x0, hold.y0, hold.x - hold.x0, hold.y - hold.y0);  // the course being set by hand
  lines.geometry.instanceCount = n; lines.geometry.attributes.instanceStart.data.needsUpdate = true;
  boat.position.set(b.x, b.y, 1); boat.rotation.z = b.a;
  renderer.render(scene, camera);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), high = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect();      // in a short wide window the rail stands in the top row and the readout at the foot
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, high ? rail.bottom : read.bottom) + 10, bottom = (high ? read.top : rail.top) - 10;
  const w = innerWidth, h = Math.max(120, bottom - top), cy = top + h / 2, upright = h > w;
  const z = Math.min((upright ? h : w) / (2 * (LONG + .9)), (upright ? w : h) / (2 * (H + .7)));      // pixels to a unit: the board is always the same reach of river, fitted whole
  ext = (upright ? Math.max(cy, innerHeight - cy) : w / 2) / z + 1;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, innerHeight, false); rule.resolution.set(w, innerHeight);
  camera.left = -w / 2 / z; camera.right = w / 2 / z; camera.top = cy / z; camera.bottom = -(innerHeight - cy) / z;
  camera.up.set(upright ? -1 : 0, upright ? 0 : 1, 0); camera.position.set(0, 0, 10); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();      // in a tall window the river runs down the screen
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- hands ----------
const point = e => { const v = new THREE.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0).unproject(camera); return { x: v.x, y: v.y }; };
// Press on the water and drag: the direction of the drag is the course to steer, and the engine runs while the press is held.
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); const p = point(e); hold = { x0: p.x, y0: p.y, x: p.x, y: p.y }; if (state !== 'play') cast(); });
canvas.addEventListener('pointermove', e => { if (hold && e.isPrimary) Object.assign(hold, point(e)); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { if (hold) { hold = null; b.throttle = 0; } });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || e.target.closest?.('a, button, input')) return;
  e.preventDefault(); keys.add(e.key); if (state !== 'play') cast();
  if (!e.repeat) b.throttle = Math.max(0, Math.min(1, b.throttle + (e.key === 'ArrowUp' ? .15 : e.key === 'ArrowDown' ? -.15 : 0)));      // a tap is a notch on the engine; holding runs it up
});
addEventListener('keyup', e => keys.delete(e.key));
addEventListener('blur', () => { keys.clear(); away = true; }); addEventListener('focus', () => { away = false; });      // the shift waits while the window is not in use
function cast() {
  state = 'play'; left = SHIFT; crossings = 0; berth(true); moor(from); $('go').textContent = 'Start again'; asked = 0;
  said('Cast off. The dashed line is your true track: turn upstream until it ends in the ring.'); tell();
}
$('go').addEventListener('click', () => {
  if (state === 'play' && left < SHIFT && performance.now() - asked > 3000) { asked = performance.now(); return said('Press again to give up this shift and start another.'); }
  cast();
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; const c = stiffness(crossings);
  if (away) return;
  if (!reduce || state === 'play') for (const m of marks) { m.x += current(m.y, c) * dt; if (m.x > 20) m.x -= 40; }
  if (state === 'play') {
    let turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
    if (keys.has('ArrowUp')) b.throttle = Math.min(1, b.throttle + dt * 1.5); if (keys.has('ArrowDown')) b.throttle = Math.max(0, b.throttle - dt * 1.5);
    if (hold) {
      b.throttle = 1; const dx = hold.x - hold.x0, dy = hold.y - hold.y0;
      if (Math.hypot(dx, dy) > .35) { const d = Math.atan2(Math.sin(Math.atan2(dy, dx) - b.a), Math.cos(Math.atan2(dy, dx) - b.a)); turn = Math.max(-1, Math.min(1, d / (TURN * dt || 1))); }      // come round to the dragged course, no faster than the boat can turn
    }
    const before = Math.ceil(left);
    if (step(b, dt, turn, c)) { moor(from); said('Swept over the weir. Back at the last jetty: aim further upstream.'); }
    else if (landed(b, to)) { crossings++; berth(false); b.throttle = 0; said(`Landed: ${many(crossings)}.${stiffness(crossings) > c ? ' The river runs harder now.' : ''} Back across to the ring.`); }
    if (b.throttle > 0 || left < SHIFT) left -= dt;                       // the clock starts with the engine
    const t = Math.ceil(left); if (t !== before && (t === 30 || t === 10)) said(`${t} seconds left.`);
    if (left <= 0) {
      left = 0; state = 'over'; hold = null; moor(from); $('go').textContent = 'Cast off'; const record = crossings > best; if (record) { best = crossings; store.set('ferryBest', best); }
      said(`Shift over: ${many(crossings)}${record ? ', your best yet' : ''}. Cast off for another.`);
    }
    tell();
  }
  draw();
}
berth(true); moor(from); tell(); resize(); requestAnimationFrame(frame);
said('Press on the water and drag the way you want to steer, or use the arrow keys. Land in the ring on the far bank.');

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const near = (p, q, e) => Math.abs(p - q) < e;
  console.assert(current(0, 1.5) === 1.5 && current(H, 1.5) === 0 && current(-H, 1.5) === 0 && current(2.5, 2) === 1.5, 'the river runs fastest in midstream and is still at the banks');
  console.assert(stiffness(0) === .6 && stiffness(15) > stiffness(14) && stiffness(99) < SPEED, 'the river stiffens all shift long but never outruns the boat');
  const straight = { x: 0, y: -TIP, a: Math.PI / 2, throttle: 1 }; for (let i = 0; i < 2000 && straight.y < TIP - .12; i++) step(straight, 1 / 120, 0, 1.2);
  console.assert(straight.x > 1.5, 'pointing straight across, the boat is carried downstream');
  const t = track({ x: 0, y: -TIP, a: Math.PI / 2, throttle: 0 }, 1.2, 1);
  console.assert(near(t[t.length - 2], straight.x, .3) && t[t.length - 1] >= TIP - .3 && t.length < 80, 'and the dashed track ends where it will really land');
  const held = { x: 0, y: 0, a: Math.PI / 2 + crab(current(0, 1.2)), throttle: 1 }; step(held, 1 / 120, 0, 1.2);
  console.assert(near(held.x, 0, 1e-9) && held.y > 0, 'pointing upstream by the crab angle, it goes straight across');
  console.assert(step({ x: LONG - .01, y: 0, a: 0, throttle: 1 }, .1, 0, 1) === true && step({ x: -LONG, y: 0, a: Math.PI, throttle: 1 }, .1, 0, 0) === false, 'past the weir is swept; the top of the reach only stops the boat');
  console.assert(landed({ x: 1, y: TIP - .2 }, { x: 1.3, side: 1 }) && !landed({ x: 1, y: -TIP }, { x: 1.3, side: 1 }), 'landing means reaching the end of the right jetty');
  console.log('FERRY SELFTEST DONE', $('readout').textContent);
}
window.ferry = { current, stiffness, crab, step, track, b, to, get state() { return state; } };
