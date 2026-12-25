// Tilt: the wall is a maze cut to the window's proportions; tip it to roll the ball to the rings.
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the board (all lengths in cells) ----------
const R = .17, T = .12, HOLE = .2, G = 16;                               // ball radius, wall thickness, hole radius, pull at full tilt
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// A board is decided entirely by its number and its shape, so the same board comes back on a reload.
export function makeBoard(level, cols, rows) {
  const rnd = mulberry(level * 7919 + cols * 31 + rows), n = cols * rows, link = Array.from({ length: n }, () => []);
  const join = (a, b) => { if (!link[a].includes(b)) { link[a].push(b); link[b].push(a); } };
  const seen = new Uint8Array(n), stack = [0]; seen[0] = 1;
  while (stack.length) {                                                  // carve a maze with one route between any two cells
    const cur = stack[stack.length - 1], c = cur % cols, r = cur / cols | 0;
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen[b * cols + a]);
    if (!opts.length) { stack.pop(); continue; }
    const [a, b] = opts[rnd() * opts.length | 0], nx = b * cols + a;
    join(cur, nx); seen[nx] = 1; stack.push(nx);
  }
  for (let k = 0; k < n * .1; k++) {                                      // then knock a few walls through, so there is more than one way round
    const c = rnd() * (cols - 1) | 0, r = rnd() * (rows - 1) | 0, a = r * cols + c;
    join(a, rnd() < .5 ? a + 1 : a + cols);
  }
  const dist = new Int32Array(n).fill(-1), from = new Int32Array(n).fill(-1), q = [0]; dist[0] = 0;
  for (let h = 0; h < q.length; h++) for (const nb of link[q[h]]) if (dist[nb] < 0) { dist[nb] = dist[q[h]] + 1; from[nb] = q[h]; q.push(nb); }
  const goalId = q[q.length - 1], path = [];                              // the target goes in the cell furthest from the start
  for (let k = goalId; k >= 0; k = from[k]) path.unshift(k);
  // Holes sit in one corner of a cell, so the opposite lane of that cell is always passable.
  const want = Math.min(Math.round(1 + level * 1.2), n * .3 | 0), holes = [], taken = new Set([0, goalId, ...link[0]]);
  for (let tries = 0; holes.length < want && tries < 600; tries++) {
    const k = rnd() * n | 0; if (taken.has(k)) continue; taken.add(k);
    const sx = rnd() < .5 ? -1 : 1, sz = rnd() < .5 ? -1 : 1;
    holes.push({ cell: k, sx, sz, x: k % cols + .5 + sx * .2, z: (k / cols | 0) + .5 + sz * .2 });
  }
  const walls = [[0, 0, cols, 0], [0, 0, 0, rows]];
  for (let k = 0; k < n; k++) {
    const c = k % cols, r = k / cols | 0;
    if (c === cols - 1 || !link[k].includes(k + 1)) walls.push([c + 1, r, c + 1, r + 1]);
    if (r === rows - 1 || !link[k].includes(k + cols)) walls.push([c, r + 1, c + 1, r + 1]);
  }
  return { level, cols, rows, link, dist, path, holes, walls, start: [.5, .5], goal: [goalId % cols + .5, (goalId / cols | 0) + .5] };
}
// One small step of the ball s = {x, z, vx, vz} under a pull (ax, az). Returns the hardest knock against a wall.
export function step(b, s, ax, az, dt) {
  const k = Math.exp(-.7 * dt); s.vx = (s.vx + ax * dt) * k; s.vz = (s.vz + az * dt) * k;
  s.x += s.vx * dt; s.z += s.vz * dt; let hit = 0;
  for (const [x1, z1, x2, z2] of b.walls) {
    const ex = x2 - x1, ez = z2 - z1, t = clamp(((s.x - x1) * ex + (s.z - z1) * ez) / (ex * ex + ez * ez), 0, 1);
    const dx = s.x - (x1 + ex * t), dz = s.z - (z1 + ez * t), d = Math.hypot(dx, dz), min = R + T / 2;
    if (d < min && d > 1e-9) {
      const nx = dx / d, nz = dz / d, vn = s.vx * nx + s.vz * nz; s.x += nx * (min - d); s.z += nz * (min - d);
      if (vn < 0) { s.vx -= 1.35 * vn * nx; s.vz -= 1.35 * vn * nz; hit = Math.max(hit, -vn); }
    }
  }
  return hit;
}
export const holeUnder = (b, s) => b.holes.find(h => Math.hypot(s.x - h.x, s.z - h.z) < HOLE - .04) || null;
export const onGoal = (b, s) => Math.hypot(s.x - b.goal[0], s.z - b.goal[1]) < .2;

