// Rooftops: five letters to carry over the roofs of a town, against a postman who runs by the same rules.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LETTERS, SPEED, at, makeTown, newBody, reached, route, step, think } from './town.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CELLS = 9;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const css = name => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); };

const canvas = $('town'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'goal', 'leap']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const G = css('--g'), I = css('--i'), PIECE = css('--piece'), RIVAL = css('--rival'), SHADE = G.clone().lerp(RIVAL, .38), STREET = G.clone().lerp(RIVAL, .7);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 220); renderer.setClearColor(G); scene.fog = new THREE.Fog(G, 55, 125);
const flat = (color, more) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, ...more }), back = { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 };
const mat = { top: flat(I, back), side: flat(G, back), shade: flat(SHADE, back), glass: flat(I), piece: flat(PIECE), rival: flat(RIVAL), paper: flat(I), street: flat(STREET, back) };
const line = (color, linewidth) => new LineMaterial({ color, linewidth, fog: true }), pen = { rim: line(G, 2), seam: line(G, 1), edge: line(I, 2) };

// ---------- the town, drawn: cream roofs, cobalt walls, one side in shade ----------
let built = null;
function draw(town) {
  built?.traverse(o => o.geometry?.dispose()); if (built) scene.remove(built); built = new THREE.Group(); scene.add(built);
  const quads = { top: [], side: [], shade: [], glass: [] }, lines = { rim: [], seam: [], edge: [] };
  const quad = (to, a, b, c, d) => quads[to].push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const [n, { x0, x1, y0, y1, z0, z1, kind }] of town.boxes.entries()) {
    quad('top', [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
    for (const x of [x0, x1]) quad('shade', [x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]);
    for (const z of [z0, z1]) quad('side', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
    lines.rim.push(x0, y1, z0, x1, y1, z0, x1, y1, z0, x1, y1, z1, x1, y1, z1, x0, y1, z1, x0, y1, z1, x0, y1, z0);
    if (kind === 'plank') { quad('side', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); const long = x1 - x0 > z1 - z0; for (let k = 1; k < 9; k++) { const t = k / 9; if (long) lines.seam.push(x0 + (x1 - x0) * t, y1, z0, x0 + (x1 - x0) * t, y1, z1); else lines.seam.push(x0, y1, z0 + (z1 - z0) * t, x1, y1, z0 + (z1 - z0) * t); } }
    if (kind !== 'roof' && kind !== 'tower') continue;
    for (const x of [x0, x1]) for (const z of [z0, z1]) lines.edge.push(x, y0, z, x, y1, z);
    for (let t = 1.2; t < (n % 2 ? x1 - x0 : z1 - z0) - .4; t += 1.2) if (n % 2) lines.seam.push(x0 + t, y1, z0, x0 + t, y1, z1); else lines.seam.push(x0, y1, z0 + t, x1, y1, z0 + t);      // seams in the lead, so the roof can be seen going by underfoot
    for (let y = y1 - 2.4, f = 0; y > .8; y -= 2.8, f++) for (const s of [-2, 0, 2]) for (let w = 0; w < 4; w++) {
      if ((n * 7 + f * 3 + (s + 2) * 5 + w * 11) % 10 < 3) continue;      // some shutters are closed
      const e = .02, q = .45, h = 1.3, cx = (x0 + x1) / 2 + s, cz = (z0 + z1) / 2 + s;
      if (w < 2) { const z = w ? z1 + e : z0 - e; quad('glass', [cx - q, y, z], [cx + q, y, z], [cx + q, y + h, z], [cx - q, y + h, z]); } else { const x = w > 2 ? x1 + e : x0 - e; quad('glass', [x, y, cz - q], [x, y, cz + q], [x, y + h, cz + q], [x, y + h, cz - q]); }
    }
  }
  for (const k in quads) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(quads[k], 3)); built.add(new THREE.Mesh(g, mat[k])); }
  for (const k in lines) { const l = new LineSegments2(new LineSegmentsGeometry().setPositions(lines[k]), pen[k]); l.frustumCulled = false; built.add(l); }
  built.add(new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), mat.street));
}

