// Mirrors: a round sheet with mirrors crossing at its middle. Every stroke is seen again in each of them.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);

// ---------- the mirrors ----------
// Every place the point (x, y) is seen with `n` mirrors standing through the middle, the first along the x axis: the point itself, turned n ways, and its reflection, turned n ways.
export function images(x, y, n) {
  const out = []; for (let j = 0; j < n; j++) { const a = 2 * Math.PI * j / n, c = Math.cos(a), s = Math.sin(a); out.push([x * c - y * s, x * s + y * c], [x * c + y * s, x * s - y * c]); }
  return out;
}
// Which slice between two neighbouring mirrors the point lies in, 0 to 2n - 1, counted round from the first mirror.
export const slice = (x, y, n) => Math.floor(((Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / n)) % (2 * n);
// A curl that stays inside the first slice of `n` mirrors: it runs outward along the bearing `a0` of that slice (0 to 1 across it) and sways `turn` times, never as far as either mirror.
export function curlOf(n, a0, r0, turn, swell) {
  const s = [], wide = Math.PI / n, mid = wide * a0, room = .9 * Math.min(mid, wide - mid);
  for (let i = 0; i <= 40; i++) { const t = i / 40, r = r0 + t * (.9 - r0) * .85, a = mid + Math.sin(t * Math.PI * turn * 2) * Math.min(room, swell) * (1 - .4 * t); s.push(Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('sheet');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2 }), ROOM = 12000, MOST = 16, SPAN = 2.06;      // how many pieces of line the sheet holds before it is full, the most images one piece can have (eight mirrors), and the width of the square the sheet sits in
const drawn = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(ROOM * MOST * 6)), rule); drawn.frustumCulled = false; scene.add(drawn);
const guides = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(720 * 6)), rule); guides.frustumCulled = false; scene.add(guides);

