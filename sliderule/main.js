// Slide Rule: two scales on which the distance from 1 to a number is that number's logarithm. Sliding one along the other adds
// distances, and adding logarithms multiplies numbers. The scales here run on past 10 into further decades, so the product never falls off the end.
// Plain 2D canvas for the ruling; the figures are page text.

// Where a number stands along a scale, in decades from its 1.
export const place = v => Math.log10(v);
// The number standing at a place.
export const reads = p => 10 ** p;
// A number to three figures, as a slide rule is read: 7.82, 78.2, 782.
export const figures = v => { const n = +v.toPrecision(3); return n >= 100 ? String(Math.round(n)) : n >= 10 ? n.toFixed(1) : n.toFixed(2); };
// The marks of one scale over `decades` decades: [place, rank] with rank 3 for a power of ten, 2 for a whole figure, 1 for a half, 0 for a tenth.
// Tenths and halves are left out where they would stand closer than `min` decades apart.
export function marks(decades, min) {
  const out = [];
  for (let d = 0; d < decades; d++) for (let w = 1; w < 10; w++) {         // one whole figure to the next: its tenths are ruled only if the last two of them have room, and its half likewise
    const tenths = Math.log10((w + 1) / (w + .9)) >= min, half = Math.log10((w + 1) / (w + .5)) >= min;
    out.push([d + Math.log10(w), w === 1 ? 3 : 2]);
    for (let k = 1; k < 10; k++) if (k === 5 ? half : tenths) out.push([d + Math.log10(w + k / 10), k === 5 ? 1 : 0]);
  }
  out.push([decades, 3]); return out;
}
// A place moved to the nearest one whose number has three figures, so that what is added is exactly what is shown.
export const snap = p => Math.log10(parseFloat(figures(reads(p))));