// ---------- the runners: a head, a coat, four limbs ----------
function figure(colour) {
  const g = new THREE.Group(), body = new THREE.Group(), part = (geo, m, x, y, z, to = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; }; g.add(body);
  part(new THREE.SphereGeometry(.19, 20, 14), colour, 0, 1.56, .04); part(new THREE.CylinderGeometry(.13, .25, .68, 12), colour, 0, 1.02, 0);
  part(new THREE.BoxGeometry(.34, .36, .12), mat.paper, 0, 1.02, -.26);      // the letter bag
  const limb = (x, y, r, l) => { const j = new THREE.Group(); j.position.set(x, y, 0); part(new THREE.CapsuleGeometry(r, l - 2 * r, 4, 8), colour, 0, -l / 2, 0, j); body.add(j); return j; };
  g.userData = { body, legs: [limb(-.12, .78, .085, .78), limb(.12, .78, .085, .78)], arms: [limb(-.24, 1.3, .06, .6), limb(.24, 1.3, .06, .6)], run: 0 };
  scene.add(g); return g;
}
const me = figure(mat.piece), him = figure(mat.rival);
function pose(f, b, dt) {
  const u = f.userData, v = Math.hypot(b.vx, b.vz), air = !b.ground && !b.climb; f.visible = !(b.down > 0); f.position.set(b.x, b.y, b.z);
  let turn = b.face - f.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); f.rotation.y += turn * Math.min(1, dt * 14);
  u.run += v * dt * 1.9; const s = air ? .9 : Math.sin(u.run) * clamp(v / 6, 0, 1) * .95;
  u.legs[0].rotation.x = s; u.legs[1].rotation.x = -s; u.arms[0].rotation.x = b.climb ? -2.8 : -s * .9; u.arms[1].rotation.x = b.climb ? -2.8 : s * .9;
  u.body.rotation.x = v * .025; u.body.position.y = b.ground ? Math.abs(Math.cos(u.run)) * .05 * clamp(v / 6, 0, 1) : 0;
}
// where each would come down: a ring on whatever is below
const ring = colour => { const m = new THREE.Mesh(new THREE.RingGeometry(.26, .4, 32).rotateX(-Math.PI / 2), flat(colour, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); scene.add(m); return m; }, myRing = ring(PIECE), hisRing = ring(RIVAL);
function under(b) { let y = 0; for (const q of town.boxes) if (b.x > q.x0 && b.x < q.x1 && b.z > q.z0 && b.z < q.z1 && q.y1 <= b.y + .1 && q.y1 > y) y = q.y1; return y + .03; }
// the door the next letter goes to: a flag on the roof, and a line up from it that shows over everything
const door = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.4, 8).translate(0, 1.7, 0), mat.piece), flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .8).translate(.65, 2.9, 0), mat.piece), mat0 = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.6, 48).rotateX(-Math.PI / 2).translate(0, .04, 0), flat(PIECE, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const sky = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 60, 6).translate(0, 33.4, 0), flat(PIECE, { fog: false, depthTest: false })); sky.renderOrder = 5; door.add(pole, flag, mat0, sky); scene.add(door);

