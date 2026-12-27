// Switchback: bend a roller coaster by hand, then ride it. The train has only the height it is given.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { CHAIN, DS, G as PULL, TRACKS, cross, curve, run } from './track.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = name => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); };
const canvas = $('park'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const GROUND = css('--g'), INK = css('--i'), PIECE = css('--piece'), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .15, 1500); renderer.setClearColor(GROUND); scene.fog = new THREE.Fog(GROUND, 1, 2);
const pens = { rail: [INK, 3], spine: [INK, 2], tie: [INK, 1.5], post: [INK, 1.25], shade: [INK, 1], hard: [PIECE, 5], field: [INK, 1], fine: [INK, 1], stem: [PIECE, 2] }, pen = {}, drawn = {};
for (const k in pens) { pen[k] = new LineMaterial({ color: pens[k][0], linewidth: pens[k][1], fog: true }); drawn[k] = new LineSegments2(new LineSegmentsGeometry(), pen[k]); drawn[k].frustumCulled = false; scene.add(drawn[k]); }
const rule = (k, seg) => { const o = drawn[k]; o.visible = seg.length > 0; if (!o.visible) return; o.geometry.dispose(); o.geometry = new LineSegmentsGeometry().setPositions(seg); };
for (const [k, odd] of [['field', 0], ['fine', 20]]) { const seg = []; for (let v = odd - 600; v <= 600; v += 40) seg.push(v, 0, -600, v, 0, 600, -600, 0, v, 600, 0, v); rule(k, seg); }      // the field, ruled every forty metres, and between them too from the seat, where speed is read off the ground

// ---------- the track, drawn ----------
const HARD = 6, FLOAT = -2;                                              // past these, in g, the ride would hurt
let P = [], S = [], R = null, picked = 4, name = '';
const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], hurts = s => s.g > HARD || s.g < FLOAT;
function lay() {
  S = curve(P); R = run(S); const seg = { rail: [], spine: [], tie: [], post: [], shade: [], hard: [] }, n = S.length;
  for (const s of S) { const out = cross(s.t, s.up); s.l = add(s.p, out, -.55); s.r = add(s.p, out, .55); s.b = add(s.p, s.up, -.7); }
  for (let i = 0; i < n; i++) {
    const s = S[i], q = S[(i + 1) % n], live = R.stall < 0 || i < R.stall;
    seg.rail.push(...s.l, ...q.l, ...s.r, ...q.r); seg.spine.push(...s.b, ...q.b); seg.shade.push(s.p[0], .03, s.p[2], q.p[0], .03, q.p[2]); if (live && hurts(s)) seg.hard.push(...s.l, ...q.l, ...s.r, ...q.r);
    if (i % 3 === 0) seg.tie.push(...s.l, ...s.b, ...s.b, ...s.r);
    if (i % 14 === 0 && s.b[1] > .8 && s.up[1] > .35) seg.post.push(...s.b, s.b[0], 0, s.b[2]);
  }
  if (R.stall >= 0) { const [x, y, z] = S[R.stall].p; for (const k of [-1, 1]) seg.hard.push(x - 2, y + 2 + 2 * k, z, x + 2, y + 2 - 2 * k, z); }      // where the train gives up
  for (const k in seg) rule(k, seg[k]); balls();
}
const ball = new THREE.SphereGeometry(1, 20, 14), inkBall = new THREE.MeshBasicMaterial({ color: INK }), pieceBall = new THREE.MeshBasicMaterial({ color: PIECE }), handles = new THREE.Group(), foot = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: PIECE, side: THREE.DoubleSide, depthTest: false })); foot.renderOrder = 4; scene.add(handles, foot);
function balls() {
  while (handles.children.length < P.length) handles.add(new THREE.Mesh(ball, inkBall)); while (handles.children.length > P.length) handles.remove(handles.children.at(-1));
  P.forEach((p, i) => { const o = handles.children[i]; o.position.set(...p); o.material = i === picked ? pieceBall : inkBall; }); const p = P[picked]; foot.position.set(p[0], .05, p[2]); rule('stem', [...p, p[0], 0, p[2]]);
}
function sizeBalls() { for (const o of handles.children) o.scale.setScalar(clamp(camera.position.distanceTo(o.position) * .0085, .3, 3)); foot.scale.setScalar(clamp(camera.position.distanceTo(foot.position) * .024, 1, 8)); }

