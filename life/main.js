// Life: a board of squares, each alive or dead, and one rule applied to all of them at once. A live square with two or three live neighbours
// lives on; an empty square with exactly three is born; everything else is empty next time. That is the whole of it, and out of it come
// shapes that sit still, shapes that blink, and shapes that walk across the board. The page names what yours is doing.
// Plain 2D canvas, no libraries. The board wraps: what leaves one edge comes in at the other.

// The next generation of a board held as a Uint8Array, cols wide and rows high.
export function step(cells, cols, rows) {
  const next = new Uint8Array(cells.length);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += cells[((y + dy + rows) % rows) * cols + (x + dx + cols) % cols];
    next[y * cols + x] = n === 3 || (n === 2 && cells[y * cols + x]) ? 1 : 0;
  }
  return next;
}
// A board's shape, wherever it sits: [the live squares written from a corner, that corner's x, its y, cols, rows]. The board wraps, so the
// corner is taken just past the widest run of empty columns and of empty rows, going round: a shape lying across an edge reads the same.
export function shape(cells, cols, rows) {
  const inX = new Uint8Array(cols), inY = new Uint8Array(rows), live = [];
  for (let i = 0; i < cells.length; i++) if (cells[i]) { const x = i % cols, y = (i - x) / cols; live.push([x, y]); inX[x] = inY[y] = 1; }
  const past = (used, n) => { let best = 0, at = 0; for (let a = 0; a < n; a++) { if (used[a]) continue; let len = 0; while (len < n && !used[(a + len) % n]) len++; if (len > best) { best = len; at = (a + len) % n; } } return at; };
  const x0 = past(inX, cols), y0 = past(inY, rows);
  return [live.map(([x, y]) => [(x - x0 + cols) % cols, (y - y0 + rows) % rows]).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(p => p.join()).join(' '), x0, y0, cols, rows];
}
// What a run of boards is doing, from their shapes newest last: { kind: 'empty' | 'still' | 'blinks' | 'walks' | 'busy', every, dx, dy }.
export function doing(shapes) {
  const now = shapes[shapes.length - 1]; if (!now[0]) return { kind: 'empty' }; const near = (d, n) => ((d % n) + n + Math.floor(n / 2)) % n - Math.floor(n / 2);      // the short way round the board
  for (let p = 1; p < shapes.length && p <= 30; p++) { const then = shapes[shapes.length - 1 - p]; if (then[0] !== now[0]) continue; const dx = near(now[1] - then[1], now[3]), dy = near(now[2] - then[2], now[4]); return dx || dy ? { kind: 'walks', every: p, dx, dy } : { kind: p === 1 ? 'still' : 'blinks', every: p }; }
  return { kind: 'busy' };
}
export const PATTERNS = { glider: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]], blinker: [[0, 0], [1, 0], [2, 0]], r: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], block: [[0, 0], [1, 0], [0, 1], [1, 1]] };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)');
let lastSq = -1, cols = 0, rows = 0, cells = new Uint8Array(0), past = [], gen = 0, born = 0, died = 0, going = false, away = false, paint = -1, touched = false, shown = '', spoken = '', geo = {};

