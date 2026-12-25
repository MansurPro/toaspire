// Changes: six bells rung in rows, each row made from the last by swapping neighbours, and no row twice.
// The ropes are drawn falling from the bells and crossing as the bells change places. Plain 2D canvas and WebAudio, no libraries.

export const ROUNDS = [1, 2, 3, 4, 5, 6];
// One change: 'x' swaps every neighbouring pair; '16' leaves the bells in first and sixth place and swaps the pairs between.
export function change(row, pn) {
  const out = row.slice(), stay = pn === 'x' ? [] : [...pn].map(Number);
  for (let p = 1; p < row.length;) { if (stay.includes(p)) p++; else { [out[p - 1], out[p]] = [row[p], row[p - 1]]; p += 2; } }
  return out;
}
// A method is a list of changes rung over and over until the bells come back into rounds.
export function course(pn) { const rows = []; let r = ROUNDS; do { for (const p of pn) { r = change(r, p); rows.push(r); } } while (r.join('') !== '123456' && rows.length < 1000); return rows; }
const half = ['x', '36', 'x', '14', 'x', '12', 'x', '36', 'x', '14', 'x'];
export const METHODS = {
  hunt: ['Plain hunt', ['x', '16']],
  bob: ['Plain Bob', ['x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '12']],
  cambridge: ['Cambridge', [...half, '56', ...half.slice().reverse(), '12']],
};
// When blow number `p` (0 to 5) of row `r` falls, in beats: six to a row, and a beat's rest after every second row, as ringers leave it.
export const beatOf = (r, p) => r * 6 + p + Math.floor(r / 2);
// Where a bell stands in a row, 0 to 5.
export const placeOf = (row, bell) => row.indexOf(bell);

const $ = id => document.getElementById(id), canvas = $('tower'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), G = css.getPropertyValue('--g').trim(), I = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)').matches;
const BEAT = .3, TRUE = .11;                                              // seconds between blows; how near a pull must be to count as true
let method = 'hunt', rows = [], mine = 0, ringing = false, rung = false, t0 = 0, master = null, t = 0, next = 0, away = false, mute = false, actx = null, shown = '', pulls = [], good = 0, due = 0, lastPull = -9;
let col = 60, gap = 26, x0 = 0, yBell = 0, yFloor = 0, yEnd = 0;
const swung = Array(7).fill(-9);                                          // when each bell last struck

function lay() { const c = course(METHODS[method][1]); rows = [ROUNDS, ROUNDS, ...c, ROUNDS]; }
const said = msg => { $('said').textContent = msg; };

// ---------- sound: each bell a handful of partials, the lower bells ringing longer ----------
const PITCH = [0, 5 / 3, 3 / 2, 4 / 3, 5 / 4, 9 / 8, 1].map(r => r * 294), PARTS = [[.5, .25], [1, .5], [1.2, .35], [1.5, .15], [2, .55], [2.5, .12], [3, .16], [4.2, .08]];
function wake() {
  try {
    if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = mute ? 0 : .5; const lim = actx.createDynamicsCompressor(); master.connect(lim); lim.connect(actx.destination); }      // six bells overlap: a limiter keeps them from clipping
    if (actx.state !== 'running') actx.resume();
  } catch { actx = null; }
}
function strike(bell, wait = 0) {
  swung[bell] = t + wait;
  if (mute || !actx) return;
  const at = actx.currentTime + wait + .01, out = actx.createGain(); out.gain.value = .3; out.connect(master);
  for (const [k, level] of PARTS) {
    const o = actx.createOscillator(), g = actx.createGain(), life = (.9 + bell * .12) / Math.sqrt(k);
    o.frequency.value = PITCH[bell] * k; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + .005); g.gain.setTargetAtTime(0, at + .005, life / 3);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + life * 2.2);
  }
}