// ---------- the train ----------
const CARS = 4, LONG = 2.6, train = new THREE.Group(), cars = Array.from({ length: CARS }, (_, k) => {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1.3, .7, LONG - .4).translate(0, .55, 0), pieceBall), edge = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(body.geometry)), pen.spine); g.add(body, edge);
  for (const [x, z] of [[-.32, .45], [.32, .45], [-.32, -.55], [.32, -.55]]) { const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10).translate(x, 1.25, z), inkBall); head.userData.rider = k === 0; g.add(head); }
  train.add(g); return g;
}); scene.add(train);
const M = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
const spot = d => { const n = S.length, x = ((d / DS) % n + n) % n, i = Math.floor(x), f = x - i, a = S[i], b = S[(i + 1) % n], l = k => a[k].map((v, c) => v + (b[k][c] - v) * f); return { p: l('p'), t: l('t'), up: l('up'), v: a.v + (b.v - a.v) * f, g: a.g + (b.g - a.g) * f }; };
function set(o, q) { va.set(...q.t).normalize(); vb.set(...q.up); vc.crossVectors(vb, va).normalize(); vb.crossVectors(va, vc); M.makeBasis(vc, vb, va); o.quaternion.setFromRotationMatrix(M); o.position.set(...q.p); }
function couple() { cars.forEach((c, k) => set(c, spot(gone - k * LONG))); }

// ---------- riding ----------
let riding = false, seat = !reduce, gone = 0, clock = 0, held = 0;
const said = t => { if ($('said').textContent !== t) $('said').textContent = t; }, kmh = v => Math.round(v * 3.6), g1 = v => (v < -.05 ? '−' : '') + Math.abs(v).toFixed(1), show = html => { if (html !== show.was) $('readout').innerHTML = show.was = html; };
function tell() { show(R.stall < 0 ? `<span>${Math.round(R.length)} m</span> <span>${kmh(R.fast)} km/h at most</span> <span>${g1(R.least)} to ${g1(R.most)} g</span> <span>${Math.round(R.time)} s</span>` : `<span>${Math.round(R.length)} m</span> <span>stops after ${Math.round(R.stall * DS)} m</span>`); }
function verdict() {
  if (R.stall >= 0) return `The train stops at the cross, ${Math.round(R.stall * DS)} m along: that climb wants more height than it has left. Lower it, or raise the hill the chain pulls to.`;
  const worst = R.most > HARD ? `${g1(R.most)} g` : R.least < FLOAT ? `${g1(R.least)} g` : '';
  if (worst) return `It gets round, but ${worst} on the orange stretch would hurt. Make that bend longer, or take it slower.`;
  return `It gets round${R.over ? `, over the top ${R.over === 1 ? 'once' : R.over + ' times'}` : ''}${R.air > .3 ? `, with ${R.air.toFixed(1)} seconds of floating` : ''}. Drag a ball up or down, or the ring under it along the ground.`;
}
const HOWTO = 'Drag a ball up or down for height, and the ring under it to move it. Then ride.';
function start() { if (riding) return stop(); riding = true; gone = clock = held = 0; look.yaw = look.pitch = 0; document.body.classList.add('riding'); $('ride').textContent = 'Stop'; handles.visible = foot.visible = drawn.stem.visible = false; said('Up the chain.'); audio(); view(); }
function stop(msg) { riding = false; document.body.classList.remove('riding'); $('ride').textContent = 'Ride'; handles.visible = foot.visible = drawn.stem.visible = true; gone = 0; couple(); tell(); said(msg ?? verdict()); hush(); view(); }
function roll(dt) {                                                      // the speed at each place is known, so riding is only walking along it
  if (held > 0) { held -= dt; if (held <= 0) stop(verdict()); return; }
  clock += dt; const end = (R.stall < 0 ? S.length : R.stall) * DS, was = gone; let left = dt; while (left > 0 && gone < end) { const v = Math.max(.5, spot(gone).v), d = Math.min(.25, v * left); gone += d; left -= d / v; }
  const q = spot(gone), i = Math.floor(gone / DS); if (i > R.lift && Math.floor(was / DS) <= R.lift) said(R.stall < 0 ? 'Over the top.' : 'Over the top. It will not get far.');
  show(`<span>${kmh(q.v)} km/h</span> <span>${g1(q.g)} g</span> <span>${Math.round(q.p[1])} m up</span> <span>${Math.round(clock)} s</span>`); rush(q.v, i <= R.lift);
  if (gone >= end) { gone = end - .01; if (R.stall < 0) stop(`Round in ${Math.round(R.time)} seconds, ${kmh(R.fast)} km/h at the fastest and ${g1(R.most)} g at the heaviest.${R.air > .3 ? ` You floated for ${R.air.toFixed(1)} seconds.` : ''}`); else { held = 2.5; hush(); said('Not enough height left. It stops here.'); } }
}
// sound: the wind, louder with speed, and the chain's click
let actx, wind, clicked = 0;
function audio() { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); if (wind) return; const b = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = l = l * .9 + (Math.random() * 2 - 1) * .1; const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = .6; g.gain.value = 0; s.connect(f).connect(g).connect(actx.destination); s.start(); wind = { f, g }; }
function rush(v, chain) { if (!wind) return; const t = actx.currentTime; wind.f.frequency.setTargetAtTime(200 + v * 45, t, .1); wind.g.gain.setTargetAtTime(chain ? .02 : clamp(v / 24, 0, 1) ** 2 * .5, t, .1); if (chain && gone - clicked > .9 || gone < clicked) { clicked = gone; const o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = 95; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .05); } }
function hush() { wind?.g.gain.setTargetAtTime(0, actx.currentTime, .15); }

