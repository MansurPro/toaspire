// Soundings: shoal water with one deep channel through it and nothing to see from the surface. Cast the lead to learn the depth of a square;
// lay a buoy on a square deep enough for the ship. The job is a line of buoys from the sea to the harbour, one station after another, in as few casts as may be.
// No canvas: the chart is a grid of buttons. Depths in fathoms.

export const LONG = 12, WIDE = 8, DRAUGHT = 3;                              // stations from sea to harbour; squares across; the least water the ship can float in
const rnd = (seed, k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
// Where the channel runs: one row for each station, never moving more than one square at a time.
export function channel(seed) {
  const rows = [1 + Math.floor(rnd(seed, 0) * (WIDE - 2))];
  for (let c = 1; c < LONG; c++) rows.push(Math.max(0, Math.min(WIDE - 1, rows[c - 1] + Math.floor(rnd(seed, c) * 3) - 1)));
  return rows;
}
// The depth of every square: deepest in the channel and shoaling steadily to either side, so that a shallow cast still says roughly how far off the deep water is.
export function shoal(seed) {
  const ch = channel(seed);
  return Array.from({ length: LONG }, (_, c) => Array.from({ length: WIDE }, (_, r) => {
    const off = Math.abs(r - ch[c]), luck = rnd(seed, 200 + c * WIDE + r);
    return off === 0 ? 4 + Math.floor(rnd(seed, 100 + c) * 3) : off === 1 ? (luck < .5 ? 3 : 2) : off === 2 ? (luck < .35 ? 2 : 1) : off === 3 ? (luck < .35 ? 1 : 0) : 0;
  }));
}
// The first station the buoys do not reach, or -1 if they go all the way.
export function broken(buoys) {
  let reach = new Set(buoys[0]); if (!reach.size) return 0;
  for (let c = 1; c < LONG; c++) { reach = new Set([...buoys[c]].filter(r => reach.has(r) || reach.has(r - 1) || reach.has(r + 1))); if (!reach.size) return c; }
  return -1;
}
// The leadsman's call for a depth: marks on the line at 2, 3 and 5 fathoms, deeps between them.
export const call = d => (d === 0 ? 'No water: it dries here.' : [2, 3, 5].includes(d) ? `By the mark, ${['', '', 'two', 'three', '', 'five'][d]}.` : `By the deep, ${['', 'one', '', '', 'four', '', 'six'][d]}.`);
// Whether the buoys make a way through: one at least at every station, each within a square of one at the station before.
export function through(buoys) {
  let reach = new Set(buoys[0]);
  for (let c = 1; c < LONG && reach.size; c++) reach = new Set([...buoys[c]].filter(r => reach.has(r) || reach.has(r - 1) || reach.has(r + 1)));
  return reach.size > 0;
}

const $ = id => document.getElementById(id), KEY = 'soundingsBest', chart = $('chart');
let seed = Math.floor(Math.random() * 9000) + 1, depth = shoal(seed), cast = [], buoys = [], casts = 0, done = false, asked = -Infinity, shown = '';
let best = null; try { best = JSON.parse(localStorage.getItem(KEY)); } catch { /* private window: no best kept */ }

const sq = (c, r) => chart.children[c * WIDE + r], laid = () => buoys.filter(s => s.size).length;
function tell(line) {
  const text = `<span>${casts} ${casts === 1 ? 'cast' : 'casts'} of the lead</span> <span>${laid()} of ${LONG} stations buoyed</span> <span>${typeof best === 'number' ? `best ${best} casts` : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  if (line) $('said').textContent = line;
}
function paint(c, r) {
  const b = sq(c, r), d = depth[c][r], known = cast[c][r] || done, on = buoys[c].has(r);
  b.textContent = known ? d : ''; b.className = `sq${on ? ' buoy' : ''}${done && !cast[c][r] ? ' shown' : ''}`; b.setAttribute('aria-pressed', on);
  b.setAttribute('aria-label', `Station ${c + 1}, square ${r + 1}: ${!known ? 'not sounded' : `${d} ${d === 1 ? 'fathom' : 'fathoms'}${on ? ', buoyed' : ''}`}`);
}
function begin(line) {
  depth = shoal(seed); cast = depth.map(col => col.map(() => false)); buoys = depth.map(() => new Set()); casts = 0; done = false; asked = -Infinity; chart.classList.remove('over');
  chart.innerHTML = depth.map((col, c) => col.map((_, r) => `<button type="button" class="sq" data-c="${c}" data-r="${r}" tabindex="${c + r ? -1 : 0}"></button>`).join('')).join('');
  for (let c = 0; c < LONG; c++) for (let r = 0; r < WIDE; r++) paint(c, r);
  tell(line ?? `Press a square to cast the lead. Press a sounded square of ${DRAUGHT} fathoms or more to buoy it. Every column is a station: buoy them all, each buoy within a square of the last.`);
}
chart.addEventListener('click', e => {
  const b = e.target.closest('.sq'); if (!b || done) return; const c = +b.dataset.c, r = +b.dataset.r, d = depth[c][r];
  if (!cast[c][r]) { cast[c][r] = true; casts++; paint(c, r); return tell(call(d) + (d >= DRAUGHT ? ' Water enough: press again to buoy it.' : '')); }
  if (buoys[c].has(r)) { buoys[c].delete(r); paint(c, r); return tell('The buoy is lifted.'); }
  if (d < DRAUGHT) return tell(`${d ? `Only ${d} ${d === 1 ? 'fathom' : 'fathoms'}` : 'It dries'} here: the ship needs ${DRAUGHT}. No buoy.`);
  buoys[c].add(r); paint(c, r);
  if (!through(buoys)) return tell(laid() === LONG ? `Every station has a buoy, but the line breaks at station ${broken(buoys) + 1}: its buoy is more than a square from the one before.` : 'A buoy laid.');
  done = true; chart.classList.add('over'); const was = best, better = typeof best !== 'number' || casts < best; if (better) { best = casts; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } }
  for (let cc = 0; cc < LONG; cc++) for (let rr = 0; rr < WIDE; rr++) paint(cc, rr);
  tell(`The channel is buoyed in ${casts} casts; a cast a station would be ${LONG}.${better ? (typeof was === 'number' ? ' Your fewest yet.' : '') : ` Your best is ${best}.`} The rest of the chart is filled in.`);
});
// Arrow keys walk the chart; the squares are one stop in the tab order.
chart.addEventListener('keydown', e => {
  const b = e.target.closest('.sq'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!b || !d) return;
  const flip = getComputedStyle(chart).gridAutoFlow.startsWith('row'), [dc, dr] = flip ? [d[1], d[0]] : d, c = Math.max(0, Math.min(LONG - 1, +b.dataset.c + dc)), r = Math.max(0, Math.min(WIDE - 1, +b.dataset.r + dr));      // on a narrow window the chart is turned, and the keys turn with it
  e.preventDefault(); b.tabIndex = -1; sq(c, r).tabIndex = 0; sq(c, r).focus();
});
$('rail').addEventListener('submit', e => {
  e.preventDefault();
  if (!done && casts > 3 && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to leave this shoal: ${casts} casts will be lost.`); }
  seed = (seed * 7 + 13) % 99991; begin();
});
begin();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (let s = 1; s < 80; s++) {
    const ch = channel(s), d = shoal(s);
    console.assert(ch.length === LONG && ch.every((r, c) => r >= 0 && r < WIDE && (!c || Math.abs(r - ch[c - 1]) <= 1)) && ch.every((r, c) => d[c][r] >= 4) && d.every((col, c) => col.length === WIDE && col.every((v, r) => Number.isInteger(v) && v >= 0 && v <= 6 && (Math.abs(r - ch[c]) < 2 || v < DRAUGHT) && (Math.abs(r - ch[c]) < 4 || v === 0))), 'every shoal has a channel deep enough, moving a square at a time; two squares off it is too shallow and four off it dries');
    console.assert(through(ch.map(r => new Set([r]))) && JSON.stringify(shoal(s)) === JSON.stringify(d), 'buoys down the channel make a way through, and the same shoal comes back the same');
  }
  const gap = Array.from({ length: LONG }, (_, c) => new Set([c === 6 ? 5 : 2])); console.assert(broken(gap) === 6 && broken(Array.from({ length: LONG }, () => new Set([3]))) === -1 && !through(gap) && !through(Array.from({ length: LONG }, (_, c) => new Set(c === 4 ? [] : [3]))) && through(Array.from({ length: LONG }, (_, c) => new Set([c % 2 ? 3 : 4, 0]))), 'a jump of more than a square or a station with no buoy stops the ship; a zigzag of one square does not');
  console.assert(call(3) === 'By the mark, three.' && call(4) === 'By the deep, four.' && call(0).startsWith('No water'), 'the leadsman calls marks and deeps');
  console.log('SOUNDINGS SELFTEST DONE', $('readout').textContent);
}
window.soundings = { channel, shoal, call, through, get seed() { return seed; }, get done() { return done; } };
