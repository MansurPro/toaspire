// Queens: stand eight queens on a chessboard so that none can take another: no two on a row, a column or a slanting line. The first
// few go down easily; then the board closes in, and a start is often lost long before it looks it. There are ninety-two ways among more than
// four thousand million placings. The board marks every square a queen already covers, and keeps the ways you find. No canvas: squares are buttons.

export const N = 8;
// Whether a queen on one square attacks another (squares are numbered 0 to 63, row by row).
export const hits = (a, b) => { const ar = a >> 3, ac = a & 7, br = b >> 3, bc = b & 7; return a !== b && (ar === br || ac === bc || Math.abs(ar - br) === Math.abs(ac - bc)); };
// The squares no queen in the list covers and none stands on.
export const safe = queens => Array.from({ length: 64 }, (_, i) => i).filter(s => !queens.includes(s) && !queens.some(q => hits(q, s)));
// Every way of standing eight queens, each as its queens' columns row by row: found by trying a row at a time and backing out.
export function ways() {
  const out = [], go = cols => { if (cols.length === N) { out.push(cols.join('')); return; } for (let c = 0; c < N; c++) if (cols.every((k, r) => k !== c && Math.abs(k - c) !== cols.length - r)) go([...cols, c]); };
  go([]); return out;
}
// A row or column that has no queen and no safe square left, as ['row' | 'column', its index], or null. Every row and column must hold a
// queen in the end, so one of these means the start is lost. (It does not catch every lost start: the page explains refusals, it does not solve.)
export function shut(queens) {
  const free = safe(queens);
  for (let k = 0; k < N; k++) { if (!queens.some(q => (q >> 3) === k) && !free.some(f => (f >> 3) === k)) return ['row', k]; if (!queens.some(q => (q & 7) === k) && !free.some(f => (f & 7) === k)) return ['column', k]; }
  return null;
}
export const key = queens => [...queens].sort((a, b) => a - b).map(q => q & 7).join('');

const $ = id => document.getElementById(id), board = $('board'), KEY = 'queensFound', ALL = new Set(ways());
let found = []; try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) found = v.filter(k => ALL.has(k)); } catch { /* private window: nothing kept */ }
let queens = [], named = -1, asked = -Infinity, shown = '', spoken = '';
const name = s => `${'abcdefgh'[s & 7]}${8 - (s >> 3)}`;

