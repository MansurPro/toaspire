// Strider: one leg of a walking linkage on a workbench, and a small walker built from the same numbers.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the linkage ----------
// Theo Jansen's published proportions for one leg: a and l place the fixed pivot, m is the crank, the rest are bars.
export const JANSEN = { a: 38, b: 41.5, c: 39.3, d: 40.1, e: 55.8, f: 39.4, g: 36.7, h: 65.7, i: 49, j: 50, k: 61.9, l: 7.8, m: 15 };
// The point at distance r1 from p and r2 from q, on the left (side 1) or right (side -1) of the line from p to q; null if the two bars cannot reach each other.
export function meet(p, r1, q, r2, side) {
  const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy); if (d > r1 + r2 || d < Math.abs(r1 - r2) || d < 1e-9) return null;
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  return [p[0] + (a * dx - side * h * dy) / d, p[1] + (a * dy + side * h * dx) / d];
}
// Every joint of the leg with the crank at angle t, or null where the bars cannot close.
export function leg(t, n) {
  const O = [0, 0], A = [-n.a, 0], B = [-n.a, -n.l], C = [n.m * Math.cos(t), n.m * Math.sin(t)];
  const D = meet(C, n.j, B, n.b, -1), E = D && meet(D, n.e, B, n.d, -1), F = meet(C, n.k, B, n.c, 1), G = E && F && meet(E, n.f, F, n.g, -1), H = G && meet(G, n.h, F, n.i, -1);
  return H ? { O, A, B, C, D, E, F, G, H } : null;
}
export const BARS = [['a', 'O', 'A'], ['l', 'A', 'B'], ['m', 'O', 'C'], ['j', 'C', 'D'], ['b', 'B', 'D'], ['e', 'D', 'E'], ['d', 'B', 'E'], ['k', 'C', 'F'], ['c', 'B', 'F'], ['f', 'E', 'G'], ['g', 'F', 'G'], ['h', 'G', 'H'], ['i', 'F', 'H']];
const CLEAR = 2;                                                           // a foot within this much of its lowest point counts as on the ground
// The six feet of a walker (three crank throws a third of a turn apart, each with a leg and its mirror image), in the walker's own frame.
export function feet(t, n) {
  const out = [];
  for (let k = 0; k < 3; k++) for (const flip of [1, -1]) { const a = t + k * 2.0944, P = leg(flip > 0 ? a : Math.PI - a, n); if (!P) return null; out.push({ P, flip, layer: k, x: P.H[0] * flip, y: P.H[1] }); }
  return out;
}
// One step of walking: the foot that was lowest stays put on the ground, so the body moves by exactly what that foot moved back.
export function stride(prev, now, stance) { return prev && stance >= 0 ? prev[stance].x - now[stance].x : 0; }
export const lowest = f => f.reduce((b, g, i) => g.y < f[b].y ? i : b, 0);
// What the foot does over a whole turn, and how far a walker built on it gets.
export function measure(n, steps = 360) {
  const path = []; let lo = Infinity, hi = -Infinity, free = 0;
  for (let k = 0; k < steps; k++) { const L = leg(k / steps * 2 * Math.PI, n); path.push(L && L.H); if (L) { free++; lo = Math.min(lo, L.H[1]); hi = Math.max(hi, L.H[1]); } }
  if (free < steps) return { ok: false, path, free: free / steps };       // the bars cannot close at every angle: the crank only swings through part of a turn
  const down = path.filter(p => p[1] < lo + CLEAR), xs = down.map(p => p[0]);
  let walked = 0, prev = null, st = -1;
  for (let k = 0; k <= steps; k++) { const f = feet(-k / steps * 2 * Math.PI, n); walked += stride(prev, f, st); st = lowest(f); prev = f; }      // one turn the way Run turns it
  return { ok: true, path, free: 1, lo, lift: hi - lo, stride: Math.max(...xs) - Math.min(...xs), ground: down.length / steps, walked };
}
// How far a bar can be changed, either side of Jansen's value, before the leg locks: one notch past the first locking length, within 70% to 130%.
export function span(k) {
  const J = JANSEN[k], ok = v => measure({ ...JANSEN, [k]: v }, 72).ok; let lo = J, hi = J;
  while (lo > J * .7 && ok(lo)) lo -= J * .01; while (hi < J * 1.3 && ok(hi)) hi += J * .01;
  return [Math.max(J * .7, lo), Math.min(J * 1.3, hi)];
}

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('bench');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i');
renderer.setClearColor(ground); renderer.setScissorTest(true);
const rule = new LineMaterial({ color: ink, linewidth: 2 }), dash = new LineMaterial({ color: ink, linewidth: 2, dashed: true, dashSize: 1, gapSize: 1 });
const lines = (scene, count, mat) => { const m = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(count * 6)), mat); m.frustumCulled = false; scene.add(m); return m; };
const put = (m, segs) => { const a = m.geometry.attributes.instanceStart.data.array; a.fill(0); a.set(segs.flat()); m.geometry.attributes.instanceStart.data.needsUpdate = true; };
const inkMat = new THREE.MeshBasicMaterial({ color: ink }), groundMat = new THREE.MeshBasicMaterial({ color: ground, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
const ringOf = (scene, r) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CircleGeometry(r, 24), inkMat), new THREE.Mesh(new THREE.CircleGeometry(r * .55, 24), new THREE.MeshBasicMaterial({ color: ground }))); g.children[1].position.z = .1; scene.add(g); return g; };

