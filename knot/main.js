// Knot: a rope wound on a doughnut, so many times round the hole's axis and so many times through the hole, and its ends joined.
// Wind it 2 and 3 and it is the trefoil, the simplest knot there is. Wind it with a 1 and it is no knot at all. Wind it with numbers that share a factor and it falls into separate ropes, linked.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const BIG = 1, SMALL = .45;                                         // the doughnut: from its middle to the middle of its tube, and the tube's own radius
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// How many separate ropes the winding makes.
export const ropes = (p, q) => gcd(p, q);
// The fewest crossings any drawing of it can have.
export const crossings = (p, q) => (p === 1 || q === 1 ? 0 : Math.min(p * (q - 1), q * (p - 1)));
// A point of rope k of the winding, at s from 0 to 1 along it: p times round the axis, q times through the hole.
export function point(p, q, k, s) {
  const g = gcd(p, q), a = s * 2 * Math.PI, round = p / g * a, through = q / g * a + 2 * Math.PI * k / p, r = BIG + SMALL * Math.cos(through);
  return [r * Math.cos(round), r * Math.sin(round), SMALL * Math.sin(through)];
}
// What it is called, if it has a name.
export function name(p, q) {
  const [a, b] = p < q ? [p, q] : [q, p], g = gcd(p, q);
  if (a === 1) return 'no knot: a plain ring';
  if (g === 1) return { '2,3': 'the trefoil', '2,5': 'the cinquefoil', '2,7': 'the septafoil' }[`${a},${b}`] || 'a torus knot';
  return { '2,2': 'two rings linked', '2,4': "Solomon's knot", '3,3': 'three rings, each pair linked' }[`${a},${b}`] || `${g} ropes linked`;
}
// How thick a rope the winding has room for.
export const girth = (p, q) => Math.min(.13, .2 * Math.min(2 * Math.PI * SMALL / p, 2 * Math.PI * (BIG - SMALL) / q));

const $ = id => document.getElementById(id), css = name => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); };
const canvas = $('rope');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; canvas.hidden = true; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10), knot = new THREE.Group(); scene.add(knot); renderer.setClearColor(ground);
// The rope is drawn the old draughtsman's way: its body in the wall's own colour, and a slightly fatter rope in ink turned inside out behind it, so only an ink edge shows, and a rope passing over another cuts it cleanly.
const body = new THREE.MeshBasicMaterial({ color: ground }), edge = new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide });
const wire = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: ink, linewidth: 2, dashed: true, dashSize: .05, gapSize: .07 })); wire.visible = false; knot.add(wire);
{ const seg = []; const ring = f => { for (let i = 0; i < 96; i++) seg.push(...f(i / 96 * 2 * Math.PI), ...f((i + 1) / 96 * 2 * Math.PI)); };      // the doughnut, when asked for: its outer and inner rims, its top and bottom, and six hoops
  for (const [r, z] of [[BIG + SMALL, 0], [BIG - SMALL, 0], [BIG, SMALL], [BIG, -SMALL]]) ring(t => [r * Math.cos(t), r * Math.sin(t), z]);
  for (let m = 0; m < 6; m++) { const c = Math.cos(m * Math.PI / 3), s = Math.sin(m * Math.PI / 3); ring(t => [(BIG + SMALL * Math.cos(t)) * c, (BIG + SMALL * Math.cos(t)) * s, SMALL * Math.sin(t)]); }
  wire.geometry.setPositions(seg); wire.computeLineDistances(); }
const still = matchMedia('(prefers-reduced-motion: reduce)'), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.35, 0, .3)), keys = new Set();      // opened nearly down the doughnut's axis, where the drawing has its fewest crossings and keeps them as it turns
let p = 2, q = 3, spinning = !still.matches, drag = null, away = false, dirty = true, zoom = 100, cx = 0, cy = 0, meshes = [], spoken = '', touched = false;

