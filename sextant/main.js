// Sextant: a star sight at dusk. Polaris stands almost over the pole, so its height above the horizon is, near enough, the ship's latitude.
// The catch is the light: the star cannot be seen until the sky darkens, and by then the horizon is going. There are a few minutes with both.
// Plain 2D canvas, no libraries. Degrees; a minute of latitude is a sea mile.

export const STAR_AT = 10, FADE_FROM = 45, LOST = 78, OFF = .65;            // seconds of dusk: the star shows, the horizon begins to go, the horizon is lost; and how far Polaris stands from the pole, in degrees
// How plainly the star shows (0 to 1) and how much horizon is left (1 to 0) at second t of the dusk.
export const star = t => Math.max(0, Math.min(1, (t - STAR_AT) / 10));
export const horizon = t => t >= LOST ? 0 : Math.max(.08, Math.min(1, 1 - (t - FADE_FROM) / (LOST - FADE_FROM)));
// The height of Polaris from a latitude, given where it stands tonight above (+) or below (-) the pole; and back again.
export const height = (lat, corr) => lat + corr;
export const latitude = (reading, corr) => reading - corr;
export const miles = (a, b) => Math.abs(a - b) * 60;
// Degrees and minutes, as a navigator writes them.
export const dm = d => { const m = Math.round(Math.abs(d) * 60); return `${d < 0 ? '-' : ''}${Math.floor(m / 60)}° ${String(m % 60).padStart(2, '0')}′`; };
// An evening: where the ship is, where Polaris stands, and where dead reckoning puts the arm to begin with.
export function evening(seed) {
  const r = k => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const lat = Math.round((25 + r(1) * 37) * 60) / 60, corr = Math.round(OFF * Math.cos(r(2) * 2 * Math.PI) * 10) / 10;
  return { lat, corr, dr: Math.round((height(lat, corr) + (r(3) - .5) * 3) * 2) / 2 };
}

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), KEY = 'sextantBest', FIELD = 6;      // the telescope shows six degrees of sky
let seed = Math.floor(Math.random() * 9000) + 1, eve = evening(seed), t = 0, state = 'ready', away = false, shown = '', spoken = '', swell = 0, geo = {};
let best = null; try { best = JSON.parse(localStorage.getItem(KEY)); } catch { /* private window: no best kept */ }

