// Galton: balls dropped through rows of pegs, each bouncing left or right at every one. No ball knows where it is going; the heap knows exactly.
// Plain 2D canvas, no libraries.

// A small seeded generator, so a pour can be repeated in the self-check.
export const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// The ways of reaching each bin under n rows: a row of Pascal's triangle.
export const ways = n => { const w = [1]; for (let k = 1; k <= n; k++) w.push(w[k - 1] * (n - k + 1) / k); return w.map(Math.round); };
// The share of the balls chance sends to each bin, when a ball goes right with chance p.
export const shares = (n, p) => ways(n).map((w, k) => w * p ** k * (1 - p) ** (n - k));
// One ball's bounces: 1 for right, 0 for left. Its bin is how many times it went right.
export const fall = (n, p, rnd) => Array.from({ length: n }, () => (rnd() < p ? 1 : 0));
export const bin = flips => flips.reduce((s, v) => s + v, 0);
export const mean = counts => { const all = counts.reduce((s, v) => s + v, 0); return all ? counts.reduce((s, v, k) => s + v * k, 0) / all : 0; };

const $ = id => document.getElementById(id), canvas = $('board'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), HOP = .17, RATES = { trickle: 4, pour: 40 }, say = v => v.toLocaleString('en');
let n = 10, p = .5, rate = 'trickle', going = false, away = false, counts = new Array(n + 1).fill(0), balls = [], owed = 0, bulk = 0, rnd = dice(Date.now() | 0), shown = '', spoken = '', asked = 0, told = 0, geo = {};

