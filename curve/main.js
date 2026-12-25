// Curve: four points, and the smooth curve a drawing program hangs between them. It is made of nothing but straight lines cut at the same
// fraction: cut each of the three legs at that fraction, join the cuts, cut those two lines the same, join again, and cut once more. That last
// cut is a point of the curve. Slide the fraction from nought to one and the point draws the whole of it. Plain 2D canvas, no libraries.

export const cut = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// One round of cutting: each neighbouring pair of points gives the point that fraction of the way between them.
export const round = (pts, t) => pts.slice(1).map((p, i) => cut(pts[i], p, t));
// Every round down to the single point: [the points given, the cuts, the cuts of the cuts, ... , [the point on the curve]].
export function rounds(pts, t) { const all = [pts]; while (all[all.length - 1].length > 1) all.push(round(all[all.length - 1], t)); return all; }
export const at = (pts, t) => rounds(pts, t).pop()[0];

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), q = new URLSearchParams(location.search), HOME = { 4: [[.08, .82], [.26, .1], [.72, .08], [.92, .84]], 3: [[.1, .82], [.5, .06], [.9, .82]] }, TALL = { 4: [[.12, .08], [.9, .3], [.1, .68], [.88, .92]], 3: [[.14, .1], [.92, .5], [.14, .9]] };      // a wall taller than wide gets a figure that uses its height
let count = 4, pts = HOME[4].map(p => [...p]), t = Number.isFinite(+q.get('t')) && q.has('t') ? Math.max(0, Math.min(1, +q.get('t'))) : .5, going = false, away = false, drag = -1, grip = [0, 0], active = 0, moved = false, shown = '', spoken = '', geo = {};

const frac = v => ({ 0: 'at the near end', .25: 'a quarter of the way along', .5: 'half way along', .75: 'three quarters of the way along', 1: 'at the far end' }[v] ?? `${v.toFixed(2)} of the way along`);
const home = () => (geo.h > geo.w * 1.1 ? TALL : HOME)[count].map(p => [...p]);
function tell(line) {
  const text = `<span>every line cut ${t.toFixed(2)} of the way along</span> <span>${count - 1} rounds of cutting</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('tv').textContent = t.toFixed(2); $('t').value = t; $('t').setAttribute('aria-valuetext', frac(Math.round(t * 100) / 100));
  $('go').textContent = going ? 'Hold' : still.matches ? 'On a quarter' : t >= 1 ? 'Draw it again' : 'Draw it';
  const said = line ?? (going ? 'The same fraction on every line, growing: the last cut draws the curve.'
    : t <= 0 ? 'At nought every cut sits at the near end of its line, so the curve starts on the first point, setting out along the first leg.'
      : t >= 1 ? 'At one every cut has reached the far end of its line: the curve ends on the last point, arriving along the last leg. This is the Bézier curve of pen tools and letter outlines, made by de Casteljau\'s cutting.'
        : `Cut every leg at the same fraction, join the cuts, and cut again${count === 4 ? ', and again' : ''}. The last cut is the yellow point, and it is on the curve.${moved ? '' : ' Drag a ring to move its point.'}`);
  if (said !== spoken && drag < 0) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `${count} points joined by ${count - 1} straight legs. Each leg is cut ${t.toFixed(2)} of the way along and the cuts joined, and those lines cut the same, down to one point${t > 0 ? `, which has drawn a smooth curve from the first point${t >= 1 ? ' to the last' : ''}` : ', which sits on the first point'}. The arrow keys move point ${active + 1} and the space bar chooses the next.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  geo = { x0: left + 20, y0: top + 30, w: right - left - 40, h: bottom - top - 60 }; if (!moved) pts = home(); draw();
}
function draw() {
  const { x0, y0, w, h } = geo; if (!w) return; const P = p => [x0 + p[0] * w, y0 + p[1] * h], line = (a, b) => { ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); }, all = rounds(pts, t);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath(); for (let i = 1; i < pts.length; i++) line(pts[i - 1], pts[i]); ctx.stroke();      // the legs
  ctx.setLineDash([7, 7]); ctx.beginPath(); for (const lvl of all.slice(1, -1)) for (let i = 1; i < lvl.length; i++) line(lvl[i - 1], lvl[i]); ctx.stroke(); ctx.setLineDash([]);      // the joins between cuts: dashed, being scaffolding
  ctx.beginPath(); for (let i = 0, n = Math.max(1, Math.ceil(t * 120)); i <= n; i++) { const p = P(at(pts, t * i / n)); if (i) ctx.lineTo(...p); else ctx.moveTo(...p); } ctx.stroke();      // the curve so far
  ctx.fillStyle = INK; for (const lvl of all.slice(1, -1)) for (const p of lvl) { ctx.beginPath(); ctx.arc(...P(p), 5, 0, 7); ctx.fill(); }      // the cuts
  pts.forEach((p, i) => { ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(...P(p), 11, 0, 7); ctx.fill(); ctx.stroke(); if (i === active && document.activeElement === canvas) { ctx.beginPath(); ctx.arc(...P(p), 17, 0, 7); ctx.stroke(); } });      // the points to drag: rings
  ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(...P(all[all.length - 1][0]), 9, 0, 7); ctx.fill(); ctx.stroke();      // the playing piece: the last cut
  const mid = P([pts.reduce((a, p) => a + p[0], 0) / count, pts.reduce((a, p) => a + p[1], 0) / count]);      // each number stands on the outward side of its point, away from the middle of the figure
  pts.forEach((p, i) => { const [x, y] = P(p), d = Math.hypot(x - mid[0], y - mid[1]) || 1, pin = $(`pin${i}`); pin.hidden = false; pin.style.left = `${x + (x - mid[0]) / d * 30}px`; pin.style.top = `${Math.max(y0 - 22, Math.min(y0 + h + 22, y + (y - mid[1]) / d * 30))}px`; }); for (let i = pts.length; i < 4; i++) $(`pin${i}`).hidden = true;
}
function set(i, p, line) { pts[i] = [Math.max(0, Math.min(1, p[0])), Math.max(0, Math.min(1, p[1]))]; moved = true; tell(line); draw(); }

