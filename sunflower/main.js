// Sunflower: a seed head grows from the middle, each new seed set a fixed part of a turn round from the last and pushed out as the head fills.
// That one angle decides everything. At a simple fraction of a turn the seeds line up in spokes with bare ground between; at the golden angle,
// 137.5 degrees, no seed ever falls behind another and the head packs as closely as it can. Two heads side by side: the golden one, and yours.
// Plain 2D canvas, no libraries.

export const GOLD = 360 * (1 - 2 / (1 + Math.sqrt(5)));                      // 137.5077...: a turn cut in the golden ratio
// Where seed number i sits (i from 1), for an angle in degrees: its distance out grows as the square root, so every seed has the same room.
export const seed = (i, angle) => { const r = Math.sqrt(i), a = i * angle * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
// The simple fractions of a turn that an angle comes close to, best first found: their lower numbers are the spokes or spirals that can be counted.
export function fractions(angle, most = 60) {
  let x = (angle % 360) / 360, out = [], h0 = 0, h1 = 1, k0 = 1, k1 = 0;
  for (let n = 0; n < 12; n++) { const a = Math.floor(x + 1e-9), h = a * h1 + h0, k = a * k1 + k0; if (k > most) break; if (k > 1) out.push([h, k]); h0 = h1; h1 = h; k0 = k1; k1 = k; const f = x - a; if (f < 1e-7) break; x = 1 / f; }
  return out;
}
// The closest any two of the first n seeds come, in seeds' own widths (a seed is 1.2 wide on this scale): under 1 and they overlap.
export function closest(n, angle) {
  const p = Array.from({ length: n }, (_, i) => seed(i + 1, angle)); let best = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = p[i][0] - p[j][0], dy = p[i][1] - p[j][1], d = dx * dx + dy * dy; if (d < best) best = d; }
  return Math.sqrt(best) / 1.2;
}

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), MOST = 600, q = new URLSearchParams(location.search);
let angle = Math.max(120, Math.min(150, +q.get('angle') || 135)), n = Math.max(1, Math.min(MOST, Math.round(+q.get('seeds')) || 400)), going = false, away = false, owed = 0, shown = '', spoken = '', geo = {};

const nth = k => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;
const golden = [];      // the golden head's closest pair, kept for each count once found
function tell() {
  const fr = fractions(angle), reach = 2.4 * Math.sqrt(n), exact = fr.find(([h, k]) => k <= reach && Math.abs(angle / 360 - h / k) < 1e-6), near = !exact && fr.find(([h, k]) => k <= 21 && Math.abs(angle / 360 - h / k) * k * Math.sqrt(n) < .35), gold = Math.abs(angle - GOLD) < .02;
  const mine = closest(n, angle), best = golden[n] ??= closest(n, GOLD);
  const text = n < 2 ? '<span>1 seed</span> <span>add more to see how they pack</span>' : `<span>${n} seeds</span> <span>closest two, centre to centre: yours ${mine.toFixed(2)} of a seed's width</span> <span>golden ${best.toFixed(2)}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('anglev').textContent = `${angle.toFixed(2)}°`; $('angle').value = angle; $('angle').setAttribute('aria-valuetext', `${angle.toFixed(2)} degrees${exact ? `, exactly ${exact[0]}/${exact[1]} of a turn` : gold ? ', the golden angle' : ''}`);
  $('seedsv').textContent = n; $('seeds').value = n; $('seeds').setAttribute('aria-valuetext', `${n} ${n === 1 ? 'seed' : 'seeds'}`);
  $('go').textContent = going ? 'Hold' : n >= MOST ? 'Grow again' : 'Grow';
  const line = gold ? 'Yours is the golden angle too. No simple fraction of a turn comes near it, so no seed ever falls behind another, and the two heads are alike.'
    : exact ? `Exactly ${exact[0]}/${exact[1]} of a turn: every ${nth(exact[1])} seed lands on the same ray. ${exact[1]} spokes of seeds piled on one another, and bare ground between.`
      : near ? `Close to ${near[0]}/${near[1]} of a turn, so ${near[1]} arms show, curling a little because it is not quite exact. Count them; then try the golden angle.`
        : mine < .9 * best ? 'No simple fraction is very near, and the head fills fairly evenly: but look how close its closest seeds come, beside the golden head\'s.'
          : 'No simple fraction is near at this many seeds, and the head packs almost as well as the golden one. Add seeds and see whether it lasts.';
  if (line !== spoken) $('said').textContent = spoken = line;
  $('pinMine').textContent = `yours, ${angle.toFixed(2)}°`;
  canvas.setAttribute('aria-label', `Two seed heads of ${n} ${n === 1 ? 'seed' : 'seeds'} each. On the left, every seed is ${GOLD.toFixed(1)} degrees round from the last, and the head is evenly packed. On the right, every seed is ${angle.toFixed(2)} degrees round from the last${exact ? `, and they lie in ${exact[1]} straight spokes` : near ? `, and they fall into ${near[1]} curling arms` : ', and the head fills fairly evenly'}.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top - 26, tall = W < H * 1.3, R = tall ? Math.min(W / 2 - 4, H / 4 - 16) : Math.min(H / 2 - 4, W / 4 - 12);
  geo = tall ? { R, a: [left + W / 2, top + 26 + R], b: [left + W / 2, top + 26 + 3 * R + 34] } : { R, a: [left + W / 4, top + 26 + H / 2], b: [left + 3 * W / 4, top + 26 + H / 2] };
  for (const [id, c] of [['pinGold', geo.a], ['pinMine', geo.b]]) { $(id).style.left = `${c[0]}px`; $(id).style.top = `${c[1] - R - 6}px`; }
  draw();
}
function draw() {
  const { R, a, b } = geo; if (!R) return; const k = R / (Math.sqrt(MOST) + .8);      // both heads at the scale that holds the fullest head, so they grow outward as seeds are added
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = INK;
  for (const [c, ang] of [[a, GOLD], [b, angle]]) { ctx.beginPath(); for (let i = 1; i <= n; i++) { const p = seed(i, ang), x = c[0] + p[0] * k, y = c[1] + p[1] * k; ctx.moveTo(x + .6 * k, y); ctx.arc(x, y, .6 * k, 0, 7); } ctx.fill(); }
}

