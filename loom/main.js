// Loom: a cloth is a weave (which thread lies on top at each crossing) and two orders of colour, one for
// the threads running down (warp) and one for the threads running across (weft). Plain 2D canvas, no libraries.

const WEAVES = {
  plain: ['Plain weave', (i, j) => (i + j) % 2 === 0],                    // over one, under one
  twill: ['2/2 twill', (i, j) => ((i - j + 1) % 4 + 4) % 4 < 2],          // over two, under two, stepping one thread each row (the 1 sets the teeth square on the checks)
  basket: ['Basket weave', (i, j) => ((i >> 1) + (j >> 1)) % 2 === 0],    // plain weave with the threads in pairs
};
const REPEAT = 8;                                                         // every weave here repeats within eight threads, and so do the colour orders

// Is warp thread i on top where it crosses weft thread j?
export const over = (weave, i, j) => WEAVES[weave][1](i, j);
// What you see at that crossing: 1 for a dark thread, 0 for a light one.
export const shows = (weave, warp, weft, i, j) => over(weave, i, j) ? warp[i % REPEAT] : weft[j % REPEAT];
// How much of the cloth's face is dark.
export function share(weave, warp, weft) { let n = 0; for (let i = 0; i < REPEAT; i++) for (let j = 0; j < REPEAT; j++) n += shows(weave, warp, weft, i, j); return n / REPEAT ** 2; }
// A colour order in words: [1,1,1,1,0,0,0,0] is "4 dark, 4 light".
export function order(a) { const out = []; let n = 0; a.forEach((v, k) => { n++; if (a[k + 1] !== v) { out.push(`${n} ${v ? 'dark' : 'light'}`); n = 0; } }); return out.join(', '); }
// The cloths that have names.
export function named(weave, warp, weft) {
  const a = warp.join(''), b = weft.join(''), flat = s => /^(.)\1*$/.test(s), four = s => (s + s).includes('11110000'), one = s => (s + s).includes('10101010');      // an order counts wherever it starts
  if (flat(a) && flat(b)) return a === b ? 'One colour of thread. The weave is still there, but nothing shows it.' : 'One colour down, the other across: now the cloth shows the weave itself, crossing by crossing.';
  if (weave === 'twill' && four(a) && four(b)) return 'Houndstooth: four dark, four light, both ways, in a 2/2 twill.';
  if (weave === 'plain' && four(a) && four(b)) return 'Gingham: the same four and four in plain weave. Dark squares, light squares, and the mix between.';
  if (weave === 'plain' && one(a) && one(b)) return a === b ? 'Hairlines across: one dark, one light, both ways. Shift the weft by one thread and they stand up.' : 'Hairlines down: one dark, one light, both ways, with the weft a thread out of step with the warp.';
  return 'A cloth of your own. Four dark and four light, both ways, brings back gingham in plain weave and houndstooth in the twill.';
}

const $ = id => document.getElementById(id), canvas = $('cloth'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), G = css.getPropertyValue('--g').trim(), I = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)');
let weave = 'twill', warp = [1, 1, 1, 1, 0, 0, 0, 0], weft = [1, 1, 1, 1, 0, 0, 0, 0];
let touched = false, was = { weave, warp, weft }, shown = 0, raf = 0;                      // rows below `shown` are the new cloth; the rest is still the old one
let cell = 14, cols = 32, rows = 32, x0 = 0, y0 = 0, strip = 0;

