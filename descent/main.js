// Descent: three beads slide down three wires from the same peg to the same peg, with nothing but gravity. One wire is straight, the shortest way.
// One is a cycloid, which is the fastest way there is. The third is yours to bend. The quickest wire falls steeply first and spends its speed
// crossing; dip too deep and the climb out costs more than the fall gave. Plain 2D canvas, no libraries. Lengths in metres, y downward.

export const G = 9.81, L = 2, H = .5, N = 240;                               // the pegs are 2 m apart and the far one 0.5 m lower
// How long a bead takes to reach each point of a wire, starting at rest at the first: between neighbours it travels at the mean of its speeds,
// and its speed anywhere is what falling that far gives it.
export function clock(wire) {
  const T = [0]; for (let i = 1; i < wire.length; i++) { const ds = Math.hypot(wire[i][0] - wire[i - 1][0], wire[i][1] - wire[i - 1][1]), v = (Math.sqrt(2 * G * Math.max(0, wire[i][1])) + Math.sqrt(2 * G * Math.max(0, wire[i - 1][1]))) / 2; T.push(T[i - 1] + ds / v); }
  return T;
}
export const length = wire => wire.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - wire[i - 1][0], p[1] - wire[i - 1][1]) : 0), 0);
// The straight wire, the cycloid through both pegs (the curve a point on a rolling wheel's rim draws, hung upside down), and a wire that sags
// by `dip` metres below the straight one, sagging most at the fraction `low` of the way across.
export const straight = () => Array.from({ length: N + 1 }, (_, i) => [L * i / N, H * i / N]);
export function cycloid() {
  let a = .01, b = 2 * Math.PI - .01; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if ((m - Math.sin(m)) / (1 - Math.cos(m)) < L / H) a = m; else b = m; }
  const r = H / (1 - Math.cos(a)); return Object.assign(Array.from({ length: N + 1 }, (_, i) => { const t = a * i / N; return [r * (t - Math.sin(t)), r * (1 - Math.cos(t))]; }), { time: a * Math.sqrt(r / G) });
}
export const bent = (dip, low) => { const k = Math.log(.5) / Math.log(low); return Array.from({ length: N + 1 }, (_, i) => { const u = (i / N) ** 2; return [L * u, H * u + dip * Math.sin(Math.PI * u ** k)]; }); };      // points crowd near the top, where the bead is slow
// Where a bead is on its wire at a time.
export function where(wire, T, t) { if (t >= T[N]) return wire[N]; let i = 1; while (T[i] < t) i++; const f = (t - T[i - 1]) / (T[i] - T[i - 1]); return [wire[i - 1][0] + (wire[i][0] - wire[i - 1][0]) * f, wire[i - 1][1] + (wire[i][1] - wire[i - 1][1]) * f]; }

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), SLOW = 4, DEEP = .65, q = new URLSearchParams(location.search);
const LINE = straight(), FAST = cycloid(), TL = clock(LINE), TF = clock(FAST);
let dip = Math.max(0, Math.min(DEEP, +(q.get('dip') ?? .12))), low = Math.max(.2, Math.min(.9, +q.get('low') || .5)), mine = bent(dip, low), TM = clock(mine);
let t = q.has('at') ? +q.get('at') : -1, going = false, away = false, drag = false, shown = '', spoken = '', geo = {};      // t < 0: the beads wait at the top peg

