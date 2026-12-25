// Floor: a chequered floor drawn in true perspective with nothing but a ruler. Mark the tiles off along the front edge. Rule every mark to
// one point on the horizon, level with the eye: those are the tiles' sides, running away. Then rule ONE slanting line from the front corner
// to a second point on the horizon, as far to the side as the painter stands back: wherever it crosses a side, a row of tiles ends.
// Plain 2D canvas, no libraries. Lengths in tiles; the front edge is y = 0 and the horizon is `eye` above it.

// How high on the picture the far edge of row k lies: the slanting line from the front corner meets the k-th side there.
export const depth = (k, eye, back) => eye * k / (k + back);
// Where the corner at tile-mark x along the front edge, k rows back, falls on the picture, for an eye standing over x = look.
export const corner = (x, k, eye, back, look) => { const y = depth(k, eye, back); return [look + (x - look) * (1 - y / eye), y]; };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const WIDE = 8;                                                              // eight tiles along the front edge, from -4 to 4
let eye = 4.2, back = 5, look = 0, rows = 8, ruled = true, drag = '', shown = '', spoken = '', geo = {};

function tell(line) {
  const near = depth(1, eye, back), far = depth(rows, eye, back) - depth(rows - 1, eye, back), text = `<span>eye ${eye.toFixed(1)} tiles above the floor</span> <span>standing ${back.toFixed(1)} tiles back</span> <span>last row ${Math.round(far / near * 100)}% as deep as the first</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('ev').textContent = `${eye.toFixed(1)} tiles`; $('eye').value = eye; $('eye').setAttribute('aria-valuetext', `eye ${eye.toFixed(1)} tiles above the floor`);
  $('bv').textContent = `${back.toFixed(1)} tiles`; $('back').value = back; $('back').setAttribute('aria-valuetext', `standing ${back.toFixed(1)} tiles back from the front edge`);
  $('rv').textContent = rows; $('rows').value = rows; $('rows').setAttribute('aria-valuetext', `${rows} rows of tiles`);
  const said = line ?? (ruled ? 'Every tile side runs to one point, level with the eye. One slanting line to a second point, as far aside as you stand back, cuts off each row.'
    : back < 2.5 ? 'Standing close, the first rows are deep and the floor rears up at you.'
      : back > 9 ? 'Standing far back, the rows are thin slivers and the floor lies nearly flat.'
        : eye < 1.5 ? 'With the eye near the floor, the whole of it is squeezed into a narrow band under the horizon.'
          : 'No tile is measured: each is where the ruled lines cross. Drag the eye, or step back.');
  if (said !== spoken && !drag) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A chequered floor ${WIDE} tiles wide and ${rows} rows deep drawn in perspective, its sides running to a point on the horizon ${eye.toFixed(1)} tiles up${ruled ? ', with the horizon and one slanting construction line dashed' : ''}. Each row looks shallower than the one before: the last is ${Math.round(far / near * 100)} percent as deep as the first.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = Math.min((right - left - 20) / (WIDE + 1), (bottom - top - 70) / 6, (right - left) / 11);      // room for a horizon up to 6 tiles above the front edge, and for the second point as it opens
  geo = { k, x0: (left + right) / 2, y0: bottom - 24, left, right }; draw();
}
function draw() {
  const { k, x0, y0, left, right } = geo; if (!k) return; const X = p => x0 + p[0] * k, Y = p => y0 - p[1] * k, C = (x, r) => corner(x, r, eye, back, look);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.fillStyle = INK; for (let r = 0; r < rows; r++) for (let c = 0; c < WIDE; c++) if ((r + c) % 2 === 0) { const x = c - WIDE / 2, q = [C(x, r), C(x + 1, r), C(x + 1, r + 1), C(x, r + 1)]; ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p)))); ctx.closePath(); ctx.fill(); }      // every other tile filled
  ctx.beginPath(); for (let c = 0; c <= WIDE; c++) { const a = C(c - WIDE / 2, 0), b = C(c - WIDE / 2, rows); ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b)); } for (let r = 0; r <= rows; r++) { const a = C(-WIDE / 2, r), b = C(WIDE / 2, r); ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b)); } ctx.stroke();      // the tiles' sides and the rows' edges
  const V = [look, eye], D = [look + back, eye];
  if (ruled) {      // the ruler's work, dashed: the horizon, the sides carried on to their point, and the one slanting line
    ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(left, Y(V)); ctx.lineTo(right, Y(V));
    for (let c = 0; c <= WIDE; c++) { const b = C(c - WIDE / 2, rows); ctx.moveTo(X(b), Y(b)); ctx.lineTo(X(V), Y(V)); }
    ctx.moveTo(X([-WIDE / 2, 0]), Y([0, 0])); ctx.lineTo(X(D), Y(D)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(D), Y(D), 9, 0, 7); ctx.fill(); ctx.stroke();      // the second point: a ring to take hold of
    ctx.fillStyle = INK; for (let r = 1; r <= Math.min(rows, WIDE); r++) { const p = C(-WIDE / 2 + r, r); ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(p), Y(p), 5, 0, 7); ctx.fill(); ctx.stroke(); }      // where the slanting line crosses each side, a row ends
  }
  ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(X(V), Y(V), 11, 0, 7); ctx.fill(); ctx.stroke();      // the playing piece: the point level with the eye, where every side runs to
  const pe = $('pinEye'), pb = $('pinBack'), off = X(D) > right + 8, words = off ? 'the second point, off the wall' : 'as far aside as you stand back';
  if (pb.textContent !== words) pb.textContent = words; pb.hidden = !ruled;
  const we = pe.offsetWidth / 2, wb = pb.offsetWidth / 2, xe = Math.max(left + we, Math.min(right - we, X(V))), xb = Math.min(right - wb, X(D)), meet = ruled && xb - xe < we + wb + 8;
  pe.style.left = `${xe}px`; pe.style.top = `${Y(V) - (meet ? 62 : 40)}px`; pb.style.left = `${xb}px`; pb.style.top = `${Y(D) - 38}px`;      // where the two would meet, the eye's words step up a line
}

// ---------- hands ----------
const hit = e => { const { k, x0, y0 } = geo, at = (x, y) => Math.hypot(e.clientX - (x0 + x * k), e.clientY - (y0 - y * k)); return at(look, eye) < 34 ? 'eye' : ruled && at(look + back, eye) < 34 ? 'back' : ''; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; const h = hit(e); if (!h) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = h; });
canvas.addEventListener('pointermove', e => {
  canvas.style.cursor = drag ? 'grabbing' : hit(e) ? 'grab' : ''; if (!drag || !e.isPrimary) return; const x = (e.clientX - geo.x0) / geo.k, y = (geo.y0 - e.clientY) / geo.k;
  if (drag === 'eye') { look = Math.round(Math.max(-3, Math.min(3, x)) * 10) / 10; eye = Math.round(Math.max(1, Math.min(5.5, y)) * 10) / 10; } else back = Math.round(Math.max(1.5, Math.min(12, x - look)) * 10) / 10;
  tell(); draw();
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { if (!drag) return; drag = ''; tell(); });
$('rail').addEventListener('input', e => { const id = e.target.id; if (id === 'eye') eye = +e.target.value; else if (id === 'back') back = +e.target.value; else if (id === 'rows') rows = +e.target.value; else return; tell(); draw(); });
$('rail').addEventListener('change', e => { if (e.target.name !== 'ruled') return; ruled = e.target.checked; tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (const [e, b, l] of [[3.2, 5, 0], [2, 9, 1.5], [5, 1.5, -2]]) {
    let ok = true; for (let r = 0; r <= 8; r++) { const p = corner(-4 + r, r, e, b, l), on = (p[0] - -4) * (e - 0) - (p[1] - 0) * (l + b - -4); if (Math.abs(on) > 1e-9) ok = false; }
    console.assert(ok, 'every corner on the floor\'s diagonal lies on the one slanting line to the second point: the tiles are square');
    console.assert(Math.abs(corner(-4, 1e9, e, b, l)[0] - l) < 1e-6 && Math.abs(depth(1e9, e, b) - e) < 1e-6 && depth(0, e, b) === 0, 'the sides meet on the horizon over the eye, and the floor never rises past it');
  }
  const d = k => depth(k, 3.2, 5) - depth(k - 1, 3.2, 5); console.assert(d(2) < d(1) && d(8) < d(7) && depth(1, 3.2, 2) > depth(1, 3.2, 9), 'each row looks shallower than the one before, and standing closer makes the first row deeper');
  console.log('FLOOR SELFTEST DONE', $('readout').textContent);
}
window.floor = { depth, corner };
