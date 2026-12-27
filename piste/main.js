// Piste: down a mountain through the gates, against a pacer first and then against yourself.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { GATE, HALF, MISS, WIDE, makeMountain, newSkier, slope, step, think, total } from './slope.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const css = name => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); };
const canvas = $('snow'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const G = css('--g'), I = css('--i'), PIECE = css('--piece'), DARK = css('--rival'), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .1, 900); renderer.setClearColor(G); scene.fog = new THREE.Fog(G, 170, 420);
const flat = (color, more) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, ...more }), back = { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 };
const mat = { snow: flat(I, back), soft: flat(I.clone().lerp(G, .1), back), tree: flat(DARK, back), piece: flat(PIECE), dark: flat(DARK), pole: flat(DARK) }, line = (color, linewidth) => new LineMaterial({ color, linewidth, fog: true }), pen = { level: line(G, 1), edge: line(G, 2), tree: line(I, 1), track: line(G, 2), gate: line(PIECE, 3) };

// ---------- the mountain, drawn ----------
let hill, built = null, flags = [];
const HIDE = 260;
function draw() {
  built?.traverse(o => { if (o.geometry && !o.userData.kept) o.geometry.dispose(); }); if (built) scene.remove(built); built = new THREE.Group(); scene.add(built); flags = [];
  const m = hill, C = 2.5, z0 = -40, z1 = m.length + 130, nx = Math.round(WIDE * 2 / C), nz = Math.round((z1 - z0) / C), H = new Float32Array((nx + 1) * (nz + 1)), pos = new Float32Array(H.length * 3);
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) { const x = -WIDE + i * C, z = z0 + j * C; H[k] = m.height(x, z); pos.set([x, H[k], z], k * 3); }
  const at = new THREE.BufferAttribute(pos, 3), piste = [], soft = [], level = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * (nx + 1) + i, q = [k, k + 1, k + nx + 2, k + nx + 1], x = -WIDE + (i + .5) * C, z = z0 + (j + .5) * C, on = Math.abs(x - m.mid(z)) < HALF + .6; (on ? piste : soft).push(q[0], q[1], q[2], q[0], q[2], q[3]);
    for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const lo = Math.min(H[t[0]], H[t[1]], H[t[2]]), hi = Math.max(H[t[0]], H[t[1]], H[t[2]]); for (let l = Math.ceil(lo); l < hi; l++) { if (!on && l % 3) continue; const p = []; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if ((H[a] <= l) !== (H[b] <= l)) { const f = (l - H[a]) / (H[b] - H[a]); p.push(pos[a * 3] + (pos[b * 3] - pos[a * 3]) * f, l + .03, pos[a * 3 + 2] + (pos[b * 3 + 2] - pos[a * 3 + 2]) * f); } } if (p.length === 6) level.push(...p); } }      // a line at every metre of fall on the piste, at every third off it
  }
  // cut into lengths, so what is behind or far below is not drawn
  for (const [list, how] of [[piste, mat.snow], [soft, mat.soft]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', at); g.setIndex(list); const o = new THREE.Mesh(g, how); o.frustumCulled = false; built.add(o); }
  const rule = (seg, p) => { const o = new LineSegments2(new LineSegmentsGeometry().setPositions(seg), p); o.frustumCulled = false; built.add(o); return o; }; for (let a = 0; a < level.length; a += 36000) rule(level.slice(a, a + 36000), pen.level).frustumCulled = true;
  const rim = []; for (const s of [-1, 1]) for (let z = -20; z < m.length + 20; z += 6) { const x = m.mid(z) + s * (HALF + .5), y = m.height(x, z); rim.push(x, y, z, x, y + 1.1, z); } rule(rim, pen.edge);      // sticks along both edges
  const seg = [], cone = new THREE.ConeGeometry(1, 1, 7), all = new THREE.InstancedMesh(cone, mat.tree, m.trees.length * 2), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(); all.frustumCulled = false;
  m.trees.forEach((t, i) => { for (const [k, y, h, r] of [[0, .12, .62, 1], [1, .45, .55, .72]]) { all.setMatrixAt(i * 2 + k, M.compose(V.set(t.x, t.y + t.tall * (y + h / 2), t.z), Q, S.set(t.r * r, t.tall * h, t.r * r))); for (let a = 0; a < 7; a++) { const u = a / 7 * 6.2832, w = (a + 1) / 7 * 6.2832, rr = t.r * r * 1.01, by = t.y + t.tall * y; seg.push(t.x + Math.sin(u) * rr, by, t.z + Math.cos(u) * rr, t.x + Math.sin(w) * rr, by, t.z + Math.cos(w) * rr); } } }); built.add(all); rule(seg, pen.tree);
  const pole = new THREE.CylinderGeometry(.045, .045, 2.2, 6).translate(0, 1.1, 0), sheet = new THREE.PlaneGeometry(1.1, .8);
  for (const g of m.gates) { const o = new THREE.Group(); for (const s of [-1, 1]) { const x = g.x + s * GATE, y = m.height(x, g.z), p = new THREE.Mesh(pole, mat.pole), f = new THREE.Mesh(sheet, mat.piece); p.position.set(x, y, g.z); f.position.set(x + s * .6, y + 1.7, g.z); o.add(p, f); } built.add(o); flags.push(o); }
  { const z = m.length, x = m.mid(z), y = m.height(x, z), cloth = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 1.6), mat.piece); cloth.position.set(x, y + 6.2, z); built.add(cloth); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 7.4, 8), mat.pole); p.position.set(x + s * HALF, m.height(x + s * HALF, z) + 3.5, z); built.add(p); } }
}
const mark = new LineSegments2(new LineSegmentsGeometry().setPositions([0, 0, 0, 0, 0, 1]), pen.gate); mark.frustumCulled = false; scene.add(mark);      // the next gate has a line drawn between its poles
function next(k) { const g = hill.gates[k]; mark.visible = !!g; if (!g) return; const seg = []; for (let i = 0; i < 12; i++) { const a = g.x - GATE + i / 12 * 2 * GATE, b = a + GATE / 6; seg.push(a, hill.height(a, g.z) + .06, g.z, b, hill.height(b, g.z) + .06, g.z); } mark.geometry.dispose(); mark.geometry = new LineSegmentsGeometry().setPositions(seg); }

