// Engine: one steam cylinder cut open. A slide valve, driven by an eccentric set ahead of the crank, lets steam in behind the piston, shuts it off
// part way along the stroke to do the rest of its work by expanding, and then opens that end to the exhaust. Under the cylinder the pressure at
// the left-hand end is drawn against where the piston is: the indicator card, whose area is the work done at that end in a turn.
// Plain 2D canvas, no libraries. Lengths in crank radii; pressures in bar, absolute.

export const ROD = 3.6, BOILER = 6, AIR = 1, CLEAR = .14, PORT = .22, LEAD = .03;      // the connecting rod; steam and exhaust pressures; the space left at each end of the cylinder; a port's width; how far a port is already open at dead centre
// The valve's half travel for a given lap (enough to open a port fully), and the angle the eccentric is set ahead of square.
export const travel = lap => lap + PORT;
export const advance = lap => Math.asin((lap + LEAD) / travel(lap));
// Where the valve is, from its middle, when the crank has turned through a from the left-hand dead centre.
export const valve = (lap, a) => travel(lap) * Math.sin(a + advance(lap));
// How far the piston is from the left-hand end of its stroke (0 to 2).
export const piston = a => 1 + ROD - Math.cos(a) - Math.sqrt(ROD * ROD - Math.sin(a) ** 2);
// The pressure at one end all the way round, in n steps from the left-hand dead centre: boiler pressure while its port is open to steam,
// exhaust pressure while it is open to exhaust, and between the two whatever is shut in, squeezed or let swell. The right-hand end sees the valve
// the other way about and its own share of the cylinder, which the rod's slant makes a little different.
export function card(lap, n = 720, right = false) {
  const p = new Array(n); let last = BOILER, vol = CLEAR;
  for (let j = 0; j < n; j++) {
    const i = (j + (right ? n / 2 : 0)) % n, a = i / n * 2 * Math.PI, v = valve(lap, a) * (right ? -1 : 1), now = CLEAR + (right ? 2 - piston(a) : piston(a));
    last = v > lap ? BOILER : v < 0 ? AIR : last * vol / now; vol = now; p[i] = last;
  }
  return p;
}
// The valve's seat: how far apart its two steam ports are, and how wide the exhaust port between them is. The least the exhaust port is ever open while an end is exhausting through it.
export const SPACE = 1.5, EXHAUST = .8;
export const way = lap => { let least = Infinity; for (let j = 0; j < 720; j++) { const v = valve(lap, j / 720 * 2 * Math.PI), inn = SPACE / 2 - PORT / 2; if (Math.abs(v) > .02) least = Math.min(least, Math.min(v + inn, EXHAUST / 2) - Math.max(v - inn, -EXHAUST / 2)); } return least; };
// Where in the stroke the steam is cut off, as a part of it.
export const cutoff = lap => piston(Math.PI - advance(lap) - Math.asin(lap / travel(lap))) / 2;
// What the left-hand end is doing at a.
export const phase = (lap, a) => { const v = valve(lap, a), rising = Math.cos(a + advance(lap)) > 0; return v > lap ? 'steam' : v < 0 ? 'exhaust' : rising ? 'cushion' : 'expanding'; };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), TAU = 2 * Math.PI, RODP = 2.6, SEAT = -1.2, ROOF = -2.25, WIDE = 2.4;      // the piston rod; the seat's height, the chest's roof, and the chest's half width
let lap = .3, speed = .35, dir = 1, turn = .4, away = false, table = card(lap), other = card(lap, 720, true), shown = '', spoken = '', geo = {};

