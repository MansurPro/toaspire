// Pantograph: four bars pinned into a parallelogram, one end fixed to the board. Whatever the tracer goes round, the pen goes round too, bigger.
// The pen is always on the line from the fixed pivot through the tracer, and k times as far out: that is the whole trick.
// Plain 2D canvas, no libraries. The board is in millimetres, the fixed pivot at (0, 0).

export const R = 42;                                                      // the pattern fits a circle this big
// The linkage for a copy k times the size: where the pattern sits, and the two bar lengths the tracer hangs from.
export const plan = k => { const d = 1.08 * R * (k + 1) / (k - 1), a = (d + 1.4 * R) / 2 * 1.04; return { d, a, b: a }; };
// The elbow that puts the tracer at T: the two-bar problem, bent to the given side.
export function elbow(T, a, b, side) {
  const d = Math.max(Math.abs(a - b) + 1e-6, Math.min(a + b - 1e-6, Math.hypot(T[0], T[1]))), th = Math.atan2(T[1], T[0]) + side * Math.acos((a * a + d * d - b * b) / (2 * a * d));
  return [a * Math.cos(th), a * Math.sin(th)];
}
// Every joint for a tracer at T: elbow C, the long bar's end B, the pen P, and D where the short bar meets the pen's bar.
export function links(T, k, a, b, side) {
  const C = elbow(T, a, b, side);
  return { C, B: [k * C[0], k * C[1]], P: [k * T[0], k * T[1]], D: [T[0] + (k - 1) * C[0], T[1] + (k - 1) * C[1]] };
}
// Keeps a tracer within what the bars can reach, and off the pivot, where the elbow would whip round.
export const reach = (T, a, b) => { const d = Math.hypot(T[0], T[1]) || 1, to = Math.max(Math.abs(a - b) + 4, .3 * a, Math.min(a + b - 2, d)); return [T[0] * to / d, T[1] * to / d]; };

// The patterns, as closed outlines inside the unit circle.
const SHAPES = {
  leaf: () => Array.from({ length: 72 }, (_, i) => { const t = i / 72 * 2 * Math.PI; return [Math.cos(t), .6 * Math.sin(t) * Math.sin(t / 2)]; }),
  key: () => [[-.17, -.137], [.95, -.137], [.95, .137], [.8, .137], [.8, .42], [.62, .42], [.62, .137], [.48, .137], [.48, .32], [.34, .32], [.34, .137], [-.17, .137],
    ...Array.from({ length: 33 }, (_, i) => { const t = (20 + i * 10) * Math.PI / 180; return [-.55 + .4 * Math.cos(t), .4 * Math.sin(t)]; })],
  star: () => Array.from({ length: 10 }, (_, i) => { const t = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .42 : 1; return [r * Math.cos(t), r * Math.sin(t)]; }),
};
// One of them as n points evenly spaced along the line.
export function outline(name, n) {
  const p = SHAPES[name](), seg = p.map((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), total = seg.reduce((s, v) => s + v, 0), out = [];
  for (let i = 0, k = 0, at = 0; i < n; i++) { const want = i / n * total; while (at + seg[k] < want) at += seg[k++]; const f = (want - at) / seg[k], a = p[k], b = p[(k + 1) % p.length]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  return out;
}
// A fresh tally, and one traced point marked on it: how far it was from the line, and which of the line's points it passed within tol.
export const tally = n => ({ seen: new Uint8Array(n), sum: 0, n: 0 });
export function mark(tal, p, pts, tol, w = 1) {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ux = b[0] - a[0], uy = b[1] - a[1], f = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1)));
    best = Math.min(best, Math.hypot(a[0] + ux * f - p[0], a[1] + uy * f - p[1])); if (Math.hypot(a[0] - p[0], a[1] - p[1]) <= tol) tal.seen[i] = 1;
  }
  tal.sum += best * w; tal.n += w; return tal;
}
export const round = tal => tal.seen.reduce((s, v) => s + v, 0) / tal.seen.length;         // how much of the outline has been gone round
export const wander = tal => tal.n ? tal.sum / tal.n : 0;                                  // how far off the line on the average, each stretch of the hand's path weighed by its length
// How to lay the board in a window W by H: which way the pattern lies from the pivot and which way the elbow bends, to draw it all as large as it will go.
export function fit(k, W, H, keep) {
  const { d, a, b } = plan(k); let best = null;
  for (const side of keep ? [keep.side] : [-1, 1]) for (let deg = keep ? keep.deg : -90; deg <= (keep ? keep.deg : 90); deg += 15) {
    const c = [d * Math.cos(deg * Math.PI / 180), d * Math.sin(deg * Math.PI / 180)]; let x0 = -30, x1 = 30, y0 = -14, y1 = 44;      // room round the pivot for its name
    const add = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    add(k * (c[0] - R) - 8, k * (c[1] - R) - 8); add(k * (c[0] + R) + 8, k * (c[1] + R) + 8);
    for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * Math.PI, B = links([c[0] + 1.1 * R * Math.cos(t), c[1] + 1.1 * R * Math.sin(t)], k, a, b, side).B; add(B[0] - 8, B[1] - 8); add(B[0] + 8, B[1] + 8); }
    const s = Math.min(W / (x1 - x0), H / (y1 - y0));
    if (!best || s > best.s + 1e-9) best = { s, side, deg, c, ox: (W - (x1 - x0) * s) / 2 - x0 * s, oy: (H - (y1 - y0) * s) / 2 - y0 * s };
  }
  return best;
}

