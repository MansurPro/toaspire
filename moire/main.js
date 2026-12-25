// Moiré: two sheets ruled with fine lines, one laid on the other. Where the lines of one fall in the gaps of the other the pair looks dark, where
// they fall on each other it looks light, and so broad bands appear that are on neither sheet. Slide the top sheet by a hair and the bands move
// a long way: the pattern is a magnifying glass for small movements, and has been used as one.
// Plain 2D canvas, no libraries. Lengths in lines: one line and its gap together are 1.

// How far apart the bands stand, in lines, when the top sheet is turned by an angle (radians) and stretched by a ratio.
export function bands(turn, stretch) {
  const kx = 1 - Math.cos(turn) / stretch, ky = -Math.sin(turn) / stretch, k = Math.hypot(kx, ky);
  return k < 1e-9 ? Infinity : 1 / k;
}
// Which way the bands run, as the angle of the lines they make (radians from upright).
export const lie = (turn, stretch) => Math.atan2(-Math.sin(turn) / stretch, 1 - Math.cos(turn) / stretch);
// How far the top sheet has moved across its own ruling, in its own lines, for a move of (dx, dy) lines of the under sheet. Every one of these moves the bands one whole band.
export const phase = (turn, stretch, dx, dy) => (dx * Math.cos(turn) + dy * Math.sin(turn)) / stretch;
// How many times the bands magnify such a move.
export const gain = (turn, stretch) => bands(turn, stretch);

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const P = 8, GEAR = .1;                                                    // a line and its gap, in pixels (whole pixels on every common screen); a drag moves the sheet a tenth as far as the hand, so the bands never race
let kind = 'lines', turn = 4, stretch = 0, slide = 0, off = [0, 0], drag = null, touched = false, shown = '', spoken = '', geo = {};

