// Cam: a shaped disc on a turning shaft, and a rod resting on its rim. As the disc turns, the rod rises and falls by exactly the rim's
// distance from the shaft at the point under it: the cam is a motion written down as a shape. Pull the rim in or out at twelve places and
// the rod's rise, drawn beside it over one whole turn, changes to match. Plain 2D canvas, no libraries. Radii in units of the largest allowed.

export const N = 12, LEAST = .35, MOST = 1;
// The rim's radius at an angle (in turns, 0 to 1), from twelve radii set evenly round it, joined smoothly and all the way round. The join never
// overshoots: at a ring that is a high or low spot the rim runs level, and between two rings it stays between their radii.
export function rim(r, turn) {
  const u = ((turn % 1) + 1) % 1 * N, i = Math.floor(u) % N, f = u - Math.floor(u), p = k => r[(i + k + N) % N];
  const slope = k => { const a = p(k) - p(k - 1), b = p(k + 1) - p(k); if (a * b <= 0) return 0; const m = (a + b) / 2, cap = 3 * Math.min(Math.abs(a), Math.abs(b)); return Math.sign(m) * Math.min(Math.abs(m), cap); };
  const f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * p(0) + (f3 - 2 * f2 + f) * slope(0) + (-2 * f3 + 3 * f2) * p(1) + (f3 - f2) * slope(1);
}
// How high the rod's foot stands when the cam has turned so far: the rim's radius at the place that has come round under it.
export const lift = (r, turned) => rim(r, turned);      // the cam turns so that the rim comes under the rod in the order it is numbered
// The whole rise: highest less lowest over one turn.
export function rise(r) { let lo = Infinity, hi = -Infinity; for (let k = 0; k < 240; k++) { const v = rim(r, k / 240); if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; }
export const SHAPES = {
  round: Array(N).fill(.7),
  egg: Array.from({ length: N }, (_, k) => .68 + .3 * Math.cos(2 * Math.PI * k / N)),
  snail: Array.from({ length: N }, (_, k) => .42 + .56 * k / (N - 1)),
  heart: Array.from({ length: N }, (_, k) => .42 + .56 * (1 - Math.abs(k - N / 2) / (N / 2))),
};

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)');
let r = [...SHAPES.egg], shape = 'egg', turned = 0, going = false, away = false, drag = -1, active = 0, shown = '', spoken = '', geo = {};

