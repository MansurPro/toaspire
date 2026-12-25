// Drape: a sheet made only of its threads. Pull it, cut it, and the floor keeps what falls.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the cloth: points joined by threads of one length ----------
const D = .075, RAIL_Y = 1.25, FLOOR_Y = -1.35, LEN = 1.75, G = 7, H = 1 / 120, FOLD = 5, FLOOR_Z = 1.3;      // thread length, rail and floor heights, sheet length, gravity, time step, how hard falling cloth folds, half the floor's depth
export function makeSheet(width, railY = RAIL_Y, len = LEN) {
  const cols = Math.round(width / D) + 1, rows = Math.round(len / D) + 1, n = cols * rows;
  const pos = new Float32Array(n * 3), pin = new Uint8Array(n), a = [], b = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c; pos.set([(c - (cols - 1) / 2) * D, railY - r * D, 0], i * 3);
    if (c < cols - 1) { a.push(i); b.push(i + 1); }                        // weft
    if (r < rows - 1) { a.push(i); b.push(i + cols); }                     // warp
  }
  for (let c = 0; c < cols; c++) if (c % 4 === 0 || c === cols - 1) pin[c] = 1;      // pinned to the rail every fourth thread
  return { cols, rows, n, pos, prev: pos.slice(), pin, a: Uint16Array.from(a), b: Uint16Array.from(b), alive: new Uint8Array(a.length).fill(1), cuts: 0, hanging: true, still: 0, asleep: false, held: -1, scr: new Float32Array(n * 2) };
}
// One time step: every free point keeps its motion, falls, feels the wind and the floor; then the threads pull back to length.
export function stepSheet(s, wind, t) {
  const { pos, prev, pin, a, b, alive } = s; let moved = 0;
  for (let i = 0, o = 0; i < s.n; i++, o += 3) {
    if (pin[i] || i === s.held) continue;
    const x = pos[o], y = pos[o + 1], z = pos[o + 2], on = y <= FLOOR_Y + 1e-4, keep = on ? .6 : .992;      // the floor grips what lies on it
    const gust = on ? 0 : wind * (Math.sin(t * 1.7 + x * 2.3 + y * 1.1) + Math.sin(t * .63 + y * 3.1) * .6);
    const fold = !on && prev[o + 1] - y > 1.2 * H ? FOLD * Math.sin((i / s.cols | 0) * Math.PI / 6) : 0;      // cloth in free fall concertinas fore and aft, row by row, so it lands as a heap and not as a line
    let nx = x + (x - prev[o]) * keep + gust * .25 * H * H, ny = y + (y - prev[o + 1]) * .992 - G * H * H, nz = z + (z - prev[o + 2]) * keep + (gust + fold) * H * H;
    if (ny < FLOOR_Y) ny = FLOOR_Y;
    prev[o] = x; prev[o + 1] = y; prev[o + 2] = z; pos[o] = nx; pos[o + 1] = ny; pos[o + 2] = nz;
    moved = Math.max(moved, Math.abs(nx - x) + Math.abs(ny - y) + Math.abs(nz - z));
  }
  for (let it = 0; it < 5; it++) for (let k = 0; k < a.length; k++) {
    if (!alive[k]) continue;
    const i = a[k], j = b[k], oi = i * 3, oj = j * 3, dx = pos[oj] - pos[oi], dy = pos[oj + 1] - pos[oi + 1], dz = pos[oj + 2] - pos[oi + 2], d = Math.hypot(dx, dy, dz) || 1e-9;
    if (d > D * 5 && !it && i !== s.held && j !== s.held) { alive[k] = 0; s.cuts++; continue; }      // a thread pulled to five times its length snaps (never the ones in your hand: there the solver is only catching up)
    const fi = pin[i] || i === s.held ? 0 : 1, fj = pin[j] || j === s.held ? 0 : 1; if (!fi && !fj) continue;
    const f = (d - D) / d / (fi + fj);
    if (fi) { pos[oi] += dx * f; pos[oi + 1] += dy * f; pos[oi + 2] += dz * f; }
    if (fj) { pos[oj] -= dx * f; pos[oj + 1] -= dy * f; pos[oj + 2] -= dz * f; }
  }
  for (let o = 1; o < s.n * 3; o += 3) if (pos[o] < FLOOR_Y) pos[o] = FLOOR_Y;
  if (!s.hanging && s.held < 0 && ++s.still > 840) s.asleep = true;      // a dropped sheet is left alone seven seconds after it was last touched: folded cloth never quite stops creeping
  return moved;
}
// Do the segments a-b and c-d cross?
export function crosses(ax, ay, bx, by, cx, cy, dx, dy) {
  const o = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return o(ax, ay, bx, by, cx, cy) !== o(ax, ay, bx, by, dx, dy) && o(cx, cy, dx, dy, ax, ay) !== o(cx, cy, dx, dy, bx, by);
}
export const threads = s => { let n = 0; for (let k = 0; k < s.alive.length; k++) n += s.alive[k]; return n; };