// ---------- drawing ----------
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3;
  const read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12;      // in a short wide window the readout sits at the foot
  const bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 10, left = 12, right = (side ? rail.left : innerWidth) - 12;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  col = Math.max(40, Math.min(104, (right - left) / 7)); gap = Math.max(20, Math.min(30, col * .42));
  x0 = (left + right) / 2 - col * 2.5; yBell = top + 30; yFloor = yBell + Math.min(92, Math.max(60, (bottom - top) * .22)); yEnd = bottom;
  for (let b = 1; b <= 6; b++) { const el = $('n' + b); el.style.left = x0 + (b - 1) * col + 'px'; el.style.top = top + 2 + 'px'; }
  draw();
}
const X = place => x0 + place * col, SIZE = b => (13 + b * 2.4) * Math.min(1, col / 62);      // half a bell's width at the mouth: never wider than its column
function bellShape(b, x, y, a) {
  const w = SIZE(b), h = w * 1.25;                                    // the treble is the smallest, the tenor the largest
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath();
  ctx.moveTo(-w, h); ctx.quadraticCurveTo(-w * .55, h * .55, -w * .5, h * .18); ctx.quadraticCurveTo(-w * .45, 0, 0, 0); ctx.quadraticCurveTo(w * .45, 0, w * .5, h * .18); ctx.quadraticCurveTo(w * .55, h * .55, w, h); ctx.closePath();
  if (b === mine) ctx.fill(); ctx.stroke(); ctx.restore();
}
function draw() {
  ctx.fillStyle = G; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = ctx.strokeStyle = I; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0 - col * .7, yBell); ctx.lineTo(x0 + col * 5.7, yBell); ctx.stroke();      // the frame the bells hang from
  for (let b = 1; b <= 6; b++) { const since = t - swung[b], a = since >= 0 && since < .5 && !still.matches ? Math.sin(since / .5 * Math.PI) * .42 * (b % 2 ? 1 : -1) : 0; bellShape(b, X(b - 1), yBell, a); ctx.beginPath(); ctx.moveTo(X(b - 1), yBell + SIZE(b) * 1.25); ctx.lineTo(X(b - 1), yFloor); ctx.stroke(); }
  ctx.beginPath(); for (let p = 0; p <= 6; p++) { const a = p ? X(p - 1) + 7 : x0 - col * .7, b = p < 6 ? X(p) - 7 : x0 + col * 5.7; ctx.moveTo(a, yFloor); ctx.lineTo(b, yFloor); } ctx.stroke();      // the floor, with a hole for each rope
  // which row is being rung, and how far through it we are
  const beats = Math.max(0, t) / BEAT, pair = Math.floor(beats / 13), within = beats - pair * 13, past = rung && pair * 2 + (within >= 6 ? 1 : 0) >= rows.length, cur = rung ? Math.min(rows.length - 1, pair * 2 + (within >= 6 ? 1 : 0)) : 0, frac = !rung ? 0 : past || still.matches ? 1 : Math.min(1, (within - (within >= 6 ? 6 : 0)) / 6);
  const yTop = yFloor + gap * 2.6, yOf = k => yTop + (cur - k - 1 + frac) * gap, at = (k, b) => X(placeOf(rows[Math.max(0, k)], b));      // rows come out from under a comb at yTop; the newest is still on its way
  ctx.beginPath(); ctx.moveTo(x0 - col * .7, yTop); ctx.lineTo(x0 - col * .35, yTop); ctx.moveTo(x0 + col * 5.35, yTop); ctx.lineTo(x0 + col * 5.7, yTop); ctx.stroke();      // the comb's two ends: the row being rung lies between them
  ctx.save(); ctx.beginPath(); ctx.rect(0, yFloor + 1, innerWidth, yEnd - yFloor - 1); ctx.clip();
  for (let pass = 0; pass < 2; pass++) for (let b = 1; b <= 6; b++) {       // every rope, from its hole in the floor down through each row it has rung; yours is ruled double
    if ((b === mine) !== !!pass) continue;
    const head = at(cur - 1, b) + (at(cur, b) - at(cur - 1, b)) * frac;      // each rope slides from its last place to its new one while the row is rung
    ctx.beginPath(); ctx.moveTo(X(b - 1), yFloor); ctx.bezierCurveTo(X(b - 1), yFloor + gap * 1.5, head, yTop - gap * 1.5, head, yTop);      // from its hole in the floor to where the bell now is, hanging plumb at both ends
    for (let k = cur - 1; yOf(k) < yEnd + gap; k--) ctx.lineTo(at(k, b), yOf(k));      // before the first row the bells stood in rounds, so the ropes fall straight
    if (pass) { ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = G; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = I; ctx.lineWidth = 2; } else ctx.stroke();
  }
  if (rung) {                                                             // the row being rung: a dot on the comb for each blow struck so far
    const done = past ? 6 : t < 0 ? 0 : Math.min(6, Math.floor(within - (within >= 6 ? 6 : 0)) + 1);
    for (let p = 0; p < done; p++) if (rows[cur][p] !== mine) { ctx.beginPath(); ctx.arc(X(p), yTop, 5, 0, 7); ctx.fill(); }
    for (const [k, p, off] of pulls) if (k >= cur - 14) { const x = X(p) + off / BEAT * col, y = Math.max(yTop, yOf(k)); ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 8); ctx.stroke(); }      // your own pulls, marked where they fell: left of the rope is early, right is late
  }
  ctx.restore();
}
function tell() {
  const beats = Math.max(0, t) / BEAT, pair = Math.floor(beats / 13), within = beats - pair * 13, cur = rung ? Math.min(rows.length - 1, pair * 2 + (within >= 6 ? 1 : 0)) : 0;
  const text = `<span>${METHODS[method][0]}</span> <span>row ${rung ? cur + 1 : 0} of ${rows.length}</span> <span>${rows[cur].join('')}</span>${mine ? ` <span>${good} of ${due} true</span>` : ''}`;
  if (text !== shown) $('readout').innerHTML = shown = text;
}
function describe() { canvas.setAttribute('aria-label', `Six bells in a row, the smallest on the left, with a rope falling from each through the floor. Below the floor the ropes cross as the bells change places: ${METHODS[method][0]}, ${rows.length - 3} changes before the bells come back into rounds.${mine ? ` Bell ${mine} is yours to ring.` : ''}`); }

