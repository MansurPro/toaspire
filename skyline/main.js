// Sixteen Storeys: a step sequencer played by building towers. Height is pitch; three rows of street tiles are drums.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STEPS = 16, TOP = 8;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DRUMS = ['Hat', 'Snare', 'Kick'];
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74];                     // A minor pentatonic from A3: one note per storey
const NAMES = ['A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5'];

// ---------- the pattern, and its life in the address bar ----------
export const pattern = { heights: Array(STEPS).fill(0), drums: DRUMS.map(() => Array(STEPS).fill(false)), tempo: 104 };
export function encode(p) {
  return `h=${p.heights.join('')}&d=${p.drums.map(r => parseInt(r.map(Number).join(''), 2).toString(16).padStart(4, '0')).join('')}&t=${p.tempo}`;
}
export function decode(str, p) {
  const q = new URLSearchParams(str.replace(/^#/, '')), h = q.get('h') || '', d = q.get('d') || '', t = +q.get('t');
  if (!/^[0-8]{16}$/.test(h) || !/^[0-9a-f]{12}$/.test(d)) return false;           // anything malformed is ignored whole
  p.heights = [...h].map(Number);
  p.drums = [0, 1, 2].map(r => [...parseInt(d.slice(r * 4, r * 4 + 4), 16).toString(2).padStart(16, '0')].map(c => c === '1'));
  if (t >= 60 && t <= 160) p.tempo = Math.round(t);
  return true;
}
function starter() {
  pattern.heights = [1, 0, 4, 0, 5, 0, 4, 3, 1, 0, 6, 0, 5, 4, 0, 3];
  pattern.drums = DRUMS.map((_, r) => Array.from({ length: STEPS }, (_, s) => r === 0 ? s % 2 === 0 : r === 1 ? s % 8 === 4 : s % 4 === 0));
}
if (!decode(location.hash, pattern)) starter();
let saveT = 0;
const changed = () => { clearTimeout(saveT); saveT = setTimeout(() => history.replaceState(null, '', '#' + encode(pattern)), 250); };

// ---------- drawing: cream line on cobalt faces ----------
const canvas = $('street');
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200);
const INK = css('--i'), GROUND = css('--g');
const line = new LineMaterial({ color: INK, linewidth: 2 }), cut = new LineMaterial({ color: GROUND, linewidth: 2 });   // one rule weight; `cut` draws storeys on a lit tower
const face = new THREE.MeshBasicMaterial({ color: GROUND, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
const lit = new THREE.MeshBasicMaterial({ color: INK, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
const drawn = (pos, mat) => { const g = new LineSegmentsGeometry(); g.setPositions(pos); return new LineSegments2(g, mat); };

const PITCH = 1.25, W = .92, STOREY = .52, X0 = -(STEPS - 1) * PITCH / 2, ROWZ = [1.7, 2.85, 4.0];
const unit = new THREE.BoxGeometry(W, 1, W).translate(0, .5, 0), tileGeo = new THREE.BoxGeometry(W, .03, W).translate(0, .015, 0);
const street = new THREE.Group(); scene.add(street);
const towers = [], tiles = [], bodies = [];
function outline(h) {                                // a box of height h plus one ring per storey
  const a = W / 2, pos = [];
  const ring = y => pos.push(-a, y, -a, a, y, -a, a, y, -a, a, y, a, a, y, a, -a, y, a, -a, y, a, -a, y, -a);
  ring(0); for (let s = 1; s <= h; s++) ring(s * STOREY);
  if (h) for (const [x, z] of [[-a, -a], [a, -a], [a, a], [-a, a]]) pos.push(x, 0, z, x, h * STOREY, z);
  return pos;
}
for (let s = 0; s < STEPS; s++) {
  const g = new THREE.Group(); g.position.set(X0 + s * PITCH, 0, 0); street.add(g);
  const body = new THREE.Mesh(unit, face), roof = new THREE.Mesh(tileGeo, lit);
  body.userData = roof.userData = { step: s, row: -1 };
  g.add(body, roof); bodies.push(body, roof);
  towers.push({ g, body, roof, lines: null, kick: 0, vel: 0 });
  DRUMS.forEach((_, r) => {
    const t = new THREE.Mesh(tileGeo, face); t.position.set(X0 + s * PITCH, 0, ROWZ[r]); t.userData = { step: s, row: r };
    const a = W / 2; t.add(drawn([-a, .031, -a, a, .031, -a, a, .031, -a, a, .031, a, a, .031, a, -a, .031, a, -a, .031, a, -a, .031, -a], line));
    street.add(t); tiles.push(t);
  });
}
function redraw(s) {
  const t = towers[s], h = pattern.heights[s];
  if (t.lines) { t.g.remove(t.lines); t.lines.geometry.dispose(); }
  t.lines = drawn(outline(h), line); t.g.add(t.lines);
  t.body.scale.y = Math.max(.001, h * STOREY); t.body.visible = h > 0;
  t.roof.position.y = h * STOREY - .015; t.roof.visible = h > 0;
}
function redrawAll() {
  for (let s = 0; s < STEPS; s++) redraw(s);
  for (const t of tiles) t.material = pattern.drums[t.userData.row][t.userData.step] ? lit : face;
}
// the sweeping frame and the keyboard cursor
const frameAt = new THREE.Group(), cursorAt = new THREE.Group(); street.add(frameAt, cursorAt);
{
  const a = PITCH / 2, z0 = -W / 2 - .25, z1 = ROWZ[2] + W / 2 + .25, y = .02;
  const band = new THREE.Shape([[-a, z0], [a, z0], [a, z1], [-a, z1]].map(([x, z]) => new THREE.Vector2(x, -z))), b = .1;
  band.holes.push(new THREE.Path([[-a + b, z0 + b], [-a + b, z1 - b], [a - b, z1 - b], [a - b, z0 + b]].map(([x, z]) => new THREE.Vector2(x, -z))));
  const bandMesh = new THREE.Mesh(new THREE.ShapeGeometry(band).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide })); bandMesh.position.y = y;
  frameAt.add(bandMesh);                                                  // the sweeping frame: a flat band, like the sand plate's
  const c = W / 2 + .12; cursorAt.add(drawn([-c, y, -c, -c + .3, y, -c, -c, y, -c, -c, y, -c + .3, c, y, -c, c - .3, y, -c, c, y, -c, c, y, -c + .3, -c, y, c, -c + .3, y, c, -c, y, c, -c, y, c - .3, c, y, c, c - .3, y, c, c, y, c, c, y, c - .3], line));
  frameAt.visible = cursorAt.visible = false;
}
// row and beat labels live in HTML, pinned to points on the street
const labels = [...DRUMS.map((n, r) => ({ text: n, at: new THREE.Vector3(X0 - PITCH * .9, 0, ROWZ[r]), side: 'end' })),
  { text: 'Tune', at: new THREE.Vector3(X0 - PITCH * .9, 0, 0), side: 'end' },
  ...[0, 4, 8, 12].map(s => ({ text: String(s + 1), at: new THREE.Vector3(X0 + s * PITCH, 0, ROWZ[2] + 1.05), side: 'mid' }))];
for (const l of labels) { l.el = document.createElement('li'); l.el.textContent = l.text; $('labels').append(l.el); }

let VW = 1, VH = 1;
function resize() {
  VW = innerWidth; VH = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(VW, VH, false);
  line.resolution.set(VW, VH); cut.resolution.set(VW, VH);
  const aspect = VW / VH, wide = aspect > 1, halfW = Math.max(VH < 560 && wide ? 23 : wide ? 14.5 : 7, 7.8 * aspect), halfH = halfW / aspect;
  camera.left = -halfW; camera.right = halfW; camera.top = halfH; camera.bottom = -halfH;
  const yaw = wide ? -.5 : -1.15, pitch = .6;                         // the street climbs to the right, clear of the title; phones look more along it so sixteen steps fit
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * 60, Math.sin(pitch) * 60, Math.cos(yaw) * Math.cos(pitch) * 60);
  camera.lookAt(0, 1.2, 1.6);
  camera.setViewOffset(VW, VH, wide ? -.03 * VW : 0, VH < 560 && wide ? .19 * VH : wide ? .07 * VH : .1 * VH, VW, VH);       // lift the street off the control rail
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const v = new THREE.Vector3();
  for (const l of labels) {
    v.copy(l.at).project(camera);
    l.el.textContent = wide || l.side === 'mid' ? l.text : l.text[0];          // phones show initials, which are also the keys: H, S, K
    l.el.style.transform = `translate(${(v.x + 1) / 2 * VW}px, ${(1 - v.y) / 2 * VH}px) translate(${l.side === 'end' ? '-100%' : '-50%'}, -50%)`;
  }
}
addEventListener('resize', resize); resize(); redrawAll();
const hint = () => $('said').textContent = !(pattern.heights.some(Boolean) || pattern.drums.some(r => r.some(Boolean))) ? 'Empty street. Tap a plot to raise a tower.'
  : matchMedia('(pointer: fine) and (min-width: 761px)').matches ? 'Keys: arrows pick and resize a tower, H S K lay drums, space plays.' : 'Drag a tower taller or shorter. Tap a tile for a drum.';
hint();

// ---------- sound: everything is an oscillator or a burst of noise ----------
let actx, noise, master;
function unlock() {
  if (actx) { actx.resume(); return; }
  actx = new AudioContext(); master = actx.createGain(); master.gain.value = .8; master.connect(actx.destination);
  noise = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const mtof = m => 440 * 2 ** ((m - 69) / 12);
function tone(freq, t, dur, type, vol, cut) {
  const o = actx.createOscillator(), g = actx.createGain(), f = actx.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(freq, t); f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(200, cut * .25), t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
  return o;
}
function burst(t, dur, vol, hp) {
  const n = actx.createBufferSource(), g = actx.createGain(), f = actx.createBiquadFilter();
  n.buffer = noise; f.type = 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  n.connect(f).connect(g).connect(master); n.start(t, Math.random() * .5, dur + .02);
}
function sound(step, t) {
  const h = pattern.heights[step];
  if (h) { tone(mtof(SCALE[h - 1]), t, .32, 'sawtooth', .16, 2600); tone(mtof(SCALE[h - 1] - 12), t, .32, 'triangle', .12, 900); }
  if (pattern.drums[0][step]) burst(t, .04, .12, 7000);
  if (pattern.drums[1][step]) { burst(t, .16, .3, 1500); tone(190, t, .1, 'triangle', .12, 1200); }
  if (pattern.drums[2][step]) tone(150, t, .26, 'sine', .7, 900).frequency.exponentialRampToValueAtTime(42, t + .16);
}
function preview(step) { if (actx && !playing && pattern.heights[step]) sound(step, actx.currentTime + .01); }

// the scheduler runs a little ahead of the audio clock; `due` lets the drawing catch each step as it sounds
let playing = false, nextT = 0, nextStep = 0, due = [], now = -1;
function schedule() {
  if (!playing) return;
  if (nextT < actx.currentTime - .25) nextT = actx.currentTime + .05;      // came back from a hidden tab: do not replay the gap
  while (nextT < actx.currentTime + .12) {
    sound(nextStep, nextT); due.push([nextStep, nextT]);
    nextT += 60 / pattern.tempo / 4; nextStep = (nextStep + 1) % STEPS;
  }
}
function setPlaying(on) {
  unlock(); playing = on;
  if (on) { nextStep = 0; nextT = actx.currentTime + .06; due = []; } else { now = -1; frameAt.visible = false; $('readout').textContent = 'Stopped'; }
  $('play').textContent = on ? 'Stop' : 'Play';
}

// ---------- hands on the street ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null, cursor = 0;
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), groundHit = new THREE.Vector3();
// What is under the pointer: the visible tower if one is drawn there, otherwise the plot or tile whose ground cell it is.
export function cellAt(x, z) {
  const step = Math.round((x - X0) / PITCH);
  if (step < 0 || step >= STEPS) return null;
  if (Math.abs(z) <= PITCH / 2) return { step, row: -1 };
  const row = ROWZ.findIndex(r => Math.abs(z - r) <= (ROWZ[1] - ROWZ[0]) / 2);
  return row < 0 ? null : { step, row };
}
const pick = e => {
  ndc.set(e.clientX / VW * 2 - 1, -(e.clientY / VH) * 2 + 1); ray.setFromCamera(ndc, camera);
  const tower = ray.intersectObjects(bodies).find(h => pattern.heights[h.object.userData.step] > 0);
  if (tower) return tower.object.userData;
  return ray.ray.intersectPlane(groundPlane, groundHit) ? cellAt(groundHit.x, groundHit.z) : null;
};
function setHeight(s, h) { h = clamp(Math.round(h), 0, TOP); if (h !== pattern.heights[s]) { pattern.heights[s] = h; redraw(s); towers[s].vel = 3; changed(); preview(s); } }
function setDrum(r, s, on) { if (pattern.drums[r][s] !== on) { pattern.drums[r][s] = on; tiles[s * 3 + r].material = on ? lit : face; changed(); if (on && actx && !playing) { const h = pattern.heights[s]; pattern.heights[s] = 0; sound(s, actx.currentTime + .01); pattern.heights[s] = h; } } }
canvas.addEventListener('pointerdown', e => {
  const u = pick(e); if (!u) return;
  unlock(); canvas.setPointerCapture(e.pointerId); cursor = u.step; cursorAt.visible = false;
  if (u.row < 0) drag = { step: u.step, y: e.clientY, from: pattern.heights[u.step], moved: false };
  else { drag = { row: u.row, on: !pattern.drums[u.row][u.step] }; setDrum(u.row, u.step, drag.on); }
});
canvas.addEventListener('pointermove', e => {
  if (!drag) return;
  if (drag.row === undefined) { const dy = drag.y - e.clientY; if (Math.abs(dy) > 6) drag.moved = true; if (drag.moved) setHeight(drag.step, drag.from + dy / 26); }
  else { const u = pick(e); if (u && u.row === drag.row) setDrum(u.row, u.step, drag.on); }       // sweep along a row to paint it
});
const release = () => { if (drag && drag.row === undefined && !drag.moved) setHeight(drag.step, drag.from ? 0 : 3); drag = null; };   // a plain tap knocks a tower down or puts one up
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
canvas.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), row = { h: 0, s: 1, k: 2 }[k];
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') cursor = (cursor + (e.key === 'ArrowRight' ? 1 : STEPS - 1)) % STEPS;
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') setHeight(cursor, pattern.heights[cursor] + (e.key === 'ArrowUp' ? 1 : -1));
  else if (row !== undefined) setDrum(row, cursor, !pattern.drums[row][cursor]);
  else if (e.key === ' ') setPlaying(!playing);
  else return;
  e.preventDefault(); unlock(); cursorAt.visible = true; cursorAt.position.x = X0 + cursor * PITCH;
  const h = pattern.heights[cursor];
  $('said').textContent = `Step ${cursor + 1}: ${h ? NAMES[h - 1] : 'no tower'}${DRUMS.filter((_, r) => pattern.drums[r][cursor]).map(d => ', ' + d.toLowerCase()).join('')}`;
});
canvas.addEventListener('focus', () => { if (canvas.matches(':focus-visible')) { cursorAt.visible = true; cursorAt.position.x = X0 + cursor * PITCH; } });
canvas.addEventListener('blur', () => cursorAt.visible = false);

