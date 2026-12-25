// Tracer 65: a keyboard drawn live as a hidden-line technical drawing, plus a switch force curve you trace by holding a key.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const NS = 'http://www.w3.org/2000/svg';
const el = (parent, tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; parent.append(n); return n; };

// ---------- layout: 65 percent, every row is 16 units wide ----------
const letters = s => [...s].map(c => [1, 'Key' + c]);
export const ROWS = [
  [[1, 'Escape'], ...[...'1234567890'].map(c => [1, 'Digit' + c]), [1, 'Minus'], [1, 'Equal'], [2, 'Backspace'], [1, 'Delete']],
  [[1.5, 'Tab'], ...letters('QWERTYUIOP'), [1, 'BracketLeft'], [1, 'BracketRight'], [1.5, 'Backslash'], [1, 'PageUp']],
  [[1.75, 'CapsLock'], ...letters('ASDFGHJKL'), [1, 'Semicolon'], [1, 'Quote'], [2.25, 'Enter'], [1, 'PageDown']],
  [[2.25, 'ShiftLeft'], ...letters('ZXCVBNM'), [1, 'Comma'], [1, 'Period'], [1, 'Slash'], [1.75, 'ShiftRight'], [1, 'ArrowUp'], [1, 'End']],
  [[1.25, 'ControlLeft'], [1.25, 'MetaLeft'], [1.25, 'AltLeft'], [6.25, 'Space'], [1, 'AltRight'], [1, 'ContextMenu'], [1, 'ControlRight'], [1, 'ArrowLeft'], [1, 'ArrowDown'], [1, 'ArrowRight']],
];
export function layout() {
  const keys = [];
  ROWS.forEach((row, r) => { let x = -8; for (const [w, code] of row) { keys.push({ w, code, x: x + w / 2, z: r - 2 }); x += w; } });
  return keys;
}

// ---------- the switch: force in gram-force against travel in millimetres ----------
export const TRAVEL = 4, CONTACT = 2;
export function force(x, returning = false) {
  const f = 30 + 8.5 * x + 24 * Math.exp(-(((x - 1.15) / .38) ** 2)) - 9 * Math.exp(-(((x - 1.85) / .4) ** 2)) + Math.max(0, x - 3.85) * 420;
  return returning ? f - 9 : f;          // the return stroke pushes back a little less
}
export const PEAK = (() => { let best = { x: 0, f: 0 }; for (let x = .5; x < 1.7; x += .005) { const f = force(x); if (f > best.f) best = { x, f }; } return best; })();

