// Tower: discs stacked on the left of three pegs, largest at the bottom. Move the whole stack to the right-hand peg, one disc at a time, never
// putting a larger disc on a smaller. It looks like a puzzle that needs planning and it needs none: move the smallest disc one peg round, then
// make the only other move there is, and repeat. Which way round the small disc goes depends on whether the count of discs is odd or even.
// No canvas and no libraries: the pegs are buttons.

// A tower: three pegs, each a list of disc sizes from the bottom up. Disc 1 is the smallest.
export const fresh = n => [Array.from({ length: n }, (_, i) => n - i), [], []];
const top = peg => peg[peg.length - 1];
export const legal = (pegs, a, b) => a !== b && pegs[a].length > 0 && (!pegs[b].length || top(pegs[a]) < top(pegs[b]));
export const move = (pegs, a, b) => pegs.map((p, i) => (i === a ? p.slice(0, -1) : i === b ? [...p, top(pegs[a])] : p));
// The small disc's move one peg round, to the right (1) or to the left (-1), as [from, to].
export const small = (pegs, dir) => { const a = pegs.findIndex(p => top(p) === 1); return [a, (a + (dir > 0 ? 1 : 2)) % 3]; };
// The only legal move that leaves the small disc alone, or null when there is none (every other disc is under it, or all are on one peg).
export function other(pegs) {
  const [a, b] = [0, 1, 2].filter(i => top(pegs[i]) !== 1);
  return legal(pegs, a, b) ? [a, b] : legal(pegs, b, a) ? [b, a] : null;
}
export const least = n => 2 ** n - 1;
export const done = pegs => (!pegs[0].length && !pegs[1].length ? 2 : !pegs[0].length && !pegs[2].length ? 1 : 0);      // which peg holds the whole tower, if it has left the first

// Where keeping up the drill leads from a position: the small disc one way and the only other move in turn, starting with the beat given.
// Returns [2 or 1, moves to go] when the tower arrives on the right or the middle peg, or [0] when the drill goes round in a ring for ever.
export function leads(pegs, dir, smallNext) {
  const seen = new Set(); let p = pegs, beat = smallNext;
  for (let c = 0; c < 2000; c++) {
    if (done(p)) return [done(p), c]; const key = JSON.stringify(p) + beat; if (seen.has(key)) return [0]; seen.add(key);
    if (beat) p = move(p, ...small(p, dir)); else { const o = other(p); if (o) p = move(p, ...o); }
    beat = !beat;
  }
  return [0];
}

const $ = id => document.getElementById(id), board = $('board'), KEY = 'towerBest', PEG = ['left', 'middle', 'right'];
let best = {}; try { best = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window: no best kept */ } if (typeof best !== 'object') best = {};
let n = 4, pegs = fresh(n), moves = 0, held = -1, lastSmall = false, ruled = false, asked = -Infinity, shown = '', spoken = '';