// the bench: one leg, large, facing you
const bench = new THREE.Scene(), benchCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1000);
const bars = lines(bench, BARS.length, rule), chosen = lines(bench, 2, rule), loop = lines(bench, 360, dash), circle = lines(bench, 48, dash);
const joints = Object.fromEntries('OBCDEFGH'.split('').map(k => [k, ringOf(bench, 1)]));      // a joint is a ring, with ground in its eye
// the walker: six legs on one crankshaft, in parallel projection from a raised corner
const yard = new THREE.Scene(), yardCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
const LAYERS = [0, 55, 110], walker = lines(yard, 6 * 11 + 8, rule), track = lines(yard, 14, rule);
const faces = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 2 * 9), 3)), groundMat); faces.frustumCulled = false; yard.add(faces);      // each leg's two rigid triangles carry a ground-coloured face, so a nearer leg hides the ones behind it
const soles = Array.from({ length: 6 }, () => ringOf(yard, 3.4));          // a foot is a ring in the air and a filled disc on the ground

// ---------- state ----------
let n = { ...JANSEN }, M = measure(n), theta = .6, pick = 'h', running = false, dist = 0, stance = -1, prevFeet = null, zoom = 1, stepT = 0, sayT = 0, crankT = 0;
const said = msg => { if ($('said').textContent !== msg) $('said').textContent = msg; };
const later = msg => { clearTimeout(sayT); sayT = setTimeout(() => said(msg), 500); };      // while a slider is moving the status waits for it to settle
const WHERE = { a: [.33, 0], l: [.5, 15], c: [.6, 0], g: [.6, 0] };       // where along its bar a letter sits, and how far to one side in pixels, so chips clear the joints and each other
const group = $('letters'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', 'Bars');
const letters = Object.fromEntries(BARS.map(b => b[0]).sort().map(k => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'letter'; b.textContent = k; b.setAttribute('aria-label', `Bar ${k}`); b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', e => { choose(k); said(`Bar ${k} chosen: ${n[k].toFixed(1)} long, Jansen's is ${JANSEN[k]}. Change it with the length field.`); if (e.detail === 0) $('len').focus(); });      // from the keyboard, go straight to the field it controls
  group.append(b); return [k, b];
}));
const fmt = k => `${n[k].toFixed(1)}${n[k] === JANSEN[k] ? ', Jansen\'s own' : `, Jansen's is ${JANSEN[k]}`}`;
function choose(k) {
  pick = k; for (const [key, b] of Object.entries(letters)) { b.setAttribute('aria-pressed', key === k); b.classList.toggle('changed', n[key] !== JANSEN[key]); }
  const [lo, hi] = span(k), len = $('len');
  $('which').textContent = k; len.min = lo.toFixed(1); len.max = hi.toFixed(1); len.value = n[k]; len.setAttribute('aria-label', `Length of bar ${k}`); len.setAttribute('aria-valuetext', fmt(k));
  $('lenv').textContent = n[k].toFixed(1); $('tick').style.left = `calc(0.55rem + (100% - 1.1rem) * ${((JANSEN[k] - lo) / (hi - lo)).toFixed(4)})`;
}
function describe() {
  if (!M.ok) return `Bar ${pick} is ${fmt(pick)}. Now the bars cannot close all the way round: the crank only swings through ${Math.round(M.free * 360)}°, and a walker cannot be built on it.`;
  const gait = M.walked < -5 ? `walks backwards, ${Math.abs(M.walked).toFixed(0)} a turn` : M.walked < 40 ? `shuffles, only ${Math.max(0, M.walked).toFixed(0)} a turn` : `walks ${M.walked.toFixed(0)} a turn`;
  return `Bar ${pick} is ${fmt(pick)}. Stride ${M.stride.toFixed(1)}, lift ${M.lift.toFixed(1)}, foot on the ground for ${Math.round(M.ground * 100)}% of the turn: the walker ${gait}.`;
}
function renumber() {
  M = measure(n);
  if (!leg(theta, n)) { for (let k = 1; k < 180; k++) { const t = [theta + k * Math.PI / 180, theta - k * Math.PI / 180].find(t => leg(t, n)); if (t !== undefined) { theta = t; break; } } }      // the crank is left where the leg can still stand
  $('readout').innerHTML = M.ok ? `<span>Stride ${M.stride.toFixed(1)}</span><span>lift ${M.lift.toFixed(1)}</span><span>on the ground ${Math.round(M.ground * 100)}%</span>` : `<span>The leg locks</span><span>the crank swings ${Math.round(M.free * 360)}° of 360°</span>`;
  put(loop, M.path.map((p, k) => { const q = M.path[(k + 1) % M.path.length]; return p && q ? [...p, 0, ...q, 0] : [0, 0, 0, 0, 0, 0]; })); loop.computeLineDistances();      // where the leg locks, the foot's path is left open
  put(circle, Array.from({ length: 48 }, (_, k) => [n.m * Math.cos(k / 48 * 6.2832), n.m * Math.sin(k / 48 * 6.2832), 0, n.m * Math.cos((k + 1) / 48 * 6.2832), n.m * Math.sin((k + 1) / 48 * 6.2832), 0])); circle.computeLineDistances();
  if (!M.ok) stop();
  for (const [key, b] of Object.entries(letters)) b.classList.toggle('changed', n[key] !== JANSEN[key]);
  dist = 0; stance = -1; prevFeet = null;
}
function turn(d) { const t = theta + d; if (leg(t, n)) { theta = t; return true; } stop(); said('The bars cannot reach any further this way: the leg locks here.'); return false; }
function stop() { running = false; $('run').setAttribute('aria-pressed', 'false'); }

// ---------- layout: the bench takes the larger part of what the chrome leaves free, the walker the rest ----------
const box = { bench: [0, 0, 1, 1], yard: [0, 0, 1, 1] };
function fit(cam, [, , w, h], cx, cy, ww, wh) {                          // an orthographic view of a ww by wh patch of world centred on (cx, cy), inside a screen box
  const z = Math.min(w / ww, h / wh); cam.left = -w / 2 / z; cam.right = w / 2 / z; cam.top = h / 2 / z; cam.bottom = -h / 2 / z; cam.userData = { cx, cy, z }; cam.updateProjectionMatrix(); return z;
}
function resize() {
  const edge = q => document.querySelector(q).getBoundingClientRect(), rail = edge('.rail'), read = edge('.readout'), side = rail.top < innerHeight * .3;      // on its side a phone has the rail down the right and the readout at the foot
  const top = Math.max(edge('.intro').bottom, side ? 0 : read.bottom) + 10, bottom = (side ? read.top : rail.top) - 10, W = (side ? rail.left : innerWidth) - 16, Hh = Math.max(160, bottom - top);
  if (innerWidth > innerHeight * 1.1) { box.bench = [8, top, W * .62, Hh]; box.yard = [8 + W * .62, top, W * .38, Hh]; } else { box.bench = [8, top, W, Hh * .64]; box.yard = [8, top + Hh * .64, W, Hh * .36]; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  zoom = fit(benchCam, box.bench, -46, -31, 152, 160); benchCam.position.set(-46, -31, 500);      // room for the leg to swing and for a bar to grow
  const yz = fit(yardCam, box.yard, 0, 62, 300, 190);
  const d = new THREE.Vector3(1, .42, 1).normalize(), at = new THREE.Vector3(0, 62, 55); yardCam.position.copy(at).addScaledVector(d, 900); yardCam.up.set(0, 1, 0); yardCam.lookAt(at);
  dash.dashScale = zoom / 5;
  for (const k in joints) joints[k].scale.setScalar(5 / zoom);            // rings are sized in pixels: five on the bench, whatever the window
  for (const s of soles) s.scale.setScalar(Math.max(1, 4.5 / yz / 3.4));
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- hands ----------
let drag = null;
const crankSays = () => { clearTimeout(crankT); crankT = setTimeout(() => { const L = leg(theta, n); if (L) said(`Crank at ${Math.round(((theta * 180 / Math.PI) % 360 + 360) % 360)}°, foot ${M.ok && L.H[1] < M.lo + CLEAR ? 'on the ground' : 'lifted'}.`); }, 400); };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; drag = e.clientX; canvas.setPointerCapture(e.pointerId); stop(); });
canvas.addEventListener('pointermove', e => { if (drag === null || !e.isPrimary) return; turn((e.clientX - drag) * -.02); drag = e.clientX; });
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (e.isPrimary) drag = null; });
addEventListener('keydown', e => {
  if (e.target.closest?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  const d = { ArrowLeft: 1, ArrowRight: -1 }[e.code]; if (d) { stop(); if (turn(d * (e.shiftKey ? .5 : .1))) crankSays(); e.preventDefault(); }
});
$('len').addEventListener('input', e => { n[pick] = +e.target.value; $('lenv').textContent = n[pick].toFixed(1); e.target.setAttribute('aria-valuetext', fmt(pick)); renumber(); later(describe()); });
$('run').addEventListener('click', () => { if (running) return stop(); if (!M.ok) return said('The leg locks with these lengths. Change a bar, or put Jansen\'s numbers back.'); running = true; $('run').setAttribute('aria-pressed', 'true'); });
$('reset').addEventListener('click', () => { n = { ...JANSEN }; choose(pick); renumber(); clearTimeout(sayT); said(`Jansen's numbers are back: the foot is on the ground for about half of every turn, and the walker walks ${M.walked.toFixed(0)} a turn.`); });

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (running) { if (!reduce) turn(-2.4 * dt); else if ((stepT += dt) > .5) { stepT = 0; turn(-Math.PI / 12); } }
  const L = leg(theta, n);
  if (L) {
    put(bars, BARS.map(([, p, q]) => [...L[p], 0, ...L[q], 0]));
    const [, sp, sq] = BARS.find(b => b[0] === pick), ex = L[sq][0] - L[sp][0], ey = L[sq][1] - L[sp][1], el = Math.hypot(ex, ey) || 1, ox = -ey / el * 3 / zoom, oy = ex / el * 3 / zoom;
    put(chosen, [[L[sp][0] + ox, L[sp][1] + oy, 0, L[sq][0] + ox, L[sq][1] + oy, 0], [L[sp][0] - ox, L[sp][1] - oy, 0, L[sq][0] - ox, L[sq][1] - oy, 0]]);      // the chosen bar is ruled double, still at the one weight
    for (const k in joints) joints[k].position.set(L[k][0], L[k][1], 1);
    const [bx, by, bw, bh] = box.bench, { cx, cy, z } = benchCam.userData;
    for (const [k, p, q] of BARS) {
      const [f, side] = WHERE[k] || [.5, 0], dx = L[q][0] - L[p][0], dy = L[q][1] - L[p][1], len = Math.hypot(dx, dy) || 1;
      letters[k].style.translate = `${(bx + bw / 2 + (L[p][0] + dx * f - cx) * z - dy / len * side).toFixed(1)}px ${(by + bh / 2 - (L[p][1] + dy * f - cy) * z - dx / len * side).toFixed(1)}px`;
    }
  }
  else { put(bars, []); put(chosen, []); }                               // lengths with which the leg cannot close at any angle: nothing true is left to draw
  for (const k in joints) joints[k].visible = !!L; group.hidden = !L;
  // the walker stands on whichever foot is lowest; with a leg that locks there is no walker to draw
  const F = M.ok ? feet(theta, n) : null;
  faces.visible = !!F; for (const s of soles) s.visible = !!F;
  if (F) {
    dist += stride(prevFeet, F, stance); stance = lowest(F); prevFeet = F;      // credit the foot that was carrying it before handing over to the next
    const lift = -F[stance].y, segs = [], tri = faces.geometry.attributes.position.array; let o = 0;
    F.forEach(({ P, flip, layer }, i) => {
      const z = LAYERS[layer], at = k => [P[k][0] * flip, P[k][1] + lift, z];
      for (const [key, p, q] of BARS) if (key !== 'a' && key !== 'l') segs.push([...at(p), ...at(q)]);
      for (const k of ['B', 'D', 'E', 'F', 'G', 'H']) { tri.set(at(k), o); o += 3; }
      soles[i].position.set(...at('H')); soles[i].quaternion.copy(yardCam.quaternion); soles[i].children[1].visible = F[i].y > M.lo + CLEAR;      // filled while it bears on the ground
    });
    faces.geometry.attributes.position.needsUpdate = true;
    segs.push([0, lift, LAYERS[0], 0, lift, LAYERS[2]], [-n.a, lift - n.l, LAYERS[0], -n.a, lift - n.l, LAYERS[2]], [n.a, lift - n.l, LAYERS[0], n.a, lift - n.l, LAYERS[2]]);      // the crankshaft and the two fixed rails
    for (const z of LAYERS) segs.push([-n.a, lift - n.l, z, n.a, lift - n.l, z]);
    put(walker, segs);
  } else put(walker, []);
  const ticks = [[-130, 0, -10, 130, 0, -10], [-130, 0, 120, 130, 0, 120]], off = ((dist % 40) + 40) % 40;      // the ground runs under the walker, as on a treadmill
  for (let x = -120 - off + 40; x < 130; x += 40) if (x > -128 && ticks.length < 14) ticks.push([x, 0, -10, x, 0, 120]);
  put(track, ticks);

  for (const [scene, cam, [x, y, w, h]] of [[bench, benchCam, box.bench], [yard, yardCam, box.yard]]) {
    for (const m of [rule, dash]) m.resolution.set(w, h);                // line widths are in pixels of the view being drawn, not of the whole canvas
    renderer.setViewport(x, innerHeight - y - h, w, h); renderer.setScissor(x, innerHeight - y - h, w, h); renderer.render(scene, cam);
  }
}
resize(); choose('h'); renumber(); said('Drag to turn the crank. Press a letter to choose a bar, then change its length.');
requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const L = leg(.3, JANSEN), far = (p, q) => Math.hypot(L[p][0] - L[q][0], L[p][1] - L[q][1]);
  console.assert(BARS.every(([k, p, q]) => Math.abs(far(p, q) - JANSEN[k]) < 1e-6), 'every bar keeps its length', BARS.map(([k, p, q]) => [k, far(p, q)]));
  const m = measure(JANSEN);
  console.assert(m.ok && Math.abs(m.stride - 64) < 4 && Math.abs(m.lift - 22.5) < 2 && m.ground > .45 && m.ground < .58, 'Jansen\'s numbers give a long flat stride for about half the turn', m.stride, m.lift, m.ground);
  console.assert(Math.abs(m.walked - 141) < 6, 'a turn of the crank carries the walker as far as its feet sweep back', m.walked);
  let coarse = 0, prev = null, st = -1; for (let k = 0; k <= 12; k++) { const f = feet(-k / 12 * 2 * Math.PI, JANSEN); coarse += stride(prev, f, st); st = lowest(f); prev = f; }
  console.assert(Math.abs(coarse - m.walked) < 12, 'the distance walked does not depend on how finely the crank is stepped', coarse, m.walked);
  const short = measure({ ...JANSEN, c: 30 });
  console.assert(!short.ok && short.free > 0 && short.free < 1 && leg(0, { ...JANSEN, c: 5 }) === null, 'a bar too short to reach locks the leg for part of the turn', short.free);
  const f = feet(1.1, JANSEN);
  console.assert(Math.abs(f[0].P.C[0] + f[1].P.C[0]) < 1e-9 && Math.abs(f[0].P.C[1] - f[1].P.C[1]) < 1e-9, 'a leg and its mirror share one crank pin');
  const [lo, hi] = span('c'), [hlo, hhi] = span('h');
  console.assert(lo > JANSEN.c * .9 && hi < JANSEN.c * 1.15 && hlo === JANSEN.h * .7 && hhi === JANSEN.h * 1.3, 'a bar\'s range stops a notch past where the leg locks', lo, hi, hlo, hhi);
  console.assert(meet([0, 0], 1, [3, 0], 1, 1) === null && Math.abs(meet([0, 0], 5, [6, 0], 5, 1)[1] - 4) < 1e-9, 'two bars meet where both reach, or not at all');
  console.log('STRIDER SELFTEST DONE', m.stride.toFixed(1), m.lift.toFixed(1), m.ground.toFixed(2), m.walked.toFixed(0));
}
window.strider = { get n() { return n; }, get theta() { return theta; }, get dist() { return dist; }, turn, choose, measure, leg, feet };