function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3;
  const top = Math.max(...[...document.querySelectorAll('.intro, .readout')].map(el => el.getBoundingClientRect().bottom)) + 12;
  const bottom = (side ? innerHeight : rail.top) - 14, left = 14, right = (side ? rail.left : innerWidth) - 14, label = 26;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  let best = -1;                                                           // whole repeats only, so try every thread size and keep the one that covers most of the band
  for (let c = 18; c >= 9; c--) {
    const s = Math.round(c * 1.7), nx = Math.min(64, Math.floor((right - left - s - label) / c / 8) * 8), ny = Math.min(48, Math.floor((bottom - top - s - label) / c / 8) * 8), area = nx * ny * c * c * (Math.min(nx, ny) >= 16 ? 1 : .2);
    if (nx >= 8 && ny >= 8 && area > best) { best = area; cell = c; strip = s; cols = nx; rows = ny; }
  }
  x0 = Math.round(left + (right - left - cols * cell - strip - label) / 2 + strip + label); y0 = Math.round(top + (bottom - top - rows * cell - strip - label) / 2 + strip + label);
  const n = REPEAT * cell, b = strip + 8;                                    // the two labels are page text, pinned at the ends of the brackets
  $('pinWarp').style.cssText = `left:${x0 + n + 8}px;top:${y0 - b - 9}px`; $('pinWeft').style.cssText = `left:${x0 - b - 9}px;top:${y0 + n + 8}px`;
  shown = Math.min(shown, rows); if (!raf) shown = rows; draw();
}

function chip(x, y, dark) { if (dark) ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2); else ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4); }
function draw() {
  ctx.fillStyle = G; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = ctx.strokeStyle = I; ctx.lineWidth = 2;
  for (let i = 0; i < cols; i++) chip(x0 + i * cell, y0 - strip, warp[i % REPEAT]);               // the warp's colours, thread by thread, along the top
  for (let j = 0; j < rows; j++) chip(x0 - strip, y0 + j * cell, weft[j % REPEAT]);               // the weft's, down the side
  const b = strip + 8, n = REPEAT * cell;                                                          // a bracket over the eight threads the rail sets
  ctx.beginPath(); ctx.moveTo(x0 + 1, y0 - b + 5); ctx.lineTo(x0 + 1, y0 - b); ctx.lineTo(x0 + n - 1, y0 - b); ctx.lineTo(x0 + n - 1, y0 - b + 5);
  ctx.moveTo(x0 - b + 5, y0 + 1); ctx.lineTo(x0 - b, y0 + 1); ctx.lineTo(x0 - b, y0 + n - 1); ctx.lineTo(x0 - b + 5, y0 + n - 1); ctx.stroke();
  ctx.strokeRect(x0 - 4, y0 - 4, cols * cell + 8, rows * cell + 8);
  for (let j = 0; j < rows; j++) {
    const c = j < shown ? { weave, warp, weft } : was;
    for (let i = 0; i < cols; i++) {
      const up = over(c.weave, i, j);
      // a dark thread on top runs through its crossing, down the cell for a warp thread and across it for a weft thread, a hair short of its neighbour; a light one is the wall
      if (up ? c.warp[i % REPEAT] : c.weft[j % REPEAT]) ctx.fillRect(x0 + i * cell, y0 + j * cell, cell - up, cell - !up);
    }
  }
}

// The new cloth comes down over the old one, a few rows a frame, as the weft would.
function reweave() {
  cancelAnimationFrame(raf); raf = 0; if (still.matches) { shown = rows; return draw(); }
  const t0 = performance.now(), tick = now => { shown = Math.min(rows, Math.ceil((now - t0) / 500 * rows)); draw(); raf = shown < rows ? requestAnimationFrame(tick) : 0; };
  shown = 0; raf = requestAnimationFrame(tick);
}

function tell() {
  for (const [id, arr] of [['warp', warp], ['weft', weft]]) [...$(id).querySelectorAll('button')].forEach((b, k) => { b.classList.toggle('dark', !!arr[k]); b.setAttribute('aria-pressed', !!arr[k]); b.setAttribute('aria-label', `${id === 'warp' ? 'Warp' : 'Weft'} thread ${k + 1}: ${arr[k] ? 'dark' : 'light'}`); });
  $('readout').innerHTML = `<span>${WEAVES[weave][0]}</span><span>${Math.round(share(weave, warp, weft) * 100)}% dark</span>`;
  $('said').textContent = named(weave, warp, weft) + (touched ? '' : ' Press any thread to change it.');
  canvas.setAttribute('aria-label', `A piece of cloth drawn thread by thread. ${WEAVES[weave][0]}. Warp, the threads running down: ${order(warp)}. Weft, the threads running across: ${order(weft)}. ${named(weave, warp, weft)}`);
}
function change(next) { touched = true; was = shown >= rows ? { weave, warp: [...warp], weft: [...weft] } : was; next(); tell(); reweave(); }

