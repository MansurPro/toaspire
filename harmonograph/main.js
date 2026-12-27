// Harmonograph: two pendulums swing a pen, one left and right, one up and down, and the figure winds inward as they tire.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the machine ----------
const N = 7000, SWINGS = 36, TAU = 2 * Math.PI, FADE = 2.3, SECONDS = 20;      // points in a figure, swings of the faster pendulum, how far the swing has died when the pen lifts (e to the minus this), and how long a figure takes to draw
// Where the pen is at time u (0 at the start, 1 when the pendulums have all but stopped): a and b are the beats, off the percentage the second is out of true, phase in degrees.
export function pen(u, a, b, off, phase) {
  const t = u * SWINGS * TAU / Math.max(a, b), k = Math.exp(-FADE * u);      // the faster pendulum always makes the same number of swings, so every ratio lays down about the same ink
  return [Math.sin(a * t + phase * Math.PI / 180) * k, Math.sin(b * (1 + off / 100) * t) * k];
}

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('paper');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
renderer.setClearColor(ground);
const fine = new LineMaterial({ color: ink, linewidth: 1.5 }), rule = new LineMaterial({ color: ink, linewidth: 2 });
const figure = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(N * 6)), fine); figure.frustumCulled = false; scene.add(figure);
const EDGE = 1.16;                                                       // the tracks run just outside the figure's square
const tracks = new LineSegments2(new LineSegmentsGeometry().setPositions([-1, -EDGE, 0, 1, -EDGE, 0, -EDGE, -1, 0, -EDGE, 1, 0, -1, -EDGE - .04, 0, -1, -EDGE + .04, 0, 1, -EDGE - .04, 0, 1, -EDGE + .04, 0, -EDGE - .04, -1, 0, -EDGE + .04, -1, 0, -EDGE - .04, 1, 0, -EDGE + .04, 1, 0]), rule); scene.add(tracks);
const bob = () => { const m = new THREE.Mesh(new THREE.CircleGeometry(.045, 32), new THREE.MeshBasicMaterial({ color: ink })); scene.add(m); return m; };
const bobX = bob(), bobY = bob(), nib = bob(); nib.scale.setScalar(.45);

// ---------- state ----------
const view = { z: 1, cx: 0, cy: 0 };
let a = 3, b = 4, off = .4, phase = 90, shown = 1, swinging = false;      // shown: how much of the figure is drawn, 0 to 1
const said = msg => { $('said').textContent = msg; };
function plot() {
  const arr = figure.geometry.attributes.instanceStart.data.array; let p = pen(0, a, b, off, phase);
  for (let i = 0, o = 0; i < N; i++, o += 6) { const q = pen((i + 1) / N, a, b, off, phase); arr[o] = p[0]; arr[o + 1] = p[1]; arr[o + 3] = q[0]; arr[o + 4] = q[1]; p = q; }
  figure.geometry.attributes.instanceStart.data.needsUpdate = true;
  const offText = off ? off.toFixed(2).replace(/0$/, '') + '% off true' : 'dead true';
  $('readout').innerHTML = `<span>${a} beats across to ${b} up</span> <span>${offText}</span> <span>starts ${phase}° ahead</span>`;
  $('offv').textContent = off ? off.toFixed(2).replace(/0$/, '') + '%' : 'dead true'; $('phasev').textContent = phase + '°';
  $('off').setAttribute('aria-valuetext', offText); $('phase').setAttribute('aria-valuetext', `${phase} degrees`);
}
function draw() {
  figure.geometry.instanceCount = Math.max(1, Math.round(shown * N));
  const [x, y] = swinging ? pen(shown, a, b, off, phase) : [0, 0]; bobX.position.set(x, -EDGE, 0); bobY.position.set(-EDGE, y, 0); nib.position.set(x, y, 0); nib.visible = swinging;      // at rest both bobs hang at the middle of their tracks
  renderer.render(scene, camera);
}
function settle(msg) { swinging = false; shown = 1; plot(); draw(); $('swing').textContent = 'Swing'; if (msg) said(msg); }

