// Pinball: a flat plan of a table, one ball, two flippers.
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- the table (10 wide, 19 tall; y runs up the table, away from the player) ----------
const R = .27, G = 16, H = 1 / 480, FLIP = 1.5, FR = .18, LANE = 9.1, MID = LANE / 2, DEG = Math.PI / 180;      // ball radius, slope's pull, time step, flipper length and half-thickness, where the plunger lane begins
const DEFLECT = [.67, 16.5, 2.3, 15], GATE = [LANE, 12.6, 10, 13.9];      // a rail that turns a launched ball off the arc and into the lanes; and the one-way gate that shuts the plunger lane behind it
export function makeTable() {
  const walls = [[0, 3.6, 0, 14], [10, 0, 10, 14], [LANE, 0, LANE, 12.6], [LANE, .6, 10, .6], [0, 3.6, 2.64, 2.256], [LANE, 3.6, LANE - 2.64, 2.256], DEFLECT], kick = [];      // each guide ends on its flipper's upper face, so a slow ball rolls on instead of lodging at the pivot
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI, b = (k + 1) / 20 * Math.PI; walls.push([5 + 5 * Math.cos(a), 14 + 5 * Math.sin(a), 5 + 5 * Math.cos(b), 14 + 5 * Math.sin(b)]); }      // the arc over the top
  for (const m of [x => x, x => LANE - x]) {                              // a slingshot each side: two plain edges and one that throws the ball
    walls.push([m(1.1), 4.9, m(1.1), 7.2], [m(2.6), 4.6, m(1.1), 4.9]); kick.push([m(1.1), 7.2, m(2.6), 4.6]);
  }
  return {
    walls, kick,
    bumpers: [[3, 11.2, .62], [6.1, 11.6, .62], [MID, 9.2, .62]].map(([x, y, r]) => ({ x, y, r, hit: 0 })),
    posts: [2.9, 4, 5.1, 6.2].map(x => [x, 13.6, .16]),
    lanes: [3.45, 4.55, 5.65].map(x => [x, 13.6]), lit: [0, 0, 0], over: -1,
    flip: [{ px: 2.55, py: 2.1, rest: -30 * DEG, up: 30 * DEG }, { px: LANE - 2.55, py: 2.1, rest: 210 * DEG, up: 150 * DEG }].map(f => ({ ...f, a: f.rest, w: 0, on: false })),
    ball: { x: LANE + .45, y: .6 + R, vx: 0, vy: 0, live: false }, gate: false, kicked: [0, 0], score: 0, mult: 1, events: [],
  };
}
// Push the ball out of a segment (fattened by `rad`) and say which way it was pushed and where it touched.
function touch(b, x1, y1, x2, y2, rad) {
  const ex = x2 - x1, ey = y2 - y1, t = clamp(((b.x - x1) * ex + (b.y - y1) * ey) / (ex * ex + ey * ey || 1), 0, 1), cx = x1 + ex * t, cy = y1 + ey * t, dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), min = R + rad;
  if (d >= min || d < 1e-9) return null;
  b.x += dx / d * (min - d); b.y += dy / d * (min - d); return [dx / d, dy / d, cx, cy];
}
// Bounce off a surface with normal n that is itself moving at (sx, sy). Returns how hard the ball came in.
function bounce(b, nx, ny, e, sx = 0, sy = 0) { const vn = (b.vx - sx) * nx + (b.vy - sy) * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; } return -vn; }
// One small step of the flippers and the ball. What happened is left in T.events for the page to sound and say.
export function step(T, dt = H) {
  const b = T.ball;
  for (const f of T.flip) { const mv = clamp((f.on ? f.up : f.rest) - f.a, -(f.on ? 26 : 14) * dt, (f.on ? 26 : 14) * dt); f.w = mv / dt; f.a += mv; }      // a flipper snaps up faster than it falls back
  for (const c of T.bumpers) c.hit = Math.max(0, c.hit - dt);
  for (let i = 0; i < T.kicked.length; i++) T.kicked[i] = Math.max(0, T.kicked[i] - dt);
  if (!b.live) return;
  b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
  for (const w of T.walls) { const h = touch(b, ...w, 0); if (h) bounce(b, h[0], h[1], .5); }
  if (!T.gate && b.x < LANE - 1) T.gate = true;                           // once the ball is on the table the gate swings shut; it opens again when a ball is served
  if (T.gate) { const h = touch(b, ...GATE, 0); if (h) bounce(b, h[0], h[1], .5); }
  T.kick.forEach((k, i) => { const h = touch(b, ...k, 0); if (h && bounce(b, h[0], h[1], .5) > 1.5) { b.vx += h[0] * 8; b.vy += h[1] * 8; T.score += 20 * T.mult; T.kicked[i] = .1; T.events.push('sling'); } });
  for (const [x, y, r] of T.posts) { const h = touch(b, x, y, x, y, r); if (h) bounce(b, h[0], h[1], .5); }
  for (const c of T.bumpers) {
    const h = touch(b, c.x, c.y, c.x, c.y, c.r); if (!h) continue;
    bounce(b, h[0], h[1], .5); const out = b.vx * h[0] + b.vy * h[1]; if (out < 11) { b.vx += h[0] * (11 - out); b.vy += h[1] * (11 - out); }      // a bumper always throws the ball off at speed
    c.hit = .12; T.score += 100 * T.mult; T.events.push('bump');
  }
  for (const f of T.flip) {
    const h = touch(b, f.px, f.py, f.px + Math.cos(f.a) * FLIP, f.py + Math.sin(f.a) * FLIP, FR);
    if (h) bounce(b, h[0], h[1], .3, -f.w * (h[3] - f.py), f.w * (h[2] - f.px));      // the flipper's own motion at the point of contact is what bats the ball
  }
  const lane = T.lanes.findIndex(([x, y]) => Math.hypot(b.x - x, b.y - y) <= .45), i = lane === T.over ? -1 : lane; T.over = lane;      // a pass counts once: the lane that clears the lamps must not light itself again
  if (i >= 0 && !T.lit[i]) {
    T.lit[i] = 1; T.score += 250 * T.mult; T.events.push('lane');
    if (T.lit.every(Boolean)) { T.lit.fill(0); T.mult = Math.min(5, T.mult + 1); T.events.push('mult'); }
  }
  const sp = Math.hypot(b.vx, b.vy); if (sp > 42) { b.vx *= 42 / sp; b.vy *= 42 / sp; }
  if (b.y < -1) { b.live = false; T.events.push('drain'); }
}