$('play').addEventListener('click', () => setPlaying(!playing));
$('tempo').value = pattern.tempo; $('bpm').textContent = pattern.tempo;
$('tempo').addEventListener('input', e => { pattern.tempo = +e.target.value; $('bpm').textContent = pattern.tempo; changed(); });
$('clear').addEventListener('click', () => { pattern.heights.fill(0); pattern.drums.forEach(r => r.fill(false)); redrawAll(); changed(); hint(); });
$('shuffle').addEventListener('click', () => {
  let h = 1 + Math.random() * 5 | 0;
  pattern.heights = Array.from({ length: STEPS }, (_, s) => Math.random() < (s % 2 ? .45 : .8) ? (h = clamp(h + (Math.random() * 5 | 0) - 2, 1, TOP)) : 0);
  pattern.drums = DRUMS.map((_, r) => Array.from({ length: STEPS }, (_, s) => r === 2 ? s % 4 === 0 || Math.random() < .12 : r === 1 ? s % 8 === 4 || Math.random() < .07 : Math.random() < (s % 2 ? .35 : .85)));
  redrawAll(); changed(); for (const t of towers) t.vel = 2 + Math.random() * 2; $('said').textContent = 'New street.';
});
$('copy').addEventListener('click', async () => {
  history.replaceState(null, '', '#' + encode(pattern));
  try { await navigator.clipboard.writeText(location.href); $('said').textContent = 'Link copied. It holds the whole tune.'; }
  catch { $('said').textContent = 'Copy the address bar: it holds the whole tune.'; }
});
addEventListener('hashchange', () => { if (decode(location.hash, pattern)) { redrawAll(); $('tempo').value = pattern.tempo; $('bpm').textContent = pattern.tempo; } });

