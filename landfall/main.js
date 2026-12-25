// Landfall: five lights on a dark coast, each flashing in its own character, and the light list that names them.
// A navigator making the land at night tells one light from another by counting its rhythm. Plain 2D canvas for the coast; the list is page text.

// The characters, as a navigator's light list writes them: [abbreviation, what it means, the period in seconds, the stretches it is lit as [from, to]].
export const CHARACTERS = [
  ['Fl 5s', 'one flash every 5 seconds', 5, [[0, .5]]],
  ['Fl(2) 10s', 'two flashes every 10 seconds', 10, [[0, .5], [2, 2.5]]],
  ['Fl(3) 15s', 'three flashes every 15 seconds', 15, [[0, .5], [2, 2.5], [4, 4.5]]],
  ['LFl 10s', 'one long flash every 10 seconds', 10, [[0, 2]]],
  ['Iso 4s', 'light and dark equal, 4 seconds the pair', 4, [[0, 2]]],
  ['Oc 6s', 'steady, with a short eclipse every 6 seconds', 6, [[0, 5]]],
  ['Q', 'quick flashes, one a second', 1, [[0, .3]]],
];
// Is a light of character c lit at time t (seconds since its period began)?
export const lit = (c, t) => { const [, , period, on] = CHARACTERS[c], at = ((t % period) + period) % period; return on.some(([a, b]) => at >= a && at < b); };
// How much of its time a character is lit.
export const duty = c => CHARACTERS[c][3].reduce((s, [a, b]) => s + b - a, 0) / CHARACTERS[c][2];
const NAMES = ['Skarn Head', 'Low Ness', 'Pelly Rock', 'Orran Point', 'Gull Stack', 'Harl Sand', 'Brack Skerry'];
const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// A night's coast: five of the seven characters on five named lights, left to right as seen, each begun at its own moment; and the list in its own order.
export function deal(seed) {
  const r = mulberry(seed), pick = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const chars = pick(7).slice(0, 5), names = pick(7).slice(0, 5), lights = chars.map((c, i) => ({ c, name: NAMES[names[i]], phase: r() * CHARACTERS[c][2], x: (i + .5) / 5 + (r() - .5) * .08 }));
  return { lights, list: pick(5) };                                       // list[k] is which light the k-th row of the light list names
}