// ---------- drawing: cream lines on the ink wall ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('cloth');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
renderer.setClearColor(css('--g'));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
const thread = new LineMaterial({ color: css('--i'), linewidth: 1.25 }), rule = new LineMaterial({ color: css('--i'), linewidth: 2 });
function lines(seg, mat) { const g = new LineSegmentsGeometry(); g.setPositions(seg); const m = new LineSegments2(g, mat); m.frustumCulled = false; scene.add(m); return m; }
function drawSheet(s) {                                                  // copy the live threads into the line buffer; a cut thread is parked out of sight
  const arr = s.line.geometry.attributes.instanceStart.data.array, { pos, a, b, alive } = s;
  for (let k = 0, o = 0; k < a.length; k++, o += 6) {
    if (!alive[k]) { arr[o] = arr[o + 3] = 1e4; continue; }
    const i = a[k] * 3, j = b[k] * 3; arr[o] = pos[i]; arr[o + 1] = pos[i + 1]; arr[o + 2] = pos[i + 2]; arr[o + 3] = pos[j]; arr[o + 4] = pos[j + 1]; arr[o + 5] = pos[j + 2];
  }
  s.line.geometry.attributes.instanceStart.data.needsUpdate = true;
}

// ---------- the room: a rail, its pins, a floor, and the space the chrome leaves free ----------
const band = { w: 1, h: 1, cx: 0, cy: 0 };
let sheets = [], fixtures = null, width = 3, roomH = RAIL_Y - FLOOR_Y + .55;      // the sheet's width, and the height of everything that must fit: floor, sheet, rail
function measure() {
  let top = 0, bottom = innerHeight;
  for (const el of document.querySelectorAll('.intro, .readout, .rail')) { const r = el.getBoundingClientRect(); if (r.top < innerHeight / 2) top = Math.max(top, r.bottom); else bottom = Math.min(bottom, r.top); }
  band.w = innerWidth - 16; band.h = Math.max(140, bottom - top - 16); band.cx = innerWidth / 2; band.cy = top + 8 + band.h / 2;
}
function resize() {
  measure();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  const tan = Math.tan(camera.fov * Math.PI / 360), fitW = w => w / (2 * tan * camera.aspect) * innerWidth / band.w, mid = FLOOR_Y + roomH / 2 - .55;
  let dist = Math.max((roomH + .55) / (2 * tan) * innerHeight / band.h, fitW(width + .7));      // the extra height is the floor's near edge, which the raised camera sees below the cloth
  dist = Math.max(dist, fitW((width + .8) * dist / (dist - FLOOR_Z)));              // the floor's front edge is nearer than the cloth, so it needs a little more room
  camera.position.set(0, mid + dist * .2, dist * .98); camera.lookAt(0, mid, 0);             // from above, so the floor has depth             // a little above, so the floor has depth
  camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - band.cx, innerHeight / 2 - band.cy, innerWidth, innerHeight);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const m of [thread, rule]) m.resolution.set(innerWidth, innerHeight);
}
addEventListener('resize', () => { resize(); kb.x = clamp(kb.x, 8, innerWidth - 8); kb.y = clamp(kb.y, 8, innerHeight - 8); showMark(); });
document.fonts?.ready.then(resize);
function hang() {
  measure();
  width = clamp(3.15 * band.w / band.h - .7, 1.2, 4.4); roomH = clamp((width + .7) * band.h / band.w, 3.15, 5.2);      // a tall window gets a longer sheet rather than empty wall
  const railY = FLOOR_Y + roomH - .55, s = makeSheet(width, railY, roomH - 1.4); s.line = lines(new Float32Array(s.a.length * 6), thread); sheets.push(s);
  if (fixtures) { scene.remove(fixtures); fixtures.geometry.dispose(); }
  const w = (s.cols - 1) * D / 2, seg = [-w - .15, railY + .03, 0, w + .15, railY + .03, 0], fx = w + .3;
  for (let c = 0; c < s.cols; c++) if (s.pin[c]) seg.push((c - (s.cols - 1) / 2) * D, railY + .03, 0, (c - (s.cols - 1) / 2) * D, railY + .1, 0);      // a tick for every pin
  for (const [x1, z1, x2, z2] of [[-fx, -FLOOR_Z, fx, -FLOOR_Z], [fx, -FLOOR_Z, fx, FLOOR_Z], [fx, FLOOR_Z, -fx, FLOOR_Z], [-fx, FLOOR_Z, -fx, -FLOOR_Z]]) seg.push(x1, FLOOR_Y - .01, z1, x2, FLOOR_Y - .01, z2);
  fixtures = lines(seg, rule); resize();
}