// ---------- drawing: flat ink solids on the wall's own colour, and one cream ball ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return { color: new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace), str: `rgb(${r},${g},${b})` };
};
const ground = css('--g'), ink = css('--i'), cream = css('--ball');
const canvas = $('board');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('status').textContent = 'This needs WebGL, which this browser is not offering.'; throw new Error('no WebGL'); }
renderer.setClearColor(ground.color);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
const tip = new THREE.Group(), boardG = new THREE.Group(); scene.add(tip); tip.add(boardG);
const inkMat = new THREE.MeshBasicMaterial({ color: ink.color }), flat = g => g.rotateX(-Math.PI / 2);
const ballTex = (() => {                                                 // one band, so you can see it roll
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = cream.str; g.fillRect(0, 0, 128, 64); g.fillStyle = ink.str; g.fillRect(0, 26, 128, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), new THREE.MeshBasicMaterial({ map: ballTex }));
let board, parts = [];
function draw() {
  for (const p of parts) { boardG.remove(p); p.geometry.dispose(); } parts = [];
  const add = m => { boardG.add(m); parts.push(m); return m; };
  const w = add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), inkMat, board.walls.length)), m = new THREE.Matrix4();
  board.walls.forEach(([x1, z1, x2, z2], k) => { m.makeScale(Math.abs(x2 - x1) + T, .2, Math.abs(z2 - z1) + T).setPosition((x1 + x2) / 2, .1, (z1 + z2) / 2); w.setMatrixAt(k, m); });
  for (const h of board.holes) add(new THREE.Mesh(flat(new THREE.CircleGeometry(HOLE, 40)), inkMat)).position.set(h.x, .004, h.z);
  for (const g of [new THREE.RingGeometry(.3, .37, 48), new THREE.RingGeometry(.13, .2, 40), new THREE.CircleGeometry(.05, 20)]) add(new THREE.Mesh(flat(g), inkMat)).position.set(board.goal[0], .004, board.goal[1]);
  boardG.position.set(-board.cols / 2, 0, -board.rows / 2);
}
boardG.add(ball);

// ---------- where the maze may go: everything between the top row of chrome and the bottom one ----------
const band = { x: 0, y: 0, w: 1, h: 1, cx: 0, cy: 0 };
function measure() {
  let top = 0, bottom = innerHeight;
  for (const el of document.querySelectorAll('.intro, .readout, .rail')) { const r = el.getBoundingClientRect(); if (!r.height) continue; if (r.top < innerHeight / 2) top = Math.max(top, r.bottom); else bottom = Math.min(bottom, r.top); }
  Object.assign(band, { x: 8, y: top + 10, w: Math.max(60, innerWidth - 16), h: Math.max(120, bottom - top - 20) }); band.cx = band.x + band.w / 2; band.cy = band.y + band.h / 2;
}
function resize() {
  measure();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  if (!board) return;
  const ppu = Math.min(band.w / (board.cols + .5), band.h / (board.rows + .5)), h = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * ppu);
  camera.position.set(-(band.cx - innerWidth / 2) / ppu, h, -(band.cy - innerHeight / 2) / ppu);       // straight down; slid sideways so the board lands in the band
  camera.up.set(0, 0, -1); camera.lookAt(camera.position.x, 0, camera.position.z);
}

