// Regulator: a pendulum clock keeps time by the length of its pendulum, and is set right by a nut under the bob.
// The clock here is wrong by an unknown amount. Let a day pass, read its error against the true time, turn the nut, and try again.
// Plain 2D canvas, no libraries.

export const G = 9.80665, TRUE = G / Math.PI ** 2, TURN = .00025, STEP = 1 / 12, DAY = 86400, GOAL = 1;      // metres for a pendulum beating seconds; metres the bob moves for one turn of the nut; the least the nut is turned; the error allowed, in seconds a day
// How many seconds a day a clock gains (or, negative, loses) with a pendulum of length L.
export const gain = L => DAY * (Math.sqrt(TRUE / L) - 1);
// The pendulum's length with the nut turned `turns` up from where it was found, on a clock found `off` turns too low.
export const lengthAt = (off, turns) => TRUE + (off - turns) * TURN;      // turning the nut up raises the bob and shortens the pendulum
const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// How far out the clock is found: between 5 and 30 turns of the nut either way, on the nut's own twelfths, so that it can be set exactly.
export function found(seed) { const r = mulberry(seed); return (r() < .5 ? -1 : 1) * Math.round((5 + 25 * r()) * 12) / 12; }
// An error in words: "2 min 10 s fast", "0.4 s slow", "right to the second".
export function words(e) {
  const a = Math.abs(e); if (a < .05) return 'right to the second';
  if (a < 10) return `${a.toFixed(1)} s ${e > 0 ? 'fast' : 'slow'}`;
  const whole = Math.round(a), m = Math.floor(whole / 60), s = whole - m * 60;      // rounded first, so 119.6 is 2 min and never 1 min 60 s
  return `${m ? `${m} min` : ''}${m && s ? ' ' : ''}${s || !m ? `${s} s` : ''} ${e > 0 ? 'fast' : 'slow'}`;
}
// A count of turns in words: "3 5/12 turns up".
export function turnsWords(t) { const a = Math.abs(t), w = Math.floor(a + 1e-9), f = Math.round((a - w) * 12); if (!w && !f) return 'as found'; const g = [0, 12, 6, 4, 3, 12, 2, 12, 3, 4, 6, 12][f], frac = f ? `${f / (12 / g)}/${g}` : ''; return `${w ? w : ''}${w && f ? ' ' : ''}${frac} ${a <= 1 ? 'turn' : 'turns'} ${t > 0 ? 'up' : 'down'}`; }

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const still = matchMedia('(prefers-reduced-motion: reduce)');
let seed = (Date.now() / 1000 | 0) % 99991, off = found(seed), turns = 0, days = [], running = 0, mine = 0, truth = 0, clock = 0, away = false, shown = '', done = false;      // days: the error read at the end of each; running: how far through a passing day; mine, truth: what the two dials read, in seconds
let best = Math.max(0, parseInt(store.get('regulatorBest')) || 0), log = [];
let box = {};
const said = msg => { $('said').textContent = msg; };