// ---------- frame ----------
let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t;
  if (playing) {
    schedule();
    while (due.length && due[0][1] <= actx.currentTime) {
      now = due.shift()[0];
      const h = pattern.heights[now];
      if (h) towers[now].vel = 5;
      frameAt.visible = true; frameAt.position.x = X0 + now * PITCH;
      $('readout').textContent = `Step ${now + 1} · ${h ? NAMES[h - 1] : 'rest'}`;
    }
  }
  towers.forEach((tw, s) => {                                       // a struck tower inverts, and settles like a sprung mass
    if (reduce) tw.kick = tw.vel = 0; else { tw.vel += (-tw.kick * 90 - tw.vel * 9) * dt; tw.kick += tw.vel * dt; }
    tw.g.scale.y = 1 + tw.kick * .5;
    const sounding = s === now && pattern.heights[s] > 0 && (reduce || Math.abs(tw.kick) > .02);
    tw.body.material = sounding ? lit : face; if (tw.lines) tw.lines.material = sounding ? cut : line;
  });
  for (const tile of tiles) { const u = tile.userData, on = pattern.drums[u.row][u.step]; tile.material = on !== (on && u.step === now) ? lit : face; }   // a sounding drum flips to the wall colour for its step
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const a = { heights: [0, 8, 3, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0, 1, 0], drums: [Array(16).fill(true), Array(16).fill(false), Array.from({ length: 16 }, (_, i) => i % 4 === 0)], tempo: 133 };
  const b = { heights: [], drums: [], tempo: 0 };
  console.assert(decode(encode(a), b) && JSON.stringify(a) === JSON.stringify(b), 'a pattern survives the address bar', encode(a), b);
  console.assert(!decode('h=9999999999999999&d=000000000000', { heights: [], drums: [], tempo: 104 }) && !decode('', b) && !decode('h=0000000000000000&d=xyz', b), 'a broken link is refused whole');
  console.assert(outline(0).length === 24 && outline(3).length === 24 * 4 + 24, 'one ring per storey plus four corners');
  console.assert(cellAt(X0, 0).step === 0 && cellAt(X0 + 15 * PITCH + .4, 0).step === 15 && cellAt(X0 + 2 * PITCH, ROWZ[1]).row === 1 && cellAt(X0 - 2, 0) === null && cellAt(0, 9) === null, 'ground cells map to steps and rows');
  console.assert(Math.abs(mtof(69) - 440) < 1e-9 && SCALE.length === TOP && NAMES.length === TOP, 'eight storeys, eight notes');
  console.log('SKYLINE SELFTEST DONE');
}
window.skyline = { pattern, towers, setPlaying, get step() { return now; } };