const alive = () => cells.reduce((a, b) => a + b, 0);
function tell(line) {
  const text = `<span>generation ${gen}</span> <span>${alive()} alive</span> <span>${gen ? `last step ${born} born, ${died} died` : 'no step yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('go').textContent = going ? 'Hold' : 'Run';
  const d = doing(past), n = alive();
  const said = line ?? (gen === 0 ? (n ? 'Step, or Run. Each square has eight neighbours, corners included. A live one with two or three of them alive lives on; an empty one with exactly three comes alive; the rest are empty next time.' : 'An empty board. Tap squares to bring them to life, or pick a pattern.')
    : d.kind === 'empty' ? `Nothing left alive after ${gen} ${gen === 1 ? 'step' : 'steps'}: too few neighbours, or too many.`
      : d.kind === 'still' ? 'Still: every live square has two or three neighbours, and no empty square has exactly three. It will sit like this for ever.'
        : d.kind === 'blinks' ? `It repeats every ${d.every} steps and stays where it is.`
          : d.kind === 'walks' ? `The same shape every ${d.every} steps, ${Math.max(Math.abs(d.dx), Math.abs(d.dy)) === 1 ? 'one square' : `${Math.max(Math.abs(d.dx), Math.abs(d.dy))} squares`} further ${d.dy < 0 ? 'up' : d.dy > 0 ? 'down' : ''}${d.dx && d.dy ? ' and ' : ''}${d.dx < 0 ? 'left' : d.dx > 0 ? 'right' : ''}. No square moves: each only lives or dies where it is.`
            : 'Still changing: not yet a shape it has been before. The way to find out what it does is to run it.');
  if (said !== spoken) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A board of ${cols} by ${rows} squares with ${n} alive, at generation ${gen}. ${d.kind === 'still' ? 'Nothing is changing.' : d.kind === 'blinks' ? `The pattern repeats every ${d.every} steps.` : d.kind === 'walks' ? 'The pattern is walking across the board.' : d.kind === 'empty' ? 'Nothing is alive.' : ''}`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = Math.max(14, Math.min(24, (right - left) / 26)), c = Math.max(8, Math.floor((right - left - 4) / k)), r = Math.max(8, Math.floor((bottom - top - 4) / k));
  if (c !== cols || r !== rows) {      // a board of a new size keeps what was alive, about its middle
    const next = new Uint8Array(c * r), ox = Math.floor((c - cols) / 2), oy = Math.floor((r - rows) / 2);
    for (let i = 0; i < cells.length; i++) if (cells[i]) { const x = i % cols + ox, y = Math.floor(i / cols) + oy; if (x >= 0 && x < c && y >= 0 && y < r) next[y * c + x] = 1; }
    const first = !cols; cols = c; rows = r; cells = next; past = [shape(cells, cols, rows)]; if (first) lay('glider');
  }
  geo = { k, x0: (left + right) / 2 - cols * k / 2, y0: (top + bottom) / 2 - rows * k / 2 }; draw();
}
function draw() {
  const { k, x0, y0 } = geo; if (!k) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2;
  ctx.strokeRect(x0 - 3, y0 - 3, cols * k + 6, rows * k + 6);      // the board's edge
  ctx.beginPath(); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { if (cells[y * cols + x]) ctx.roundRect(x0 + x * k + 1.5, y0 + y * k + 1.5, k - 3, k - 3, 3); else ctx.rect(x0 + x * k + k / 2 - 1, y0 + y * k + k / 2 - 1, 2, 2); } ctx.fill();      // a live square is filled; an empty one keeps a dot, so the grid can be counted
}
function lay(name) {
  const p = PATTERNS[name], ox = Math.floor(cols / 2) - 1, oy = Math.floor(rows / 2) - 1; cells = new Uint8Array(cols * rows); for (const [x, y] of p) cells[(oy + y) * cols + ox + x] = 1;
  gen = born = died = 0; going = false; past = [shape(cells, cols, rows)];
}
function advance() {
  const next = step(cells, cols, rows); born = died = 0; for (let i = 0; i < next.length; i++) { if (next[i] && !cells[i]) born++; else if (!next[i] && cells[i]) died++; }
  cells = next; gen++; past.push(shape(cells, cols, rows)); if (past.length > 40) past.shift(); const d = doing(past).kind; if (d === 'empty' || d === 'still') going = false;
}

