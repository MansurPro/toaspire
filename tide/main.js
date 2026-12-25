// Tide: the water at a harbour wall is, near enough, three steady waves added together: the moon's twice a day, the sun's twice a day, and one once a day.
// When the moon's and the sun's high waters fall together the tides are springs; a week later they fall apart and the tides are neaps.
// Plain 2D canvas, no libraries. Hours and metres.

// The three waves: their name here, their speed in degrees an hour (as tide tables give it), and how far behind the first they start.
export const WAVES = [['moon', 28.9841042, 0], ['sun', 30, 90], ['daily', 15.0410686, 40]];
export const MEAN = 3, FORTNIGHT = 360 / (30 - 28.9841042);                 // mean level at the wall; hours from one springs to the next (354.4, about 14.8 days)
// One wave's height at hour t, for its amplitude.
export const wave = (k, t, amp) => amp * Math.cos((WAVES[k][1] * t - WAVES[k][2]) * Math.PI / 180);
// The level at the wall.
export const level = (t, amps) => MEAN + amps.reduce((s, a, k) => s + wave(k, t, a), 0);
// High and low waters between two hours: [hour, metres, 'high' or 'low'], found by stepping five minutes at a time and refining.
export function turns(from, to, amps) {
  const out = [], step = 1 / 12, f = t => level(t, amps);
  for (let t = from; t < to + step / 2; t += step) {
    const a = f(t - step), b = f(t), c = f(t + step);
    if ((b >= a && b > c) || (b <= a && b < c)) { const at = t + step * (a - c) / (2 * (a - 2 * b + c)); if (at >= from && at < to) out.push([at, f(at), b > a ? 'high' : 'low']); }
  }
  return out;
}
// How the moon's and sun's waves stand to each other at hour t: 0 at springs, half at neaps, as a part of the fortnight gone since springs.
export const age = t => (((t - 90 / (30 - 28.9841042)) / FORTNIGHT) % 1 + 1) % 1;
export const clock = t => { const h = ((t % 24) + 24) % 24, m = Math.round(h * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), BED = 1, DRAUGHT = .9, SPAN = 15 * 24;      // the berth's bed, what the boat draws, and the hours the charts cover
let amps = [1.6, .55, .25], t = 30, touched = false, heel = 0, going = false, away = false, shown = '', spoken = '', drag = false, geo = {};

const NEAR = .06;                                                         // how near springs or neaps counts as being there, as a part of the fortnight (about a day)
function tell(speak = true) {
  const h = level(t, amps), rising = level(t + .1, amps) > h, a = age(t), afloat = h >= BED + DRAUGHT, flat = amps[1] === 0;
  const at = a < NEAR || a > 1 - NEAR ? 'springs' : Math.abs(a - .5) < NEAR ? 'neaps' : '', to = a < .5 ? (.5 - a) * FORTNIGHT / 24 : (1 - a) * FORTNIGHT / 24;
  const third = flat ? 'every tide alike' : at || `${a < .5 ? 'neaps' : 'springs'} in ${Math.max(1, Math.round(to))} ${Math.max(1, Math.round(to)) === 1 ? 'day' : 'days'}`;
  const text = `<span>day ${Math.floor(t / 24) + 1}, ${clock(t)}</span> <span>${h.toFixed(1)} m, ${rising ? 'rising' : 'falling'}</span> <span>${third}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  for (const [id, k] of [['moon', 0], ['sun', 1], ['daily', 2]]) { $(id + 'v').textContent = amps[k].toFixed(2) + ' m'; $(id).setAttribute('aria-valuetext', `${amps[k].toFixed(2)} metres`); }
  $('time').value = t; $('timev').textContent = `day ${Math.floor(t / 24) + 1}, ${clock(t)}`; $('time').setAttribute('aria-valuetext', `day ${Math.floor(t / 24) + 1}, ${clock(t)}: ${h.toFixed(1)} metres, ${rising ? 'rising' : 'falling'}`);
  $('go').textContent = going ? 'Hold' : 'Run';
  const day = Math.floor(t / 24) * 24, rows = turns(day, day + 24, amps);
  if ($('table').dataset.for !== day + amps.join()) { $('table').innerHTML = `<caption>Day ${day / 24 + 1} at the wall</caption>${rows.map(([hr, m, kind]) => `<tr><th>${kind} water</th><td>${clock(hr)}</td><td>${m.toFixed(1)} m</td></tr>`).join('')}`; $('table').dataset.for = day + amps.join(); }
  const range = rows.length > 1 ? Math.max(...rows.map(r => r[1])) - Math.min(...rows.map(r => r[1])) : 0;
  const line = going ? 'Running: a day goes by every four seconds. Hold to stop and read.'
    : (flat ? `With no sun's wave every tide is like the last: the range is ${range.toFixed(1)} m day after day.` : at === 'springs' ? `Springs: the moon's wave and the sun's come in together, and the day's range is ${range.toFixed(1)} m.` : at === 'neaps' ? `Neaps: the sun's wave is highest when the moon's is lowest, and the range is only ${range.toFixed(1)} m.` : `Between springs and neaps: today's range is ${range.toFixed(1)} m.`)
      + (afloat ? '' : ' The boat has taken the ground.') + (touched ? '' : ' Drag the knob along the bottom chart, or press Run.');
  if (speak && line !== spoken) $('said').textContent = spoken = line;
  canvas.setAttribute('aria-label', `A harbour wall with a tide pole and a moored boat, the water standing at ${h.toFixed(1)} metres and ${rising ? 'rising' : 'falling'}${afloat ? '' : ', the boat aground'}. Beside it four charts: the moon's wave, the sun's and a daily one over the two days about this hour, and beneath them their sum, the tide at the wall, over fifteen days with a rule at the present hour.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 14, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 14, left = 16, right = (side ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, tall = W < 760, hw = tall ? W : Math.min(300, W * .26), hh = tall ? H * .27 : H;
  const cx = tall ? left : left + hw + 28, cy = tall ? top + hh + 12 : top + 22, cw = right - cx, ch = bottom - cy - 26, FAR = [2, 1, .8, 3.8], sc = (ch - 4 * 28) / (2 * 7.6), hs = FAR.map(m => 28 + 2 * m * sc), rows = hs.map((rh, i) => [cy + hs.slice(0, i).reduce((s, v) => s + v, 0), rh]);
  geo = { harbour: [left, top, hw, hh], cx, cw, rows, sc };
  ['pinMoon', 'pinSun', 'pinDaily', 'pinSum'].forEach((id, i) => { $(id).style.cssText = `left:${cx + 4}px;top:${rows[i][0]}px`; });
  $('pinTwo').style.cssText = `left:${cx + cw}px;top:${rows[0][0]}px`; [0, 5, 10].forEach((d, i) => { $('day' + i).style.cssText = `left:${cx + d * 24 / SPAN * cw + 4}px;top:${rows[3][0] + rows[3][1] + 8}px`; });
  draw();
}
function draw() {
  const [hx, hy, hw, hh] = geo.harbour; if (!hw) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  // ----- the harbour wall: the wall at the left, its tide pole, the berth's bed, the water, the boat -----
  const z = (hh - 30) / 7.7, Y = m => hy + hh - 14 - m * z, h = level(t, amps), wallX = hx + 34, x1 = hx + hw;
  ctx.beginPath(); ctx.moveTo(hx, Y(7.2)); ctx.lineTo(wallX, Y(7.2)); ctx.lineTo(wallX, Y(BED)); ctx.lineTo(x1, Y(BED)); ctx.stroke();      // the quay, the wall's face, the bed of the berth
  const px = wallX + 16; ctx.beginPath(); ctx.moveTo(px, Y(BED)); ctx.lineTo(px, Y(7)); for (let m = Math.ceil(BED); m <= 7; m++) { ctx.moveTo(px, Y(m)); ctx.lineTo(px + (m % 2 ? 7 : 12), Y(m)); } ctx.stroke();      // the tide pole, a mark at each metre
  if (h > BED) { ctx.beginPath(); ctx.moveTo(wallX, Y(h)); ctx.lineTo(x1, Y(h)); for (let y = Y(h) + 9, row = 0; y < Y(BED) - 3; y += 9, row++) for (let x = wallX + 36 + (row % 2) * 9; x < x1 - 8; x += 18) { ctx.moveTo(x, y); ctx.lineTo(x + 7, y); } ctx.stroke(); }      // the water: its surface, and dashes down to the bed
  // the playing piece: the boat, drawn to the wall's own scale, her keel as deep as she draws; she lies over on the bed as the water leaves her
  const keel = Math.max(BED, h - DRAUGHT), hull = 1.2 * z, u = hull * .95, bx = wallX + (x1 - wallX) * .62; heel += ((h < BED + DRAUGHT ? Math.min(1, (BED + DRAUGHT - h) / .5) * .2 : 0) - heel) * (still.matches ? 1 : .2);
  ctx.save(); ctx.translate(bx - u * .8, Y(keel)); ctx.rotate(-heel); ctx.fillStyle = PIECE; ctx.beginPath(); ctx.moveTo(-u * .2, -hull); ctx.lineTo(u * 1.8, -hull); ctx.lineTo(u * 1.5, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.fillRect(u * .7, -hull * 2.3, 3, hull * 1.3); ctx.restore(); ctx.fillStyle = INK;
  $('pinPole').style.cssText = `left:${px + 16}px;top:${Y(7) - 6}px`;
  // ----- the charts. Above: each of the three waves over the two days about this hour, the rule standing in their middle. Below: all three added, over the fifteen days. One scale for all four. -----
  const { cx, cw, rows, sc } = geo, X = hr => cx + hr / SPAN * cw, mx = cx + cw / 2, NEARBY = 48;
  rows.forEach(([ry, rh], i) => {
    const mid = ry + 22 + (rh - 22) / 2;
    ctx.save(); ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.moveTo(cx, mid); ctx.lineTo(cx + cw, mid); ctx.stroke(); ctx.restore();
    ctx.beginPath();
    if (i < 3) for (let k = 0; k <= 240; k++) { const hr = t - NEARBY / 2 + k / 240 * NEARBY; ctx[k ? 'lineTo' : 'moveTo'](cx + k / 240 * cw, mid - wave(i, hr, amps[i]) * sc); }
    else for (let k = 0; k <= 900; k++) { const hr = k / 900 * SPAN; ctx[k ? 'lineTo' : 'moveTo'](X(hr), mid - (level(hr, amps) - MEAN) * sc); }
    ctx.stroke();
    const dotX = i < 3 ? mx : X(t), v = i < 3 ? wave(i, t, amps[i]) : level(t, amps) - MEAN; ctx.beginPath(); ctx.arc(dotX, mid - v * sc, 4.5, 0, 7); ctx.fill();      // where each stands at this hour
  });
  const [sy, sh] = rows[3], foot = sy + sh;
  ctx.beginPath(); ctx.moveTo(mx, rows[0][0] + 22); ctx.lineTo(mx, rows[2][0] + rows[2][1]); ctx.stroke();      // this hour, through the three waves
  ctx.beginPath(); for (let d = 0; d <= 15; d++) { ctx.moveTo(X(d * 24), foot + 2); ctx.lineTo(X(d * 24), foot + (d % 5 ? 6 : 10)); } ctx.stroke();      // a tick at each midnight
  const rx = X(t), w0 = X(Math.max(0, t - NEARBY / 2)), w1 = X(Math.min(SPAN, t + NEARBY / 2));
  ctx.beginPath(); ctx.moveTo(w0, sy + 30); ctx.lineTo(w0, sy + 22); ctx.lineTo(w1, sy + 22); ctx.lineTo(w1, sy + 30); ctx.stroke();      // a bracket over the two days the upper charts show
  ctx.beginPath(); ctx.moveTo(rx, sy + 22); ctx.lineTo(rx, foot + 2); ctx.stroke(); ctx.beginPath(); ctx.arc(rx, foot + 2, 8, 0, 7); ctx.fill();      // the rule and its knob, at the foot of the fortnight
}

// ---------- hands ----------
const set = v => { t = Math.max(0, Math.min(SPAN - .01, v)); tell(!going && !drag); draw(); };
$('go').addEventListener('click', () => { touched = true; going = !going; if (going && t > SPAN - 1) t = 0; tell(); });
$('rail').addEventListener('input', e => { const id = e.target.id; if (id === 'time') { touched = true; going = false; set(+e.target.value); } else { const k = ['moon', 'sun', 'daily'].indexOf(id); if (k >= 0) { amps[k] = +e.target.value; tell(false); draw(); } } });
$('rail').addEventListener('change', () => tell());
$('rail').addEventListener('submit', e => e.preventDefault());
const scrub = e => { touched = true; going = false; set((e.clientX - geo.cx) / geo.cw * SPAN); };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0 || e.clientX < geo.cx - 12 || e.clientY < geo.rows[3][0] + 10) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still scrubs */ } drag = true; scrub(e); });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = drag || (e.clientX > geo.cx && e.clientY > geo.rows[3][0] + 10) ? 'ew-resize' : ''; if (drag && e.isPrimary) scrub(e); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { if (drag) { drag = false; tell(); } });
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away) return;
  if (!going) { if (Math.abs(heel - (level(t, amps) < BED + DRAUGHT ? Math.min(1, (BED + DRAUGHT - level(t, amps)) / .5) * .2 : 0)) > .002) draw(); return; }
  t += dt * (still.matches ? 3 : 6); if (t >= SPAN) { t = SPAN - .01; going = false; }      // a day in four seconds; half that pace where less motion is asked for
  tell(true); draw();
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const A = [1.6, .55, .25];
  console.assert(Math.abs(FORTNIGHT / 24 - 14.765) < .01 && Math.abs(360 / WAVES[0][1] - 12.4206) < .001 && 360 / WAVES[1][1] === 12, 'the moon\'s tide comes every 12 hours 25 minutes, the sun\'s every 12 hours, and they fall together every 14.77 days');
  const at = 90 / (30 - 28.9841042); console.assert(age(at) < 1e-9 && Math.abs(age(at + FORTNIGHT / 2) - .5) < 1e-9 && Math.abs(age(at + FORTNIGHT)) < 1e-6, 'springs, then neaps half a fortnight on, then springs again');
  const range = from => { const r = turns(from, from + 25, [1.6, .55, 0]).map(x => x[1]); return Math.max(...r) - Math.min(...r); }; console.assert(Math.abs(range(at - 12) - 4.3) < .1 && Math.abs(range(at + FORTNIGHT / 2 - 12) - 2.1) < .1, 'at springs the range is twice the two amplitudes added, at neaps twice their difference');
  const day = turns(0, 24, A); console.assert(day.length >= 3 && day.length <= 5 && [...Array(15).keys()].reduce((n, d) => n + turns(d * 24, d * 24 + 24, A).length, 0) === turns(0, 360, A).length && day.every((x, i) => !i || x[2] !== day[i - 1][2]) && day.every(x => Math.abs(level(x[0], A) - x[1]) < 1e-9 && level(x[0] + .2, A) < x[1] === (x[2] === 'high')), 'a day has two high waters and two low, more or less, turn and turn about');
  console.assert(clock(15.5) === '15:30' && clock(24 + 3.2) === '03:12' && clock(23.9999) === '00:00', 'an hour of the fortnight reads as a time of day');
  console.assert(Math.abs(level(0, [0, 0, 0]) - MEAN) < 1e-12, 'with no waves the water stands at its mean level');
  console.log('TIDE SELFTEST DONE', $('readout').textContent);
}
window.tide = { WAVES, wave, level, turns, age, clock, set, get t() { return t; }, get amps() { return amps; } };