function tell() {
  const last = days.length ? days[days.length - 1] : null;
  const text = `<span>day ${days.length + (done ? 0 : 1)}</span> <span>${last === null ? 'not yet read' : words(last)}</span> <span>${best ? `best ${best} ${best === 1 ? 'day' : 'days'}` : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('nutv').textContent = turnsWords(turns); $('nut').setAttribute('aria-valuetext', turnsWords(turns));
  $('go').textContent = done ? 'Another clock' : 'Let a day pass'; $('go').setAttribute('aria-disabled', running > 0);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 14, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 14, left = 16, right = (side ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, tall = W < 700;
  if (tall) { const r = Math.max(34, Math.min(W / 4 - 12, H * .13)), rod = Math.max(34, Math.min(r * 1.9, H - (26 + r * 2 + 62) - 150)); box = { r, a: [left + W * .27, top + 26 + r], b: [left + W * .73, top + 26 + r], rod, chart: [left + 6, top + 26 + r * 2 + rod + 62, W - 12, 0] }; box.chart[3] = Math.max(90, bottom - box.chart[1] - 4); }      // the chart keeps at least 150px of a tall window; dials and pendulum give way
  else { const r = Math.min(W * .1, H * .24), cw = Math.min(W * .42, 560); box = { r, a: [left + W * .14, top + 26 + r], b: [left + W * .38, top + 26 + r], rod: Math.max(40, Math.min(H - r * 2 - 76, r * 3.6)), chart: [right - cw, top + 30, cw, H - 44] }; }
  $('pinTrue').style.cssText = `left:${box.a[0]}px;top:${box.a[1] - box.r - 26}px`; $('pinMine').style.cssText = `left:${box.b[0]}px;top:${box.b[1] - box.r - 26}px`;
  const [cx, cy, cw, ch] = box.chart; $('pinFast').style.cssText = `left:${cx}px;top:${cy - 4}px`; $('pinSlow').style.cssText = `left:${cx}px;top:${cy + ch - 16}px`; $('pinChart').style.cssText = `left:${cx + cw}px;top:${cy - (tall ? 4 : 26)}px`;
  draw();
}
function dial([x, y], r, secs, hourOnly) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, l = k % 3 ? .9 : .82; ctx.moveTo(x + Math.sin(a) * r * l, y - Math.cos(a) * r * l); ctx.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } ctx.stroke();
  const hand = (turn, len) => { const a = turn * 2 * Math.PI; ctx.moveTo(x - Math.sin(a) * r * .08, y + Math.cos(a) * r * .08); ctx.lineTo(x + Math.sin(a) * r * len, y - Math.cos(a) * r * len); };
  ctx.beginPath(); hand(secs / 43200, .5); if (!hourOnly) { hand(secs / 3600, .78); ctx.stroke(); ctx.beginPath(); ctx.lineWidth = 2; hand(secs / 60, .9); const a = secs / 60 * 2 * Math.PI; ctx.moveTo(x + Math.sin(a) * r * .62, y - Math.cos(a) * r * .62); ctx.arc(x + Math.sin(a) * r * .58, y - Math.cos(a) * r * .58, 3.5, 0, 7); } ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();      // (the seconds hand carries a small ring, to tell it from the minute hand)
}
// The chart's height for an error: evenly spaced at 1 s, 10 s, 100 s, 1000 s a day either way, so the last seconds are as plain as the first minutes.
const rise = e => Math.sign(e) * Math.log10(1 + Math.abs(e)) / Math.log10(1001);
function draw() {
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
  dial(box.a, box.r, truth, running > 0); dial(box.b, box.r, mine, running > 0);      // a day in two and a half seconds would turn the other hands into a flicker
  // the pendulum under your clock: rod, bob, and the nut the bob sits on, drawn where it has been turned to
  const [x, y] = box.b, top = y + box.r, L = lengthAt(off, turns), T = 2 * Math.sqrt(L / TRUE), a = still.matches ? 0 : .07 * Math.cos(2 * Math.PI * clock / T), len = box.rod - turns * (box.rod / 320), bx = x + Math.sin(a) * len, by = top + Math.cos(a) * len, br = Math.max(10, box.r * .2);
  ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + Math.sin(a) * (len + br + 16), top + Math.cos(a) * (len + br + 16)); ctx.stroke();
  ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(bx + Math.sin(a) * (br + 5), by + Math.cos(a) * (br + 5)); ctx.rotate(-a); ctx.fillStyle = GROUND; ctx.fillRect(-8, -4, 16, 8); ctx.strokeRect(-8, -4, 16, 8); ctx.restore(); ctx.fillStyle = INK;
  // the chart: each day's error as a stalk from the line of true time, with the goal ruled either side of it
  const [cx, cy, cw, ch] = box.chart, mid = cy + ch / 2, half = Math.max(20, ch / 2 - 18), Y = e => mid - rise(e) * half, n = Math.max(6, days.length + 1), gap = (cw - 40) / n;
  ctx.beginPath(); ctx.moveTo(cx, mid); ctx.lineTo(cx + cw, mid);
  for (const e of [10, 60, 600, -10, -60, -600]) { ctx.moveTo(cx, Y(e)); ctx.lineTo(cx + 8, Y(e)); }
  days.forEach((e, k) => { const px = cx + 40 + gap * (k + .5); ctx.moveTo(px, mid); ctx.lineTo(px, Y(e)); });
  ctx.stroke();
  ctx.save(); ctx.setLineDash([6, 6]); ctx.beginPath(); for (const e of [GOAL, -GOAL]) { ctx.moveTo(cx + 14, Y(e)); ctx.lineTo(cx + cw, Y(e)); } ctx.stroke(); ctx.restore();
  days.forEach((e, k) => { ctx.beginPath(); ctx.arc(cx + 40 + gap * (k + .5), Y(e), 6, 0, 7); ctx.fill(); });
  const marks = $('marks').children;                                      // each day's reading is written beside its mark, and the scale's figures beside its ticks
  for (let k = 0; k < marks.length; k++) { const i = days.length > marks.length ? days.length - marks.length + k : k, el = marks[k]; el.hidden = i >= days.length; if (!el.hidden) { el.textContent = words(days[i]).replace(/ (fast|slow)$/, ''); el.style.left = cx + 40 + gap * (i + .5) + 'px'; el.style.top = (Math.abs(days[i]) <= GOAL ? Y(GOAL) - 26 : Y(days[i]) + (days[i] >= 0 ? -28 : 12)) + 'px'; } }      // a mark inside the goal is named above the dashed line, clear of it
  for (const [id, e] of [['t1', 1], ['t10', 10], ['t60', 60], ['t600', 600]]) { const el = $(id); el.style.left = cx + (e === 1 ? cw : 12) + 'px'; el.style.top = Y(e) - (e === 1 ? 22 : 9) + 'px'; el.hidden = half < 60 && e !== 1 && e !== 600; }
}

// ---------- hands ----------
function fresh() { seed = (seed * 7 + 13) % 99991; off = found(seed); turns = 0; days = []; log = []; $('log').textContent = ''; done = false; mine = truth = 0; $('nut').value = 0; tell(); draw(); said('Another clock. Let a day pass to find out how far it is out.'); }
const nudge = by => { if (running || done) return; turns = Math.max(-40, Math.min(40, turns + by)); $('nut').value = Math.round(turns * 12); tell(); draw(); said(`Nut ${turnsWords(turns)}.`); };
$('up').addEventListener('click', () => nudge(STEP)); $('down').addEventListener('click', () => nudge(-STEP));
$('nut').addEventListener('keydown', e => { if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); nudge(e.key === 'PageUp' ? 1 : -1); } if (e.key === 'Enter') { e.preventDefault(); $('go').click(); } });      // a page key is one whole turn; Enter lets the day pass
$('go').addEventListener('click', () => { if (running) return; if (done) return fresh(); running = 1e-6; mine = truth = 0; said('A day goes by.'); tell(); });
$('nut').addEventListener('input', e => { if (running || done) { e.target.value = Math.round(turns * 12); return; }      // not while the day runs, nor once the clock is set turns = +e.target.value / 12; tell(); draw(); });
$('nut').addEventListener('change', () => { if (!running && !done) said(`Nut ${turnsWords(turns)}. ${days.length ? 'Let a day pass to see what that did.' : 'Raising the bob quickens the clock.'}`); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

function read() {
  const e = gain(lengthAt(off, turns)); days.push(e); log.push({ turns, e }); running = 0; truth = DAY; mine = DAY + e;
  const li = document.createElement('li'); li.textContent = `Day ${days.length}, nut ${turnsWords(turns)}: ${words(e)}.`; $('log').append(li);      // the readings kept as a list, for those who cannot see the chart
  if (Math.abs(e) <= GOAL) { done = true; const won = !best || days.length < best; if (won) { best = days.length; store.set('regulatorBest', best); } said(`After a day it is ${words(e)}: a regulator. Set in ${days.length} ${days.length === 1 ? 'day' : 'days'}${won ? ', your best' : `; your best is ${best}`}.`); }
  else {
    const was = log[log.length - 2], now = log[log.length - 1], moved = was && now.turns !== was.turns ? (now.e - was.e) / (now.turns - was.turns) : 0;      // what the last turning did, from the visitor's own two readings
    said(`After a day it is ${words(e)}. ${moved ? `Your ${turnsWords(now.turns - was.turns).replace(/ (up|down)$/, '')} changed it by ${words(now.e - was.e).replace(/ (fast|slow)$/, '')}: ${moved.toFixed(1)} s a day for each turn.` : e > 0 ? 'Lower the bob to slow it.' : 'Raise the bob to quicken it.'}`);
  }
  tell(); draw();
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away) return;
  clock += dt;
  if (running) {                                                          // a day in two and a half seconds: both dials run round twice, yours a little ahead or behind
    running = still.matches ? 1 : Math.min(1, running + dt / 2.5); const k = running * running * (3 - 2 * running), e = gain(lengthAt(off, turns));
    truth = DAY * k; mine = (DAY + e) * k; if (running >= 1) return read();
  }
  draw();
}
tell(); resize(); said('A clock wrong by an amount you do not know. Let a day pass, read its error, then turn the nut under the bob.'); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(Math.abs(TRUE - .99362) < 1e-4 && Math.abs(gain(TRUE)) < 1e-9 && gain(TRUE - .001) > 43 && gain(TRUE - .001) < 44 && gain(TRUE + .001) < -43, 'a seconds pendulum is 994 mm long, and a millimetre off it is worth 43 seconds a day');
  console.assert(Math.abs(gain(lengthAt(0, 1)) - 10.87) < .05 && gain(lengthAt(0, -1)) < 0 && Math.abs(gain(lengthAt(7.25, 7.25))) < 1e-9 && Math.abs(gain(lengthAt(3, 3 + STEP))) < GOAL, 'a turn of the nut up quickens the clock by about 11 seconds a day, and the nut\'s least step is finer than the goal');
  for (let k = 1; k < 60; k++) { const f = found(k); console.assert(Math.abs(f) >= 5 && Math.abs(f) <= 30 && Math.abs(f * 12 - Math.round(f * 12)) < 1e-9, 'every clock is found between 5 and 30 turns out, on a twelfth of a turn'); }
  console.assert(words(130.2) === '2 min 10 s fast' && words(-.44) === '0.4 s slow' && words(0) === 'right to the second' && words(-75) === '1 min 15 s slow' && words(119.6) === '2 min fast' && words(120.2) === '2 min fast' && words(59.7) === '1 min fast', 'an error is said in minutes and seconds');
  console.assert(turnsWords(3 + 5 / 12) === '3 5/12 turns up' && turnsWords(-.5) === '1/2 turn down' && turnsWords(1) === '1 turn up' && turnsWords(0) === 'as found' && turnsWords(-12.25) === '12 1/4 turns down', 'turns of the nut are said in whole turns and the simplest fraction');
  console.assert(Math.abs(rise(1000) - 1) < 1e-9 && rise(-1000) === -rise(1000) && rise(0) === 0 && rise(1) > .09, 'the chart gives the last second a tenth of its height');
  console.log('REGULATOR SELFTEST DONE', $('readout').textContent);
}
window.regulator = { gain, lengthAt, found, words, turnsWords, get off() { return off; }, get days() { return days; }, get turns() { return turns; }, get done() { return done; } };
