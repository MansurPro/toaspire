// Truss: a bridge made of straight bars pinned at their ends into triangles. Because the pins let every bar swing, no bar can be bent: each
// one is either pulled along its length or pushed along it, and nothing else. Walk a load across the deck and watch the bars trade jobs: the
// top always pushed, the bottom always pulled, and the four slanting bars in the middle swapping as the load goes by. Plain 2D canvas, no
// libraries. Lengths in metres, forces in kilonewtons; the load weighs 8 (about a small car), and the bridge's own weight is left out.

export const LOAD = 8, SPAN = 8, RISE = 1.7;
// The joints: five along the deck (0 to 4) and four along the top (5 to 8), each top joint over the middle of a deck panel.
export const JOINTS = [[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [1, RISE], [3, RISE], [5, RISE], [7, RISE]];
// The bars, as pairs of joints: four of deck, three of top, eight slanting.
export const BARS = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [0, 5], [5, 1], [1, 6], [6, 2], [2, 7], [7, 3], [3, 8], [8, 4]];
export const KIND = i => (i < 4 ? 'deck' : i < 7 ? 'top' : 'slanting');
// The force in every bar (pull positive, push negative) and the push of the two supports, for the load standing x metres along the deck.
// Every joint must balance, across and up: eighteen sums for fifteen bars and three support forces, solved by elimination.
export function forces(x) {
  const n = 18, A = Array.from({ length: n }, () => new Float64Array(n + 1));
  BARS.forEach(([a, b], k) => { const dx = JOINTS[b][0] - JOINTS[a][0], dy = JOINTS[b][1] - JOINTS[a][1], l = Math.hypot(dx, dy); A[2 * a][k] += dx / l; A[2 * a + 1][k] += dy / l; A[2 * b][k] -= dx / l; A[2 * b + 1][k] -= dy / l; });
  A[0][15] = 1; A[1][16] = 1; A[9][17] = 1;      // the left support holds across and up; the right one, on a roller, only up
  const panel = Math.min(3, Math.floor(x / 2)), f = x / 2 - panel; A[2 * panel + 1][n] += LOAD * (1 - f); A[2 * (panel + 1) + 1][n] += LOAD * f;      // the deck hands the load to the joints either side of it
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) { if (r === c) continue; const m = A[r][c] / A[c][c]; if (m) for (let k = c; k <= n; k++) A[r][k] -= m * A[c][k]; } }
  const v = A.map((row, i) => row[n] / row[i]); return { bars: v.slice(0, 15), left: v[16], right: v[17], across: v[15] };
}

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
let x = 2.6, pick = -1, drag = false, moved = false, shown = '', spoken = '', geo = {};

const kn = v => `${Math.abs(v).toFixed(1)} kN`;
const named = i => (i < 4 ? `deck bar ${i + 1} of 4 from the left` : i < 7 ? `top bar ${i - 3} of 3 from the left` : `slanting bar ${i - 6} of 8 from the left`);
const always = i => (i < 4 ? 'A deck bar is pulled wherever the load stands, unless it stands over a support.' : i < 7 ? 'A top bar is pushed wherever the load stands, unless it stands over a support.'
  : i === 7 || i === 14 ? 'The slanting bar at each end is always pushed: it props the top down onto the support.' : i === 8 || i === 13 ? 'This slanting bar, next to the end one, is always pulled.' : 'The four slanting bars in the middle are pulled or pushed according to where the load stands: walk it past and this one swaps.');
