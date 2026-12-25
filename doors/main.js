// Doors: a prize behind one door of three. You choose a door. The host, who knows where the prize is, opens an empty one of the other
// two, and offers you the swap. Nearly everyone says it makes no odds, and it makes all the odds: your first choice was right one time in
// three, and the host's opening does nothing to change that, so the other closed door wins the other two. Play it and keep the tally.
// No canvas and no libraries: the doors are buttons.

// The doors the host opens: every door but your pick and one other. He never opens the prize; if your pick is the prize he leaves a door at random.
export function opens(n, prize, pick, rnd = Math.random) {
  const rest = Array.from({ length: n }, (_, i) => i).filter(i => i !== pick), left = pick === prize ? rest[Math.floor(rnd() * rest.length)] : prize;
  return rest.filter(i => i !== left);
}
// One game played through: true if it wins the prize.
export function play(n, swap, rnd = Math.random) {
  const prize = Math.floor(rnd() * n), pick = Math.floor(rnd() * n), open = opens(n, prize, pick, rnd), other = Array.from({ length: n }, (_, i) => i).find(i => i !== pick && !open.includes(i));
  return (swap ? other : pick) === prize;
}

const $ = id => document.getElementById(id), board = $('board'), WORD = { 3: 'three', 10: 'ten' };
const fresh = () => ({ stay: [0, 0], swap: [0, 0] });
let n = 3, prize = 0, pick = -1, open = [], final = -1, played = false, shown = '', spoken = '';
const hand = { 3: fresh(), 10: fresh() }, page = { 3: fresh(), 10: fresh() };      // games played by hand and games the page played, kept apart and kept for each number of doors

const of = ([w, t]) => `${w} of ${t}`;
function tell(line) {
  const h = hand[n], p = page[n], text = `<span>by hand, kept the first door: ${h.stay[1] ? `won ${of(h.stay)}` : 'not tried'}</span> <span>swapped: ${h.swap[1] ? `won ${of(h.swap)}` : 'not tried'}</span>${p.stay[1] ? ` <span>the page: kept ${of(p.stay)}, swapped ${of(p.swap)}</span>` : ''}`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const said = line ?? (pick < 0 ? `A prize behind one of ${WORD[n]} doors. Choose one. The host, who knows where it is, will then open ${n === 3 ? 'an empty one of the others' : 'eight empty ones'}, as he always does, and offer you the swap.`
    : final < 0 ? `You hold door ${pick + 1}. The host has opened ${n === 3 ? `door ${open[0] + 1}` : 'eight doors'}: empty. Keep yours, or swap?`
      : `${final === prize ? 'The prize.' : 'Empty.'} You ${final === pick ? 'kept your first door' : 'swapped'} and ${final === prize ? 'won' : 'lost'}. Deal again, or let the page play a hundred each way.`);
  if (said !== spoken) $('said').textContent = spoken = said;
  $('again').textContent = final < 0 ? 'Give this one up' : 'Deal again'; $('again').hidden = pick < 0; $('many').hidden = !played;      // nothing to deal again before a door is chosen; the hundred is offered once a game has been played by hand
}
const verdict = () => { const p = page[n]; return `The page kept ${p.stay[1]} times and won ${p.stay[0]}; it swapped ${p.swap[1]} times and won ${p.swap[0]}. ${n === 3 ? 'To see why, try ten doors.' : 'Your first choice is right one time in ten, and the host\'s opening cannot change that: so the one door he left shut wins the other nine.'}`; };
function draw() {
  board.className = `board n${n}`; const choosing = pick >= 0 && final < 0;
  board.innerHTML = Array.from({ length: n }, (_, i) => {
    const isOpen = open.includes(i) || final >= 0, mine = i === (final >= 0 ? final : pick), has = isOpen && i === prize, act = choosing && !isOpen ? (i === pick ? 'Keep' : 'Swap') : '';
    return `<button type="button" class="door${isOpen ? ' open' : ''}${mine ? ' mine' : ''}${has ? ' prize' : ''}" data-i="${i}" ${isOpen ? 'disabled' : ''} aria-label="Door ${i + 1}${isOpen ? (has ? ', open: the prize' : ', open: empty') : ', closed'}${mine && final >= 0 ? ', your door' : ''}${act ? `: ${act === 'Keep' ? 'keep it' : 'swap to it'}` : ''}"><span>${i + 1}</span>${act ? `<b>${act}</b>` : ''}</button>`;
  }).join('');
}
// The doors take the room between the placard, the readout and the rail, wherever the window puts them.
function place() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 14, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 14, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const rows = n === 3 ? 1 : 2, cols = n === 3 ? 3 : 5, gap = Math.max(8, Math.min(36, (right - left) * .03)), h = Math.max(40, Math.min((bottom - top - gap * (rows - 1)) / rows, ((right - left - gap * (cols - 1)) / cols) * 1.6, n === 3 ? 420 : 220));
  Object.assign(board.style, { top: `${top}px`, bottom: `${innerHeight - bottom}px`, left: `${left}px`, right: `${innerWidth - right}px`, gap: `${gap}px` }); board.style.setProperty('--dh', `${h}px`);
}
function deal(line) { prize = Math.floor(Math.random() * n); pick = final = -1; open = []; draw(); place(); tell(line); }

// ---------- hands ----------
board.addEventListener('click', e => {
  const b = e.target.closest('.door'); if (!b || final >= 0) return; const i = +b.dataset.i;
  if (pick < 0) { pick = i; open = opens(n, prize, pick); draw(); tell(); board.querySelector('.door.mine')?.focus({ preventScroll: true }); return; }
  final = i; played = true; const k = final === pick ? 'stay' : 'swap'; hand[n][k][1]++; if (final === prize) hand[n][k][0]++; draw(); tell(); $('again').focus({ preventScroll: true });
});
$('rail').addEventListener('click', e => {
  if (e.target.id === 'again') deal();
  else if (e.target.id === 'many') { const p = page[n]; for (let i = 0; i < 100; i++) { p.stay[1]++; if (play(n, false)) p.stay[0]++; p.swap[1]++; if (play(n, true)) p.swap[0]++; } deal(verdict()); }
});
$('rail').addEventListener('change', e => { if (e.target.name !== 'n') return; n = +e.target.value; deal(); });      // each number of doors keeps its own tallies, so nothing is lost by changing
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', place); document.fonts?.ready.then(place); for (const el of [document.querySelector('.rail'), $('readout')]) new ResizeObserver(place).observe(el);
deal();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rate = (k, swap) => { let w = 0; for (let i = 0; i < 20000; i++) if (play(k, swap, rnd)) w++; return w / 20000; };
  console.assert(Math.abs(rate(3, false) - 1 / 3) < .015 && Math.abs(rate(3, true) - 2 / 3) < .015, 'with three doors, keeping wins a third of the time and swapping two thirds');
  console.assert(Math.abs(rate(10, false) - .1) < .01 && Math.abs(rate(10, true) - .9) < .01, 'with ten doors, keeping wins a tenth and swapping nine tenths');
  let ok = true; for (let p = 0; p < 3; p++) for (let c = 0; c < 3; c++) for (let t = 0; t < 20; t++) { const o = opens(3, p, c, rnd); if (o.length !== 1 || o.includes(p) || o.includes(c)) ok = false; } console.assert(ok && opens(10, 4, 4, rnd).length === 8 && !opens(10, 4, 2, rnd).includes(4), 'the host opens every door but two, never the prize and never yours');
  console.log('DOORS SELFTEST DONE', $('readout').textContent);
}
window.doors = { opens, play };