// ---------- the skiers ----------
function figure(m) {
  const g = new THREE.Group(), lean = new THREE.Group(), top = new THREE.Group(), part = (geo, how, x, y, z, to) => { const o = new THREE.Mesh(geo, how); o.position.set(x, y, z); to.add(o); return o; }; g.add(lean); lean.add(top); top.position.y = .62;
  part(new THREE.SphereGeometry(.18, 18, 12), m, 0, .92, .06, top); part(new THREE.CylinderGeometry(.2, .16, .6, 12), m, 0, .42, 0, top);
  for (const s of [-1, 1]) { part(new THREE.CapsuleGeometry(.09, .5, 4, 8), m, s * .15, .36, 0, lean); part(new THREE.BoxGeometry(.1, .04, 1.75), m, s * .16, .03, .1, lean); const arm = part(new THREE.CapsuleGeometry(.055, .42, 4, 8), m, s * .3, .5, .16, top); arm.rotation.set(-.9, 0, s * .4); const stick = part(new THREE.CylinderGeometry(.015, .015, 1.15, 5), m, s * .42, .12, -.05, top); stick.rotation.x = .75; }
  g.userData = { lean, top }; scene.add(g); return g;
}
const me = figure(mat.piece), him = figure(mat.dark), up = new THREE.Vector3(), fwd = new THREE.Vector3(), side = new THREE.Vector3(), B = new THREE.Matrix4();
function pose(f, b, tuck) {
  const [sx, sz] = slope(hill, b.x, b.z); up.set(-sx, 1, -sz).normalize(); if (b.air) up.lerp(side.set(0, 1, 0), .5).normalize(); fwd.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); side.crossVectors(up, fwd).normalize(); fwd.crossVectors(side, up); B.makeBasis(side, up, fwd); f.quaternion.setFromRotationMatrix(B); f.position.set(b.x, b.y, b.z);
  const u = f.userData, fell = b.down > 0; u.lean.rotation.z = fell ? 1.45 : -b.lean * .75; u.crouch = (u.crouch ?? 0) + ((tuck ? 1 : 0) - (u.crouch ?? 0)) * .15; u.top.rotation.x = .25 + u.crouch * .85; u.top.position.y = .62 - u.crouch * .14;
}
// two lines pressed into the snow behind
const wake = [], tracks = new LineSegments2(new LineSegmentsGeometry(), pen.track); tracks.frustumCulled = false; scene.add(tracks);
function press(b) { if (b.air || b.down > 0) { wake.push(null); return; } const c = Math.cos(b.yaw) * .16, s = Math.sin(b.yaw) * .16; wake.push([b.x + c, hill.height(b.x + c, b.z - s) + .04, b.z - s, b.x - c, hill.height(b.x - c, b.z + s) + .04, b.z + s]); if (wake.length > 260) wake.shift(); const seg = []; for (let i = 1; i < wake.length; i++) { const a = wake[i - 1], q = wake[i]; if (a && q) seg.push(a[0], a[1], a[2], q[0], q[1], q[2], a[3], a[4], a[5], q[3], q[4], q[5]); } if (!seg.length) return; tracks.geometry.dispose(); tracks.geometry = new LineSegmentsGeometry().setPositions(seg); }

