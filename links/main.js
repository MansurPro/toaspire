// Links: nine holes on hills drawn in contour lines. The slope is there to be read, and the wind to be judged.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { CLUBS, CUP, FAIR, HOLES, LIE, PULL, WIDE, advise, bearing, hit, makeHole, newBall, step, toPin, tryOut } from './course.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = Math.PI / 180;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const css = name => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); };
const canvas = $('land'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'flag']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const GROUND = css('--g'), INK = css('--i'), PIECE = css('--piece'), BALL = css('--ball'), WATER = css('--water'), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .1, 1600); renderer.setClearColor(GROUND);
const flat = (color, lift = 0, more) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 3 - lift, polygonOffsetUnits: 3 - lift * 4, ...more });
const mat = { land: flat(GROUND), mown: flat(GROUND.clone().lerp(INK, .16), 1), green: flat(INK, 2), sand: flat(BALL, 2), water: flat(WATER, 2), tree: flat(GROUND.clone().lerp(INK, .05)), flag: flat(PIECE), pole: flat(BALL), cup: flat(GROUND, 6) };
const line = (color, linewidth, more) => new LineMaterial({ color, linewidth, ...more }), pen = { level: line(INK, 1.25), fine: line(GROUND, 1), tree: line(INK, 1.25), wave: line(BALL, 1.25), path: line(BALL, 2), edge: line(INK, 2) };

