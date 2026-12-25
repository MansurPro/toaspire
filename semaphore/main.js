// Semaphore: one signaller sends a message with two flags, a letter at a time, and you answer each letter back.
// An arm can stand in eight places; a letter is a pair of them. Plain 2D canvas, no libraries.

// The eight places an arm can stand, counted round from straight down (0) as the watcher sees it: 1 low on the left, 2 level left, 3 high left, 4 straight up, 5 high right, 6 level right, 7 low right.
// The alphabet, as the two places its arms take.
export const LETTERS = { A: [1, 0], B: [2, 0], C: [3, 0], D: [4, 0], E: [0, 5], F: [0, 6], G: [0, 7], H: [1, 2], I: [1, 3], K: [1, 4], L: [1, 5], M: [1, 6], N: [1, 7], O: [2, 3], P: [2, 4], Q: [2, 5], R: [2, 6], S: [2, 7], T: [3, 4], U: [3, 5], Y: [3, 6], J: [4, 6], V: [4, 7], W: [5, 6], X: [5, 7], Z: [6, 7] };
// Which way an arm in place p points, as [across, down] on the page.
export const reach = p => [-Math.sin(p * Math.PI / 4), Math.cos(p * Math.PI / 4)];
// The letter a pair of places spells, whichever arm is which; nothing if it is no letter.
export const read = (p, q) => Object.keys(LETTERS).find(k => { const [a, b] = LETTERS[k]; return (a === p && b === q) || (a === q && b === p); }) || '';
const WORDS = ['ANCHOR', 'SIGNAL', 'TIDE', 'WIND', 'MAST', 'PILOT', 'QUAY', 'BUOY', 'FLAG', 'WATCH', 'NORTH', 'CABLE', 'JETTY', 'VOYAGE', 'KEEL', 'DECK', 'EXIT', 'ZONE', 'HELM', 'REEF', 'SQUALL', 'JIB', 'FOG', 'WAVE'];
const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// A message: four different words from the list.
export function message(seed) { const r = mulberry(seed), pool = [...WORDS], out = []; while (out.length < 4) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; }

// The alphabet in its families: one arm down (A to G), then each place in turn held by one arm while the other goes round.
export const FAMILIES = ['ABCDEFG', 'HIKLMN', 'OPQRS', 'TUY', 'JV', 'WX', 'Z'];
// Which side of its staff a flag hangs: outward, so that a letter with matching arms looks matched. Two flags both straight down hang one each side.
export const side = (p, second) => { const dx = reach(p)[0]; return Math.abs(dx) < 1e-9 ? (second ? 1 : -1) : dx > 0 ? 1 : -1; };

