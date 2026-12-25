// Arch: a ring of stones stands if a line of thrust can be drawn from foot to foot that stays inside the stone all the way.
// Two rings of the same span and thickness, one round and one pointed, carry the same load on the crown. Plain 2D canvas, no libraries.
// Lengths are in half-spans: each arch is 2 wide between its feet.

// The two rings: the underside (lower) and the back (upper) of each, as heights over the ground at x. The pointed one is two arcs of radius 2, each struck from the opposite foot.
export const SHAPES = {
  round: { lower: x => Math.abs(x) < 1 ? Math.sqrt(1 - x * x) : 0, upper: (x, t) => Math.abs(x) < 1 + t ? Math.sqrt((1 + t) ** 2 - x * x) : 0 },
  pointed: { lower: x => Math.abs(x) < 1 ? Math.sqrt(4 - (Math.abs(x) + 1) ** 2) : 0, upper: (x, t) => Math.abs(x) < 1 + t ? Math.sqrt((2 + t) ** 2 - (Math.abs(x) + 1) ** 2) : 0 },
};
// With its feet at -x0 and x0 the line of thrust is y = M(x) / H, where M is the bending the loads would put on a beam of that span and H is the sideways push.
// It stays under the ring's back for H above `hmin` and over its underside for H below `hmax`; `at` is where each limit bites.
export function thrust(shape, t, load, x0, n = 240) {
  const { lower, upper } = SHAPES[shape], dx = 2 * x0 / n, xs = [], w = [], Ms = [];
  for (let i = 0; i < n; i++) { const x = -x0 + (i + .5) * dx; xs.push(x); w.push((upper(x, t) - lower(x)) * dx); }
  const weight = w.reduce((a, b) => a + b, 0); let hmin = 0, hmax = Infinity, M = 0, V = (weight + load) / 2; const at = [0, 0];
  for (let i = 0; i < n; i++) {
    const Mm = M + V * dx / 2 - w[i] * dx / 8, up = upper(xs[i], t), lo = lower(xs[i]); Ms.push(Mm);
    if (up > 1e-9 && Mm / up > hmin) { hmin = Mm / up; at[0] = xs[i]; }
    if (lo > 1e-9 && Mm / lo < hmax) { hmax = Mm / lo; at[1] = xs[i]; }
    M += V * dx - w[i] * dx / 2; V -= w[i]; if (i === n / 2 - 1) V -= load;      // the load sits on the joint at the crown
  }
  return { xs, Ms, hmin, hmax, at, weight, x0 };
}
// The best the ring can do: the feet placed, somewhere in its thickness, where the line of thrust has most room. It stands if hmax is not less than hmin.
export function best(shape, t, load) { let b = null; for (let k = 0; k <= 10; k++) { const c = thrust(shape, t, load, 1 + t * k / 10); if (!b || c.hmax / c.hmin > b.hmax / b.hmin) b = c; } return b; }
export const stands = b => b.hmax >= b.hmin;
// The least thickness at which a ring carries a load.
export function least(shape, load) { let lo = .01, hi = .8; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (stands(best(shape, m, load))) hi = m; else lo = m; } return hi; }
// The stones of a ring: each a four-cornered outline [[x, y], ...] with its two curved sides broken into short runs.
export function stones(shape, t, per = 7) {
  const out = [], arc = (r, f) => shape === 'round' ? [-(r * Math.cos(f * Math.PI)), r * Math.sin(f * Math.PI)] : null;
  if (shape === 'round') { const n = per * 2 + 1; for (let k = 0; k < n; k++) { const p = []; for (let s = 0; s <= 4; s++) p.push(arc(1, (k + s / 4) / n)); for (let s = 4; s >= 0; s--) p.push(arc(1 + t, (k + s / 4) / n)); out.push(p); } return out; }
  const side = (r, f, sign) => { const a = f * Math.acos(1 / r); return [sign * (r * Math.cos(a) - 1), r * Math.sin(a)]; };      // up one arc from its foot (f = 0) to the crown (f = 1)
  for (const sign of [-1, 1]) for (let k = 0; k < per + 1; k++) { const p = []; for (let s = 0; s <= 4; s++) p.push(side(2, (k + s / 4) / (per + 1), sign)); for (let s = 4; s >= 0; s--) p.push(side(2 + t, (k + s / 4) / (per + 1), sign)); out.push(p); }
  return out;
}

const $ = id => document.getElementById(id), canvas = $('yard'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)');
let t = .14, lambda = 0, struck = 0, away = false, spoken = '', shown = '', boxes = {}, calc = {};      // struck: 0 while the centering is in, then the seconds since it was struck
const load = () => lambda * thrust('round', t, 0, 1 + t).weight;            // the load is counted in round rings' weights, and is the same on both

