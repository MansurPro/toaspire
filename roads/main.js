// Roads: four towns, and the least road that joins them all. The trick is that the roads need not run town to town: two junctions out in the
// fields save road. Drag the junctions; every town takes the road to its nearer junction and one road joins the two. At the least there can be,
// three roads meet at each junction a third of a turn apart, exactly as soap film does between pins. Plain 2D canvas, no libraries. Lengths in km.

export const LAYS = { square: [[0, 0], [10, 0], [10, 10], [0, 10]], oblong: [[0, 0], [12, 0], [12, 8], [0, 8]], odd: [[0, 2], [13, 0], [15, 9], [3, 8]] };
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Which junction each town takes its road to: the nearer.
export const takes = (towns, J) => towns.map(p => (far(p, J[0]) <= far(p, J[1]) ? 0 : 1));
// All the road there is: every town to its junction, and junction to junction.
export const road = (towns, J) => towns.reduce((s, p) => s + Math.min(far(p, J[0]), far(p, J[1])), far(J[0], J[1]));
// One pull of the soap film: each junction moves to where its roads' pulls balance better (each road pulls equally, whatever its length).
export function pull(towns, J) {
  const to = takes(towns, J);
  return J.map((j, n) => { const ends = [...towns.filter((_, i) => to[i] === n), J[1 - n]]; let x = 0, y = 0, w = 0; for (const p of ends) { const d = Math.max(far(p, j), 1e-6); x += p[0] / d; y += p[1] / d; w += 1 / d; } return [x / w, y / w]; });
}
// The least road for a layout: let the film settle from several starts and keep the shortest.
export function least(towns) {
  const cx = towns.reduce((s, p) => s + p[0], 0) / 4, cy = towns.reduce((s, p) => s + p[1], 0) / 4; let best = null;
  for (const [dx, dy] of [[3, 0], [0, 3], [2, 2], [2, -2]]) { let J = [[cx - dx, cy - dy], [cx + dx, cy + dy]]; for (let i = 0; i < 600; i++) J = pull(towns, J); if (!best || road(towns, J) < road(towns, best) - 1e-9) best = J; }
  return best;
}
// The gaps between the roads at a junction, going round: each as [the bearing of its middle, its size in whole degrees]. The sizes add up to a full turn.
export function angles(towns, J, n) {
  const to = takes(towns, J), b = [...towns.filter((_, i) => to[i] === n), J[1 - n]].filter(p => far(p, J[n]) > 1e-6).map(p => Math.atan2(p[1] - J[n][1], p[0] - J[n][0])).sort((x, y) => x - y);
  const gaps = b.map((a, i) => { const g = ((b[(i + 1) % b.length] - a) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI; return [a + g / 2, g * 180 / Math.PI]; }), whole = gaps.map(g => Math.round(g[1]));
  if (whole.length) whole[whole.length - 1] = 360 - whole.slice(0, -1).reduce((x, y) => x + y, 0);
  return gaps.map((g, i) => [g[0], whole[i], g[1]]);
}
// Whether a junction is a true fork: three roads, a third of a turn apart to within a degree.
export const fork = (towns, J, n) => { const a = angles(towns, J, n); return a.length === 3 && a.every(g => Math.abs(g[2] - 120) < 1); };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)');
let lay = 'square', towns = LAYS[lay], best = least(towns), J, active = 0, drag = -1, going = false, away = false, moved = false, settled = false, tries = 0, grip = [0, 0], shown = '', spoken = '', geo = {};
const mid = () => [towns.reduce((s, p) => s + p[0], 0) / 4, towns.reduce((s, p) => s + p[1], 0) / 4];
const centre = () => { const c = mid(), d = geo.k ? 15 / geo.k : .5; return [[c[0] - d, c[1]], [c[0] + d, c[1]]]; };      // both junctions start in the middle, just far enough apart to be seen as two: all but the plain crossroads
J = centre();