// ---------- drawing ----------
const canvas = $('drawing'), stage = canvas.parentElement, scrolly = stage.parentElement;
const cssColor = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100);
const INK = cssColor('--ink'), res = new THREE.Vector2(1, 1);
const heavy = new LineMaterial({ color: INK, linewidth: 2.4, resolution: res }), fine = new LineMaterial({ color: INK, linewidth: 1.1, resolution: res });
const fill = c => new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });   // faces only exist to hide the lines behind them
const ground = fill(cssColor('--orange')), paper = fill(cssColor('--page'));
const edgesOf = (geo, deg = 25) => new THREE.EdgesGeometry(geo, deg).attributes.position.array;
const drawn = (positions, mat) => { const g = new LineSegmentsGeometry(); g.setPositions(positions); return new LineSegments2(g, mat); };
const part = (geo, mat = heavy, face = ground) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, face), drawn(edgesOf(geo), mat)); return g; };
const rounded = (w, d, r) => {
  const s = new THREE.Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
};
const slab = (w, d, t, r = .12) => new THREE.ExtrudeGeometry(rounded(w, d, r), { depth: t, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2);

const KEYS = layout();
const board = new THREE.Group(); scene.add(board);
const layers = [];
const layer = (name, spec, dy, order, top) => { const g = new THREE.Group(); board.add(g); layers.push({ name, spec, dy, order, top, g }); return g; };

// keycaps: one module, widened. The space bar is the key under test, so it alone is left paper white.
const capGeo = new Map();
function cap(w) {
  if (!capGeo.has(w)) {
    const g = new THREE.BoxGeometry(w - .1, .45, .9).translate(0, .225, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > .2) { p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * .13); p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * .13 - .03); }
    capGeo.set(w, g);
  }
  return capGeo.get(w);
}
const caps = layer('Keycaps', 'one profile, 68', 4.3, 0, .85);
const keyByCode = new Map(), keyMeshes = [];
for (const k of KEYS) {
  const g = part(cap(k.w), heavy, k.code === 'Space' ? paper : ground);
  g.position.set(k.x, .38, k.z); caps.add(g);
  k.g = g; k.press = 0; k.want = 0; keyByCode.set(k.code, k);
  g.children[0].userData.key = k; keyMeshes.push(g.children[0]);
}
// switches
{
  const g = layer('Switches', `tactile, ${Math.round(PEAK.f)} gf`, 2.9, 1, .36);
  const box = new THREE.BoxGeometry(.74, .5, .74), stem = new THREE.BoxGeometry(.3, .16, .3);
  const im = new THREE.InstancedMesh(box, ground, KEYS.length), M = new THREE.Matrix4(), pos = [];
  const e1 = edgesOf(box), e2 = edgesOf(stem);
  KEYS.forEach((k, i) => {
    im.setMatrixAt(i, M.makeTranslation(k.x, .1, k.z));
    for (let j = 0; j < e1.length; j += 3) pos.push(e1[j] + k.x, e1[j + 1] + .1, e1[j + 2] + k.z);
    for (let j = 0; j < e2.length; j += 3) pos.push(e2[j] + k.x, e2[j + 1] + .43, e2[j + 2] + k.z);
  });
  g.add(im, drawn(pos, fine));
}
// plate with one square cut-out per key
{
  const g = layer('Plate', 'drop-in, 1.5 mm', 1.7, 2, -.08);
  const p = part(slab(16.3, 5.3, .08)); p.position.y = -.16; g.add(p);
  const pos = [], y = -.075, h = .36;
  for (const k of KEYS) for (const [a, b, c, d] of [[-h, -h, h, -h], [h, -h, h, h], [h, h, -h, h], [-h, h, -h, -h]]) pos.push(k.x + a, y, k.z + b, k.x + c, y, k.z + d);
  g.add(drawn(pos, fine));
}
// circuit board with a connector and a few traces
{
  const g = layer('Circuit board', 'hot-swap, USB-C', .6, 3, -.34);
  const p = part(slab(16.1, 5.1, .08)); p.position.y = -.42; g.add(p);
  const usb = part(new THREE.BoxGeometry(.9, .3, .6)); usb.position.set(-6.4, -.19, -2.55); g.add(usb);
  const pos = [], y = -.335;
  for (let r = 0; r < 5; r++) { const z = r - 2 + .42; pos.push(-7.8, y, z, 7.8, y, z); }
  for (let i = 0; i < 9; i++) { const x = -7 + i * 1.75; pos.push(x, y, -2.4, x + .5, y, -1.6, x + .5, y, -1.6, x + .5, y, 2.4); }
  g.add(drawn(pos, fine));
}
{ const g = layer('Foam', 'damping, 2 mm', -.55, 4, -.5); const p = part(slab(15.9, 4.9, .1), fine); p.position.y = -.6; g.add(p); }
// case: a rounded tray
{
  const g = layer('Case', 'one-piece tray', -1.8, 5, .05);
  const wall = rounded(16.9, 5.9, .4); wall.holes.push(rounded(16.4, 5.4, .22));
  const w = part(new THREE.ExtrudeGeometry(wall, { depth: .72, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2)); w.position.y = -.67; g.add(w);
  const b = part(slab(16.9, 5.9, .1, .4)); b.position.y = -.77; g.add(b);
}

// callouts hang in the margin; each leader runs from a layer's front-right corner
const leaders = $('leaders'), calloutList = $('callouts');
layers.forEach((l, i) => {
  l.li = document.createElement('li'); l.li.innerHTML = `<i>${i + 1}</i><b>${l.name}</b><span>${l.spec}</span>`; calloutList.append(l.li);
  l.line = el(leaders, 'line'); l.dot = el(leaders, 'g');
  el(l.dot, 'circle', { r: 11 }); el(l.dot, 'text', { 'text-anchor': 'middle', y: 4.5 }, i + 1);
  l.anchor = new THREE.Vector3();
});
// one overall dimension on the assembled board, as on a general-arrangement drawing
const dim = part(new THREE.BoxGeometry(16.9, .001, .001), fine); dim.position.set(0, -.77, 3.45);
{ const pos = []; for (const x of [-8.45, 8.45]) { const i = x - Math.sign(x) * .5; pos.push(x, 0, -.45, x, 0, .2, x, 0, 0, i, 0, -.15, x, 0, 0, i, 0, .15); } dim.add(drawn(pos, fine)); }   // extension lines and arrowheads, relative to the dimension line
board.add(dim);
const dimLabel = document.createElement('p'); dimLabel.id = 'dim'; dimLabel.textContent = '322 mm'; stage.append(dimLabel);

let W = 1, H = 1;
function resize() {
  W = stage.clientWidth; H = stage.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false);
  heavy.linewidth = W < 760 ? 1.5 : 2.4; fine.linewidth = W < 760 ? .8 : 1.1;      // lighter pen on the small phone drawing
  heavy.resolution.set(W, H); fine.resolution.set(W, H);      // LineMaterial copies the value, so set it on each material
  leaders.setAttribute('viewBox', `0 0 ${W} ${H}`);
}
addEventListener('resize', resize); resize();