const $ = id => document.getElementById(id), canvas = $('board'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const TIMES = { 1.5: 'half as big again', 2: 'twice the size', 3: 'three times the size' }, N = 160, KEY = 'pantographBest';
const coarse = matchMedia('(pointer: coarse)'), GRIP = 40;
let lifted = false, k = 2, shape = 'leaf', pen = true, lay = null, box = [0, 0, 1, 1], pts = [], T = [0, 0], strokes = [], tal = tally(N), done = false, drag = null, shown = '', asked = 0, half = false;
let best = {}; try { best = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window: no bests kept */ }

const tol = () => Math.max(3, 7 / lay.s);                                 // near enough to count as on the line: 3 mm, or a finger's wobble on a small screen
function tell(line) {
  const part = Math.round(round(tal) * 100), off = wander(tal) * k, b = best[k + shape];
  const text = `<span>${TIMES[k]}</span> <span>${part}% of the outline</span> <span>${tal.n ? `copy ${off.toFixed(1)} mm off true` : b ? `best ${b.toFixed(1)} mm` : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  if (line) $('said').textContent = line;
  canvas.setAttribute('aria-label', `A drawing board with a pantograph: four bars pinned into a parallelogram, one end fixed. The tracer rests on a small dotted ${shape}; the pen, ${TIMES[k]} as far from the fixed pivot, has drawn ${part} per cent of the ${shape} enlarged${done ? ', and the true outline is laid over the copy' : ''}.`);
}
function fresh(line) {
  const { a, b } = plan(k); pts = outline(shape, N).map(p => [lay.c[0] + R * p[0], lay.c[1] + R * p[1]]);
  strokes = []; tal = tally(N); done = half = false; asked = 0; T = reach(pts[0], a, b);
  tell(line ?? `Drag the tracer round the dotted ${shape}, or use the arrow keys. The pen draws it ${TIMES[k]}.`); draw();
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 10, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 10, left = 12, right = (side ? rail.left : innerWidth) - 12;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const was = lay; box = [left, top, right - left, bottom - top]; lay = fit(k, box[2], box[3], was && tal.n ? was : null);      // once anything is drawn the board keeps its lie, whatever the window does
  if (!was || was.deg !== lay.deg || was.side !== lay.side) fresh(); else draw();
}
const X = p => box[0] + lay.ox + p[0] * lay.s, Y = p => box[1] + lay.oy + p[1] * lay.s;
function draw() {
  if (!lay) return;
  const { a, b } = plan(k), { C, B, P, D } = links(T, k, a, b, lay.side), O = [0, 0], line = (...ps) => { ctx.beginPath(); ps.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X(p), Y(p))); ctx.stroke(); };
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = ctx.fillStyle = INK;
  ctx.save(); ctx.setLineDash([1, 6]); ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X(p), Y(p))); ctx.closePath(); ctx.stroke(); ctx.restore();      // the pattern, dotted
  ctx.strokeStyle = PIECE; ctx.lineWidth = 3; for (const s of strokes) { ctx.beginPath(); s.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X(p), Y(p))); ctx.stroke(); }      // the playing piece: what the pen has drawn
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  if (done) { ctx.save(); ctx.setLineDash([6, 6]); ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X([p[0] * k, p[1] * k]), Y([p[0] * k, p[1] * k]))); ctx.closePath(); ctx.stroke(); ctx.restore(); }      // the true outline, laid over the copy when it is finished
  line(O, B); line(B, P); line(C, T); line(T, D);                          // the four bars
  for (const p of [C, B, D]) { ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(p), Y(p), 5, 0, 7); ctx.fill(); ctx.stroke(); }      // the three loose pins
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(X(O), Y(O), 9, 0, 7); ctx.fill(); ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(O), Y(O), 3, 0, 7); ctx.fill();      // the fixed pivot
  if (coarse.matches) { line(T, [T[0], T[1] + (GRIP - 12) / lay.s]); ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(T), Y(T) + GRIP, 12, 0, 7); ctx.fill(); ctx.stroke(); }      // a handle to hold it by, so a finger never covers the point
  ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(T), Y(T), 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(X(T), Y(T), 2.5, 0, 7); ctx.fill();      // the tracer: a ring and a point
  ctx.fillStyle = pen ? PIECE : GROUND; ctx.strokeStyle = PIECE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(P), Y(P), 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 2;      // the pen: hollow when it is lifted
  const lab = (id, p, dy) => { $(id).style.cssText = `left:${X(p)}px;top:${Y(p) + dy}px`; };
  lab('pinO', O, 14); lab('pinT', T, -36); lab('pinP', P, -34);
}
// The tracer goes to T, kept where the pen stays on the board; with the pen down the pen draws, and until the outline is closed the tally is kept.
function move(to, hop) {
  const { a, b } = plan(k), from = T, m = 10 / lay.s, lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  T = reach([lim(to[0], (m - lay.ox / lay.s) / k, ((box[2] - lay.ox) / lay.s - m) / k), lim(to[1], (m - lay.oy / lay.s) / k, ((box[3] - lay.oy) / lay.s - m) / k)], a, b);
  if (!pen) return tell(), draw();
  if (hop || lifted || !strokes.length) strokes.push(hop ? [] : [[from[0] * k, from[1] * k]]);      // a hop or a lowered pen begins a new line
  lifted = false; const s = strokes[strokes.length - 1], end = s[s.length - 1];
  if (!end || Math.hypot(end[0] - T[0] * k, end[1] - T[1] * k) > .6) s.push([T[0] * k, T[1] * k]);      // a point for every stretch travelled, none for a hand at rest
  const len = Math.hypot(T[0] - from[0], T[1] - from[1]);
  if (!done && !hop && len > 0) {                                           // a hop is a lift: it marks nothing
    const steps = Math.ceil(len / 1.5); for (let i = 1; i <= steps; i++) mark(tal, [from[0] + (T[0] - from[0]) * i / steps, from[1] + (T[1] - from[1]) * i / steps], pts, tol(), len / steps);
    const part = round(tal);
    if (part >= .97) {
      done = true; const off = wander(tal) * k, was = best[k + shape];
      if (!(was <= off)) { best[k + shape] = off; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } }
      return tell(`All the way round the ${shape}. Your hand strayed ${wander(tal).toFixed(1)} mm on average, so the copy is ${off.toFixed(1)} mm off true.${was <= off ? ` Your best is ${was.toFixed(1)} mm.` : was ? ' Your truest yet.' : ''}`), draw();
    }
    if (part >= .5 && !half) { half = true; return tell('Half way round.'), draw(); }
  }
  tell(); draw();
}

// ---------- hands ----------
const world = e => [(e.clientX - box[0] - lay.ox) / lay.s, (e.clientY - box[1] - lay.oy) / lay.s];
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button > 0 || e.clientY < box[1] - 20 || e.clientY > box[1] + box[3] + 20) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ }
  const w = world(e), touch = e.pointerType === 'touch', g = touch ? GRIP / lay.s : 0, near = Math.hypot(w[0] - T[0], w[1] - g - T[1]) * lay.s < (touch ? 40 : 30);
  drag = near ? [T[0] - w[0], T[1] - w[1]] : [0, -g];      // take the tracer where it is (a finger takes its handle); elsewhere it hops there, standing above the finger so it can be seen
  if (!near) move([w[0] + drag[0], w[1] + drag[1]], true);
});
canvas.addEventListener('pointermove', e => { if (drag && e.isPrimary) { const w = world(e); move([w[0] + drag[0], w[1] + drag[1]]); } });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });
addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!d || e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
  e.preventDefault(); const by = e.shiftKey ? 4 : 1; move([T[0] + d[0] * by, T[1] + d[1] * by]);
});
// A drawing begun is not thrown away on one press.
const sure = what => { if (round(tal) < .1 || done || performance.now() - asked < 3000) return true; asked = performance.now(); tell(`Press again to ${what}: the drawing on the sheet will go.`); return false; };
$('rail').addEventListener('change', e => {
  const { name, value } = e.target;
  if (name !== 'size' && name !== 'shape') return;
  if (!sure(name === 'size' ? 'change the size' : 'change the pattern')) { document.querySelector(`input[name=${name}][value="${name === 'size' ? k : shape}"]`).checked = true; return; }
  if (name === 'size') { k = +value; lay = fit(k, box[2], box[3]); } else shape = value;
  fresh();
});
$('pen').addEventListener('click', () => { pen = !pen; lifted = true; $('pen').setAttribute('aria-pressed', pen); tell(pen ? 'Pen down: it draws as the tracer moves.' : 'Pen up: the tracer moves and nothing is drawn.'); draw(); });
$('rail').addEventListener('submit', e => { e.preventDefault(); if (sure('take a clean sheet')) fresh(`A clean sheet. Drag the tracer round the dotted ${shape}.`); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (const kk of [1.5, 2, 3]) {
    const { d, a, b } = plan(kk), t = [d + 20, -30], { C, B, P, D } = links(t, kk, a, b, 1), len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    console.assert(Math.abs(len(C, [0, 0]) - a) < 1e-9 && Math.abs(len(C, t) - b) < 1e-9, 'the elbow keeps both bars their length');
    console.assert(Math.abs(P[0] - kk * t[0]) < 1e-9 && Math.abs(P[0] * t[1] - P[1] * t[0]) < 1e-6, 'pivot, tracer and pen in one line, the pen k times as far out');
    console.assert(Math.abs(len(B, P) - kk * b) < 1e-9 && Math.abs(len(D, B) - b) < 1e-9 && Math.abs(len(D, t) - (kk - 1) * a) < 1e-9 && Math.abs(len(D, P) - (kk - 1) * b) < 1e-9, 'the four pins make a parallelogram, and its far corner lies on the pen\'s bar');
    console.assert(kk * (d - R) > d + R && a + b > d + 1.2 * R, 'the copy clears the pattern, and the tracer reaches all of it');
    const f = fit(kk, 900, 400), g = fit(kk, 360, 380); console.assert(f.s > .5 && g.s > .4 && [f, g].every((l, i) => { const [W, H] = i ? [360, 380] : [900, 400], px = l.ox + kk * (l.c[0] + R) * l.s, py = l.oy + kk * (l.c[1] + R) * l.s; return px <= W + 1e-6 && py <= H + 1e-6 && l.ox >= 0 && l.oy >= 0; }), 'the board fits a wide window and a narrow one');
  }
  for (const name of Object.keys(SHAPES)) {
    const o = outline(name, 120), gaps = o.map((p, i) => Math.hypot(p[0] - o[(i + 1) % 120][0], p[1] - o[(i + 1) % 120][1]));
    console.assert(o.every(p => Math.hypot(p[0], p[1]) <= 1.0001) && Math.max(...gaps) < 1.6 * Math.min(...gaps.filter(v => v > 1e-9)) + .02, `the ${name} sits inside the unit circle with its points evenly spaced`);
    const t = tally(120); o.forEach(p => mark(t, p, o, .01)); const mids = tally(120); o.forEach((p, i) => mark(mids, [(p[0] + o[(i + 1) % 120][0]) / 2, (p[1] + o[(i + 1) % 120][1]) / 2], o, .01)); console.assert(wander(mids) < 1e-12, 'between two of the line\'s points is still on the line');
    console.assert(round(t) === 1 && wander(t) < 1e-12, 'a hand that never leaves the line goes all the way round with no wander');
    const u = tally(120); o.slice(0, 60).forEach(p => mark(u, [p[0] + .05, p[1]], o, .08)); console.assert(round(u) > .45 && round(u) < .62 && wander(u) > .015 && wander(u) <= .05 + 1e-9, 'half the line, a little to one side, is half the outline with that much wander');
  }
  console.assert(Math.abs(Math.hypot(...reach([1000, 0], 100, 100)) - 198) < 1e-9 && Math.abs(Math.hypot(...reach([.5, 0], 100, 100)) - 30) < 1e-9, 'the tracer stops where the bars run out');
  console.log('PANTOGRAPH SELFTEST DONE', $('readout').textContent);
}
window.pantograph = { plan, elbow, links, reach, outline, tally, mark, round, wander, fit, move, get T() { return T; }, get pts() { return pts; }, get done() { return done; }, get k() { return k; } };