const $ = id => document.getElementById(id), canvas = $('rule'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
let view = [0, 0], decades = 3, P = 400, x0 = 0, yTop = 0, BAND = 54, a = place(2.3), b = place(3.4), drag = null, spoken = '', touched = false;      // a: where the slide's 1 stands on the stock; b: where the hairline stands on the slide

function numerals(host, off) {                                            // the figures of one scale, as page text: 1 to 9 in each decade, and the powers of ten
  host.textContent = '';
  for (let d = 0; d <= decades; d++) for (let m = 1; m < (d === decades ? 2 : 10); m++) {
    if (m > 1 && P * Math.log10((m + 1) / m) < (m === 9 ? (d === decades - 1 ? 30 : 20) : 14)) continue;      // no room for it (a 9 needs more, with a power of ten coming next)
    const el = document.createElement('span'); el.textContent = m === 1 ? String(10 ** d) : String(m); el.className = m === 1 ? 'ten' : ''; el.style.left = (d + Math.log10(m)) * P + 'px'; el.style.top = off + 'px'; host.append(el);
  }
}
// Where the rule is too long for the window it lies partly out of sight, and is drawn along so that the hairline stays in view. Not while a finger is on it.
let shift = 0;
function pan() { const w = view[1] - view[0], hx = (a + b) * P; shift = Math.max(0, Math.min(decades * P + 24 - w, Math.max(hx - w + 56, Math.min(hx - 56, shift)))); x0 = view[0] - shift; }      // only as far as the glass needs
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 26, right = (side ? rail.left : innerWidth) - 26;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const was = decades; view = [left, right]; P = Math.max((right - left - 24) / decades, 290); pan();  BAND = Math.max(46, Math.min(86, (bottom - top) * .2)); yTop = Math.round((top + bottom) / 2 - BAND - 44);
  if (decades !== was) { a = Math.min(a, decades - 1); b = Math.min(b, decades - a); }
  $('slide').max = decades - 1; numerals($('onStock'), 0); numerals($('onSlide'), 0);
  $('onStock').style.cssText = `left:${x0}px;top:${yTop + BAND * 2 - 22}px`; $('onSlide').style.top = yTop + 6 + 'px';
  tell(); draw();
}
function draw() {
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'butt';
  const min = 6 / P, all = marks(decades, min), sx = x0 + a * P, mid = yTop + BAND, low = yTop + BAND * 2, end = x0 + decades * P;
  ctx.strokeRect(x0 - 14, mid, decades * P + 42, BAND);                    // the stock, which stays put
  ctx.strokeRect(sx - 14, yTop, decades * P + 42, BAND);                   // the slide, which runs along it
  ctx.beginPath();
  for (const [p, rank] of all) { const h = [7, 11, 16, 22][rank]; let x = x0 + p * P; ctx.moveTo(x, mid); ctx.lineTo(x, mid + h); x = sx + p * P; ctx.moveTo(x, mid); ctx.lineTo(x, mid - h); }      // both scales ruled from the line where they meet
  ctx.stroke();
  const hx = sx + b * P;                                                   // the hairline, in its glass
  ctx.strokeRect(hx - 20, yTop - 12, 40, BAND * 2 + 24); ctx.beginPath(); ctx.moveTo(hx, yTop - 12); ctx.lineTo(hx, low + 12); ctx.stroke();
  // three lengths under the rule: the slide's shift, the hairline's place on the slide, and the two end to end
  const y1 = low + 52, y2 = low + 96, span = (x1, x2, y) => { ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.moveTo(x1, y - 7); ctx.lineTo(x1, y + 7); ctx.moveTo(x2, y - 7); ctx.lineTo(x2, y + 7); };
  ctx.beginPath(); span(x0, sx, y1); span(sx, hx, y1); span(x0, hx, y2); for (let d = 1; d < decades; d++) if (x0 + d * P < hx - 3) { ctx.moveTo(x0 + d * P, y2 - 5); ctx.lineTo(x0 + d * P, y2 + 5); } ctx.stroke();      // the long one is ticked wherever it passes a power of ten
  $('onSlide').style.left = sx + 'px';
  const pin = (id, x, y, text) => { const el = $(id); el.textContent = text; const half = el.offsetWidth / 2 + 8; el.style.left = Math.max(half, Math.min(innerWidth - half, x)) + 'px'; el.style.top = y + 'px'; };
  pin('pinA', (x0 + sx) / 2, y1 - 26, `1 to ${figures(reads(a))}`); pin('pinB', (sx + hx) / 2, y1 - 26, `1 to ${figures(reads(b))}`); pin('pinAB', (x0 + hx) / 2, y2 - 26, `end to end: 1 to ${figures(reads(a + b))}`);
  pin('pinSlide', Math.min(view[1], x0 + decades * P) - 4, yTop - 34, 'slide'); pin('pinStock', Math.min(view[1], x0 + decades * P) - 4, low + 8, 'stock');
}
function tell(speak = true) {
  const A = figures(reads(a)), B = figures(reads(b)), AB = figures(reads(a + b));
  $('readout').innerHTML = `<span>${A} × ${B} = ${AB}</span>`;
  if (document.activeElement !== $('slide')) $('slide').value = a; $('slidev').textContent = A; $('slide').setAttribute('aria-valuetext', `the slide's 1 stands over ${A} on the stock`);
  $('hair').max = decades - a; if (document.activeElement !== $('hair')) $('hair').value = b; $('hairv').textContent = B; $('hair').setAttribute('aria-valuetext', `the hairline is at ${B} on the slide, over ${AB} on the stock`);
  const line = `The slide's 1 stands over ${A}. Under the hairline, ${B} on the slide stands over ${AB} on the stock: ${A} × ${B} = ${AB}.` + (touched ? '' : ' Drag the hairline on to 34: the same place on the slide, one decade along, and the answer one decade up.');
  if (speak && line !== spoken) $('said').textContent = spoken = line;
  canvas.setAttribute('aria-label', `A slide rule: two matching scales, each running from 1 through 10${decades === 3 ? ', 100 and 1000' : ' to 100'} with the figures crowding closer as they rise. The upper one, the slide, is shifted so that its 1 stands over ${A} on the lower one, the stock. A hairline crosses both at ${B} on the slide and ${AB} on the stock.`);
}
// The slide may not leave the stock's first decades, and the hairline must stay over both scales.
function set(na, nb, speak = !drag) { a = snap(Math.max(0, Math.min(decades - 1, na))); b = snap(Math.max(0, Math.min(decades - a, nb))); if (a + b > decades) b = decades - a; if (!drag) { pan(); place2(); } tell(speak); draw(); }
function place2() { $('onStock').style.left = x0 + 'px'; }