// ---------- drawing: flat cream solids on the cobalt wall, in parallel projection, and one yellow ball ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return { color: new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace), str: `rgb(${r},${g},${b})` };
};
const canvas = $('table');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const el of document.querySelectorAll('.glass, .rail')) el.hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200);
renderer.setClearColor(ground.color);
const inkMat = new THREE.MeshBasicMaterial({ color: ink.color }), groundMat = new THREE.MeshBasicMaterial({ color: ground.color });
const at = (x, y, h = 0) => new THREE.Vector3(x - 5, h, 9.5 - y);         // a place on the table, in the scene: up the table is away from you
const T = makeTable(), o = new THREE.Object3D();
{
  const segs = T.walls, m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), inkMat, segs.length);
  segs.forEach(([x1, y1, x2, y2], k) => { o.position.copy(at((x1 + x2) / 2, (y1 + y2) / 2, .18)); o.rotation.set(0, Math.atan2(y2 - y1, x2 - x1), 0); o.scale.set(Math.hypot(x2 - x1, y2 - y1) + .12, .36, .12); o.updateMatrix(); m.setMatrixAt(k, o.matrix); });
  scene.add(m);
  const p = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 20), inkMat, T.posts.length + 2);      // the lane posts, and a pin at each flipper's pivot
  [...T.posts, ...T.flip.map(f => [f.px, f.py, .12])].forEach(([x, y, r], k) => { o.position.copy(at(x, y, .2)); o.rotation.set(0, 0, 0); o.scale.set(r, .4, r); o.updateMatrix(); p.setMatrixAt(k, o.matrix); });
  scene.add(p);
}
const flatG = g => g.rotateX(-Math.PI / 2);
const slings = T.kick.map(([x1, y1, x2, y2]) => {                        // a slingshot's throwing edge is its own bar, so it can jump when it kicks
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(x2 - x1, y2 - y1) + .12, .36, .12), inkMat); m.position.copy(at((x1 + x2) / 2, (y1 + y2) / 2, .18)); m.rotation.y = Math.atan2(y2 - y1, x2 - x1); scene.add(m); return m;
});
for (const c of T.bumpers) {                                             // a bumper is a drum with a ring on its cap
  c.mesh = new THREE.Group(); c.mesh.position.copy(at(c.x, c.y));
  c.mesh.add(new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r, .5, 40).translate(0, .25, 0), inkMat), new THREE.Mesh(flatG(new THREE.CircleGeometry(c.r * .68, 40)).translate(0, .51, 0), groundMat), new THREE.Mesh(flatG(new THREE.CircleGeometry(c.r * .34, 32)).translate(0, .52, 0), inkMat));
  scene.add(c.mesh);
}
const lamps = T.lanes.map(([x, y]) => {                                  // a lane is a ring until the ball lights it
  const ring = new THREE.Mesh(flatG(new THREE.RingGeometry(.2, .3, 32)), inkMat), full = new THREE.Mesh(flatG(new THREE.CircleGeometry(.3, 32)), inkMat);
  ring.position.copy(at(x, y - .55, .01)); full.position.copy(at(x, y - .55, .012)); scene.add(ring, full); return full;
});
for (const f of T.flip) {
  const s = new THREE.Shape(); s.moveTo(0, .26); s.lineTo(FLIP, FR); s.absarc(FLIP, 0, FR, Math.PI / 2, -Math.PI / 2, true); s.lineTo(0, -.26); s.absarc(0, 0, .26, -Math.PI / 2, Math.PI / 2, true);
  f.mesh = new THREE.Mesh(flatG(new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: false, curveSegments: 10 })), inkMat); f.mesh.position.copy(at(f.px, f.py)); scene.add(f.mesh);
}
const plunger = new THREE.Mesh(new THREE.BoxGeometry(.6, .3, .5), inkMat); scene.add(plunger);
const power = new THREE.Mesh(new THREE.BoxGeometry(.24, .36, 1).translate(0, 0, -.5), inkMat); power.position.copy(at(10.3, .6, .18)); scene.add(power);      // a bar that climbs the outside of the lane as the plunger is pulled
const gate = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(GATE[2] - GATE[0], GATE[3] - GATE[1]) + .12, .36, .12), inkMat); gate.position.copy(at((GATE[0] + GATE[2]) / 2, (GATE[1] + GATE[3]) / 2, .18)); gate.rotation.y = Math.atan2(GATE[3] - GATE[1], GATE[2] - GATE[0]); scene.add(gate);
const ballTex = (() => {                                                 // one band, so you can see it roll
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = css('--ball').str; g.fillRect(0, 0, 128, 64); g.fillStyle = css('--band').str; g.fillRect(0, 25, 128, 14);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), new THREE.MeshBasicMaterial({ map: ballTex })); ball.rotation.x = Math.PI / 2; scene.add(ball);