// ---------- the run ----------
let b, pacer, ghost, trace, going, tucked = false, held = 0, best = 0;
const said = t => { if ($('said').textContent !== t) $('said').textContent = t; }, time = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`, key = () => `piste-${hill.number}`, coarse = matchMedia('(pointer: coarse)').matches;
function begin(number = hill.number) {
  if (number !== hill?.number) { hill = makeMountain(number); draw(); if (location.hash !== '#' + number && (location.hash || number > 1)) history.replaceState(null, '', location.search + '#' + number); }
  b = newSkier(hill); pacer = newSkier(hill); pacer.x = 1.6; ghost = null; trace = []; wake.length = 0; tracks.visible = false; going = false; held = 0; document.body.classList.remove('going'); try { const k = JSON.parse(store.get(key())); if (k?.time > 0) { best = k.time; if (Array.isArray(k.way) && k.way.length > 20) ghost = k; } else best = 0; } catch { best = 0; }
  next(0); snap = true; tell(); said(`${ghost ? 'The dark skier is your own best run.' : 'The dark skier sets the pace.'} ${coarse ? 'Hold the left or right half of the snow to steer, let go to tuck, hold both to brake.' : 'Left and right steer, up tucks for speed, down brakes.'} Any of them sets you off.`);
}
function tell() { const html = `<span>${Math.round(Math.hypot(b.vx, b.vz) * 3.6 * (going || b.done ? 1 : 0))} km/h</span> <span>${time(total(b))}</span> <span>${b.missed ? `${b.missed} missed, ${b.missed * MISS} s added` : `gate ${Math.min(b.gate + 1, hill.gates.length)} of ${hill.gates.length}`}</span> <span>${best ? 'best ' + time(best) : 'no best yet'}</span>`; if (html !== tell.was) $('readout').innerHTML = tell.was = html; }
function rival() {                                                       // your best run played back, or the pacer
  if (!ghost) return pacer; const i = b.clock * 10, a = Math.min(ghost.way.length - 1, Math.floor(i)), p = ghost.way[a], q = ghost.way[Math.min(ghost.way.length - 1, a + 1)], f = clamp(i - a, 0, 1), x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f; return { x, z, y: Math.max(hill.height(x, z), p[2] + (q[2] - p[2]) * f), yaw: p[3] + (q[3] - p[3]) * f, lean: 0, air: false, down: 0 };
}
function tick(dt, want) {
  if (!going && !b.done) { if (!(want.turn || want.tuck || want.brake)) return; going = true; document.body.classList.add('going'); said('Between the flags. A gate missed costs three seconds.'); }
  tucked = want.tuck && !b.air && !b.done; const e = step(b, want, dt, hill); if (!ghost) step(pacer, think(pacer, hill, .75), dt, hill);
  if (!b.done && Math.floor(b.clock * 10) >= trace.length) trace.push([b.x, b.z, b.y, b.yaw].map(v => Math.round(v * 100) / 100)); if (!e) return; if (SOUND[e]) SOUND[e]();
  if (e === 'gate' || e === 'miss') { next(b.gate); if (e === 'miss') said('Missed it: three seconds. On to the next.'); } else if (e === 'tree') said('A tree. Up you get.'); else if (e === 'fall') said('Down. Land with your skis pointing the way you are going.'); else if (e === 'finish') end();
}
function end() {
  const t = total(b), record = !best || t < best, was = best; document.body.classList.remove('going'); going = false; if (record) { store.set(key(), JSON.stringify({ time: Math.round(t * 100) / 100, way: trace })); best = t; } const ahead = !ghost && !pacer.done;
  said(`Down in ${time(t)}${b.missed ? `, with ${b.missed === 1 ? 'one gate' : b.missed + ' gates'} missed` : ', every gate made'}.${ghost ? '' : ahead ? ' You beat the pacer.' : ' The pacer was quicker.'}${record ? (was ? ` That is ${(was - t).toFixed(1)} seconds off your best.` : ' Next time you race this run.') : ` Your best here is ${time(best)}.`}`); tell();
}

// ---------- sound: the snow under the edges ----------
let actx, hiss; const audio = () => { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); if (hiss) return; const n = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.Q.value = .5; g.gain.value = 0; s.connect(f).connect(g).connect(actx.destination); s.start(); hiss = { f, g }; };
function scrape() { if (!hiss) return; const t = actx.currentTime, v = Math.hypot(b.vx, b.vz), on = (going || b.done) && !b.air && !(b.down > 0); hiss.f.frequency.setTargetAtTime(500 + v * 70 + Math.abs(b.lean) * 900, t, .05); hiss.g.gain.setTargetAtTime(on ? clamp(v / 30, 0, 1) * (.02 + Math.abs(b.lean) * .07) : 0, t, .06); }
function blip(a, z, len, vol, wait = 0) { if (!actx) return; const t = actx.currentTime + wait, o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(z, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len); }
const SOUND = { gate: () => blip(660, 700, .08, .05), miss: () => blip(200, 140, .25, .08), land: () => blip(120, 60, .14, .14), tree: () => blip(180, 50, .4, .16), fall: () => blip(160, 50, .4, .14), finish: () => { blip(523, 523, .15, .07); blip(659, 659, .15, .07, .13); blip(784, 784, .3, .07, .26); } };

// ---------- hands ----------
const K = {}, fingers = new Map(), KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
addEventListener('keydown', e => { const k = KEYS[e.code]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); audio(); K[k] = true; }); addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) K[k] = false; });
const drop = () => { for (const k in K) K[k] = false; fingers.clear(); }; addEventListener('blur', drop); addEventListener('pageshow', drop);
canvas.addEventListener('pointerdown', e => { audio(); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, e.clientX < innerWidth / 2 ? 'l' : 'r'); }); for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => fingers.delete(e.pointerId));
function wish(dt) {                                                      // seen from behind, +x is on the left
  const f = [...fingers.values()], l = K.l || f.includes('l'), r = K.r || f.includes('r'), both = f.includes('l') && f.includes('r'); held = l || r ? 0 : held + dt; return { turn: both ? 0 : (l ? 1 : 0) - (r ? 1 : 0), tuck: !!K.u || (coarse && going && held > .35), brake: !!K.d || both };
}
$('again').addEventListener('click', () => { begin(); canvas.focus({ preventScroll: true }); }); $('next').addEventListener('click', () => { begin(hill.number + 1); canvas.focus({ preventScroll: true }); });
const asked = () => { const n = parseInt(location.hash.slice(1), 10); return n > 0 && n < 1e6 ? n : 1; }; addEventListener('hashchange', () => { if (asked() !== hill.number) begin(asked()); });

// ---------- seeing ----------
const eye = new THREE.Vector3(), gaze = new THREE.Vector3(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(); let snap = true;
function look(dt) {
  const v = Math.hypot(b.vx, b.vz), way = v > 2 ? Math.atan2(b.vx, b.vz) : b.yaw, far = innerWidth < innerHeight ? 8.5 : 7, s = Math.sin(way), c = Math.cos(way); a1.set(b.x - s * far, 0, b.z - c * far); a1.y = Math.max(b.y + 3.6, hill.height(a1.x, a1.z) + 1.4); a2.set(b.x + s * 9, 0, b.z + c * 9); a2.y = Math.min(b.y, hill.height(a2.x, a2.z)) + 1.1;
  const f = snap ? 1 : 1 - Math.exp(-dt * 9), g = snap ? 1 : 1 - Math.exp(-dt * 7); snap = false; eye.x += (a1.x - eye.x) * f; eye.z = a1.z; eye.y += (a1.y - eye.y) * f; gaze.lerp(a2, g); gaze.z = a2.z; camera.position.copy(eye); camera.lookAt(gaze); camera.updateMatrixWorld();
}
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 78 : 60; camera.updateProjectionMatrix(); for (const k in pen) pen[k].resolution.set(innerWidth, innerHeight); } addEventListener('resize', resize);
let pressed = 0;
function show(dt) { const r = rival(); pose(me, b, tucked); pose(him, r, false); him.visible = Math.hypot(r.x - b.x, r.z - b.z) > .9 && !(r.z < b.z && b.z - r.z < 9 && Math.abs(r.x - b.x) < 2.2 && going);      // never standing between you and the way you look
  if ((pressed += dt) > .05 && (going || b.done)) { pressed = 0; press(b); tracks.visible = wake.length > 2; } for (const [i, o] of flags.entries()) { const z = hill.gates[i].z - b.z; o.visible = z > -14 && z < HIDE; } look(dt); tell(); scrape(); renderer.render(scene, camera); }
let last = performance.now(), owed = 0; const STEP = 1 / 120;
function frame(t) { requestAnimationFrame(frame); const dt = clamp((t - last) / 1000, 0, .05), w = wish(dt); last = t; owed += dt; while (owed >= STEP) { owed -= STEP; tick(STEP, w); } show(dt); }
begin(asked()); resize(); if (new URLSearchParams(location.search).has('test')) test(); else requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
function test() {
  const q = new URLSearchParams(location.search), kept = store.get('piste-1');
  for (const n of [1, 2, 9, 500]) { const m = makeMountain(n), s = newSkier(m); let t = 0, top = 0; while (!s.done && t < 150) { step(s, think(s, m, .75), STEP, m); t += STEP; top = Math.max(top, Math.hypot(s.vx, s.vz)); } console.assert(s.done && s.missed === 0 && top * 3.6 < 130, `every gate on mountain ${n} can be made`, s.missed, t, top); console.assert(m.trees.every(o => Math.abs(o.x - m.mid(o.z)) > HALF + 3) && m.gates.every((g, i) => Math.abs(g.x - m.mid(g.z)) < HALF - 3 && (!i || g.z - m.gates[i - 1].z > 25)), 'the piste is clear and the gates are spaced'); }
  const m = makeMountain(3), go = (want, sec) => { const s = newSkier(m); for (let t = 0; t < sec; t += STEP) step(s, want, STEP, m); return s; }; console.assert(go({ turn: 0, tuck: true }, 9).z > go({ turn: 0 }, 9).z + 1 && go({ turn: 0 }, 5).z > go({ turn: 0, brake: true }, 5).z + 5, 'a tuck is faster than standing, and standing than braking'); console.assert(go({ turn: 1 }, 1.5).x > .5 && go({ turn: -1 }, 1.5).x < -.5, 'left and right');
  console.assert(makeMountain(8).height(3, 400) === makeMountain(8).height(3, 400) && makeMountain(8).height(3, 400) !== makeMountain(7).height(3, 400), 'a number is always the same mountain');
  { const s = newSkier(m), g = m.gates[0]; Object.assign(s, { x: g.x + GATE + 2, z: g.z - .05, vz: 10, vx: 0 }); s.y = m.height(s.x, s.z); let w; for (let i = 0; i < 4 && !w; i++) w = step(s, { turn: 0 }, STEP, m); console.assert(w === 'miss' && Math.abs(total(s) - s.clock - MISS) < 1e-9, 'a gate gone round costs three seconds', w); const t = m.trees[40], z = newSkier(m); Object.assign(z, { x: t.x, z: t.z - 1, vz: 15 }); z.y = m.height(z.x, z.z); for (w = null; !w || w === 'air';) w = step(z, { turn: 0 }, STEP, m); console.assert(w === 'tree' || z.gate > 0, 'a tree stops you', w); }
  try { localStorage.removeItem('piste-1'); } catch { /* none */ } begin(1); while (!b.done) tick(STEP, think(b, hill, 1)); const way = JSON.parse(store.get('piste-1')); console.assert(way?.way.length > 300 && /beat the pacer/.test($('said').textContent), 'a finished run is kept, to race against', $('said').textContent); begin(1); console.assert(ghost && /own best/.test($('said').textContent), 'and is there next time'); if (kept === null) { try { localStorage.removeItem('piste-1'); } catch { /* none */ } } else store.set('piste-1', kept);
  hill = null; begin(+q.get('hill') || 1); console.log('PISTE SELFTEST DONE', $('readout').textContent);
  const w = +q.get('watch'); for (let s = 0; s < w; s += STEP) { tick(STEP, think(b, hill, .95)); if (Math.round(s / STEP) % 6 === 0) { press(b); look(.05); } } tracks.visible = w > 0; show(.016);      // to look at: index.html?test&watch=20
}