// ---------- seeing ----------
const orbit = { yaw: .5, pitch: .5, d: 120, at: new THREE.Vector3() }, look = { yaw: 0, pitch: 0 };
function band() { const [a, b, c] = ['.intro', '.readout', '.rail'].map(q => document.querySelector(q).getBoundingClientRect()), side = c.left > innerWidth / 2 && c.height > innerHeight * .4; return { left: 0, right: side ? c.left : innerWidth, top: side ? a.bottom : Math.max(a.bottom, b.bottom), bottom: side ? b.top : c.top }; }
function aim() { const c = Math.cos(orbit.pitch); camera.position.set(orbit.at.x + Math.sin(orbit.yaw) * c * orbit.d, orbit.at.y + Math.sin(orbit.pitch) * orbit.d, orbit.at.z + Math.cos(orbit.yaw) * c * orbit.d); camera.up.set(0, 1, 0); camera.lookAt(orbit.at); camera.updateMatrixWorld(); }
function fit() {                                                         // stand back until the whole track is inside the free part of the wall
  const lo = [1e9, 0, 1e9], hi = [-1e9, 0, -1e9]; for (const s of S) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], s.p[c]); hi[c] = Math.max(hi[c], s.p[c]); } orbit.at.set((lo[0] + hi[0]) / 2, hi[1] * .3, (lo[2] + hi[2]) / 2);
  const w = band(), mw = (w.right - w.left) / innerWidth * .95, mh = Math.max(.15, (w.bottom - w.top) / innerHeight) * .92;
  for (orbit.d = 30; orbit.d < 900; orbit.d *= 1.04) { aim(); let ok = true; for (let i = 0; i < S.length && ok; i += 6) for (const y of [S[i].p[1] + 1, 0]) { va.set(S[i].p[0], y, S[i].p[2]).project(camera); if (Math.abs(va.x - bias.x) > mw || Math.abs(va.y - bias.y) > mh || va.z > 1) ok = false; } if (ok) break; }
}
const bias = { x: 0, y: 0 };
function view() {
  const on = riding && seat, w = band(); camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.fov = on ? (innerWidth < innerHeight ? 95 : 78) : innerWidth < innerHeight ? 60 : 45;
  if (!on) camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (w.left + w.right) / 2, innerHeight / 2 - (w.top + w.bottom) / 2, innerWidth, innerHeight);
  bias.x = on ? 0 : (w.left + w.right) / innerWidth - 1; bias.y = on ? 0 : 1 - (w.top + w.bottom) / innerHeight; camera.updateProjectionMatrix(); cars[0].children.forEach(o => { if (o.userData.rider) o.visible = !on; }); drawn.fine.visible = on;
}
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); for (const k in pen) pen[k].resolution.set(innerWidth, innerHeight); view(); fit(); }
addEventListener('resize', resize); document.fonts?.ready.then(resize);
function draw() {
  if (riding && seat) {
    const q = spot(gone); va.set(...q.t).normalize(); vb.set(...q.up); vc.crossVectors(va, vb).normalize(); vb.crossVectors(vc, va); camera.position.set(...q.p).addScaledVector(vb, 1.75); camera.up.copy(vb);
    va.applyAxisAngle(vb, look.yaw).applyAxisAngle(vc, look.pitch - .1); camera.lookAt(vc.copy(camera.position).add(va)); camera.updateMatrixWorld(); scene.fog.near = 60; scene.fog.far = 260;
  } else { aim(); scene.fog.near = orbit.d * 1.2; scene.fog.far = orbit.d * 3.2; sizeBalls(); }
  renderer.render(scene, camera);
}

