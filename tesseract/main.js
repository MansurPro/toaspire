// Tesseract: six squares in a cross fold up into a cube. Eight cubes in a cross fold up, through a direction nobody can point in, into a tesseract.
// The page does the folding in four dimensions and shows the shadow: what is far off in the fourth direction is drawn smaller, as far things are.
// Plain 2D canvas, no libraries. Points are [x, y, z, w]; every cube has edge 2.

// The eight cubes: each holds one coordinate fixed at +1 or -1. The first is the one the rest are hinged to; the last is the one that hangs from the bottom of the cross.
export const CELLS = [[3, -1], [0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1], [3, 1]];
// A cube's eight corners, folded up, and its twelve edges as pairs of corners.
export const corners = ([axis, sign]) => Array.from({ length: 8 }, (_, n) => { const free = [0, 1, 2, 3].filter(i => i !== axis), p = [0, 0, 0, 0]; p[axis] = sign; free.forEach((i, b) => { p[i] = n >> b & 1 ? 1 : -1; }); return p; });
export const EDGES = Array.from({ length: 8 }, (_, a) => [1, 2, 4].filter(b => !(a & b)).map(b => [a, a | b])).flat();
// Where a corner of a cube is when the folding has got as far as t (0 the cross, 1 the tesseract).
// The six cubes round the middle one swing a quarter turn about the square they share with it; the eighth swings with the bottom cube and as much again about the square it shares with that.
export function fold([axis, sign], p, t) {
  const f = (1 - t) * Math.PI / 2, out = [...p];
  if (axis < 3) { out[axis] = sign * (1 + (p[3] + 1) * Math.sin(f)); out[3] = -1 + (p[3] + 1) * Math.cos(f); }
  else if (sign > 0) { out[1] = -1 - 2 * Math.sin(f) + (p[1] + 1) * Math.cos(2 * f); out[3] = -1 + 2 * Math.cos(f) + (p[1] + 1) * Math.sin(2 * f); }
  return out;
}
// The shadow in ordinary space: things further off in the fourth direction come out smaller.
export const FAR = 3, shadow = p => { const s = FAR / (FAR + p[3]); return [p[0] * s, p[1] * s, p[2] * s]; };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), BASE = CELLS.map(corners);
let t = 0, aim = 0, yaw = .6, pitch = .38, spinning = !still.matches, touched = false, drag = null, away = false, spoken = '', geo = {};

let told = '';
function tell() {
  const pc = Math.round(t * 100), word = (aim === 1 && t < 1) || (aim === 0 && t > 0) ? 'Hold' : t === 1 ? 'Unfold' : 'Fold up', sig = `${pc} ${t === 1} ${word} ${touched}`;
  if (sig === told) return; told = sig;                                     // nothing on the page is rewritten unless it has changed
  $('readout').innerHTML = `<span>${t === 0 ? 'unfolded: eight cubes in a cross' : t === 1 ? 'folded: a tesseract' : `folding, ${pc}%`}</span> <span>${t === 1 ? '16 corners, 32 edges, 24 squares, 8 cubes' : 'the cross: 36 corners, 68 edges, 41 squares, 8 cubes'}</span>`;
  $('foldv').textContent = `${pc}%`; $('fold').value = pc; $('fold').setAttribute('aria-valuetext', t === 0 ? 'unfolded: eight cubes in a cross' : t === 1 ? 'folded up: a tesseract' : `${pc} per cent folded`);
  $('go').textContent = word;
  const line = t === 0 ? `Eight cubes in a cross: a tesseract laid open, as six squares in a cross are a cube laid open. Fold it up.${touched ? '' : ' Drag to look round.'}`
    : t === 1 ? 'Folded: every square now joins two cubes, and the counts have dropped. The small yellow cube is as big as the rest, only far off in the fourth direction.'
      : 'Each cube swings on a square it shares with its neighbour, into a direction we cannot point in. Nothing bends; the far faces only look smaller.';
  if (line !== spoken) $('said').textContent = spoken = line;
  canvas.setAttribute('aria-label', (t === 0 ? 'Eight wire cubes joined face to face in a cross: one in the middle, one on each of its six faces, and an eighth, yellow, below the bottom one.' : t === 1 ? 'The shadow of a tesseract: a large wire cube with a small yellow cube inside it, their corners joined, six squashed cubes filling the space between.' : `Eight wire cubes part way through folding into a tesseract, ${pc} per cent of the way; the outer cubes lean inward and taper, the yellow one swinging up from below.`) + ' Drag or use the arrow keys to look round it.');
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  geo = { cx: (left + right) / 2, cy: (top + bottom) / 2, hw: (right - left) / 2, hh: (bottom - top) / 2 };
  draw();
}
function draw() {
  const { cx, cy, hw, hh } = geo; if (!hw) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  const cyaw = Math.cos(yaw), syaw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), all = BASE.map((cell, c) => cell.map(p => fold(CELLS[c], p, t))), e = t * t * (3 - 2 * t), lift = -1.5 * (1 - e);
  const open = Math.min(hw / 5.3, hh / 6.5), k = open * (1 + e * (Math.min(1.5, Math.min(hw, hh) / 2.75 / open) - 1));      // sized to hold the cross, which is taller than wide; the view comes at most half as close again as it folds, so the cubes can still be seen to dwindle
  const see = p => { const [x, y, z] = shadow(p), y1 = y - lift, x2 = x * cyaw + z * syaw, z2 = -x * syaw + z * cyaw; return [cx + x2 * k, cy - (y1 * cp - z2 * sp) * k]; };
  BASE.forEach((cell, c) => {
    if (c === 7) return; const pts = all[c].map(see);
    ctx.strokeStyle = INK; ctx.beginPath(); for (const [a, b] of EDGES) { ctx.moveTo(...pts[a]); ctx.lineTo(...pts[b]); } ctx.stroke();
  });
  const pts = all[7].map(see); ctx.strokeStyle = PIECE; ctx.lineWidth = 3; ctx.beginPath(); for (const [a, b] of EDGES) { ctx.moveTo(...pts[a]); ctx.lineTo(...pts[b]); } ctx.stroke();      // the playing piece: the eighth cube, drawn last so it can be followed all the way in
}