function tell(line) {
  const F = forces(x), pull = Math.max(...F.bars), push = Math.min(...F.bars), idle = pull < .05 && push > -.05, text = `<span>hardest pull ${kn(pull)}</span> <span>hardest push ${kn(push)}</span> <span>supports carry ${F.left.toFixed(1)} and ${F.right.toFixed(1)} kN</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('xv').textContent = `${x.toFixed(1)} m`; $('x').value = x; $('x').setAttribute('aria-valuetext', `the load stands ${x.toFixed(1)} metres along an ${SPAN} metre deck`);
  const said = line ?? (pick >= 0 ? `The ${named(pick)} is ${Math.abs(F.bars[pick]) < .05 ? 'idle: neither pulled nor pushed' : `${F.bars[pick] > 0 ? 'pulled' : 'pushed'} with ${kn(F.bars[pick])}`}. ${always(pick)}`
    : idle ? 'Standing over a support, the load goes straight down into it, and every bar is idle.'
      : !moved ? 'An 8 kN load, about a small car, on a roadway that rests on the deck pins. One line: a bar pulled. Two lines: a bar pushed. Walk the load across.'
        : 'One line: pulled. Two lines: pushed. The top is always pushed and the deck pulled; the four middle slanting bars swap as the load passes. Tap a bar.');
  if (said !== spoken && !drag) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A bridge truss of fifteen bars pinned into seven triangles, fixed at its left end and on rollers at its right, with an ${LOAD} kilonewton load ${x.toFixed(1)} metres along its ${SPAN} metre deck. ${F.bars.filter(v => v > .05).length} bars are pulled and ${F.bars.filter(v => v < -.05).length} pushed; the hardest pull is ${kn(pull)} and the hardest push ${kn(push)}.${pick >= 0 ? ` The ${named(pick)} is chosen. The left and right arrow keys choose another, and Escape none.` : ' The left and right arrow keys choose a bar.'}`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = Math.min((right - left - 70) / SPAN, (bottom - top - 150) / RISE, 150);      // room below the deck for the supports and above the top for the labels
  geo = { k, u: Math.max(.5, Math.min(1, k / 110)), x0: (left + right) / 2 - SPAN * k / 2, y0: (top + bottom) / 2 + RISE * k / 2 + 6 }; draw();      // u scales the small things with the bridge
}
function draw() {
  const { k, u, x0, y0 } = geo; if (!k) return; const X = p => x0 + p[0] * k, Y = p => y0 - p[1] * k, F = forces(x), gap = Math.max(2.5, 3.5 * u);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  let most = [0, 0];
  BARS.forEach(([a, b], i) => {
    const A = JOINTS[a], B = JOINTS[b], f = F.bars[i], dx = X(B) - X(A), dy = Y(B) - Y(A), l = Math.hypot(dx, dy), nx = -dy / l * gap, ny = dx / l * gap;
    if (f > F.bars[most[0]]) most[0] = i; if (f < F.bars[most[1]]) most[1] = i;
    ctx.beginPath();
    if (Math.abs(f) < .05) { ctx.setLineDash([6, 7]); ctx.moveTo(X(A), Y(A)); ctx.lineTo(X(B), Y(B)); }      // idle: dashed
    else if (f > 0) { ctx.moveTo(X(A), Y(A)); ctx.lineTo(X(B), Y(B)); }      // pulled: one line, as a rope would do
    else { ctx.moveTo(X(A) + nx, Y(A) + ny); ctx.lineTo(X(B) + nx, Y(B) + ny); ctx.moveTo(X(A) - nx, Y(A) - ny); ctx.lineTo(X(B) - nx, Y(B) - ny); }      // pushed: two lines, as a strut must be
    ctx.stroke(); ctx.setLineDash([]);
    if (i === pick) { ctx.beginPath(); ctx.arc((X(A) + X(B)) / 2, (Y(A) + Y(B)) / 2, 15 * u, 0, 7); ctx.stroke(); }      // the chosen bar wears a ring at its middle
  });
  const road = 16 * u; ctx.beginPath(); ctx.moveTo(X([0, 0]), Y([0, 0]) - road); ctx.lineTo(X([8, 0]), Y([0, 0]) - road); for (let j = 0; j < 5; j++) { ctx.moveTo(X(JOINTS[j]), Y(JOINTS[j]) - road); ctx.lineTo(X(JOINTS[j]), Y(JOINTS[j])); } ctx.stroke();      // the roadway, on a post over each deck pin: it hands the load to the pins either side, so no bar is bent
  for (const p of JOINTS) { ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(p), Y(p), Math.max(3.5, 6 * u), 0, 7); ctx.fill(); ctx.stroke(); }      // the pins
  const sx = X([0, 0]), ex = X([8, 0]), sy = Y([0, 0]), h = 22 * u;
  ctx.beginPath(); ctx.moveTo(sx - 14 * u, sy + 8 + h); ctx.lineTo(sx, sy + 8); ctx.lineTo(sx + 14 * u, sy + 8 + h); ctx.closePath(); ctx.moveTo(sx - 24 * u, sy + 8 + h); ctx.lineTo(sx + 24 * u, sy + 8 + h); ctx.stroke();      // the fixed support, on its ground
  ctx.beginPath(); ctx.moveTo(ex - 14 * u, sy + 8 + h * .64); ctx.lineTo(ex, sy + 8); ctx.lineTo(ex + 14 * u, sy + 8 + h * .64); ctx.closePath(); ctx.moveTo(ex - 24 * u, sy + 8 + h); ctx.lineTo(ex + 24 * u, sy + 8 + h); ctx.stroke(); for (const d of [-7, 7]) { ctx.beginPath(); ctx.arc(ex + d * u, sy + 8 + h * .82, h * .16, 0, 7); ctx.stroke(); }      // and the one on rollers
  const lx = X([x, 0]), ly = Y([x, 0]) - road; ctx.fillStyle = PIECE; ctx.beginPath(); ctx.rect(lx - 22 * u, ly - 34 * u, 44 * u, 34 * u); ctx.fill(); ctx.stroke();      // the playing piece: the load, standing on the roadway
  const place = (id, i, word) => {      // a label stands off its bar, on the side away from the middle of the bridge
    const [a, b] = BARS[i], A = JOINTS[a], B = JOINTS[b], pin = $(id); pin.hidden = Math.abs(F.bars[i]) < .05; if (pin.hidden) return;
    const mx = (X(A) + X(B)) / 2, my = (Y(A) + Y(B)) / 2, dx = X(B) - X(A), dy = Y(B) - Y(A), l = Math.hypot(dx, dy); let nx = -dy / l, ny = dx / l; if (nx * (mx - X([4, 0])) + ny * (my - Y([0, RISE / 2])) < 0) { nx = -nx; ny = -ny; }
    const off = (i < 4 ? 30 : 24) * Math.max(.8, u) + (Math.abs(nx) > .3 ? 34 : 0); pin.style.left = `${mx + nx * off}px`; pin.style.top = `${my + ny * off}px`; pin.textContent = `${word} ${kn(F.bars[i])}`;
  };
  place('pinPull', most[0], 'pull'); place('pinPush', most[1], 'push');
  $('pinL').style.left = `${sx}px`; $('pinR').style.left = `${ex}px`; $('pinL').style.top = $('pinR').style.top = `${sy + 8 + h + 16}px`; $('pinL').textContent = `fixed: ${F.left.toFixed(1)} kN`; $('pinR').textContent = `on rollers: ${F.right.toFixed(1)} kN`;
}
function put(v, line) { x = Math.round(Math.max(0, Math.min(SPAN, v)) * 10) / 10; moved = true; tell(line); draw(); }