const arm = () => +$('arm').value + +$('drum').value / 60;
// Where the star is against the horizon, in words; the field shows 3.75 degrees above the horizon and 2.25 below.
const off = () => height(eve.lat, eve.corr) - arm();
const where = () => star(t) === 0 ? 'the star does not show yet' : off() > 3.75 ? 'the star is above the field: raise the arm' : off() < -2.25 ? 'the star is below the field: lower the arm' : Math.abs(off()) < .012 ? 'the horizon cuts the star' : `the star is ${dm(Math.abs(off()))} ${off() > 0 ? 'above' : 'below'} the horizon`;
function tell(line) {
  const light = state === 'lost' ? 'horizon lost' : t < STAR_AT ? 'too light for the star' : t < FADE_FROM ? 'star and horizon both' : 'horizon going';
  const text = `<span>${light}</span> <span>arm at ${dm(arm())}</span> <span>${typeof best === 'number' ? `best ${best} ${best === 1 ? 'mile' : 'miles'}` : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('armv').textContent = `${(+$('arm').value).toFixed(1)}°`; $('arm').setAttribute('aria-valuetext', `${(+$('arm').value).toFixed(1)} degrees; ${where()}`);
  const fine = +$('drum').value; $('drumv').textContent = `${fine < 0 ? '−' : '+'}${Math.abs(fine)}′`; $('drum').setAttribute('aria-valuetext', `${fine < 0 ? 'minus' : 'plus'} ${Math.abs(fine)} minutes; ${where()}`);
  $('pinRead').textContent = dm(arm()); $('take').textContent = state === 'done' || state === 'lost' ? 'Another evening' : 'Take the sight';
  if (line && line !== spoken) $('said').textContent = spoken = line;
  canvas.setAttribute('aria-label', `The round field of a sextant's telescope with the sea horizon across it${horizon(t) < 1 ? (state === 'lost' ? ', now lost in the dark' : ', fading') : ''}; ${where()}. Beside it the sextant, a sixth of a circle graduated from 0 to 120 degrees, with the arm at ${dm(arm())}.`);
}
function begin(line) {
  eve = evening(seed); t = 0; state = 'ready'; $('arm').value = eve.dr; $('drum').value = 0;
  swell = 0; tell(line ?? 'Dusk. When Polaris shows, bring it down until the horizon cuts it, and take the sight before the horizon is lost. The dusk begins when you touch the arm.'); draw();
}
function take() {
  if (state === 'ready') return tell('Touch the arm first: the dusk has not begun.');
  if (star(t) === 0) return tell('No star yet: there is nothing to take a sight of.');
  swell = 0; const reading = arm(), mine = latitude(reading, eve.corr), out = Math.round(miles(mine, eve.lat)); state = 'done';
  const better = typeof best !== 'number' || out < best; if (better) { best = out; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } }
  tell(`Sight ${dm(reading)}${eve.corr ? `, ${eve.corr > 0 ? 'less' : 'plus'} ${dm(Math.abs(eve.corr))} for where Polaris stands tonight` : ''}: latitude ${dm(mine)} N. The ship was at ${dm(eve.lat)} N. You were ${out} ${out === 1 ? 'mile' : 'miles'} out${out <= 3 ? ', as good as a sight gets' : out > 30 ? ': a poor sight, or none at all' : ''}.${better && out <= 30 ? ' Your best.' : ''} (Height of eye and the bending of the air are left out.)`); draw();
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const box = side && rail.bottom < innerHeight * .6;                       // in a short wide window the rail is a box at the top right, and the drawing goes under it
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, tall = W < H * 1.5, R = tall ? Math.min(W / 2 - 4, H * .3) : Math.min(H / 2 - 14, W * .22), fx = tall ? left + W / 2 : left + W * .27, arc = tall ? Math.min(W - 60, H - 2 * R - 56) : Math.min(H - 56, right - (fx + R + 60) - 40);
  geo = tall ? { tall, fx, fy: top + R + 2, R, px: left + W / 2, py: top + 2 * R + 22, arc } : { tall, fx, fy: top + H / 2 + 8, R, px: fx + R + 60 + arc / 2, py: top + (H - arc) / 2 - 8, arc };
  if (tall && arc < 150) { const big = Math.min(W / 2 - 4, H / 2 - 4); geo = { tall, bare: true, fx, fy: top + H / 2, R: big }; }      // no room for the sextant as well: the field takes it all, and the readout gives the arm
  for (const el of document.querySelectorAll('#pins .pin:not(#pinField)')) el.style.display = geo.bare ? 'none' : '';
  draw();
}
function draw() {
  const { fx, fy, R, px, py, arc } = geo; if (!R) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
  // ----- the telescope's field -----
  const ppd = 2 * R / FIELD, hz = horizon(t), hy = fy + R * .25 + swell * ppd, sy = hy - (height(eve.lat, eve.corr) - arm()) * ppd - swell * ppd;      // the swell lifts the horizon in the glass; the star, brought down by the mirrors, stays with the arm
  ctx.save(); ctx.beginPath(); ctx.arc(fx, fy, R - 1, 0, 7); ctx.clip();
  if (state !== 'lost' && hz > 0) {
    ctx.setLineDash(hz >= 1 ? [] : [1 + 16 * hz, 4 + 14 * (1 - hz)]); ctx.beginPath(); ctx.moveTo(fx - R, hy); ctx.lineTo(fx + R, hy); ctx.stroke();      // the horizon: whole while there is light, breaking up as it goes
    ctx.setLineDash([]); if (hz >= 1) { ctx.beginPath(); for (let row = 1; row < 6; row++) for (let x = fx - R + (row % 2) * 14; x < fx + R; x += 28) { ctx.moveTo(x, hy + row * 14); ctx.lineTo(x + 9, hy + row * 14); } ctx.stroke(); }      // the sea, a few strokes, gone as soon as the light begins to go
  }
  const s = star(t); if (s > 0) { ctx.fillStyle = ctx.strokeStyle = PIECE; ctx.beginPath(); ctx.arc(fx, sy, 1.5 + 3 * s, 0, 7); ctx.fill(); if (s >= 1) { ctx.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(fx + dx * 8, sy + dy * 8); ctx.lineTo(fx + dx * 14, sy + dy * 14); } ctx.stroke(); } ctx.fillStyle = ctx.strokeStyle = INK; }      // the playing piece: the star
  ctx.restore(); ctx.beginPath(); ctx.arc(fx, fy, R, 0, 7); ctx.stroke();
  $('pinField').hidden = !!geo.tall; if (geo.bare) return;
  // ----- the sextant: a sixth of a circle hung from its pivot, graduated to 120 because the mirrors double the angle, so the arm swings half of what it reads -----
  const rad = r => (60 + r / 2) * Math.PI / 180, at = (r, len = arc) => [px + Math.cos(rad(r)) * len, py + Math.sin(rad(r)) * len];
  ctx.beginPath(); ctx.moveTo(...at(0)); ctx.lineTo(px, py); ctx.lineTo(...at(120)); ctx.stroke(); ctx.beginPath(); ctx.arc(px, py, arc, rad(0), rad(120)); ctx.stroke();
  ctx.beginPath(); for (let r = 0; r <= 120; r += 5) { ctx.moveTo(...at(r)); ctx.lineTo(...at(r, arc - (r % 10 ? 6 : 12))); } ctx.stroke();
  ctx.beginPath(); ctx.moveTo(...at(eve.dr, arc + 4)); ctx.lineTo(...at(eve.dr, arc + 14)); ctx.stroke();      // where dead reckoning first set the arm
  const [ax, ay] = at(arm()); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ax, ay); ctx.stroke(); ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(ax, ay, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK;
  const pin = (id, x, y) => { $(id).style.left = `${x}px`; $(id).style.top = `${y}px`; };
  [0, 30, 60, 90, 120].forEach(r => pin('deg' + r, ...at(r, arc + (r === eve.dr ? 30 : 18)))); pin('pinDR', ...at(eve.dr, arc + 26)); $('pinDR').hidden = [0, 30, 60, 90, 120].some(r => Math.abs(r - eve.dr) < 6);
  pin('pinRead', ...at(arm(), arc * .5)); pin('pinField', fx, fy - R - 4); $('pinField').hidden = !!geo.tall;
}