// ---------- hands ----------
const said = msg => { $('said').textContent = msg; };
let cutting = false, wind = reduce ? 0 : 3, total = 0;
const hold = { s: null, i: -1, z: 0, x: 0, y: 0, last: null };          // what is held, and where the hand is on screen
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
function project(s) {                                                    // where every point of a sheet is on screen
  const e = _m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, { pos, scr } = s;
  for (let i = 0, o = 0; i < s.n; i++, o += 3) {
    const x = pos[o], y = pos[o + 1], z = pos[o + 2], w = e[3] * x + e[7] * y + e[11] * z + e[15];
    scr[i * 2] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) / 2 * innerWidth; scr[i * 2 + 1] = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) / 2 * innerHeight;
  }
}
const _m = new THREE.Matrix4();
function nearest(px, py, reach) {
  let best = null, bd = reach * reach;
  for (const s of sheets) for (let i = 0; i < s.n; i++) { const d = (s.scr[i * 2] - px) ** 2 + (s.scr[i * 2 + 1] - py) ** 2; if (d < bd && !s.pin[i]) { bd = d; best = [s, i]; } }
  return best;
}
function take(px, py, reach) {
  const got = nearest(px, py, reach); if (!got) return false;
  letGo(); [hold.s, hold.i] = got; hold.s.held = hold.i; hold.s.asleep = false; hold.s.still = 0; hold.z = hold.s.pos[hold.i * 3 + 2]; move(px, py); return true;
}
function move(px, py) {
  hold.x = px; hold.y = py; if (!hold.s) return;
  ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); plane.constant = -hold.z;
  if (ray.ray.intersectPlane(plane, hit)) { const o = hold.i * 3, p = hold.s.pos, q = hold.s.prev; p[o] = q[o] = hit.x; p[o + 1] = q[o + 1] = Math.max(FLOOR_Y, hit.y); p[o + 2] = q[o + 2] = hit.z; }
}
function letGo() { if (hold.s) hold.s.held = -1; hold.s = null; hold.i = -1; }
function cutAlong(x0, y0, x1, y1) {                                      // part every thread the blade's path crosses
  let n = 0;
  for (const s of sheets) { const { a, b, alive, scr } = s; let here = 0;
    for (let k = 0; k < a.length; k++) if (alive[k] && crosses(x0, y0, x1, y1, scr[a[k] * 2], scr[a[k] * 2 + 1], scr[b[k] * 2], scr[b[k] * 2 + 1])) { alive[k] = 0; here++; }
    if (here) { s.cuts += here; s.asleep = false; s.still = 0; n += here; } }
  if (n) blip();
}
function cutNear(px, py, reach) {                                        // the keyboard's cut: every thread whose middle is under the marker
  let n = 0;
  for (const s of sheets) { const { a, b, alive, scr } = s; let here = 0;
    for (let k = 0; k < a.length; k++) if (alive[k] && Math.hypot((scr[a[k] * 2] + scr[b[k] * 2]) / 2 - px, (scr[a[k] * 2 + 1] + scr[b[k] * 2 + 1]) / 2 - py) < reach) { alive[k] = 0; here++; }
    if (here) { s.cuts += here; s.asleep = false; s.still = 0; n += here; } }
  if (n) blip(); return n;
}
const blade = e => cutting || e.shiftKey || e.buttons === 2;
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary) return;                                              // one hand at a time: a second finger would make the blade jump between the two
  audio(); canvas.setPointerCapture(e.pointerId);
  if (blade(e)) hold.last = [e.clientX, e.clientY]; else if (take(e.clientX, e.clientY, 48)) canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', e => {
  if (!e.isPrimary) return;
  if (hold.last) { cutAlong(hold.last[0], hold.last[1], e.clientX, e.clientY); hold.last = [e.clientX, e.clientY]; } else if (hold.s && !kb.on) move(e.clientX, e.clientY);
});
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (!e.isPrimary) return; hold.last = null; if (!kb.on) letGo(); canvas.style.cursor = ''; });

