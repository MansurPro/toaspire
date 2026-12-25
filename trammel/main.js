// Trammel: two shuttles on one rod, each shut in its own straight groove, the grooves crossing at right angles. Neither shuttle can do anything
// but slide to and fro, yet a pen further along the rod draws an ellipse: half its length is the pen's distance from the far shuttle, half its width its distance from the near one.
// Plain 2D canvas, no libraries. Millimetres; the grooves cross at (0, 0), y upward.

// Where everything is when the rod has turned through t: the shuttle in the upright groove, the one in the level groove, and the pen.
export function pose(apart, pen, t) {
  const c = Math.cos(t), s = Math.sin(t);
  return { up: [0, apart * s], level: [apart * c, 0], pen: [pen * c, (apart - pen) * s] };
}
// The ellipse it draws: half its length and half its width.
export const halves = (apart, pen) => [pen, pen - apart];
// How far from round: 0 for a circle, towards 1 as it flattens.
export const flat = (apart, pen) => Math.sqrt(1 - ((pen - apart) / pen) ** 2);
// The turn of the rod that puts the pen nearest a point.
export const toward = (apart, pen, x, y) => Math.atan2(-y / (pen - apart), x / pen);
// The orbit nearest in shape, for a sense of scale.
export const ORBITS = [['a circle', 0], ["the Earth's orbit", .017], ["Mars's orbit", .093], ["Mercury's orbit", .206], ["Pluto's orbit", .249], ['the orbit of the comet Encke', .848], ["the orbit of Halley's comet", .967]];
export const like = e => ORBITS.reduce((best, o) => (Math.abs(o[1] - e) < Math.abs(best[1] - e) ? o : best));
// Said of an ellipse: the orbit it matches, if one is within a twentieth; otherwise where it falls among them.
export const among = e => { const o = like(e); return Math.abs(o[1] - e) <= .05 ? `About as flat as ${o[0]}.` : e < .8 ? "Flatter than any planet's orbit, rounder than a comet's." : 'As flat as the path of a comet.'; };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), N = 360;
let apart = 60, pen = 130, t = .6, going = false, away = false, drag = false, seen = new Uint8Array(N), round = false, touched = false, summed = '', shown = '', spoken = '', geo = {};

