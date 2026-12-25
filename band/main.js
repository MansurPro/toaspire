// Band: a strip of paper joined end to end, with so many half twists put in before the joining. One half twist makes the Möbius band,
// with one side and one edge. Run a pencil round it to count the sides, then cut it down the middle: what falls out depends on the twists, and is rarely two bands.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const HALF = .36;                                                    // half the strip's width, the ring it is bent into having radius 1
// How many sides and how many edges a band with k half twists has.
export const sides = k => (k % 2 ? 1 : 2);
export const edges = sides;
// How many times round the pencil must go before it meets its own line.
export const laps = k => (k % 2 ? 2 : 1);
// What falls out when the band is cut down the middle.
export const CUT = [
  { pieces: 2, words: 'two plain bands, each half as wide, quite separate' },
  { pieces: 1, words: 'one band, twice as long, with four half twists: it has two sides again' },
  { pieces: 2, words: 'two bands, each with two half twists, linked like a chain' },
  { pieces: 1, words: 'one band, twice as long, tied in a trefoil knot' },
];
// A point of the band: a round the ring (it may run past a full turn), v across the strip, and the way out of the paper there. The strip starts upright, so with no twist it is a plain hoop.
export function ring(k, a, v, R = 1) {
  const c = Math.cos(a), s = Math.sin(a), tc = Math.cos(k * a / 2 + Math.PI / 2), ts = Math.sin(k * a / 2 + Math.PI / 2);
  return { p: [(R + v * tc) * c, (R + v * tc) * s, v * ts], n: [-ts * c, -ts * s, tc] };
}

const $ = id => document.getElementById(id), css = name => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); };
const canvas = $('paper');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; canvas.hidden = true; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), piece = css('--piece'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10), band = new THREE.Group(); scene.add(band); renderer.setClearColor(ground);
// Paper the colour of the wall, pushed a little back so that the lines drawn on it win; edges ruled in ink. Whatever is behind paper is hidden by it.
const paper = new THREE.MeshBasicMaterial({ color: ground, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const ruled = (color, dashed) => { const l = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color, linewidth: dashed ? 2 : color === piece ? 3 : 2, dashed: !!dashed })); band.add(l); return l; };
const rule = ruled(ink), slit = ruled(ink, true), lead = ruled(piece);
const still = matchMedia('(prefers-reduced-motion: reduce)'), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.05, 0, .5)), keys = new Set();
const GAP = .04, PEN = (HALF + GAP) / 2;                                    // half the width of the scissors' cut; where across the strip the pencil runs, the middle of one half
let k = 1, cut = 0, drawn = 0, running = false, spinning = !still.matches, touched = false, drag = null, away = false, dirty = true, zoom = 100, cx = 0, cy = 0, sheets = [], spoken = '';