// The table is fitted into whatever the backglass and the rail leave free: beside them in a wide window, between them in a tall one.
const band = { w: 1, h: 1, cx: 0, cy: 0 }, ELEV = 62 * DEG;
function resize() {
  const g = document.querySelector('.glass').getBoundingClientRect(), r = document.querySelector('.rail').getBoundingClientRect(), tall = innerWidth <= innerHeight;
  const x0 = tall ? 8 : g.right + 16, x1 = innerWidth - 8, y0 = tall ? g.bottom + 10 : 8, y1 = tall ? r.top - 10 : innerHeight - 8;
  band.w = Math.max(80, x1 - x0); band.h = Math.max(120, y1 - y0); band.cy = (y0 + y1) / 2;
  band.w = Math.min(band.w, 1.5 * 11.2 * band.h / (19.2 * Math.sin(ELEV) + .5)); band.cx = tall ? (x0 + x1) / 2 : x0 + band.w / 2;      // on a very wide window the table stays near its backglass
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  const z = Math.min(band.w / 11.2, band.h / (19.2 * Math.sin(ELEV) + .5)), up = new THREE.Vector3(0, Math.cos(ELEV), -Math.sin(ELEV));      // pixels to a table unit
  camera.left = -innerWidth / 2 / z; camera.right = innerWidth / 2 / z; camera.top = innerHeight / 2 / z; camera.bottom = -innerHeight / 2 / z;
  camera.position.set(0, 60 * Math.sin(ELEV), 60 * Math.cos(ELEV)).addScaledVector(up, (band.cy - innerHeight / 2) / z).add(new THREE.Vector3(-(band.cx - innerWidth / 2) / z, 0, 0));
  camera.up.set(0, 1, 0); camera.lookAt(camera.position.x, camera.position.y - Math.sin(ELEV), camera.position.z - Math.cos(ELEV)); camera.updateProjectionMatrix();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); { const ro = new ResizeObserver(resize); ro.observe(document.querySelector('.glass')); ro.observe(document.querySelector('.rail')); }

