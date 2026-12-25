// Snowflake: a triangle, and one thing done to it over and over: on the middle third of every side, raise a bump a third as wide. Each
// time, the edge grows by a third. The area grows too, but by less each time, and never reaches eight fifths of the triangle it began as.
// So the shape fits on the wall for ever while its edge runs past any length you name. Plain 2D canvas, no libraries.

// One fold of an outline: every side becomes four, with a bump of height `rise` (1 is the full bump) raised on its middle third.
export function fold(pts, rise = 1) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3, h = Math.sqrt(3) / 2 * rise;
    out.push(a, [a[0] + dx, a[1] + dy], [a[0] + 1.5 * dx + dy * h, a[1] + 1.5 * dy - dx * h], [a[0] + 2 * dx, a[1] + 2 * dy]);
  }
  return out;
}
export const TRIANGLE = [[0, 0], [.5, -Math.sqrt(3) / 2], [1, 0]];      // a side of 1, drawn clockwise on a wall whose y runs downward, so bumps go outward
export const flake = n => { let p = TRIANGLE; for (let i = 0; i < n; i++) p = fold(p); return p; };
export const edge = pts => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
export const area = pts => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), MOST = 6, q = new URLSearchParams(location.search), A0 = area(TRIANGLE);
let n = Math.max(0, Math.min(MOST, Math.round(+q.get('n')) || 0)), zoom = 0, grow = 1, away = false, shown = '', spoken = '', geo = {};      // grow: how far the newest bumps have risen, 0 to 1

const num = v => (v >= 100 ? Math.round(v).toLocaleString('en') : v.toFixed(2));
const added = k => { const a = flake(k), b = flake(k - 1); return `${(edge(a) - edge(b)).toFixed(2)} m of edge and ${((area(a) - area(b)) / A0).toFixed(3)} of a triangle`; };
function tell(line) {
  const p = flake(n), sides = p.length, text = `<span>${sides.toLocaleString('en')} sides</span> <span>edge ${num(edge(p))} m</span> <span>area ${(area(p) / A0).toFixed(3)} triangles</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('nv').textContent = n; $('n').value = n; $('n').setAttribute('aria-valuetext', `folded ${n} ${n === 1 ? 'time' : 'times'}: ${sides} sides`);
  $('zv').textContent = `× ${3 ** zoom}`; $('zoom').value = zoom; $('zoom').setAttribute('aria-valuetext', zoom ? `${3 ** zoom} times closer` : 'the whole flake');
  $('go').textContent = n >= MOST ? 'Unfold' : 'Fold again';
  const said = line ?? (zoom ? (zoom > n ? `${3 ** zoom} times closer than the folding has reached: only straight sides are left. Fold again.` : `${3 ** zoom} times closer, the two sides at the tip are the flake's two upper sides of ${zoom} ${zoom === 1 ? 'fold' : 'folds'} ago.`)
    : n === 0 ? 'Sides of one metre: 3 m of edge round an area to call one triangle. Fold again: a bump on every side.'
      : n >= MOST ? 'As fine as the wall can show. Each fold more adds a third to the edge; the area never reaches 1.6. Look closer.'
        : `Fold ${n} added ${added(n)}${n > 1 ? `; fold ${n - 1} added ${added(n - 1)}` : ': every side is now four, each a third as long'}.`);
  if (said !== spoken) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `${n ? `A six-pointed snowflake outline made by folding a triangle's edge ${n} ${n === 1 ? 'time' : 'times'}` : 'A triangle with sides of one metre'}: ${sides} straight sides, ${num(edge(p))} metres of edge round ${(area(p) / A0).toFixed(3)} times the triangle's area${zoom ? `, seen ${3 ** zoom} times closer at its top point` : ''}.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  geo = { left, right, top, bottom, k: Math.min((right - left - 20) / 1.02, (bottom - top - 20) / 1.17) }; draw();      // the finished flake is 1 wide and about 1.155 high
}
function draw() {
  const { left, right, top, bottom, k } = geo; if (!k) return;
  const z = k * 3 ** zoom, fx = .5, fy = zoom ? -Math.sqrt(3) / 2 : -Math.sqrt(3) / 6, cx = (left + right) / 2, cy = zoom ? top + (bottom - top) * .3 : (top + bottom) / 2;      // closer in, the top point is held a little above the middle
  let p = flake(Math.max(0, n - 1)); if (n) p = fold(p, grow);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath(); p.forEach((v, i) => { const x = cx + (v[0] - fx) * z, y = cy + (v[1] - fy) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.stroke();      // closer in, the outline runs off the wall behind the placard and the rail
}

// ---------- hands ----------
let last = performance.now();
$('go').addEventListener('click', () => { if (n >= MOST) { n = 0; grow = 1; } else { n++; grow = still.matches ? 1 : 0; } last = performance.now(); tell(); draw(); });      // where less motion is asked for, the bumps are shown raised at once
$('rail').addEventListener('input', e => { if (e.target.id === 'n') { n = +e.target.value; grow = 1; } else if (e.target.id === 'zoom') zoom = +e.target.value; else return; tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || grow >= 1) return; grow = Math.min(1, grow + dt / .7); draw();      // the new bumps rise out of the old sides
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (let k = 0; k <= 5; k++) { const p = flake(k); console.assert(p.length === 3 * 4 ** k && Math.abs(edge(p) - 3 * (4 / 3) ** k) < 1e-9 && Math.abs(area(p) / A0 - (1 + .6 * (1 - (4 / 9) ** k))) < 1e-9, `folded ${k} times: ${3 * 4 ** k} sides, an edge a third longer each time, and the area the sum says`); }
  console.assert(area(flake(6)) / A0 < 1.6 && edge(flake(6)) > 16 && Math.abs(edge(fold(TRIANGLE, 0)) - 3) < 1e-9 && area(fold(TRIANGLE)) > A0, 'the area stays under eight fifths while the edge passes sixteen metres; a bump not yet risen adds nothing; bumps go outward');
  const f = flake(3), xs = f.map(p => p[0]), ys = f.map(p => p[1]); console.assert(Math.abs(Math.max(...xs) - Math.min(...xs) - 1) < 1e-9 && Math.abs(Math.max(...ys) - Math.min(...ys) - 2 / Math.sqrt(3)) < 1e-9, 'the flake is never wider than the triangle it began as');
  console.log('SNOWFLAKE SELFTEST DONE', $('readout').textContent);
}
window.snowflake = { fold, flake, edge, area };