function tell(line) {
  const [a, b] = halves(apart, pen), e = flat(apart, pen), text = `<span>${2 * a} mm long, ${2 * b} mm wide</span> <span>shuttles ${apart} mm apart</span> <span>eccentricity ${e.toFixed(2)}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('penv').textContent = `${pen} mm`; $('pen').setAttribute('aria-valuetext', `${pen} millimetres from the far shuttle; the ellipse is ${2 * a} long and ${2 * b} wide`);
  $('apartv').textContent = `${apart} mm`; $('apart').setAttribute('aria-valuetext', `${apart} millimetres; the ellipse is ${2 * a} long and ${2 * b} wide`);
  $('go').textContent = going ? 'Hold' : 'Turn';
  $('pinFar').textContent = `${pen} to the pen`; $('pinNear').textContent = `${pen - apart} to the pen`;
  if (line && line !== spoken) $('said').textContent = spoken = line;
  canvas.setAttribute('aria-label', `Two straight grooves crossing at right angles, a shuttle in each, and a rod through both shuttles with a pen ${pen} millimetres from the far one and ${pen - apart} from the near one. ${round ? 'The pen has drawn' : 'The pen is drawing'} an ellipse ${2 * a} millimetres long and ${2 * b} wide.`);
}
const opening = () => 'Drag the pen round, use the left and right keys, or press Turn. Each shuttle can only slide to and fro in its groove.';
function fresh(line) { seen = new Uint8Array(N); round = false; summed = ''; tell(line); draw(); }
// The rod turns to t; the pen marks where it has been.
function turnTo(to) {
  let d = to - t; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
  if (!(drag && Math.abs(d) > 1)) for (let i = 0, steps = Math.ceil(Math.abs(d) / (Math.PI / N)) + 1; i <= steps; i++) { const u = t + d * i / steps; seen[((Math.floor(u / (2 * Math.PI) * N) % N) + N) % N] = 1; }
  t += d;
  if (!round && seen.every(Boolean)) { round = true; const [a, b] = halves(apart, pen); tell(summed = `All the way round: an ellipse twice as long as the pen is from the far shuttle (2 × ${a} mm) and twice as wide as it is from the near one (2 × ${b} mm). ${among(flat(apart, pen))}`); }
  draw();
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  geo = { cx: (left + right) / 2, cy: (top + bottom) / 2, k: Math.min((right - left) / 336, (bottom - top) / 296) };      // room for the longest and the widest ellipse the ranges allow
  draw();
}
function draw() {
  const { cx, cy, k } = geo; if (!k) return;
  const X = p => cx + p[0] * k, Y = p => cy - p[1] * k, { up, level, pen: P } = pose(apart, pen, t), line = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); ctx.stroke(); };
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  const g = Math.max(7, Math.min(12, 5 * k)), far = 100 * k + 2 * g + 4;      // the grooves: two slots as long as the shuttles can ever travel and a shuttle's length over, crossing in the middle
  for (const s of [-1, 1]) { line(cx - far, cy + s * g, cx - g, cy + s * g); line(cx + g, cy + s * g, cx + far, cy + s * g); line(cx + s * g, cy - far, cx + s * g, cy - g); line(cx + s * g, cy + g, cx + s * g, cy + far); }
  for (const s of [-1, 1]) { line(cx + s * far, cy - g, cx + s * far, cy + g); line(cx - g, cy + s * far, cx + g, cy + s * far); }
  ctx.strokeStyle = PIECE; ctx.lineWidth = 3; ctx.beginPath();              // the playing piece: what the pen has drawn so far
  for (let j = 0; j < N; j++) if (seen[j]) { const q = pose(apart, pen, j / N * 2 * Math.PI).pen, v = pose(apart, pen, (j + 1) / N * 2 * Math.PI).pen; ctx.moveTo(X(q), Y(q)); ctx.lineTo(X(v), Y(v)); }
  ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 2;
  line(X(up), Y(up), X(P), Y(P));                                           // the rod, through both shuttles and on to the pen
  for (const [p, w, h] of [[up, 2 * g - 4, 3.4 * g], [level, 3.4 * g, 2 * g - 4]]) { ctx.fillRect(X(p) - w / 2, Y(p) - h / 2, w, h); ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(p), Y(p), 2.5, 0, 7); ctx.fill(); ctx.fillStyle = INK; }      // the shuttles, each filling its groove, with the pin the rod turns on
  ctx.fillStyle = PIECE; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(X(P), Y(P), 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK;      // the pen
  const pin = (id, x, y) => { $(id).style.left = `${x}px`; $(id).style.top = `${y}px`; };
  pin('pinFar', X(up) - g - 8, Y(up)); pin('pinNear', X(level), Y(level) + g + 8);      // beside each shuttle, clear of its groove: how far the pen is from it
}

// ---------- hands ----------
const at = e => [(e.clientX - geo.cx) / geo.k, (geo.cy - e.clientY) / geo.k];
canvas.addEventListener('pointerdown', e => {
  const P = pose(apart, pen, t).pen, [x, y] = at(e); if (!e.isPrimary || e.button > 0 || Math.hypot(x - P[0], y - P[1]) * geo.k > 44) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = true; going = false; touched = true; tell();
});
canvas.addEventListener('pointermove', e => { const P = pose(apart, pen, t).pen, [x, y] = at(e); canvas.style.cursor = drag ? 'grabbing' : Math.hypot(x - P[0], y - P[1]) * geo.k < 44 ? 'grab' : ''; if (drag && e.isPrimary) turnTo(toward(apart, pen, x, y)); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = false; });
addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); touched = true; turnTo(t + d * Math.PI / 60); });
$('go').addEventListener('click', () => { going = !going; touched = true; tell(going ? 'Turning. Watch one shuttle stop and turn back while the other is at its fastest.' : summed || 'Held.'); });
$('rail').addEventListener('input', e => {
  if (e.target.id === 'pen') pen = +e.target.value; else if (e.target.id === 'apart') apart = +e.target.value; else return;
  if (pen < apart + 10) { if (e.target.id === 'pen') apart = pen - 10; else pen = apart + 10; $('pen').value = pen; $('apart').value = apart; }      // the pen stays beyond the near shuttle
  const [a, b] = halves(apart, pen); fresh(`A clean sheet: ${2 * a} mm long and ${2 * b} wide. Half the length and half the width always differ by the shuttles' distance.`);
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  turnTo(t + dt * (still.matches ? .5 : 1.1));                               // a round in about six seconds; half that pace where less motion is asked for
}
tell(opening()); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (const [d, p] of [[60, 130], [20, 160], [100, 110]]) for (const u of [0, .7, 2, 4.4]) {
    const q = pose(d, p, u), [a, b] = halves(d, p), len = (m, n) => Math.hypot(m[0] - n[0], m[1] - n[1]);
    console.assert(q.up[0] === 0 && q.level[1] === 0 && Math.abs(len(q.up, q.level) - d) < 1e-9 && Math.abs(len(q.pen, q.up) - p) < 1e-9 && Math.abs(len(q.pen, q.level) - (p - d)) < 1e-9, 'each shuttle keeps to its groove, and the rod keeps its lengths');
    console.assert(Math.abs((q.pen[0] / a) ** 2 + (q.pen[1] / b) ** 2 - 1) < 1e-9, 'the pen is on the ellipse whose half-length is its distance from the far shuttle and whose half-width its distance from the near one');
    const back = pose(d, p, toward(d, p, q.pen[0], q.pen[1])).pen; console.assert(len(back, q.pen) < 1e-9, 'a point on the ellipse gives back the turn that reaches it');
  }
  console.assert(Math.abs(flat(60, 130) - Math.sqrt(1 - (70 / 130) ** 2)) < 1e-12 && like(.2)[0] === "Mercury's orbit" && like(.95)[0] === "the orbit of Halley's comet" && among(.25).includes('Pluto') && among(.5).startsWith('Flatter than any planet') && among(.99).includes('Halley'), 'eccentricity, and the orbit near it if there is one');
  console.log('TRAMMEL SELFTEST DONE', $('readout').textContent);
}
window.trammel = { pose, halves, flat, toward, like, turnTo, get t() { return t; }, get round() { return round; } };