// ---------- the game ----------
const s = { x: .5, z: .5, vx: 0, vz: 0 }, tilt = { x: 0, z: 0 }, want = { x: 0, z: 0 };
// Storage may be blocked or hold rubbish: the game plays on without it.
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const best = (() => { try { const b = JSON.parse(store.get('tiltBest') || '{}'); return b && typeof b === 'object' ? b : {}; } catch { return {}; } })();
let level = Math.max(1, parseInt(location.hash.slice(1)) || +store.get('tiltLevel') || 1), state = 'play', clock = 0, running = false, drops = 0, after = 0, fell = null;
const say = msg => { $('status').textContent = msg; };                   // the rail's status line announces; the readout only counts
const coarse = matchMedia('(pointer: coarse)').matches, bestKey = () => `${level}:${board.cols}x${board.rows}`;
function place() { Object.assign(s, { x: board.start[0], z: board.start[1], vx: 0, vz: 0 }); ball.scale.setScalar(1); ball.rotation.set(Math.PI / 2, 0, .6); state = 'play'; }   // band uppermost
// How many cells this board gets: more each board, but never so many that the ball drops below about 15 pixels across.
function shape() {
  measure();
  const cells = Math.max(9, Math.min(34 + level * 8, 170, band.w * band.h / (46 * 46) | 0)), cols = Math.max(3, Math.round(Math.sqrt(cells * band.w / band.h)));
  return [cols, Math.max(3, Math.round(cells / cols))];
}
function newBoard() {
  const [cols, rows] = shape();
  board = makeBoard(level, cols, rows); draw(); resize(); place(); clock = 0; drops = 0; running = false;
  store.set('tiltLevel', level); history.replaceState(null, '', '#' + level);
}
const restart = () => { place(); clock = 0; drops = 0; running = false; canvas.focus(); say(`Board ${level}, from the start.`); };
// A window that changes shape gets its board cut again to fit.
let recutT = 0;
function recut() { clearTimeout(recutT); recutT = setTimeout(() => { const [c, r] = shape(); if (c !== board.cols || r !== board.rows) { if (state === 'won') level++; newBoard(); say(`Window changed. Board ${level} cut again to fit.`); } else resize(); }, 250); }
addEventListener('resize', () => { resize(); recut(); }); document.fonts?.ready.then(recut);
$('restart').addEventListener('click', restart);