function resize() {
  const top = Math.max(...[...document.querySelectorAll('.intro, .readout')].map(el => el.getBoundingClientRect().bottom)) + 10, bottom = document.querySelector('.rail').getBoundingClientRect().top - 10;
  const rail = document.querySelector('.rail').getBoundingClientRect(), sideways = rail.top < innerHeight * .3;      // in a short wide window the rail stands at the right
  const w = (sideways ? rail.left : innerWidth) - 16, h = Math.max(80, (sideways ? innerHeight - 8 : bottom) - top), z = Math.min(w, h) / (2 * EDGE + .3), cy = top + h / 2, cx = 8 + w / 2;      // pixels to a unit, and the middle of the free wall
  Object.assign(view, { z, cx, cy });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  camera.left = -cx / z - .08; camera.right = (innerWidth - cx) / z - .08; camera.top = cy / z; camera.bottom = -(innerHeight - cy) / z; camera.updateProjectionMatrix();
  for (const m of [fine, rule]) m.resolution.set(innerWidth, innerHeight);
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- hands ----------
$('rail').addEventListener('submit', e => e.preventDefault());
for (const r of document.querySelectorAll('input[name=ratio]')) { const [p, q] = r.value.split(':'); r.setAttribute('aria-label', `${p} beats across to ${q} up`); r.addEventListener('change', () => { [a, b] = r.value.split(':').map(Number); settle(`${a} beats across (the bottom track) to ${b} up (the side track).`); }); }
$('off').addEventListener('input', e => { off = +e.target.value; settle(''); });
$('phase').addEventListener('input', e => { phase = +e.target.value; settle(''); });
$('swing').addEventListener('click', () => {
  if (swinging) return settle('Stopped: the whole figure is shown.');
  if (reduce) return settle('Drawn at once, without the swinging.');
  swinging = true; shown = 0; $('swing').textContent = 'Stop'; said('Swinging. The pen winds inward as the pendulums tire.');
});
$('save').addEventListener('click', () => {
  if (swinging) settle('');
  // The print is the figure with its tracks, drawn again on a square of its own, two thousand pixels a side, whatever the size of the window.
  const S = 2000, half = EDGE + .15, cut = document.createElement('canvas'), cam = new THREE.OrthographicCamera(-half - .08, half - .08, half, -half, -1, 1); cut.width = cut.height = S;
  renderer.setPixelRatio(1); renderer.setSize(S, S, false); for (const m of [fine, rule]) m.resolution.set(half * 2 * view.z, half * 2 * view.z);
  renderer.render(scene, cam); cut.getContext('2d').drawImage(canvas, 0, 0); resize();
  cut.toBlob(blob => { if (!blob) return said('The picture could not be made.'); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `harmonograph-${a}-${b}-off${off}-phase${phase}.png`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 2000); said('Saved as a picture.'); });
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (!swinging) return;
  shown = Math.min(1, shown + dt / SECONDS); draw();
  if (shown >= 1) settle('Drawn. Shift it a hair off true, or change the phase, and swing again.');
}
$('off').value = off; $('phase').value = phase; plot(); resize(); requestAnimationFrame(frame);
said(reduce ? 'The figure is drawn whole. Choose other beats, or nudge them off true.' : 'Press Swing to set the pendulums going: the bottom track is the one that moves the pen across, the side track the one that moves it up and down.');

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const near = (p, q, e = 1e-9) => Math.abs(p - q) < e;
  let round = true; for (let k = 0; k < 50; k++) { const [x, y] = pen(k / 5000, 1, 1, 0, 90), r = Math.hypot(x, y) / Math.exp(-FADE * k / 5000); if (!near(r, 1, 1e-9)) round = false; }
  console.assert(round, 'equal beats a quarter turn apart draw a circle that shrinks evenly');
  console.assert(near(pen(0, 3, 4, 0, 0)[0], 0) && near(pen(0, 3, 4, 0, 90)[0], 1) && near(pen(0, 3, 4, .4, 90)[1], 0), 'the phase sets where the first pendulum starts');
  console.assert(Math.hypot(...pen(1, 3, 4, .4, 90)) < .15 && Math.abs(pen(.2, 2, 3, 0, 0)[0]) <= Math.exp(-FADE * .2) + 1e-9, 'the swing dies away and never exceeds what is left of it');
  const u = 4 / SWINGS, p0 = pen(0, 3, 4, 0, 90), p1 = pen(u, 3, 4, 0, 90), k = Math.exp(-FADE * u);
  console.assert(near(p1[0], p0[0] * k, 1e-9) && near(p1[1], p0[1] * k, 1e-9), 'with the beats dead true the pen comes back to the same bearing after each full round');
  console.log('HARMONOGRAPH SELFTEST DONE', $('readout').textContent);
}
window.harmonograph = { pen, get shown() { return shown; } };