class Winding extends THREE.Curve { constructor(k) { super(); this.k = k; } getPoint(s, to = new THREE.Vector3()) { return to.set(...point(p, q, this.k, s)); } }
function wind() {
  for (const m of meshes) { knot.remove(m); m.geometry.dispose(); } meshes = [];
  const g = ropes(p, q), r = girth(p, q), n = Math.max(p, q) / g * 72;
  for (let k = 0; k < g; k++) for (const [rad, mat] of [[r, body], [r + 2.2 / zoom, edge]]) { const m = new THREE.Mesh(new THREE.TubeGeometry(new Winding(k), n, rad, 28, true), mat); knot.add(m); meshes.push(m); }      // the ink edge is about two pixels wide whatever the size
  tell(); dirty = true;
}
function tell() {
  const g = ropes(p, q), x = crossings(p, q), what = name(p, q);
  $('readout').innerHTML = `<span>${p} round, ${q} through</span> <span>${what}</span> <span>${g === 1 ? 'one rope' : `${g} ropes`}, ${x} ${x === 1 ? 'crossing' : 'crossings'} at fewest</span>`;
  const each = name(p / g, q / g), times = ['', '', 'twice', 'three times', 'four times', 'five times'][g];
  const text = (p === 1 || q === 1 ? 'No knot. With a 1 in it the rope never traps itself: slide it round the doughnut and it shakes out to a plain ring. Try 2 round and 3 through.'
    : g > 1 ? `${what[0].toUpperCase()}${what.slice(1)}, ${x} crossings. ${p} and ${q} share the factor ${g}, so the winding closes ${times} over: ${g} separate ropes, each ${each.startsWith('no knot') ? 'a plain ring' : each}, that cannot be pulled apart.`
      : `One rope, truly knotted: no drawing of it has fewer than ${x} crossings.${p > q ? ` Laid this way it shows ${q * (p - 1)}; it is the same knot as ${q} round and ${p} through, which shows ${x}.` : p === 2 && q === 3 ? ' This is the trefoil, the simplest knot there is.' : ''}`)
    + (touched ? '' : ' Drag it, or use the arrow keys, to turn it over.');
  if (text !== spoken) $('said').textContent = spoken = text;
  canvas.setAttribute('aria-label', `A rope wound on a doughnut, ${p} times round the axis and ${q} times through the hole, drawn in outline so that at every crossing the rope on top cuts the one beneath: ${what}, ${g === 1 ? 'one rope' : `${g} ropes`}, ${x} crossings at fewest. Drag or use the arrow keys to turn it.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, w = side ? rail.left : innerWidth;
  const was = zoom; zoom = Math.max(60, Math.min(w - 24, bottom - top) / 2 / 1.66); cx = w / 2; cy = (top + bottom) / 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); wire.material.resolution.set(innerWidth, innerHeight); wire.material.dashSize = 7 / zoom; wire.material.gapSize = 7 / zoom;      // dashes of seven pixels whatever the size
  camera.left = -cx / zoom; camera.right = (innerWidth - cx) / zoom; camera.top = cy / zoom; camera.bottom = -(innerHeight - cy) / zoom; camera.updateProjectionMatrix();
  if (Math.abs(was - zoom) > 1 || !meshes.length) wind(); dirty = true;
}

// ---------- hands ----------
const press = (id, on) => $(id).setAttribute('aria-pressed', on);
const spin = (dx, dy) => { if (spinning || !touched) { spinning = false; touched = true; press('spin', false); tell(); } turn.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dy, dx, 0))).normalize(); dirty = true; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still turns */ } drag = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => { if (!drag || !e.isPrimary) return; spin((e.clientX - drag[0]) / zoom, (e.clientY - drag[1]) / zoom); drag = [e.clientX, e.clientY]; });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });
canvas.addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); keys.add(e.key); } });
addEventListener('keyup', e => keys.delete(e.key));
$('rail').addEventListener('change', e => { if (e.target.name === 'round') p = +e.target.value; else if (e.target.name === 'through') q = +e.target.value; else return; wind(); });
$('spin').addEventListener('click', () => { spinning = !spinning; press('spin', spinning); });
$('form').addEventListener('click', () => { wire.visible = !wire.visible; press('form', wire.visible); dirty = true; });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; keys.clear(); }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); { const ro = new ResizeObserver(resize); ro.observe(document.querySelector('.rail')); ro.observe($('readout')); }

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away) return;
  if (keys.size) spin(((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * dt * 1.6, ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * dt * 1.6);
  else if (spinning && !drag) { turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), dt * .25)); dirty = true; }      // left alone it turns slowly about the doughnut's own axis
  if (!dirty) return; dirty = false;
  knot.quaternion.copy(turn); renderer.render(scene, camera);
}
document.querySelector(`input[name=round][value="${p}"]`).checked = true; document.querySelector(`input[name=through][value="${q}"]`).checked = true; press('spin', spinning);
resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(crossings(2, 3) === 3 && crossings(3, 2) === 3 && crossings(2, 5) === 5 && crossings(3, 4) === 8 && crossings(2, 2) === 2 && crossings(1, 7) === 0 && crossings(5, 1) === 0, 'the trefoil has three crossings either way round, the linked rings two, and a winding with a 1 none');
  console.assert(ropes(2, 3) === 1 && ropes(2, 4) === 2 && ropes(3, 3) === 3 && ropes(4, 6) === 2 && name(3, 2) === 'the trefoil' && name(1, 4) === 'no knot: a plain ring' && name(4, 2) === "Solomon's knot", 'numbers that share a factor make that many ropes');
  for (const [a, b] of [[2, 3], [3, 5], [2, 4], [3, 3], [4, 6], [1, 5]]) for (let k = 0; k < ropes(a, b); k++) {
    const on = s => { const [x, y, z] = point(a, b, k, s); return Math.abs((Math.hypot(x, y) - BIG) ** 2 + z * z - SMALL * SMALL) < 1e-9; }, s0 = point(a, b, k, 0), s1 = point(a, b, k, 1);
    console.assert([0, .13, .5, .77].every(on) && Math.hypot(s0[0] - s1[0], s0[1] - s1[1], s0[2] - s1[2]) < 1e-9, 'every rope lies on the doughnut and closes on itself');
    if (k) { const o = point(a, b, 0, 0), far = Math.min(...Array.from({ length: 400 }, (_, i) => { const t = point(a, b, k, i / 400); return Math.hypot(t[0] - o[0], t[1] - o[1], t[2] - o[2]); })); console.assert(far > 2 * girth(a, b), 'two ropes of a link never touch'); }
  }
  console.assert(girth(2, 3) <= .15 && girth(5, 7) > .02 && girth(5, 7) < girth(2, 3), 'the more windings, the thinner the rope has to be');
  console.log('KNOT SELFTEST DONE', $('readout').textContent);
}
window.knot = { gcd, ropes, crossings, point, name, girth };