const $ = id => document.getElementById(id), canvas = $('field'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const still = matchMedia('(prefers-reduced-motion: reduce)'), PENALTY = 5;
let seed = (Date.now() / 1000 | 0) % 99991, words = message(seed), w = 0, l = 0, state = 'idle', clock = 0, wrong = 0, away = false, shown = '', keyOn = true, usedKey = true, geo = {};
let sent = [0, 0], mine = [0, 0], got = [];                                // the arms of the two figures as drawn (easing to where they belong), and the letters answered so far ('' between words)
let sendTo = [0, 0], mineTo = [0, 0], hold = 0, after = null;               // hold: seconds left in a pause during which the clock stands and no answer is taken; after: what happens when it ends
const bests = { key: Math.max(0, parseFloat(store.get('semaphoreBest')) || 0), away: Math.max(0, parseFloat(store.get('semaphoreBestAway')) || 0) };
const said = msg => { $('said').textContent = msg; };
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const total = () => words.join('').length, done = () => got.filter(Boolean).length;
const PLACE = ['straight down', 'low on the left', 'level on the left', 'high on the left', 'straight up', 'high on the right', 'level on the right', 'low on the right'];
const places = ([p, q]) => `one flag ${PLACE[p]}, the other ${PLACE[q]}`;

function tell() {
  const best = bests[keyOn ? 'key' : 'away'];
  const text = `<span>${done()} of ${total()} letters</span> <span>${mmss(clock)}</span> <span>${wrong} wrong</span> <span>${best ? `best ${best.toFixed(1)} s a letter${keyOn ? '' : ', key away'}` : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('go').textContent = state === 'run' ? 'Start again' : state === 'over' ? 'Another message' : 'Start';
  $('key').setAttribute('aria-pressed', keyOn); $('letters').classList.toggle('bare', !keyOn);
  canvas.setAttribute('aria-label', `Two signallers with a flag in each hand. ${state === 'run' ? `The far one shows ${places(sendTo)}.` : 'The far one stands with both flags down.'} Yours shows the last letter you answered.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), high = rail.top < innerHeight * .3, read0 = $('readout').getBoundingClientRect();
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, high ? 0 : read0.bottom) + 12, bottom = (high ? read0.top : rail.top) - 10, W = (high ? rail.left : innerWidth) - 24, H = Math.max(200, bottom - top);
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const stripH = Math.min(76, H * .2), big = Math.max(40, Math.min((H - stripH - 44) / 2.95, W / 7.5));
  geo = { W, left: 12, big, yBig: top + 24 + big * 1.45, stripY: Math.min(bottom - stripH - 4, top + 48 + big * 2.95), stripH };
  $('pinThem').style.cssText = `left:${12 + W * .28}px;top:${top}px`; $('pinYou').style.cssText = `left:${12 + W * .72}px;top:${top}px`;
  draw();
}
// A signaller with its shoulders at (x, y), sized by `u`, its arms in the places given (they may be between places, while moving). Small ones stand without legs, so a flag held straight down is not lost among them.
function figure(x, y, u, arms, legs = true) {
  ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - u * .42, u * .22, 0, 7); ctx.moveTo(x, y - u * .2); ctx.lineTo(x, y + u * .75);
  if (legs) { ctx.lineTo(x - u * .3, y + u * 1.45); ctx.moveTo(x, y + u * .75); ctx.lineTo(x + u * .3, y + u * 1.45); } ctx.stroke();
  arms.forEach((p, i) => {
    const [dx, dy] = reach(p), k = side(Math.round(p) % 8, i === 1), hx = x + dx * u * .78, hy = y + dy * u * .78, fx = x + dx * u * 1.25, fy = y + dy * u * 1.25, f = u * .4 * k;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(fx, fy); ctx.stroke();                                    // the arm and the flag's staff
    ctx.beginPath(); ctx.moveTo(hx + dy * f, hy - dx * f); ctx.lineTo(fx + dy * f, fy - dx * f); ctx.lineTo(fx, fy); ctx.lineTo(hx, hy); ctx.closePath(); ctx.stroke();      // the flag, a square on the staff
    ctx.beginPath(); ctx.moveTo(hx + dy * f, hy - dx * f); ctx.lineTo(fx + dy * f, fy - dx * f); ctx.lineTo(fx, fy); ctx.closePath(); ctx.fill();      // halved on the slant, one half filled
  });
}
function draw() {
  const { W, left, big, yBig, stripY, stripH } = geo; if (!big) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  figure(left + W * .28, yBig, big, sent); figure(left + W * .72, yBig, big, mine);
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(left + W * .12, yBig + big * 1.47); ctx.lineTo(left + W * .44, yBig + big * 1.47); ctx.moveTo(left + W * .56, yBig + big * 1.47); ctx.lineTo(left + W * .88, yBig + big * 1.47); ctx.stroke();      // the ground each stands on, with the gap between them
  // the message so far, as a strip of small figures with their letters under them; the figures shrink to fit rather than run together
  const fit = Math.max(10, Math.min(26, got.length + 1)), step = Math.min(stripH * .9, W / fit), us = Math.min(stripH / 2.9, step / 3), pins = $('msg').children; let k = 0;
  got.slice(-Math.floor(W / step)).forEach((ch, i) => { if (!ch) return; const x = left + step * (i + .6); figure(x, stripY + us * .7, us, LETTERS[ch], false); const el = pins[k++]; if (el) { el.hidden = false; el.textContent = ch; el.style.left = x + 'px'; el.style.top = stripY + us * 2.2 + 'px'; } });
  for (let i = k; i < pins.length; i++) pins[i].hidden = true;
}