// ---------- hands ----------
const here = e => [(e.clientX - geo.x0) / geo.w, (e.clientY - geo.y0) / geo.h];
const over = e => { let best = -1, d = 44; pts.forEach((p, i) => { const k = Math.hypot(e.clientX - (geo.x0 + p[0] * geo.w), e.clientY - (geo.y0 + p[1] * geo.h)); if (k < d) { d = k; best = i; } }); return best; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; const i = over(e); if (i < 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = active = i; const p = here(e); grip = [pts[i][0] - p[0], pts[i][1] - p[1]]; draw(); });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = drag >= 0 ? 'grabbing' : over(e) >= 0 ? 'grab' : ''; if (drag < 0 || !e.isPrimary) return; const p = here(e); set(drag, [p[0] + grip[0], p[1] + grip[1]]); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = -1; tell(); });
canvas.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === ' ') { e.preventDefault(); active = (active + 1) % count; tell(`Point ${active + 1} of ${count} is chosen.`); draw(); return; }
  if (!d || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); const s = e.shiftKey ? .05 : .01; const to = [pts[active][0] + d[0] * s, pts[active][1] + d[1] * s]; set(active, to, `Point ${active + 1} is ${Math.round(Math.max(0, Math.min(1, to[0])) * 100)} across and ${Math.round(Math.max(0, Math.min(1, to[1])) * 100)} down, in hundredths of the wall.`);
});
canvas.addEventListener('focus', draw); canvas.addEventListener('blur', draw);
$('go').addEventListener('click', () => {
  if (going) going = false; else { if (t >= 1) t = 0; if (still.matches) t = Math.min(1, Math.round((t + .25) * 4) / 4); else { going = true; last = performance.now(); } }      // where less motion is asked for, each press moves on a quarter and stands
  tell(); draw();
});
$('rail').addEventListener('input', e => { if (e.target.id !== 't') return; t = +e.target.value; going = false; tell(); draw(); });
$('rail').addEventListener('change', e => { if (e.target.name !== 'count') return; count = +e.target.value; pts = home(); active = 0; moved = false; tell(count === 3 ? 'Three points, set afresh: one round of cutting fewer. This is the curve TrueType letters are made of.' : 'Four points, set afresh: the pen tool\'s curve, three rounds of cutting.'); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  t = Math.min(1, t + dt / 5); if (t >= 1) going = false; tell(); draw();
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const P = HOME[4], near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9;
  console.assert(near(at(P, 0), P[0]) && near(at(P, 1), P[3]) && rounds(P, .3).map(l => l.length).join() === '4,3,2,1' && rounds(HOME[3], .3).length === 3, 'the curve starts on the first point and ends on the last; four points take three rounds of cutting and three take two');
  for (const u of [.2, .5, .83]) { const v = 1 - u, b = [v ** 3, 3 * v * v * u, 3 * v * u * u, u ** 3], want = [0, 1].map(k => P.reduce((s, p, i) => s + b[i] * p[k], 0)); console.assert(near(at(P, u), want), 'cutting three times gives the same point as the cubic formula'); }
  const a = at(P, .001), leg = [P[1][0] - P[0][0], P[1][1] - P[0][1]], go = [a[0] - P[0][0], a[1] - P[0][1]]; console.assert(Math.abs(leg[0] * go[1] - leg[1] * go[0]) < 1e-5 && near(cut([0, 0], [4, 2], .25), [1, .5]), 'the curve leaves the first point along the first leg');
  console.log('CURVE SELFTEST DONE', $('readout').textContent);
}
window.curve = { cut, round, rounds, at };
