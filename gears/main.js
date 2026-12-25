// Gears: one pair of toothed wheels, a marked tooth on each, and a count of the teeth that pass before the marked two meet again.
// The ratio of a pair is a fraction; reduced to its lowest terms it says how many turns of each bring the same two teeth back together.
// Plain 2D canvas, no libraries.

export const gcd = (a, b) => b ? gcd(b, a % b) : a;
// Everything a pair's tooth counts settle: the ratio in lowest terms, and how often the marked teeth meet.
export function pair(a, b) {
  const g = gcd(a, b);
  return { g, turnsA: b / g, turnsB: a / g, teeth: a * b / g, hunting: g === 1 };      // turnsA turns of the driver and turnsB of the driven wheel pass `teeth` teeth through the mesh and bring the marked pair back
}
// Where the driven wheel stands when the driver has turned `th`: it turns the other way, slower or faster as the counts are, and is set half a tooth round so that tooth meets gap.
export const driven = (a, b, th) => Math.PI - Math.PI / b - th * a / b;
// The outline of a wheel of n teeth about its centre, as [radius, angle] corners, for a tooth size (module) m.
export function outline(n, m) {
  const p = 2 * Math.PI / n, r = n * m / 2, root = r - 1.15 * m, tip = r + .9 * m, out = [];
  for (let k = 0; k < n; k++) out.push([root, k * p - .27 * p], [tip, k * p - .12 * p], [tip, k * p + .12 * p], [root, k * p + .27 * p]);
  return out;
}