// ---------- ringing ----------
function stand(msg) { ringing = false; $('go').textContent = 'Ring'; if (document.activeElement === canvas) $('go').focus({ preventScroll: true }); if (msg) said(msg); tell(); draw(); }      // what was rung stays drawn until the next Ring
// Whether the visitor's pulls ran early or late, for those who cannot see the marks.
const lean = () => { if (pulls.length < 3) return ''; const m = pulls.reduce((a, q) => a + q[2], 0) / pulls.length; return Math.abs(m) < .04 ? ' On the beat, on the whole.' : m < 0 ? ' Mostly early.' : ' Mostly late.'; };
// A bell's places through the first rows of a method, as a ringer would learn them.
const places = b => { const c = [ROUNDS, ...course(METHODS[method][1])].slice(0, 13).map(r => placeOf(r, b) + 1); return `Its places: ${c.join(' ')}${c.length < course(METHODS[method][1]).length ? ', and on' : ''}.`; };
function begin() {
  wake(); lay(); ringing = rung = true; t = -.4; if (actx) t0 = actx.currentTime - t; next = 0; pulls = []; good = due = 0; lastPull = -9; swung.fill(-9); $('go').textContent = 'Stand';
  const quiet = actx ? '' : ' No sound here: this browser gave no audio.';
  said((mine ? `Rounds twice, then ${METHODS[method][0]}. Strike bell ${mine} in its turn: ${coarse ? 'tap the tower' : 'space bar, or click the tower'}. The double rope shows its place.` : `Rounds twice, then ${METHODS[method][0]}: ${rows.length - 3} changes, no row rung twice.`) + quiet);
  if (mine) canvas.focus({ preventScroll: true });                        // so the space bar pulls the rope and does not press Ring again
}
$('go').addEventListener('click', () => ringing ? stand('Stand.' + (mine ? ` You struck ${good} of ${due} blows true.${lean()}` : '')) : begin());
function pull() {
  if (!ringing || !mine || t - lastPull < .12) return; lastPull = t; wake(); strike(mine);
  const heard = t - (actx ? (actx.outputLatency || actx.baseLatency || 0) + .01 : 0);      // the other bells reach the ear this much after they are scheduled, so a pull is judged against what was heard
  let best = null; for (let k = Math.max(0, Math.floor(t / BEAT / 13) * 2 - 1); k < Math.min(rows.length, Math.floor(t / BEAT / 13) * 2 + 3); k++) { const p = placeOf(rows[k], mine), off = heard - beatOf(k, p) * BEAT; if (!best || Math.abs(off) < Math.abs(best[2])) best = [k, p, off]; }
  if (best && Math.abs(best[2]) < BEAT * 1.5 && !pulls.some(q => q[0] === best[0])) { pulls.push(best); if (Math.abs(best[2]) <= TRUE) good++; }
}
canvas.addEventListener('pointerdown', e => { if (e.isPrimary && e.button <= 0) pull(); });
addEventListener('keydown', e => { if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || !mine || !ringing || e.target.closest?.('a, input, label, #mute')) return; e.preventDefault(); if (!e.repeat) pull(); });      // while your bell is ringing the space bar is its rope, even with the focus on Ring
addEventListener('keyup', e => { if (e.code === 'Space' && mine && ringing && !e.target.closest?.('a, input, label, #mute')) e.preventDefault(); });
$('rail').addEventListener('change', e => {
  if (ringing) stand(); rung = false; t = 0; pulls = [];
  if (e.target.name === 'method') { method = e.target.value; lay(); said(`${METHODS[method][0]}: ${rows.length - 3} changes before the bells come round.${mine ? ` Bell ${mine}: ${places(mine)}` : ''}`); }
  if (e.target.name === 'mine') { mine = +e.target.value; said(mine ? `Bell ${mine} is yours. It will not sound unless you ring it. ${places(mine)}` : 'All six ring themselves.'); }
  tell(); describe(); draw();
});
$('rail').addEventListener('submit', e => e.preventDefault());
$('mute').addEventListener('click', () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); master?.gain.setTargetAtTime(mute ? 0 : .5, actx.currentTime, .02); });      // the bells already ringing are hushed too
addEventListener('blur', () => { away = true; actx?.suspend(); }); addEventListener('focus', () => { away = false; last = performance.now(); if (actx) wake(); });      // the audio clock stops with the page, so the ringing picks up where it left off
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away || !ringing) return;
  if (actx?.state === 'running') t = actx.currentTime - t0; else { t += dt; if (actx) t0 = actx.currentTime - t; }      // the audio clock keeps the time where there is one, so a slow frame never stretches a beat
  for (; next < rows.length * 6; next++) {                                // strike every blow that falls within the next tenth of a second, on the audio clock
    const r = Math.floor(next / 6), p = next % 6, at = beatOf(r, p) * BEAT; if (at > t + .1) break;
    const bell = rows[r][p]; if (bell === mine) due++; else strike(bell, Math.max(0, at - t));
  }
  if (t > (beatOf(rows.length - 1, 5) + 2) * BEAT) stand(mine ? `That is all. You struck ${good} of ${due} blows true.${lean()}` : `That is all: back in rounds after ${rows.length - 3} changes.`);
  else { tell(); draw(); }
}
lay(); tell(); describe(); resize(); said('Six bells in rounds. Press Ring to hear them change places, neighbour with neighbour, row after row.'); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(change(ROUNDS, 'x').join('') === '214365' && change([2, 1, 4, 3, 6, 5], '16').join('') === '241635' && change(ROUNDS, '12').join('') === '124365', 'a cross swaps every pair, and a made place holds its bell while the pairs between swap');
  for (const [k, n] of [['hunt', 12], ['bob', 60], ['cambridge', 120]]) { const c = course(METHODS[k][1]); console.assert(c.length === n && new Set(c.map(r => r.join(''))).size === n && c[n - 1].join('') === '123456', `${k} comes round after ${n} changes with no row rung twice`); for (let i = 1; i < n; i++) for (let b = 1; b <= 6; b++) console.assert(Math.abs(placeOf(c[i], b) - placeOf(c[i - 1], b)) <= 1, `${k}: no bell moves more than one place at a change`); }
  console.assert(beatOf(0, 0) === 0 && beatOf(1, 5) === 11 && beatOf(2, 0) === 13 && beatOf(3, 0) === 19 && beatOf(4, 0) === 26, 'six blows to a row, and a beat left open after each second row');
  console.assert(placeOf([2, 1, 4, 3, 6, 5], 4) === 2, 'a bell is found by its place in the row');
  console.log('CHANGES SELFTEST DONE', $('readout').textContent);
}
window.changes = { change, course, beatOf, placeOf, pull, get t() { return t; }, get rows() { return rows; }, get ringing() { return ringing; }, get pulls() { return pulls; }, get good() { return good; }, get due() { return due; } };
