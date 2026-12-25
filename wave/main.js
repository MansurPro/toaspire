// Wave: fifteen pendulums, each a little shorter than the last, so that in one minute the longest swings 51 times and each next one swings once more.
// They are let go together, drift apart into a travelling wave, and come back together when the minute is up. Plain 2D canvas, no libraries.

export const N = 15, ROUND = 60, FIRST = 51, G = 9.81, SWING = 20 * Math.PI / 180;      // bobs; seconds for the whole round; swings the longest makes in it; how far each is pulled aside
export const swings = k => FIRST + k;                                      // how many times bob k swings in the round
export const period = k => ROUND / swings(k);
export const length = k => G * period(k) ** 2 / (4 * Math.PI ** 2);        // the length that gives it that period, in metres (small swings)
export const angle = (k, t) => SWING * Math.cos(2 * Math.PI * t / period(k));
export const aside = (k, t) => length(k) * Math.sin(angle(k, t));          // how far the bob stands from the row's middle line, in metres
// At a simple fraction of the round the bobs fall into as many lines as the fraction's lower number. Returns [upper, lower] if t is within `near` seconds of one, lowest terms.
export function fraction(t, near = .35) {
  for (let q = 1; q <= 5; q++) for (let p = 0; p <= q; p++) { if (q > 1 && (p === 0 || p === q)) continue; let a = p, b = q; while (b) [a, b] = [b, a % b]; if (a === 1 || p === 0) { if (Math.abs(t - ROUND * p / q) < near) return [p, q]; } }
  return null;
}
// How many groups the bobs swing in at time t: bobs at the same point of their swing (to a fiftieth of a swing) are one group. Two groups can stand at the same place while moving opposite ways.
export function lines(t) { const seen = new Set(); for (let k = 0; k < N; k++) seen.add(Math.round(((t / period(k)) % 1 + 1) % 1 * 50) % 50); return seen.size; }

const $ = id => document.getElementById(id), canvas = $('frame'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)');
let t = 0, going = false, pace = 1, away = false, shown = '', spoken = '', drag = false;
let box = {}, strip = null;                                                // where each drawing sits; the chart of the whole round, drawn once per size

