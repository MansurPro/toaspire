// Trebuchet: a falling weight, a long arm and a sling. The two things an engineer could set are how heavy the weight is
// and how the pin at the arm's tip is bent, which decides when the sling lets go. Plain 2D canvas, no libraries. Metres and seconds.

// ---------- the engine ----------
export const G = 9.81, PIVOT = [0, 5], LONG = 6, SHORT = 1.5, SLING = 5, ARM = 4, REST = .2, BUTT = [6, 4], TARGETS = 5;      // the shot weighs 1; the arm weighs ARM; the butt is 6 wide and 4 high
// Cocked: the long arm hauled down behind, the shot lying in its trough under the engine with the sling stretched along the ground.
export function cock(weight) {
  const th = Math.PI + Math.asin(.75), tip = [PIVOT[0] + LONG * Math.cos(th), PIVOT[1] + LONG * Math.sin(th)];
  return { th, w: 0, p: [tip[0] + Math.sqrt(SLING * SLING - .09), REST], v: [0, 0], M: weight, loose: false, t: 0 };
}
export const tipOf = th => [PIVOT[0] + LONG * Math.cos(th), PIVOT[1] + LONG * Math.sin(th)];
// One moment. Until the sling lets go, arm and shot pull on each other through the sling's tension, found so that the sling keeps its length;
// the shot slides along its trough until the sling lifts it. The ring slips off the pin once the sling has swung to within `pin` of the arm's own line.
export function step(s, dt, pin) {
  const I = s.M * SHORT * SHORT + ARM * LONG * LONG / 3, r = [Math.cos(s.th), Math.sin(s.th)], tip = tipOf(s.th);
  const turn = (s.M * SHORT - ARM * LONG / 2) * G * r[0];                 // the weight on one side of the axle, the arm's own weight on the other
  if (s.loose) { s.w += (turn / I - .8 * s.w) * dt; s.th += s.w * dt; s.v[1] -= G * dt; s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt; s.t += dt; return; }
  const d = [s.p[0] - tip[0], s.p[1] - tip[1]], dl = Math.hypot(...d), u = [d[0] / dl, d[1] / dl], c = r[0] * u[1] - r[1] * u[0];
  const vt = [-LONG * s.w * r[1], LONG * s.w * r[0]], dv2 = (s.v[0] - vt[0]) ** 2 + (s.v[1] - vt[1]) ** 2;
  const pull = up => Math.max(0, (-up * G * u[1] - LONG * turn * c / I + LONG * s.w * s.w * (u[0] * r[0] + u[1] * r[1]) + dv2 / SLING) / (u[0] * u[0] + up * u[1] * u[1] + LONG * LONG * c * c / I));
  let up = s.p[1] > REST + 1e-4 || s.v[1] > 0 ? 1 : 0, T = pull(up);
  if (!up && -G - T * u[1] > 0) { up = 1; T = pull(1); }                  // the sling now lifts harder than the shot weighs: it leaves the trough
  s.w += (turn + LONG * T * c) / I * dt; s.th += s.w * dt;
  s.v[0] += -T * u[0] * dt; s.v[1] = up ? s.v[1] + (-G - T * u[1]) * dt : 0; s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt;
  const r2 = [Math.cos(s.th), Math.sin(s.th)], t2 = tipOf(s.th), e = [s.p[0] - t2[0], s.p[1] - t2[1]], el = Math.hypot(...e);
  if (T > 0) { s.p[0] = t2[0] + e[0] / el * SLING; s.p[1] = Math.max(up ? -9 : REST, t2[1] + e[1] / el * SLING); }
  if (up && s.th < Math.PI * .9 && (e[0] * r2[0] + e[1] * r2[1]) / el > Math.cos(pin)) s.loose = true;
  s.t += dt;
}
// A whole shot, for the self-check and for nothing else: where it comes down, and how it left.
export function shoot(weight, pin) { const s = cock(weight); let left = null; while (s.t < 40 && (s.p[1] > 0 || !s.loose)) { step(s, .0005, pin); if (s.loose && !left) left = { speed: Math.hypot(...s.v), angle: Math.atan2(s.v[1], s.v[0]) * 180 / Math.PI }; if (!s.loose && s.t > 6) break; } return { range: s.loose ? s.p[0] : 0, ...left }; }
export const energy = s => { const r = [Math.cos(s.th), Math.sin(s.th)], I = s.M * SHORT * SHORT + ARM * LONG * LONG / 3; return .5 * I * s.w * s.w + .5 * (s.v[0] ** 2 + s.v[1] ** 2) + s.M * G * (PIVOT[1] - SHORT * r[1]) + ARM * G * (PIVOT[1] + LONG / 2 * r[1]) + G * s.p[1]; };
// Did the shot strike the butt standing at `far`? Its face and its top both count.
export const strikes = (p, far) => Math.abs(p[0] - far) <= BUTT[0] / 2 && p[1] <= BUTT[1];
const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Five butts for a day's shooting, from 50 to 215 metres: the first under 110, and no two in a row within 30 metres of each other.
export function butts(seed) { const r = mulberry(seed), out = []; while (out.length < TARGETS) { const d = Math.round((50 + (out.length ? 165 : 55) * r()) / 5) * 5; if (!out.length || Math.abs(d - out[out.length - 1]) >= 30) out.push(d); } return out; }