// ---------- hands ----------
const touch = () => { if (!touched || spinning) { touched = true; spinning = false; tell(); } };      // the slow turn stops for good at the first touch of anything
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still turns */ } drag = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => { if (!drag || !e.isPrimary) return; touch(); yaw += (e.clientX - drag[0]) / 160; pitch = Math.max(-1.4, Math.min(1.4, pitch + (e.clientY - drag[1]) / 160)); drag = [e.clientX, e.clientY]; draw(); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });
canvas.addEventListener('keydown', e => { const d = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (!d || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); touch(); yaw += d[0]; pitch = Math.max(-1.4, Math.min(1.4, pitch + d[1])); draw(); });
$('go').addEventListener('click', () => {
  spinning = false; const moving = (aim === 1 && t < 1) || (aim === 0 && t > 0);
  if (moving) aim = t; else aim = t === 1 ? 0 : 1;
  if (still.matches && aim !== t) t = aim;                                  // where less motion is asked for, it is simply folded or unfolded
  tell(); draw();
});
$('rail').addEventListener('input', e => { if (e.target.id !== 'fold') return; spinning = false; t = aim = +e.target.value / 100; tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away) return;
  let moved = false;
  if (aim !== t) { const step = dt / 4; t = Math.abs(aim - t) <= step ? aim : t + Math.sign(aim - t) * step; tell(); moved = true; }      // four seconds to fold or unfold
  if (spinning && !drag) { yaw += dt * .18; moved = true; }
  if (moved) draw();
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const key = p => p.map(v => Math.round(v * 1e6) / 1e6).join(), len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const folded = BASE.flatMap((cell, c) => cell.map(p => fold(CELLS[c], p, 1))); console.assert(new Set(folded.map(key)).size === 16 && folded.every(p => p.every(v => Math.abs(Math.abs(v) - 1) < 1e-9)), 'folded, the eight cubes share the sixteen corners of a tesseract');
  const edges = new Set(BASE.flatMap((cell, c) => EDGES.map(([a, b]) => [key(fold(CELLS[c], cell[a], 1)), key(fold(CELLS[c], cell[b], 1))].sort().join(' | ')))); console.assert(EDGES.length === 12 && edges.size === 32, 'a cube has twelve edges, and the tesseract thirty-two');
  const open = BASE.map((cell, c) => cell.map(p => fold(CELLS[c], p, 0))), mid = c => [0, 1, 2].map(i => open[c].reduce((s, p) => s + p[i], 0) / 8).map(v => Math.round(v)).join();
  console.assert(open.flat().every(p => Math.abs(p[3] + 1) < 1e-9) && CELLS.map((_, c) => mid(c)).join(' ') === '0,0,0 2,0,0 -2,0,0 0,2,0 0,-2,0 0,0,2 0,0,-2 0,-4,0', 'unfolded, all eight lie in ordinary space as a cross: one in the middle, six round it, one below the bottom');
  for (const u of [0, .37, .8, 1]) console.assert(BASE.every((cell, c) => EDGES.every(([a, b]) => Math.abs(len(fold(CELLS[c], cell[a], u), fold(CELLS[c], cell[b], u)) - 2) < 1e-9)), 'no cube is bent or stretched at any stage of the folding');
  console.assert(Math.abs(shadow([1, 1, 1, -1])[0] - 1.5) < 1e-12 && Math.abs(shadow([1, 1, 1, 1])[0] - .75) < 1e-12, 'the cube nearest in the fourth direction casts the big shadow, the farthest the small one');
  console.log('TESSERACT SELFTEST DONE', $('readout').textContent);
}
window.tesseract = { CELLS, corners, EDGES, fold, shadow, get t() { return t; }, set t(v) { t = aim = v; tell(); draw(); } };