// ---------- hands ----------
$('rail').addEventListener('input', e => { if (e.target.id !== 'arm' && e.target.id !== 'drum') return; if (state === 'ready') { state = 'dusk'; tell('The dusk has begun. Wait for the star. The true horizon is the middle of its rise and fall.'); } else tell(state === 'dusk' && star(t) > 0 && (off() > 3.75 || off() < -2.25) ? `Polaris is out of the glass: ${where()}.` : undefined); draw(); });
$('rail').addEventListener('submit', e => {
  e.preventDefault();
  if (state === 'done' || state === 'lost') { seed = (seed * 7 + 13) % 99991; return begin(); }
  take();
});
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || state !== 'dusk') return;
  const was = t; t += dt; swell = still.matches ? 0 : .09 * Math.sin(t * 1.1) + .04 * Math.sin(t * 2.7);      // a slow lift and fall of the horizon, a few minutes of arc
  if (was < STAR_AT && t >= STAR_AT) tell(off() > 3.75 || off() < -2.25 ? `Polaris is out, but not in the glass: ${where()}.` : 'There: Polaris, faint. Bring it to the horizon, the middle of its rise and fall.');
  else if (was < FADE_FROM && t >= FADE_FROM) tell('The horizon is going. Take the sight soon.');
  else if (t >= LOST) { state = 'lost'; swell = 0; tell(`The horizon is lost in the dark, and a star with no horizon is no sight. The ship was at ${dm(eve.lat)} N; your arm stood ${dm(Math.abs(off()))} off.`); }
  else if (Math.floor(was) !== Math.floor(t)) tell();
  draw();
}
begin(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(star(STAR_AT - 1) === 0 && star(STAR_AT + 5) === .5 && star(60) === 1 && horizon(0) === 1 && horizon(FADE_FROM) === 1 && horizon((FADE_FROM + LOST) / 2) === .5 && horizon(LOST) === 0, 'first no star, then both, then no horizon');
  console.assert(height(50, .4) === 50.4 && Math.abs(latitude(height(37.25, -.6), -.6) - 37.25) < 1e-12 && Math.abs(miles(50, 50.2) - 12) < 1e-9, 'a sight corrected for where Polaris stands gives the latitude back, and a fifth of a degree is twelve miles');
  console.assert(dm(52.5) === '52° 30′' && dm(52.999) === '53° 00′' && dm(.65) === '0° 39′', 'degrees and minutes');
  for (let s = 1; s < 60; s++) { const e = evening(s); console.assert(e.lat >= 25 && e.lat <= 62 && Math.abs(e.corr) <= OFF && Math.abs(e.dr - height(e.lat, e.corr)) <= 1.76 && e.dr * 2 === Math.round(e.dr * 2), 'every evening puts the star inside the field the arm is first set to'); }
  console.assert(JSON.stringify(evening(7)) === JSON.stringify(evening(7)) && evening(7).lat !== evening(8).lat, 'the same evening comes back the same');
  console.log('SEXTANT SELFTEST DONE', $('readout').textContent);
}
window.sextant = { star, horizon, height, latitude, miles, dm, evening, get eve() { return eve; }, get t() { return t; }, set t(v) { t = v; }, get state() { return state; } };