function tell() {
  const len = road(towns, J), min = road(towns, best), over = len / min - 1, cross = road(towns, [mid(), mid()]), true2 = fork(towns, J, 0) && fork(towns, J, 1);
  const text = `<span>road ${len.toFixed(2)} km</span> <span>the least there can be ${min.toFixed(2)} km</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('go').textContent = going ? 'Hold' : 'Let soap find it';
  const line = going ? 'A soap film pulls equally along every road, so each junction slides to where the pulls balance.'
    : !moved ? `Four towns. One crossroads in the middle takes ${cross.toFixed(2)} km of road. Drag the two junctions apart and beat it.`
      : over < .0005 && true2 ? `That is the least there can be, ${(cross - len).toFixed(2)} km less than the crossroads. At each fork three roads meet a third of a turn apart.`
        : settled && true2 ? `The film has come to rest, yet ${(len - min).toFixed(2)} km over the least: soap can rest in more than one way. Carry a junction across and let it go again.`
          : over < .005 ? `${Math.round((len - min) * 1000)} m over the least. Even out the angles at each fork: the best is 120° all round.`
            : `${(len - min).toFixed(2)} km more road than need be${len < cross ? ', though less than the crossroads' : ''}. Watch the angles at each fork: the nearer to 120° each, the less road.`;
  if (line !== spoken && drag < 0) $('said').textContent = spoken = line;      // the line waits for the hand to let go
  canvas.setAttribute('aria-label', `A map of four towns joined by roads through two junctions out in the fields: each town has a road to its nearer junction, and one road joins the junctions. ${len.toFixed(2)} kilometres of road in all; the least there can be is ${min.toFixed(2)}. The arrow keys move the ${active ? 'second' : 'first'} junction and the space bar chooses the other.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = Math.max(...towns.map(p => p[0])), h = Math.max(...towns.map(p => p[1])), k = Math.min((right - left - 60) / w, (bottom - top - 60) / h);
  geo = { k, x0: (left + right) / 2 - w * k / 2, y0: (top + bottom) / 2 - h * k / 2, w, h }; if (!moved) { J = centre(); tell(); } draw();
}
function draw() {
  const { k, x0, y0 } = geo; if (!k) return; const X = p => x0 + p[0] * k, Y = p => y0 + p[1] * k, to = takes(towns, J);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); towns.forEach((p, i) => { ctx.moveTo(X(p), Y(p)); ctx.lineTo(X(J[to[i]]), Y(J[to[i]])); }); ctx.moveTo(X(J[0]), Y(J[0])); ctx.lineTo(X(J[1]), Y(J[1])); ctx.stroke();
  for (const p of towns) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(X(p), Y(p), 10, 0, 7); ctx.fill(); }      // the towns
  J.forEach((p, n) => {      // the playing pieces: the two junctions; the one the keys move wears a second ring
    ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(X(p), Y(p), 11, 0, 7); ctx.fill(); ctx.stroke();
    if (n === active && document.activeElement === canvas) { ctx.beginPath(); ctx.arc(X(p), Y(p), 17, 0, 7); ctx.stroke(); }
    const a = angles(towns, J, n);      // where three roads meet, each gap is named in it
    for (let i = 0; i < 3; i++) { const pin = $(`pin${n}${i}`), on = a.length === 3; pin.hidden = !on; if (on) { pin.textContent = `${a[i][1]}°`; pin.style.left = `${X(p) + 38 * Math.cos(a[i][0])}px`; pin.style.top = `${Y(p) + 38 * Math.sin(a[i][0])}px`; } }
  });
  const at = id => [parseFloat($(id).style.left), parseFloat($(id).style.top)];      // two junctions nearly touching share a gap: it is named once
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!$(`pin0${j}`).hidden && !$(`pin1${i}`).hidden) { const p = at(`pin1${i}`), q = at(`pin0${j}`); if (Math.abs(p[0] - q[0]) < 36 && Math.abs(p[1] - q[1]) < 20) $(`pin1${i}`).hidden = true; }
}
const hold = p => [Math.max(-1, Math.min(geo.w + 1, p[0])), Math.max(-1, Math.min(geo.h + 1, p[1]))];      // junctions stay on the map
const shake = j => [j[0] + (Math.random() - .5) * .8, j[1] + (Math.random() - .5) * .8];      // a film never sits exactly on a balance point: nor does this one
function set(n, p) { J = J.map((j, i) => (i === n ? hold(p) : j)); moved = true; going = settled = false; tell(); draw(); }

