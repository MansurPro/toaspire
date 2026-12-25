// Lens: a piece of glass with two round faces, and level rays of light coming at it. Each ray bends once going into the glass and once
// coming out, by the one rule every ray obeys, and the rays are gathered toward a point. Toward, not to: rays through the rim cross the
// middle line sooner than rays near the middle, so a lens with round faces has no one focus. Slide the screen and find where the patch of
// light is smallest. Plain 2D canvas, no libraries. Lengths in centimetres; the lens is 4 cm across and stands at x = 0.

export const HALF = 2;                                                       // half the lens's width, top to bottom
// The bending rule (Snell's): a ray with unit direction d meets a surface with unit normal n (facing the ray), passing from a medium of
// index a into one of index b. Returns the new unit direction, or null when the light cannot get through and is thrown back.
export function bend(d, n, a, b) {
  const r = a / b, c = -(d[0] * n[0] + d[1] * n[1]), k = 1 - r * r * (1 - c * c); if (k < 0) return null;
  return [r * d[0] + (r * c - Math.sqrt(k)) * n[0], r * d[1] + (r * c - Math.sqrt(k)) * n[1]];
}
// A lens with both faces of radius R, just thick enough to meet at a thin edge: its two faces' centres and half its thickness.
export const lens = R => { const sag = R - Math.sqrt(R * R - HALF * HALF), t = sag + .12; return { R, t, left: t - R, right: R - t }; };      // the left face bulges left, about a centre to its right
// A level ray at height y traced through: the points it passes [enters, leaves], its direction after the lens, and where it crosses the middle line.
export function trace(y, R, index) {
  const L = lens(R), x1 = L.right - Math.sqrt(R * R - y * y), p1 = [x1, y], n1 = [(x1 - L.right) / R, y / R], d1 = bend([1, 0], n1, 1, index); if (!d1) return null;
  const fx = p1[0] - L.left, fy = p1[1], b = fx * d1[0] + fy * d1[1], s = -b + Math.sqrt(b * b - (fx * fx + fy * fy - R * R)), p2 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s];
  const n2 = [-(p2[0] - L.left) / R, -(p2[1]) / R], d2 = bend(d1, n2, index, 1); if (!d2) return { p1, p2, d: null, cross: NaN };      // thrown back inside the glass at the far face
  return { p1, p2, d: d2, cross: Math.abs(d2[1]) < 1e-9 ? Infinity : p2[0] - p2[1] * d2[0] / d2[1] };
}
// The heights of n rays spread evenly across the lens, and how wide the patch of light is on a screen at x.
export const heights = n => Array.from({ length: n }, (_, i) => (-1 + 2 * i / (n - 1)) * HALF * .94);      // from one rim ray to the other, both included
export function patch(x, R, index, n = 42) { const ys = heights(n).map(y => trace(y, R, index)).filter(r => r && r.d).map(r => r.p2[1] + r.d[1] / r.d[0] * (x - r.p2[0])); return Math.max(...ys) - Math.min(...ys); }
// The screen position with the smallest patch, found by trying them all.
export function sharpest(R, index) { let best = 0, w = Infinity; for (let x = 1; x <= 9.5; x += .02) { const p = patch(x, R, index); if (p < w) { w = p; best = x; } } return [best, w]; }

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
let R = 6, index = 1.5, screen = 8, least = Infinity, drag = false, moved = false, shown = '', spoken = '', geo = {};

