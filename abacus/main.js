// Abacus: a soroban of five rods, and a bill of six numbers to add on it against the clock.
// On each rod one bead above the beam counts five and four below count one each; a bead counts when it is pushed against the beam.
// Plain 2D canvas, no libraries.

export const RODS = 5, BILL = 6;
// A rod's digit from its beads: `five` is whether the upper bead is down on the beam, `ones` how many lower beads are up against it.
export const digit = (five, ones) => (five ? 5 : 0) + ones;
// The beads that show a digit: [five, ones].
export const beads = d => [d >= 5, d % 5];
// The number a frame shows, rods given from the left (most significant first).
export const value = rods => rods.reduce((n, d) => n * 10 + d, 0);
// The rods that show a number.
export const rodsOf = n => String(n).padStart(RODS, '0').split('').map(Number);
// What a press on a bead does to its rod's digit. Bead 0 is the upper one; beads 1 to 4 are the lower ones counted down from the beam.
// A lower bead goes up to the beam taking those above it, or comes away taking those below it.
export function press(d, bead) { const [five, ones] = beads(d); return bead === 0 ? digit(!five, ones) : digit(five, ones >= bead ? bead - 1 : bead); }
const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// A bill: six numbers, the first two small, some that carry, none over 480.
export function bill(seed) { const r = mulberry(seed); return Array.from({ length: BILL }, (_, k) => k < 2 ? 12 + Math.floor(r() * 78) : 25 + Math.floor(r() * 456)); }