// ---------- the hole, drawn ----------
const CELL = 1.25; let hole, built = null;
// Level lines across a patch of land: every place where the ground passes a whole number of steps.
function levels(x0, x1, z0, z1, cell, gap, keep) {
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), H = new Float32Array((nx + 1) * (nz + 1)), out = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = hole.height(x0 + i * cell, z0 + j * cell);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * cell, z = z0 + j * cell; if (!keep(x + cell / 2, z + cell / 2)) continue; const c = [[x, z, H[j * (nx + 1) + i]], [x + cell, z, H[j * (nx + 1) + i + 1]], [x + cell, z + cell, H[(j + 1) * (nx + 1) + i + 1]], [x, z + cell, H[(j + 1) * (nx + 1) + i]]];
    for (const t of [[c[0], c[1], c[2]], [c[0], c[2], c[3]]]) { const lo = Math.min(t[0][2], t[1][2], t[2][2]), hi = Math.max(t[0][2], t[1][2], t[2][2]); for (let l = Math.ceil(lo / gap) * gap; l < hi; l += gap) { const p = []; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if ((a[2] <= l) !== (b[2] <= l)) { const f = (l - a[2]) / (b[2] - a[2]); p.push(a[0] + (b[0] - a[0]) * f, l + .07, a[1] + (b[1] - a[1]) * f); } } if (p.length === 6) out.push(...p); } }
  }
  return { out, H, nx, nz };
}
function draw() {
  built?.traverse(o => o.geometry?.dispose()); if (built) scene.remove(built); built = new THREE.Group(); scene.add(built);
  const mesh = (pos, m, index) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (index) g.setIndex(index); const o = new THREE.Mesh(g, m); built.add(o); return o; }, rule = (seg, p) => { if (!seg.length) return; const o = new LineSegments2(new LineSegmentsGeometry().setPositions(seg), p); o.frustumCulled = false; built.add(o); };
  const h = hole, z0 = -34, z1 = h.length + 64, G = h.green, wet = (x, z) => h.ponds.some(p => Math.hypot(((x - p.x) * p.c + (z - p.z) * p.s) / p.a, ((z - p.z) * p.c - (x - p.x) * p.s) / p.b) < 1.02);
  const { out, H, nx, nz } = levels(-WIDE, WIDE, z0, z1, CELL, 1, (x, z) => Math.hypot(x - G.x, z - G.z) > G.r - 1 && !wet(x, z)), pos = [], index = [], under = (x, z) => ['sand', 'green', 'water'].includes(h.lie(x, z)) ? .22 : h.lie(x, z) === 'fairway' ? .06 : 0;      // the land gives way a little under its patches, so it never shows through them
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -WIDE + i * CELL, z = z0 + j * CELL; pos.push(x, H[j * (nx + 1) + i] - under(x, z), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; index.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } } mesh(pos, mat.land, index); rule(out, pen.level);
  rule(levels(G.x - G.r, G.x + G.r, G.z - G.r, G.z + G.r, .7, .06, (x, z) => Math.hypot(x - G.x, z - G.z) < G.r - .4).out, pen.fine);      // on the green the lines are six centimetres apart, so a putt can be read
  // the mown strip, laid over the land; the green, the sand and the tee as patches of colour
  { const p = [], q = [], N = Math.ceil((h.length - 30) / 2.5), M = 12; for (let j = 0; j <= N; j++) for (let i = 0; i <= M; i++) { const z = 25 + (h.length - 30) * j / N, x = h.mid(z) + (i / M * 2 - 1) * FAIR * Math.min(1, .55 + Math.min(j, N - j) * .15); p.push(x, h.height(x, z) + .02, z); if (i < M && j < N) { const k = j * (M + 1) + i; q.push(k, k + 1, k + M + 2, k, k + M + 2, k + M + 1); } } if (h.par > 3) mesh(p, mat.mown, q); }
  const patch = (e, m, lift, level) => { const p = [e.x, (level ?? h.height(e.x, e.z)) + lift, e.z], q = [], A = 56, B = 7, edge = []; for (let r = 1; r <= B; r++) for (let a = 0; a < A; a++) { const t = a / A * 6.2832, u = Math.cos(t) * e.a * r / B, v = Math.sin(t) * e.b * r / B, x = e.x + u * e.c - v * e.s, z = e.z + u * e.s + v * e.c, k = 1 + (r - 1) * A + a, n = 1 + (r - 1) * A + (a + 1) % A; p.push(x, (level ?? h.height(x, z)) + lift, z); if (r === 1) q.push(0, k, n); else q.push(k - A, k, n, k - A, n, n - A); } mesh(p, m, q); for (let a = 0; a < A; a++) { const k = (1 + (B - 1) * A + a) * 3, n = (1 + (B - 1) * A + (a + 1) % A) * 3; edge.push(p[k], p[k + 1] + .02, p[k + 2], p[n], p[n + 1] + .02, p[n + 2]); } return edge; };
  const ring = r => ({ x: G.x, z: G.z, a: r, b: r, c: 1, s: 0 }); patch(ring(G.r + 5), mat.mown, .02); patch(ring(G.r), mat.green, .035); for (const s of h.sand) patch(s, mat.sand, .03); rule(patch({ x: 0, z: 0, a: 3.4, b: 3.4, c: 1, s: 0 }, mat.mown, .03), pen.edge);
  const waves = []; for (const p of h.ponds) { patch(p, mat.water, 0, p.y); for (let v = -.8; v <= .81; v += .2) { const w = Math.sqrt(1 - v * v) * .8, o = Math.round(v * 5) % 2 ? .12 : -.12; for (const [a, b] of [[-w + o, -w * .35 + o], [w * .1 + o, w * .8 + o]]) { const at = u => [p.x + u * p.a * p.c - v * p.b * p.s, p.y + .04, p.z + u * p.a * p.s + v * p.b * p.c]; waves.push(...at(a), ...at(b)); } } } rule(waves, pen.wave);
  const seg = []; for (const t of h.trees) { const c = new THREE.Mesh(new THREE.ConeGeometry(t.r * .97, t.tall * .85, 7).translate(t.x, t.y + t.tall * .575, t.z), mat.tree); built.add(c); const y = t.y + t.tall * .15; seg.push(t.x, t.y, t.z, t.x, y, t.z); for (let a = 0; a < 7; a++) { const u = a / 7 * 6.2832, w = (a + 1) / 7 * 6.2832, P = [t.x + Math.sin(u) * t.r, y, t.z + Math.cos(u) * t.r]; seg.push(...P, t.x, t.y + t.tall, t.z, ...P, t.x + Math.sin(w) * t.r, y, t.z + Math.cos(w) * t.r); } } rule(seg, pen.tree);
  const cup = new THREE.Mesh(new THREE.CircleGeometry(CUP, 28).rotateX(-Math.PI / 2), mat.cup); cup.position.set(h.cup.x, h.cup.y + .045, h.cup.z); built.add(cup); stick.position.set(h.cup.x, h.cup.y, h.cup.z);
}
const stick = new THREE.Group(); stick.add(new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 2.4, 8).translate(0, 1.2, 0), mat.pole), new THREE.Mesh(new THREE.PlaneGeometry(.75, .45).translate(-.38, 2.15, 0), mat.flag)); scene.add(stick);
const dot = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: BALL })), spot = new THREE.Mesh(new THREE.RingGeometry(.75, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: BALL, side: THREE.DoubleSide, depthTest: false })), path = new LineSegments2(new LineSegmentsGeometry(), pen.path), trail = new LineSegments2(new LineSegmentsGeometry(), pen.path); path.frustumCulled = trail.frustumCulled = false; scene.add(dot, spot, path, trail);