const total = () => counts.reduce((s, v) => s + v, 0);
function tell(line) {
  const all = total(), exp = shares(n, p), top = exp.indexOf(Math.max(...exp));
  const text = `<span>${say(all)} ${all === 1 ? 'ball' : 'balls'}</span> <span>${top} to the right in ${n}: ${all ? (counts[top] / all * 100).toFixed(1) : '0.0'}% of them, chance says ${(exp[top] * 100).toFixed(1)}%</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('go').textContent = going ? 'Hold' : 'Pour';
  $('leanv').textContent = p === .5 ? 'level' : `${Math.round(Math.max(p, 1 - p) * 100)} in 100 ${p > .5 ? 'right' : 'left'}`; $('lean').setAttribute('aria-valuetext', p === .5 ? 'level: right or left alike' : `a ball goes right ${Math.round(p * 100)} times in 100`);
  if (line && line !== spoken) $('said').textContent = spoken = line;
  canvas.setAttribute('aria-label', `A board of ${n} rows of pegs over ${n + 1} bins. ${all ? `${say(all)} ${all === 1 ? 'ball has' : 'balls have'} fallen; the bins hold ${counts.join(', ')}, left to right` : 'No balls have fallen yet'}. A dashed level in each bin shows what chance predicts, tallest where a ball went right ${top} times in ${n}.`);
}
function empty(line, hold = true) {
  counts = new Array(n + 1).fill(0); balls = []; owed = 0; bulk = 0; told = 0; asked = 0; if (hold) going = false;
  const w = ways(n); $('ways').innerHTML = w.map((v, k) => `<span class="pin way" id="way${k}">${say(v)}</span>`).join('');
  tell(line ?? `Pour. Every ball bounces right or left at each of ${n} pegs, and nothing else decides where it lands. The dashed levels are what chance predicts.`); resize();
}
const land = k => { counts[k]++; const all = total(), marks = { 100: 'A hundred balls: a ragged hump, and no two pours alike.', 1000: 'A thousand: the heap is settling onto the dashed outline.', 10000: 'Ten thousand: the heap and the outline are one shape. No ball was told where to go.' }; if (marks[all]) tell(marks[all]); };
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, dx = Math.min(W / (n + 1), 64), dy = Math.min(dx * .8, H * .4 / n), roomy = dx >= String(Math.max(...ways(n))).length * 10 + 16 && (W - (n + 1) * dx) / 2 > 150, pegH = dy * n + 14, floor = bottom - (roomy ? 24 : 4);
  geo = { cx: left + W / 2, top: top + 10, dx, dy, floor, binH: floor - (top + pegH + 8), roomy };
  for (let k = 0; k <= n; k++) { const el = $('way' + k); if (el) el.style.cssText = roomy ? `left:${geo.cx + (k - n / 2) * dx}px;top:${floor + 5}px` : 'display:none'; }
  $('pinWays').style.cssText = roomy ? `left:${geo.cx - (n / 2 + .5) * dx - 12}px;top:${floor + 5}px` : 'display:none';      // the ways and their name show together or not at all
  draw(performance.now() / 1000);
}
function draw(now) {
  const { cx, top, dx, dy, floor, binH } = geo; if (!dx) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = ctx.strokeStyle = INK; ctx.lineWidth = 2;
  const px = (i, r) => cx + (r - i / 2) * dx, py = i => top + (i + .5) * dy, br = Math.max(2.5, Math.min(5, dx * .16));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { ctx.beginPath(); ctx.arc(px(i, j), py(i), Math.min(2.5, dy * .14), 0, 7); ctx.fill(); }      // the pegs
  for (const b of balls) {                                                   // the balls in flight, hopping peg to peg
    const s = (now - b.born) / HOP, i = Math.max(0, Math.floor(s)), f = Math.max(0, s - i), r = b.flips.slice(0, i).reduce((a, v) => a + v, 0);
    const x = s < 0 ? cx : px(i, r) + (b.flips[i] - .5) * f * dx, y = s < 0 ? py(0) + s * dy * 2 : py(i) + f * dy - 4 * f * (1 - f) * dy * .3;
    ctx.beginPath(); ctx.arc(x, y - br - 2, br, 0, 7); ctx.fill();
  }
  const exp = shares(n, p), all = total(), tall = Math.max(...counts, all * Math.max(...exp), 20), sc = binH * .92 / tall, x0 = cx - (n + 1) / 2 * dx;
  for (let k = 0; k <= n; k++) if (counts[k]) ctx.fillRect(x0 + k * dx + 2, floor - Math.max(2, counts[k] * sc), dx - 4, Math.max(2, counts[k] * sc));      // the heap, a bar to a bin
  if (sc >= 6) { ctx.fillStyle = GROUND; for (let k = 0; k <= n; k++) for (let j = 1; j < counts[k]; j++) ctx.fillRect(x0 + k * dx + 2, floor - j * sc - 1, dx - 4, 2); ctx.fillStyle = INK; }      // while a ball is tall enough to see, the bars are ruled ball by ball
  ctx.save(); ctx.setLineDash([6, 5]);                                      // what chance predicts: a dashed level in each bin, in ink over the ground and in the ground's colour where the heap has passed it
  exp.forEach((e, k) => { const h = e * Math.max(all, tall / Math.max(...exp)) * sc, y = floor - h; ctx.strokeStyle = counts[k] * sc > h + 1 ? GROUND : INK; ctx.beginPath(); ctx.moveTo(x0 + k * dx + 2, y); ctx.lineTo(x0 + (k + 1) * dx - 2, y); ctx.stroke(); });
  ctx.restore(); ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.moveTo(x0 - 6, floor); ctx.lineTo(x0 + (n + 1) * dx + 6, floor); ctx.stroke();      // the floor of the bins
}

// ---------- hands ----------
const lot = count => { for (let i = 0; i < count; i++) land(bin(fall(n, p, rnd))); };
$('go').addEventListener('click', () => { going = !going; tell(going ? `Pouring: ${RATES[rate]} balls a second.` : 'Held.'); });
$('lot').addEventListener('click', () => { if (still.matches) { const was = spoken; lot(1000); tell(); draw(performance.now() / 1000); if (spoken === was) tell(`A thousand more: ${say(total())} in the bins.`); } else { bulk += 1000; tell(`A thousand more, all at once.`); } });
$('rail').addEventListener('input', e => { if (e.target.id === 'lean') { p = +e.target.value / 100; tell(); draw(performance.now() / 1000); } });
$('rail').addEventListener('change', e => {
  const { name, value, id } = e.target;
  if (name === 'rate') { rate = value; if (going) tell(`Pouring: ${RATES[rate]} balls a second.`); }
  else if (name === 'rows') { n = +value; empty(`${n} rows of pegs, and the bins emptied: a new board is a new experiment.`, false); }
  else if (id === 'lean') empty(p === .5 ? 'Level again, and the bins emptied.' : `Leaning: ${Math.round(Math.max(p, 1 - p) * 100)} balls in 100 go ${p > .5 ? 'right' : 'left'} at each peg. Bins emptied for the new board.`, false);
});
$('rail').addEventListener('submit', e => e.preventDefault());
$('clear').addEventListener('click', () => { if (total() > 50 && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to empty the bins: ${say(total())} balls will go.`); } empty('The bins are empty. Pour again: the heap will come back the same shape and never the same heap.'); });
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (t - last) / 1000)), now = t / 1000; last = t;
  if (away || (!going && !balls.length && !bulk)) return;
  if (bulk) { const some = Math.min(bulk, Math.ceil(1000 * dt / .7)); bulk -= some; lot(some); }      // a thousand at once still takes most of a second to sit down
  if (going) { owed += dt * RATES[rate]; while (owed >= 1) { owed--; const flips = fall(n, p, rnd); if (still.matches) land(bin(flips)); else balls.push({ flips, born: now + .25 }); } }      // where less motion is asked for, the balls go straight to their bins
  balls = balls.filter(b => (now - b.born) / HOP < n || (land(bin(b.flips)), false));
  if (now - told > .25) { told = now; tell(); }
  draw(now);
}
empty(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(ways(10).join() === '1,10,45,120,210,252,210,120,45,10,1' && ways(14).reduce((s, v) => s + v, 0) === 2 ** 14, 'the ways to each bin are a row of Pascal\'s triangle');
  for (const [nn, pp] of [[6, .5], [10, .5], [14, .3], [10, .7]]) { const e = shares(nn, pp); console.assert(Math.abs(e.reduce((s, v) => s + v, 0) - 1) < 1e-12 && Math.abs(e.reduce((s, v, k) => s + v * k, 0) - nn * pp) < 1e-12, 'the shares come to the whole, and their middle is rows times chance'); }
  const a = dice(7), b = dice(7), fa = fall(10, .5, a), fb = fall(10, .5, b); console.assert(fa.join() === fb.join() && bin([1, 0, 1, 1, 0]) === 3 && bin(fall(8, 1, a)) === 8 && bin(fall(8, 0, a)) === 0, 'a ball\'s bin is its count of bounces to the right, and the same seed pours the same ball');
  const r = dice(42), c = new Array(11).fill(0); for (let i = 0; i < 20000; i++) c[bin(fall(10, .6, r))]++; const e = shares(10, .6);
  console.assert(Math.abs(mean(c) - 6) < .05 && c.every((v, k) => Math.abs(v / 20000 - e[k]) < .012), 'twenty thousand balls on a leaning board land as chance says, bin by bin');
  console.log('GALTON SELFTEST DONE', $('readout').textContent);
}
window.galton = { dice, ways, shares, fall, bin, mean, lot, get counts() { return counts; }, get balls() { return balls.length; } };