const $ = id => document.getElementById(id), canvas = $('sea'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
let seed = (Date.now() / 1000 | 0) % 99991, night = deal(seed), clock = 0, took = 0, chosen = 0, named = [null, null, null, null, null], wrong = [], done = false, away = false, shown = '', box = { left: 0, right: 0 }, began = false, sound = false, actx = null, tone = null;      // named[i]: the list row given to light i
let best = Math.max(0, parseFloat(store.get('landfallBest')) || 0);
const said = msg => { $('said').textContent = msg; };
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const ORD = ['first', 'second', 'third', 'fourth', 'fifth'], PENALTY = 20;

function rows() {                                                        // the light list: a name, its character, and that character drawn out over fifteen seconds
  const host = $('list'); host.textContent = '';
  night.list.forEach((li, k) => {
    const L = night.lights[li], [abbr, means, period, on] = CHARACTERS[L.c], b = document.createElement('button'); b.type = 'button'; b.className = 'row'; b.dataset.k = k;
    let bars = ''; for (let t0 = 0; t0 < 15; t0 += period) for (const [a, e] of on) if (t0 + a < 15) bars += `<rect x="${(t0 + a) * 8}" y="3" width="${(Math.min(15, t0 + e) - t0 - a) * 8}" height="10"/>`;
    b.innerHTML = `<span class="name">${L.name}</span><span class="abbr">${abbr}</span><svg viewBox="0 0 120 16" preserveAspectRatio="none" aria-hidden="true"><path d="M0 15h120"/>${bars}</svg><span class="to"></span>`;
    b.addEventListener('click', () => give(k)); host.append(b);
  });
}
function tell() {
  const n = named.filter(v => v !== null).length;
  const text = `<span>${n} of 5 named</span> <span>${mmss(took)}</span> <span>${best ? 'best ' + mmss(best) : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  [...$('list').children].forEach((b, k) => { const i = named.indexOf(k); const L = night.lights[night.list[k]], [abbr, means] = CHARACTERS[L.c], bad = wrong.includes(i) && i >= 0; b.querySelector('.to').textContent = i < 0 ? '' : `the ${ORD[i]} light`; b.setAttribute('aria-pressed', i === chosen); b.classList.toggle('no', bad); b.setAttribute('aria-label', `${L.name}, ${abbr}, ${means}${i < 0 ? '' : `, given to the ${ORD[i]} light${bad ? ', wrongly' : ''}`}`); });
  [...document.querySelectorAll('input[name=light]')].forEach((el, i) => { el.checked = i === chosen; });
  $('sound').setAttribute('aria-pressed', sound);
  $('go').textContent = done ? 'Another night' : 'Check'; $('go').setAttribute('aria-disabled', !done && n < 5);
  for (let i = 0; i < 5; i++) { const el = $('p' + i), k = named[i]; el.textContent = k === null ? ORD[i] : night.lights[night.list[k]].name; el.classList.toggle('no', wrong.includes(i)); const half = el.offsetWidth / 2 + 6, x = box.left + (box.right - box.left) * night.lights[i].x; el.style.left = Math.max(half, Math.min(innerWidth - half, x || 0)) + 'px'; }
}
function give(k) {
  if (done) return; const had = named.indexOf(k); if (had >= 0) named[had] = null;      // a name is given to one light only
  named[chosen] = k; wrong = wrong.filter(i => i !== chosen && i !== had);
  if (!began) { began = true; took = 0; }
  const next = named.findIndex(v => v === null); said(`${night.lights[night.list[k]].name} given to the ${ORD[chosen]} light${had >= 0 && had !== chosen ? `, and taken from the ${ORD[had]}` : ''}.${next < 0 ? ' All five are named: check them.' : ''}`); if (next >= 0) chosen = next; tell(); draw();
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 10, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 10, left = 0, right = side ? rail.left - 10 : innerWidth;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  box = { left, right, top, bottom, sea: top + (bottom - top) * .56 };
  night.lights.forEach((L, i) => { const el = $('p' + i); el.style.left = left + (right - left) * L.x + 'px'; el.style.top = box.sea + 26 + (i % 2 && right - left < 520 ? 22 : 0) + 'px'; });      // on a narrow coast the names step down in turn, so they do not run together
  tell(); draw();
}
const hill = u => .5 + .5 * Math.sin(u * 7.1 + 1) * Math.sin(u * 2.3 + .4);   // the land's outline against the sky, 0 to 1
function draw() {
  const { left, right, top, sea } = box, W = right - left, rise = Math.min(70, (sea - top) * .45);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(left, sea); ctx.lineTo(right, sea);                                         // the horizon
  for (let i = 0; i <= 120; i++) { const u = i / 120, x = left + W * u, y = sea - 6 - rise * hill(u); ctx[i ? 'lineTo' : 'moveTo'](x, y); }      // the land behind it
  ctx.stroke();
  night.lights.forEach((L, i) => {
    const k = Math.max(1, Math.min(1.8, (sea - top) / 190)), x = left + W * L.x, y = sea - 6 - rise * hill(L.x) - 16 * k, on = lit(L.c, clock + L.phase);
    ctx.beginPath(); ctx.moveTo(x - 4 * k, y + 16 * k); ctx.lineTo(x - 3 * k, y + 5 * k); ctx.lineTo(x + 3 * k, y + 5 * k); ctx.lineTo(x + 4 * k, y + 16 * k); ctx.stroke();      // the tower
    if (on) { ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(x, y, 7 * k, 0, 7); ctx.fill(); ctx.fillStyle = INK; for (let j = 1; j <= 3; j++) ctx.fillRect(x - 9 + j * 2, sea + 4 + j * 7, 18 - j * 4, 2); }      // lit: the playing piece, and its glint on the water
    else { ctx.beginPath(); ctx.arc(x, y, 3 * k, 0, 7); ctx.stroke(); }
    if (i === chosen && !done) { ctx.beginPath(); ctx.arc(x, y, 7 * k + 6, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 7 * k + 11, 0, 7); ctx.stroke(); }      // the light being named wears the second ring
  });
}

// ---------- hands ----------
const choose = i => { if (done) return; chosen = i; said(`Watching the ${ORD[i]} light from the left. Count its rhythm, then give it a name from the list.`); tell(); draw(); };
canvas.addEventListener('pointerdown', e => { const { left, right, sea } = box; if (e.clientY > sea + 60) return; let near = 0; night.lights.forEach((L, i) => { if (Math.abs(left + (right - left) * L.x - e.clientX) < Math.abs(left + (right - left) * night.lights[near].x - e.clientX)) near = i; }); choose(near); });
$('rail').addEventListener('change', e => { if (e.target.name === 'light') choose(+e.target.value); });
$('rail').addEventListener('submit', e => {
  e.preventDefault();
  if (done) { seed = (seed * 7 + 13) % 99991; night = deal(seed); named = [null, null, null, null, null]; wrong = []; chosen = 0; took = 0; began = false; done = false; rows(); resize(); tell(); return said('Another night. Five lights, and the list that names them.'); }
  if (named.includes(null)) return said('Name all five lights first.');
  wrong = named.map((k, i) => night.list[k] === i ? -1 : i).filter(i => i >= 0);
  if (!wrong.length) { done = true; const won = !best || took < best; if (won) { best = Math.max(1, Math.floor(took)); store.set('landfallBest', best); } said(`All five right in ${mmss(took)}${won ? ': your best' : `; your best is ${mmss(best)}`}. You know where you are.`); }
  else { chosen = wrong[0]; took += PENALTY; said(`${5 - wrong.length} right. The ${wrong.map(i => ORD[i]).join(' and ')} ${wrong.length === 1 ? 'light is' : 'lights are'} not what you called ${wrong.length === 1 ? 'it' : 'them'}: watch again. A wrong check costs ${PENALTY} seconds.`); }
  tell(); draw();
});
// For those who cannot see the lights: one steady tone for as long as the chosen light is lit.
function hum() {
  const on = sound && !done && !away && lit(night.lights[chosen].c, clock + night.lights[chosen].phase);
  if (tone) tone.gain.setTargetAtTime(on ? .12 : 0, actx.currentTime, .01);
}
$('sound').addEventListener('click', () => {
  sound = !sound;
  try { if (sound && !actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(); tone = actx.createGain(); tone.gain.value = 0; o.frequency.value = 440; o.connect(tone); tone.connect(actx.destination); o.start(); } if (actx) actx.resume(); } catch { sound = false; }
  said(sound ? 'Sound on: a tone sounds while the light you are watching is lit.' : 'Sound off.'); tell();
});
addEventListener('blur', () => { away = true; hum(); }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(1, (now - last) / 1000)); last = now;
  if (away) return;
  clock += dt; if (began && !done) { took += dt; if (Math.floor(took) !== Math.floor(took - dt)) tell(); }
  hum(); draw();
}
rows(); tell(); resize(); said('Five lights on a dark coast. Pick one, count its flashes against the light list, and give it its name.'); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(lit(0, 0) && !lit(0, .6) && lit(0, 5.2) && lit(1, 2.2) && !lit(1, 1) && !lit(1, 4) && lit(5, 4.9) && !lit(5, 5.5) && lit(4, 1.9) && !lit(4, 2.1) && lit(6, 3.1) && !lit(6, 3.5) && lit(0, -4.8), 'each character is lit when its light list says so');
  console.assert(Math.abs(duty(4) - .5) < 1e-9 && duty(5) > .8 && duty(0) === .1 && Math.abs(duty(2) - .1) < 1e-9, 'an isophase light is lit half the time, an occulting one most of it, a flashing one little');
  const sig = c => Array.from({ length: 300 }, (_, i) => lit(c, i * .1) ? 1 : 0).join(''); console.assert(new Set(CHARACTERS.map((_, c) => sig(c))).size === 7, 'no two characters look alike over half a minute');
  for (let k = 1; k < 40; k++) { const d = deal(k); console.assert(new Set(d.lights.map(L => L.c)).size === 5 && new Set(d.lights.map(L => L.name)).size === 5 && [...d.list].sort().join() === '0,1,2,3,4' && d.lights.every((L, i) => L.x > i / 5 && L.x < (i + 1) / 5), 'every night has five different lights with five different names, in order along the coast, and a list that names each once'); }
  console.log('LANDFALL SELFTEST DONE', $('readout').textContent);
}
window.landfall = { CHARACTERS, lit, duty, deal, give, choose, get night() { return night; }, get named() { return named; }, get done() { return done; } };
