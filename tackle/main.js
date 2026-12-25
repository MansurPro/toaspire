// Tackle: a rope rove through two blocks. Every part of rope holding the lower block takes a share of the load, so the pull is that much lighter,
// and for every metre the load rises each of those parts must shorten a metre, so the rope hauled is that much longer. Nothing is had for nothing.
// Plain 2D canvas, no libraries. Metres and kilograms; the floor is height 0.

export const LOSS = .03, ARM = 40, RISE = 2;                                 // each sheave eats 3% of the pull; what one person can pull, in kg; how high the load has to go, in m
// What is left of the pull after the rope has gone round n sheaves.
export const kept = n => (1 - LOSS) ** n;
// The pull needed on the hauling part to raise a load on n parts of rope.
export const pull = (load, n) => load / (n * kept(n));
// How far the load rises for a length of rope hauled, and the rope to haul for a rise.
export const rise = (rope, n) => rope / n;
export const rope = (up, n) => up * n;
// Whether one person can do it.
export const can = (load, n) => pull(load, n) <= ARM;

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), REST = 2.3, LOW = 1.05, TOP = 3.5;      // where the hand waits, how low an arm reaches, where the upper block hangs
let n = 2, load = 60, hauled = 0, hand = REST, drag = null, held = false, away = false, done = false, shown = '', spoken = '', asked = -Infinity, back = false, geo = {};