// keys respond to the visitor's own keyboard and to clicks on the drawing
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let clicked = null;
addEventListener('keydown', e => {
  const k = keyByCode.get(e.code); if (k && !k.want) { k.want = 1; tick(.5); }
  if (e.code === 'Space' && !e.target.closest?.('a, button:not(#press)') && benchOnScreen()) { e.preventDefault(); held = true; }
});
addEventListener('keyup', e => { const k = keyByCode.get(e.code); if (k) k.want = 0; if (e.code === 'Space') held = false; });
addEventListener('blur', () => { for (const k of KEYS) k.want = 0; held = false; clicked = null; });
const benchOnScreen = () => { const r = $('curve').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
canvas.addEventListener('pointerdown', e => {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(keyMeshes)[0];
  if (hit) { clicked = hit.object.userData.key; clicked.want = 1; tick(.5); }
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { if (clicked) { clicked.want = 0; clicked = null; } });

// ---------- sound: two short noises, no files ----------
let actx;
function tick(vol, low = false) {
  try { actx ??= new AudioContext(); } catch { return; }
  if (actx.state !== 'running') { actx.resume?.(); return; }
  const t = actx.currentTime, dur = low ? .09 : .035;
  const buf = actx.createBuffer(1, actx.sampleRate * dur, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const n = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  n.buffer = buf; f.type = low ? 'lowpass' : 'bandpass'; f.frequency.value = low ? 420 : 2600; g.gain.value = vol * (low ? .5 : .22);
  n.connect(f).connect(g).connect(actx.destination); n.start(t);
}

// ---------- force curve bench ----------
const PX = x => 64 + x * 118, PY = f => 322 - f * 2.2;
{
  const grid = $('grid');
  for (let x = 0; x <= 4.001; x += .5) { el(grid, 'line', { x1: PX(x), x2: PX(x), y1: PY(0), y2: PY(130) }); if (x % 1 === 0) el(grid, 'text', { x: PX(x), y: PY(0) + 18, 'text-anchor': 'middle' }, x.toFixed(1)); }
  for (let f = 0; f <= 130; f += 20) { el(grid, 'line', { x1: PX(0), x2: PX(4), y1: PY(f), y2: PY(f) }); if (f) el(grid, 'text', { x: PX(0) - 10, y: PY(f) + 4, 'text-anchor': 'end' }, f); }
  el(grid, 'line', { class: 'axis', x1: PX(0), x2: PX(4), y1: PY(0), y2: PY(0) }); el(grid, 'line', { class: 'axis', x1: PX(0), x2: PX(0), y1: PY(0), y2: PY(130) });
  el(grid, 'text', { class: 'axt', x: PX(4), y: PY(0) + 36, 'text-anchor': 'end' }, 'travel, mm'); el(grid, 'text', { x: PX(0) - 10, y: PY(130) - 12, 'text-anchor': 'end' }, 'gf');
  el(grid, 'line', { class: 'axis', x1: PX(CONTACT), x2: PX(CONTACT), y1: PY(0), y2: PY(0) - 14 }); el(grid, 'text', { x: PX(CONTACT) + 6, y: PY(0) - 6 }, 'contact');
  el(grid, 'text', { x: PX(PEAK.x), y: PY(PEAK.f) - 12, 'text-anchor': 'middle' }, `peak ${Math.round(PEAK.f)} gf`);
  let d = ''; for (let x = 0; x <= TRAVEL; x += .04) d += `${x ? 'L' : 'M'}${PX(x).toFixed(1)} ${PY(Math.min(force(x), 130)).toFixed(1)}`;
  $('ghost').setAttribute('d', d);
  $('s-peak').textContent = `peak ${Math.round(PEAK.f)} gf`;
}
let held = false, travel = 0, downD = '', upD = '', wasHeld = false;
const press = $('press');
press.addEventListener('pointerdown', e => { held = true; press.setPointerCapture(e.pointerId); tick(0); });
for (const ev of ['pointerup', 'pointercancel']) press.addEventListener(ev, () => held = false);
press.addEventListener('keydown', e => { if (e.code === 'Enter') held = true; });
press.addEventListener('keyup', e => { if (e.code === 'Enter') held = false; });
press.addEventListener('blur', () => held = false);
function bench(dt) {
  const before = travel;
  travel = clamp(travel + (held ? 4.4 : -6.5) * dt, 0, TRAVEL);
  const turned = held !== wasHeld;
  if (held && turned && before < .05) { downD = ''; upD = ''; }          // a fresh press from rest clears the sheet
  if (travel === before && !turned) return;
  wasHeld = held;
  const going = travel >= before && held, f = Math.min(force(travel, !going), 130), pt = `${PX(travel).toFixed(1)} ${PY(f).toFixed(1)}`;
  if (going) downD += (downD && !turned ? 'L' : 'M') + pt; else if (travel > 0) upD += (upD && !turned ? 'L' : 'M') + pt;   // a new stroke starts with M so strokes are never joined by a chord
  $('down').setAttribute('d', downD); $('up').setAttribute('d', upD);
  $('pen').setAttribute('cx', PX(travel)); $('pen').setAttribute('cy', PY(f));
  if (before < PEAK.x && travel >= PEAK.x) tick(.8);
  if (before < TRAVEL && travel === TRAVEL) tick(1, true);
  if (before > PEAK.x && travel <= PEAK.x) tick(.4);
  const y = travel * 8.5, closed = travel >= CONTACT;
  $('stem').setAttribute('transform', `translate(0 ${y})`);
  let s = `M120 ${178 + y}`; const bottom = 234, n = 7; for (let i = 1; i <= n; i++) s += `L${i % 2 ? 136 : 104} ${178 + y + (bottom - 178 - y) * i / n}`;
  $('spring').setAttribute('d', s);
  $('leaf').setAttribute('d', closed ? 'M176 172q-4 10-4 22' : 'M176 172q-10 8-6 22');
  $('contact').classList.toggle('closed', closed);
  press.classList.toggle('down', held);
  const rest = travel === 0 && !held;
  if (rest) { $('pen').setAttribute('cx', PX(0)); $('pen').setAttribute('cy', PY(force(0))); }
  $('r-travel').textContent = travel.toFixed(2); $('r-force').textContent = rest ? 0 : Math.round(f); $('r-contact').textContent = closed ? 'closed' : 'open';
  const space = keyByCode.get('Space'); if (!clicked) space.want = held || travel > .05 ? travel / TRAVEL : 0;
}
$('pen').setAttribute('cx', PX(0)); $('pen').setAttribute('cy', PY(force(0)));
$('spring').setAttribute('d', 'M120 178L136 186L104 194L136 202L104 210L136 218L104 226L136 234');   // ends on the inner face of the hatched floor

// ---------- frame ----------
const v = new THREE.Vector3();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  bench(dt);
  const box = scrolly.getBoundingClientRect();
  if (box.bottom < 0) return;                                    // the drawing is off screen
  const p = clamp(-box.top / (box.height - innerHeight), 0, 1), e = smooth(.2, .74, p);
  for (const l of layers) l.g.position.y = l.dy * smooth(l.order * .09, .55 + l.order * .09, e);      // top layers leave first
  for (const k of KEYS) { k.press += (k.want - k.press) * Math.min(1, 28 * dt); k.g.position.y = .38 - k.press * .17; }

  const yaw = .62 + .3 * p, pitch = .62, aspect = W / H, wide = aspect > 1 && H >= 520, zoom = 1 + (wide ? .22 : .16) * e;
  const squarish = Math.max(0, 1.7 - aspect);        // 4:3 and similar: draw the board smaller and lower so it clears the title column
  const halfW = Math.max(wide ? 12.6 + squarish * 7 : 10.4, 8.1 * aspect) * zoom, halfH = halfW / aspect;
  camera.left = -halfW; camera.right = halfW; camera.top = halfH; camera.bottom = -halfH;
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * 40, Math.sin(pitch) * 40 + e, Math.cos(yaw) * Math.cos(pitch) * 40);
  camera.lookAt(0, e * 1.2, 0);
  // cover: the board sits low and right, clear of the title; exploded: it moves left to free the callout margin
  camera.setViewOffset(W, H, wide ? (-(.17 - Math.max(0, 1.7 - aspect) * .22) * (1 - e) + .05 * e) * W : 0, (wide ? -(.16 + squarish * .1) * (1 - e) : .17 * e) * H, W, H);
  camera.updateProjectionMatrix();
  board.updateMatrixWorld();

  const show = e > .5 ? 1 : 0, lw = layers[0].li.offsetWidth;
  layers.forEach((l, i) => {
    // wide: the corner nearest the margin. narrow: alternate corners so the six balloons do not stack
    l.g.localToWorld(l.anchor.set(wide || i % 2 ? 8.45 : -8.45, l.top, wide ? -2.95 : 2.95)); v.copy(l.anchor).project(camera);
    const ax = (v.x + 1) / 2 * W, ay = (1 - v.y) / 2 * H;
    // wide: one margin column, evenly ruled, with leaders. narrow: a two-by-three legend under the drawing, no leaders
    const lx = wide ? W - lw - Math.max(12, W * .035) : 16 + (i % 2) * (W / 2 - 8), ly = wide ? H * .16 + i * Math.min(92, H * .125) : H - 152 + (i >> 1) * 50;
    l.li.style.transform = `translate(${lx}px, ${ly}px)`; l.li.style.opacity = show;
    for (const [k, val] of [['x1', ax], ['y1', ay], ['x2', lx], ['y2', ly + 12]]) l.line.setAttribute(k, val);
    l.dot.setAttribute('transform', `translate(${ax} ${ay})`);
    l.line.style.opacity = wide ? show : 0; l.dot.style.opacity = show;
  });
  dim.visible = e < .08; dimLabel.style.opacity = e < .08 ? 1 : 0;
  v.set(0, -.77, 3.45).applyMatrix4(board.matrixWorld).project(camera);
  dimLabel.style.transform = `translate(${(v.x + 1) / 2 * W}px, ${(1 - v.y) / 2 * H}px) translate(-50%, 6px)`;
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
const y = new URLSearchParams(location.search).get('y');          // ?y=0..1 opens part-way through the exploded view, for captures
if (y) { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, scrolly.offsetTop + y * (scrolly.offsetHeight - innerHeight)); }

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(KEYS.length === 68, 'sixty-eight keys', KEYS.length);
  console.assert(ROWS.every(r => Math.abs(r.reduce((s, [w]) => s + w, 0) - 16) < 1e-9), 'every row is 16 units wide');
  console.assert(new Set(KEYS.map(k => k.code)).size === 68, 'every key has its own code');
  console.assert(PEAK.f > 55 && PEAK.f < 70 && PEAK.x > .9 && PEAK.x < 1.4, 'tactile peak sits before contact', PEAK);
  console.assert(force(CONTACT) < PEAK.f && force(3.8) > force(2.4) && force(1, true) < force(1), 'dip after the bump, rise to the bottom, softer return');
  console.log('TRACER SELFTEST DONE');
}
window.tracer = { layers, KEYS, force, PEAK };
