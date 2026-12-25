// Needles: a floor ruled with lines one needle's length apart, and needles dropped on it anyhow. Count the needles that lie across a line.
// Twice the number dropped, divided by the number that cross, comes closer and closer to 3.14159: the chance of crossing is two in pi,
// because a needle can lie at any angle and angles go round a circle. Slowly, though: a thousand needles are seldom good for two decimals.
// Plain 2D canvas, no libraries. The lines are 1 apart and a needle is 1 long.

// One needle dropped on a floor w wide and h high (in line-spacings): its two ends, and whether it lies across a line.
export function drop(w, h, rnd = Math.random) {
  const cx = rnd() * w, cy = rnd() * h, a = rnd() * Math.PI, dx = Math.cos(a) / 2, dy = Math.sin(a) / 2;
  return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy, across: Math.floor(cy - dy) !== Math.floor(cy + dy) };
}
// The estimate of pi from a tally: twice the needles dropped over the needles across.
export const estimate = (dropped, across) => (across ? 2 * dropped / across : NaN);
// How far off an estimate from n needles usually is: about 2.4 over the square root of n.
export const usual = n => 2.37 / Math.sqrt(n);

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const keep = () => Math.min(1500, Math.round(8 * geo.w * geo.rows) || 1500);      // needles kept to draw: no more than the floor can show without the lines being buried; the tally goes on counting
let lying = [], dropped = 0, across = 0, why = false, last = null, before = 0, asked = -Infinity, shown = '', spoken = '', geo = {};

function tell(line) {
  const e = estimate(dropped, across), text = `<span>${dropped.toLocaleString('en')} dropped</span> <span>${across.toLocaleString('en')} across a line</span> <span>twice the first over the second: ${Number.isFinite(e) ? e.toFixed(4) : '\u2014'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const off = Math.abs(e - Math.PI), lead = last === null ? '' : last ? 'Across. ' : 'Not across. ', n = dropped.toLocaleString('en');
  let said = line;
  if (said === undefined) {
    if (dropped === 0) said = 'Lines one needle apart. Drop a needle: it lies across a line or it does not. Those across show yellow.';
    else if (dropped < 30) said = `${lead}${across} of ${dropped} across. Keep dropping: with so few, the sum says little.`;
    else if (!why) { why = true; said = `${lead}The sum is heading for pi, 3.1416: a needle may point any way, and ways of pointing go round a circle.`; }
    else said = `${lead}${off < .001 ? 'Less than 0.001' : off.toFixed(3)} off pi with ${n} needles; two times in three that many come within ${usual(dropped).toFixed(3)}.${[100, 1000, 10000].some(k => dropped >= k && before < k) ? ' To halve the usual miss takes four times the needles.' : ''}${dropped > lying.length ? ` The last ${lying.length.toLocaleString('en')} are shown.` : ''}`;
  }
  if (said !== spoken) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A floor ruled with level lines one needle's length apart, with ${lying.length.toLocaleString('en')} needles lying on it at every angle, those across a line in yellow. ${across.toLocaleString('en')} of the ${n} dropped lie across a line.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rows = Math.max(4, Math.min(9, Math.round((bottom - top) / 74))), k = (bottom - top - 8) / rows, w = (right - left) / k;
  if (geo.rows && (geo.rows !== rows || Math.abs(geo.w - w) > .01)) lying = lying.filter(n => Math.max(n.x1, n.x2) < w && Math.max(n.y1, n.y2) < rows);      // a floor of a new size keeps the needles still on it; the tally is unchanged
  geo = { k, rows, w, x0: left, y0: top + 4 }; draw();
}
function draw() {
  const { k, rows, w, x0, y0 } = geo; if (!k) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.beginPath(); for (let r = 0; r <= rows; r++) { ctx.moveTo(x0, y0 + r * k); ctx.lineTo(x0 + w * k, y0 + r * k); } ctx.stroke();      // the ruled floor
  for (const hit of [false, true]) { ctx.strokeStyle = hit ? PIECE : INK; ctx.beginPath(); for (const n of lying) if (n.across === hit) { ctx.moveTo(x0 + n.x1 * k, y0 + n.y1 * k); ctx.lineTo(x0 + n.x2 * k, y0 + n.y2 * k); } ctx.stroke(); }      // needles across a line are the playing pieces, drawn last
}
function scatter(n) {
  before = dropped;      // the tally before this press, to tell when a landmark has just been passed
  for (let i = 0; i < n; i++) { const d = drop(geo.w - 1, geo.rows - 1); d.x1 += .5; d.x2 += .5; d.y1 += .5; d.y2 += .5; d.across = Math.floor(d.y1) !== Math.floor(d.y2); lying.push(d); dropped++; if (d.across) across++; }      // dropped well inside the floor, so every needle lies on it whole
  if (lying.length > keep()) lying = lying.slice(-keep()); asked = -Infinity; last = n === 1 ? lying[lying.length - 1].across : null; tell(); draw();
}

// ---------- hands ----------
$('rail').addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'go') scatter(1); else if (id === 'ten') scatter(10); else if (id === 'many') scatter(1000);
  else if (id === 'again') { if (dropped > 50 && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to sweep the floor: the tally of ${dropped.toLocaleString('en')} will be lost.`); } lying = []; dropped = across = 0; asked = -Infinity; why = false; last = null; tell(); draw(); }
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let c = 0; const n = 200000;
  for (let i = 0; i < n; i++) if (drop(20, 8, rnd).across) c++;
  console.assert(Math.abs(c / n - 2 / Math.PI) < .004 && Math.abs(estimate(n, c) - Math.PI) < .02, 'two needles in every pi lie across a line, so twice the needles over the crossings comes to pi');
  const d = drop(10, 5, rnd); console.assert(Math.abs(Math.hypot(d.x2 - d.x1, d.y2 - d.y1) - 1) < 1e-12 && Number.isNaN(estimate(5, 0)) && Math.abs(usual(400) * 2 - usual(100)) < 1e-12, 'a needle is as long as the lines are apart; four times the needles halve the usual miss');
  let miss = 0; for (let t = 0; t < 300; t++) { let k = 0; for (let i = 0; i < 1000; i++) if (drop(20, 8, rnd).across) k++; miss += Math.abs(estimate(1000, k) - Math.PI); } console.assert(Math.abs(miss / 300 / usual(1000) - .8) < .15, 'a thousand needles miss pi by about as much as the page says they usually do');
  console.log('NEEDLES SELFTEST DONE', $('readout').textContent);
}
window.needles = { drop, estimate, usual };