function tell(line) {
  const w = patch(screen, R, index), [bx, bw] = sharpest(R, index); if (moved) least = Math.min(least, w);
  const text = `<span>screen ${screen.toFixed(1)} cm behind the lens</span> <span>patch of light ${(w * 10).toFixed(1)} mm wide</span> <span>smallest so far ${least < Infinity ? `${(least * 10).toFixed(1)} mm` : '\u2014'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('rv').textContent = `radius ${R.toFixed(1)} cm`; $('R').value = -R; $('R').setAttribute('aria-valuetext', `faces curved to a radius of ${R.toFixed(1)} centimetres`);
  $('iv').textContent = index.toFixed(2); $('index').value = index; $('index').setAttribute('aria-valuetext', `glass in which light goes ${index.toFixed(2)} times slower than in air`);
  $('sv').textContent = `${screen.toFixed(1)} cm`; $('screen').value = screen; $('screen').setAttribute('aria-valuetext', `${screen.toFixed(1)} centimetres behind the lens, patch ${(w * 10).toFixed(1)} millimetres wide`);
  const all = heights(12).map(y => trace(y, R, index)), out = all.filter(r => r.d), lost = all.length - out.length, mid = trace(.05, R, index).cross, rim = out.length ? out[0].cross : NaN;
  const said = line ?? (!moved ? 'Level rays bend once going into the glass and once coming out. Slide the screen to where the patch of light is smallest.'
    : Math.abs(screen - bx) <= .051 ? `As small as it gets: ${(bw * 10).toFixed(1)} mm, not a point. Round faces bend the outer rays too hard (spherical aberration): they cross at ${rim.toFixed(1)} cm, the middle ones at ${mid.toFixed(1)}.${lost ? ` ${lost} rays at the rim never leave the glass.` : ''}`
      : screen < bx ? 'Too near: the rays have not yet come together. Move the screen back.'
        : 'Too far: the rays have crossed and are spreading again. Bring the screen in.');
  if (said !== spoken && !drag) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A lens seen edge on, with level rays of light coming from the left, bent by the glass and gathered toward the middle line. A screen stands ${screen.toFixed(1)} centimetres behind the lens, where the patch of light is ${(w * 10).toFixed(1)} millimetres wide.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const lead = right - left < 700 ? 1 : 3, k = Math.min((right - left) / (10.2 + lead), (bottom - top - 60) / 4.8);      // the scene runs from 3 cm before the lens (1 on a narrow wall) to 10 cm behind it, and is 4.8 cm high
  geo = { k, lead, x0: (left + right) / 2 - (10 - lead) / 2 * k, y0: (top + bottom) / 2 + 8, left, right }; draw();
}
function draw() {
  const { k, x0, y0, lead } = geo; if (!k) return; const X = x => x0 + x * k, Y = y => y0 - y * k, L = lens(R);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.setLineDash([7, 7]); ctx.beginPath(); ctx.moveTo(X(-lead), Y(0)); ctx.lineTo(X(10), Y(0)); ctx.stroke(); ctx.setLineDash([]);
  ctx.save(); ctx.beginPath(); ctx.rect(X(-lead), Y(2.4), (10 + lead) * k, 4.8 * k); ctx.clip();      // rays are shown as far as the scene goes      // the middle line: dashed, being a line of reference
  ctx.beginPath(); for (const y of heights(12)) { const r = trace(y, R, index); ctx.moveTo(X(-lead), Y(y)); if (!r) { ctx.lineTo(X(L.right - Math.sqrt(R * R - y * y)), Y(y)); continue; } ctx.lineTo(X(r.p1[0]), Y(r.p1[1])); ctx.lineTo(X(r.p2[0]), Y(r.p2[1])); if (!r.d) continue; const far = (10 - r.p2[0]) / r.d[0]; ctx.lineTo(X(r.p2[0] + r.d[0] * far), Y(r.p2[1] + r.d[1] * far)); } ctx.stroke(); ctx.restore();      // twelve rays, none down the middle line; one thrown back inside the glass stops at the far face
  const a = Math.asin(HALF / R); ctx.beginPath(); ctx.arc(X(L.right), Y(0), R * k, Math.PI - a, Math.PI + a); ctx.arc(X(L.left), Y(0), R * k, -a, a); ctx.closePath(); ctx.stroke();      // the lens: two arcs
  const w = patch(screen, R, index); ctx.beginPath(); ctx.moveTo(X(screen), Y(2.25)); ctx.lineTo(X(screen), Y(-2.25)); ctx.stroke();      // the screen, edge on
  ctx.strokeStyle = PIECE; ctx.lineWidth = 8; ctx.lineCap = 'butt'; const half = Math.min(w / 2, 2.25); ctx.beginPath(); ctx.moveTo(X(screen) + 5, Y(half)); ctx.lineTo(X(screen) + 5, Y(-half) + (w * k < 2 ? 2 : 0)); ctx.stroke();      // the playing piece: the patch of light on it
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(screen), Y(-2.25) + 12, 10, 0, 7); ctx.fill(); ctx.stroke();      // the screen's foot: a ring to take hold of
  $('pinScreen').style.left = `${X(screen)}px`; $('pinScreen').style.top = `${Y(2.25) - 26}px`; $('pinLens').style.left = `${X(0)}px`; $('pinLens').style.top = `${Y(-2.25) + 6}px`;
}
function put(x, line) { screen = Math.round(Math.max(1, Math.min(9.5, x)) * 10) / 10; moved = true; tell(line); draw(); }

// ---------- hands ----------
const near = e => Math.abs(e.clientX - (geo.x0 + screen * geo.k)) < 30 && Math.abs(e.clientY - geo.y0) < 2.9 * geo.k;
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0 || !near(e)) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = true; });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = drag ? 'grabbing' : near(e) ? 'grab' : ''; if (!drag || !e.isPrimary) return; put((e.clientX - geo.x0) / geo.k); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = false; tell(); });
$('rail').addEventListener('input', e => { if (e.target.id === 'screen') return put(+e.target.value); if (e.target.id === 'R') R = -e.target.value; else if (e.target.id === 'index') index = +e.target.value; else return; least = Infinity; tell(); draw(); });      // a new lens starts the hunt afresh; the Faces range runs from gentle to steep, so it holds the radius with its sign turned
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const out = bend([Math.SQRT1_2, -Math.SQRT1_2], [0, 1], 1, 1.5); console.assert(Math.abs(Math.hypot(...out) - 1) < 1e-12 && Math.abs(out[0] - Math.SQRT1_2 / 1.5) < 1e-12 && bend([.9, -Math.sqrt(1 - .81)], [0, 1], 1.5, 1) === null && bend([0, -1], [0, 1], 1, 1.5).join() === '0,-1', 'the sines of the two angles keep the ratio of the two media; too slanting a ray cannot leave the glass; a ray square to the face goes straight on');
  const mid = trace(.02, 4, 1.5).cross, half = lens(4).t, f = 1 / ((1.5 - 1) * (2 / 4 - (1.5 - 1) * 2 * half / (1.5 * 16))), back = f * (1 - (1.5 - 1) * 2 * half / (1.5 * 4)) + half; console.assert(Math.abs(mid - back) < .01, 'rays near the middle cross where the lens-maker\'s sum says, the glass\'s thickness counted');
  console.assert(trace(1.88, 4, 1.5).cross < mid - .3 && trace(1.88, 3, 1.9).d === null && Math.abs(heights(12)[0] + 1.88) < 1e-9 && trace(1, 4, 1.5).cross < mid && trace(1, 4, 1.5).cross > trace(1.88, 4, 1.5).cross, 'the further from the middle a ray comes in, the sooner it crosses: a round-faced lens has no one focus');
  const [bx, bw] = sharpest(4, 1.5); console.assert(bx < mid && bx > trace(1.88, 4, 1.5).cross && bw > .01 && patch(bx, 4, 1.5) <= patch(mid, 4, 1.5) && sharpest(8, 1.5)[0] > bx && sharpest(4, 1.8)[0] < bx, 'the smallest patch lies between the rim rays\' crossing and the middle rays\'; flatter faces or weaker glass gather further off');
  console.log('LENS SELFTEST DONE', $('readout').textContent);
}
window.lensToy = { bend, lens, trace, patch, sharpest };
