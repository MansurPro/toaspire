// Zoetrope: a turntable of twelve balls, each caught at a different moment of one bounce, under a lamp that flashes so many times a turn.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = 2 * Math.PI, BALLS = 12, PEGS = 13;

// ---------- the trick ----------
// The table as the eye gets it: under a lamp that flashes `f` times a turn it is seen only where each flash caught it (f = 0 is steady light).
export const held = (turn, f) => f ? Math.floor(turn * f + 1e-9) / f : turn;
// How many places a ring of `n` things seems to creep in one turn of the table under `f` flashes: 0 is standing still, negative is backwards.
export function creep(n, f) { const step = n / f; return Math.round((step - Math.round(step)) * f * 1e6) / 1e6; }
const WORD = ['no', 'one', 'two', 'three'];
const slip = c => `${c > 0 ? 'on with' : 'back against'} the turn, ${WORD[Math.abs(c)] ?? Math.abs(c)} place${Math.abs(c) === 1 ? '' : 's'} a turn`;
const short = c => c === 0 ? 'still' : `${c > 0 ? '+' : '\u2212'}${Math.abs(c)} place${Math.abs(c) === 1 ? '' : 's'} a turn`;

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('wheel');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 100);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2 }), solid = new THREE.MeshBasicMaterial({ color: ink }), moat = new THREE.MeshBasicMaterial({ color: ground, side: THREE.BackSide });
const R = 3, RING = R * .7, RIM = R + .25, HIGH = 1, BALL = .27;         // table radius, where the balls stand, where the pegs stand, how high a ball bounces, and its radius
const table = new THREE.Group(); scene.add(table);
const segs = [];
const circle = (r, y = 0, n = 96) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; segs.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); } };
circle(R + .55); circle(.18);
for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; segs.push(Math.cos(a) * .18, 0, Math.sin(a) * .18, Math.cos(a) * (RING - .55), 0, Math.sin(a) * (RING - .55)); }      // four spokes, so a steady lamp shows the table turning
for (let i = 0; i < BALLS; i++) {
  const p = i / BALLS, a = p * TAU, x = Math.cos(a) * RING, z = Math.sin(a) * RING, up = 4 * p * (1 - p), squash = 1 - .32 * Math.max(0, 1 - up * 5);      // the bounce is one parabola; the ball flattens as it lands
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL, 24, 16), solid); ball.scale.set(1 + (1 - squash) * .6, squash, 1 + (1 - squash) * .6); ball.position.set(x, BALL * squash + up * HIGH, z); table.add(ball);
  const halo = new THREE.Mesh(ball.geometry, moat); halo.scale.copy(ball.scale).multiplyScalar(1.16); halo.position.copy(ball.position); table.add(halo);      // a moat of ground round each ball, so two that overlap still read as two
  for (let k = 0; k < 20; k++) { const s = k / 20 * TAU, e = (k + 1) / 20 * TAU; segs.push(x + Math.cos(s) * BALL, 0, z + Math.sin(s) * BALL, x + Math.cos(e) * BALL, 0, z + Math.sin(e) * BALL); }      // where it lands
}
for (let i = 0; i < PEGS; i++) {
  const a = -i / PEGS * TAU, x = Math.cos(a) * RIM, z = Math.sin(a) * RIM;
  segs.push(x, 0, z, x, .42, z); const knob = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), solid); knob.position.set(x, .5, z); table.add(knob);
}
const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(segs), rule); lines.frustumCulled = false; table.add(lines);

