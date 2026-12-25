// Wells: a common with some wells on it, and everyone draws water at the nearest. That one habit cuts the common into parishes, and every
// boundary between two of them is the line that is exactly as far from one well as from the other. Drag a well and its neighbours' boundaries
// swing with it. Let the wells drift to the middles of their own parishes, again and again, and the parishes usually come out more alike.
// Plain 2D canvas, no libraries. The common is W by H; a well is [x, y].

export const W = 16, H = 10;
// One well's parish: the common, cut down by the line half way to every other well, keeping the side nearer this one.
export function parish(wells, i) {
  let poly = [[0, 0], [W, 0], [W, H], [0, H]]; const a = wells[i];
  for (let j = 0; j < wells.length && poly.length; j++) {
    if (j === i) continue; const b = wells[j], nx = b[0] - a[0], ny = b[1] - a[1], c = (b[0] * b[0] + b[1] * b[1] - a[0] * a[0] - a[1] * a[1]) / 2, side = p => nx * p[0] + ny * p[1] - c, out = [];      // side < 0: nearer this well
    for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], sp = side(p), sq = side(q); if (sp <= 0) out.push(p); if (sp < 0 !== sq < 0 && sp !== sq) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    poly = out;
  }
  return poly;
}
export const area = poly => Math.abs(poly.reduce((s, p, k) => { const q = poly[(k + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
// The middle of a parish: the point it would balance on.
export function middle(poly) {
  let a = 0, x = 0, y = 0; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length], f = p[0] * q[1] - q[0] * p[1]; a += f; x += (p[0] + q[0]) * f; y += (p[1] + q[1]) * f; });
  return a ? [x / (3 * a), y / (3 * a)] : poly[0];
}
// Each parish's share of the common, as fractions that add up to one.
export const shares = wells => wells.map((_, i) => area(parish(wells, i)) / (W * H));
// One drift: every well part of the way to the middle of its own parish.
export const drift = (wells, part = 1) => wells.map((w, i) => { const m = middle(parish(wells, i)); return [w[0] + (m[0] - w[0]) * part, w[1] + (m[1] - w[1]) * part]; });

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), START = [[2.2, 2.4], [5.1, 7.6], [6.4, 2.1], [9.8, 5.2], [12.6, 1.8], [13.6, 7.9], [3.6, 5.1], [8.2, 8.6], [10.9, 2.6], [14.6, 4.6], [1.4, 8.4], [7.4, 4.9]];
let n = 6, wells = START.slice(0, n).map(p => [...p]), active = 0, drag = -1, grip = [0, 0], going = false, away = false, moved = false, settled = false, before = null, hover = null, shown = '', spoken = '', geo = {};

const pct = v => Math.round(v * 100), span = a => (pct(Math.min(...a)) === pct(Math.max(...a)) ? `${pct(a[0])}% each` : `from ${pct(Math.min(...a))}% to ${pct(Math.max(...a))}%`);
function tell(line) {
  const s = shares(wells), big = Math.max(...s), small = Math.min(...s), text = `<span>largest parish ${pct(big)}% of the common</span> <span>smallest ${pct(small)}%</span> <span>an even share ${pct(1 / n)}%</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('nv').textContent = n; $('n').value = n; $('n').setAttribute('aria-valuetext', `${n} wells`);
  $('go').textContent = going ? 'Hold' : 'Let them drift';
  const said = line ?? (going ? 'Each well is making for the dot at the middle of its own parish, which moves the boundaries, which moves the dots.'
    : settled ? `Every well now sits on the middle of its own parish. The shares ran ${before ? span(before) : span(s)} before, and ${span(s)} now.`
      : !moved ? 'Everyone draws at the nearest well, so the boundary between two parishes lies half way between their wells. Drag a well.'
        : n === 2 ? 'Two wells, one boundary: the line half way between them, square to the line that joins them.'
          : big > 2.5 * small ? `The largest parish is ${(big / small).toFixed(1)} times the smallest. Where three parishes meet, three wells are equally near.`
            : 'Where three parishes meet, three wells are equally near. Each parish is what straight cuts right across the common leave.');
  if (said !== spoken && drag < 0) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A common with ${n} wells, cut into ${n} parishes by straight boundaries, each half way between two wells. The largest parish is ${pct(big)} percent of the common and the smallest ${pct(small)}. The arrow keys move well ${active + 1} and the space bar chooses the next.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const turn = bottom - top > (right - left) * 1.15, w = turn ? H : W, h = turn ? W : H, k = Math.min((right - left - 8) / w, (bottom - top - 8) / h);      // on a tall wall the common is laid on its side, to use the height
  geo = { k, turn, x0: (left + right) / 2 - w * k / 2, y0: (top + bottom) / 2 - h * k / 2 }; draw();
}
function draw() {
  const { k, x0, y0, turn } = geo; if (!k) return; const X = p => x0 + p[turn ? 1 : 0] * k, Y = p => y0 + p[turn ? 0 : 1] * k;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  const polys = wells.map((_, i) => parish(wells, i));
  ctx.beginPath(); for (const poly of polys) { poly.forEach((p, j) => (j ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p)))); ctx.closePath(); } ctx.stroke();      // every parish outlined: shared boundaries are drawn twice and lie on each other
  if (hover) { let near = 0; wells.forEach((w, i) => { if (Math.hypot(w[0] - hover[0], w[1] - hover[1]) < Math.hypot(wells[near][0] - hover[0], wells[near][1] - hover[1])) near = i; }); ctx.beginPath(); ctx.moveTo(X(hover), Y(hover)); ctx.lineTo(X(wells[near]), Y(wells[near])); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(X(hover), Y(hover), 5, 0, 7); ctx.fill(); }      // a household under the pointer, and its walk to the nearest well
  ctx.fillStyle = INK; for (const poly of polys) if (poly.length) { const m = middle(poly); ctx.beginPath(); ctx.arc(X(m), Y(m), 3.5, 0, 7); ctx.fill(); }      // the middle of each parish: where its well would drift to
  wells.forEach((p, i) => {      // the playing pieces: the wells; the one the keys move wears a second ring
    ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(X(p), Y(p), 10, 0, 7); ctx.fill(); ctx.stroke();
    if (i === active && document.activeElement === canvas) { ctx.beginPath(); ctx.arc(X(p), Y(p), 16, 0, 7); ctx.stroke(); }
  });
}
const hold = p => [Math.max(.2, Math.min(W - .2, p[0])), Math.max(.2, Math.min(H - .2, p[1]))];      // wells stay on the common
const APART = .45;      // and never closer together than this: two wells in one place have no boundary between them
function set(i, p, line) {
  let q = hold(p); for (const [j, w] of wells.entries()) { if (j === i) continue; const d = Math.hypot(q[0] - w[0], q[1] - w[1]); if (d < APART) { const u = d > 1e-6 ? [(q[0] - w[0]) / d, (q[1] - w[1]) / d] : [1, 0]; q = hold([w[0] + u[0] * APART, w[1] + u[1] * APART]); } }
  if (wells.some((w, j) => j !== i && Math.hypot(q[0] - w[0], q[1] - w[1]) < APART - 1e-6)) return;      // crowded out: the well stays where it was
  wells[i] = q; moved = true; going = settled = false; tell(line); draw();
}

// ---------- hands ----------
const here = e => { const a = (e.clientX - geo.x0) / geo.k, b = (e.clientY - geo.y0) / geo.k; return geo.turn ? [b, a] : [a, b]; };
const over = e => { const p = here(e); let best = -1, d = 44 / geo.k; wells.forEach((w, i) => { const q = Math.hypot(w[0] - p[0], w[1] - p[1]); if (q < d) { d = q; best = i; } }); return best; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; const i = over(e); if (i < 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = active = i; hover = null; const p = here(e); grip = [wells[i][0] - p[0], wells[i][1] - p[1]]; going = false; draw(); });
canvas.addEventListener('pointerleave', () => { if (hover) { hover = null; draw(); } });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = drag >= 0 ? 'grabbing' : over(e) >= 0 ? 'grab' : ''; if (drag < 0 && e.pointerType === 'mouse') { const p = here(e), was = hover; hover = over(e) < 0 && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H ? p : null; if (hover || was) draw(); } if (drag < 0 || !e.isPrimary) return; const p = here(e); set(drag, [p[0] + grip[0], p[1] + grip[1]]); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = -1; tell(); });
canvas.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === ' ') { e.preventDefault(); active = (active + 1) % n; tell(`Well ${active + 1} of ${n} is chosen.`); draw(); return; }
  if (!d || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); const s = e.shiftKey ? 1 : .2, k = geo.turn ? [d[1], d[0]] : d, to = hold([wells[active][0] + k[0] * s, wells[active][1] + k[1] * s]);      // on a common laid on its side the keys still move the well the way they point set(active, to, `Well ${active + 1} moved: its parish is now ${Math.round(area(parish(wells.map((w, i) => (i === active ? to : w)), active)) / (W * H) * 100)}% of the common.`);
});
canvas.addEventListener('focus', draw); canvas.addEventListener('blur', draw);
$('go').addEventListener('click', () => {
  if (going) going = false; else { before = shares(wells); if (still.matches) { for (let i = 0; i < 400; i++) wells = drift(wells); moved = settled = true; } else { going = moved = true; settled = false; } }      // where less motion is asked for, the wells are shown settled
  tell(); draw();
});
$('rail').addEventListener('input', e => { if (e.target.id !== 'n') return; const to = +e.target.value; while (wells.length < to) { let best = null, far = -1; wells.forEach((w, i) => { for (const v of parish(wells, i)) { const d = Math.hypot(v[0] - w[0], v[1] - w[1]); if (d > far) { far = d; best = v; } } }); wells.push([Math.max(.8, Math.min(W - .8, best[0])), Math.max(.8, Math.min(H - .8, best[1]))]); }      // a new well is sunk at the spot worst served: the parish corner farthest from its well
  wells.length = to; n = to; active = Math.min(active, n - 1); going = settled = false; tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  const part = Math.min(1, dt * 2.5), next = drift(wells, part), far = Math.max(...next.map((p, i) => Math.hypot(p[0] - wells[i][0], p[1] - wells[i][1]))) / (part || 1); wells = next;      // far: how far the worst well still is from its middle, whatever the frame rate
  if (far < .01) { going = false; settled = true; } tell(); draw();
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const two = [[4, 5], [12, 5]]; console.assert(Math.abs(area(parish(two, 0)) - 80) < 1e-9 && parish(two, 0).every(p => p[0] <= 8 + 1e-9) && Math.abs(middle(parish(two, 0))[0] - 4) < 1e-9, 'two wells split the common down the line half way between them');
  const six = START.slice(0, 6), s = shares(six); console.assert(Math.abs(s.reduce((a, b) => a + b, 0) - 1) < 1e-9, 'the parishes cover the common exactly');
  let ok = true; for (let t = 0; t < 400; t++) { const p = [Math.random() * W, Math.random() * H], d = six.map(w => Math.hypot(w[0] - p[0], w[1] - p[1])), near = d.indexOf(Math.min(...d)), poly = parish(six, near); let inside = true; poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < -1e-7) inside = false; }); if (!inside) ok = false; }
  console.assert(ok, 'every spot on the common lies in the parish of its nearest well');
  let w = six; for (let i = 0; i < 300; i++) w = drift(w); const after = shares(w), spread = a => Math.max(...a) - Math.min(...a); console.assert(spread(after) < spread(s) && w.every((p, i) => Math.hypot(...[0, 1].map(k => p[k] - middle(parish(w, i))[k])) < 1e-3), 'drifting brings every well to the middle of its parish and the shares closer together');
  console.log('WELLS SELFTEST DONE', $('readout').textContent);
}
window.wells = { parish, area, middle, shares, drift };