// ---------- hands ----------
const keep = () => { const e = v => clamp(Math.round(v * 2) + 400, 0, 1295).toString(36).padStart(2, '0'); history.replaceState(null, '', location.search + '#' + P.map(p => p.map(e).join('')).join('')); };
const read = h => { const s = h.replace('#', ''); if (!/^[0-9a-z]+$/.test(s) || s.length % 6 || s.length < 36 || s.length > 360) return null; const out = []; for (let i = 0; i < s.length; i += 6) out.push([0, 2, 4].map(k => (parseInt(s.slice(i + k, i + k + 2), 36) - 400) / 2)); return out.every(p => p[1] >= 1 && p[1] <= 60) ? out : null; };
function use(points, called = '') { P = points.map(p => [...p]); picked = Math.min(4, P.length - 1); name = called; for (const r of document.querySelectorAll('input[name=track]')) r.checked = r.value === called; lay(); couple(); tell(); }
function change(save = true) { lay(); couple(); tell(); said(verdict()); if (name) { name = ''; for (const r of document.querySelectorAll('input[name=track]')) r.checked = false; } if (save) keep(); }
const LIMIT = 190, put = (i, x, y, z) => { P[i] = [clamp(x, -LIMIT, LIMIT), clamp(y, i < 2 ? 1.5 : 1.5, 60), clamp(z, -LIMIT, LIMIT)]; };
const onScreen = (x, y, z) => { va.set(x, y, z).project(camera); return [(va.x + 1) / 2 * innerWidth, (1 - va.y) / 2 * innerHeight, va.z]; };
let grip = null; const fingers = new Map(); let pinch = 0;
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); grip = null; return; }
  if (riding) { grip = { kind: 'turn' }; return; }
  const reach = e.pointerType === 'mouse' ? 16 : 28, far = ([x, y]) => Math.hypot(x - e.clientX, y - e.clientY); let best = reach, hit = -1; P.forEach((p, i) => { const d = far(onScreen(...p)); if (d < best) { best = d; hit = i; } });
  const p = P[picked], ring = far(onScreen(p[0], 0, p[2]));
  if (ring < reach + 6 && ring < best) grip = { kind: 'ground' }; else if (hit >= 0) { picked = hit; balls(); const q = P[hit], a = onScreen(...q), b = onScreen(q[0], q[1] + 1, q[2]); grip = { kind: 'height', y0: q[1], from: e.clientY, per: Math.max(.5, a[1] - b[1]) }; } else grip = { kind: 'turn' };
});
const ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitAt = new THREE.Vector3(), ndc = new THREE.Vector2();
canvas.addEventListener('pointermove', e => {
  const was = fingers.get(e.pointerId); if (!was) return; const dx = e.clientX - was[0], dy = e.clientY - was[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); orbit.d = clamp(orbit.d * pinch / Math.max(20, d), 20, 700); pinch = d; return; }
  if (!grip) return;
  if (grip.kind === 'turn') { if (riding && seat) { look.yaw = clamp(look.yaw - dx * .005, -2.4, 2.4); look.pitch = clamp(look.pitch - dy * .004, -1, 1); } else { orbit.yaw -= dx * .006; orbit.pitch = clamp(orbit.pitch + dy * .005, .04, 1.5); } return; }
  const p = P[picked]; if (grip.kind === 'height') put(picked, p[0], grip.y0 + (grip.from - e.clientY) / grip.per, p[2]);
  else { ray.setFromCamera(ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); if (!ray.ray.intersectPlane(flat, hitAt)) return; put(picked, hitAt.x, p[1], hitAt.z); }
  grip.moved = true; change(false);
});
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { fingers.delete(e.pointerId); if (grip?.moved) keep(); if (!fingers.size) grip = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (!(riding && seat)) orbit.d = clamp(orbit.d * Math.exp(e.deltaY * .001), 20, 700); }, { passive: false });
canvas.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const p = P[picked], k = e.key, turn = { q: .08, e: -.08 }[k.toLowerCase()];
  if (turn) { orbit.yaw += turn; return; } if (riding) return;
  if (k === ',' || k === '.') { picked = (picked + (k === '.' ? 1 : P.length - 1)) % P.length; balls(); said(`Ball ${picked + 1} of ${P.length}, ${Math.round(P[picked][1])} m up.`); e.preventDefault(); return; }
  const c = Math.cos(orbit.yaw), s = Math.sin(orbit.yaw), step = { ArrowLeft: [-c, 0, s], ArrowRight: [c, 0, -s], ArrowUp: [-s, 0, -c], ArrowDown: [s, 0, c], PageUp: [0, 1, 0], PageDown: [0, -1, 0] }[k]; if (!step) return;
  e.preventDefault(); put(picked, p[0] + step[0], p[1] + step[1], p[2] + step[2]); change();
});
$('rail').addEventListener('submit', e => e.preventDefault());
$('ride').addEventListener('click', start);
$('seat').addEventListener('click', () => { seat = !seat; $('seat').textContent = seat ? 'Watch from the ground' : 'Ride in the front seat'; view(); }); $('seat').textContent = seat ? 'Watch from the ground' : 'Ride in the front seat';
for (const r of document.querySelectorAll('input[name=track]')) r.addEventListener('change', () => { use(TRACKS[r.value], r.value); view(); fit(); said(verdict()); keep(); });
$('more').addEventListener('click', () => { if (P.length >= 60) return said('Sixty balls is as many as it takes.'); const n = S.length, i = S.findIndex(s => s.at >= picked + .5); P.splice(picked + 1, 0, [...S[i < 0 ? n - 1 : i].p]); picked++; change(); said('A new ball, halfway to the next one. The track has barely moved.'); });
$('less').addEventListener('click', () => { if (P.length <= 6) return said('Six balls is as few as will make a track.'); P.splice(picked, 1); picked = Math.min(picked, P.length - 1); change(); });
addEventListener('hashchange', () => { const p = read(location.hash); if (p) { if (riding) stop(); use(p); view(); fit(); said(verdict()); } });