// keyboard: a marker you walk over the cloth; Space takes hold or lets go, X cuts under it
const kb = { on: false, cut: false, x: 0, y: 0 }, mark = $('mark');
const showMark = () => { mark.style.translate = `${kb.x - 14}px ${kb.y - 14}px`; };
canvas.addEventListener('focus', () => { if (!kb.x) { kb.x = band.cx; kb.y = band.cy; } showMark(); if (canvas.matches(':focus-visible')) said('Arrow keys move the marker. Space takes hold or lets go. Hold X and move to cut.'); });
canvas.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;                        // browser shortcuts keep their meaning
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
  if (d) { const st = e.shiftKey ? 40 : 12, ox = kb.x, oy = kb.y; kb.x = clamp(kb.x + d[0] * st, 8, innerWidth - 8); kb.y = clamp(kb.y + d[1] * st, 8, innerHeight - 8); showMark(); if (kb.cut) cutAlong(ox, oy, kb.x, kb.y); else if (kb.on) move(kb.x, kb.y); e.preventDefault(); }
  if (e.code === 'Space' && !e.repeat) { e.preventDefault(); audio(); if (kb.on) { kb.on = false; letGo(); said('Let go.'); } else if (take(kb.x, kb.y, 70)) { kb.on = true; said('Holding the cloth. Arrow keys pull it, Space lets go.'); } else said('No cloth under the marker.'); }
  if (e.code === 'KeyX' && !e.repeat) { audio(); kb.cut = true; const n = cutNear(kb.x, kb.y, 22); said(n ? `Cut ${n} ${n === 1 ? 'thread' : 'threads'}. Keep X down and move to cut a line.` : 'Blade down. Move the marker across threads to cut them.'); }
});
canvas.addEventListener('keyup', e => { if (e.code === 'KeyX') kb.cut = false; });
canvas.addEventListener('blur', () => { kb.cut = false; if (kb.on) { kb.on = false; letGo(); } });

$('scissors').addEventListener('click', () => { cutting = !cutting; $('scissors').setAttribute('aria-pressed', cutting); canvas.classList.toggle('cutting', cutting); said(cutting ? 'Scissors out: drag across the threads.' : 'Scissors away: drag to pull.'); });
$('wind').value = $('windv').textContent = wind; $('wind').addEventListener('input', e => { wind = +e.target.value; $('windv').textContent = wind; });
$('fresh').addEventListener('click', () => {                             // the old sheet drops to the floor, a new one is pinned up
  letGo(); kb.on = false;
  for (const s of sheets) if (s.hanging) { s.hanging = false; s.pin.fill(0); }
  let full = false;
  while (sheets.length > 3) { const old = sheets.shift(); scene.remove(old.line); old.line.geometry.dispose(); full = true; }      // ponytail: the floor keeps three sheets; lift the cap if slow machines cope
  hang(); said(full ? 'The floor holds three sheets, so the oldest was cleared away. A new one is hanging.' : 'The old sheet is on the floor. A new one is hanging.');
});
$('sweep').addEventListener('click', () => {
  letGo(); kb.on = false; let swept = 0;
  for (const s of sheets) {                                              // sweep away every thread that is not still joined to the rail
    const up = new Uint8Array(s.n), q = []; for (let i = 0; i < s.n; i++) if (s.pin[i]) { up[i] = 1; q.push(i); }
    const nb = Array.from({ length: s.n }, () => []); for (let k = 0; k < s.a.length; k++) if (s.alive[k]) { nb[s.a[k]].push(s.b[k]); nb[s.b[k]].push(s.a[k]); }
    for (let h = 0; h < q.length; h++) for (const j of nb[q[h]]) if (!up[j]) { up[j] = 1; q.push(j); }
    for (let k = 0; k < s.a.length; k++) if (s.alive[k] && !up[s.a[k]]) { s.alive[k] = 0; swept++; }
  }
  sheets = sheets.filter(s => { if (s.hanging) return true; scene.remove(s.line); s.line.geometry.dispose(); return false; });
  said(swept ? 'Floor swept.' : 'Nothing on the floor.');
});