// ---------- the exchange ----------
function next() {                                                         // the far signaller takes up the next letter
  if (w >= words.length) {
    state = 'over'; sendTo = [0, 0]; const rate = clock / total(), slot = usedKey ? 'key' : 'away', won = !bests[slot] || rate < bests[slot]; if (won) { bests[slot] = rate; store.set(slot === 'key' ? 'semaphoreBest' : 'semaphoreBestAway', rate.toFixed(2)); }
    said(`Message read: ${words.join(' ')}. ${mmss(clock)} with ${wrong} wrong, ${rate.toFixed(1)} seconds a letter${usedKey ? '' : ' with the key away'}${won ? ': your best' : ''}.`); $('call').textContent = ''; return tell();
  }
  sendTo = LETTERS[words[w][l]].slice(); $('call').textContent = `The far signaller shows ${places(sendTo)}.`; tell();
}
function answer(ch) {
  if (state !== 'run' || hold > 0 || !LETTERS[ch]) return;
  mineTo = LETTERS[ch].slice();
  if (ch !== words[w][l]) { wrong++; clock += PENALTY; said(`You answered ${ch}, and your flags show it. That is not what was sent: look again. ${PENALTY} seconds lost.`); return tell(); }
  const was = words[w][l]; got.push(ch); l++; let drop = false;
  if (l >= words[w].length) { said(`${words[w]}.${w + 1 < words.length ? ' The flags drop, and the next word begins.' : ''}`); got.push(''); w++; l = 0; drop = true; } else { said(`${ch}.`); drop = words[w][l] === was; }
  // both stand alike for a moment, so right is seen to be right; then the far flags drop between words and before a letter sent twice
  hold = .45; after = drop && w < words.length ? () => { sendTo = [0, 0]; hold = .55; after = next; } : next; tell();
}
// One small figure for a letter, as a drawing to put on its button: the key and the answer in one place.
function small(ch) {
  let d = '', fill = '';
  LETTERS[ch].forEach((p, i) => { const [dx, dy] = reach(p), k = side(p, i === 1), hx = dx * 6, hy = dy * 6, fx = dx * 10.5, fy = dy * 10.5, f = 4.5 * k; d += `M0 0L${fx.toFixed(1)} ${fy.toFixed(1)}M${hx.toFixed(1)} ${hy.toFixed(1)}L${(hx + dy * f).toFixed(1)} ${(hy - dx * f).toFixed(1)}L${(fx + dy * f).toFixed(1)} ${(fy - dx * f).toFixed(1)}L${fx.toFixed(1)} ${fy.toFixed(1)}`; fill += `M${(hx + dy * f).toFixed(1)} ${(hy - dx * f).toFixed(1)}L${(fx + dy * f).toFixed(1)} ${(fy - dx * f).toFixed(1)}L${fx.toFixed(1)} ${fy.toFixed(1)}Z`; });
  return `<svg viewBox="-16 -16 32 32" aria-hidden="true"><circle cx="0" cy="-4.5" r="2.2"/><path d="M0 -2.3V7${d}"/><path class="f" d="${fill}"/></svg>`;
}
for (const fam of FAMILIES) { const g = document.createElement('span'); g.className = 'fam'; for (const ch of fam) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.innerHTML = `${small(ch)}<b>${ch}</b>`; b.setAttribute('aria-label', `${ch}: ${places(LETTERS[ch])}`); b.addEventListener('click', () => answer(ch)); g.append(b); } $('letters').append(g); }
for (let i = 0; i < 30; i++) { const pin = document.createElement('span'); pin.className = 'pin small'; pin.hidden = true; $('msg').append(pin); }
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key.length !== 1 || e.target.closest?.('a')) return; const ch = e.key.toUpperCase(); if (LETTERS[ch] && state === 'run') { e.preventDefault(); answer(ch); } });
$('key').addEventListener('click', () => { keyOn = !keyOn; if (keyOn) usedKey = true; said(keyOn ? 'The key is back: every letter button shows its flags.' : 'The key is put away: the buttons show letters only. A message read through like this has its own best.'); tell(); });
let asked = 0;
$('rail').addEventListener('submit', e => {
  e.preventDefault();
  if (state === 'run' && done() && performance.now() - asked > 3000) { asked = performance.now(); return said('Press again to drop this message and start another.'); }
  asked = 0; seed = (seed * 7 + 13) % 99991; words = message(seed); w = l = 0; got = []; clock = 0; wrong = 0; state = 'run'; mineTo = [0, 0]; hold = 0; usedKey = keyOn;
  said(`Four words are coming, a letter at a time. Answer each${matchMedia('(pointer: coarse)').matches ? '' : ' on the keyboard or'} with the buttons below.`); next();
});
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(1, (now - last) / 1000)); last = now;
  if (away) return;
  if (hold > 0) { hold -= dt; if (hold <= 0) { hold = 0; const f = after; after = null; f?.(); } }
  else if (state === 'run') { clock += dt; if (Math.floor(clock) !== Math.floor(clock - dt)) tell(); }
  const ease = (a, to) => a.forEach((v, i) => { let d = to[i] - v; if (d > 4) d -= 8; if (d < -4) d += 8; a[i] = still.matches || Math.abs(d) < .01 ? to[i] : ((v + d * Math.min(1, dt * 12)) % 8 + 8) % 8; });      // an arm swings round by the shorter way
  ease(sent, sendTo); ease(mine, mineTo); draw();
}
$('abc').innerHTML = Object.keys(LETTERS).sort().map(ch => `<li>${ch}: ${places(LETTERS[ch])}</li>`).join('');      // the alphabet in words, for those who cannot see the figures
tell(); resize(); said('Two signallers and a gap between them. Press Start, and answer each letter the far one sends.'); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const pairs = Object.values(LETTERS).map(([a, b]) => [a, b].sort().join('')); console.assert(Object.keys(LETTERS).length === 26 && new Set(pairs).size === 26 && Object.values(LETTERS).every(([a, b]) => a !== b && a >= 0 && a < 8 && b >= 0 && b < 8), 'twenty-six letters, every one a different pair of places');
  console.assert(read(2, 6) === 'R' && read(6, 2) === 'R' && read(3, 5) === 'U' && read(1, 7) === 'N' && read(4, 0) === 'D' && read(0, 0) === '' && read(1, 0) === 'A' && read(6, 7) === 'Z', 'R is both flags level, U both high, N both low, D one straight up');
  const [ax, ay] = reach(2), [bx, by] = reach(4), [cx, cy] = reach(0); console.assert(Math.abs(ax + 1) < 1e-9 && Math.abs(ay) < 1e-9 && Math.abs(by + 1) < 1e-9 && Math.abs(bx) < 1e-9 && Math.abs(cy - 1) < 1e-9 && Math.abs(cx) < 1e-9, 'place 2 points level to the left, place 4 straight up, place 0 straight down');
  for (let k = 1; k < 30; k++) { const m = message(k); console.assert(m.length === 4 && new Set(m).size === 4 && m.every(x => [...x].every(ch => LETTERS[ch])), 'a message is four different words, every letter of which can be sent'); }
  console.assert(new Set(WORDS.join('')).size === 26 && [...FAMILIES.join('')].sort().join('') === Object.keys(LETTERS).sort().join('') && FAMILIES.slice(1).every(f => [...f].every(ch => LETTERS[ch][0] === LETTERS[f[0]][0])), 'between them the words use the whole alphabet, and each family after the first shares one arm\'s place');
  console.assert(side(2, false) === -1 && side(6, false) === 1 && side(0, false) !== side(0, true), 'flags hang outward, and two held straight down hang one each side');
  console.log('SEMAPHORE SELFTEST DONE', $('readout').textContent);
}
window.semaphore = { LETTERS, FAMILIES, reach, read, side, message, answer, get words() { return words; }, get state() { return state; }, get at() { return [w, l]; }, get hold() { return hold; } };