// ---------- the round ----------
let town, player, rival, mind, mine, his, clock, going, over, yaw = 0, pitch = .42, looked = -9, now = 0;
const said = t => { if ($('said').textContent !== t) $('said').textContent = t; }, time = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`, key = () => `rooftops-${town.number}`;
const coarse = matchMedia('(pointer: coarse)').matches, HOW = coarse ? 'Left thumb runs, right thumb looks, and Leap leaps.' : 'W A S D or the arrows run, the space bar leaps, drag to look.';
function begin(number = town.number) {
  if (number !== town?.number) { town = makeTown(number); draw(town); if (location.hash !== '#' + number) history.replaceState(null, '', location.search + '#' + number); }
  player = newBody(town); rival = newBody(town); rival.top = SPEED * .8; mind = {}; mine = his = 0; clock = 0; going = over = false; document.body.classList.remove('going');
  const [dx, dz] = heading(player); yaw = player.face = rival.face = Math.atan2(dx, dz); me.rotation.y = him.rotation.y = yaw; for (const [b, s] of [[player, .8], [rival, -.8]]) { b.x -= Math.cos(yaw) * -s; b.z += Math.sin(yaw) * -s; }      // side by side, whichever way they face
  pitch = .42; place(); tell();
  said(`Five letters to five flags, and the postman has the same five. Keep off the street. ${HOW}`);
}
const goalAt = () => { const k = town.stops[Math.min(mine, LETTERS - 1)]; return [at(k % CELLS), town.h[k], at(Math.floor(k / CELLS))]; };
const heading = b => { const [x, , z] = goalAt(); return [x - b.x, z - b.z]; };
function place() { door.position.set(...goalAt()); door.visible = mine < LETTERS; }
function tell() { const best = +store.get(key()), html = `<span>town ${town.number}</span> <span>you ${mine}, postman ${his}</span> <span>${time(clock)}</span> <span>${best ? 'best ' + time(best) : 'no best yet'}</span>`; if (html !== tell.was) $('readout').innerHTML = tell.was = html; }

let actx; const audio = () => { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); };
function blip(from, to, len, vol = .08, wait = 0) { if (!actx) return; const t = actx.currentTime + wait, o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len); }
const SOUND = { jump: () => blip(240, 420, .12), land: () => blip(140, 70, .1, .14), climb: () => blip(190, 260, .1), fell: () => blip(300, 60, .5, .12), back: () => blip(220, 330, .15) };

function tick(dt, want) {                                                // one step of the whole round
  if (!going && !over && (want.x || want.z || want.jump)) { going = true; document.body.classList.add('going'); said(`The tall line stands on the next flag. ${coarse ? 'Hold Leap' : 'Hold the space bar'} for a longer leap.`); }
  step(player, want, dt, town); if (player.event) { SOUND[player.event]?.(); if (player.event === 'fell') said('Down in the street. Back up to the last roof you stood on.'); }
  if (!going) return;
  clock += dt;
  if (his < LETTERS) { step(rival, think(town, rival, town.stops[his], mind), dt, town); if (reached(town, rival, town.stops[his]) && ++his === LETTERS) { said(`The postman is done in ${time(clock)}. Finish your own round, or start again.`); blip(330, 220, .3); } }
  if (reached(town, player, town.stops[mine])) {
    mine++; blip(523, 523, .15); blip(784, 784, .25, .08, .1);
    if (mine === LETTERS) {
      going = false; over = true; document.body.classList.remove('going'); const best = +store.get(key()), record = !best || clock < best; if (record) store.set(key(), clock.toFixed(2));
      said(`${his < LETTERS ? 'You beat the postman' : 'All five delivered, after the postman'}, in ${time(clock)}.${record ? ' That is your best for this town.' : ` Your best here is ${time(best)}.`}`);
    } else { place(); said(`Delivered. ${LETTERS - mine === 1 ? 'One letter' : LETTERS - mine + ' letters'} left; ${mine > his ? 'you are ahead' : mine === his ? 'you are level' : 'the postman is ahead'}.`); }
  }
}

// ---------- hands ----------
const K = {}, drag = {}; let stickX = 0, stickY = 0, leapt = false, leapHeld = false;
const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyQ: 'q', KeyE: 'e', Space: 'j' };
addEventListener('keydown', e => { const k = KEYS[e.code]; if (!k || e.metaKey || e.ctrlKey || e.altKey || (k === 'j' && e.target.closest?.('button, a'))) return; e.preventDefault(); audio(); if (k === 'j' && !e.repeat) leapt = true; K[k] = true; });
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) K[k] = false; });
const drop = () => { for (const k in K) K[k] = false; drag.run = drag.look = null; stickX = stickY = 0; leapHeld = false; }; addEventListener('blur', drop); addEventListener('pageshow', drop);
canvas.addEventListener('pointerdown', e => { audio(); canvas.setPointerCapture(e.pointerId); const p = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (e.pointerType !== 'mouse' && e.clientX < innerWidth / 2) drag.run ??= p; else drag.look ??= p; });
canvas.addEventListener('pointermove', e => {
  if (drag.run?.id === e.pointerId) { const dx = (e.clientX - drag.run.x) / 48, dy = (drag.run.y - e.clientY) / 48, L = Math.max(1, Math.hypot(dx, dy)); stickX = dx / L; stickY = dy / L; }
  if (drag.look?.id === e.pointerId) { yaw -= (e.clientX - drag.look.x) * .006; pitch = clamp(pitch + (e.clientY - drag.look.y) * .005, -.1, 1.2); drag.look.x = e.clientX; drag.look.y = e.clientY; looked = now; }
});
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (drag.run?.id === e.pointerId) { drag.run = null; stickX = stickY = 0; } if (drag.look?.id === e.pointerId) drag.look = null; });
$('leap').addEventListener('pointerdown', e => { e.preventDefault(); audio(); leapt = leapHeld = true; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('leap').addEventListener(ev, () => { leapHeld = false; });
$('leap').addEventListener('click', e => { if (e.detail === 0) leapt = true; });
$('again').addEventListener('click', () => { begin(); canvas.focus({ preventScroll: true }); });
$('next').addEventListener('click', () => { begin(town.number + 1); canvas.focus({ preventScroll: true }); });
const asked = () => { const n = parseInt(location.hash.slice(1), 10); return n > 0 && n < 1e6 ? n : 1; }; addEventListener('hashchange', () => { if (asked() !== town.number) begin(asked()); });
function wish() {
  const x = clamp((K.r ? 1 : 0) - (K.l ? 1 : 0) + stickX, -1, 1), y = clamp((K.f ? 1 : 0) - (K.b ? 1 : 0) + stickY, -1, 1), L = Math.max(1, Math.hypot(x, y)), s = Math.sin(yaw), c = Math.cos(yaw);
  return { x: (s * y - c * x) / L, z: (c * y + s * x) / L, jump: false, hold: !!K.j || leapHeld };
}

// ---------- seeing ----------
const eye = new THREE.Vector3(), v = new THREE.Vector3(); let eyeY = 0;
function look(dt) {
  if (K.q || K.e) { yaw += ((K.q ? 1 : 0) - (K.e ? 1 : 0)) * 2.2 * dt; looked = now; }
  const speed = Math.hypot(player.vx, player.vz);
  if (speed > 2 && now - looked > .9 && !drag.look) { let t = Math.atan2(player.vx, player.vz) - yaw; t = Math.atan2(Math.sin(t), Math.cos(t)); if (Math.abs(t) < 2.4) yaw += t * Math.min(1, dt * 1.3); }      // left alone, the view comes round behind the runner
  eyeY += (player.y - eyeY) * (Math.abs(player.y - eyeY) > 12 ? 1 : Math.min(1, dt * 9));
  const cp = Math.cos(pitch), dir = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp], far = innerWidth < innerHeight ? 8.5 : 7; let d = 1;
  for (; d < far; d += .25) { const x = player.x + dir[0] * d, y = eyeY + 1.5 + dir[1] * d, z = player.z + dir[2] * d; if (town.boxes.some(b => x > b.x0 - .3 && x < b.x1 + .3 && y > b.y0 - .2 && y < b.y1 + .3 && z > b.z0 - .3 && z < b.z1 + .3)) break; }      // never from inside a chimney
  d = Math.max(1, d - .25); look.d = d < (look.d ?? far) ? d : look.d + (d - look.d) * Math.min(1, dt * 4);
  eye.set(player.x + dir[0] * look.d, eyeY + 1.5 + dir[1] * look.d, player.z + dir[2] * look.d); camera.position.copy(eye); camera.lookAt(player.x, eyeY + 1.5, player.z); camera.updateMatrixWorld();
}
function label() {
  const el = $('goal'); el.hidden = over; if (over) return;
  const [x, y, z] = goalAt(), m = Math.round(Math.hypot(x - player.x, z - player.z)); v.set(x, y + 4.4, z).applyMatrix4(camera.matrixWorldInverse); const behind = v.z > 0; v.applyMatrix4(camera.projectionMatrix);
  let sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight; if (behind) { sx = v.x > 0 ? 0 : innerWidth; sy = innerHeight * .5; }
  const w = 52, text = `${m} m`, off = behind || sx < w || sx > innerWidth - w; sx = clamp(sx, w, innerWidth - w); sy = clamp(sy, innerHeight * .24, innerHeight * .62);
  const t = off ? (sx < innerWidth / 2 ? '← ' + text : text + ' →') : text; if (el.textContent !== t) el.textContent = t; el.style.left = sx + 'px'; el.style.top = sy + 'px';
}
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 72 : 58; camera.updateProjectionMatrix(); for (const k in pen) pen[k].resolution.set(innerWidth, innerHeight); }
addEventListener('resize', resize);

const STEP = 1 / 120; let last = performance.now(), owed = 0;
function advance(dt, want) { owed += dt; while (owed >= STEP) { owed -= STEP; want.jump = leapt; leapt = false; tick(STEP, want); } }
function show(dt) {
  pose(me, player, dt); pose(him, rival, dt); myRing.position.set(player.x, under(player), player.z); hisRing.position.set(rival.x, under(rival), rival.z); myRing.visible = me.visible; hisRing.visible = him.visible;
  sky.visible = Math.hypot(door.position.x - player.x, door.position.z - player.z) > 14; flag.rotation.y = Math.sin(now * 1.6) * .35; look(dt); label(); tell(); renderer.render(scene, camera);
}
function frame(t) { requestAnimationFrame(frame); const dt = clamp((t - last) / 1000, 0, .05); last = t; now += dt; advance(dt, wish()); show(dt); }

begin(asked()); eyeY = player.y; resize();
if (new URLSearchParams(location.search).has('test')) test(); else requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
function test() {
  const kept = store.get(key()); let falls = 0;
  for (const n of [1, 2, 3, 40, 999]) { const t = makeTown(n), b = newBody(t), m = {}; let i = 0, s = 0; for (; s < 200 && i < LETTERS; s += STEP) { step(b, think(t, b, t.stops[i], m), STEP, t); if (b.event === 'fell') falls++; if (reached(t, b, t.stops[i])) i++; } console.assert(i === LETTERS, `town ${n} can be run from end to end`); }
  console.assert(falls === 0, 'the postman knows his way');
  console.assert(JSON.stringify(makeTown(7)) === JSON.stringify(makeTown(7)) && JSON.stringify(makeTown(7).stops) !== JSON.stringify(makeTown(8).stops), 'a number is always the same town, and another number another');
  const pad = { boxes: [{ x0: -5, x1: 5, y0: 0, y1: 10, z0: -50, z1: 0, kind: 'roof' }, { x0: -5, x1: 5, y0: 0, y1: 12.6, z0: 3, z1: 9, kind: 'roof' }, { x0: -5, x1: 5, y0: 0, y1: 10, z0: 18, z1: 30, kind: 'roof' }] }, body = (z, y = 10) => ({ ...newBody(town), x: 0, y, z, safe: [0, 10, -3] });
  const run = (b, sec, w) => { const seen = []; for (let s = 0; s < sec; s += STEP) { step(b, w(b, s), STEP, pad); if (b.event) seen.push(b.event); } return seen; }, ahead = { x: 0, z: 1, jump: false, hold: true };
  let b = body(-20), top = 0; run(b, 1, (q, s) => { top = Math.max(top, q.y); return { x: 0, z: 0, jump: s === 0, hold: true }; }); console.assert(Math.abs(top - 10 - 81 / 48) < .06 && b.ground && b.y === 10, 'a full leap goes up by v squared over twice the pull, and comes down', top);
  let low = 0; b = body(-20); run(b, 1, (q, s) => { low = Math.max(low, q.y); return { x: 0, z: 0, jump: s === 0, hold: s < .03 }; }); console.assert(low < top - .4, 'letting go early makes a shorter hop', low);
  b = body(-6); let seen = run(b, 2.2, q => ({ ...ahead, z: q.z > 5 ? 0 : 1, jump: q.ground && q.z > -.2 && q.z < 1 })); console.assert(seen.includes('climb') && b.y === 12.6, 'a ledge in reach is caught and climbed', seen, b.y);
  b = body(-6); seen = run(b, 2.4, () => ahead); console.assert(seen.includes('fell'), 'without a leap there is the street', seen); run(b, 2, () => ({ x: 0, z: 0, jump: false, hold: false })); console.assert(b.ground && b.y === 10 && b.z < 0, 'and then the last roof again', b.y, b.z);
  begin(1); going = true; mine = LETTERS - 1; clock = 12.3; const k = town.stops[mine]; Object.assign(player, { x: at(k % CELLS), y: town.h[k], z: at(Math.floor(k / CELLS)) }); tick(STEP, { x: 0, z: 0, jump: false, hold: false }); console.assert(over && mine === LETTERS && /beat the postman/.test($('said').textContent), 'the fifth letter ends the round', $('said').textContent);
  if (kept === null) { try { localStorage.removeItem(key()); } catch { /* none kept */ } } else store.set(key(), kept);
  begin(1); show(.016); console.log('ROOFTOPS SELFTEST DONE', $('readout').textContent);
  // let the postman's head run the player, to look at: index.html?test&watch=12
  const watch = +new URLSearchParams(location.search).get('watch'), m = {}; for (let s = 0; s < watch; s += STEP) { now += STEP; tick(STEP, think(town, player, town.stops[Math.min(mine, LETTERS - 1)], m)); if (Math.round(s / STEP) % 2) look(STEP * 2); } if (watch) show(.016);
}