const $ = id => document.getElementById(id), canvas = $('bench'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
let A = 24, B = 40, th = 0, going = false, away = false, shown = '', spoken = '', drag = null, geo = {};      // th: how far the driver has turned since the marked teeth last stood together

const passed = () => Math.round(th / (2 * Math.PI) * A);                   // teeth through the mesh since then
const still = matchMedia('(prefers-reduced-motion: reduce)');
let pace = 6, touched = false, owed = 0;
function tell(speak = true) {
  const p = pair(A, B), n = ((passed() % p.teeth) + p.teeth) % p.teeth;
  const text = `<span>${A} : ${B}${p.g > 1 ? ` = ${A / p.g} : ${B / p.g}` : ''}</span> <span>${n} of ${p.teeth} teeth</span> <span>${p.turnsA} ${p.turnsA === 1 ? 'turn' : 'turns'} to ${p.turnsB}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('av').textContent = A + ' teeth'; $('a').setAttribute('aria-valuetext', `${A} teeth on the driver`); $('bv').textContent = B + ' teeth'; $('b').setAttribute('aria-valuetext', `${B} teeth on the driven wheel`);
  $('go').textContent = going ? 'Hold' : 'Turn';
  const line = going ? `Turning: ${p.teeth - n} teeth to go before the marked two meet, about ${Math.ceil((p.teeth - n) / pace)} s at this pace.`
    : n === 0 && passed() !== 0 ? `The marked teeth are together again after ${p.teeth} teeth: ${p.turnsA} ${p.turnsA === 1 ? 'turn' : 'turns'} of the ${A} and ${p.turnsB} of the ${B}.`
      : A === B ? 'Equal wheels, one to one: each tooth meets the same single tooth, turn after turn.'
        : p.hunting ? `No shared factor: every tooth of one meets every tooth of the other before the marked two meet again. Millwrights call it a hunting tooth.`
          : `Both are ${p.g} times something, so the ratio is ${A / p.g} to ${B / p.g}. A driver tooth only ever meets ${B / p.g} of the driven wheel's teeth, and a driven tooth ${A / p.g} of the driver's.`;
  const hint = touched || going ? '' : ' Press Turn, or drag a wheel round.';
  if (speak && line + hint !== spoken) $('said').textContent = spoken = line + hint;
  canvas.setAttribute('aria-label', `Two toothed wheels in mesh: a driver of ${A} teeth and a driven wheel of ${B}, one tooth on each marked. ${n} of ${p.teeth} teeth have gone through since the marked two were together. Arrow keys turn the driver a tooth at a time.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 14, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 44, left = 14, right = (side ? rail.left : innerWidth) - 14;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  geo = { left, right, top, bottom }; fit(); draw();
}
// The tooth size that lets both wheels fill the band, side by side or, in a tall window, one above the other.
function fit() {
  const { left, right, top, bottom } = geo, W = right - left, H = bottom - top, size = (long, across) => Math.min(long / (A + B + 4), across / (Math.max(A, B) + 4)), tall = size(H, W) > size(W, H) * 1.05, long = tall ? H : W, across = tall ? W : H;
  const m = size(long, across), rA = A * m / 2, rB = B * m / 2, mid = (long - (A + B) * m) / 2 + A * m;      // the mesh point along the long way
  geo.m = m; geo.tall = tall; geo.mesh = tall ? [left + W / 2, top + mid] : [left + mid, top + H / 2];
  geo.ca = tall ? [geo.mesh[0], geo.mesh[1] - rA] : [geo.mesh[0] - rA, geo.mesh[1]]; geo.cb = tall ? [geo.mesh[0], geo.mesh[1] + rB] : [geo.mesh[0] + rB, geo.mesh[1]];
}
function wheel([cx, cy], n, turn) {
  const pts = outline(n, geo.m), spin = turn + (geo.tall ? Math.PI / 2 : 0), at = ([r, a]) => [cx + r * Math.cos(a + spin), cy + r * Math.sin(a + spin)];
  ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = at(p); ctx[i ? 'lineTo' : 'moveTo'](x, y); }); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); pts.slice(0, 4).forEach((p, i) => { const [x, y] = at(p); ctx[i ? 'lineTo' : 'moveTo'](x, y); }); const r0 = pts[0][0] - geo.m * 1.2; [pts[3][1], pts[0][1]].forEach(a => { const [x, y] = at([r0, a]); ctx.lineTo(x, y); }); ctx.closePath(); ctx.fill();      // the marked tooth, filled down into the rim
  const hub = Math.max(5, Math.min(n * geo.m * .12, 16)); ctx.beginPath(); ctx.arc(cx, cy, hub, 0, 7); ctx.stroke();
  ctx.beginPath(); for (let k = 0; k < (n < 14 ? 3 : 4); k++) { const a = spin + k * 2 * Math.PI / (n < 14 ? 3 : 4) + .4, r1 = pts[0][0] - geo.m * 1.2; ctx.moveTo(cx + hub * Math.cos(a), cy + hub * Math.sin(a)); ctx.lineTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); } ctx.stroke();      // spokes, so the turning shows
  ctx.beginPath(); ctx.arc(cx, cy, pts[0][0] - geo.m * 1.2, 0, 7); ctx.stroke();
  // the marked tooth is also pointed at from inside the rim by a filled dot, which stays the same size however small the teeth
  const rr = pts[0][0] - geo.m * 1.2 - 9; ctx.beginPath(); ctx.arc(cx + rr * Math.cos(spin), cy + rr * Math.sin(spin), 5, 0, 7); ctx.fill();
}
function draw() {
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  wheel(geo.ca, A, th); wheel(geo.cb, B, driven(A, B, th));
  const p = pair(A, B), n = ((passed() % p.teeth) + p.teeth) % p.teeth;
  const put = (id, c, text) => { const el = $(id); el.textContent = text; const half = geo.tall ? 0 : el.offsetWidth / 2 + 4; el.style.left = (geo.tall ? c[0] : Math.max(geo.left + half, Math.min(geo.right - half, c[0]))) + 'px'; el.style.top = c[1] + (geo.tall ? 0 : Math.max(A, B) * geo.m / 2 + 18) + 'px'; };
  put('pinA', geo.tall ? [geo.left + 6, geo.ca[1]] : geo.ca, `driver: turn ${Math.floor(n / A) + 1} of ${p.turnsA}`); put('pinB', geo.tall ? [geo.left + 6, geo.cb[1]] : geo.cb, `driven: turn ${Math.floor(n / B) + 1} of ${p.turnsB}`);
  document.body.classList.toggle('tall', !!geo.tall);
}