// ---------- the round ----------
let course = 0, k = 0, card = [], strokes = 0, ball, from, aim = 0, base = 0, club = 0, power = .8, state = 'aim', above = false, wake = [], shot = 0;
const said = t => { if ($('said').textContent !== t) $('said').textContent = t; }, count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, COUNT = ['level with par', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], versus = n => n ? `${COUNT[Math.abs(n)] ?? Math.abs(n)} ${n < 0 ? 'under' : 'over'} par` : 'level with par', done = () => card.reduce((s, c) => s + c.n - c.par, 0), key = () => `links-${course}`, metres = d => d < 10 ? d.toFixed(1) : Math.round(d);
function play(n, hash = true) { course = n; k = 0; card = []; if (hash) history.replaceState(null, '', location.search + '#' + n); tee(); }
function tee() { hole = makeHole(course, k); ball = newBall(hole); strokes = 0; draw(); trail.visible = false; ready(); snap = true; const b = store.get(key()); said(`Hole ${k + 1}, par ${hole.par}, ${hole.length} m${hole.ponds.length ? ', with water' : ''}. ${k ? '' : `The cream arc is where the stroke would carry in still air; the wind is yours to judge. ${b === null ? '' : `Your best here is ${versus(+b)}.`}`}`); }
function ready() { state = 'aim'; from = { ...ball }; base = aim = bearing(hole, ball); choose(advise(hole, ball)); const d = toPin(hole, ball); setPower(club === 4 ? Math.min(1, Math.sqrt(2 * LIE.green.drag * PULL * d) / CLUBS[4].v * 1.03) : suit()); $('hit').textContent = 'Hit'; plan(); }
function suit() { const d = toPin(hole, ball); let best = 1, near = 1e9; for (let p = .3; p <= 1.001; p += .05) { const r = tryOut(hole, ball, CLUBS[club], p, base, { x: 0, z: 0 }, true, 1 / 40), e = Math.abs(Math.hypot(r.x - ball.x, r.z - ball.z) - d * .92); if (e < near) { near = e; best = p; } } return best; }      // a sensible first guess, to be put right by eye
function choose(c) { club = c; for (const r of document.querySelectorAll('input[name=club]')) r.checked = +r.value === c; }
function setPower(p) { power = clamp(p, .02, 1); $('power').value = Math.round(power * 100); }
function plan() {                                                        // the arc in still air, or for a putt how far it would run on the flat
  const c = CLUBS[club], seg = []; let far;
  if (c.loft) { const b = { ...ball, tree: null }, still = { x: 0, z: 0 }; hit(b, c, power, aim); let p = [b.x, b.y, b.z]; for (let i = 0; i < 1500; i++) { const e = step(b, hole, 1 / 60, still); if (i % 6 === 0 || e) { const q = [b.x, b.y, b.z]; if (Math.floor(i / 6) % 2 === 0 || e) seg.push(...p, ...q); p = q; } if (e && e !== 'tree') break; } far = Math.hypot(b.x - ball.x, b.z - ball.z); spot.position.set(b.x, hole.height(b.x, b.z) + .1, b.z); }
  else { const v = c.v * power; far = v * v / (2 * LIE.green.drag * PULL); const at = d => { const x = ball.x + Math.sin(aim) * d, z = ball.z + Math.cos(aim) * d; return [x, hole.height(x, z) + .06, z]; }, n = Math.ceil(far / .3); for (let i = 0; i < n; i += 2) seg.push(...at(i / n * far), ...at(Math.min(1, (i + 1) / n) * far)); spot.position.set(...at(far)); }
  path.geometry.dispose(); path.geometry = new LineSegmentsGeometry().setPositions(seg.length ? seg : [0, 0, 0, 0, 0, 0]); $('powerv').textContent = `${Math.round(power * 100)}%, ${metres(far)} m`; $('power').setAttribute('aria-valuetext', `${Math.round(power * 100)} percent, ${club === 4 ? 'runs' : 'carries'} ${metres(far)} metres`);
  const off = -(aim - base) / DEG, turn = Math.atan2(Math.sin(off * DEG), Math.cos(off * DEG)) / DEG; $('aim').value = turn; $('aimv').textContent = Math.abs(turn) < .25 ? 'at the flag' : `${Math.abs(turn).toFixed(1)}° ${turn < 0 ? 'left' : 'right'}`; $('aim').setAttribute('aria-valuetext', $('aimv').textContent); path.visible = spot.visible = true; tell();
}
function tell() {
  const w = hole.wind, turn = -(Math.atan2(w.x, w.z) - (above ? 0 : aim)) / DEG, html = `<span>course ${course}</span> <span>hole ${k + 1}, par ${hole.par}</span> <span>${state === 'in' ? count(strokes, 'stroke') : 'stroke ' + (strokes + (state === 'aim' ? 1 : 0))}</span> <span>wind ${Math.round(w.speed)} m/s <i class="wind" style="rotate:${Math.round(turn)}deg">↑</i></span>${card.length ? ` <span>${versus(done())}</span>` : ''}`; if (html !== tell.was) $('readout').innerHTML = tell.was = html;
}
const SOUND = { hit: () => blip(520, 180, .09, .16), bounce: () => blip(150, 80, .07, .07), tree: () => blip(260, 90, .12, .1), water: () => blip(420, 90, .5, .1), out: () => blip(200, 120, .3, .06), in: () => { blip(300, 240, .06, .12); blip(260, 200, .06, .1, .09); blip(660, 660, .3, .06, .25); } };
let actx; const audio = () => { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); };
function blip(a, b, len, vol, wait = 0) { if (!actx) return; const t = actx.currentTime + wait, o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len); }
function strike() {
  if (state === 'go') { while (state === 'go') tick(1 / 120); snap = true; return; }      // no patience: straight to where it stops
  if (state === 'in') { if (++k < HOLES) tee(); else play(course); return; }
  from = { ...ball }; hit(ball, CLUBS[club], power, aim); ball.tree = null; strokes++; shot = 0; wake = [[ball.x, ball.y, ball.z]]; state = 'go'; if (above) look(false); path.visible = spot.visible = false; $('hit').textContent = 'Skip'; SOUND.hit(); said(club === 4 ? 'Rolling.' : 'Away.'); tell();
}
function tick(dt) {
  const e = step(ball, hole, dt); shot += dt; if (e && SOUND[e]) SOUND[e](); if (ball.mode === 'fly' && Math.floor(shot * 20) !== Math.floor((shot - dt) * 20)) wake.push([ball.x, ball.y, ball.z]);
  if (e === 'water' || e === 'out') { strokes++; ball = { ...from, mode: 'still' }; said(`${e === 'water' ? 'In the water' : 'Off the land'}: a stroke lost, and back to where it was hit from.`); rest(); }
  else if (e === 'rest') { const d = Math.hypot(ball.x - from.x, ball.z - from.z); said(`${metres(d)} m, ${LIE[ball.on].word}. ${metres(toPin(hole, ball))} m to go.`); rest(); }
  else if (e === 'in') {
    state = 'in'; card.push({ n: strokes, par: hole.par }); const n = strokes - hole.par, last = k === HOLES - 1; $('hit').textContent = last ? 'Play it again' : 'Next hole'; let t = `In, ${strokes === 1 ? 'in one stroke' : `in ${strokes}`}: ${versus(n)}.`;
    if (last) { const s = done(), b = store.get(key()), record = b === null || s < +b; if (record) store.set(key(), s); t += ` Round done, ${versus(s)}.${record ? ' Your best on this course.' : ` Your best here is ${versus(+b)}.`}`; } said(t); tell();
  }
}
function rest() { if (strokes >= 12 && state === 'go') { ball.mode = 'in'; state = 'in'; card.push({ n: 12, par: hole.par }); strokes = 12; $('hit').textContent = k === HOLES - 1 ? 'Play it again' : 'Next hole'; said('Twelve strokes: pick it up and walk on.'); tell(); return; } ready(); }