function work() { for (const s of ['round', 'pointed']) { calc[s] = best(s, t, load()); calc[s].spare = t / least(s, load()); } }
// A ring within a tenth of the least thickness that would do only just stands.
const verdict = s => !stands(calc[s]) ? 'folds' : calc[s].spare < 1.1 ? 'only just stands' : 'stands';
function tell() {
  const text = `<span>round ${verdict('round')}</span> <span>pointed ${verdict('pointed')}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('thickv').textContent = (t * 50).toFixed(1) + '% of span'; $('thick').setAttribute('aria-valuetext', `the stone is ${(t * 50).toFixed(1)} hundredths of the span thick`);
  $('loadv').textContent = lambda ? lambda.toFixed(2) + ' arches' : 'none'; $('load').setAttribute('aria-valuetext', lambda ? `a load on the crown of ${lambda.toFixed(2)} times the round arch's own weight` : 'no load on the crown');
  $('go').textContent = struck ? 'Build again' : 'Strike the centering';
  const push = s => (calc[s].hmin / (calc[s].weight + load()) * 100).toFixed(0), r = verdict('round'), p = verdict('pointed');
  // what the stone can do while the centering is in; what it did once the centering is struck
  const line = struck ? (r !== 'folds' && p !== 'folds' ? 'Struck, and both stand on their own.' : r === 'folds' && p === 'folds' ? 'Struck, and both came down. Build again with thicker stone or less load.' : `Struck: the ${r === 'folds' ? 'round' : 'pointed'} arch came down and the ${r === 'folds' ? 'pointed' : 'round'} one stands.`)
    : (r !== 'folds' && p !== 'folds' ? `Both can stand. The round arch must push outward with at least ${push('round')}% of what it carries, the pointed one ${push('pointed')}%.`
      : r === 'folds' && p === 'folds' ? 'Neither can stand: no line of thrust fits inside either. Thicken the stone or lighten the load.'
        : `Only the ${r === 'folds' ? 'pointed' : 'round'} arch can stand: the other's line of thrust breaks out of the stone.`) + (r === 'only just stands' || p === 'only just stands' ? ' Small circles mark where a line has no room left.' : '');
  if (line !== spoken) $('said').textContent = spoken = line;
  canvas.setAttribute('aria-label', `Two arches of the same span and thickness, one round and one pointed, each with its line of thrust drawn dashed from foot to foot${lambda ? ' and a block of load on its crown' : ''}. ${struck ? 'The centering has been struck.' : 'Each still rests on its timber centering.'} The round one ${verdict('round')}; the pointed one ${verdict('pointed')}.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 36, left = 12, right = (side ? rail.left : innerWidth) - 12;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, tall = W < H * 1.25, bw = tall ? W : W / 2, need = [2.0, 2.75], z = tall ? Math.min(bw / 3.3, (H - 30) / (need[0] + need[1])) : Math.min(bw / 3.3, H / need[1]);
  boxes = { z, round: [left + bw / 2, tall ? top + need[0] * z : bottom], pointed: [left + (tall ? bw / 2 : bw * 1.5), bottom] };
  for (const s of ['round', 'pointed']) { const el = $('pin' + s[0].toUpperCase() + s.slice(1)); el.style.left = boxes[s][0] + 'px'; el.style.top = boxes[s][1] + 8 + 'px'; }
  draw();
}
function draw() {
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  const z = boxes.z, P = load(), side = Math.min(.6, Math.sqrt(P) * .7);
  for (const s of ['round', 'pointed']) {
    const [ox, oy] = boxes[s], X = x => ox + x * z, Y = y => oy - y * z, b = calc[s], ok = stands(b), fall = struck && !ok ? Math.min(1, struck / 1.1) : 0, { lower, upper } = SHAPES[s];
    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.beginPath(); ctx.moveTo(X(-1.6), Y(0)); ctx.lineTo(X(1.6), Y(0)); ctx.stroke();      // the ground
    // the stones; if the ring cannot stand and its centering is gone, they come down
    stones(s, t).forEach((p, k) => {
      const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length, e = fall * fall, rest = t / 2 + .02 + (k % 3) * .05, turn = e * (k % 2 ? 1 : -1) * (1.2 + (k % 4) * .3), dx = e * (cx * .25 + (k % 2 ? .08 : -.08)), dy = (cy - rest) * e;
      ctx.beginPath(); p.forEach(([x, y], i) => { const rx = (x - cx) * Math.cos(turn) - (y - cy) * Math.sin(turn), ry = (x - cx) * Math.sin(turn) + (y - cy) * Math.cos(turn); ctx[i ? 'lineTo' : 'moveTo'](X(cx + dx + rx), Y(cy - dy + ry)); }); ctx.closePath(); ctx.fillStyle = GROUND; ctx.fill(); ctx.fillStyle = INK; ctx.stroke();
    });
    // the centering: a timber rib under the ring, with its tie and posts, until it is struck; then it drops away
    const drop = struck ? Math.min(1, struck / .5) ** 2 * 3.4 : 0;
    if (drop < 3.3) { ctx.save(); ctx.beginPath(); ctx.rect(X(-1.6), 0, 3.2 * z, Y(0)); ctx.clip(); ctx.beginPath(); for (let i = 0; i <= 40; i++) { const x = -.985 + 1.97 * i / 40; ctx[i ? 'lineTo' : 'moveTo'](X(x), Y(lower(x) - .035 - drop)); } ctx.closePath(); for (const x of [-.6, 0, .6]) { ctx.moveTo(X(x), Y(-drop)); ctx.lineTo(X(x), Y(lower(x) - .035 - drop)); } ctx.stroke(); ctx.restore(); }
    if (fall < .05) {
      // the line of thrust, dashed, at the push that suits it best; a ring wherever it has no room left
      const H = ok ? Math.sqrt(b.hmin * b.hmax) : (b.hmin + b.hmax) / 2;
      const trace = () => { ctx.beginPath(); ctx.moveTo(X(-b.x0), Y(0)); b.xs.forEach((x, i) => ctx.lineTo(X(x), Y(b.Ms[i] / H))); ctx.lineTo(X(b.x0), Y(0)); ctx.stroke(); };
      ctx.save(); ctx.strokeStyle = GROUND; ctx.lineWidth = 7; trace(); ctx.restore();
      ctx.save(); ctx.setLineDash([7, 6]); trace(); ctx.restore();
      if (b.spare < 1.1) { for (const x of [b.at[0], -b.at[0], b.at[1], -b.at[1]]) { const i = b.xs.findIndex(q => Math.abs(q - x) < 1e-9); if (i >= 0) { ctx.beginPath(); ctx.arc(X(x), Y(b.Ms[i] / H), 7, 0, 7); ctx.stroke(); } } for (const x of [-b.x0, b.x0]) { ctx.beginPath(); ctx.arc(X(x), Y(0), 7, 0, 7); ctx.stroke(); } }
      if (P > 0) { const y0 = upper(0, t); ctx.strokeRect(X(-side / 2), Y(y0 + side), side * z, side * z); ctx.beginPath(); ctx.moveTo(X(-side / 2), Y(y0 + side)); ctx.lineTo(X(side / 2), Y(y0)); ctx.moveTo(X(side / 2), Y(y0 + side)); ctx.lineTo(X(-side / 2), Y(y0)); ctx.stroke(); }      // the load: a crossed block, as big as it is heavy
    } else if (P > 0) { const y0 = Math.max(t + .12, upper(0, t) * (1 - fall * fall)); ctx.fillStyle = GROUND; ctx.fillRect(X(-side / 2), Y(y0 + side), side * z, side * z); ctx.fillStyle = INK; ctx.strokeRect(X(-side / 2), Y(y0 + side), side * z, side * z); ctx.beginPath(); ctx.moveTo(X(-side / 2), Y(y0 + side)); ctx.lineTo(X(side / 2), Y(y0)); ctx.moveTo(X(side / 2), Y(y0 + side)); ctx.lineTo(X(-side / 2), Y(y0)); ctx.stroke(); }
  }
}

// ---------- hands ----------
$('rail').addEventListener('input', e => { if (e.target.id === 'thick') t = +e.target.value / 100; if (e.target.id === 'load') lambda = +e.target.value / 100; struck = 0; work(); tell(); draw(); });      // any change is built afresh on its centering
$('rail').addEventListener('submit', e => { e.preventDefault(); struck = struck ? 0 : (still.matches ? 9 : 1e-6); tell(); draw(); });
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away || !struck || struck > 2) return;
  struck += dt; draw();
}
work(); tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const r = least('round', 0), p = least('pointed', 0); console.assert(r > .1 && r < .125 && p > .07 && p < .09 && p < r, 'under its own weight a round ring must be about a ninth of its radius thick, and a pointed one may be thinner');
  const br = best('round', .2, 0), bp = best('pointed', .2, 0); console.assert(stands(br) && stands(bp) && Math.sqrt(bp.hmin * bp.hmax) / bp.weight < .6 * Math.sqrt(br.hmin * br.hmax) / br.weight, 'at the same thickness the pointed ring pushes outward much less for its weight');
  console.assert(least('round', .3) > least('round', 0) && least('pointed', .3) < least('round', .3), 'a load on the crown asks for a thicker ring, and the pointed ring still needs less');
  const b = thrust('round', .2, .1, 1.1); console.assert(Math.abs(b.Ms[0]) < .01 && Math.abs(b.Ms[b.Ms.length - 1]) < .01 && b.Ms[120] > b.Ms[60] && Math.abs(b.Ms[60] - b.Ms[179]) < 1e-9, 'the bending is nothing at the feet, greatest at the crown, and the same either side');
  console.assert(Math.abs(thrust('round', .2, 0, 1.2).weight - Math.PI * (1.44 - 1) / 2) < .005, 'the round ring weighs what a half ring of stone should');
  console.assert(stones('round', .2).length === 15 && stones('pointed', .2).length === 16 && stones('pointed', .2).every(q => q.every(([x, y]) => y >= -1e-9 && Math.abs(x) <= 1.2 + 1e-9)), 'fifteen stones in the round ring with one for a keystone, eight to each side of the pointed one');
  console.log('ARCH SELFTEST DONE', $('readout').textContent);
}
window.arch = { thrust, best, stands, least, stones, get calc() { return calc; }, get struck() { return struck; } };