// ---------- the game ----------
const say = msg => { $('status').textContent = msg; };
const coarse = matchMedia('(pointer: coarse)').matches, HOW = coarse ? 'Hold, then let go to launch. Press the left or right side to flip.' : 'Hold Space and let go to launch: the longer the pull, the harder the shot. Left and right arrows flip.';
let balls = 3, charge = 0, pulling = false, launchT = 0, saved = false, over = false, time = 0, restT = 0, servedT = -9, askedT = -9, best = (() => { try { return +localStorage.getItem('pinballBest') || 0; } catch { return 0; } })();      // storage may be blocked or hold rubbish
const waiting = () => !T.ball.live && !over;
function serve() { T.gate = false; Object.assign(T.ball, { x: LANE + .45, y: .6 + R, vx: 0, vy: 0, live: false }); charge = 0; pulling = false; saved = false; servedT = time; }
function newGame() {
  if (!over && (T.ball.live || T.score > 0) && time - askedT > 3) { askedT = time; return say('Press New game again to give up this game.'); }      // a live game is not thrown away on one press
  T.score = 0; T.mult = 1; T.lit.fill(0); balls = 3; over = false; askedT = -9; serve(); say(HOW); canvas.focus({ preventScroll: true });
}
function launch() { if (!waiting()) return; T.ball.live = true; T.ball.vy = 19 + 15 * charge; T.ball.vx = 0; launchT = time; charge = 0; pulling = false; blip(180, .18, .07, 620); say(coarse ? 'Press the left or right side to flip.' : 'Left and right arrows flip. Light all three lanes to raise the multiplier.'); }
function lost() {
  if (time - launchT < 5 && !saved) { serve(); saved = true; return say('Ball saved. Launch it again.'); }
  if (--balls > 0) { serve(); return say(`Ball ${4 - balls} of 3. ${T.score.toLocaleString('en')} so far. ${coarse ? 'Hold, then let go' : 'Hold Space and let go'} to launch.`); }
  over = true; const record = T.score > best; if (record) { best = T.score; try { localStorage.setItem('pinballBest', best); } catch { /* not kept */ } }
  say(`Game over with ${T.score.toLocaleString('en')}${record ? ', your best yet' : ''}. Press New game.`); blip(300, .6, .08, 70);
}
$('new').addEventListener('click', newGame);

// input: keys, or the two halves of the table
const flipOn = (i, on) => { if (T.flip[i].on !== on) { T.flip[i].on = on; if (on) blip(95, .05, .08, 60, 'square'); } };
const KEYS = { ArrowLeft: 0, KeyA: 0, KeyZ: 0, ArrowRight: 1, KeyD: 1, KeyM: 1 };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest?.('a, button') && !(e.code in KEYS))) return;      // browser shortcuts, and a focused link or button, keep their own keys
  audio();
  if (e.code in KEYS) { flipOn(KEYS[e.code], true); e.preventDefault(); }
  if ((e.code === 'Space' || e.code === 'ArrowDown') && !e.target.closest?.('a, button')) { if (waiting()) pulling = true; e.preventDefault(); }
  if (e.code === 'KeyN' && !e.repeat) newGame();
});
addEventListener('keyup', e => { if (e.code in KEYS) flipOn(KEYS[e.code], false); if (e.code === 'Space' || e.code === 'ArrowDown') { if (pulling) launch(); } });
addEventListener('blur', () => { flipOn(0, false); flipOn(1, false); pulling = false; charge = 0; });
const fingers = new Map();
canvas.addEventListener('pointerdown', e => {
  audio(); canvas.setPointerCapture(e.pointerId); const side = e.clientX < band.cx ? 0 : 1; fingers.set(e.pointerId, side);
  if (!waiting()) flipOn(side, true); else if (time - servedT > .5) pulling = true;      // while a ball waits a press only pulls the plunger, and not in the half second after a drain, when the press was meant for a flipper
});
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => {
  const side = fingers.get(e.pointerId); if (side === undefined) return; fingers.delete(e.pointerId);
  if (![...fingers.values()].includes(side)) flipOn(side, false);
  if (pulling && !fingers.size) launch();
});

// sound: every knock is a short tone made on the spot
let actx;
function audio() { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); }
function blip(freq, dur, vol, to = freq, type = 'triangle', when = 0) {
  if (!actx || document.hidden) return;
  const osc = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + when;
  osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); osc.connect(g).connect(actx.destination); osc.start(t); osc.stop(t + dur);
}
const SOUND = { bump: () => blip(520 + Math.random() * 240, .09, .08), sling: () => blip(210, .06, .07, 140, 'square'), lane: () => blip(880, .16, .07, 1320), mult: () => [660, 880, 1320].forEach((f, i) => blip(f, .2, .07, f, 'triangle', i * .09)), drain: () => blip(260, .45, .08, 60) };