const pairs = pts => { const out = []; for (let i = 0; i + 1 < pts.length; i++) out.push(...pts[i], ...pts[i + 1]); return out; };
const lift = (q, by) => [q.p[0] + q.n[0] * by, q.p[1] + q.n[1] * by, q.p[2] + q.n[2] * by];
// A strip of paper laid along a path: at(s) gives the middle of the strip, the way across it and the way out of it; from v0 to v1 across.
function strip(at, v0, v1, steps, edgesOut) {
  const pos = [], idx = [], a = [], b = [];
  for (let i = 0; i <= steps; i++) { const q = at(i / steps), e0 = [q.p[0] + q.d[0] * v0, q.p[1] + q.d[1] * v0, q.p[2] + q.d[2] * v0], e1 = [q.p[0] + q.d[0] * v1, q.p[1] + q.d[1] * v1, q.p[2] + q.d[2] * v1]; pos.push(...e0, ...e1); a.push(e0); b.push(e1); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, paper); band.add(m); sheets.push(m); edgesOut.push(...pairs(a), ...pairs(b));
  for (let j = 0, n = Math.round(steps / 7); j < n; j++) { const i = Math.round(j * steps / n); edgesOut.push(...a[i], ...b[i]); }      // ruled across at even stations, so the eye can follow the twist
}
// The ring of the band, moved and stood up as asked: a path for strip().
const hoop = (twists, R, centre = [0, 0, 0], upright = false) => s => {
  const a = s * 2 * Math.PI, q = ring(twists, a, 0, R), w = ring(twists, a, 1, R), d = [w.p[0] - q.p[0], w.p[1] - q.p[1], w.p[2] - q.p[2]], sw = v => (upright ? [v[0], -v[2], v[1]] : v), p = sw(q.p);
  return { p: [p[0] + centre[0], p[1] + centre[1], p[2] + centre[2]], d: sw(d) };
};
// A trefoil's path, the strip lying flat on the doughnut the knot is wound on.
const trefoil = s => {
  const a = s * 2 * Math.PI, f = t => { const r = 1 + .45 * Math.cos(3 * t); return new THREE.Vector3(r * Math.cos(2 * t), r * Math.sin(2 * t), .45 * Math.sin(3 * t)).multiplyScalar(.9); };
  const p = f(a), t = f(a + 1e-3).sub(f(a - 1e-3)).normalize(), n = new THREE.Vector3(Math.cos(3 * a) * Math.cos(2 * a), Math.cos(3 * a) * Math.sin(2 * a), Math.sin(3 * a)), d = n.cross(t).normalize();
  return { p: p.toArray(), d: d.toArray() };
};
function build() {
  for (const m of sheets) { band.remove(m); m.geometry.dispose(); } sheets = []; const e = [], w = HALF;
  if (!cut) strip(hoop(k, 1), -w, w, 240, e);
  else if (cut === 1) { strip(hoop(k, 1), -w, -GAP, 240, e); strip(hoop(k, 1), GAP, w, 240, e); }      // cut, and still lying as it was: the scissors' gap all the way round
  else if (k === 0) { strip(hoop(0, 1, [0, 0, .32]), -w / 2, w / 2, 160, e); strip(hoop(0, 1, [0, 0, -.32]), -w / 2, w / 2, 160, e); }
  else if (k === 1) strip(hoop(4, 1.25), -w / 2, w / 2, 320, e);
  else if (k === 2) { strip(hoop(2, .85, [-.45, 0, 0]), -w / 2, w / 2, 200, e); strip(hoop(2, .85, [.45, 0, 0], true), -w / 2, w / 2, 200, e); }
  else strip(trefoil, -w * .42, w * .42, 420, e);
  rule.geometry.dispose(); rule.geometry = new LineSegmentsGeometry().setPositions(e);
  const mid = side => Array.from({ length: 241 }, (_, i) => lift(ring(k, i / 240 * 2 * Math.PI, 0), side * .012));      // where the scissors will go: dashed down the middle, on both faces of the paper
  slit.visible = !cut; if (!cut) { slit.geometry.dispose(); slit.geometry = new LineSegmentsGeometry().setPositions([...pairs(mid(1)), ...pairs(mid(-1))]); slit.computeLineDistances(); }
  pencil(); tell(); dirty = true;
}
// The pencil's line so far: on one face of the paper, lifted a hair off it so the paper hides it from the other side.
function pencil() {
  lead.visible = cut < 2 && drawn > 0; if (!lead.visible) return;
  const steps = Math.max(2, Math.ceil(drawn / (2 * Math.PI) * 240)), pts = Array.from({ length: steps + 1 }, (_, i) => lift(ring(k, i / steps * drawn, PEN), .022));
  lead.geometry.dispose(); lead.geometry = new LineSegmentsGeometry().setPositions(pairs(pts));
}
function tell(line) {
  const sd = sides(k), full = drawn >= laps(k) * 2 * Math.PI - 1e-6, twists = `${k} half ${k === 1 ? 'twist' : 'twists'}`, one = CUT[k].pieces === 1;
  $('readout').innerHTML = cut ? `<span>${twists}, cut down the middle</span> <span>${one ? 'one band' : 'two bands'}</span>` : `<span>${twists}</span> <span>${sd} ${sd === 1 ? 'side' : 'sides'}, ${sd} ${sd === 1 ? 'edge' : 'edges'}</span>`;
  $('cut').textContent = ['Cut down the middle', 'Shake it out', 'Tape it back'][cut]; $('pencil').hidden = cut === 2; $('pencil').textContent = running ? 'Hold the pencil' : 'Run a pencil round';
  const text = line ?? (cut === 2 ? `Shaken out, it is ${CUT[k].words}.`
    : cut === 1 ? (full ? (one ? 'The pencil has been the whole length of the one piece and is back where it began. Turn it over: its other face is clean. Two sides again.' : 'The pencil is back after once round one of the two bands, and has not touched the other.')
      : `Cut all the way round, and still lying as it was. ${one ? 'Follow the paper: it is all one piece.' : 'There are two pieces.'} Shake it out to see what it is.`)
      : full ? (sd === 1 ? 'The pencil has been twice round and met its own line, never lifted and never over an edge. There is no other side: turn the band over and look.' : 'The pencil is back where it began after once round. Turn the band over: the other side is clean.')
        : `${['A plain band: an inside and an outside, a top edge and a bottom edge.', 'One half twist before joining: the Möbius band. It has one side and one edge.', 'Two half twists: two sides again, and two edges, but the edges are linked through one another.', 'Three half twists: one side, and one edge that is a trefoil knot.'][k]}${touched ? '' : ' Drag it to turn it over.'}`);
  if (text !== spoken) $('said').textContent = spoken = text;
  canvas.setAttribute('aria-label', cut === 2 ? `What fell out of a band with ${twists} when it was cut down the middle: ${CUT[k].words}. Drag or use the arrow keys to turn it.`
    : `A paper band with ${twists}, drawn in outline and ruled across, ${cut ? 'cut down its middle all the way round and still lying as it was' : 'a dashed line down its middle where it could be cut'}${drawn ? ', with a pencil line run round one face' : ''}. Drag or use the arrow keys to turn it.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, w = side ? rail.left : innerWidth;
  zoom = Math.max(60, Math.min(w - 24, bottom - top) / 2 / 1.5); cx = w / 2; cy = (top + bottom) / 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  for (const l of [rule, slit, lead]) l.material.resolution.set(innerWidth, innerHeight); slit.material.dashSize = 7 / zoom; slit.material.gapSize = 7 / zoom;
  camera.left = -cx / zoom; camera.right = (innerWidth - cx) / zoom; camera.top = cy / zoom; camera.bottom = -(innerHeight - cy) / zoom; camera.updateProjectionMatrix(); dirty = true;
}

// ---------- hands ----------
const press = (id, on) => $(id).setAttribute('aria-pressed', on);
const spin = (dx, dy) => { if (spinning || !touched) { spinning = false; touched = true; press('spin', false); if (!running) tell(); } turn.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dy, dx, 0))).normalize(); dirty = true; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still turns */ } drag = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => { if (!drag || !e.isPrimary) return; spin((e.clientX - drag[0]) / zoom, (e.clientY - drag[1]) / zoom); drag = [e.clientX, e.clientY]; });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });
canvas.addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); keys.add(e.key); } });
addEventListener('keyup', e => keys.delete(e.key));
$('rail').addEventListener('change', e => { if (e.target.name !== 'twists') return; k = +e.target.value; cut = 0; drawn = 0; running = false; build(); });
$('pencil').addEventListener('click', () => {
  if (drawn >= laps(k) * 2 * Math.PI - 1e-6) drawn = 0;
  if (still.matches) { drawn = laps(k) * 2 * Math.PI; running = false; } else running = !running;      // where less motion is asked for, the whole line is drawn at once
  pencil(); tell(running ? 'The pencil is going round, never lifted and never over an edge.' : undefined); dirty = true;
});
$('cut').addEventListener('click', () => { cut = (cut + 1) % 3; running = false; drawn = 0; build(); });
$('spin').addEventListener('click', () => { spinning = !spinning; press('spin', spinning); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; keys.clear(); }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); { const ro = new ResizeObserver(resize); ro.observe(document.querySelector('.rail')); ro.observe($('readout')); }

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away) return;
  if (keys.size) spin(((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * dt * 1.6, ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * dt * 1.6);
  else if (spinning && !drag) { turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), dt * .22)); dirty = true; }
  if (running) { drawn = Math.min(laps(k) * 2 * Math.PI, drawn + dt * 1.5); if (drawn >= laps(k) * 2 * Math.PI - 1e-6) running = false; pencil(); if (!running) tell(); dirty = true; }
  if (!dirty) return; dirty = false;
  band.quaternion.copy(turn); renderer.render(scene, camera);
}
document.querySelector(`input[name=twists][value="${k}"]`).checked = true; press('spin', spinning);
resize(); build(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert([0, 1, 2, 3].map(sides).join() === '2,1,2,1' && [0, 1, 2, 3].map(laps).join() === '1,2,1,2' && CUT.map(c => c.pieces).join() === '2,1,2,1', 'an odd number of half twists gives one side, one edge, twice round for the pencil, and one piece when cut');
  for (const kk of [0, 1, 2, 3]) for (const a of [.3, 2.2]) {
    const q = ring(kk, a, .2), back = ring(kk, a + 2 * Math.PI, kk % 2 ? -.2 : .2), far = Math.hypot(q.p[0] - back.p[0], q.p[1] - back.p[1], q.p[2] - back.p[2]), dot = q.n[0] * back.n[0] + q.n[1] * back.n[1] + q.n[2] * back.n[2];
    console.assert(far < 1e-9 && Math.abs(dot - (kk % 2 ? -1 : 1)) < 1e-9, 'once round, an odd band brings you back to the same paper from its other face, across the strip');
    const mid = ring(kk, a, 0), across = ring(kk, a, 1), d = [across.p[0] - mid.p[0], across.p[1] - mid.p[1], across.p[2] - mid.p[2]]; console.assert(Math.abs(Math.hypot(...mid.p) - 1) < 1e-9 && Math.abs(d[0] * mid.n[0] + d[1] * mid.n[1] + d[2] * mid.n[2]) < 1e-9, 'the middle of the strip is a circle, and the way out of the paper is square to the way across it');
  }
  console.log('BAND SELFTEST DONE', $('readout').textContent);
}
window.band = { sides, edges, laps, CUT, ring };