const $ = id => document.getElementById(id), canvas = $('field'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
let seed = (Date.now() / 1000 | 0) % 99991, far = butts(seed), n = 0, shots = 0, s = cock(55), state = 'cocked', away = false, shown = '', trail = [], marks = [], wait = 0, asked = 0;
let best = Math.max(0, parseInt(store.get('trebuchetBest')) || 0);
let zd = 30, dx = 0, zf = 4, fx = 0, base = 0, wide = true, split = 0;       // the enlarged engine's scale and origin; the field's; the ground line; and where one view gives way to the other
const said = msg => { $('said').textContent = msg; };
const weight = () => +$('weight').value, pin = () => state === 'cocked' ? +$('pin').value * Math.PI / 180 : set;      // once loosed, the engine keeps the pin it was loosed with
let set = .5, pose = null;                                                // that pin; and how arm and sling stood at the moment the sling let go

function tell() {
  const text = `<span>butt ${Math.min(TARGETS, n + 1)} of ${TARGETS} at ${far[Math.min(TARGETS - 1, n)]} m</span> <span>${shots} ${shots === 1 ? 'shot' : 'shots'}</span> <span>${best ? 'best ' + best : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('weightv').textContent = weight() + '×'; $('weight').setAttribute('aria-valuetext', `${weight()} times the weight of the shot`);
  $('pinv').textContent = $('pin').value + '°'; $('pin').setAttribute('aria-valuetext', `${$('pin').value} degrees: the sling lets go when it is that far short of the arm's line`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.left > innerWidth / 2, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 34, W = side ? rail.left : innerWidth, H = Math.max(140, bottom - top);
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  wide = W > H * 1.6;                                                     // side by side where there is the width; else the engine above and the field below
  if (wide) { const dw = Math.min(W * .36, H * 1.2); zd = Math.min(dw / 19.4, H / 16.6); split = 12 + zd * 19.4; dx = 12 + zd * 11.8; base = bottom; zf = Math.min((W - split - 30) / 252, H / 100); fx = split + 22 + zf * 8; }
  else { const dh = H * .58; zd = Math.min((W - 24) / 19.4, dh / 16.6); dx = W / 2 + zd * 2.1; split = top + dh; base = bottom; zf = Math.min((W - 28) / 252, (H - dh - 14) / 100); fx = 14 + zf * 8; }
  for (const [i, d] of [50, 100, 150, 200].entries()) { const el = $('m' + i); el.style.left = fx + d * zf + 'px'; el.style.top = base + 8 + 'px'; }
  $('pinBig').style.cssText = wide ? `left:${dx}px;top:${base + 8}px` : `left:${dx}px;top:${split + 4}px`;
  draw();
}
function draw() {
  const W = innerWidth; ctx.fillStyle = GROUND; ctx.fillRect(0, 0, W, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  // ----- the engine, enlarged -----
  const gy = wide ? base : split, X = x => dx + x * zd, Y = y => gy - y * zd, tip = tipOf(s.th), r = [Math.cos(s.th), Math.sin(s.th)], cw = [PIVOT[0] - SHORT * r[0], PIVOT[1] - SHORT * r[1]];
  ctx.save(); ctx.beginPath(); ctx.rect(wide ? 0 : 0, 0, wide ? split : W, gy + 2); ctx.clip();
  ctx.beginPath(); ctx.moveTo(X(-11.6), Y(0)); ctx.lineTo(X(7.4), Y(0));                                    // the ground under it
  ctx.moveTo(X(-2.6), Y(0)); ctx.lineTo(X(0), Y(PIVOT[1])); ctx.lineTo(X(2.6), Y(0)); ctx.moveTo(X(-1.3), Y(2.5)); ctx.lineTo(X(1.3), Y(2.5));      // the trestle
  ctx.moveTo(X(cw[0]), Y(cw[1])); ctx.lineTo(X(tip[0]), Y(tip[1]));                                        // the arm
  const a = s.th + pin(), nail = [tip[0] + .6 * Math.cos(a), tip[1] + .6 * Math.sin(a)]; ctx.moveTo(X(tip[0]), Y(tip[1])); ctx.lineTo(X(nail[0]), Y(nail[1]));      // the pin at its tip, bent as it is set: the sling lets go as it comes into line with it
  ctx.stroke(); $('pinPin').style.cssText = `left:${X(nail[0]) - 6}px;top:${Y(nail[1]) - 4}px`; $('pinPin').hidden = state !== 'cocked';
  if (pose) {                                                             // how arm, pin and sling stood as the sling let go, kept dashed until the engine is cocked again
    const pt = tipOf(pose.th), pa = pose.th + set; ctx.save(); ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(X(PIVOT[0]), Y(PIVOT[1])); ctx.lineTo(X(pt[0]), Y(pt[1])); ctx.lineTo(X(pose.p[0]), Y(pose.p[1])); ctx.moveTo(X(pt[0]), Y(pt[1])); ctx.lineTo(X(pt[0] + .6 * Math.cos(pa)), Y(pt[1] + .6 * Math.sin(pa))); ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.arc(X(pose.p[0]), Y(pose.p[1]), Math.max(4, zd * .24), 0, 7); ctx.stroke();
  }
  const k = .55 + s.M / 160; ctx.save(); ctx.translate(X(cw[0]), Y(cw[1])); ctx.rotate(-s.th); ctx.strokeRect(-k * zd, -k * zd, 2 * k * zd, 2 * k * zd); ctx.beginPath(); ctx.moveTo(-k * zd, -k * zd); ctx.lineTo(k * zd, k * zd); ctx.moveTo(k * zd, -k * zd); ctx.lineTo(-k * zd, k * zd); ctx.stroke(); ctx.restore();      // the weight, a crossed box that grows with its setting
  if (!s.loose) { ctx.beginPath(); ctx.moveTo(X(tip[0]), Y(tip[1])); ctx.lineTo(X(s.p[0]), Y(s.p[1])); ctx.stroke(); }      // the sling
  ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(X(s.p[0]), Y(s.p[1]), Math.max(4, zd * .24), 0, 7); ctx.fill(); ctx.fillStyle = INK;      // the playing piece: the shot
  ctx.restore();
  // ----- the field, small -----
  const FX = x => fx + x * zf, FY = y => base - y * zf, end = FX(243);
  ctx.beginPath(); ctx.moveTo(FX(-8), base); ctx.lineTo(end, base);
  for (let d = 0; d <= 240; d += 25) { ctx.moveTo(FX(d), base); ctx.lineTo(FX(d), base + (d % 50 ? 4 : 7)); }      // a stake every 25 metres, a longer one every 50
  ctx.moveTo(FX(-2.6), base); ctx.lineTo(FX(0), FY(PIVOT[1])); ctx.lineTo(FX(2.6), base); ctx.moveTo(FX(cw[0]), FY(cw[1])); ctx.lineTo(FX(tip[0]), FY(tip[1]));      // the engine again, at the field's scale
  if (wide) { const bx = split + 4; ctx.moveTo(bx, base - 26); ctx.lineTo(bx + 5, base - 18); ctx.lineTo(bx - 5, base - 8); ctx.lineTo(bx, base); }      // a break: the scale changes here
  ctx.stroke();
  if (n < TARGETS) { const d = far[n]; ctx.strokeRect(FX(d - BUTT[0] / 2), FY(BUTT[1]), BUTT[0] * zf, BUTT[1] * zf); ctx.beginPath(); ctx.moveTo(FX(d), FY(BUTT[1])); ctx.lineTo(FX(d), FY(BUTT[1]) - 14); ctx.lineTo(FX(d) + 9, FY(BUTT[1]) - 10); ctx.lineTo(FX(d), FY(BUTT[1]) - 6); ctx.stroke(); }      // the butt, and its flag
  ctx.beginPath(); for (const m of marks) { const x = FX(m); ctx.moveTo(x - 4, base - 8); ctx.lineTo(x + 4, base); ctx.moveTo(x + 4, base - 8); ctx.lineTo(x - 4, base); } ctx.stroke();      // where each shot at this butt came down
  ctx.save(); ctx.beginPath(); ctx.rect(wide ? split + 12 : 0, wide ? 0 : split + 22, W, base); ctx.clip();
  ctx.beginPath(); for (let i = 1; i < trail.length; i += 2) { ctx.moveTo(FX(trail[i - 1][0]), FY(trail[i - 1][1])); ctx.lineTo(FX(trail[i][0]), FY(trail[i][1])); } ctx.stroke();      // the shot's path, dashed
  if (s.loose || state === 'swing') { ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(FX(s.p[0]), FY(Math.max(0, s.p[1])), 4, 0, 7); ctx.fill(); ctx.fillStyle = INK; }
  ctx.restore();
}

// ---------- hands ----------
function loose() {
  if (state !== 'cocked' || n >= TARGETS) return;
  set = pin(); s = cock(weight()); pose = null; state = 'swing'; shots++; trail = []; said('Loosed.'); tell();
}
function next(fresh) {
  if (fresh) { seed = (seed * 7 + 13) % 99991; far = butts(seed); n = 0; shots = 0; marks = []; trail = []; }
  s = cock(weight()); state = 'cocked'; $('loose').textContent = 'Loose'; tell(); draw();
}
$('rail').addEventListener('submit', e => {
  e.preventDefault();
  if (n >= TARGETS) { next(true); return said(`A new day: five butts, the first at ${far[0]} m.`); }
  loose();
});
$('rail').addEventListener('input', () => { tell(); if (state === 'cocked') { s = cock(weight()); pose = null; draw(); } });
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now(), laid = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away) return;
  if (state === 'swing' || state === 'flight') {
    for (let t = dt; t > 0 && state !== 'down'; t -= .0005) {
      step(s, Math.min(.0005, t), pin());
      if (s.loose && !pose) pose = { th: s.th, p: [...s.p] };
      if (s.loose) state = 'flight';
      if (s.loose && n < TARGETS && strikes(s.p, far[n]) && s.p[1] > 0) { state = 'down'; land(true); }
      else if (s.loose && s.p[1] <= 0) { state = 'down'; land(false); }
    }
    laid += dt; if (s.loose && laid > .06) { laid = 0; trail.push([s.p[0], s.p[1]]); }
    draw();
  } else if (state === 'down') { wait -= dt; if (wait <= 0) { if (n >= TARGETS) { state = 'over'; $('loose').textContent = 'Shoot again'; } else next(false); } }
}
function land(hit) {
  const x = s.p[0], d = far[n]; trail.push([x, Math.max(0, s.p[1])]); wait = 1.4;
  if (hit) {
    n++; marks = [];
    if (n >= TARGETS) { const won = !best || shots < best; if (won) { best = shots; store.set('trebuchetBest', best); } said(`Struck. All five butts down in ${shots} shots${won ? ': your best' : `; your best is ${best}`}.`); }
    else said(`Struck the butt at ${d} m. The next stands at ${far[n]} m.`);
  } else { marks.push(x); const off = Math.round(Math.abs(x - d)); said(x < d ? `Fell ${off} m short.` : `Flew ${off} m over.`); }
  tell();
}
tell(); resize(); said('Five butts to knock down. Set the weight and the pin, then loose. A heavier weight throws harder; the pin decides whether the shot goes out flat or high.'); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const t = cock(60), e0 = energy(t); for (let i = 0; i < 1200; i++) step(t, .0005, 0); console.assert(Math.abs(energy(t) - e0) / e0 < .002 && t.th < cock(60).th && !t.loose, 'while the sling holds, weight, arm and shot between them neither gain nor lose energy');
  const flat = shoot(55, 8 * Math.PI / 180), mid = shoot(55, 28 * Math.PI / 180), high = shoot(55, 50 * Math.PI / 180); console.assert(flat.angle < mid.angle && mid.angle < high.angle && mid.range > flat.range && mid.range > high.range && Math.abs(flat.speed - high.speed) < 8, 'the pin sets the angle of the throw and hardly its speed: flat, then far, then high');
  console.assert(shoot(30, .5).range < shoot(55, .5).range && shoot(55, .5).range < shoot(80, .5).range && shoot(80, .5).range > 220 && shoot(30, .35).range < 110, 'a heavier weight throws further, and the range of weights covers the field');
  console.assert(strikes([100, 3], 100) && strikes([97.5, .1], 100) && !strikes([100, 5], 100) && !strikes([104, 1], 100), 'a shot strikes the butt on its face or its top, not over it or beside it');
  for (let k = 1; k < 40; k++) { const b = butts(k); console.assert(b.length === TARGETS && b[0] <= 105 && b.every((d, i) => d >= 50 && d <= 215 && (!i || Math.abs(d - b[i - 1]) >= 30)), 'five butts on the field, the first a near one, each well away from the last'); }
  console.log('TREBUCHET SELFTEST DONE', $('readout').textContent);
}
window.trebuchet = { cock, step, shoot, energy, strikes, butts, get s() { return s; }, get state() { return state; }, get n() { return n; }, get far() { return far; }, get shots() { return shots; } };
