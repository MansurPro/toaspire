// Quay Crane: stow twelve boxes in a ship. The load hangs from the trolley on a rope and swings like the pendulum it is.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);

// ---------- the quay, in metres ----------
const G = 9.81, BEAM = 16, BOX = [2.6, 2.4], PAD = -9, COLS = [5.5, 8.5, 11.5, 14.5], HIGH = 3, LIST = 4, RUN = [-14, 17], ROPE = [2.5, 18], PACE = 1.5, PUSH = 2.6, SIDE = 3.6, PIVOT = [10, -1.2];      // gravity, the beam's height, a box's width and height, where boxes wait on the quay, the four stacks in the ship, how high a stack may go, the list the ship will bear (degrees), the trolley's travel, the rope's shortest and longest, how much faster than life the quay is shown, how hard the trolley can be pushed (m/s²), the height of the ship's sides, and the point she lists about
// One step of the crane: the trolley is pushed at `ax`, the rope hoisted at `hoist`, and the load swings under it. Angle `a` is the rope off plumb, positive towards the ship.
export function swing(c, dt, ax, hoist) {
  const v0 = c.v, l0 = c.l;
  c.v = Math.max(-6, Math.min(6, c.v + ax * dt)); const x = Math.max(RUN[0], Math.min(RUN[1], c.x + c.v * dt)); if (x !== c.x + c.v * dt) c.v = 0; c.x = x;      // top speed, and the stops at the ends of the beam
  c.l = Math.max(ROPE[0], Math.min(ROPE[1], c.l + hoist * dt));
  const push = (c.v - v0) / dt, pay = (c.l - l0) / dt;                   // what the trolley and the rope really did, after their limits
  c.w += (-G / c.l * Math.sin(c.a) - push / c.l * Math.cos(c.a) - 2 * pay / c.l * c.w - .22 * c.w) * dt; c.a += c.w * dt;      // gravity, the pivot's push, the whip of a shortening rope, and a little air
}
export const hook = c => [c.x + c.l * Math.sin(c.a), BEAM - c.l * Math.cos(c.a)];
// How far the ship lists, in degrees, with these many boxes in its four stacks: positive is away from the quay.
export const list = n => 1.2 * (-1.5 * n[0] - .5 * n[1] + .5 * n[2] + 1.5 * n[3]);
// Turn a point about the ship's pivot by `deg` degrees: positive puts her seaward side down.
export const heel = (x, y, deg) => { const r = -deg * Math.PI / 180, dx = x - PIVOT[0], dy = y - PIVOT[1]; return [PIVOT[0] + dx * Math.cos(r) - dy * Math.sin(r), PIVOT[1] + dx * Math.sin(r) + dy * Math.cos(r)]; };
// What stands at `x` on the quay side: the quay, or the waiting box.
export const ashore = (x, waiting) => waiting && Math.abs(x - PAD) < BOX[0] / 2 ? BOX[1] : x < -1 ? 0 : -3;
// What stands at `x` aboard, measured in the ship's own frame: her sides, a stack, the bottom of the hold, or nothing (the water).
export function aboard(x, n) {
  if ((x > 2 && x < 3.5) || (x > 16.5 && x < 18.6)) return SIDE;
  const i = COLS.findIndex(c => Math.abs(x - c) < 1.5); if (i >= 0) return n[i] * BOX[1];
  return x >= 3.5 && x <= 16.5 ? 0 : -3;
}

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('quay');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'pins']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2 }), MAX = 520;
const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(MAX * 6)), rule); lines.frustumCulled = false; scene.add(lines);
const piece = new THREE.Mesh(new THREE.PlaneGeometry(BOX[0], BOX[1]), new THREE.MeshBasicMaterial({ color: css('--piece') })); piece.position.z = -1; scene.add(piece);      // the playing piece: the box on the hook