// sound: a snip is a short falling tick
let actx;
function audio() { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); }
let lastBlip = 0;
function blip() {
  if (!actx || document.hidden || actx.currentTime - lastBlip < .03) return; lastBlip = actx.currentTime;
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
  o.type = 'square'; o.frequency.setValueAtTime(2400, t); o.frequency.exponentialRampToValueAtTime(700, t + .03);
  g.gain.setValueAtTime(.04, t); g.gain.exponentialRampToValueAtTime(.0001, t + .04); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .05);
}

let last = performance.now(), acc = 0, time = 0, shown = '';
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.04, (now - last) / 1000)); last = now;
  for (acc += dt; acc >= H; acc -= H) { time += H; for (const s of sheets) if (!s.asleep) stepSheet(s, wind * .45, time); }
  let n = 0;
  for (const s of sheets) { n += threads(s); total += s.cuts - (s.seen || 0); s.seen = s.cuts; if (!s.asleep || s.dirty !== s.cuts) { drawSheet(s); s.dirty = s.cuts; } project(s); }      // cut or snapped, a thread is counted once, and stays counted after its sheet is swept
  const text = `<span>${n.toLocaleString('en')} threads</span><span>${total.toLocaleString('en')} cut</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  renderer.render(scene, camera);
}
hang(); requestAnimationFrame(frame);
said('Drag to pull the cloth. With Scissors on, drag across threads to cut them.');      // the rail's status line carries the instruction, then the news

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(crosses(0, 0, 2, 2, 0, 2, 2, 0) && !crosses(0, 0, 1, 1, 2, 2, 3, 3) && !crosses(0, 0, 1, 0, 0, 1, 1, 1), 'crossing segments are told from ones that miss');
  const s = makeSheet(1.5); for (let k = 0; k < 600; k++) stepSheet(s, 2, k * H);
  let worst = 0, bad = 0; for (let k = 0; k < s.a.length; k++) { const i = s.a[k] * 3, j = s.b[k] * 3, d = Math.hypot(s.pos[j] - s.pos[i], s.pos[j + 1] - s.pos[i + 1], s.pos[j + 2] - s.pos[i + 2]); worst = Math.max(worst, d / D); if (!(d === d)) bad++; }
  console.assert(!bad && worst < 1.6 && s.cuts === 0 && s.pos[1] === RAIL_Y, 'a hanging sheet keeps its threads near their length and stays pinned', worst, s.cuts);
  const low = () => { let y = 0; for (let i = s.n - s.cols; i < s.n; i++) y += s.pos[i * 3 + 1]; return y / s.cols; }, before = low();
  for (let k = 0; k < s.a.length; k++) if (s.b[k] - s.a[k] === s.cols && (s.a[k] / s.cols | 0) === 3) s.alive[k] = 0;        // cut every warp thread below the fourth row
  for (let k = 0; k < 900; k++) stepSheet(s, 0, k * H);
  console.assert(low() < before - .5 && Math.abs(low() - FLOOR_Y) < .02, 'a strip cut loose falls to the floor and stops there', before, low());
  console.assert(threads(s) === s.a.length - s.cols, 'only the cut threads are gone');
  const d = makeSheet(2.5); d.hanging = false; d.pin.fill(0); for (let k = 0; k < 720; k++) stepSheet(d, 0, k * H);
  let z0 = 9, z1 = -9; for (let i = 0; i < d.n; i++) { z0 = Math.min(z0, d.pos[i * 3 + 2]); z1 = Math.max(z1, d.pos[i * 3 + 2]); }
  console.assert(z1 - z0 > FLOOR_Z && z0 > -FLOOR_Z && z1 < FLOOR_Z && d.cuts === 0, 'a sheet dropped in still air lands whole, as a heap, inside the floor outline', z0, z1, d.cuts);
  console.log('DRAPE SELFTEST DONE', sheets[0].cols + 'x' + sheets[0].rows, threads(sheets[0]));
}
window.drape = { get sheets() { return sheets; }, cutAlong, take, move, letGo, hold, stepSheet };