let last = performance.now(), acc = 0, shownScore = -1, shownLine = '';
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; time += dt;
  if (pulling) charge = Math.min(1, charge + dt * 1.1);
  for (acc += dt; acc >= H; acc -= H) {
    const x0 = T.ball.x, y0 = T.ball.y; step(T);
    if (T.ball.live) { const dx = T.ball.x - x0, dy = T.ball.y - y0, d = Math.hypot(dx, dy); if (d > 1e-6) ball.rotateOnWorldAxis(o.position.set(-dy / d, 0, -dx / d), d / R); }      // roll without slipping
  }
  for (const ev of T.events.splice(0)) { SOUND[ev]?.(); if (ev === 'drain') lost(); if (ev === 'mult') say(`All three lanes lit. Everything now scores ×${T.mult}.`); }
  const b = T.ball;                                                     // a ball that rolls back into the plunger lane and settles there is simply served again
  if (b.live && b.x > LANE && b.y < 1.3 && Math.hypot(b.vx, b.vy) < .6) { if ((restT += dt) > .4) { b.live = false; b.vx = b.vy = 0; restT = 0; say('Back on the plunger. Launch it again.'); } } else restT = 0;

  ball.position.copy(at(b.x, b.y, R)); ball.visible = (b.live || !over) && !(b.y < 2 && (b.x < 2.4 || (b.x > LANE - 2.4 && b.x < LANE)));      // a drained ball that slips under a guide is not drawn outside the table
  plunger.position.copy(at(LANE + .45, .25 - charge * .45, .15)); power.visible = charge > 0; power.scale.z = Math.max(.01, charge * 5);
  for (const f of T.flip) f.mesh.rotation.y = f.a;
  for (const c of T.bumpers) c.mesh.scale.setScalar(1 + c.hit * 1.2);
  slings.forEach((m, i) => { m.scale.z = 1 + T.kicked[i] * 30; });       // a kicked sling fattens for a tenth of a second
  lamps.forEach((l, i) => { l.visible = !!T.lit[i]; }); gate.visible = T.gate;
  if (T.score !== shownScore) { $('score').textContent = (shownScore = T.score).toLocaleString('en'); $('score').classList.toggle('long', T.score > 99999); }
  const line = `${over ? 'Game over' : `Ball ${4 - balls} of 3`} · ×${T.mult}${best ? ` · best ${best.toLocaleString('en')}` : ''}`;
  if (line !== shownLine) $('line').textContent = shownLine = line;
  renderer.render(scene, camera);
}
resize(); serve(); say(HOW); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const run = (t, secs, each) => { for (let k = 0; k < secs / H && t.ball.live; k++) { step(t); each?.(t.ball); } };
  let t = makeTable(), bad = 0; Object.assign(t.ball, { x: 4.3, y: 12.5, live: true });
  run(t, 60, b => { if (!(b.x > -.5 && b.x < 10.5 && b.y < 19.6) || b.x !== b.x) bad++; });
  console.assert(!t.ball.live && !bad && t.score > 0, 'a ball left alone stays on the table, scores on the way down, and drains', t.ball, bad, t.score);
  t = makeTable(); const f = t.flip[0]; Object.assign(t.ball, { x: f.px + Math.cos(f.a) * .9 + Math.sin(-f.a) * 0, y: f.py + Math.sin(f.a) * .9 + R + FR + .02, live: true }); f.on = true; let top = 0;
  run(t, .25, b => { top = Math.max(top, b.vy); });
  console.assert(top > 8, 'a flipper bats a resting ball up the table', top);
  t = makeTable(); Object.assign(t.ball, { vy: 30, live: true }); let entered = false;
  run(t, 4, b => { if (b.x < LANE - 1) entered = true; });
  console.assert(entered, 'a launched ball rounds the arc onto the table');
  t = makeTable(); Object.assign(t.ball, { x: 3, y: 12.4, vy: -4, live: true }); let up = 0; run(t, .3, b => { up = Math.max(up, b.vy); });
  console.assert(t.score >= 100 && t.events.includes('bump') && up > 10, 'a bumper scores and throws the ball back', t.score, up);
  t = makeTable(); t.lit = [1, 1, 0]; Object.assign(t.ball, { x: 5.65, y: 14.4, vy: -3, live: true }); run(t, .3);
  console.assert(t.mult === 2 && t.lit.join('') === '000' && t.score === 250, 'lighting the third lane raises the multiplier and clears the lamps', t.mult, t.lit);
  console.log('PINBALL SELFTEST DONE');
}
window.pinball = { T, step, makeTable, launch, get charge() { return charge; }, set charge(v) { charge = v; } };
