// Pinhole: a box with a hole in it is a camera. Every point of the subject sends a narrow pencil of light through the hole to its own place on the back.
// A wide hole lets each point smear into a spot as wide as the hole. A narrow one sharpens it, until the light itself begins to spread in passing
// through, and the picture softens again. Somewhere between is the best a box can do.
// Plain 2D canvas, no libraries. Millimetres.

export const WAVE = .00055, FAR = 2000, CARD = 300;                        // green light; how far off the card stands; how tall the card is
// The spot one point of the subject makes on the back: from the width of the hole, from the spreading of the light, and both together.
export const shadow = (hole, depth) => hole * (1 + depth / FAR);
export const spread = (hole, depth) => 2.44 * WAVE * depth / hole;
export const spot = (hole, depth) => Math.hypot(shadow(hole, depth), spread(hole, depth));
// The hole that makes the smallest spot in a box this deep.
export const best = depth => Math.sqrt(2.44 * WAVE * depth / (1 + depth / FAR));
// How big the card comes out, and how long the shutter stays open in full sun on slow film (the sunny-sixteen rule).
export const picture = depth => CARD * depth / FAR;
export const seconds = (hole, depth) => (depth / hole / 16) ** 2 / 100;
export const time = s => s < .4 ? `1/${Math.round(1 / s)} s` : s < 90 ? `${s < 10 ? s.toFixed(1) : Math.round(s)} s` : `${Math.round(s / 60)} min`;
// The card: four groups of four bars, each group finer than the last by the square root of two. How many of them one point's spot has run together.
export const PITCH = [40, 28, 20, 14];
export const lost = (hole, depth) => PITCH.filter(p => spot(hole, depth) >= p * depth / FAR / 2).length;

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const WIDE = 20, CARDW = 540, mm = v => v < .3 ? v.toFixed(3) : v.toFixed(2);      // the hole and the spots are drawn this many times too wide in the diagram; the loupe takes in this much of the card, whatever the box's depth
let hole = 2, depth = 150, shown = '', spoken = '', geo = {};