// input: the pointer, the keys, or the phone's own tilt each set the tilt you want, from -1 to 1 either way
const K = {}; let mode = 'pointer', beta0 = null;
// A mouse tips the wall toward wherever it is; a finger tips it by how far it has been dragged from where it went down.
let from = null;
const point = e => {
  if (!e.isPrimary || mode === 'phone' || (e.pointerType !== 'mouse' && !from)) return;      // a second finger changes nothing
  mode = 'pointer'; const reach = Math.min(innerWidth, innerHeight) * (from ? .22 : .35), [ox, oy] = from || [band.cx, band.cy];
  want.x = clamp((e.clientX - ox) / reach, -1, 1); want.z = clamp((e.clientY - oy) / reach, -1, 1);
};
canvas.addEventListener('pointermove', point);
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; audio(); if (e.pointerType !== 'mouse') { from = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } point(e); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(ev, e => { if (!e.isPrimary) return; if (e.pointerType !== 'mouse') from = null; if (mode === 'pointer' && (e.pointerType !== 'mouse' || ev === 'pointerleave')) want.x = want.z = 0; });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;                        // browser shortcuts keep their meaning
  if (e.target.closest?.('a, button') && !e.code.startsWith('Arrow')) return;          // a focused link or button keeps its own keys
  const dir = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1 }[e.code];
  if (dir) { K[e.code] = true; if (mode !== 'phone') mode = 'keys'; audio(); e.preventDefault(); }
  if (e.code === 'KeyR' && !e.repeat) restart();
});
addEventListener('keyup', e => K[e.code] = false);
addEventListener('blur', () => { for (const k in K) K[k] = false; if (mode !== 'phone') want.x = want.z = 0; });
if ('DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches) {
  $('phone').hidden = false;
  let asked = false, lastTurn = 0;
  const off = () => { asked = false; if (mode === 'phone') { mode = 'pointer'; want.x = want.z = 0; } $('phone').setAttribute('aria-pressed', 'false'); };
  $('phone').addEventListener('click', async () => {
    if (asked) { off(); return say('Phone tilt is off. Drag to tip the wall.'); }
    audio();
    const ok = DeviceOrientationEvent.requestPermission ? await DeviceOrientationEvent.requestPermission().catch(() => 'denied') : 'granted';
    if (ok !== 'granted') return say('The phone would not share its tilt.');
    asked = true; beta0 = null; $('phone').setAttribute('aria-pressed', 'true'); say('Hold the phone how you like, then tip it.');
    setTimeout(() => { if (asked && mode !== 'phone') { off(); say('This device reports no tilt. Drag to tip the wall.'); } }, 2500);
  });
  // The pointer keeps control until the sensor really reports. How the phone is being held when it first does counts as level.
  addEventListener('deviceorientation', e => {
    if (!asked || e.beta == null) return;
    const turn = (screen.orientation?.angle ?? 0) % 360, [x, z] = turn === 90 ? [e.beta, -e.gamma] : turn === 270 ? [-e.beta, e.gamma] : turn === 180 ? [-e.gamma, -e.beta] : [e.gamma, e.beta];
    if (mode !== 'phone' || turn !== lastTurn) { mode = 'phone'; beta0 = [x, z]; lastTurn = turn; }      // turning the phone on its side starts from level again
    want.x = clamp((x - beta0[0]) / 22, -1, 1); want.z = clamp((z - beta0[1]) / 22, -1, 1);
  });
}

// sound: three kinds of blip, all made on the spot
let actx;
function audio() { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); }
function blip(freq, dur, vol, when = 0, to = freq) {
  if (!actx || document.hidden) return;
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + when;
  o.type = 'triangle'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
}