// ---------- state ----------
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const c = { x: PAD, v: 0, l: 8, a: 0, w: 0 }, keys = new Set(), coarse = matchMedia('(pointer: coarse)').matches;
let stacks = [0, 0, 0, 0], carrying = false, clock = 0, started = false, done = false, away = false, aim = null, shown = '', told = 0, last1 = '', asked = 0, down = false, zoom = 20;
let best = Math.max(0, parseFloat(store.get('craneBest')) || 0);
const said = msg => { $('said').textContent = msg; told = performance.now(); last1 = msg; };
const stowed = () => stacks.reduce((a, b) => a + b, 0), mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const nag = msg => { if (msg !== last1 && performance.now() - told > 800) said(msg); };      // a refusal is said once, and gives the line before it time to be read
function tell() {
  const text = `<span>${stowed()} of ${COLS.length * HIGH} stowed</span> <span>${mmss(clock)}</span> <span>${best ? 'best ' + mmss(best) : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const tilt = list(stacks); $('pinList').textContent = Math.abs(tilt) < .01 ? 'upright' : `lists ${Math.abs(tilt).toFixed(1)}° ${tilt > 0 ? 'to seaward' : 'to the quay'}`;
}
const pinAt = (id, x, y, dy = 0) => { const v = new THREE.Vector3(x, y, 0).project(camera), el = $(id); el.style.left = (v.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - v.y) / 2 * innerHeight + dy + 'px'; };

function draw() {
  const arr = lines.geometry.attributes.instanceStart.data.array; let k = 0;
  const seg = (x1, y1, x2, y2) => { if (k >= MAX) return; arr.set([x1, y1, 0, x2, y2, 0], k++ * 6); };
  const tilt = list(stacks), ship = (x1, y1, x2, y2) => seg(...heel(x1, y1, tilt), ...heel(x2, y2, tilt));      // everything aboard is ruled in the ship's frame, so she and her boxes list together
  const box = (x, y, rule4 = seg) => { const w = BOX[0] / 2, h = BOX[1]; rule4(x - w, y, x + w, y); rule4(x + w, y, x + w, y + h); rule4(x + w, y + h, x - w, y + h); rule4(x - w, y + h, x - w, y); };      // a box standing on the level y
  const edge = -camera.left + 2 > 0 ? camera.left - 1 : -40;
  seg(edge, 0, -1, 0); seg(-1, 0, -1, -3);                                // the quay and its wall
  for (let x = -.2; x < camera.right + 1; x += 1.6) if (x < 1.2 || x > 19.4) seg(x, -1.2, x + .8, -1.2);      // the water
  ship(2, SIDE, 3.4, -2.6); ship(3.4, -2.6, 16.6, -2.6); ship(16.6, -2.6, 18.6, SIDE); ship(2, SIDE, 3.5, SIDE); ship(3.5, SIDE, 3.5, 0); ship(16.5, SIDE, 18.6, SIDE); ship(16.5, SIDE, 16.5, 0);      // the ship end-on: her hull, open at the hold
  ship(3.5, 0, 16.5, 0); for (const x of [4, 7, 10, 13, 16]) ship(x, 0, x, .6);      // the bottom of the hold, with a guide standing between each pair of stacks
  stacks.forEach((n, i) => { for (let j = 0; j < n; j++) box(COLS[i], j * BOX[1], ship); });
  if (!carrying && !done) box(PAD, 0);
  seg(-15.5, BEAM, 19, BEAM); seg(-15.5, BEAM + .9, 19, BEAM + .9); for (let x = -15.5, up = true; x < 18.5; x += 1.15, up = !up) seg(x, BEAM + (up ? 0 : .9), x + 1.15, BEAM + (up ? .9 : 0));      // the beam, braced in a zigzag
  for (const x of [-13.5, -3]) seg(x, 0, x, BEAM); seg(-3, BEAM + .9, -3, BEAM + 4.6); seg(-3, BEAM + 4.6, 19, BEAM + .9); seg(-3, BEAM + 4.6, -15.5, BEAM + .9);      // two legs on the quay, a mast over the waterside one and its two stays
  for (const x of RUN) { const e = x + Math.sign(x) * 1.1; seg(e, BEAM, e, BEAM - .9); }      // the stops at the ends of the trolley's run
  seg(c.x - .9, BEAM, c.x + .9, BEAM); seg(c.x - .9, BEAM - .7, c.x + .9, BEAM - .7); seg(c.x - .9, BEAM, c.x - .9, BEAM - .7); seg(c.x + .9, BEAM, c.x + .9, BEAM - .7);      // the trolley
  const [hx, hy] = hook(c), foot = c.x < 1.2 ? Math.max(0, ashore(c.x, !carrying)) : Math.max(-1.2, aboard(c.x, stacks));
  for (let y = BEAM - 1.2; y > foot + .3; y -= .9) seg(c.x, y, c.x, Math.max(foot, y - .45));      // plumb: a dashed line straight down from the trolley, to read the swing against
  seg(c.x, BEAM - .7, hx, hy); seg(hx - BOX[0] / 2, hy, hx + BOX[0] / 2, hy); if (carrying) seg(hx - BOX[0] / 2, hy + .28, hx + BOX[0] / 2, hy + .28);      // the rope and the spreader, ruled double while it is locked on
  piece.visible = carrying; if (carrying) { piece.position.set(hx, hy - BOX[1] / 2, -1); box(hx, hy - BOX[1]); }
  pinAt('pinList', 10, -2.6, 20); pinAt('pinQuay', -9, 0, 16);
  lines.geometry.instanceCount = k; lines.geometry.attributes.instanceStart.data.needsUpdate = true;
  renderer.render(scene, camera);
}
function resize() {
  const go = $('go'), was = go.hidden; go.hidden = false;                 // measured with its button showing, so the button's arrival does not move the drawing
  const rail = document.querySelector('.rail').getBoundingClientRect(), high = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(); go.hidden = was;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, high ? rail.bottom : read.bottom) + 10, bottom = (high ? read.top : rail.top) - 10;
  const w = innerWidth, h = Math.max(120, bottom - top), cy = top + h / 2, z = Math.min(w / 37.5, h / 27.5), mx = 1.75, my = 8.6;      // pixels to a metre: quay, ship and crane fitted whole
  zoom = z; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, innerHeight, false); rule.resolution.set(w, innerHeight);
  camera.left = mx - w / 2 / z; camera.right = mx + w / 2 / z; camera.top = my + cy / z; camera.bottom = my - (innerHeight - cy) / z; camera.updateProjectionMatrix();
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize);

// ---------- hands ----------
const point = e => { const v = new THREE.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0).unproject(camera); return { x: v.x, y: v.y }; };
const begin = () => { if (!started) { started = true; $('go').hidden = false; } };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still steers */ } aim = point(e); begin(); });
canvas.addEventListener('pointermove', e => { if (aim && e.isPrimary) aim = point(e); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { aim = null; });
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); keys.add(e.key); begin(); });
addEventListener('keyup', e => keys.delete(e.key));
addEventListener('blur', () => { keys.clear(); aim = null; away = true; }); addEventListener('focus', () => { away = false; });
function again() {
  stacks = [0, 0, 0, 0]; carrying = false; clock = 0; started = done = down = false; asked = 0; Object.assign(c, { x: PAD, v: 0, l: 8, a: 0, w: 0 }); $('go').hidden = true;
  said(`Set the spreader down on the box on the quay. Hold the pointer where you want the load${coarse ? '' : ', or use the arrow keys'}.`); tell(); draw();
}
$('go').addEventListener('click', () => {
  if (!done && stowed() && performance.now() - asked > 3000) { asked = performance.now(); return said('Press again to empty the ship and start over.'); }
  again();
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)) * PACE; last = now;
  if (away || done) return;
  if (started) clock += dt / PACE;
  for (let t = dt; t > 0; t -= .01) {
    const h = Math.min(.01, t), load = carrying ? BOX[1] : 0, before = { ...c };
    let ax = ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * PUSH, hoist = ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * 5;
    if (aim) { ax = Math.max(-PUSH, Math.min(PUSH, 2 * (aim.x - c.x) - 2.6 * c.v)); hoist = Math.max(-5, Math.min(5, 4 * ((BEAM - aim.y - load / 2) - c.l))); }      // the trolley makes for the pointer and brakes as it nears; the rope pays out until the load is at the pointer's height
    else if (!ax) ax = Math.max(-PUSH, Math.min(PUSH, -4 * c.v));        // hands off, the trolley brakes
    swing(c, h, ax, hoist);
    const [x, y] = hook(c), sea = x > 1.2, tilt = list(stacks), [sx, sy] = sea ? heel(x, y - load, -tilt) : [x, y - load];      // aboard, the load is judged in the ship's own listing frame
    const floor = Math.max(...[-1.25, 0, 1.25].map(d => sea ? aboard(sx + d, stacks) : ashore(sx + d, !carrying)));      // the load has a width: it comes down on the highest thing under it
    if (sy > floor + .02) { down = false; continue; }
    if (floor > sy + .3) { Object.assign(c, before, { v: 0, w: -.3 * before.w }); nag(sea ? 'That is the ship\'s side. Lift it clear.' : 'Lift it clear.'); continue; }      // met side-on: it stops and knocks back, it does not climb
    c.l = Math.max(ROPE[0], c.l - (floor - sy) / Math.cos(c.a)); c.w = 0;   // resting on what is under it: the rope goes no slacker and the swing is over
    if (down) continue; down = true;                                     // judged once, at the moment it touches down
    const calm = Math.abs(before.l * before.w) < .8 && Math.abs(before.a) < .06;
    if (!carrying) {
      if (!sea && floor === BOX[1] && Math.abs(x - PAD) < .6) { carrying = true; down = false; said('Locked on. Carry it over the ship and set it down in a bay once it hangs still under the trolley.'); }
      else if (!sea && floor === BOX[1]) nag('Not square on the box.');
      continue;
    }
    if (!sea) { if (Math.abs(x - PAD) > 2) nag('That is the quay. The box goes in the ship.'); continue; }
    const i = COLS.findIndex(col => Math.abs(sx - col) < Math.max(.45, 7 / zoom)), next = stacks.map((n, j) => n + (j === i));
    if (i < 0) nag('Not square in a bay. Bring it down between two of the guides in the hold.');
    else if (stacks[i] >= HIGH) nag('That bay is full.');
    else if (Math.abs(list(next)) > LIST) nag(`She would list ${Math.abs(list(next)).toFixed(1)}°. Load the other side first.`);
    else if (!calm) nag('Still swinging: it will not sit square. Lift it, let it hang still, and come down again.');
    else {
      stacks = next; carrying = false; down = false; c.l -= .6;
      if (stowed() === COLS.length * HIGH) { done = true; const record = !best || clock < best; if (record) { best = clock; store.set('craneBest', best.toFixed(1)); } said(`All twelve stowed in ${mmss(clock)}${record ? ', your best yet' : ''}. Start again to beat it.`); }
      else said(`Stowed: ${stowed()} of ${COLS.length * HIGH}. Back to the quay for the next.`);
    }
  }
  tell(); draw();
}
again(); resize(); new ResizeObserver(resize).observe(document.querySelector('.rail')); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const p = { x: 0, v: 0, l: 9, a: .05, w: 0 }; let t = 0, turns = 0, was = p.a; while (turns < 2 && t < 30) { swing(p, .001, 0, 0); t += .001; if (was < 0 && p.a >= 0) turns++; was = p.a; }
  const first = t; while (turns < 3 && t < 60) { swing(p, .001, 0, 0); t += .001; if (was < 0 && p.a >= 0) turns++; was = p.a; }
  console.assert(Math.abs((t - first) - 2 * Math.PI * Math.sqrt(9 / G)) < .1, 'a load on nine metres of rope swings in the time a nine-metre pendulum takes');
  const q = { x: 0, v: 0, l: 9, a: 0, w: 0 }; swing(q, .01, PUSH, 0); console.assert(q.a < 0 && q.x > 0, 'a trolley setting off towards the ship leaves its load hanging back');
  const s = { x: -14, v: 0, l: 9, a: 0, w: 0 }; let given = 0, lean = 0; while (s.v < 6) { swing(s, .001, PUSH, 0); given = Math.max(given, Math.abs(s.a) + Math.abs(s.w) * Math.sqrt(9 / G)); } for (let i = 0; i < 3000; i++) { swing(s, .001, PUSH, 0); lean = Math.max(lean, Math.abs(s.a)); }
  console.assert(s.v === 6 && lean > .1 && lean <= given, 'at steady top speed nothing pushes the load, so it only swings out what it was given');
  const up = { x: 0, v: 0, l: 13, a: .087, w: 0 }, kept = { ...up }; let wide = 0, plain = 0; for (let i = 0; i < 6000; i++) { swing(up, .001, 0, i < 1800 ? -5 : 0); swing(kept, .001, 0, 0); if (i > 1800) { wide = Math.max(wide, Math.abs(up.a)); plain = Math.max(plain, Math.abs(kept.a)); } }
  console.assert(wide > plain * 1.3, 'hoisting a swinging load whips the swing wider');
  console.assert(list([0, 0, 0, 0]) === 0 && list([1, 0, 0, 1]) === 0 && list([0, 0, 0, 3]) > LIST && list([3, 0, 0, 0]) < -LIST && Math.abs(list([0, 0, 2, 1])) <= LIST, 'the ship lists towards her heavier side, and too far if one outer stack is filled alone');
  console.assert(ashore(PAD, true) === BOX[1] && ashore(PAD, false) === 0 && ashore(0, false) === -3 && aboard(COLS[2], [0, 0, 2, 0]) === 2 * BOX[1] && aboard(2.8, [0, 0, 0, 0]) === SIDE && aboard(1.5, [0, 0, 0, 0]) === -3, 'the load comes down on the box, the quay, a stack, the ship\'s side or the water');
  const [bx, by] = heel(16, 0, 3.6), [fx, fy] = heel(...heel(16, 0, 3.6), -3.6); console.assert(by < 0 && Math.abs(fx - 16) < 1e-9 && Math.abs(fy) < 1e-9 && bx > 15.9, 'listing to seaward puts her seaward side down, and the turn can be undone');
  let ways = 0; (function fill(n, k) { if (k === 12) { ways++; return; } for (let i = 0; i < 4 && !ways; i++) if (n[i] < HIGH) { const m = n.map((v, j) => v + (j === i)); if (Math.abs(list(m)) <= LIST) fill(m, k + 1); } })([0, 0, 0, 0], 0);
  console.assert(ways > 0, 'there is an order of loading that fills the ship without her listing too far');
  console.log('CRANE SELFTEST DONE', $('readout').textContent);
}
window.crane = { swing, hook, list, heel, ashore, aboard, c, get stacks() { return stacks; }, get carrying() { return carrying; } };