function tell(line) {
  const free = safe(queens), lost = shut(queens), text = `<span>${queens.length} of 8 queens</span> <span>${free.length} safe ${free.length === 1 ? 'square' : 'squares'} left</span> <span>ways found ${found.length} of 92</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const said = line ?? (queens.length === 0 ? 'Stand eight queens so that none can take another. Tap a square to set a queen down; the dots show every square it covers.'
    : queens.length === N ? ''
      : !free.length ? `No safe square is left, and only ${queens.length} queens are down. Tap a queen to take it up, and try it elsewhere.`
        : lost ? `${lost[0] === 'row' ? `Row ${8 - lost[1]}` : `Column ${'abcdefgh'[lost[1]]}`} has no safe square left and no queen: this cannot be finished from here. Tap a queen to take it up.`
          : `${queens.length} down. Each covers its row, its column and both slanting lines. Tap a queen to take it up.`);
  if (said && said !== spoken) $('said').textContent = spoken = said;
}
function draw() {
  const free = new Set(safe(queens));
  for (let s = 0; s < 64; s++) {
    const b = board.children[s], q = queens.includes(s), covered = !q && !free.has(s);
    b.classList.toggle('queen', q); b.classList.toggle('covered', covered); b.classList.toggle('named', s === named);
    b.setAttribute('aria-label', `${name(s)}${q ? ', a queen' : covered ? ', covered' : ', safe'}`); b.setAttribute('aria-pressed', q ? 'true' : 'false');
  }
}
function place() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 8, right = (side && !box ? rail.left : innerWidth) - 8;
  const u = Math.max(26, Math.min(76, (right - left) / 8.2, (bottom - top) / 8.2));
  Object.assign(board.style, { top: `${(top + bottom) / 2 - u * 4}px`, left: `${(left + right) / 2 - u * 4}px` }); board.style.setProperty('--u', `${u}px`);
}

// ---------- hands ----------
board.addEventListener('click', e => {
  const b = e.target.closest('.sq'); if (!b) return; const s = +b.dataset.s; asked = -Infinity; named = -1;
  if (queens.includes(s)) { queens = queens.filter(q => q !== s); draw(); return tell(`The queen on ${name(s)} is taken up.`); }
  const by = queens.find(q => hits(q, s)); if (by !== undefined) { named = by; draw(); return tell(`${name(s)} is covered by the queen on ${name(by)}: ${(by >> 3) === (s >> 3) ? 'the same row' : (by & 7) === (s & 7) ? 'the same column' : 'a slanting line'}.`); }      // the queen named wears a second ring until the next tap
  if (queens.length >= N) return;
  queens.push(s); draw();
  if (queens.length === N) { const k = key(queens), fresh = !found.includes(k); if (fresh) { found.push(k); try { localStorage.setItem(KEY, JSON.stringify(found)); } catch { /* not kept */ } } return tell(`Eight queens, and none can take another. ${fresh ? 'A new way' : 'A way you had found before'}: ${found.length} of the 92 so far. The 92 are twelve boards and their turnings and mirrorings.`); }
  tell();
});
board.addEventListener('keydown', e => {      // arrow keys walk the board
  const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key], b = e.target.closest('.sq'); if (!d || !b) return;
  const s = +b.dataset.s, to = s + d; if (to < 0 || to > 63 || (Math.abs(d) === 1 && (to >> 3) !== (s >> 3))) return; e.preventDefault(); board.children[to].focus();
});
board.addEventListener('focusin', e => { const b = e.target.closest('.sq'); if (!b) return; for (const c of board.children) c.tabIndex = c === b ? 0 : -1; });      // one tab stop: the square last visited
$('again').addEventListener('click', () => {
  if (queens.length > 3 && queens.length < N && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to clear the board: ${queens.length} queens will be taken up.`); }
  queens = []; named = -1; asked = -Infinity; spoken = ''; draw(); tell();
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', place); document.fonts?.ready.then(place); for (const el of [document.querySelector('.rail'), $('readout')]) new ResizeObserver(place).observe(el);
board.innerHTML = Array.from({ length: 64 }, (_, s) => `<button type="button" class="sq${((s >> 3) + (s & 7)) % 2 ? '' : ' light'}" data-s="${s}" tabindex="${s ? -1 : 0}"></button>`).join('');
draw(); tell(); place();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(ALL.size === 92 && ALL.has('04752613') && !ALL.has('01234567'), 'there are ninety-two ways to stand eight queens, and a known one is among them');
  console.assert(hits(0, 7) && hits(0, 56) && hits(0, 63) && hits(9, 2) && !hits(0, 10) && !hits(0, 0) && safe([]).length === 64 && safe([27]).length === 36, 'a queen covers its row, its column and both slanting lines: from the middle, twenty-seven squares besides its own');
  const one = [0, 12, 23, 29, 34, 46, 49, 59]; console.assert(key(one) === '04752613' && safe(one).length === 0 && one.every(a => one.every(b => !hits(a, b))), 'a finished board has no two queens in reach and no square left');
  console.assert(shut([]) === null && shut(one) === null && shut([0, 12, 23, 29, 34]) === null && shut([0, 10, 20, 30]) !== null, 'a row or column with no queen and no safe square is found, and a board that can be finished has none');
  console.log('QUEENS SELFTEST DONE', $('readout').textContent);
}
window.queens = { hits, safe, ways, key, shut };