const NAMES = { 2: 'two', 3: 'three', 4: 'four', 5: 'five' }, NTH = { 2: 'other', 3: 'third', 4: 'fourth', 5: 'fifth' };
function tell() {
  const f = fraction(t), left = ROUND - t;
  const text = `<span>${t.toFixed(1)} s of ${ROUND}</span> <span>${!f ? 'every bob on its own' : f[1] === 1 ? 'all together' : `${NAMES[f[1]]} groups`}</span> <span>together again in ${left.toFixed(0)} s</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('time').value = t; $('timev').textContent = t.toFixed(1) + ' s'; $('time').setAttribute('aria-valuetext', `${t.toFixed(1)} seconds into the round of ${ROUND}${f && f[1] > 1 ? `: ${f[0]} ${['', '', 'half', 'third', 'quarter', 'fifth'][f[1]]}${f[0] > 1 ? 's' : ''} of the way` : ''}`);
  const line = !f ? (t < 8 ? 'Each bob swings a little faster than the one before it, so a wave runs down the row.' : 'Drifting: the wave has broken up, and will gather again at the next simple fraction of the round.')
    : f[1] === 1 ? (f[0] ? 'The round is up. The longest has made 51 swings, each next one more, the shortest 65: whole numbers all, so they are together again.' : 'All together, pulled aside and held. Let go, or drag the knob along the chart to any moment of the minute.')
      : `${f[0]}/${f[1]} of the way round: every ${NTH[f[1]]} bob swings together, so the row moves as ${NAMES[f[1]]} groups${f[1] === 2 ? ', each opposite the other' : ''}.`;
  if (line !== spoken) $('said').textContent = spoken = line;
  $('go').textContent = going ? 'Hold' : 'Let go';
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 14, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 44, left = 16, right = (side ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, tall = W < 640, H = Math.max(200, bottom - top - (tall ? 30 : 0)), sh = Math.min(150, H * .32), vh = H - sh - 78;
  box = tall ? { end: [left, top, W, vh * .5], above: [left, top + vh * .5 + 6, W, vh * .5 - 6], strip: [left, top + vh + 78, W, sh] }
    : { end: [left, top, Math.min(W * .3, vh * 1.1), vh], above: [left + Math.min(W * .3, vh * 1.1) + 24, top, W - Math.min(W * .3, vh * 1.1) - 24, vh], strip: [left, top + vh + 78, W, sh] };
  // the chart: across is the round's sixty seconds, up and down is where each bob stands; one small mark for every bob at every moment
  const [, , sw, shh] = box.strip, far = length(0) * Math.sin(SWING); strip = document.createElement('canvas'); strip.width = Math.round(sw * dpr); strip.height = Math.round(shh * dpr);
  const c = strip.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = INK; const step = Math.max(.75, 1 / dpr);
  for (let x = 0; x <= sw; x += step) { const at = x / sw * ROUND; for (let k = 0; k < N; k++) c.fillRect(x, shh / 2 - aside(k, at) / far * (shh / 2 - 4) - .75, 1.5, 1.5); }
  const s = box.strip; for (const [i, f] of [[0, 1 / 4], [1, 1 / 3], [2, 1 / 2], [3, 2 / 3], [4, 3 / 4]]) { const el = $('f' + i); el.style.left = s[0] + s[2] * f + 'px'; el.style.top = s[1] + s[3] + 6 + (tall && i % 2 ? 30 : 0) + 'px'; }      // on a narrow chart the thirds step down a row, clear of the quarters
  $('pinEnd').style.cssText = `left:${box.end[0]}px;top:${box.end[1]}px`; $('pinAbove').style.cssText = `left:${box.above[0]}px;top:${box.above[1]}px`; $('pinChart').style.cssText = `left:${s[0]}px;top:${s[1] - 46}px`;
  $('pin0').style.cssText = `left:${s[0]}px;top:${s[1] + s[3] + 8}px`; $('pin60').style.cssText = `left:${s[0] + s[2]}px;top:${s[1] + s[3] + 8}px`; document.body.classList.toggle('tall', tall);
  draw();
}
function draw() {
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
  // from the end: every pendulum hangs from the same point of the page, each by its own length
  { const [x, y0, w, h0] = box.end, y = y0 + 24, h = h0 - 24, z = Math.min((h - 14) / length(0), w / 2 / (length(0) * Math.sin(SWING) + .02)), px = x + w / 2, py = y + 4, bob = Math.max(2.5, Math.min(5, z * .012));
    ctx.beginPath(); ctx.moveTo(px - 26, py); ctx.lineTo(px + 26, py);
    for (let k = 0; k < N; k++) { const a = angle(k, t); ctx.moveTo(px, py); ctx.lineTo(px + Math.sin(a) * length(k) * z, py + Math.cos(a) * length(k) * z); }
    ctx.stroke();
    for (let k = 0; k < N; k++) { const a = angle(k, t); ctx.beginPath(); ctx.arc(px + Math.sin(a) * length(k) * z, py + Math.cos(a) * length(k) * z, bob, 0, 7); ctx.fill(); } }
  // from above: the row runs across the page, the longest pendulum at the left, and each bob stands off the row's middle line by its swing
  { const [x, y0, w, h0] = box.above, y = y0 + 24, h = h0 - 24, far = length(0) * Math.sin(SWING), z = Math.min((h / 2 - 12) / far, 900), gap = w / (N + 1), my = y + h / 2;
    ctx.beginPath(); ctx.moveTo(x + gap * .4, my); ctx.lineTo(x + w - gap * .4, my);
    for (let k = 0; k < N; k++) { ctx.moveTo(x + gap * (k + 1), my); ctx.lineTo(x + gap * (k + 1), my - aside(k, t) * z); }
    ctx.stroke();
    for (let k = 0; k < N; k++) { ctx.beginPath(); ctx.arc(x + gap * (k + 1), my - aside(k, t) * z, Math.max(4, Math.min(9, gap * .22)), 0, 7); ctx.fill(); } }
  // the chart of the round, with a rule at this moment
  { const [x, y, w, h] = box.strip; ctx.drawImage(strip, x, y, w, h); ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    const cx = x + t / ROUND * w; ctx.fillStyle = GROUND; ctx.fillRect(cx - 4, y, 8, h); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(cx, y - 8); ctx.lineTo(cx, y + h + 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, y - 12, 8, 0, 7); ctx.fill();      // the rule and its knob, the same knob as a range's
  }
}

// ---------- hands ----------
const set = v => { t = Math.max(0, Math.min(ROUND, v)); tell(); draw(); };
$('go').addEventListener('click', () => { if (!going && t >= ROUND - .05) t = 0; going = !going; tell(); });
$('time').addEventListener('input', e => { going = false; set(+e.target.value); });
$('rail').addEventListener('change', e => { if (e.target.name === 'pace') pace = +e.target.value; });
$('rail').addEventListener('submit', e => e.preventDefault());
for (const [i, f] of [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4].entries()) $('f' + i).addEventListener('click', () => { going = false; set(ROUND * f); });
const scrub = e => { const [x, , w] = box.strip, at = (e.clientX - x) / w * ROUND, f = fraction(at, .45); going = false; set(f ? ROUND * f[0] / f[1] : at); };      // a drag comes to rest exactly on a simple fraction when it is near one
canvas.addEventListener('pointerdown', e => { const [x, y, w, h] = box.strip; if (!e.isPrimary || e.clientY < y - 24 || e.clientY > y + h + 10 || e.clientX < x - 10 || e.clientX > x + w + 10) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still scrubs */ } drag = true; scrub(e); });
canvas.addEventListener('pointermove', e => { const [x, y, w, h] = box.strip; canvas.style.cursor = drag || (e.clientY > y - 24 && e.clientY < y + h && e.clientX > x && e.clientX < x + w) ? 'ew-resize' : ''; if (drag && e.isPrimary) scrub(e); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = false; });
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away || !going) return;
  t += dt * pace; if (t >= ROUND) { t = ROUND; going = false; }
  tell(); draw();
}
tell(); resize(); requestAnimationFrame(frame);
if (still.matches) $('said').textContent = spoken = 'All together, pulled aside and held. Drag along the chart to any moment of the round, or let go to watch it run.';

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(swings(0) === 51 && swings(14) === 65 && Math.abs(period(0) * 51 - 60) < 1e-9 && length(0) > length(14) && Math.abs(length(0) - .3439) < 1e-3 && Math.abs(length(14) - .2117) < 1e-3, 'the longest swings 51 times in the minute on 34 cm of string, the shortest 65 times on 21 cm');
  for (let k = 0; k < N; k++) console.assert(Math.abs(angle(k, 0) - SWING) < 1e-12 && Math.abs(angle(k, ROUND) - SWING) < 1e-9, 'every bob is back where it was let go when the minute is up');
  console.assert(lines(0) === 1 && lines(ROUND) === 1 && lines(ROUND / 2) === 2 && lines(ROUND / 3) === 3 && lines(ROUND / 4) === 4 && lines(ROUND / 5) === 5 && lines(17.3) > 8, 'at a half, third, quarter and fifth of the round the bobs stand in two, three, four and five lines');
  for (let k = 1; k < N; k += 2) console.assert(Math.abs(angle(k, 30) + angle(k - 1, 30)) < 1e-9, 'half way round, neighbours are opposite each other');
  console.assert(fraction(30).join() === '1,2' && fraction(20).join() === '1,3' && fraction(40.2).join() === '2,3' && fraction(0).join() === '0,1' && fraction(60).join() === '1,1' && fraction(17) === null && fraction(48).join() === '4,5', 'the simple fractions of the round are recognised, in lowest terms');
  console.log('WAVE SELFTEST DONE', $('readout').textContent);
}
window.wave = { swings, period, length, angle, aside, fraction, lines, set, get t() { return t; } };
