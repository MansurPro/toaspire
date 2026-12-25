// Nim: rows of matches, two players, take any number from one row, and whoever takes the last match wins. The page plays it perfectly, and
// the whole secret is one sum: write each row as fours, twos and ones, and count each column. Leave every column even and you cannot lose.
// No canvas and no libraries: the matches are buttons.

// How many rows hold a four, a two and a one: the three columns of the sum.
export const columns = rows => [4, 2, 1].map(b => rows.filter(n => n & b).length);
// Whether every column is even: the position you want to hand over.
export const even = rows => rows.reduce((x, n) => x ^ n, 0) === 0;
// The page's move, as [row, how many]: the one that leaves every column even if there is one, otherwise a single match from the longest row.
export function reply(rows) {
  const x = rows.reduce((a, n) => a ^ n, 0);
  if (x) { const r = rows.findIndex(n => (n ^ x) < n); return [r, rows[r] - (rows[r] ^ x)]; }
  return [rows.indexOf(Math.max(...rows)), 1];
}
export const take = (rows, r, k) => rows.map((n, i) => (i === r ? n - k : n));

const $ = id => document.getElementById(id), board = $('board'), KEY = 'nimBest', NAMES = { 3: ['top', 'middle', 'bottom'], 4: ['top', 'second', 'third', 'bottom'] }, STARTS = { three: [3, 5, 7], four: [1, 3, 5, 7] };
let best = 0; try { best = +JSON.parse(localStorage.getItem(KEY)) || 0; } catch { /* private window: no best kept */ }
let start = 'three', first = 'you', rows = [...STARTS[start]], late = null, pending = null, mine = 0, turn = 'you', over = '', run = 0, sums = false, asked = -Infinity, timer = 0, shown = '', spoken = '';