function tell() {
  const sp = spot(hole, depth), b = best(depth), gone = lost(hole, depth), text = `<span>hole ${mm(hole)} mm</span> <span>each point a spot ${sp.toFixed(2)} mm wide</span> <span>${time(seconds(hole, depth))} in full sun</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('holev').textContent = `${mm(hole)} mm`; $('hole').setAttribute('aria-valuetext', `${mm(hole)} millimetres; spot ${sp.toFixed(2)} millimetres; ${4 - gone} of 4 groups of bars part`);
  $('depthv').textContent = `${depth} mm`; $('depth').setAttribute('aria-valuetext', `${depth} millimetres; the card comes out ${picture(depth).toFixed(1)} millimetres tall`);
  $('pinLoupe').textContent = `the back of the box through a loupe, ${(CARDW * depth / FAR).toFixed(0)} mm across`;
  const line = Math.abs(hole - b) / b < .12 ? 'As sharp as this box gets: the width of the hole and the spreading of the light are in balance. A deeper box does better.'
    : hole > b ? 'The hole is wide and the picture bright, but every point lands as a spot, and bars closer than a spot run together. Ink is wherever any light lands.'
      : 'The hole is so narrow that the light spreads in squeezing through it. The picture softens again, and it is dim.';
  if (line !== spoken) $('said').textContent = spoken = line;                 // one of three sentences, changed only when the state does
  canvas.setAttribute('aria-label', `Through a loupe, the back of a pinhole camera: the letter F and four groups of bars from a card two metres off, upside down and turned about, each point of it spread into a spot ${sp.toFixed(2)} millimetres wide, so that ${4 - gone} of the four groups of bars can still be counted. Beside it a diagram of the box, ${depth} millimetres deep, with pencils of light from the top and foot of the card crossing at the hole and spreading to their spots on the back.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, tall = W < H * 1.35, R = tall ? Math.min(W / 2 - 4, H * .3) : Math.min((H - 30) / 2, W * .23);
  geo = tall ? { lx: left + W / 2, ly: top + R + 24, R, dx: left, dy: top + 2 * R + 46, dw: W, dh: H - 2 * R - 60 } : { lx: left + R + 10, ly: top + H / 2 + 10, R, dx: left + 2 * R + 60, dy: top + 20, dw: W - 2 * R - 70, dh: H - 30 };
  draw();
}
function draw() {
  const { lx, ly, R, dx, dy, dw, dh } = geo; if (!R) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineJoin = ctx.lineCap = 'round';
  // ----- the loupe: the camera's back, as much of it as holds the card's picture. The card arrives upside down and turned about, and every edge of it is pushed out by half of one point's spot. -----
  const m = depth / FAR, z = 2 * R / (CARDW * m), grow = spot(hole, depth) / m;      // loupe pixels to a millimetre of the back; the spot in the card's own millimetres
  ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, R - 1, 0, 7); ctx.clip(); ctx.translate(lx, ly); ctx.rotate(Math.PI); ctx.scale(m * z, m * z); ctx.translate(-44, 0);      // card millimetres from here on, the card's middle at the centre
  ctx.lineWidth = grow; const slab = (x, y, w, h) => { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke(); };      // a shape and everything within half a spot of it: ink wherever any light lands
  slab(-160, -130, 22, 260); slab(-160, -130, 100, 22); slab(-160, -20, 75, 22);      // the letter F, 260 mm tall
  [[40, -30, -130], [28, 150, -130], [20, -30, 20], [14, 90, 20]].forEach(([pitch, x, y]) => { for (let b = 0; b < 4; b++) slab(x + b * pitch, y, pitch / 2, 110); });      // four groups of four bars
  ctx.restore(); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx, ly, R, 0, 7); ctx.stroke();
  // ----- the diagram: the card far off at the left, the box at the right, the hole drawn far too wide so the pencils can be seen -----
  const k = Math.min(dw * .52 / 300, dh / 230), bx = dx + dw - 300 * k - 8, by = dy + dh / 2, back = bx + depth * k, gap = hole * WIDE * k / 2, cx = dx + 26, ch = Math.min(70 * k, dh * .3);
  const line = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); ctx.stroke(); };
  line(bx, by - 100 * k, bx, by - gap); line(bx, by + gap, bx, by + 100 * k); line(bx, by - 100 * k, back, by - 100 * k); line(bx, by + 100 * k, back, by + 100 * k); line(back, by - 100 * k, back, by + 100 * k);      // the box: a front with a gap in it, top, bottom and back
  line(cx, by - ch, cx, by + ch); line(cx, by - ch, cx + 16, by - ch); line(cx, by - ch * .4, cx + 11, by - ch * .4);      // the card, an F on its stick
  const mid = (cx + bx) / 2; ctx.fillStyle = GROUND; ctx.fillRect(mid - 9, by - ch - 14, 18, 2 * ch + 28); ctx.fillStyle = INK; line(mid - 7, by + ch + 10, mid - 1, by - ch - 10); line(mid + 1, by + ch + 10, mid + 7, by - ch - 10);      // a break: the card is two metres off
  const half = spot(hole, depth) * WIDE * k / 2;                               // half of one point's spot, as much too wide as the hole is
  for (const [y, dash] of [[by - ch, []], [by + ch, [5, 6]]]) {            // a pencil from the top of the card and one, dashed, from its foot: each through both lips of the hole, and on to the two edges of its spot on the back
    const land = by + (by - y) * (back - bx) / (bx - cx); ctx.setLineDash(dash);
    [[by - gap, land - half], [by + gap, land + half]].forEach(([e, end]) => { line(cx, y, mid - 9, y + (e - y) * (mid - 9 - cx) / (bx - cx)); line(mid + 9, y + (e - y) * (mid + 9 - cx) / (bx - cx), bx, e); line(bx, e, back, end); });
    ctx.setLineDash([]); line(back + 7, land - half, back + 7, land + half); line(back + 3, land - half, back + 11, land - half); line(back + 3, land + half, back + 11, land + half);      // the spot, bracketed just behind the back
  }
  const pin = (id, x, y) => { $(id).style.left = `${x}px`; $(id).style.top = `${y}px`; };
  pin('pinLoupe', Math.max(lx, $('pinLoupe').offsetWidth / 2 + 6), ly - R - 10); pin('pinCard', cx, by - ch - 10); pin('pinHole', bx, by + 100 * k + 8); pin('pinBack', back, by - 100 * k - 6);
}

// ---------- hands ----------
$('rail').addEventListener('input', e => {
  if (e.target.id === 'hole') hole = .1 * 30 ** (+e.target.value / 100); else if (e.target.id === 'depth') depth = +e.target.value; else return;      // the hole's range runs by ratio, 0.1 to 3 mm
  tell(); draw();
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
$('hole').value = Math.round(Math.log(hole / .1) / Math.log(30) * 100); tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  for (const d of [50, 150, 300]) { const b = best(d); console.assert(spot(b, d) < spot(b * 1.2, d) && spot(b, d) < spot(b / 1.2, d) && Math.abs(shadow(b, d) - spread(b, d)) < 1e-9, 'at the best hole the two causes of blur are equal, and either side of it the spot is bigger'); }
  console.assert(Math.abs(best(150) - .433) < .003 && Math.abs(spot(3, 150) - 3.225) < .01 && spot(.1, 150) > 2, 'a 150 mm box wants a hole under half a millimetre; three millimetres smears and a tenth spreads');
  console.assert(picture(150) === 22.5 && picture(300) === 2 * picture(150) && Math.abs(seconds(1, 150) / seconds(2, 150) - 4) < 1e-9, 'a deeper box makes a bigger picture, and half the hole takes four times as long');
  console.assert(lost(3, 150) === 4 && lost(best(150), 150) === 1 && lost(best(300), 300) === 0 && lost(best(50), 50) === 3, 'a wide hole loses every group; the best hole keeps three of four in a 150 mm box, all four in a deep one and one in a shallow one');
  console.assert(time(1) === '1.0 s' && time(.3) === '1/3 s' && time(1 / 60) === '1/60 s' && time(4.33) === '4.3 s' && time(45) === '45 s' && time(600) === '10 min', 'exposures in a photographer\'s words');
  console.log('PINHOLE SELFTEST DONE', $('readout').textContent);
}
window.pinhole = { shadow, spread, spot, best, picture, seconds, time, get hole() { return hole; }, get depth() { return depth; } };