// ---------- hands ----------
const onLoad = e => Math.abs(e.clientX - (geo.x0 + x * geo.k)) < Math.max(22, 30 * geo.u) && e.clientY > geo.y0 - 16 * geo.u - 34 * geo.u - 10 && e.clientY < geo.y0 - 16 * geo.u + 6;      // the load's own box and a little round it: the bars above and below stay tappable
const bar = e => { let best = -1, d = 16; BARS.forEach(([a, b], i) => { const ax = geo.x0 + JOINTS[a][0] * geo.k, ay = geo.y0 - JOINTS[a][1] * geo.k, bx = geo.x0 + JOINTS[b][0] * geo.k, by = geo.y0 - JOINTS[b][1] * geo.k, t = Math.max(0, Math.min(1, ((e.clientX - ax) * (bx - ax) + (e.clientY - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))), q = Math.hypot(e.clientX - ax - t * (bx - ax), e.clientY - ay - t * (by - ay)); if (q < d) { d = q; best = i; } }); return best; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; if (onLoad(e)) { try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = true; return; } const b = bar(e); pick = b === pick ? -1 : b; tell(); draw(); });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = drag ? 'grabbing' : onLoad(e) ? 'grab' : bar(e) >= 0 ? 'pointer' : ''; if (!drag || !e.isPrimary) return; put((e.clientX - geo.x0) / geo.k); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = false; tell(); });
canvas.addEventListener('keydown', e => { if (e.key === 'Escape' && pick >= 0) { pick = -1; tell(); draw(); return; } const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); pick = (pick + d + 15 + (pick < 0 && d < 0 ? 1 : 0)) % 15; tell(); draw(); });
$('rail').addEventListener('input', e => { if (e.target.id === 'x') put(+e.target.value); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (const at of [0, 1.3, 4, 6.6, 8]) { const F = forces(at); console.assert(Math.abs(F.left + F.right - LOAD) < 1e-9 && Math.abs(F.right - LOAD * at / SPAN) < 1e-9 && Math.abs(F.across) < 1e-9, 'the supports share the load by the lever rule and nothing pushes sideways'); console.assert(F.bars.slice(0, 4).every(v => v > -1e-9) && F.bars.slice(4, 7).every(v => v < 1e-9), 'the deck is never pushed and the top never pulled'); }
  const m = forces(4), cut = m.left * 3 / RISE, sw = i => Math.sign(forces(1).bars[i]) !== Math.sign(forces(7).bars[i]); console.assert([9, 10, 11, 12].every(sw) && ![7, 8, 13, 14].some(sw) && forces(3).bars[7] < 0 && forces(3).bars[8] > 0, 'only the four middle slanting bars swap; the end ones are always pushed and their neighbours always pulled');
  const reach = forces(2.6); console.assert(Math.abs(reach.left + reach.right - LOAD) < 1e-9 && Math.abs(reach.right * 10 - Math.round(reach.right * 10)) < 1e-9, 'at every tenth of a metre the supports\' shares are whole tenths'); console.assert(Math.abs(m.bars[5] + m.left * 4 / RISE) < 1e-9 && Math.abs(m.bars[1] - cut) < 1e-9 && m.bars.every((v, i) => Math.abs(v - m.bars[i < 4 ? 3 - i : i < 7 ? 10 - i : 21 - i]) < 1e-9), 'with the load in the middle the forces are what a cut through the bridge gives, and the two halves mirror each other');
  const l = forces(1), r = forces(7); console.assert(l.bars[9] * r.bars[9] < 0 && forces(0).bars.every(v => Math.abs(v) < 1e-9), 'a slanting bar changes from pulled to pushed as the load crosses; a load standing over a support loads no bar');
  console.log('TRUSS SELFTEST DONE', $('readout').textContent);
}
window.truss = { JOINTS, BARS, forces };