const rad = () => turn * Math.PI / 180, ratio = () => 1 + stretch / 100;
const moved = () => phase(rad(), ratio(), off[0] / P + slide, off[1] / P);    // the top sheet's whole movement, by slide, drag and keys together
function tell(line) {
  const b = bands(rad(), ratio()), ph = moved(), apart = Math.hypot(off[0], off[1]) / P;
  const text = kind === 'lines' ? `<span>${Number.isFinite(b) ? `a band every ${b.toFixed(1)} lines` : 'no bands: the sheets agree'}</span> <span>moved ${Math.abs(ph).toFixed(2)} of a line</span> <span>${Number.isFinite(b) ? `bands moved ${(Math.abs(ph) * b * P).toFixed(0)} px` : 'nothing to move'}</span>`
    : kind === 'rings' ? `<span>rings on rings</span> <span>centres ${apart.toFixed(1)} rings apart</span> <span>about ${Math.round(2 * apart)} bands between them</span>` : `<span>rays on rays</span> <span>centres ${apart.toFixed(1)} lines apart</span> <span>the bands are circles through both</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('turnv').textContent = `${turn.toFixed(1)}°`; $('turn').setAttribute('aria-valuetext', `${turn.toFixed(1)} degrees${kind === 'lines' && Number.isFinite(b) ? `; a band every ${b.toFixed(1)} lines` : ''}`);
  $('stretchv').textContent = `${stretch > 0 ? '+' : ''}${stretch.toFixed(1)}%`; $('stretch').setAttribute('aria-valuetext', `${stretch ? `${Math.abs(stretch).toFixed(1)} per cent ${stretch < 0 ? 'finer' : 'coarser'}` : 'the same pitch'}${kind === 'lines' && Number.isFinite(b) ? `; a band every ${b.toFixed(1)} lines` : ''}`);
  $('slidev').textContent = `${slide.toFixed(2)} line`; $('slide').setAttribute('aria-valuetext', `${slide.toFixed(2)} of a line${Number.isFinite(b) ? `; the bands have moved ${(Math.abs(ph) * b * P).toFixed(0)} pixels` : ''}`);
  $('slide').closest('label').hidden = kind !== 'lines';
  const said = line ?? (kind !== 'lines' ? `Two sheets of ${kind}, one on the other. Drag the top sheet slowly: the bands are where its ${kind} fall in the gaps of the other's.`
    : !Number.isFinite(b) ? 'Line for line the two sheets agree, and there are no bands at all. Turn or stretch the top one a very little.'
      : `The bands are on neither sheet. Move the top one by one of its own lines and they travel a whole band: the mark at the edge rides one of them.${touched ? '' : ' Try the Slide.'}`);
  if (said !== spoken) $('said').textContent = spoken = said;                 // no figures in it, so a range held down does not repeat it
  canvas.setAttribute('aria-label', kind === 'lines' ? `Two sheets of fine upright lines, one laid on the other and turned ${turn.toFixed(1)} degrees${stretch ? `, its lines ${Math.abs(stretch).toFixed(1)} per cent ${stretch < 0 ? 'finer' : 'coarser'}` : ''}. ${Number.isFinite(b) ? `Broad bands cross them, one every ${b.toFixed(1)} lines; a mark at the window's edge rides one band and has moved ${(Math.abs(ph) * b * P).toFixed(0)} pixels from its home mark.` : 'No bands show.'} Drag, or use the arrow keys, to move the top sheet.` : `Two sheets of ${kind === 'rings' ? 'fine rings' : 'fine rays from a point'}, one on the other with their centres apart; curved bands show where they cross. Drag, or use the arrow keys, to move the top sheet.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = Math.min(right - left - 40, 900), h = Math.min(bottom - top - 24, 440);      // the ruled window is kept to a moderate size: fine stripes edge to edge are hard on the eyes
  geo = { x: (left + right - w) / 2, y: (top + bottom - h) / 2, w, h }; draw();
}
// One sheet: upright lines, rings or rays about its own middle, each line half as wide as the pitch. The rays are many and fine: a grating, not a sunburst.
function sheet(pitch, reach) {
  ctx.beginPath();
  if (kind === 'lines') for (let x = -Math.ceil(reach / pitch) * pitch; x <= reach; x += pitch) ctx.rect(x - pitch / 4, -reach, pitch / 2, 2 * reach);
  else if (kind === 'rings') { ctx.lineWidth = pitch / 2; for (let r = pitch; r <= reach; r += pitch) { ctx.moveTo(r, 0); ctx.arc(0, 0, r, 0, 2 * Math.PI); } ctx.stroke(); return; }
  else { const n = Math.round(180 * P / pitch), hub = 64; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, w = Math.PI / n / 2; ctx.moveTo(Math.cos(a - w) * hub, Math.sin(a - w) * hub); ctx.lineTo(Math.cos(a - w) * reach, Math.sin(a - w) * reach); ctx.lineTo(Math.cos(a + w) * reach, Math.sin(a + w) * reach); ctx.lineTo(Math.cos(a + w) * hub, Math.sin(a + w) * hub); ctx.closePath(); } }
  ctx.fill();
}
function draw() {
  const { x, y, w, h } = geo; if (!w) return; const cx = x + w / 2, cy = y + h / 2, reach = Math.hypot(w, h) / 2 + 40;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = ctx.strokeStyle = INK;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.save(); ctx.translate(cx, cy); sheet(P, reach); ctx.restore();          // the under sheet, square to the wall
  ctx.save(); ctx.translate(cx + off[0] + slide * P, cy + off[1]); if (kind !== 'rings') ctx.rotate(rad()); sheet(P * ratio(), reach + Math.hypot(off[0], off[1])); ctx.restore();      // the top sheet: slid, turned, stretched
  ctx.restore(); ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  if (kind !== 'lines' || !Number.isFinite(bands(rad(), ratio()))) return;
  // two marks outside the window's edge: a ruled one at home, and a filled one that rides a band, to show how far the bands have gone
  const ph = moved(), across = Math.abs(Math.sin(rad())) > .01, tick = (px, py, ride) => { ctx.beginPath(); if (ride) { ctx.moveTo(px, py); ctx.lineTo(px + (across ? -12 : -6), py + (across ? -6 : -12)); ctx.lineTo(px + (across ? -12 : 6), py + (across ? 6 : -12)); ctx.closePath(); ctx.fill(); } else { ctx.moveTo(px, py); ctx.lineTo(px + (across ? -16 : 0), py + (across ? 0 : -16)); ctx.stroke(); } };
  if (across) { const period = P * ratio() / Math.abs(Math.sin(rad())), go = ph * P * ratio() / Math.sin(rad()), wrap = ((go + period / 2) % period + period) % period - period / 2; tick(x - 2, cy, false); tick(x - 2, cy + wrap, true); }      // bands lying across: they travel up or down the left edge
  else { const period = P * ratio() / Math.abs(ratio() - 1), go = ph * P * ratio() / (ratio() - 1), wrap = ((go + period / 2) % period + period) % period - period / 2; tick(cx, y - 2, false); tick(cx + wrap, y - 2, true); }      // bands standing upright: they travel along the top edge
}