for (const [id, arr] of [['warp', warp], ['weft', weft]]) arr.forEach((_, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'thread'; b.addEventListener('click', () => change(() => { arr[k] ^= 1; })); $(id).append(b); });
$('rail').addEventListener('change', e => { if (e.target.name === 'weave') change(() => { weave = e.target.value; }); });
$('rail').addEventListener('submit', e => e.preventDefault());
$('shift').addEventListener('click', () => change(() => { weft.unshift(weft.pop()); }));
// The colour strips beside the cloth can be pressed too: a press changes that thread wherever it repeats.
function thread(e) {                                                       // which strip thread is under the pointer, if any
  const i = Math.floor((e.clientX - x0) / cell), j = Math.floor((e.clientY - y0) / cell);
  if (i >= 0 && i < cols && e.clientY < y0 && e.clientY > y0 - strip - 4) return [warp, i % REPEAT];
  if (j >= 0 && j < rows && e.clientX < x0 && e.clientX > x0 - strip - 4) return [weft, j % REPEAT];
}
canvas.addEventListener('pointerdown', e => { const t = thread(e); if (t) change(() => { t[0][t[1]] ^= 1; }); });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = thread(e) ? 'pointer' : ''; });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const D = [1, 1, 1, 1, 1, 1, 1, 1], L = [0, 0, 0, 0, 0, 0, 0, 0], A = [1, 0, 1, 0, 1, 0, 1, 0], B = [0, 1, 0, 1, 0, 1, 0, 1], H = [1, 1, 1, 1, 0, 0, 0, 0];
  for (const w of Object.keys(WEAVES)) { console.assert(share(w, D, L) === .5, `${w}: each thread is on top at half its crossings`); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) console.assert(over(w, i, j) === over(w, i + 8, j) && over(w, i, j) === over(w, i, j + 8), `${w} repeats within eight threads`); }
  let across = true, down = true; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { across &&= shows('plain', A, A, i, j) === (j % 2 ? 0 : 1); down &&= shows('plain', A, B, i, j) === (i % 2 ? 0 : 1); }
  console.assert(across && down, 'one and one in plain weave makes hairlines across, and shifting the weft by a thread stands them up');
  let run = 0, best = 0; for (let j = 0; j < 16; j++) { run = over('twill', 0, j) ? run + 1 : 0; best = Math.max(best, run); } console.assert(best === 2 && over('twill', 0, 0) !== over('twill', 2, 0) && over('twill', 1, 1) === over('twill', 0, 0), 'the twill goes over two and steps one thread each row');
  console.assert(order(H) === '4 dark, 4 light' && order(A) === '1 dark, 1 light, 1 dark, 1 light, 1 dark, 1 light, 1 dark, 1 light' && order(D) === '8 dark', 'a colour order reads as its runs');
  console.assert(named('twill', H, H).startsWith('Houndstooth') && named('plain', H, H).startsWith('Gingham') && named('plain', A, B).startsWith('Hairlines down') && named('twill', H, [0, 1, 1, 1, 1, 0, 0, 0]).startsWith('Houndstooth') && named('twill', H, A).startsWith('A cloth of your own') && named('basket', D, D).startsWith('One colour of thread') && named('twill', D, L).startsWith('One colour down'), 'the cloths that have names are named');
  console.assert(share('twill', H, H) === .5 && share('plain', D, D) === 1 && share('plain', L, L) === 0, 'the dark share counts what shows');
  console.log('LOOM SELFTEST DONE', $('readout').textContent);
}
window.loom = { over, shows, share, order, named, get state() { return { weave, warp, weft, cell, cols, rows, x0, y0, strip, shown }; } };