const cycle = () => ((dir * turn) % TAU + TAU) % TAU;                        // how far round its own cycle the engine is, whichever way it runs
function tell() {
  const rpm = Math.round(speed * 60 * (still.matches ? .25 : 1)), text = `<span>${rpm ? `${rpm} turns a minute` : 'standing'}</span> <span>cut off at ${Math.round(cutoff(lap) * 100)}% of the stroke</span> <span>${dir > 0 ? 'ahead' : 'astern'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('speedv').textContent = rpm ? `${rpm} a minute` : 'standing'; $('speed').setAttribute('aria-valuetext', rpm ? `${rpm} turns a minute` : 'standing');
  $('lapv').textContent = `${Math.round(cutoff(lap) * 100)}%`; $('lap').setAttribute('aria-valuetext', `steam cut off at ${Math.round(cutoff(lap) * 100)} per cent of the stroke`);
  $('way').setAttribute('aria-pressed', dir < 0); $('bar').hidden = speed > 0;
  const line = speed ? 'Running: at each end in turn, steam, cut-off, exhaust and a cushion. Bring the speed down to nothing to bar it round and read them one at a time.'
    : `${{ steam: 'Left end: the port is open and boiler steam is pushing the piston.', expanding: 'Left end: cut off. The steam shut in goes on pushing as it swells, and its pressure falls.', exhaust: 'Left end: open to the exhaust. The spent steam is leaving as the piston comes back.', cushion: 'Left end: the exhaust has shut early, and what is left is squeezed into a cushion for the piston.' }[phase(lap, cycle())]} Bar it round with the button or the left and right keys.`;
  if (line !== spoken) $('said').textContent = spoken = line;                 // one sentence while it runs; the four phases told only when it stands
  canvas.setAttribute('aria-label', `A steam cylinder cut open, ${speed ? 'running' : `standing with the piston ${Math.round(piston(cycle()) * 50)} per cent along its stroke from the left`}: a slide valve above it, a connecting rod to a crank and flywheel at the right, and an eccentric working the valve. Hatching shows where steam is under pressure. Beneath the cylinder, the indicator card: the pressure at the left end against the piston's place, a closed loop with a dot at the present moment.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const narrow = right - left < 700, k = narrow ? Math.min((right - left) / 6.7, (bottom - top) / 5.9) : Math.min((right - left) / 11.2, (bottom - top) / 5.9);      // the whole engine is 11.2 crank radii long and, with its card, 5.9 tall; a narrow window frames the chest, cylinder and guides, and lets the rod run off to a wheel out of sight
  geo = { k, ox: narrow ? left + 8.8 * k : (left + right) / 2 + 3.4 * k, oy: (top + bottom) / 2 - .3 * k };      // the crankshaft's centre
  draw();
}
function draw() {
  const { k, ox, oy } = geo; if (!k) return;
  const X = x => ox + x * k, Y = y => oy + y * k, line = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](X(p[i]), Y(p[i + 1])); ctx.stroke(); };
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  const c = cycle(), first = -1 - ROD - RODP, px = first + piston(c), head = px + RODP, pin = [-Math.cos(turn), -Math.sin(turn)];      // the piston's middle at the start of its stroke and now; the crosshead; the crank pin
  const x0 = first - .15 - CLEAR, x1 = first + 2 + .15 + CLEAR, mid = (x0 + x1) / 2, v = valve(lap, c), e = travel(lap);
  const i = Math.floor(c / TAU * table.length) % table.length, pl = table[i], pr = other[i];
  // steam, as hatching: close where it is at boiler pressure, wider as it expands, none once it is at the exhaust's
  const hatch = (xa, ya, xb, yb, p, from) => { if (p < AIR * 1.15 || xb <= xa) return; const gap = Math.max(9, 9 * BOILER / p), h = (yb - ya) * k, span = (xb - xa) * k + h; ctx.save(); ctx.beginPath(); ctx.rect(X(xa), Y(ya), (xb - xa) * k, h); ctx.clip(); ctx.beginPath(); for (let d = -Math.ceil(span / gap) * gap; d < span; d += gap) { ctx.moveTo(X(from) + d, Y(yb)); ctx.lineTo(X(from) + d + h, Y(ya)); } ctx.stroke(); ctx.restore(); };      // ruled from the cylinder's cover, so the hatching stands still as the piston passes over it
  hatch(x0, -.8, px - .15, .8, pl, x0); hatch(px + .15, -.8, x1, .8, pr, x1); hatch(mid - WIDE, ROOF, mid + WIDE, SEAT, BOILER, mid);
  // the cylinder, and over it the valve's seat: a port near each end of the seat with a passage slanting down to its end of the cylinder, and between them the exhaust port, which leads away
  const pa = mid - SPACE / 2, pb = mid + SPACE / 2, w = PORT / 2, la = x0 + .03, rb = x1 - .03;
  line(x0, -.8, x0, .8, x1, .8, x1, .1); line(x1, -.1, x1, -.8); line(la + PORT, -.8, rb - PORT, -.8);      // the cylinder's walls, the piston rod passing out through the right-hand one
  line(pa - w, SEAT, la, -.8, x0, -.8); line(pa + w, SEAT, la + PORT, -.8); line(pb + w, SEAT, rb, -.8, x1, -.8); line(pb - w, SEAT, rb - PORT, -.8);      // the two passages
  const xh = EXHAUST / 2; line(mid - WIDE, SEAT, pa - w, SEAT); line(pa + w, SEAT, mid - xh, SEAT); line(mid + xh, SEAT, pb - w, SEAT); line(pb + w, SEAT, mid + WIDE, SEAT); line(mid - xh, SEAT, mid - xh, SEAT + .22, mid + xh, SEAT + .22, mid + xh, SEAT);      // the seat, and the exhaust port's pocket in it
  line(mid - WIDE, SEAT, mid - WIDE, ROOF, mid + WIDE, ROOF, mid + WIDE, SEAT - .12); line(mid + WIDE, SEAT - .02, mid + WIDE, SEAT);      // the steam chest, the valve's rod passing out through its right-hand wall
  // the slide valve: a box open underneath, whose hollow joins one port or the other to the exhaust
  const vx = mid + v, out = SPACE / 2 + w + lap, inn = SPACE / 2 - w;
  ctx.fillStyle = GROUND; ctx.fillRect(X(vx - out), Y(SEAT - .5), 2 * out * k, .5 * k - 1); ctx.fillStyle = INK;
  line(vx - out, SEAT, vx - out, SEAT - .5, vx + out, SEAT - .5, vx + out, SEAT); line(vx - out, SEAT, vx - inn, SEAT, vx - inn, SEAT - .3, vx + inn, SEAT - .3, vx + inn, SEAT, vx + out, SEAT);
  ctx.fillRect(X(px - .15), Y(-.8), .3 * k, 1.6 * k); line(px, 0, head, 0);   // the piston and its rod
  const g0 = first + RODP - .25, g1 = first + RODP + 2.25; line(g0, .3, g1, .3); line(g0, -.3, g1, -.3); ctx.beginPath(); ctx.arc(X(head), Y(0), 5, 0, 7); ctx.fill();      // the crosshead, sliding between two fixed guides
  line(head, 0, pin[0], pin[1]);                                              // the connecting rod
  ctx.beginPath(); ctx.arc(X(0), Y(0), 1.85 * k, 0, 7); ctx.stroke(); for (let s = 0; s < 6; s++) { const a = turn + s * Math.PI / 3; line(0, 0, -1.85 * Math.cos(a), -1.85 * Math.sin(a)); }      // the flywheel and its spokes
  const kx = mid + WIDE + .9, ky = SEAT - .07, far = Math.hypot(kx, ky), ux = kx / far, uy = ky / far, along = e * Math.sin(c + advance(lap)), across = -dir * e * Math.cos(c + advance(lap));
  const ex = [along * ux - across * uy, along * uy + across * ux];      // the eccentric: a disc on the shaft whose centre runs ahead of the crank by a right angle and the advance, turned to face the valve spindle so that its rod keeps its length
  ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(ex[0]), Y(ex[1]), .55 * k, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(X(0), Y(0), 6, 0, 7); ctx.fill();
  line(ex[0], ex[1], kx + v, ky, vx + out, ky); ctx.beginPath(); ctx.arc(X(kx + v), Y(ky), 4, 0, 7); ctx.fill();      // its rod to a knuckle on the valve's spindle, and the spindle through the chest's wall to the valve
  { const nx = -pin[1] * 4 / k, ny = pin[0] * 4 / k; line(nx, ny, pin[0] + nx, pin[1] + ny); line(-nx, -ny, pin[0] - nx, pin[1] - ny); } ctx.beginPath(); ctx.arc(X(pin[0]), Y(pin[1]), 5, 0, 7); ctx.fill();      // the crank, ruled double to tell it from the spokes
  // the indicator card, standing directly under the cylinder: the pressure at the left-hand end against the piston's place
  const cy0 = 2.95, cy1 = 1.3, P = p => cy0 - p / (BOILER * 1.08) * (cy0 - cy1);
  line(first, cy1, first, cy0, first + 2, cy0); ctx.save(); ctx.setLineDash([2, 6]); line(px, .8, px, P(pl)); ctx.restore();
  ctx.strokeStyle = PIECE; ctx.lineWidth = 3; ctx.beginPath(); table.forEach((p, j) => ctx[j ? 'lineTo' : 'moveTo'](X(first + piston(j / table.length * TAU)), Y(P(p)))); ctx.closePath(); ctx.stroke();      // the playing piece: the card itself
  ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(X(px), Y(P(pl)), 6, 0, 7); ctx.fill(); ctx.fillStyle = ctx.strokeStyle = INK; ctx.lineWidth = 2;
  const pinAt = (id, x, y) => { $(id).style.left = `${X(x)}px`; $(id).style.top = `${Y(y)}px`; };
  pinAt('pinChest', mid, ROOF - .07); pinAt('pinCard', first - .1, (cy0 + cy1) / 2); pinAt('pinStroke', first + 1, cy0 + .1);
}

