// Sieve: the numbers from 1 to 100 on a board. Tap a number and every larger multiple of it is struck out. Keep going until nothing is left
// standing that could be struck, and what stands is the primes. It takes four taps, not ninety-nine: any number up to a hundred that is not
// prime has a factor no bigger than ten, so 2, 3, 5 and 7 between them reach every one. No canvas and no libraries: the numbers are buttons.

export const TOP = 100;
export const prime = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
// The larger multiples of n, up to the top of the board.
export const multiples = n => { const out = []; if (n > 1) for (let m = 2 * n; m <= TOP; m += n) out.push(m); return out; };
// The smallest factor of n above 1: the first tap that would have struck it.
export const factor = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n; };
// How many numbers still stand that are not prime (1 aside): the work left to do.
export const left = struck => { let c = 0; for (let n = 2; n <= TOP; n++) if (!struck.has(n) && !prime(n)) c++; return c; };

const $ = id => document.getElementById(id), board = $('board'), KEY = 'sieveBest';
let best = null; try { best = JSON.parse(localStorage.getItem(KEY)); } catch { /* private window: no best kept */ } if (typeof best !== 'number') best = null;
let struck = new Set(), used = [], asked = -Infinity, shown = '', spoken = '';

function tell(line) {
  const todo = left(struck), text = `<span>${TOP - struck.size} standing</span> <span>${todo} to strike</span> <span>taps ${used.length}</span> <span>fewest ${best ?? '\u2014'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const said = line ?? (used.length ? '' : 'Tap a number to strike out every larger multiple of it. Leave only primes standing, in as few taps as you can.');
  if (said && said !== spoken) $('said').textContent = spoken = said;
}
// The board is built once and kept: a tap changes classes and names in place, so a running strike is never cut short and the keyboard keeps its place.
board.innerHTML = Array.from({ length: TOP }, (_, i) => `<button type="button" class="num${i ? '' : ' one'}" data-n="${i + 1}" tabindex="${i === 1 ? 0 : -1}">${i + 1}</button>`).join('');
const cell = n => board.children[n - 1];
function draw(fresh = []) {
  for (let n = 1; n <= TOP; n++) {
    const b = cell(n), gone = struck.has(n), tapped = used.includes(n), k = fresh.indexOf(n);
    b.classList.toggle('gone', gone); b.classList.toggle('tapped', tapped); b.classList.toggle('fresh', k >= 0); if (k >= 0) b.style.setProperty('--k', k);
    b.setAttribute('aria-label', `${n}${tapped ? ', tapped' : ''}${gone ? ', struck out' : ''}`);
  }
}
// The board takes the room between the placard, the readout and the rail, wherever the window puts them, and its unit follows.
function place() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 10, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 10, left = 6, right = (side && !box ? rail.left : innerWidth) - 6;
  const u = Math.max(18, Math.min(56, (right - left) / 11.1, (bottom - top) / 11.1));
  Object.assign(board.style, { top: `${top}px`, bottom: `${innerHeight - bottom}px`, left: `${left}px`, right: `${innerWidth - right}px` }); board.style.setProperty('--u', `${u}px`);
}
function tap(n) {
  asked = -Infinity;
  if (n === 1) return tell('1 strikes nothing: it is not counted prime, and it stands apart.');
  if (struck.has(n)) { const by = used.find(u => u < n && n % u === 0); return tell(`${n} is already struck: it is ${by} × ${n / by}.`); }
  if (used.includes(n)) return tell(`${n} has been tapped already: its multiples are gone.`);
  const done0 = left(struck) === 0, fresh = multiples(n).filter(m => !struck.has(m)); fresh.forEach(m => struck.add(m)); used.push(n);
  const todo = left(struck); let line;
  if (todo === 0 && !done0) {
    const was = best, better = best === null || used.length < best; if (better) { best = used.length; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } }
    line = `Only primes are left to stand, ${TOP - struck.size - 1} of them. Sifted in ${used.length} taps${better && was !== null ? ', your fewest yet' : ''}. ${used.length === 4 ? 'Four is the least: 4, 9, 25 and 49 fall to nothing but 2, 3, 5 and 7, and everything else that is not prime has a factor in the top row.' : 'It can be done in four.'}`;
  } else if (!fresh.length) line = multiples(n).length ? `Nothing new: every multiple of ${n} up to ${TOP} was already struck.` : `${n} has no multiple on the board: twice ${n} is ${2 * n}.`;
  else line = `Struck ${fresh.length}: every multiple of ${n} not already gone.${prime(n) ? '' : ` But ${n} still stands, and it is ${factor(n)} × ${n / factor(n)}.`}`;
  draw(fresh); tell(line);
}

// ---------- hands ----------
board.addEventListener('click', e => { const b = e.target.closest('.num'); if (b) tap(+b.dataset.n); });
board.addEventListener('keydown', e => {      // arrow keys walk the board
  const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 }[e.key], b = e.target.closest('.num'); if (!d || !b) return;
  const to = +b.dataset.n + d; if (to < 1 || to > TOP) return; e.preventDefault(); cell(to).focus();
});
board.addEventListener('focusin', e => { const b = e.target.closest('.num'); if (!b) return; for (const c of board.children) c.tabIndex = c === b ? 0 : -1; });      // one tab stop: the number last visited
$('again').addEventListener('click', () => {
  if (used.length && left(struck) && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to wipe the board: ${used.length} ${used.length === 1 ? 'tap' : 'taps'} will be lost.`); }
  struck = new Set(); used = []; asked = -Infinity; spoken = ''; draw(); tell();
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', place); document.fonts?.ready.then(place); for (const el of [document.querySelector('.rail'), $('readout')]) new ResizeObserver(place).observe(el);
draw(); tell(); place();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const s = new Set(); for (const n of [2, 3, 5, 7]) multiples(n).forEach(m => s.add(m));
  console.assert(left(s) === 0 && TOP - s.size - 1 === 25 && left(new Set()) === 74, 'two, three, five and seven strike every number to a hundred that is not prime, and leave twenty-five primes');
  const t = new Set(); for (const n of [2, 3, 5]) multiples(n).forEach(m => t.add(m)); console.assert(left(t) === 3 && [49, 77, 91].every(n => !t.has(n)), 'without seven, forty-nine, seventy-seven and ninety-one slip through');
  console.assert(multiples(7).length === 13 && multiples(51).length === 0 && multiples(1).length === 0 && multiples(4).every(m => m % 2 === 0), 'multiples run from twice the number to the top of the board');
  console.assert(factor(91) === 7 && factor(97) === 97 && prime(2) && !prime(1) && !prime(91) && Array.from({ length: 100 }, (_, i) => i + 1).filter(n => n > 1 && !prime(n)).every(n => factor(n) <= 10), 'every number to a hundred that is not prime has a factor no bigger than ten');
  console.log('SIEVE SELFTEST DONE', $('readout').textContent);
}
window.sieve = { prime, multiples, factor, left };