// ---------- state ----------
let turn = 0, speed = 1, flashes = 12, running = !reduce;                // turn: how many turns the table has made
const said = msg => { $('said').textContent = msg; };
const WHY = {
  0: 'One turn laid flat: twelve ball ticks above the rule, thirteen peg ticks below. Steady light: no flashes, so nothing is caught and everything whirls past.',
  11: 'One turn laid flat: ball ticks above, peg ticks below, a dot for each flash. The flashes come wider apart than either set of ticks, so each one finds both rings a little further on.',
  12: 'One turn laid flat: ball ticks above, peg ticks below, a dot for each flash. Every flash lands on a ball tick, so each ball is caught where the one before stood. The peg ticks sit closer, so each flash finds the pegs a little further on.',
  13: 'One turn laid flat: ball ticks above, peg ticks below, a dot for each flash. Every flash lands on a peg tick, so the pegs are caught where they stood. The ball ticks sit wider, so each flash falls short of the next ball and the ring slips back.',
};
let dots = [], lit = -1;
function strip() {                                                      // one turn laid flat: ball ticks above, flash dots on the rule, peg ticks below
  const w = Math.max(100, $('strip').clientWidth) - 14, at = k => 7 + k * w, r = innerWidth <= 760 ? 4 : 6; $('strip').setAttribute('viewBox', `0 0 ${w + 14} 52`);      // drawn pixel for pixel, so the dots stay round
  let s = `<line x1="7" y1="26" x2="${w + 7}" y2="26"/>`;
  for (let i = 0; i <= BALLS; i++) s += `<line x1="${at(i / BALLS)}" y1="${i === BALLS ? 16 : 4}" x2="${at(i / BALLS)}" y2="26"/>`;      // the last tick is the first come round again, drawn half height
  for (let i = 0; i <= PEGS; i++) s += `<line x1="${at(i / PEGS)}" y1="26" x2="${at(i / PEGS)}" y2="${i === PEGS ? 36 : 48}"/>`;
  for (let i = 0; i < flashes; i++) s += `<circle cx="${at(i / flashes)}" cy="26" r="${r}"/>`;
  $('strip').innerHTML = s; dots = [...$('strip').querySelectorAll('circle')]; lit = -1; mark();
  $('striplabel').textContent = WHY[flashes];
}
function mark() {                                                       // the latest flash is the open dot; it moves only when the lamp flashes
  const k = flashes ? Math.floor(turn * flashes + 1e-9) % flashes : -1; if (k === lit) return;
  dots[lit]?.removeAttribute('class'); dots[k]?.setAttribute('class', 'now'); lit = k;
}
function tell() {
  const cb = creep(BALLS, flashes), cp = creep(PEGS, flashes);
  $('readout').innerHTML = flashes ? `<span>${flashes} flashes a turn</span> <span>balls ${cb ? short(cb) : 'on the spot'}</span> <span>pegs ${short(cp)}</span>` : '<span>Steady light</span> <span>everything whirls past</span>';
  $('speedv').textContent = speed.toFixed(2); $('speed').setAttribute('aria-valuetext', `${speed.toFixed(2)} turns a second`);
  strip();
  return flashes ? `${flashes} flashes a turn: the balls ${cb ? 'bounce, slipping ' + slip(cb) : 'bounce on the spot'}; the pegs ${cp ? 'slip ' + slip(cp) : 'stand still'}. Between flashes you go on seeing the last one.` : 'Steady light: nothing is caught, so everything whirls past.';
}
let band = { top: 0, h: 1, w: 1 };
function draw() {
  table.rotation.y = held(turn, flashes) * TAU; mark();
  renderer.setViewport(0, innerHeight - band.top - band.h, band.w, band.h);
  renderer.render(scene, camera);
}
function resize() {
  const [intro, read, rail] = ['.intro', '.readout', '.rail'].map(q => document.querySelector(q).getBoundingClientRect()), side = rail.left > innerWidth / 2;      // in a short wide window the rail stands at the right and the readout at the foot
  const top = (side ? intro.bottom : Math.max(intro.bottom, read.bottom)) + 8, bottom = (side ? read.top || innerHeight : rail.top) - 8;
  const room = Math.max(80, bottom - top), h = Math.min(room, 640); band = { top: top + (room - h) / 2, h, w: side ? rail.left : innerWidth };      // never drawn taller than 640 pixels, so no ball grows into a large flickering patch
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); rule.resolution.set(band.w, band.h);
  camera.aspect = band.w / band.h;
  // Fit by trial: stand back, see where the table's rim and the top of the highest bounce land, and step in until they fill the band.
  const el = 38 * Math.PI / 180, half = Math.tan(camera.fov * Math.PI / 360), v = new THREE.Vector3(); let d = 14, aim = HIGH * .3;
  for (let pass = 0; pass < 5; pass++) {
    camera.position.set(0, aim + Math.sin(el) * d, Math.cos(el) * d); camera.lookAt(0, aim, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    let wide = 0, lo = 1, hi = -1;
    for (let k = 0; k < 48; k++) for (const [r, y] of [[R + .55, 0], [RING + BALL, HIGH + 2 * BALL], [RIM, .6]]) { v.set(Math.cos(k / 48 * TAU) * r, y, Math.sin(k / 48 * TAU) * r).project(camera); wide = Math.max(wide, Math.abs(v.x)); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
    aim += (hi + lo) / 2 * d * half; d *= Math.max(wide, (hi - lo) / 2) / .92;
  }
  camera.position.set(0, aim + Math.sin(el) * d, Math.cos(el) * d); camera.lookAt(0, aim, 0); camera.updateProjectionMatrix();
  renderer.clear(); strip(); draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); const watch = new ResizeObserver(resize); for (const el of document.querySelectorAll('.rail, .readout')) watch.observe(el);

// ---------- hands ----------
$('rail').addEventListener('submit', e => e.preventDefault());
for (const r of document.querySelectorAll('input[name=lamp]')) r.addEventListener('change', () => { flashes = +r.value; said(tell()); draw(); });
$('speed').addEventListener('input', e => { speed = +e.target.value; tell(); });
function setRunning(on, msg) { running = on; $('run').textContent = on ? 'Stop' : 'Run'; said(msg); }
$('run').addEventListener('click', () => setRunning(!running, running ? 'Stopped. Now you can see each ball is a different moment of one bounce.' : tell()));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (!running) return;
  turn += speed * dt; draw();
}
$('speed').value = speed; tell(); resize(); requestAnimationFrame(frame);
setRunning(running, reduce ? 'The table is stopped: each ball is a different moment of one bounce. Press Run to turn it.' : 'The table turns once a second and the lamp catches it twelve times a turn. Choose None to see it whirl, or 13 to make the balls slip back.');

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(creep(12, 12) === 0 && creep(12, 13) === -1 && creep(12, 11) === 1 && creep(13, 13) === 0 && creep(13, 12) === 1 && creep(12, 6) === 0 && creep(13, 11) === 2, 'a ring stands still when the flashes match it, creeps back under more flashes and forward under fewer');
  console.assert(held(.49, 0) === .49 && held(.49, 12) === 5 / 12 && held(1, 12) === 1 && held(.999, 13) === 12 / 13, 'under flashes the table is seen only where the last flash caught it');
  let still = true; for (let k = 0; k < 40; k++) { const a = held(k / 12 + .01, 12) * BALLS; if (Math.abs(a - Math.round(a)) > 1e-6) still = false; }
  console.assert(still, 'twelve flashes a turn always catch a ball exactly where the last one stood');
  console.log('ZOETROPE SELFTEST DONE', $('readout').textContent);
}
window.zoetrope = { creep, held };