// Nothing is told before the beads are let go: each time is filled in as its bead lands, and the verdict follows the last.
function tell() {
  const ts = TL[N], tf = TF[N], tm = TM[N], done = t >= Math.max(ts, tf, tm), time = T => (t >= T ? `${T.toFixed(3)} s` : '\u2014');
  const text = `<span>straight ${time(ts)}</span> <span>yours ${time(tm)}</span> <span>the fastest there is ${time(tf)}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('dipv').textContent = `${Math.round(dip * 100)} cm`; $('dip').value = dip; $('dip').setAttribute('aria-valuetext', `sags ${Math.round(dip * 100)} centimetres below the straight wire`);
  $('lowv').textContent = `${Math.round(low * 100)}% across`; $('low').value = low; $('low').setAttribute('aria-valuetext', `sags most ${Math.round(low * 100)} percent of the way across`);
  $('go').textContent = going ? 'Catch them' : 'Let go';
  const more = Math.round((length(mine) - length(LINE)) * 100);
  const line = going ? 'Falling, shown at a quarter of the speed.'
    : t < 0 ? (dip < .005 ? 'Your wire is the straight one. Drag its ring down to bend it, then let go.' : 'Drag the ring to bend your wire, then let go.')
      : !done ? 'Caught. Let go again to see them land.'
        : dip < .005 ? 'Yours is the straight wire: the shortest way, and well beaten. Bend it and try again.'
          : tm / tf < 1.01 ? 'Within a hundredth of the fastest there is: a cycloid, the path of a point on a rolling wheel\'s rim.'
            : tm >= ts ? 'Yours lost to the straight wire: it stays high too long and falls late. Sag sooner.'
              : dip > .05 && tm > clock(bent(dip - .03, low))[N] ? 'Quicker than the straight wire, but past its best: a little less sag here would be quicker still.'
                : `${more} cm longer than the straight wire and ${Math.round((1 - tm / ts) * 100)}% quicker. The fastest is ${Math.round((1 - tf / tm) * 100)}% quicker again${low > .45 ? ': fall sooner' : ''}.`;
  if (line !== spoken) $('said').textContent = spoken = line;
  canvas.setAttribute('aria-label', `Three wires run from a peg at the top left to a lower peg ${L} metres to the right: a straight one, a cycloid that dips below the far peg, and yours, sagging ${Math.round(dip * 100)} centimetres, most at ${Math.round(low * 100)} percent of the way across. ${done ? `A bead took ${ts.toFixed(3)} seconds down the straight wire, ${tm.toFixed(3)} down yours and ${tf.toFixed(3)} down the cycloid.` : 'A bead waits on each.'}`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const deep = H + DEEP + .05, k = Math.min((right - left - 60) / L, (bottom - top - 50) / deep);
  geo = { k, x0: (left + right) / 2 - L * k / 2, y0: (top + bottom) / 2 - deep * k / 2 + 16 }; draw();
}
const handle = () => [L * low, H * low + dip];      // where the wire sags most: the place to take hold of it
function draw() {
  const { k, x0, y0 } = geo; if (!k) return; const X = p => x0 + p[0] * k, Y = p => y0 + p[1] * k;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  for (const wire of [LINE, FAST, mine]) { ctx.beginPath(); wire.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p)))); ctx.stroke(); }
  for (const p of [[0, 0], [L, H]]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(X(p), Y(p), 6, 0, 7); ctx.fill(); }      // the two pegs
  const h = handle(); ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(h), Y(h), 9, 0, 7); ctx.fill(); ctx.stroke();      // the hold on your wire: a ring
  const at = Math.max(0, t), order = [TL[N], TF[N], TM[N]].sort((a, b) => a - b);
  for (const [w, T, c] of [[LINE, TL, INK], [FAST, TF, INK], [mine, TM, PIECE]]) {      // beads ride on top of their wires; yours is the playing piece
    const home = at >= T[N], p = where(w, T, at), x = home ? X(p) + 18 + 20 * (2 - order.indexOf(T[N])) : X(p);      // landed beads stand in a row past the far peg, the first furthest along
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, Y(p) - 9, 8, 0, 7); ctx.fill(); ctx.stroke();
  }
  const pin = (id, p, dx, dy) => { $(id).style.left = `${X(p) + dx}px`; $(id).style.top = `${Y(p) + dy}px`; };
  const under = (FAST.find(p => p[0] >= h[0])[1] - h[1]) * k, clear = under > 46 || under < -34;      // the name keeps off the other wires: below the ring where there is room, else above it, or above the straight wire
  pin('pinLine', LINE[Math.round(N * .86)], 12, -44); pin('pinFast', FAST[Math.round(N * .62)], 0, 14); pin('pinMine', h, 0, clear ? 16 : dip * k > 56 ? -40 : -dip * k - 36);
}
function bend() { mine = bent(dip, low); TM = clock(mine); t = -1; going = false; tell(); draw(); }

// ---------- hands ----------
const near = e => { const h = handle(); return Math.hypot(e.clientX - (geo.x0 + h[0] * geo.k), e.clientY - (geo.y0 + h[1] * geo.k)) < 44; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0 || !near(e)) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = true; });
canvas.addEventListener('pointermove', e => {
  canvas.style.cursor = drag ? 'grabbing' : near(e) ? 'grab' : ''; if (!drag || !e.isPrimary) return;
  low = Math.round(Math.max(.2, Math.min(.9, (e.clientX - geo.x0) / geo.k / L)) * 100) / 100; dip = Math.round(Math.max(0, Math.min(DEEP, (e.clientY - geo.y0) / geo.k - H * low)) * 100) / 100; bend();
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = false; });
$('rail').addEventListener('input', e => { if (e.target.id === 'dip') dip = +e.target.value; else if (e.target.id === 'low') low = +e.target.value; else return; bend(); });
$('go').addEventListener('click', () => {
  if (going) { going = false; } else if (still.matches) { t = Math.max(TL[N], TF[N], TM[N]); } else { t = 0; going = true; last = performance.now(); }      // where less motion is asked for: the beads are shown landed, in their order
  tell(); draw();
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  t += dt / SLOW; if (t >= Math.max(TL[N], TF[N], TM[N])) going = false; tell(); draw();      // shown four times slower than it falls
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const S = Math.hypot(L, H), ts = S * Math.sqrt(2 / (G * H));
  console.assert(Math.abs(TL[N] / ts - 1) < .005 && Math.abs(TF[N] / FAST.time - 1) < .005, 'the straight wire and the cycloid take the times their formulas give');
  console.assert(Math.abs(FAST[N][0] - L) < 1e-6 && Math.abs(FAST[N][1] - H) < 1e-6 && Math.max(...FAST.map(p => p[1])) > H, 'the cycloid joins the pegs, and dips below the far one on the way');
  let best = Infinity, beats = 0, loses = 0; for (let d = 0; d <= DEEP + 1e-9; d += .05) for (let w = .2; w <= .9 + 1e-9; w += .05) { const tm = clock(bent(d, w))[N]; best = Math.min(best, tm); if (tm < TL[N] * .98) beats++; if (tm > TL[N]) loses++; }
  console.assert(best > TF[N] * .999 && best < TF[N] * 1.03 && beats > 20 && loses > 0 && clock(bent(.65, .2))[N] > clock(bent(.5, .2))[N], 'no bend beats the cycloid, the best comes close, many beat the straight wire, a late deep one loses to it, and deeper is not always faster');
  const p = where(LINE, TL, TL[N] / 2); console.assert(Math.abs(p[0] / L - .25) < .01 && where(LINE, TL, 99) === LINE[N], 'half way through its time a bead on the straight wire has gone a quarter of the way');
  console.log('DESCENT SELFTEST DONE', $('readout').textContent, 'best bend', (best / TF[N]).toFixed(3), beats, loses);
}
window.descent = { clock, length, straight, cycloid, bent, where };