// ---------- hands ----------
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button > 0) return; const hx = x0 + (a + b) * P, mid = yTop + BAND;
  const which = Math.abs(e.clientX - hx) < 24 && e.clientY > yTop - 30 && e.clientY < yTop + BAND * 2 + 30 ? 'hair' : e.clientY > yTop - 6 && e.clientY < mid ? 'slide' : e.clientY >= mid && e.clientY < yTop + BAND * 2 + 30 ? 'hair' : null;
  if (!which) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } touched = true;
  drag = { which, x: e.clientX, a, b }; if (which === 'hair') set(a, (e.clientX - x0) / P - a);      // the hairline comes to the finger; the slide is pushed from where it is held
});
canvas.addEventListener('pointermove', e => {
  if (drag && e.isPrimary) { if (drag.which === 'slide') { const na = Math.max(0, Math.min(decades - 1, drag.a + (e.clientX - drag.x) / P)); set(na, drag.b); } else set(a, (e.clientX - x0) / P - a); return; }
  const mid = yTop + BAND; canvas.style.cursor = e.clientY > yTop - 30 && e.clientY < yTop + BAND * 2 + 30 ? 'ew-resize' : '';
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { if (!drag) return; drag = null; pan(); place2(); tell(); draw(); });
$('rail').addEventListener('input', e => { touched = true; if (e.target.id === 'slide') set(+e.target.value, b, false); if (e.target.id === 'hair') set(a, +e.target.value, false); });
$('rail').addEventListener('change', () => tell());      // the status line speaks when a field comes to rest, as its own value text has spoken on the way
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(Math.abs(reads(place(2.3) + place(3.4)) - 7.82) < 1e-9 && Math.abs(reads(place(4) + place(50)) - 200) < 1e-9 && place(1) === 0 && place(1000) === 3, 'lengths added are numbers multiplied');
  console.assert(figures(7.8199) === '7.82' && figures(78.2) === '78.2' && figures(782.4) === '782' && figures(2) === '2.00' && figures(9.996) === '10.0' && figures(1000) === '1000', 'a reading is given to three figures');
  const m = marks(2, .01), tens = m.filter(k => k[1] === 3).map(k => k[0]); console.assert(tens.join() === '0,1,2' && m.filter(k => k[1] === 2).length === 16 && m.every((k, i) => !i || k[0] > m[i - 1][0]), 'two decades carry three powers of ten and eight whole figures between each pair, in order');
  console.assert(marks(1, .05).filter(k => k[1] === 0).length === 0 && marks(1, .001).filter(k => k[1] === 0).length === 72 && marks(1, .001).filter(k => k[1] === 1).length === 9 && marks(1, .006).filter(k => k[1] === 0).length % 8 === 0, 'tenths are ruled only where there is room for them, and then for the whole of a figure');
  for (const [x, y] of [[.363, .531], [.057, 1.017], [.9, 1.3]]) { set(x, y); const [A, B, AB] = $('readout').textContent.split(/ × | = /).map(Number); console.assert(Math.abs(A * B - AB) / AB < .006, 'the three numbers shown are a true sum to three figures'); }
  set(place(2), place(30)); console.assert($('readout').textContent === '2.00 × 30.0 = 60.0', 'the rule reads two times thirty'); set(place(2.3), place(3.4));
  console.log('SLIDERULE SELFTEST DONE', $('readout').textContent);
}
window.sliderule = { place, reads, figures, marks, set, get a() { return a; }, get b() { return b; }, get geom() { return { x0, P, yTop, BAND, decades }; } };