// ---------- hands ----------
$('rail').addEventListener('input', e => { if (e.target.id === 'angle') angle = +e.target.value; else if (e.target.id === 'seeds') { n = +e.target.value; going = false; } else return; tell(); draw(); });
$('rail').addEventListener('click', e => { const b = e.target.closest('[data-angle]'); if (!b) return; angle = b.dataset.angle === 'gold' ? GOLD : +b.dataset.angle; tell(); draw(); });
$('go').addEventListener('click', () => { const again = n >= MOST && !going; if (again) n = 1; going = !going && n < MOST; if (still.matches) { if (going || again) n = MOST; going = false; } tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  owed += dt * (n < 20 ? 6 : 60); if (owed < 1) return; n = Math.min(MOST, n + Math.floor(owed)); owed %= 1; if (n >= MOST) going = false; tell(); draw();      // a seed at a time to begin with, then faster
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(Math.abs(GOLD - 137.5078) < 1e-4 && fractions(GOLD).map(f => f[1]).join() === '2,3,5,8,13,21,34,55', 'the golden angle comes close to simple fractions only at the Fibonacci numbers, and to none of them closely');
  console.assert(fractions(135).pop().join('/') === '3/8' && fractions(120).pop().join('/') === '1/3' && fractions(144).pop().join('/') === '2/5', 'an exact fraction of a turn is found exactly');
  const p8 = seed(8, 135), p16 = seed(16, 135); console.assert(Math.abs(Math.atan2(p8[1], p8[0]) - Math.atan2(p16[1], p16[0])) < 1e-9 && Math.abs(Math.hypot(...seed(49, 77)) - 7) < 1e-12, 'at three eighths of a turn every eighth seed lies on one ray; a seed\'s distance out is the square root of its number');
  console.assert(closest(300, GOLD) > 1.2 && closest(300, 135) < .6 && fractions(138).some(f => f[1] === 13) && closest(300, 137.5) > closest(300, 135), 'the golden head keeps its seeds apart; at a simple fraction they pile on one another');
  console.assert([2, 3, 8, 11, 12, 13, 21, 22, 23].map(nth).join() === '2nd,3rd,8th,11th,12th,13th,21st,22nd,23rd', 'ordinals read as they are said');
  console.log('SUNFLOWER SELFTEST DONE', $('readout').textContent);
}
window.sunflower = { GOLD, seed, fractions, closest };