const list = a => (a.length > 2 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a.join(' and '));
const played = () => !over && rows.join() !== STARTS[start].join();
function tell(line) {
  const left = rows.reduce((a, n) => a + n, 0), text = `<span>${left} ${left === 1 ? 'match' : 'matches'} left</span> <span>won in a row ${run}</span> <span>best ${best}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const odd = columns(rows).map((n, i) => (n % 2 ? ['fours', 'twos', 'ones'][i] : '')).filter(Boolean);
  const hint = !sums ? '' : !odd.length ? ' Every column is even: whatever is taken now makes one odd.' : ` The ${list(odd)} are odd: a move can make every column even.`;
  const left1 = !sums ? '' : !odd.length ? ' You left every column even.' : ` You left the ${list(odd)} odd.`;
  const said = line ?? (over === 'you' ? `You took the last match and won.${sums ? ' You handed over even columns every turn.' : ''} Again?`
    : over === 'page' ? `The page took the last match. It hands you even columns whenever it can${sums ? '' : ': turn on Sums to see how'}. Again?`
      : turn === 'page' ? `The page is choosing.${played() ? left1 : ''}`
        : late ? `The page took ${late[1]} from the ${NAMES[rows.length][late[0]]} row. Your turn.${hint}`
          : `Tap a match to take it and all those to its right. Whoever takes the last match wins.${hint}`);
  if (said !== spoken) $('said').textContent = spoken = said;
  $('again').textContent = over ? 'New game' : 'Start again';
}
function draw() {
  const most = Math.max(...STARTS[start]), c = columns(rows);
  board.className = `board${sums ? ' sums' : ''}${turn === 'page' || over ? ' wait' : ''}`;
  board.innerHTML = `<div class="row head" aria-hidden="true"><span class="sticks"></span><span class="bits"><b>4s</b><b>2s</b><b>1s</b></span></div>` + rows.map((n, r) => {
    const name = NAMES[rows.length][r], cuts = [4, 2, 1].filter(b => n & b).map((b, i, a) => a.slice(0, i + 1).reduce((x, y) => x + y, 0));      // with the sums shown, a row's matches stand in their fours, twos and ones
    let h = `<div class="row" role="group" aria-label="The ${name} row: ${n} ${n === 1 ? 'match' : 'matches'}${sums ? `, that is ${list([4, 2, 1].filter(b => n & b).map(String)) || 'nothing'}` : ''}"><span class="sticks">`;
    for (let j = 0; j < STARTS[start][r]; j++) h += j < n ? `<button type="button" class="match${cuts.includes(j + 1) && j + 1 < n ? ' cut' : ''}${pending && pending[0] === r && j >= n - pending[1] ? ' going' : ''}" data-r="${r}" data-k="${n - j}" aria-label="Take ${n - j} from the ${name} row"${turn === 'page' || over ? ' disabled' : ''}></button>` : `<span class="match gone${late && late[0] === r && j < n + late[1] ? ' late' : ''}"></span>`;
    return `${h}</span><span class="bits" aria-hidden="true">${[4, 2, 1].map(b => `<i${n & b ? ` class="on">${b}` : '>'}</i>`).join('')}</span></div>`;
  }).join('') + `<div class="row foot"><span class="sticks"></span><span class="bits" role="img" aria-label="${c.map((n, i) => `${['fours', 'twos', 'ones'][i]} ${n % 2 ? 'odd' : 'even'}`).join(', ')}">${c.map(n => `<b${n % 2 ? ' class="odd"' : ''}>${n % 2 ? 'odd' : 'even'}</b>`).join('')}</span></div>`;
  board.style.setProperty('--most', most);
}
function end(who) {
  over = who; if (who === 'you') { run++; if (run > best) { best = run; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } } } else run = 0;
}
function think() { turn = 'page'; pending = reply(rows); draw(); tell(); timer = setTimeout(page, 900); }      // a pause with its chosen matches lifted, so its move is seen as a move
function page() {
  const lost = document.activeElement === document.body || board.contains(document.activeElement), [r, k] = pending; pending = null; rows = take(rows, r, k); late = [r, k]; turn = 'you'; if (!rows.some(Boolean)) end('page'); draw(); tell();
  if (over) $('again').focus({ preventScroll: true });      // the keyboard is handed back with the turn, to the row last played if it still has matches
  else if (lost) (board.querySelector(`button.match[data-r="${mine}"]`) || board.querySelector('button.match'))?.focus({ preventScroll: true });
}
function deal() { clearTimeout(timer); rows = [...STARTS[start]]; late = pending = null; over = ''; asked = -Infinity; turn = first; if (turn === 'page') think(); else { draw(); tell(); } }

// ---------- hands ----------
board.addEventListener('click', e => {
  const b = e.target.closest('button.match'); if (!b || turn !== 'you' || over) return;
  mine = +b.dataset.r; rows = take(rows, mine, +b.dataset.k); late = null; asked = -Infinity;
  if (!rows.some(Boolean)) { end('you'); draw(); tell(); $('again').focus({ preventScroll: true }); return; }
  think();
});
// Giving up a game that has begun is asked twice, whichever control does it.
const sure = () => { if (!played() || performance.now() - asked < 3000) { if (played()) run = 0; return true; } asked = performance.now(); tell(`Press again to give this game up${run ? `: your ${run} in a row will be lost` : ''}.`); return false; };
$('again').addEventListener('click', () => { if (sure()) deal(); });
$('rail').addEventListener('change', e => {
  if (e.target.name === 'sums') { sums = e.target.checked; draw(); tell(); return; }
  if (e.target.name !== 'start' && e.target.name !== 'first') return;
  if (!sure()) { document.querySelector(`input[name=${e.target.name}][value=${e.target.name === 'start' ? start : first}]`).checked = true; return; }      // the chip goes back until it is pressed again
  if (e.target.name === 'start') start = e.target.value; else first = e.target.value; deal();
});
$('rail').addEventListener('submit', e => e.preventDefault());
draw(); tell();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(columns([3, 5, 7]).join() === '2,2,3' && !even([3, 5, 7]) && even([1, 3, 5, 7]) && even([2, 5, 7]), 'three, five and seven have an odd column of ones; one, three, five and seven are even throughout');
  let ok = true; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) { const r = [a, b, c]; if (!(a + b + c)) continue; const [i, k] = reply(r); if (k < 1 || k > r[i]) ok = false; if (!even(r) && !even(take(r, i, k))) ok = false; if (even(r)) for (let j = 0; j < 3; j++) for (let t = 1; t <= r[j]; t++) if (even(take(r, j, t))) ok = false; }
  console.assert(ok, 'from an odd position the page always finds the move that makes every column even, and from an even one no move keeps them even');
  let wins = 0; for (let g = 0; g < 200; g++) { let r = [1, 3, 5, 7], who = 0; while (r.some(Boolean)) { if (who) { const [i, k] = reply(r); r = take(r, i, k); } else { const rowsLeft = r.map((n, i) => (n ? i : -1)).filter(i => i >= 0), i = rowsLeft[Math.floor(Math.random() * rowsLeft.length)]; r = take(r, i, 1 + Math.floor(Math.random() * r[i])); } who = 1 - who; } if (who === 0) wins++; }
  console.assert(wins === 200, 'handed even columns, a player who takes at random never beats the page');
  console.assert(reply([3, 5, 7]).join() === '0,1' && take([3, 5, 7], 2, 7).join() === '3,5,0', 'from three, five and seven the winning move is found; taking empties a row');
  console.log('NIM SELFTEST DONE', $('readout').textContent);
}
window.nim = { columns, even, reply, take };