// ---------- seeing ----------
const eye = new THREE.Vector3(0, 8, -14), gaze = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantGaze = new THREE.Vector3(), v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), NORTH = new THREE.Vector3(0, 0, 1); let snap = true;
function look(on) { above = on; $('over').setAttribute('aria-pressed', on); snap = true; tell(); }
function band() { const [a, b, c] = ['.intro', '.readout', '.rail'].map(q => document.querySelector(q).getBoundingClientRect()), side = c.left > innerWidth / 2 && c.height > innerHeight * .4; return { left: 0, right: side ? c.left : innerWidth, top: side ? a.bottom : Math.max(a.bottom, b.bottom), bottom: side ? b.top : c.top }; }
function see(dt) {
  if (above) { const w = band(), t = Math.tan(camera.fov * DEG / 2), long = hole.length + 60, d = Math.max(long / (t * 2 * Math.max(.15, (w.bottom - w.top) / innerHeight)), (WIDE * 1.5) / (t * 2 * camera.aspect * (w.right - w.left) / innerWidth)); eye.set(0, d, hole.length / 2 + .01); camera.up.copy(NORTH); camera.position.copy(eye); camera.lookAt(0, 0, hole.length / 2); camera.updateMatrixWorld(); return; }
  const putt = ball.on === 'green' && (ball.mode !== 'fly'), way = state === 'go' ? Math.atan2(ball.vx || Math.sin(aim), ball.vz || Math.cos(aim)) : aim, a = state === 'go' && !putt && shot > 1.2 ? aim + Math.atan2(Math.sin(way - aim), Math.cos(way - aim)) * .5 : aim, back = putt ? 4.2 + Math.min(4, toPin(hole, ball) * .25) : 15, up = putt ? 2.4 : 6, ahead = putt ? 3 : 18, s = Math.sin(a), c = Math.cos(a);
  wantEye.set(ball.x - s * back, 0, ball.z - c * back); wantEye.y = Math.max(ball.y + up, hole.height(wantEye.x, wantEye.z) + (putt ? 1.2 : 2.6)); wantGaze.set(ball.x + s * ahead * (state === 'go' ? .3 : 1), ball.y, ball.z + c * ahead * (state === 'go' ? .3 : 1));
  const f = snap ? 1 : 1 - Math.exp(-dt * (state === 'go' ? (putt ? 2.5 : 1.6) : 7)), g = snap ? 1 : 1 - Math.exp(-dt * 7); snap = false; eye.lerp(wantEye, f); gaze.lerp(wantGaze, g); eye.y = Math.max(eye.y, hole.height(eye.x, eye.z) + 1); camera.up.copy(UP); camera.position.copy(eye); camera.lookAt(gaze); camera.updateMatrixWorld();
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); for (const n in pen) pen[n].resolution.set(innerWidth, innerHeight); const w = band();
  camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 66 : 50; camera.clearViewOffset(); camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (w.left + w.right) / 2, innerHeight / 2 - (w.top + w.bottom) / 2, innerWidth, innerHeight); camera.updateProjectionMatrix();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); for (const q of ['.rail', '.readout']) new ResizeObserver(resize).observe(document.querySelector(q));