function tell(line) {
  const text = `<span>moves ${moves}</span> <span>the least it can take ${least(n)}</span> <span>your fewest ${best[n] ?? '\u2014'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const said = line ?? (moves ? '' : `Move all ${n} discs to the right-hand peg, one at a time, never a larger on a smaller. Tap a peg to lift its top disc, then the peg to put it on.`);
  if (said && said !== spoken) $('said').textContent = spoken = said;
  const over = done(pegs) === 2; $('other').disabled = over || !other(pegs) || (moves > 0 && !lastSmall); for (const id of ['smallL', 'smallR']) $(id).disabled = over;      // the other move is never offered twice running: the second would only undo the first
}
// Pegs are buttons and stay; discs are kept as elements and moved, so a disc is seen to travel.
function build() {
  board.innerHTML = PEG.map((p, i) => `<button type="button" class="peg" data-i="${i}"></button>`).join('') + Array.from({ length: n }, (_, d) => `<span class="disc${d ? '' : ' small'}" data-d="${d + 1}" style="--w:${(.24 + .76 * (d + 1) / n).toFixed(3)}"></span>`).join('');
}
function draw() {
  for (let i = 0; i < 3; i++) {
    board.children[i].setAttribute('aria-label', `The ${PEG[i]} peg: ${pegs[i].length ? `${pegs[i].length === 1 ? 'disc' : 'discs'} ${[...pegs[i]].reverse().join(', ')} from the top` : 'empty'}${held === i ? '; its top disc is lifted' : ''}`);
    pegs[i].forEach((d, j) => { const el = board.querySelector(`.disc[data-d="${d}"]`); el.style.setProperty('--p', i); el.style.setProperty('--j', held === i && j === pegs[i].length - 1 ? n + 1.45 : j); });
  }
}
// The board takes the room between the placard, the readout and the rail, and a disc's thickness follows.
function place() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const up = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 10, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 10, left = 10, right = (side && !box ? rail.left : innerWidth) - 10;
  const w = Math.min(right - left, 1100), u = Math.max(12, Math.min(52, (bottom - up - 24) / (n + 2.6), w / 3 / 6.5)), h = u * (n + 2.6);
  Object.assign(board.style, { top: `${(up + bottom) / 2 - h / 2}px`, height: `${h}px`, left: `${(left + right) / 2 - w / 2}px`, width: `${w}px` }); board.style.setProperty('--u', `${u}px`);
}
function made(a, b, dir) {      // dir is 1 or -1 for a small-disc button, 0 for the other-move button, undefined for a move by hand
  const disc = top(pegs[a]), wasSmall = disc === 1, twice = wasSmall && lastSmall; pegs = move(pegs, a, b); moves++; held = -1; asked = -Infinity; if (dir !== undefined) ruled = true; lastSmall = wasSmall;
  const at = done(pegs), name = `Disc ${disc}, ${PEG[a]} to ${PEG[b]}.`; let line = dir === undefined ? '' : name;
  if (at === 2) {
    const was = best[n], better = !ruled && (!(n in best) || moves < best[n]); if (better) { best[n] = moves; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } }
    line = `The tower stands on the right-hand peg in ${moves} moves${moves === least(n) ? `, the least there can be: the ${n - 1} above the largest must come off it and go back on, with its one move between, so ${least(n - 1)} + 1 + ${least(n - 1)}` : `; it can be done in ${least(n)}`}${better && was !== undefined ? ', your fewest yet' : ''}.${ruled ? ` Pressed through by rule, so not kept as yours. Now try ${n < 6 ? n + 1 : n - 1} discs the same way.` : ''}`;
  } else if (at === 1 && dir === undefined && !ruled) line = 'The whole tower has moved, but to the middle peg: the aim is the right-hand one. Go on.';
  else if (at === 1) line = `${line} The whole tower has moved, but to the middle peg. With ${n} discs the small one must go round the other way: ${n % 2 ? 'left' : 'right'}. Go on, or start again.`;
  else if (dir !== undefined) {
    const way = dir || lastDir, to = leads(pegs, way, !wasSmall);
    line += wasSmall ? (other(pegs) ? ' Now the only other move.' : ' There is no other move from here: the small disc again.') : ' Now the small disc again.';
    line += to[0] === 2 ? ` Kept up, this reaches the right-hand peg in ${to[1]} more.` : to[0] === 1 ? ' Kept up, this is heading for the middle peg.' : ' Kept up from here, the drill goes round in a ring and never arrives: it wants a fresh stack. Start again, or untangle it by hand.';
  } else if (twice) line = 'The small disc twice running: one move would have done, or none. It never needs to move twice in a row.';
  draw(); tell(line || undefined); if (at === 2) $('again').focus({ preventScroll: true });
}
let lastDir = 1;

// ---------- hands ----------
board.addEventListener('click', e => {
  const peg = e.target.closest('.peg'); if (!peg || done(pegs) === 2) return; const i = +peg.dataset.i;
  if (held < 0) { if (!pegs[i].length) return tell(`The ${PEG[i]} peg is empty: there is nothing to lift.`); held = i; draw(); return tell(`Disc ${top(pegs[i])} is lifted. Tap the peg to put it on.`); }
  if (held === i) { held = -1; draw(); return tell('Put back.'); }
  if (!legal(pegs, held, i)) { const a = held; held = -1; draw(); return tell(`Disc ${top(pegs[a])} cannot go on disc ${top(pegs[i])}: a larger never sits on a smaller.`); }
  made(held, i);
});
$('rail').addEventListener('click', e => {
  const id = e.target.id; if (id === 'smallL' || id === 'smallR') { held = -1; lastDir = id === 'smallR' ? 1 : -1; made(...small(pegs, lastDir), lastDir); }
  else if (id === 'other') { const m = other(pegs); held = -1; if (m) made(...m, 0); }
  else if (id === 'again') { if (moves && done(pegs) !== 2 && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to start over: ${moves} ${moves === 1 ? 'move' : 'moves'} will be lost.`); } deal(); }
});
function deal() { pegs = fresh(n); moves = 0; held = -1; lastSmall = ruled = false; asked = -Infinity; spoken = ''; build(); draw(); place(); tell(); }
$('rail').addEventListener('change', e => {
  if (e.target.name !== 'n') return;
  if (moves && done(pegs) !== 2 && performance.now() - asked > 3000) { asked = performance.now(); document.querySelector(`input[name=n][value="${n}"]`).checked = true; return tell(`Press again to change the tower: ${moves} ${moves === 1 ? 'move' : 'moves'} will be lost.`); }
  n = +e.target.value; deal();
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', place); document.fonts?.ready.then(place); for (const el of [document.querySelector('.rail'), $('readout')]) new ResizeObserver(place).observe(el);
build(); draw(); tell(); place();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const play = (k, dir) => { let p = fresh(k), c = 0; while (!done(p) && c < 999) { p = move(p, ...small(p, dir)); c++; if (done(p)) break; const o = other(p); if (!o) break; p = move(p, ...o); c++; } return [done(p), c]; };
  for (const k of [3, 4, 5, 6]) { const good = play(k, k % 2 ? -1 : 1), bad = play(k, k % 2 ? 1 : -1); console.assert(good[0] === 2 && good[1] === least(k) && bad[0] === 1 && bad[1] === least(k), `with ${k} discs, the small disc going ${k % 2 ? 'left' : 'right'} and the only other move in turn put the tower on the right peg in the least moves; the other way round puts it on the middle`); }
  const p = fresh(3); console.assert(legal(p, 0, 1) && !legal(p, 1, 0) && !legal(move(p, 0, 1), 0, 1) && other(p) === null && other(move(p, 0, 2)).join() === '0,1', 'a larger disc never goes on a smaller; with the small disc moved there is exactly one other move');
  console.assert(least(4) === 15 && least(6) === 63 && done(fresh(4)) === 0 && done([[], [], [3, 2, 1]]) === 2 && small(fresh(3), -1).join() === '0,2', 'the least moves double and add one with each disc');
  console.assert(leads(fresh(4), 1, true).join() === '2,15' && leads(fresh(4), -1, true).join() === '1,15' && leads(fresh(5), -1, true).join() === '2,31' && leads(move(move(fresh(4), 0, 1), 1, 2), -1, true)[0] === 0, 'the drill is followed ahead: to the right peg, to the middle, or round in a ring from a tangle');
  console.log('TOWER SELFTEST DONE', $('readout').textContent);
}
window.tower = { fresh, legal, move, small, other, least, done, leads };