const axis = new THREE.Vector3();
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (mode === 'keys') { want.x = ((K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0)) * .6; want.z = ((K.ArrowDown || K.KeyS ? 1 : 0) - (K.ArrowUp || K.KeyW ? 1 : 0)) * .6; }      // keys are all-or-nothing, so they tip less far than a hand can
  if (!running && state === 'play' && Math.hypot(want.x, want.z) > .05) running = true;                // the clock starts when the wall first tips, whatever tipped it
  const ease = 1 - Math.exp(-dt * 9); tilt.x += (want.x - tilt.x) * ease; tilt.z += (want.z - tilt.z) * ease;

  if (state === 'play') {
    if (running) clock += dt;
    const x0 = s.x, z0 = s.z; let hit = 0;
    for (acc += dt; acc > 0; acc -= 1 / 240) hit = Math.max(hit, step(board, s, tilt.x * G, tilt.z * G, 1 / 240));
    if (hit > 1.5) blip(150 + hit * 12, .05, Math.min(.09, hit * .012));
    const dx = s.x - x0, dz = s.z - z0, d = Math.hypot(dx, dz);
    if (d > 1e-6) ball.rotateOnWorldAxis(axis.set(dz / d, 0, -dx / d), d / R);          // roll without slipping
    fell = holeUnder(board, s);
    if (fell) { state = 'fall'; after = .45; drops++; blip(420, .4, .08, 0, 90); say('Down a hole. Back to the start.'); }
    else if (onGoal(board, s)) {
      state = 'won'; after = 1.7; const key = bestKey(), old = best[key], record = !(old <= clock);
      if (record) { best[key] = +clock.toFixed(2); store.set('tiltBest', JSON.stringify(best)); }
      [523, 659, 784].forEach((f, i) => blip(f, .22, .08, i * .1));
      say(`Board ${level} cleared in ${clock.toFixed(1)} s. ${record ? (old ? 'A new best.' : 'Your first time on it.') : `Your best is ${old.toFixed(1)} s.`}`);
    }
  } else {
    const to = state === 'fall' ? [fell.x, fell.z] : board.goal, k = 1 - Math.exp(-dt * 14);
    s.x += (to[0] - s.x) * k; s.z += (to[1] - s.z) * k; after -= dt;
    if (state === 'fall') ball.scale.setScalar(Math.max(.01, after / .45));
    if (after <= 0) { if (state === 'won') { level++; newBoard(); } else place(); }
  }
  ball.position.set(s.x, R * ball.scale.x, s.z);
  if (!reduce) { tip.rotation.z = -tilt.x * .13; tip.rotation.x = tilt.z * .13; }

  const t = `Board ${level} · ${clock.toFixed(1)} s · ${drops} ${drops === 1 ? 'drop' : 'drops'}${best[bestKey()] ? ` · best ${best[bestKey()].toFixed(1)} s` : ''}`;
  if ($('readout').textContent !== t) $('readout').textContent = t;
  renderer.render(scene, camera);
}
say(coarse ? 'Drag to tip the wall, and roll the ball to the rings.' : 'Tip the wall with the pointer or the arrow keys, and roll the ball to the rings.');      // the rail's status line carries the instruction, then the news
newBoard(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (let lv = 1; lv <= 20; lv++) for (const [c, r] of [[3, 3], [8, 5], [5, 9], [15, 10]]) {
    const b = makeBoard(lv, c, r);
    console.assert(b.dist.every(d => d >= 0), 'every cell can be reached', lv, c, r);
    console.assert(b.holes.every(h => h.cell !== 0 && h.cell !== b.path[b.path.length - 1]) && new Set(b.holes.map(h => h.cell)).size === b.holes.length, 'no hole under the start or the target, one a cell');
  }
  console.assert(JSON.stringify(makeBoard(4, 8, 5).walls) === JSON.stringify(makeBoard(4, 8, 5).walls), 'a board is the same every time');
  // a robot follows the route, keeping to the lane away from each hole: the board must be finishable without a drop
  for (const [lv, c, r] of [[3, 8, 5], [9, 6, 11], [14, 13, 8]]) {
    const b = makeBoard(lv, c, r), p = { x: .5, z: .5, vx: 0, vz: 0 };
    const way = b.path.map(k => { const h = b.holes.find(h => h.cell === k); return [k % c + .5 - (h ? h.sx * .2 : 0), (k / c | 0) + .5 - (h ? h.sz * .2 : 0)]; });
    let i = 1, t = 0, fall = 0, out = 0;
    for (; t < 240 && !onGoal(b, p); t += 1 / 240) {
      const [wx, wz] = way[Math.min(i, way.length - 1)], d = Math.hypot(wx - p.x, wz - p.z) || 1; if (d < .1 && i < way.length - 1) i++;
      const sp = Math.min(1.6, d * 4);
      step(b, p, clamp((sp * (wx - p.x) / d - p.vx) * 12, -G, G), clamp((sp * (wz - p.z) / d - p.vz) * 12, -G, G), 1 / 240);
      if (holeUnder(b, p)) fall++; if (p.x < 0 || p.z < 0 || p.x > c || p.z > r) out++;
    }
    console.assert(onGoal(b, p) && !fall && !out, 'the robot finishes the board without a drop', lv, t.toFixed(1), fall, out);
  }
  const b = makeBoard(1, 3, 3), p = { x: .5, z: .5, vx: 0, vz: 0 };
  for (let k = 0; k < 2400; k++) step(b, p, -G, -G, 1 / 240);
  console.assert(p.x >= R && p.z >= R, 'full tilt into a corner does not push the ball through the frame', p.x, p.z);
  console.log('TILT SELFTEST DONE', board.cols + 'x' + board.rows);
}
window.tilt = { s, want, get board() { return board; }, get level() { return level; }, set level(v) { level = v; newBoard(); } };