let last = performance.now();
function frame(t) { requestAnimationFrame(frame); const dt = clamp((t - last) / 1000, 0, .05); last = t; if (riding) roll(dt); if (riding) couple(); draw(); }
{ const p = read(location.hash); if (p) use(p); else use(TRACKS['Out and back'], 'Out and back'); } said(HOWTO); resize();
if (new URLSearchParams(location.search).has('test')) test(); else requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
function test() {
  for (const [k, p] of Object.entries(TRACKS)) {
    const s = curve(p), r = run(s); console.assert(r.stall < 0 && r.most < HARD && r.least > FLOAT && r.side < .6, `${k} gets round, and nobody is hurt`, r.stall, r.most, r.least, r.side); console.assert(r.over === (k === 'With a loop' ? 1 : 0), `${k} goes over the top as often as it should`, r.over);
    console.assert(p.every(q => s.some(v => Math.hypot(v.p[0] - q[0], v.p[1] - q[1], v.p[2] - q[2]) < DS)), 'the track passes through every ball'); console.assert(s.every((v, i) => { const b = s[(i + 1) % s.length]; return Math.hypot(b.p[0] - v.p[0], b.p[1] - v.p[1], b.p[2] - v.p[2]) < DS * 2.1; }), 'and closes on itself');
    console.assert(s.every((v, i) => i <= r.lift || v.v ** 2 / 2 + PULL * v.p[1] <= s[r.lift].v ** 2 / 2 + PULL * s[r.lift].p[1] + 1e-6), 'height and speed together never grow once the chain lets go');
  }
  const ring = []; for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * Math.PI; ring.push([30 * Math.cos(a), 10, 30 * Math.sin(a)]); } const c = curve(ring); console.assert(c.every(v => Math.abs(Math.hypot(...v.k) - 1 / 30) < .0005), 'a circle bends the same all the way round');
  const low = TRACKS['Out and back'].map(p => [...p]); low[7] = [112, 40, 0]; const r = run(curve(low)); console.assert(r.stall > r.lift, 'a second hill higher than the first stops the train', r.stall);
  use(TRACKS['With a loop'], 'With a loop'); keep(); const back = read(location.hash); console.assert(back.length === P.length && back.every((p, i) => p.every((v, k) => Math.abs(v - P[i][k]) <= .25)), 'the address holds the track'); console.assert(read('#zz') === null && read('#' + 'zz'.repeat(30)) === null, 'and nonsense is refused');
  riding = true; gone = 0; clock = 0; let t = 0; while (riding && t < 90) { roll(1 / 60); t += 1 / 60; } console.assert(!riding && Math.abs(t - R.time) < 1.5, 'the ride lasts as long as was said', t, R.time);
  history.replaceState(null, '', location.pathname + location.search); use(TRACKS['Out and back'], 'Out and back'); console.log('SWITCHBACK SELFTEST DONE', $('readout').textContent);
  // a moment of a ride, to look at: index.html?test&watch=20&on=With a loop
  const q = new URLSearchParams(location.search), w = +q.get('watch'); if (q.get('on')) use(TRACKS[q.get('on')], q.get('on')); said(HOWTO); resize(); if (w) { start(); for (let s = 0; s < w; s += 1 / 60) roll(1 / 60); couple(); } draw();
}