const $ = id => document.getElementById(id), canvas = $('frame'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
let rods = [0, 0, 0, 0, 0], at = 4, seed = (Date.now() / 1000 | 0) % 99991, list = bill(seed), n = -1, total = 0, clock = 0, state = 'idle', away = false, shown = '', asked = 0, geo = {};      // n: which number of the bill is being added (-1 before the bill starts)
let best = Math.max(0, parseFloat(store.get('abacusBest')) || 0);
const shownAt = Array.from({ length: RODS }, () => [0, 0, 0, 0, 0]);       // where each bead is drawn, easing to where it belongs: 0 away from the beam, 1 against it
const said = msg => { $('said').textContent = msg; };
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const PLACES = ['ten thousands', 'thousands', 'hundreds', 'tens', 'units'], still = matchMedia('(prefers-reduced-motion: reduce)');

function tell() {
  const text = `<span>${state === 'run' ? `${total - list[n]} + ${list[n]}` : state === 'over' ? `total ${total}` : 'no bill yet'}</span> <span>${state === 'idle' ? `${BILL} numbers to add` : `number ${Math.min(BILL, n + 1)} of ${BILL}`}</span> <span>${mmss(clock)}</span> <span>${best ? 'best ' + mmss(best) : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  for (let k = 0; k < RODS; k++) $('d' + k).textContent = rods[k];
  $('go').textContent = state === 'run' ? 'Start again' : state === 'over' ? 'Another bill' : 'Start the bill';
  canvas.setAttribute('aria-label', `A soroban of five rods showing ${value(rods)}.${state === 'run' ? ` The call is ${total - list[n]} and ${list[n]} more.` : ''} Left and right arrows choose a rod; up and down arrows change it by one; keys 1 to 4 press that bead below the beam, and 5 the bead above.`);
  const where = `${PLACES[at]} rod, ${rods[at]}`; if ($('where').textContent !== where) $('where').textContent = where;
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), high = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect();
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, high ? rail.bottom : read.bottom) + 14, bottom = (high ? read.top : rail.top) - 44, W = innerWidth - 28, H = Math.max(160, bottom - top);
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bh = Math.min(H / 7.6, 64), gap = Math.min(W / (RODS + .6), bh * 2.3), fw = gap * (RODS + .6), fh = bh * 7.6, x0 = innerWidth / 2 - fw / 2, y0 = top + (H - fh) / 2;      // the frame is 7.6 beads tall: a bead's travel is about its own height, as on a real one
  geo = { bh, gap, fw, fh, x0, y0, beam: y0 + bh * 2.2, rodX: k => x0 + gap * (k + .8) };
  for (let k = 0; k < RODS; k++) { const el = $('d' + k); el.style.left = geo.rodX(k) + 'px'; el.style.top = y0 + fh + 18 + 'px'; }
  draw();
}
// Where bead `b` of a rod sits, by how far it is towards the beam (0 to 1).
function beadY(b, t) { const { bh, y0, beam, fh } = geo; return b === 0 ? y0 + bh * .62 + t * (beam - bh * .62 - (y0 + bh * .62)) : (y0 + fh - bh * .62 - (4 - b) * bh * 1.02) + t * ((beam + bh * .62 + (b - 1) * bh * 1.02) - (y0 + fh - bh * .62 - (4 - b) * bh * 1.02)); }
function draw() {
  const { bh, gap, fw, fh, x0, y0, beam, rodX } = geo; if (!bh) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  ctx.strokeRect(x0, y0, fw, fh); ctx.fillRect(x0, beam - 5, fw, 10);                                     // the frame and its beam
  for (let k = 0; k < RODS; k++) {
    const x = rodX(k); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + fh); ctx.stroke();      // the rod
    for (let b = 0; b < 5; b++) {
      const t = shownAt[k][b], y = beadY(b, t), w = gap * .42, counted = t > .5;
      ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * .45, y - bh * .46); ctx.lineTo(x + w * .45, y - bh * .46); ctx.lineTo(x + w, y); ctx.lineTo(x + w * .45, y + bh * .46); ctx.lineTo(x - w * .45, y + bh * .46); ctx.closePath();
      ctx.fillStyle = counted ? INK : GROUND; ctx.fill(); ctx.stroke(); ctx.fillStyle = INK;      // a bead that counts is filled; one that does not is the wall with a rule round it
    }
    if (k === at && document.activeElement === canvas) { ctx.beginPath(); ctx.moveTo(x - gap * .4, y0 + fh + 6); ctx.lineTo(x + gap * .4, y0 + fh + 6); ctx.moveTo(x - gap * .4, y0 + fh + 12); ctx.lineTo(x + gap * .4, y0 + fh + 12); ctx.stroke(); }      // the chosen rod, ruled double under the frame
    if (k === RODS - 1 || (RODS - 1 - k) % 3 === 0) { ctx.beginPath(); ctx.arc(x, beam, 3, 0, 7); ctx.fillStyle = GROUND; ctx.fill(); ctx.fillStyle = INK; }      // the unit points on the beam: units, thousands
  }
}

// ---------- hands ----------
function set(k, d) {
  rods[k] = Math.max(0, Math.min(9, d)); at = k; tell();
  if (state === 'run' && value(rods) === total) {                         // the frame reads the running total: on to the next number
    if (n + 1 >= BILL) { state = 'over'; const won = !best || clock < best; if (won) { best = Math.max(1, Math.floor(clock)); store.set('abacusBest', best); } said(`${total}. The bill is added in ${mmss(clock)}${won ? ', your best' : `; your best is ${mmss(best)}`}.`); tell(); }
    else { n++; total += list[n]; said(n === 1 ? `${value(rods)}. Leave it there and add ${list[n]} on top: the frame must read the sum.` : `${value(rods)}. Now add ${list[n]}.`); tell(); }
  }
}
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button > 0) return;
  const { gap, bh, rodX } = geo; let k = 0; for (let j = 1; j < RODS; j++) if (Math.abs(e.clientX - rodX(j)) < Math.abs(e.clientX - rodX(k))) k = j;
  if (Math.abs(e.clientX - rodX(k)) > gap * .5) return;
  for (let b = 0; b < 5; b++) { const [five, ones] = beads(rods[k]), t = b === 0 ? +five : +(ones >= b); if (Math.abs(e.clientY - beadY(b, t)) < bh * .55) { set(k, press(rods[k], b)); return; } }
});
canvas.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { at = Math.max(0, Math.min(RODS - 1, at + (e.key === 'ArrowLeft' ? -1 : 1))); e.preventDefault(); tell(); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); set(at, rods[at] + (e.key === 'ArrowUp' ? 1 : -1)); }
  else if (/^[1-5]$/.test(e.key)) set(at, press(rods[at], e.key === '5' ? 0 : +e.key));
});
canvas.addEventListener('focus', () => tell()); canvas.addEventListener('blur', () => tell());
$('rail').addEventListener('submit', e => {
  e.preventDefault();
  if (state === 'run' && performance.now() - asked > 3000) { asked = performance.now(); return said('Press again to tear up this bill and start another.'); }
  seed = (seed * 7 + 13) % 99991; list = bill(seed); rods = [0, 0, 0, 0, 0]; n = 0; total = list[0]; clock = 0; state = 'run'; asked = 0; at = RODS - 1;
  said(`Cleared. Add ${list[0]}: push beads to the beam until the frame reads it.`); tell(); canvas.focus({ preventScroll: true });
});
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize);

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away) return;
  if (state === 'run') { clock += dt; if (Math.floor(clock) !== Math.floor(clock - dt)) tell(); }
  for (let k = 0; k < RODS; k++) { const [five, ones] = beads(rods[k]); for (let b = 0; b < 5; b++) { const to = b === 0 ? +five : +(ones >= b); shownAt[k][b] = still.matches ? to : shownAt[k][b] + (to - shownAt[k][b]) * Math.min(1, dt * 22); } }
  draw();
}
tell(); resize(); said('The bead above the beam counts five, each below counts one, when it touches the beam. Push some about, then start the bill.'); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (let d = 0; d < 10; d++) console.assert(digit(...beads(d)) === d, 'every digit has its beads and the beads read back as the digit');
  console.assert(value(rodsOf(4072)) === 4072 && rodsOf(86).join('') === '00086' && value([0, 0, 1, 2, 3]) === 123, 'a number sits on the rods by place, units on the right');
  console.assert(press(0, 0) === 5 && press(7, 0) === 2 && press(0, 3) === 3 && press(3, 3) === 2 && press(3, 1) === 0 && press(8, 4) === 9 && press(9, 2) === 6, 'a pressed lower bead takes the beads beyond it along; the upper bead goes to and fro');
  for (let k = 1; k < 40; k++) { const b = bill(k), sum = b.reduce((p, q) => p + q, 0); console.assert(b.length === BILL && b.every(v => v >= 12 && v <= 480) && sum < 10 ** RODS, 'every bill is six numbers the frame can hold'); }
  console.log('ABACUS SELFTEST DONE', $('readout').textContent);
}
window.abacus = { digit, beads, value, rodsOf, press, bill, set, get rods() { return rods; }, get list() { return list; }, get total() { return total; }, get state() { return state; }, get n() { return n; } };
