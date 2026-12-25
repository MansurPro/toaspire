// Cup: look down into a teacup in the sun and there is a bright curve on the tea, pinched to a point. It is drawn by nothing but straight rays,
// each bounced once off the inside of the cup; where many of them crowd together the tea is bright. Add the rays one at a time and the curve arrives.
// Plain 2D canvas, no libraries. The cup's rim is the circle of radius 1 about (0, 0).

// The bounce of one ray that strikes the rim at angle a. With the sun, every ray travels the same way (towards +x). With a lamp, it starts from the lamp.
// Returns where it strikes and where the bounced ray next meets the rim, or nothing if it would have to strike from outside.
export function bounce(a, lamp) {
  const p = [Math.cos(a), Math.sin(a)], d = lamp ? [p[0] - lamp[0], p[1] - lamp[1]] : [1, 0], len = Math.hypot(d[0], d[1]);
  if (len < 1e-9) return null; d[0] /= len; d[1] /= len;
  const dn = d[0] * p[0] + d[1] * p[1]; if (dn <= 1e-9) return null;      // it must be travelling outward when it meets the wall
  const r = [d[0] - 2 * dn * p[0], d[1] - 2 * dn * p[1]], t = -2 * (p[0] * r[0] + p[1] * r[1]);
  return { from: p, to: [p[0] + t * r[0], p[1] + t * r[1]] };
}
// The angles at which the first n rays strike. Rays are dealt in a fixed order that keeps filling the widest gaps, so adding one never moves the others:
// for sunlight they are spread evenly across the beam, for a lamp evenly round the part of the wall its light can reach from inside.
export function strikes(n, lamp) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = ((i + .5) * .6180339887) % 1;
    if (!lamp) out.push(Math.asin((2 * u - 1) * .985));
    else { const D = Math.hypot(lamp[0], lamp[1]), dark = Math.acos(Math.min(1, 1 / D)) + .02; out.push(Math.atan2(lamp[1], lamp[0]) + dark + u * (2 * Math.PI - 2 * dark)); }
  }
  return out;
}
// What the bright curve is called.
export const curve = lamp => (!lamp ? 'a nephroid' : Math.abs(Math.hypot(lamp[0], lamp[1]) - 1) < .02 ? 'a cardioid' : 'somewhere between a cardioid and a nephroid');

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), MOST = 160;
let light = 'sun', dist = 1, swing = Math.PI, n = 1, going = false, away = false, drag = false, touched = false, owed = 0, shown = '', spoken = '', geo = {};