const up = () => rise(hauled, n);
function tell(line) {
  const need = pull(load, n), text = `<span>${n} ${n === 1 ? 'part' : 'parts'} of rope</span> <span>pull ${need.toFixed(0)} kg of your ${ARM}</span> <span>${hauled.toFixed(1)} m hauled, load up ${up().toFixed(2)} m</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  if (line && line !== spoken) $('said').textContent = spoken = line;
  $('pinLoad').textContent = `${load} kg`; $('pinRope').textContent = `${hauled.toFixed(1)} m of rope in`; $('pinUp').textContent = `load ${up().toFixed(2)} m up`;
  canvas.setAttribute('aria-label', `A beam with a block hung from it and a second block below, ${n} ${n === 1 ? 'part' : 'parts'} of rope between them, a ${load} kilogram load on the lower block ${up() < .005 ? 'resting on the floor' : `${up().toFixed(2)} metres off the floor`}, and the hauling part of the rope coming down to a hand ring at the right. Along the floor two ticked lines at one scale: the ${hauled.toFixed(1)} metres of rope hauled in so far, of ${rope(RISE, n)} to haul, and above it the load's rise, of ${RISE}.`);
}
const opening = () => can(load, n) ? `Haul the ring down, let it go, and haul again. ${n === 1 ? 'One part of rope: you pull the whole load, and a little more for the sheave.' : `${['', '', 'Two', 'Three', 'Four', '', 'Six'][n]} parts share the load, so you pull ${['', '', 'half', 'a third', 'a quarter', '', 'a sixth'][n]} of it, and a little more for the sheaves.`}` : `It will not move: ${load} kg on ${n} ${n === 1 ? 'part' : 'parts'} needs ${pull(load, n).toFixed(0)} kg on the rope, and you have ${ARM}. Reeve more parts.`;
function reset(line) { hauled = 0; hand = REST; done = false; asked = -Infinity; tell(line ?? opening()); draw(); }
// Haul in some rope (metres). Nothing moves if the pull is beyond one person.
function haul(by) {
  if (done || by <= 0) return 0;
  if (!can(load, n)) { tell(opening()); return 0; }
  const take = Math.min(by, rope(RISE, n) - hauled); hauled += take;
  if (hauled >= rope(RISE, n) - 1e-9) {
    done = true; const need = pull(load, n);
    tell(`Up. You hauled ${hauled.toFixed(0)} m of rope at ${need.toFixed(1)} kg to lift ${load} kg by ${RISE} m: ${(hauled * need).toFixed(0)} kilogram-metres in for ${load * RISE} out, the difference lost in the sheaves.`);
  } else tell(n > 1 && up() > .5 && spoken === opening() ? `Every metre the load rises takes ${n} m of rope: that is the price of the lighter pull.` : undefined);
  return take;
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, wide = W > (bottom - top) * .8 + 420, floor = bottom - (wide ? 30 : 64), z = Math.min((floor - top - 8) / 4, W / 3.4);
  const bx = wide ? left + z * 1.5 : left + z * 1.25, hx = bx + z * 1.15, lay0 = wide ? hx + z * .45 : left + 10, layz = Math.min(z, (right - lay0 - 160) / 12);      // the two lengths lie along the floor at one scale: beside the tackle on a wide wall, under the floor on a narrow one
  geo = { left, right, floor, z, bx, hx, lay0, layz, wide };
  draw();
}
function draw() {
  const { left, right, floor, z, bx, hx, lay0, layz, wide } = geo; if (!z) return;
  const X = m => bx + m * z, Y = m => floor - m * z, h = up(), line = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); ctx.stroke(); };
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  line(left, floor, right, floor);                                           // the floor
  line(X(-1), Y(3.9), X(1.5), Y(3.9)); for (let m = -.9; m < 1.5; m += .2) line(X(m), Y(3.9), X(m + .1), Y(3.9) - 8);      // the beam, hatched above
  const wB = Math.max(.42, n * .14 + .18), yL = h + 1.05, part = i => (i - (n - 1) / 2) * .14;
  line(X(0), Y(3.9), X(0), Y(TOP + .15));                                    // the strop the upper block hangs by
  for (let i = 0; i < n; i++) line(X(part(i)), Y(TOP - .15), X(part(i)), Y(yL + .15));      // the parts of rope between the blocks
  const up0 = Math.ceil(n / 2), low0 = Math.floor(n / 2), block = (y, sheaves) => {      // a block: a pin for each sheave; with an odd count the upper block has one more
    ctx.fillStyle = GROUND; ctx.beginPath(); ctx.roundRect(X(-wB / 2), Y(y + .15), wB * z, .3 * z, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK;
    for (let i = 0; i < sheaves; i++) { ctx.beginPath(); ctx.arc(X((i - (sheaves - 1) / 2) * .28), Y(y), 3, 0, 7); ctx.fill(); }
  };
  block(TOP, up0); if (low0) block(yL, low0); else { ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(0), Y(yL), 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; }      // one part needs no lower block: the rope is made fast to a ring
  if (n > 1) { ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(part(0)), n % 2 ? Y(yL + .15) - 5 : Y(TOP - .15) + 5, 5, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; }      // the becket, where the standing end is made fast: on the upper block for an even count, the lower for an odd
  line(X(0), Y(yL - (low0 ? .15 : .07)), X(0), Y(h + .6));                  // the hook
  ctx.fillStyle = PIECE; ctx.fillRect(X(-.36), Y(h + .6), .72 * z, .6 * z); ctx.fillStyle = INK;      // the playing piece: the load
  ctx.save(); ctx.setLineDash([6, 6]); line(X(-.9), Y(RISE), X(.9), Y(RISE)); ctx.restore();      // where its foot has to come to
  // the hauling part: from the upper block's outermost sheave down to the hand, with a mark every quarter metre that travels with the rope
  const ax = X((up0 - 1) / 2 * .28) + 4, ay = Y(TOP), hy = Y(hand), len = Math.hypot(hx - ax, hy - ay) / z; line(ax, ay, hx, hy);
  for (let m = (hauled % .25 + .25) % .25; m < len - .08; m += .25) { const f = m / len, px = ax + (hx - ax) * f, py = ay + (hy - ay) * f, nx = (hy - ay) / (len * z), ny = -(hx - ax) / (len * z); line(px - nx * 5, py - ny * 5, px + nx * 5, py + ny * 5); }
  ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(hx, hy + 13, 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK;      // the ring to haul by
  // the bargain, laid along the floor at one scale: the rope hauled in, and above it how far the load has risen. Dashed to where each will end, a tick to a metre.
  const ly = wide ? floor - 12 : floor + 44, ry = ly - 22, bar = (y, got, all) => {
    ctx.save(); ctx.setLineDash([2, 6]); line(lay0 + got * layz, y, lay0 + all * layz, y); ctx.restore(); line(lay0 + all * layz, y - 7, lay0 + all * layz, y + 7);
    if (got > 0) line(lay0, y, lay0 + got * layz, y); for (let m = 0; m <= got + 1e-9; m++) line(lay0 + m * layz, y - 5, lay0 + m * layz, y + 5);
  };
  bar(ly, hauled, rope(RISE, n)); bar(ry, h, RISE);
  const pin = (id, x, y) => { $(id).style.cssText = `left:${x}px;top:${y}px`; };
  pin('pinLoad', X(.42), Y(h + .3)); pin('pinMark', X(-.95), Y(RISE)); pin('pinHaul', hx + 20, hy + 13); pin('pinRope', lay0 + rope(RISE, n) * layz + 12, ly); pin('pinUp', lay0 + RISE * layz + 12, ry);
}

// ---------- hands ----------
canvas.addEventListener('pointerdown', e => {
  const { hx, floor, z } = geo, hy = floor - hand * z + 13;
  if (!e.isPrimary || e.button > 0 || Math.hypot(e.clientX - hx, e.clientY - hy) > 44) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ }
  drag = e.clientY;
});
canvas.addEventListener('pointermove', e => {
  const { hx, floor, z } = geo; canvas.style.cursor = drag !== null ? 'grabbing' : Math.hypot(e.clientX - hx, e.clientY - (floor - hand * z + 13)) < 44 ? 'grab' : '';
  if (drag === null || !e.isPrimary) return;
  const want = Math.min((e.clientY - drag) / z, hand - LOW); drag = e.clientY;
  if (want > 0) hand -= haul(want); draw();                                 // only a pull downward hauls; easing back up gives nothing away, the cleat holds
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });
let timer = 0, long = false;                                              // a tap is a short tug; held a quarter second it goes on hauling
$('haul').addEventListener('pointerdown', () => { long = false; clearTimeout(timer); timer = setTimeout(() => { long = held = true; back = false; }, 250); });
for (const type of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) $('haul').addEventListener(type, () => { clearTimeout(timer); held = false; });
$('haul').addEventListener('click', e => { if (long && e.detail) return; hand = Math.min(hand, REST); hand -= haul(Math.min(.15, hand - LOW)); draw(); });      // Enter and Space come here too
addEventListener('keydown', e => { if (e.key !== 'ArrowDown' || e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); haul(.1); draw(); });
$('rail').addEventListener('change', e => {
  const { name, value } = e.target; if (name !== 'parts' && name !== 'load') return;
  if (name === 'parts') n = +value; else load = +value;
  reset((hauled > 0 ? 'The load is set down. ' : '') + opening());
});
$('rail').addEventListener('submit', e => e.preventDefault());
$('lower').addEventListener('click', () => { if (hauled > .5 && !done && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to let the load down: ${hauled.toFixed(1)} m of hauling will go with it.`); } reset('Lowered to the floor. ' + opening()); });
addEventListener('blur', () => { away = true; held = false; clearTimeout(timer); }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (t - last) / 1000)); last = t;
  if (away) return;
  if (held) {                                                                // the Haul button: hand over hand, an arm's length at a time
    if (back) { hand = still.matches ? REST : Math.min(REST, hand + dt * 3); back = hand < REST; } else { const took = haul(Math.min(dt * .9, hand - LOW)); hand -= took; back = took > 0 && hand <= LOW + 1e-6; if (!took) held = false; } draw();      // at arm's length the hand goes back up for more
  } else if (drag === null && hand < REST) { hand = still.matches ? REST : Math.min(REST, hand + dt * 3); draw(); }      // let go, the hand goes back up for another haul
}
reset(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(Math.abs(pull(120, 4) - 120 / (4 * .97 ** 4)) < 1e-12 && pull(120, 4) > 30 && pull(120, 4) < 34.5, 'four parts carry a quarter each, and the sheaves ask a little more');
  console.assert(rope(RISE, 6) === 12 && Math.abs(rise(3, 4) - .75) < 1e-12 && rise(rope(1.3, 3), 3) === 1.3, 'the rope hauled is the rise times the parts');
  const table = [60, 120, 180].map(w => [1, 2, 3, 4, 6].filter(k => can(w, k)).join()); console.assert(table.join(' | ') === '2,3,4,6 | 4,6 | 6', 'one person lifts 60 kg on two parts, 120 on four, 180 only on six');
  for (const k of [1, 2, 3, 4, 6]) console.assert(pull(100, k) * rope(RISE, k) > 100 * RISE && Math.abs(pull(100, k) * rope(RISE, k) * kept(k) - 100 * RISE) < 1e-9, 'the work put in is the work got out and the sheaves\' share, never less');
  console.log('TACKLE SELFTEST DONE', $('readout').textContent);
}
window.tackle = { kept, pull, rise, rope, can, haul: m => { const t = haul(m); draw(); return t; }, get hauled() { return hauled; }, get up() { return up(); }, get done() { return done; } };