// ---------- hands ----------
const at = e => [(e.clientX - geo.x0) / geo.k, (e.clientY - geo.y0) / geo.k];
const over = e => { const p = at(e), d = J.map(j => far(j, p) * geo.k), n = d[0] <= d[1] ? (d[0] === d[1] ? active : 0) : 1; return d[n] < 44 ? n : -1; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; const n = over(e); if (n < 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = active = n; const p = at(e); grip = [J[n][0] - p[0], J[n][1] - p[1]]; draw(); });      // the piece keeps its place under the finger: a touch alone moves nothing
canvas.addEventListener('pointermove', e => { canvas.style.cursor = drag >= 0 ? 'grabbing' : over(e) >= 0 ? 'grab' : ''; if (drag < 0 || !e.isPrimary) return; const p = at(e); set(drag, [p[0] + grip[0], p[1] + grip[1]]); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = -1; tell(); });
canvas.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === ' ') { e.preventDefault(); active = 1 - active; tell(); $('said').textContent = spoken = `The ${active ? 'second' : 'first'} junction is chosen.`; draw(); return; }
  if (!d || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); const s = e.shiftKey ? 1 : .1; set(active, [J[active][0] + d[0] * s, J[active][1] + d[1] * s]);
});
canvas.addEventListener('focus', draw); canvas.addEventListener('blur', draw);
$('go').addEventListener('click', () => {
  if (going) going = false; else if (still.matches) { for (let n = 0; n < 6 && !(fork(towns, J, 0) && fork(towns, J, 1)); n++) { J = J.map(shake); for (let i = 0; i < 600; i++) J = pull(towns, J); } moved = settled = true; } else { going = moved = true; tries = 0; J = J.map(shake); }      // where less motion is asked for, the film is shown settled
  tell(); draw();
});
$('rail').addEventListener('change', e => { if (e.target.name !== 'lay') return; lay = e.target.value; towns = LAYS[lay]; best = least(towns); J = centre(); moved = going = settled = false; tell(); resize(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now(), owed = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  owed += dt * 40; if (owed < 1) return; const before = road(towns, J); while (owed >= 1) { owed--; const P = pull(towns, J); J = J.map((j, n) => [j[0] + (P[n][0] - j[0]) * .35, j[1] + (P[n][1] - j[1]) * .35]); }      // the film slides rather than jumps
  if (Math.abs(before - road(towns, J)) < 1e-7) { if (fork(towns, J, 0) && fork(towns, J, 1) || ++tries > 6) { going = false; settled = true; } else J = J.map(shake); }      // a stall that is not two true forks is no rest: shake it and go on
  tell(); draw();
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const sq = LAYS.square, b = least(sq);
  console.assert(Math.abs(road(sq, b) - 10 * (1 + Math.sqrt(3))) < 1e-3 && Math.abs(road(sq, [[5, 5], [5, 5]]) - 20 * Math.SQRT2) < 1e-9, 'for a square the least road is one and root three sides; the crossroads is longer');
  console.assert([0, 1].every(n => fork(sq, b, n)) && angles(sq, [[5, 5], [5, 5]], 0).length === 4 && [0, 1].every(n => angles(sq, [[4.4, 5], [5.6, 5]], n).reduce((x, g) => x + g[1], 0) === 360), 'at the least, three roads meet at 120 degrees each');
  for (const k in LAYS) { const m = road(LAYS[k], least(LAYS[k])); let ok = true; for (let i = 0; i < 300; i++) { const r = () => [Math.random() * 16, Math.random() * 10]; if (road(LAYS[k], [r(), r()]) < m - 1e-6) ok = false; } console.assert(ok && [0, 1].every(n => fork(LAYS[k], least(LAYS[k]), n)), `no junctions found at random beat the film on the ${k} layout, and its angles are 120`); }
  const ob = least(LAYS.oblong); console.assert(Math.abs(ob[0][1] - 4) < .01 && Math.abs(ob[1][1] - 4) < .01, 'on the oblong the joining road runs the long way');
  console.assert(takes(sq, [[2, 5], [8, 5]]).join() === '0,1,1,0', 'each town takes the road to its nearer junction');
  console.log('ROADS SELFTEST DONE', $('readout').textContent);
}
window.roads = { LAYS, takes, road, pull, least, angles, fork };