function show(dt) {
  see(dt); const far = camera.position.distanceTo(v.set(ball.x, ball.y, ball.z)), r = Math.max(.045, far * (above ? .006 : .0046)); dot.scale.setScalar(r); dot.position.set(ball.x, ball.y + r * .9, ball.z); dot.visible = ball.mode !== 'in';
  const d = camera.position.distanceTo(stick.position); stick.scale.setScalar(Math.max(1, d / 60)); if (above) stick.rotation.set(Math.PI / 2, 0, 0); else stick.rotation.set(0, Math.atan2(camera.position.x - stick.position.x, camera.position.z - stick.position.z), 0); spot.scale.setScalar(Math.max(.14, camera.position.distanceTo(spot.position) * .011));
  if (state === 'go' && wake.length > 1) { const seg = []; for (let i = 1; i < wake.length; i++) seg.push(...wake[i - 1], ...wake[i]); trail.geometry.dispose(); trail.geometry = new LineSegmentsGeometry().setPositions(seg); trail.visible = true; } else if (state === 'aim') trail.visible = false;
  const el = $('flag'), w = band(); v.set(hole.cup.x, hole.cup.y + (above ? 0 : 2.9 * stick.scale.x), hole.cup.z).applyMatrix4(camera.matrixWorldInverse); const back = v.z > 0; v.applyMatrix4(camera.projectionMatrix); el.hidden = state === 'in' || back || (ball.on === 'green' && ball.mode !== 'fly' && toPin(hole, ball) < 1.5); el.style.left = clamp((v.x + 1) / 2 * innerWidth, 40, w.right - 40) + 'px'; el.style.top = clamp((1 - v.y) / 2 * innerHeight - 16, w.top + 18, w.bottom - 18) + 'px'; const t = metres(toPin(hole, ball)) + ' m'; if (el.textContent !== t) el.textContent = t;
  renderer.render(scene, camera);
}