{ const q = new URLSearchParams(location.search); n = Math.max(1, Math.min(MOST, Math.round(+q.get('rays')) || 1)); if (q.get('light') === 'lamp') light = 'lamp'; }      // a link may open the cup with its rays already laid
// The lamp never leaves the wall: its distance is held to what the wall has room for on its bearing.
const room = () => { const c = Math.abs(Math.cos(swing)), sn = Math.sin(swing), { hw = 9, up = 9, down = 9 } = geo; return Math.max(1, Math.min(hw / (c || 1e-9), (sn < 0 ? up : down) / (Math.abs(sn) || 1e-9)) - .12); };
const lamp = () => { if (light === 'sun') return null; const d = Math.min(dist, room()); return [d * Math.cos(swing), d * Math.sin(swing)]; };
function tell(line) {
  const eff = Math.round(Math.min(dist, room()) * 10) / 10;      // what is told is where the lamp really stands, held in by the wall's room
  const text = `<span>${light === 'sun' ? 'sunlight' : `a lamp ${eff === 1 ? 'on the rim' : `${eff.toFixed(1)} radii from the middle`}`}</span> <span>${n} ${n === 1 ? 'ray' : 'rays'}</span> <span>the bright curve is ${curve(lamp())}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('raysv').textContent = n; $('rays').value = n; $('rays').setAttribute('aria-valuetext', `${n} ${n === 1 ? 'ray' : 'rays'}`);
  $('distv').textContent = eff === 1 ? 'on the rim' : `${eff.toFixed(1)} radii`; $('dist').setAttribute('aria-valuetext', eff === 1 ? 'on the rim' : `${eff.toFixed(1)} radii from the middle`); $('dist').closest('label').hidden = light === 'sun';
  $('go').textContent = going ? 'Hold' : n >= MOST ? 'Again from one' : 'Add rays';
  const said = line ?? (n === 1 ? `One ray: ${light === 'sun' ? 'in over the near rim' : 'from the lamp, over the near rim'}, off the far wall, and across the tea. Add more.`
    : n < 12 ? 'Each ray is straight and bounces once. Nothing is drawn but rays; keep adding.'
      : n < 50 ? 'Where the bounced rays crowd, they begin to mark out a curve none of them follows.'
        : `The curve is ${curve(lamp())}: the edge the bounced rays crowd against.${light === 'sun' ? ' Its point lies half way from the middle of the cup to the wall.' : eff === 1 ? ' Its point is a third of the way from the middle to the far wall, and its round end touches the rim at the lamp.' : ''}${touched || light === 'sun' ? '' : ' Drag the lamp round, or use the left and right keys.'}`);
  if (said !== spoken) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A teacup seen from above, a ring with a handle, ${light === 'sun' ? 'with sunlight coming in level from the left' : `with a lamp ${eff === 1 ? 'on its rim' : 'beside it'}, ${Math.round(((swing * 180 / Math.PI) % 360 + 360) % 360)} degrees round from the right`}. ${n} straight ${n === 1 ? 'ray strikes' : 'rays strike'} the inside of the far wall and ${n === 1 ? 'is' : 'are'} bounced back across the cup${n >= 12 ? `; where they crowd they mark out ${curve(lamp())}` : ''}.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = Math.min((bottom - top - 16) / 2.35, (right - left) / 2 / 1.5), cy = (top + bottom) / 2 - .1 * k;      // room below the ring for the handle, and beside it for the light to come in
  geo = { cx: (left + right) / 2, cy, k, hw: (right - left) / 2 / k, up: (cy - top) / k, down: (bottom - cy) / k, left }; draw();
}
function draw() {
  const { cx, cy, k } = geo; if (!k) return; const X = p => cx + p[0] * k, Y = p => cy + p[1] * k, L = lamp();
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.lineWidth = 1; ctx.beginPath();                                       // the rays: hairlines, so a hundred and sixty of them can crowd and still be told apart; sunlight is shown from just outside the near rim
  for (const a of strikes(n, L)) { const b = bounce(a, L); if (!b) continue; const start = L || [-Math.sqrt(1 - b.from[1] ** 2) - .3, b.from[1]]; ctx.moveTo(X(start), Y(start)); ctx.lineTo(X(b.from), Y(b.from)); ctx.lineTo(X(b.to), Y(b.to)); }
  ctx.stroke();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, k, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, k + 7, 0, 7); ctx.stroke();      // the cup: its wall, ruled double
  ctx.beginPath(); ctx.moveTo(cx - .07 * k, cy + k + 7); ctx.lineTo(cx - .07 * k, cy + k + 7 + .2 * k); ctx.lineTo(cx + .07 * k, cy + k + 7 + .2 * k); ctx.lineTo(cx + .07 * k, cy + k + 7); ctx.stroke();      // and its handle, seen edge on from above: a stub towards us
  if (L) { ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(X(L), Y(L), 10, 0, 7); ctx.fill(); ctx.stroke(); }      // the playing piece: the lamp
  $('pinLight').style.left = `${L ? X(L) : Math.max(geo.left + 44, cx - 1.22 * k)}px`; $('pinLight').style.top = `${L ? Y(L) + 16 : cy + k * .72}px`; $('pinLight').textContent = L ? 'lamp' : 'sunlight';
}

// ---------- hands ----------
const grabbed = e => { const L = lamp(); return L && Math.hypot(e.clientX - (geo.cx + L[0] * geo.k), e.clientY - (geo.cy + L[1] * geo.k)) < 40; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0 || !grabbed(e)) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = true; });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = drag ? 'grabbing' : grabbed(e) ? 'grab' : ''; if (!drag || !e.isPrimary) return; touched = true; swing = Math.atan2(e.clientY - geo.cy, e.clientX - geo.cx); const d = Math.hypot(e.clientX - geo.cx, e.clientY - geo.cy) / geo.k; dist = d < 1.08 ? 1 : Math.round(Math.min(2.2, d) * 10) / 10; $('dist').value = dist; tell(); draw(); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = false; });
addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || light === 'sun' || e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); touched = true; swing += d * Math.PI / 36; tell(); draw(); });      // the left and right keys carry the lamp round the cup
$('go').addEventListener('click', () => { const again = n >= MOST && !going; if (again) n = 1; going = !going && n < MOST; if (still.matches) { if (going && !again) n = MOST; going = false; } tell(); draw(); });      // where less motion is asked for, the rays are all laid at once
$('rail').addEventListener('input', e => { if (e.target.id === 'rays') { n = +e.target.value; going = false; } else if (e.target.id === 'dist') { dist = +e.target.value; touched = true; } else return; tell(); draw(); });
$('rail').addEventListener('change', e => { if (e.target.name !== 'light') return; light = e.target.value; tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  owed += dt * (n < 12 ? 3 : 14); if (owed < 1) return; n = Math.min(MOST, n + Math.floor(owed)); owed %= 1; if (n >= MOST) going = false; tell(); draw();      // slowly at first, so each of the first few can be followed
}
document.querySelector(`input[name=light][value=${light}]`).checked = true; tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const on = p => Math.abs(Math.hypot(p[0], p[1]) - 1) < 1e-9, ang = p => Math.atan2(p[1], p[0]), same = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1e-9;
  for (const a of [.2, .9, -1.1]) { const b = bounce(a, null), c = bounce(a + Math.PI, [-1, 0]); console.assert(b && on(b.to) && same(ang(b.to), 3 * a + Math.PI), 'a ray of sunlight striking at an angle goes on to three times that angle and half a turn: the rule that draws the nephroid'); console.assert(c && on(c.to) && same(ang(c.to), 2 * (a + Math.PI) - Math.PI), 'from a lamp on the rim, each ray goes on by as much again: the rule that draws the cardioid'); }
  console.assert(bounce(Math.PI, null) === null && bounce(2, [1.5, 0]) !== null && bounce(.1, [1.5, 0]) === null, 'no ray strikes the wall from outside');
  const low = bounce(.05, null), cross = low.from[0] + (low.to[0] - low.from[0]) * (0 - low.from[1]) / (low.to[1] - low.from[1]); console.assert(Math.abs(cross - .5) < .01, 'a ray of sunlight near the middle line crosses it half way out: the nephroid\'s point');
  console.assert([null, [-1, 0], [1.7, .4], [0, 2.2]].every(L => [1, 2, 7, 160].every(m => strikes(m, L).filter(a => bounce(a, L)).length === m)) && strikes(8, null).slice(0, 7).join() === strikes(7, null).join() && Math.abs(strikes(1, null)[0]) > .2, 'every ray dealt is drawn, adding one moves none of the others, and the first is well off the middle line');
  console.assert(strikes(7, null).length === 7 && strikes(60, null).every(a => Math.abs(a) < Math.PI / 2) && curve(null) === 'a nephroid' && curve([-1, 0]) === 'a cardioid' && curve([1.6, 0]).startsWith('somewhere'), 'sunlight reaches the far half of the wall; the curve has its name');
  console.log('CUP SELFTEST DONE', $('readout').textContent);
}
window.cup = { bounce, strikes, curve };