// ---------- hands ----------
$('rail').addEventListener('input', e => {
  if (e.target.id === 'speed') speed = +e.target.value / 100; else if (e.target.id === 'lap') { lap = (60 - +e.target.value) / 100; table = card(lap); other = card(lap, 720, true); } else return;      // the range runs with the cut-off: further right, later in the stroke
  tell(); draw();
});
$('way').addEventListener('click', () => { dir = -dir; tell(); draw(); });
$('bar').addEventListener('click', () => { turn += dir * TAU / 72; tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); turn += d * dir * TAU / 72; tell(); draw(); });      // the arrow keys bar the engine round by hand, a twelfth of a quarter turn at a time
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !speed) return;
  turn += dir * dt * speed * TAU * (still.matches ? .25 : 1); draw();      // where less motion is asked for it turns at a quarter of the pace
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(Math.abs(piston(0)) < 1e-9 && Math.abs(piston(Math.PI) - 2) < 1e-9 && piston(Math.PI / 2) > 1 && piston(Math.PI / 2) < 1.2, 'the piston goes from one end of its stroke to the other in half a turn, and is past the middle at the quarter because the rod is short');
  for (const l of [.1, .3, .5]) {
    console.assert(Math.abs(valve(l, 0) - (l + LEAD)) < 1e-9 && Math.abs(Math.max(...Array.from({ length: 720 }, (_, j) => valve(l, j / 720 * TAU))) - travel(l)) < 1e-3, 'at dead centre the port is open by the lead, and the valve travels far enough to open it fully');
    const t = card(l), work = t.reduce((s, p, j) => s + p * (piston((j + 1) / 720 * TAU) - piston(j / 720 * TAU)), 0);
    console.assert(t.every(p => p >= AIR - 1e-9 && p <= BOILER + 1e-9) && work > 0 && t[5] === BOILER && t[540] === AIR, 'the card stays between boiler and exhaust pressure, encloses work, and the end is full of steam just after dead centre and empty on the way back');
  }
  console.assert([.1, .3, .5].every(l => way(l) > .25) && card(.3, 720, true)[365] === BOILER && card(.3, 720, true)[180] === AIR, 'the exhaust port is never nearly shut while an end is exhausting, and the right-hand end takes steam when the left is exhausting');
  console.assert(cutoff(.1) > cutoff(.3) && cutoff(.3) > cutoff(.5) && cutoff(.5) > .4 && cutoff(.1) < .95, 'more lap cuts the steam off earlier in the stroke');
  console.assert(phase(.3, .2) === 'steam' && phase(.3, 2.1) === 'expanding' && phase(.3, 4) === 'exhaust' && phase(.3, 5.9) === 'cushion', 'steam, then expansion, then exhaust, then a cushion, once round');
  console.log('ENGINE SELFTEST DONE', $('readout').textContent);
}
window.engine = { travel, advance, valve, piston, card, cutoff, phase, get turn() { return turn; }, set turn(v) { turn = v; tell(); draw(); } };