// ---------- hands ----------
const steer = a => { if (state !== 'aim') return; aim = a; plan(); };
$('rail').addEventListener('submit', e => { e.preventDefault(); audio(); strike(); });
$('power').addEventListener('input', e => { if (state !== 'aim') return setPower(power); setPower(e.target.value / 100); plan(); });
$('aim').addEventListener('input', e => steer(base - e.target.value * DEG));
for (const r of document.querySelectorAll('input[name=club]')) r.addEventListener('change', () => { if (state !== 'aim') return choose(club); choose(+r.value); setPower(club === 4 ? .5 : suit()); plan(); });
$('over').addEventListener('click', () => look(!above)); $('next').addEventListener('click', () => { play(course + 1); canvas.focus({ preventScroll: true }); });
let grip = null; canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); grip = { id: e.pointerId, x: e.clientX }; });
canvas.addEventListener('pointermove', e => { if (grip?.id !== e.pointerId) return; steer(aim - (e.clientX - grip.x) * (ball.on === 'green' ? .0016 : .0022)); grip.x = e.clientX; }); for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { grip = null; });
canvas.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const fine = e.shiftKey ? .2 : 1, c = '12345'.indexOf(e.key);
  if (e.key === 'ArrowLeft') steer(aim + .01 * fine); else if (e.key === 'ArrowRight') steer(aim - .01 * fine); else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (state === 'aim') { setPower(power + (e.key === 'ArrowUp' ? .01 : -.01)); plan(); } } else if (e.key === 'Enter' || e.key === ' ') { audio(); if (!e.repeat) strike(); } else if (c >= 0 && state === 'aim') { choose(c); setPower(c === 4 ? .5 : suit()); plan(); } else return; e.preventDefault();
});
const asked = () => { const n = parseInt(location.hash.slice(1), 10); return n > 0 && n < 1e6 ? n : 1; }; addEventListener('hashchange', () => { if (asked() !== course) play(asked()); });