// ---------- hands ----------
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still drags */ } drag = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => { if (!drag || !e.isPrimary) return; touched = true; const g = kind === 'lines' ? GEAR : .35; off = [off[0] + (e.clientX - drag[0]) * g, off[1] + (e.clientY - drag[1]) * g]; drag = [e.clientX, e.clientY]; tell(); draw(); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });
$('rail').addEventListener('input', e => {
  const id = e.target.id; if (id === 'turn') turn = +e.target.value; else if (id === 'stretch') stretch = +e.target.value; else if (id === 'slide') { slide = +e.target.value; touched = true; } else return;
  tell(); draw();
});
$('rail').addEventListener('change', e => { if (e.target.name !== 'kind') return; kind = e.target.value; off = kind === 'lines' ? [0, 0] : [P * 6, P * 2]; slide = 0; $('slide').value = 0; if (kind !== 'lines') { turn = 0; $('turn').value = 0; } else if (!turn) { turn = 4; $('turn').value = 4; } tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); touched = true; const by = kind === 'lines' ? P * .02 : 1; off = [off[0] + d[0] * by, off[1] + d[1] * by]; tell(); draw(); });      // the arrow keys nudge the top sheet: a fiftieth of a line for lines, a pixel for rings and rays
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(bands(0, 1) === Infinity && Math.abs(bands(.01, 1) - 100) < .01 && Math.abs(bands(4 * Math.PI / 180, 1) - 1 / (2 * Math.sin(2 * Math.PI / 180))) < 1e-9, 'sheets that agree make no bands; turned by a small angle the bands stand one over the angle apart');
  console.assert(Math.abs(bands(0, 1.05) - 21) < 1e-9 && Math.abs(bands(0, .95) - 19) < 1e-9, 'stretched by a twentieth with no turn, the lines fall in step again every twenty-one');
  console.assert(Math.abs(Math.abs(lie(.02, 1)) - Math.PI / 2) < .02 && Math.abs(lie(0, 1.05)) < 1e-9, 'a small turn lays the bands across the lines; a stretch alone stands them upright with the lines');
  console.assert(phase(0, 1, 1, 0) === 1 && Math.abs(phase(.07, 1.05, 1, 0) - Math.cos(.07) / 1.05) < 1e-12 && Math.abs(phase(Math.PI / 2, 1, 0, 1) - 1) < 1e-12, 'the bands answer to the sheet\'s movement across its own ruling, counted in its own lines');
  console.assert(gain(.01, 1) > 99 && gain(.2, 1) < 6, 'the smaller the turn, the wider the bands and the greater the magnifying');
  console.log('MOIRE SELFTEST DONE', $('readout').textContent);
}
window.moire = { bands, lie, gain };