// ---------- hands ----------
const turnBy = d => { th += d; tell(!going && !drag); draw(); };
const step = by => { touched = true; going = false; th = (Math.round(th / (2 * Math.PI / A)) + by) * (2 * Math.PI / A); tell(); draw(); };
$('go').addEventListener('click', () => { touched = true; going = !going; owed = 0; tell(); });
$('tooth').addEventListener('click', () => step(1));
canvas.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!by || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); step(by); });
$('rail').addEventListener('input', e => { if (e.target.id === 'a') A = +e.target.value; if (e.target.id === 'b') B = +e.target.value; th = 0; fit(); tell(false); draw(); });      // new wheels go on with their marked teeth together
$('rail').addEventListener('change', e => { if (e.target.name === 'pace') pace = +e.target.value; tell(); });
$('rail').addEventListener('submit', e => e.preventDefault());
const angleAt = e => Math.atan2(e.clientY - geo.ca[1], e.clientX - geo.ca[0]);
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; const onA = Math.hypot(e.clientX - geo.ca[0], e.clientY - geo.ca[1]) < A * geo.m / 2 + 14, onB = Math.hypot(e.clientX - geo.cb[0], e.clientY - geo.cb[1]) < B * geo.m / 2 + 14; if (!onA && !onB) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still turns */ } going = false; touched = true; drag = onA ? { on: 'a', at: angleAt(e) } : { on: 'b', at: Math.atan2(e.clientY - geo.cb[1], e.clientX - geo.cb[0]) }; });
canvas.addEventListener('pointermove', e => {
  if (!drag || !e.isPrimary) return;
  const now = drag.on === 'a' ? angleAt(e) : Math.atan2(e.clientY - geo.cb[1], e.clientX - geo.cb[0]); let d = now - drag.at; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; drag.at = now;
  turnBy(drag.on === 'a' ? d : -d * B / A);                                // turning the driven wheel by hand turns the driver the other way
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { if (drag) { drag = null; tell(); } });
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away || !going) return;
  // on at the chosen pace until the driver has made the turns that bring the marked teeth together, and there it stops of itself
  const round = pair(A, B).turnsA * 2 * Math.PI, goal = (Math.floor(th / round + 1e-9) + 1) * round, tooth = 2 * Math.PI / A;
  if (still.matches) { owed += dt * pace; const whole = Math.floor(owed); if (!whole) return; owed -= whole; th += whole * tooth; } else th += dt * pace * tooth;
  if (th >= goal - 1e-9) { th = goal; going = false; tell(); draw(); return; }
  tell(false); draw();
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(gcd(24, 40) === 8 && gcd(13, 40) === 1 && gcd(40, 40) === 40, 'the greatest common factor is found');
  const p = pair(24, 40), q = pair(13, 40); console.assert(p.turnsA === 5 && p.turnsB === 3 && p.teeth === 120 && !p.hunting && q.hunting && q.teeth === 520 && q.turnsA === 40 && q.turnsB === 13, '24 and 40 come round after five turns to three; 13 and 40 hunt through every pairing');
  for (const [a, b] of [[24, 40], [13, 40], [8, 60], [30, 30]]) { const r = pair(a, b), th1 = r.turnsA * 2 * Math.PI, d0 = driven(a, b, 0), d1 = driven(a, b, th1); console.assert(Math.abs((d0 - d1) / (2 * Math.PI) - r.turnsB) < 1e-9, `${a} and ${b}: the driven wheel has made a whole number of turns when the driver has`); }
  const gapAt = (b, psi) => { const pb = 2 * Math.PI / b, off = ((Math.PI - psi) % pb + pb) % pb; return Math.abs(off - pb / 2) < 1e-9; };
  console.assert(gapAt(40, driven(24, 40, 0)) && gapAt(40, driven(24, 40, 2 * Math.PI / 24)) && gapAt(13, driven(9, 13, 5 * 2 * Math.PI / 9)), 'whenever a driver tooth points at the mesh, the driven wheel offers it a gap');
  console.assert(outline(12, 1).length === 48 && outline(12, 1)[1][0] > 6 && outline(12, 1)[0][0] < 6, 'a wheel of twelve teeth has twelve teeth, standing either side of its pitch circle');
  console.log('GEARS SELFTEST DONE', $('readout').textContent);
}
window.gears = { gcd, pair, driven, outline, get th() { return th; }, get A() { return A; }, get B() { return B; }, turnBy };