// ---------- hands ----------
const square = e => { const x = Math.floor((e.clientX - geo.x0) / geo.k), y = Math.floor((e.clientY - geo.y0) / geo.k); return x >= 0 && x < cols && y >= 0 && y < rows ? y * cols + x : -1; };
function touch(e) {      // a stroke fills every square between the last one touched and this, so a fast hand leaves no gaps; touching the board starts the count afresh
  const i = square(e); if (i < 0) return; if (paint < 0) { paint = cells[i] ? 0 : 1; lastSq = i; }
  const x1 = i % cols, y1 = Math.floor(i / cols), x0 = lastSq % cols, y0 = Math.floor(lastSq / cols), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); let changed = false;
  for (let k = 0; k <= n; k++) { const j = Math.round(y0 + (y1 - y0) * k / n) * cols + Math.round(x0 + (x1 - x0) * k / n); if (cells[j] !== paint) { cells[j] = paint; changed = true; } }
  lastSq = i; if (!changed) return; gen = born = died = 0; going = false; touched = true; past = [shape(cells, cols, rows)]; draw(); tell();
}
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still paints */ } paint = -1; touch(e); if (paint < 0) paint = -2; });
canvas.addEventListener('pointermove', e => { if (paint >= 0 && e.isPrimary) touch(e); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { paint = -1; });
$('rail').addEventListener('click', e => {
  const id = e.target.id, name = e.target.dataset.lay;
  if (id === 'go') { if (going) going = false; else if (!alive()) return tell('Nothing is alive to run. Tap squares, or pick a pattern.'); else if (still.matches) { for (let i = 0; i < 10 && !['empty', 'still'].includes(doing(past).kind); i++) advance(); } else { going = true; last = performance.now(); } }      // where less motion is asked for, Run takes ten steps and stands
  else if (id === 'one') { going = false; if (!alive()) return tell('Nothing is alive to step. Tap squares, or pick a pattern.'); advance(); }
  else if (id === 'clear') { cells = new Uint8Array(cols * rows); gen = born = died = 0; going = false; past = [shape(cells, cols, rows)]; }
  else if (name) lay(name); else return;
  draw(); tell();
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now(), owed = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  owed += dt * 7; if (owed < 1) return; owed = 0; advance(); draw(); tell();      // seven generations a second: slow enough to follow one square
}
resize(); tell(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const board = (name, c = 12, r = 12) => { const b = new Uint8Array(c * r); for (const [x, y] of PATTERNS[name]) b[(4 + y) * c + 4 + x] = 1; return b; }, run = (b, n, c = 12, r = 12) => { const s = [shape(b, c, r)]; for (let i = 0; i < n; i++) { b = step(b, c, r); s.push(shape(b, c, r)); } return [b, s]; };
  const blk = run(board('block'), 3), bl = run(board('blinker'), 4), gl = run(board('glider'), 5);
  console.assert(doing(blk[1]).kind === 'still' && doing(bl[1]).kind === 'blinks' && doing(bl[1]).every === 2, 'a block of four sits still; three in a row blink, turn and turn about');
  const g = doing(gl[1]); console.assert(g.kind === 'walks' && g.every === 4 && g.dx === 1 && g.dy === 1 && gl[0].reduce((a, b) => a + b, 0) === 5, 'the glider is its own shape again every four steps, one square down and right, still five squares');
  const one = new Uint8Array(144); one[50] = 1; console.assert(doing(run(one, 1)[1]).kind === 'empty' && doing(run(board('r'), 6)[1]).kind === 'busy', 'a square alone dies; the five-square pattern is still busy after six steps');
  const edge = new Uint8Array(36); for (const i of [0, 5, 30]) edge[i] = 1; console.assert(step(edge, 6, 6)[35] === 1, 'the board wraps: three corners are neighbours of the fourth');
  let far = board('glider'), seen = [shape(far, 12, 12)], ok = true; for (let i = 1; i <= 60; i++) { far = step(far, 12, 12); seen.push(shape(far, 12, 12)); if (seen.length > 40) seen.shift(); if (i >= 4) { const w = doing(seen); if (w.kind !== 'walks' || w.every !== 4 || w.dx !== 1 || w.dy !== 1) ok = false; } }
  console.assert(ok, 'a glider crossing the board\'s edges is still the same walker, one square down and right every four steps');
  console.log('LIFE SELFTEST DONE', $('readout').textContent);
}
window.life = { step, shape, doing, PATTERNS };
