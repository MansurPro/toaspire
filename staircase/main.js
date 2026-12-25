// Staircase: two lock chambers sharing a middle gate. Water only runs downhill, a gate only opens with level water
// on both sides, and the top chamber empties into the bottom one. Plain 2D canvas, no libraries.

// ---------- the water ----------
// Levels are in rises: the bottom pound stands at 0, the top pound at 2. Chamber A (bottom) works between 0 and 1,
// chamber B (top) between 1 and 2. Both chambers hold the same, so a rise lost by one is a rise gained by the other.
export const K = .55, BRIM = 1.4, MOP = 20, SILL = .55, EVEN = .04, BOATS = 6;       // paddle flow; where A's walls end; how low B can drain; how level is level; boats in a shift (MOP: the seconds a flood costs)
export const fresh = () => ({ a: 0, b: 2, paddle: [false, false, false], gate: [false, false, false], used: 0, spilt: 0 });
// One moment of water. Paddles pass a flow that goes as the root of the head; an open gate passes eight times as much.
export function flow(s, dt) {
  const pass = i => (s.paddle[i] ? K : 0) + (s.gate[i] ? 8 * K : 0), run = (head, k) => Math.min(head, k * Math.sqrt(head) * dt);
  let q = s.a > 0 ? run(s.a, pass(0)) : 0; s.a -= q;                        // bottom gate: chamber A into the bottom pound
  const head = s.b - Math.max(s.a, SILL); if (head > 0) { q = run(head / 2, pass(1)); s.b -= q; s.a += q; }      // middle gate: chamber B into chamber A
  if (s.b < 2) { q = run(2 - s.b, pass(2)); s.b += q; s.used += q; }        // top gate: the top pound into chamber B, and that water is spent for good
  if (s.a > BRIM) { s.spilt += s.a - BRIM; s.a = BRIM; return true; }       // over the bottom gates and down the towpath
  return false;
}
// May gate i swing? Only with the water level on both sides. Returns the difference in rises, 0 if it may.
export function held(s, i) { const d = i === 0 ? s.a : i === 1 ? s.b - s.a : 2 - s.b; return Math.abs(d) < EVEN ? 0 : d; }
// The staircase is set for a boat when the bottom chamber is empty and the top one full, whichever way she is going.
export const isSet = s => s.a < EVEN && s.b > 2 - EVEN;
// The water a boat floats on at x: pounds outside, chambers between the gates at x = 0, 2 and 4.
export const levelAt = (s, x) => x < 0 ? 0 : x < 2 ? s.a : x < 4 ? s.b : 2;
// Move a boat along. She stops short of a shut gate, or an open one with a step of water in it, and goes through an open, level one. `dir` is 1 going up, -1 going down.
export function sail(boat, s, dt) {
  const want = boat.x + boat.dir * dt * .9;
  for (let i = 0; i < 3; i++) { const g = i * 2, stop = g - boat.dir * .95; if ((!s.gate[i] || held(s, i)) && (boat.x - stop) * (want - stop) <= 0 && Math.abs(boat.x - stop) < .9) { boat.x = stop; return false; } }
  boat.x = want; return true;
}
const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Which way each of the shift's boats is going: three up and three down, in an order that changes with the seed.
export function traffic(seed) { const r = mulberry(seed), d = [1, 1, 1, -1, -1, -1]; for (let i = 5; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }

const $ = id => document.getElementById(id), canvas = $('cut'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), G = css.getPropertyValue('--g').trim(), I = css.getPropertyValue('--i').trim(), P = css.getPropertyValue('--piece').trim();
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const NAMES = ['bottom', 'middle', 'top'];
let s = fresh(), order = traffic(1), n = 0, boat = null, clock = 0, state = 'idle', away = false, shown = '', seed = (Date.now() / 1000 | 0) % 99991, asked = 0, wet = 0;
let best = Math.max(0, parseFloat(store.get('staircaseBest')) || 0);
let z = 60, ox = 0, oy = 0;                                               // pixels to a unit, and where the world's origin sits on the page
const said = msg => { $('said').textContent = msg; };
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let RISE = 1.15;                                                          // a rise is drawn taller than it is long, so the levels read: more so where the window is tall
const X = x => ox + x * z, Y = y => oy - y * z * RISE;

function tell() {
  const text = `<span>boat ${Math.min(BOATS, n + 1)} of ${BOATS}</span> <span>${mmss(clock)}</span> <span>${s.used.toFixed(1)} lockfuls</span> <span>${best ? 'best ' + mmss(best) : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  for (let i = 0; i < 3; i++) for (const k of ['gate', 'paddle']) $(k + i).setAttribute('aria-pressed', s[k][i]);
}

function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), high = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect();
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, high ? rail.bottom : read.bottom) + 10, bottom = (high ? read.top : rail.top) - 32;      // room under the bed for the chambers' names
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const keys = $('gate0').parentElement.getBoundingClientRect().height + 14;      // the two buttons over each gate need their room above the walls
  // z is never so small that the gates' buttons collide; a low window flattens the rises instead
  const wide = innerWidth < 700 ? 7 : 9.4;                                // a narrow window sees less of the two pounds
  z = Math.max(42, Math.min((innerWidth - 16) / wide, (bottom - top - keys) / (3.5 * 1.15))); RISE = Math.max(.6, Math.min(2.1, (bottom - top - keys) / (3.5 * z))); ox = innerWidth / 2 - 2 * z; oy = top + keys + (bottom - top - keys) / 2 + 1.0 * z * RISE;
  for (let i = 0; i < 3; i++) { const el = $('gate' + i).parentElement; el.style.left = X(i * 2) + 'px'; el.style.top = Y(i === 0 ? 1.4 : 2.4) - 8 + 'px'; }
  $('pinA').style.cssText = `left:${X(1)}px;top:${Y(-.5) + 8}px`; $('pinB').style.cssText = `left:${X(3)}px;top:${Y(.5) + 8}px`;
  draw();
}

function water(x1, x2, level, floor) {                                    // a surface, and under it rows of short dashes down to the bed
  if (level <= floor + .01) return;
  ctx.beginPath(); ctx.moveTo(X(x1), Y(level)); ctx.lineTo(X(x2), Y(level));
  for (let y = Y(level) + 9, row = 0; y < Y(floor) - 3; y += 9, row++) for (let x = X(x1) + 6 + (row % 2) * 9; x < X(x2) - 10; x += 18) { ctx.moveTo(x, y); ctx.lineTo(x + 7, y); }
  ctx.stroke();
}
function draw() {
  ctx.fillStyle = G; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = I; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  const L = -20, R = 24;
  ctx.beginPath(); ctx.moveTo(X(L), Y(-.5)); ctx.lineTo(X(2), Y(-.5)); ctx.lineTo(X(2), Y(.5)); ctx.lineTo(X(4), Y(.5)); ctx.lineTo(X(4), Y(1.5)); ctx.lineTo(X(R), Y(1.5));      // the bed: two steps up
  ctx.moveTo(X(L), Y(.3)); ctx.lineTo(X(0), Y(.3)); ctx.lineTo(X(0), Y(1.4)); ctx.lineTo(X(2), Y(1.4)); ctx.lineTo(X(2), Y(2.4)); ctx.lineTo(X(R), Y(2.4)); ctx.stroke();      // the far bank and the tops of the chamber walls
  water(L, 0, 0, -.5); water(0, 2, s.a, -.5); water(2, 4, s.b, .5); water(4, R, 2, 1.5);
  for (let i = 0; i < 3; i++) {                                           // each gate stands on its sill; shut it is ruled double, open it is two stubs at the coping
    const x = X(i * 2), foot = Y([-.5, .5, 1.5][i]), head = Y(i === 0 ? 1.4 : 2.4);
    ctx.beginPath();
    if (s.gate[i]) { ctx.moveTo(x - 4, head); ctx.lineTo(x - 4, head + 12); ctx.moveTo(x + 4, head); ctx.lineTo(x + 4, head + 12); }
    else { ctx.moveTo(x - 4, head); ctx.lineTo(x - 4, foot); ctx.moveTo(x + 4, head); ctx.lineTo(x + 4, foot); }
    ctx.stroke();
    const py = foot - (s.paddle[i] ? 26 : 12);                            // the paddle: a square low in the gate, filled when shut, lifted and hollow when drawn
    ctx.fillStyle = s.paddle[i] ? G : I; ctx.fillRect(x - 6, py, 12, 12); ctx.strokeRect(x - 6, py, 12, 12); ctx.fillStyle = I;
    if (s.paddle[i] && !s.gate[i] && Math.abs(held(s, i)) > .01) { ctx.beginPath(); for (let k = 0; k < 3; k++) { const yy = foot - 3 - k * 5, off = (wet * 40 + k * 7) % 14; ctx.moveTo(x - 10 - off, yy); ctx.lineTo(x - 18 - off, yy); } ctx.stroke(); }      // and the water running through it, downhill
  }
  if (spilling) { ctx.beginPath(); for (let k = 0; k < 4; k++) { const off = (wet * 50 + k * 9) % 16, x = X(0) - 8 - k * 3; ctx.moveTo(x, Y(BRIM) + off); ctx.lineTo(x, Y(BRIM) + off + 8); ctx.moveTo(x - 14, Y(.3) - 4 - off * .4); ctx.lineTo(x - 22, Y(.3) - 4 - off * .4); } ctx.stroke(); }      // over the bottom gates, and along the towpath
  if (boat) {
    const y = Y(levelAt(s, boat.x)), x = X(boat.x), u = z * .7, d = boat.dir;      // the playing piece: a narrowboat, bow to the way she is going
    ctx.fillStyle = P; ctx.beginPath(); ctx.moveTo(x - u * d, y - z * .2); ctx.lineTo(x + u * d, y - z * .2); ctx.lineTo(x + u * .82 * d, y + z * .1); ctx.lineTo(x - u * .9 * d, y + z * .1); ctx.closePath(); ctx.fill();
    ctx.fillRect(Math.min(x - u * .8 * d, x + u * .25 * d), y - z * .4, u * 1.05, z * .2); ctx.fillStyle = I;
  }
}

// ---------- hands ----------
function work(kind, i) {
  if (state !== 'run') return said('Press Start the shift first.');
  if (kind === 'paddle') { s.paddle[i] = !s.paddle[i]; said(s.paddle[i] ? `${cap(NAMES[i])} paddle drawn.` : `${cap(NAMES[i])} paddle dropped.`); }
  else if (s.gate[i]) { if (boat && Math.abs(boat.x - i * 2) < .96) return said('She is in the gateway. Let her through first.'); s.gate[i] = false; said(`${cap(NAMES[i])} gate shut.`); }
  else {
    const d = held(s, i);
    if (d) { const p = i === 1 && d < 0 ? 2 : i, side = i === 0 ? 'in the bottom chamber' : i === 2 ? 'in the top pound' : d > 0 ? 'in the top chamber' : 'in the bottom chamber'; return said(`The ${NAMES[i]} gate will not move: the water stands ${Math.round(Math.abs(d) * 250)} cm higher ${side}. ${s.paddle[p] ? `The ${NAMES[p]} paddle is drawn: wait for the water to level, and shut whatever is letting it away below.` : `Draw the ${NAMES[p]} paddle to level it.`}`); }
    s.gate[i] = true; said(`${cap(NAMES[i])} gate open.`);
  }
  tell(); draw();
}
const cap = w => w[0].toUpperCase() + w.slice(1);
for (let i = 0; i < 3; i++) for (const k of ['gate', 'paddle']) $(k + i).addEventListener('click', () => work(k, i));
function arrive() {
  boat = { dir: order[n], x: order[n] > 0 ? -2.4 : 6.4 };
  said(`Boat ${n + 1}, going ${boat.dir > 0 ? 'up' : 'down'}. ${isSet(s) ? 'The staircase is set for her.' : 'Set the staircase first: bottom chamber empty, top chamber full.'}`);
}
function start() {
  s = fresh(); spilling = dry = false; seed = (seed * 7 + 13) % 99991; order = traffic(seed); n = 0; clock = 0; state = 'run'; $('go').textContent = 'Start again'; asked = 0; arrive(); tell();
}
$('go').addEventListener('click', () => {
  if (state === 'run' && performance.now() - asked > 3000) { asked = performance.now(); return said('Press again to send the boats away and start the shift over.'); }
  start();
});
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now(), spilling = false, dry = false;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away || state !== 'run') return;
  clock += dt; wet += dt;
  let over = false; for (let t = dt; t > 0; t -= .01) over = flow(s, Math.min(.01, t)) || over;
  if (over && !spilling) { clock += MOP; said(`Water over the bottom gates and down the towpath: the bottom chamber was not empty when the top one was let into it. ${MOP} seconds lost.`); }      // said once, and paid for once, each time it starts
  spilling = over;
  const low = s.b < SILL + .02; if (low && !dry) said('The top chamber is down on its sill: the water ran straight through the bottom chamber and away. Shut the bottom gate and fill from the top.'); dry = low;
  if (boat) {
    sail(boat, s, dt);
    if (boat.x < -2.6 || boat.x > 6.6) {
      n++; boat = null;
      if (n >= BOATS) { state = 'over'; const won = !best || clock < best; if (won) { best = clock; store.set('staircaseBest', best); } $('go').textContent = 'Start the shift'; said(`All six through in ${mmss(clock)}, on ${s.used.toFixed(1)} lockfuls of water${won ? ': your best time' : `; your best is ${mmss(best)}`}.`); }
      else arrive();
    }
  }
  tell(); draw();
}
tell(); resize(); said('A staircase of two locks. Press Start the shift, then work the gates and paddles to pass six boats, three up and three down.'); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const run = (w, secs) => { let f = false; for (let i = 0; i < secs * 100; i++) f = flow(w, .01) || f; return f; };
  let w = fresh(); console.assert(isSet(w) && held(w, 0) === 0 && held(w, 2) === 0 && held(w, 1) > 1.9, 'a set staircase: bottom empty, top full, and two rises of water against the middle gate');
  w.paddle[1] = true; let f = run(w, 12); console.assert(!f && Math.abs(w.a - 1) < .01 && Math.abs(w.b - 1) < .01 && held(w, 1) === 0 && w.used === 0, 'the top chamber let into the empty bottom one: they meet at one rise, and no new water is spent');
  w.paddle[1] = false; w.paddle[2] = true; run(w, 12); console.assert(Math.abs(w.b - 2) < .01 && Math.abs(w.used - 1) < .02 && Math.abs(w.a - 1) < .01, 'filling the top chamber from the pound spends one lockful');
  w.paddle[2] = false; w.paddle[1] = true; f = run(w, 12); console.assert(f && w.a === BRIM && w.spilt > .15, 'let the top chamber into a bottom one already full and it goes over the gates');
  w = fresh(); w.gate[0] = true; w.paddle[1] = true; run(w, 20); console.assert(w.a < .02 && Math.abs(w.b - SILL) < .02, 'with the bottom gate open the top chamber drains to its sill and no further');
  const up = { dir: 1, x: -2.4 }; w = fresh(); for (let i = 0; i < 300; i++) sail(up, w, .02); console.assert(Math.abs(up.x + .95) < 1e-9, 'a boat stops short of a shut gate');
  w.gate[0] = true; for (let i = 0; i < 300; i++) sail(up, w, .02); console.assert(Math.abs(up.x - 1.05) < 1e-9 && levelAt(w, up.x) === w.a, 'and goes through an open one, to wait at the next');
  const dn = { dir: -1, x: 6.4 }; for (let i = 0; i < 300; i++) sail(dn, w, .02); console.assert(Math.abs(dn.x - 4.95) < 1e-9, 'a boat coming down waits above the top gate');
  for (let k = 1; k < 50; k++) { const d = traffic(k); console.assert(d.length === 6 && d.reduce((p, q) => p + q, 0) === 0, 'three boats up and three down in every shift'); }
  console.log('STAIRCASE SELFTEST DONE', $('readout').textContent);
}
window.staircase = { flow, held, isSet, sail, traffic, levelAt, work, get s() { return s; }, get boat() { return boat; }, get state() { return state; }, get n() { return n; } };