// ---------- state ----------
let n = 6, strokes = [], held = null, at = 0, laid = 0, wiped = null;     // mirrors, the strokes (each a flat list of x, y), the stroke under the hand, the slice marked, pieces ruled so far, and the sheet as it was before Clear
const view = { z: 1, cx: 0, cy: 0 };
const said = msg => { $('said').textContent = msg; };
const pieces = () => strokes.reduce((sum, s) => sum + Math.max(0, s.length / 2 - 1), 0);
const latest = () => { const s = strokes[strokes.length - 1]; if (s) at = slice(s[0], s[1], n); };      // the solid pair rests on the stroke Take back would remove
function tell() { $('readout').innerHTML = `<span>${n} mirrors</span> <span>seen ${2 * n} times</span> <span>${strokes.length} ${strokes.length === 1 ? 'stroke' : 'strokes'}</span>`; }
function piece(x1, y1, x2, y2) {                                         // rule one piece of line once for each of its images
  const arr = drawn.geometry.attributes.instanceStart.data.array, a = images(x1, y1, n), b = images(x2, y2, n);
  for (let j = 0; j < a.length; j++) arr.set([a[j][0], a[j][1], 0, b[j][0], b[j][1], 0], (laid * 2 * n + j) * 6);
  laid++;
}
function lay() {                                                        // rule everything afresh: after a stroke is taken back, the sheet cleared or the mirrors changed
  laid = 0; for (const s of strokes) for (let i = 0; i + 3 < s.length; i += 2) piece(s[i], s[i + 1], s[i + 2], s[i + 3]);
  shown();
}
function shown() { drawn.geometry.instanceCount = laid * 2 * n; drawn.geometry.attributes.instanceStart.data.needsUpdate = true; drawn.visible = laid > 0; }
function guide(print) {                                                 // the rim; the mirrors, dashed, but solid for the two on either side of the hand; and a ring where the latest stroke begins
  const arr = guides.geometry.attributes.instanceStart.data.array; let k = 0; const seg = (x1, y1, x2, y2) => { arr.set([x1, y1, 0, x2, y2, 0], k++ * 6); };
  for (let i = 0; i < 120; i++) { const a = i / 120 * 2 * Math.PI, b = (i + 1) / 120 * 2 * Math.PI; seg(Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)); }
  for (let m = 0; !print && m < 2 * n; m++) {
    const a = m * Math.PI / n, c = Math.cos(a), s = Math.sin(a), solid = m === at || m === (at + 1) % (2 * n);
    if (solid) seg(0, 0, c, s); else for (let r = .03; r < 1; r += .07) seg(c * r, s * r, c * Math.min(1, r + .035), s * Math.min(1, r + .035));
  }
  const mine = strokes[strokes.length - 1];
  if (!print && mine) for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * Math.PI, b = (i + 1) / 14 * 2 * Math.PI; seg(mine[0] + Math.cos(a) * .022, mine[1] + Math.sin(a) * .022, mine[0] + Math.cos(b) * .022, mine[1] + Math.sin(b) * .022); }
  guides.geometry.instanceCount = k; guides.geometry.attributes.instanceStart.data.needsUpdate = true;
}
function draw(print = false) { guide(print); renderer.render(scene, camera); }
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3;
  const top = Math.max(...[...document.querySelectorAll('.intro, .readout')].map(el => el.getBoundingClientRect().bottom)) + 10, bottom = (side ? innerHeight : rail.top) - 10;
  const w = (side ? rail.left : innerWidth) - 16, h = Math.max(120, bottom - top), z = Math.min(w, h) / SPAN, cx = 8 + w / 2, cy = top + h / 2;
  Object.assign(view, { z, cx, cy });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); rule.resolution.set(innerWidth, innerHeight);
  camera.left = -cx / z; camera.right = (innerWidth - cx) / z; camera.top = cy / z; camera.bottom = -(innerHeight - cy) / z; camera.updateProjectionMatrix();
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- hands ----------
const point = e => { let x = (e.clientX - view.cx) / view.z, y = -(e.clientY - view.cy) / view.z; const r = Math.hypot(x, y); if (r > 1) { x /= r; y /= r; } return [x, y, r]; };
const FULL = 'The sheet is full. Take back a stroke, or clear it.';
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary) return; const [x, y, r] = point(e); if (r > 1.06) return;
  if (laid >= ROOM) return said(FULL);
  canvas.setPointerCapture(e.pointerId); held = [x, y]; strokes.push(held); at = slice(x, y, n); draw();
});
canvas.addEventListener('pointermove', e => {
  if (!e.isPrimary) return;
  for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {      // every sample the pointer gave, so a fast stroke stays a curve
    const [x, y] = point(ev); if (!held) { at = slice(x, y, n); continue; }
    const px = held[held.length - 2], py = held[held.length - 1]; if (Math.hypot(x - px, y - py) <= .008) continue;
    if (laid >= ROOM) { said(FULL); break; }
    held.push(x, y); piece(px, py, x, y); if (held.length === 4) { wiped = null; tell(); }      // a real stroke, not a tap, is what gives up the sheet Clear put aside
  }
  if (held) shown(); draw();
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => {
  if (!held) return; if (held.length < 4) strokes.pop(); else said(`${strokes.length} ${strokes.length === 1 ? 'stroke' : 'strokes'}, each seen ${2 * n} times.`);
  held = null; latest(); tell(); draw();
});
canvas.addEventListener('pointerleave', () => { if (!held) { latest(); draw(); } });      // with no hand over the sheet, the solid pair rests on the latest stroke
function add(s) { if (laid + 40 > ROOM) return said(FULL), false; strokes.push(s); wiped = null; for (let i = 0; i + 3 < s.length; i += 2) piece(s[i], s[i + 1], s[i + 2], s[i + 3]); shown(); latest(); tell(); draw(); return true; }
$('rail').addEventListener('submit', e => e.preventDefault());
for (const r of document.querySelectorAll('input[name=count]')) r.addEventListener('change', () => { n = +r.value; lay(); latest(); tell(); draw(); said(`${n} mirrors: every stroke is seen ${2 * n} times.`); });
$('curl').addEventListener('click', () => { if (add(curlOf(n, .25 + Math.random() * .5, .15 + Math.random() * .35, (Math.random() < .5 ? -1 : 1) * (.5 + Math.random()), .1 + Math.random() * .3))) said('A curl, drawn between the first two mirrors and seen in all the others.'); });
$('back').addEventListener('click', () => {
  if (wiped) { strokes = wiped; wiped = null; lay(); latest(); tell(); draw(); return said('The sheet is back.'); }
  if (!strokes.length) return said('There is nothing to take back.');
  strokes.pop(); lay(); latest(); tell(); draw(); said('The last stroke is taken back. The ring marks where the one before it begins.');
});
$('clear').addEventListener('click', () => { if (!strokes.length) return said('The sheet is already clear.'); wiped = strokes; strokes = []; lay(); tell(); draw(); said('A clear sheet. Take back returns what was on it.'); });
$('save').addEventListener('click', () => {
  if (!strokes.length) return said('Nothing to save yet.');
  // The print is the sheet without its mirrors, ruled again on a square of its own, two thousand pixels a side, whatever the size of the window.
  const S = 2000, cut = document.createElement('canvas'), cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, -1, 1); cut.width = cut.height = S;
  renderer.setPixelRatio(1); renderer.setSize(S, S, false); rule.resolution.set(SPAN * view.z, SPAN * view.z); guide(true); renderer.render(scene, cam);
  cut.getContext('2d').drawImage(canvas, 0, 0); resize();
  cut.toBlob(blob => { if (!blob) return said('The picture could not be made.'); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `mirrors-${n}.png`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 2000); said('Saved as a picture, without the mirrors.'); });
});