let last = performance.now(), owed = 0;
function frame(t) { requestAnimationFrame(frame); const dt = clamp((t - last) / 1000, 0, .05); last = t; if (state === 'go') { owed += dt * 1.15; while (owed > 1 / 240 && state === 'go') { tick(1 / 240); owed -= 1 / 240; } } show(dt); }
play(asked(), location.hash.length > 1); resize();
if (new URLSearchParams(location.search).has('test')) test(); else requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
function test() {
  const q = new URLSearchParams(location.search), kept = store.get('links-1');
  const flat = { height: () => 0, lie: () => 'fairway', trees: [], cup: { x: 999, z: 999 }, wind: { x: 0, z: 0 } }, b0 = { x: 0, y: 0, z: 0, on: 'tee', mode: 'still' }, carry = CLUBS.slice(0, 4).map(c => tryOut(flat, b0, c, 1, 0, undefined, true).z);
  console.assert(carry[0] > 190 && carry[0] < 225 && carry.every((c, i) => !i || c < carry[i - 1] - 20), 'each club carries less than the one before', carry);
  const wind = s => tryOut(flat, b0, CLUBS[1], 1, 0, s, true); console.assert(wind({ x: 0, z: 6 }).z > carry[1] + 8 && wind({ x: 0, z: -6 }).z < carry[1] - 8 && wind({ x: 6, z: 0 }).x > 5, 'a following wind carries it on, a head wind holds it, a side wind takes it across');
  const putt = tryOut({ ...flat, lie: () => 'green' }, { ...b0, on: 'green' }, CLUBS[4], .5, 0); console.assert(Math.abs(putt.z - 4.75 ** 2 / (2 * LIE.green.drag * PULL)) < .1, 'a putt on the flat runs as far as the line says', putt.z);
  for (const c of [1, 2, 77]) { let par = 0; for (let n = 0; n < HOLES; n++) { const h = makeHole(c, n); par += h.par; console.assert(h.lie(h.cup.x, h.cup.z) === 'green' && h.lie(0, 0) === 'tee' && h.trees.every(t => !['green', 'water', 'fairway', 'tee'].includes(h.lie(t.x, t.z))), `course ${c}, hole ${n + 1} is laid out sensibly`); const s = tryOut(h, { x: h.cup.x + .5, z: h.cup.z, y: h.cup.y, on: 'green', mode: 'still' }, CLUBS[4], .12, -Math.PI / 2); console.assert(s.mode === 'in', 'a tap from half a metre goes in', c, n, s.x, s.z); } console.assert(par === 35, 'and nine holes make thirty-five', par); }
  console.assert(makeHole(5, 3).length === makeHole(5, 3).length && makeHole(5, 3).height(10, 50) === makeHole(5, 3).height(10, 50) && makeHole(5, 3).height(10, 50) !== makeHole(6, 3).height(10, 50), 'a number is always the same course');
  play(1, false); ball = { ...newBall(hole), x: hole.cup.x, z: hole.cup.z - .8, on: 'green' }; ball.y = hole.height(ball.x, ball.z); strokes = 2; ready(); console.assert(club === 4, 'on the green it hands you the putter'); setPower(.16); aim = bearing(hole, ball); strike(); while (state === 'go') tick(1 / 240); console.assert(state === 'in' && card.length === 1 && card[0].n === 3, 'holing out goes on the card', state, JSON.stringify(card));
  if (kept !== null) store.set('links-1', kept); play(1, false); console.log('LINKS SELFTEST DONE', $('readout').textContent);
  // to look at: index.html?test&hole=3&at=green | &shot=2.5 | &map
  if (q.get('hole')) { k = q.get('hole') - 1; tee(); } if (q.get('at') === 'green') { ball = { ...newBall(hole), x: hole.cup.x + 5, z: hole.cup.z - 6, on: 'green' }; ball.y = hole.height(ball.x, ball.z); strokes = 2; ready(); } if (q.has('map')) look(true); resize(); snap = true; show(.016);
  const s = +q.get('shot'); if (s) { strike(); for (let i = 0; i < s * 60 && state === 'go'; i++) { for (let j = 0; j < 4; j++) if (state === 'go') tick(1 / 240); see(1 / 60); } show(.016); }
}