const cm = v => `${(v * 10).toFixed(1)} cm`;
function tell(line) {
  const now = lift(r, turned), all = rise(r), text = `<span>rod ${cm(now)} above the shaft</span> <span>whole rise ${cm(all)}</span> <span>${Math.round((((turned % 1) + 1) % 1) * 12) % 12} twelfths round</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('go').textContent = going ? 'Hold' : still.matches ? 'A twelfth on' : 'Turn';
  const said = line ?? (all < .012 ? 'A round cam, true on its shaft, lifts nothing: the rod stands still however fast it turns.'
    : shape === 'egg' ? 'An egg: the rod rises and falls once a turn, easily. Pull the rim in or out at any of the twelve rings and the curve follows.'
      : shape === 'snail' ? 'A snail: a slow steady rise for eleven twelfths of the turn, then it falls back in the last. Turned the other way it would jam.'
        : shape === 'heart' ? 'A heart: up at a steady pace for nearly half a turn and down at the same pace, turning quickly at top and bottom.'
          : `Your own cam: the rod rises ${cm(all)} in all. The curve is the rim unrolled, ring for ring: what the rod does through one turn.`);
  if (said !== spoken && drag < 0) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A cam on a shaft with a rod resting on top of it, and beside it a curve of the rod's height through one turn. The rod now stands ${cm(now)} above the shaft; over a whole turn it rises and falls ${cm(all)}. Ring ${active + 1} of 12 on the rim is chosen: the left and right arrow keys choose another, and up and down pull it out and in.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, tall = W < H, k = tall ? Math.min(W / 2.5, H / 5.2) : Math.min(H / 3.9, W / 5.4);      // the cam with its rod at full rise is about 2.2 wide and 3.5 high; the chart sits beside it, or below it on a tall wall
  const cx = tall ? left + W / 2 : left + W * .5 - k * 1.5, cy = tall ? top + k * 2.55 : top + H / 2 + k * .72;
  geo = { k, cx, cy, tall, ring: Math.max(4, Math.min(7, k * .05)), chart: tall ? { x: left + 18, w: W - 36, base: cy + k * 2.3, zero: cy + k * 2.3 } : { x: cx + k * 1.5, w: Math.min(W * .42, k * 3.4), base: cy, zero: cy } }; draw();
}
function draw() {
  const { k, cx, cy, tall, chart, ring } = geo; if (!k) return; const now = lift(r, turned), focused = document.activeElement === canvas;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  const at = (turn, rad) => { const a = (turn - turned) * 2 * Math.PI - Math.PI / 2; return [cx + rad * k * Math.cos(a), cy + rad * k * Math.sin(a)]; };      // a place on the cam, carried round with it; turn 0 starts at the top
  ctx.beginPath(); for (let i = 0; i <= 240; i++) { const p = at(i / 240, rim(r, i / 240)); if (i) ctx.lineTo(...p); else ctx.moveTo(...p); } ctx.closePath(); ctx.stroke();      // the cam's rim
  ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(...at(0, LEAST * .7)); ctx.stroke();      // the shaft, and a mark to see it turn by
  const fy = cy - now * k, len = 1.4 * k; ctx.fillStyle = GROUND; ctx.beginPath(); ctx.rect(cx - 5, fy - len, 10, len - 12); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - 5, fy - 12); ctx.lineTo(cx, fy); ctx.lineTo(cx + 5, fy - 12); ctx.closePath(); ctx.fill(); ctx.stroke();      // the rod: a bar of fixed length on a pointed foot, rising and falling whole
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.rect(cx + side * 7 - (side < 0 ? 10 : 0), cy - 1.62 * k, 10, .3 * k); ctx.fill(); ctx.stroke(); }      // its guide, either side
  const y = v => chart.zero - v * k, base = tall ? y(LEAST * .8) : cy; if (tall) chart.base = base;      // the chart keeps the cam's own scale; beside the cam its floor is the shaft's height, so the rod's foot and the mark stand level
  ctx.beginPath(); ctx.moveTo(chart.x, y(MOST * 1.1)); ctx.lineTo(chart.x, base); ctx.lineTo(chart.x + chart.w, base); ctx.stroke();
  ctx.beginPath(); for (let i = 0; i <= 240; i++) { const x = chart.x + chart.w * i / 240, v = y(lift(r, i / 240)); if (i) ctx.lineTo(x, v); else ctx.moveTo(x, v); } ctx.stroke();
  for (let i = 0; i < N; i++) {      // twelve rings on the rim to take hold of, and the same twelve on the curve; the one held or chosen is larger on both
    const big = i === drag || (focused && i === active), rr = big ? ring + 3 : ring; ctx.fillStyle = GROUND;
    for (const p of [at(i / N, r[i]), [chart.x + chart.w * i / N, y(r[i])]]) { ctx.beginPath(); ctx.arc(...p, rr, 0, 7); ctx.fill(); ctx.stroke(); if (focused && i === active) { ctx.beginPath(); ctx.arc(...p, rr + 5, 0, 7); ctx.stroke(); } }
  }
  const t = ((turned % 1) + 1) % 1, mx = chart.x + chart.w * t;
  if (!tall) { ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.moveTo(cx + 12, fy); ctx.lineTo(mx, fy); ctx.stroke(); ctx.setLineDash([]); }      // a dashed line carries the rod's height across to the curve
  ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(mx, y(now), 8, 0, 7); ctx.fill(); ctx.stroke();      // the playing piece: where the rod is on its curve
  $('pinTurn').style.left = `${chart.x + chart.w / 2}px`; $('pinTurn').style.top = `${base + 10}px`;
}

// ---------- hands ----------
const hold = e => { let best = -1, d = 34; for (let i = 0; i < N; i++) { const a = (i / N - turned) * 2 * Math.PI - Math.PI / 2, x = geo.cx + r[i] * geo.k * Math.cos(a), y = geo.cy + r[i] * geo.k * Math.sin(a), q = Math.hypot(e.clientX - x, e.clientY - y); if (q < d) { d = q; best = i; } } return best; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; const i = hold(e); if (i < 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = active = i; going = false; tell(); draw(); });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = drag >= 0 ? 'grabbing' : hold(e) >= 0 ? 'grab' : ''; if (drag < 0 || !e.isPrimary) return; r[drag] = Math.round(Math.max(LEAST, Math.min(MOST, Math.hypot(e.clientX - geo.cx, e.clientY - geo.cy) / geo.k)) * 100) / 100; own(); tell(); draw(); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { if (drag < 0) return; drag = -1; tell(); draw(); });
$('go').addEventListener('click', () => { if (still.matches) turned += 1 / 12; else { going = !going; last = performance.now(); } tell(); draw(); });      // where less motion is asked for, each press turns the cam a twelfth and stands
$('rail').addEventListener('change', e => { if (e.target.name !== 'shape') return; shape = e.target.value; r = [...SHAPES[shape]]; tell(); draw(); });
const own = () => { shape = 'own'; const c = document.querySelector('input[name=shape]:checked'); if (c) c.checked = false; };      // a cam shaped by hand is no longer any of the four
canvas.addEventListener('keydown', e => {
  const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key], pull = { ArrowUp: .05, ArrowDown: -.05 }[e.key]; if ((!side && !pull) || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault();
  if (side) { active = (active + side + N) % N; tell(`Ring ${active + 1} of 12 is chosen, ${cm(r[active])} from the shaft.`); } else { r[active] = Math.round(Math.max(LEAST, Math.min(MOST, r[active] + pull)) * 100) / 100; own(); going = false; tell(`Ring ${active + 1} of 12 now stands ${cm(r[active])} from the shaft; the whole rise is ${cm(rise(r))}.`); }
  draw();
});
canvas.addEventListener('focus', draw); canvas.addEventListener('blur', draw);
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return; turned += dt / 4; tell(); draw();      // a turn every four seconds
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(rise(SHAPES.round) < 1e-9 && Math.abs(rim(SHAPES.round, .37) - .7) < 1e-9, 'a round cam has the same radius all the way round and lifts nothing');
  const e = SHAPES.egg; console.assert(e.every((v, k) => Math.abs(rim(e, k / N) - v) < 1e-9) && Math.abs(rim(e, 1.25) - rim(e, .25)) < 1e-12 && Math.abs(rise(e) - .6) < .02, 'the rim passes through the twelve radii set, comes round on itself, and the egg rises six tenths');
  console.assert(Math.abs(lift(e, 0) - e[0]) < 1e-9 && Math.abs(lift(e, 1 / N) - e[1]) < 1e-9 && Math.abs(lift(e, .25) - rim(e, .25)) < 1e-12, 'the rod stands on whatever part of the rim has come round under it');
  const s = SHAPES.snail; let up = true; for (let k = 1; k < 200; k++) if (rim(s, k / 240) < rim(s, (k - 1) / 240) - .004) up = false; let within = true; for (let k = 0; k < 240; k++) { const i = Math.floor(k / 20), a = s[i], b = s[(i + 1) % N], v = rim(s, k / 240); if (v < Math.min(a, b) - 1e-9 || v > Math.max(a, b) + 1e-9) within = false; }
  console.assert(within && Math.abs(rise(s) - .56) < 1e-6 && Math.abs(rise(SHAPES.heart) - .56) < 1e-6, 'between two rings the rim stays between their radii, so the whole rise is exactly what the rings span');
  console.assert(up && rim(s, .98) < rim(s, .88) - .1 && rise(SHAPES.heart) > .5, 'the snail rises steadily for most of a turn and then drops');
  console.log('CAM SELFTEST DONE', $('readout').textContent);
}
window.cam = { rim, lift, rise, SHAPES };