add(curlOf(6, .5, .22, 1, .2)); resize();                                // the sheet opens with one curl, the same for everyone
said('Draw anywhere on the sheet. The two solid lines are the mirrors on either side of your hand.');

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9, has = (set, p) => set.some(q => same(p, q));
  for (const m of [2, 3, 4, 6, 8]) {
    const im = images(.3, .2, m), a = Math.PI / m, flip = ([x, y]) => [x * Math.cos(2 * a) + y * Math.sin(2 * a), x * Math.sin(2 * a) - y * Math.cos(2 * a)];      // reflection in the second mirror
    console.assert(im.length === 2 * m && im.every(p => Math.abs(Math.hypot(...p) - Math.hypot(.3, .2)) < 1e-9), 'n mirrors show a point 2n times, all as far from the middle', m);
    console.assert(im.every(p => has(im, [p[0], -p[1]])) && im.every(p => has(im, flip(p))), 'the set of images is unchanged by reflecting it in a mirror', m);
    for (let k = 0; k < 30; k++) { const c = curlOf(m, .25 + Math.random() * .5, .15 + Math.random() * .35, (Math.random() < .5 ? -1 : 1) * (.5 + Math.random()), .1 + Math.random() * .3); let inside = true; for (let i = 0; i < c.length; i += 2) if (slice(c[i], c[i + 1], m) !== 0 || Math.hypot(c[i], c[i + 1]) > 1) inside = false; console.assert(inside, 'a curl stays between the first two mirrors, on the sheet', m); }
  }
  console.assert(slice(1, .01, 6) === 0 && slice(1, -.01, 6) === 11 && slice(-1, .01, 6) === 5 && slice(0, 1, 2) === 1, 'slices are counted round from the first mirror');
  console.assert(drawn.geometry.instanceCount === 40 * 12 && pieces() === 40 && laid === 40 && at === 0, 'the opening curl is ruled once for each of its twelve images, and the solid pair rests on it');
  console.log('MIRRORS SELFTEST DONE', $('readout').textContent);
}
window.mirrors = { images, slice, curlOf, get strokes() { return strokes; } };
