// Shuffle: a pack of fifty-two cards drawn as a plot, each card a dot: across is where it lies in the pack, up is which card it is. A new
// pack is a straight line. A riffle cuts the pack and lets the two halves fall together, which can never do more than double the number of
// rising runs in it; a thrown pack has about twenty-six; so four riffles cannot mix a pack, and in fact it takes about seven. And eight riffles done
// perfectly, card for card, put the pack back exactly as it was. Plain 2D canvas, no libraries. Cards are numbered 1 to 52; a pack is top first.

export const N = 52, fresh = () => Array.from({ length: N }, (_, i) => i + 1);
// An honest riffle: cut near the middle (each card to the left or right hand on a fair toss), then let cards fall from one hand or the
// other, each hand as likely to drop next as it has cards left.
export function riffle(pack, rnd = Math.random) {
  let cut = 0; for (let i = 0; i < pack.length; i++) if (rnd() < .5) cut++;
  const a = pack.slice(0, cut), b = pack.slice(cut), out = []; let i = 0, j = 0;
  while (i < a.length || j < b.length) { if (rnd() * (a.length - i + b.length - j) < a.length - i) out.push(a[i++]); else out.push(b[j++]); }
  return out;
}
// A perfect riffle: cut exactly in half and alternate, top card staying on top.
export const perfect = pack => { const h = pack.length / 2, out = []; for (let i = 0; i < h; i++) out.push(pack[i], pack[h + i]); return out; };
// The number of rising runs: read the cards in order 1, 2, 3 and so on, and start a new run each time the next card lies above the last one in the pack.
export function runs(pack) { const at = []; pack.forEach((c, i) => { at[c] = i; }); let r = 1; for (let c = 2; c <= pack.length; c++) if (at[c] < at[c - 1]) r++; return r; }

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const MARK = 27, nth = k => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;      // the card followed: the top of the lower half, which every riffle moves
let pack = fresh(), honest = 0, exact = 0, asked = -Infinity, shown = '', spoken = '', geo = {};

function tell(line) {
  const r = runs(pack), total = honest + exact, text = `<span>${total} ${total === 1 ? 'riffle' : 'riffles'}</span> <span>${r} rising ${r === 1 ? 'run' : 'runs'}</span> <span>a thrown pack has about 26</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const back = pack.every((c, i) => c === i + 1), where = pack.indexOf(MARK) + 1;
  const said = line ?? (total === 0 ? 'A new pack. The line joins each card to the next in number while that one lies further down the pack: one rising run. Riffle it.'
    : back ? `Back in order after ${exact} perfect riffles. Each one sends every card to a fixed new place, and eight of them bring all fifty-two home.`
      : !honest ? `${exact} perfect ${exact === 1 ? 'riffle' : 'riffles'}: ${r} runs, in an exact pattern. The count alone proves nothing, for nothing here is chance. ${8 - exact % 8} more and the pack is back in order.`
        : total < 5 ? `${total} ${total === 1 ? 'riffle' : 'riffles'} can make at most ${2 ** total} runs, and a thrown pack has about 26: the stripes still show. Riffle again.`
          : honest >= 7 && r >= 22 ? `As many runs as a thrown pack, after ${honest} honest riffles: about seven is what it takes. The marked card now lies ${nth(where)} from the top.`
            : r >= 22 ? `${total} riffles: ${r} runs, near a thrown pack's 26, but the count is not the whole of it. The order still shows in subtler ways until about seven.`
              : `${total} riffles: ${r} runs. The stripes are going, but a sharp eye could still find them. Riffle again.`);
  if (said !== spoken) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A plot of a pack of fifty-two cards after ${total} riffles: a dot for each card, across by where it lies in the pack and up by which card it is, with a line joining each rising run. ${r === 1 ? 'The dots lie on one straight rising line.' : !honest ? `The dots lie in an exact pattern of ${r} rising lines.` : r <= 8 ? `The dots lie on ${r} rising lines.` : `The dots are scattered, in ${r} short runs.`}`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = Math.min(right - left - 70, bottom - top - 60, 620); geo = { s, x0: (left + right) / 2 - s / 2 + 12, y0: (top + bottom) / 2 + s / 2 - 12 }; draw();
}
function draw() {
  const { s, x0, y0 } = geo; if (!s) return; const k = s / (N + 1), r = Math.max(2.5, Math.min(6, k * .36));
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0 - s); ctx.lineTo(x0, y0); ctx.lineTo(x0 + s, y0); ctx.stroke();      // the two axes
  const at = []; pack.forEach((c, i) => { at[c] = i; }); ctx.beginPath(); for (let c = 1; c < N; c++) if (at[c + 1] > at[c]) { ctx.moveTo(x0 + (at[c] + 1) * k, y0 - c * k); ctx.lineTo(x0 + (at[c + 1] + 1) * k, y0 - (c + 1) * k); } ctx.stroke();      // a rising run: each card joined to the next in number while that one lies further down the pack
  pack.forEach((c, i) => { ctx.fillStyle = c === MARK ? PIECE : INK; ctx.beginPath(); ctx.arc(x0 + (i + 1) * k, y0 - c * k, c === MARK ? r + 2.5 : r, 0, 7); ctx.fill(); if (c === MARK) ctx.stroke(); });      // the playing piece: one card to follow through the shuffles
  $('pinX').style.left = `${x0 + s / 2}px`; $('pinX').style.top = `${y0 + 10}px`; $('pinY').style.left = `${x0 - 18}px`; $('pinY').style.top = `${y0 - s / 2}px`;
}

// ---------- hands ----------
$('rail').addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'go') { pack = riffle(pack); honest++; asked = -Infinity; }
  else if (id === 'exact') { pack = perfect(pack); exact++; asked = -Infinity; }
  else if (id === 'again') { if (honest + exact > 2 && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to open a new pack: ${honest + exact} riffles will be undone.`); } pack = fresh(); honest = exact = 0; asked = -Infinity; }
  else return;
  tell(); draw();
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let p = fresh(), ok = runs(p) === 1; for (let k = 1; k <= 9; k++) { p = riffle(p, rnd); if (runs(p) > 2 ** k || p.length !== N || new Set(p).size !== N) ok = false; } console.assert(ok && runs(p) > 18, 'a riffle keeps every card and can at most double the rising runs; nine of them leave about as many runs as chance');
  let q = fresh(); for (let k = 0; k < 8; k++) { q = perfect(q); if (k < 7 && q.every((c, i) => c === i + 1)) ok = false; } console.assert(ok && q.every((c, i) => c === i + 1) && perfect(fresh())[1] === 27 && runs(perfect(fresh())) === 2, 'eight perfect riffles, and no fewer, put the pack back in order; one makes two runs');
  let sum = 0; for (let t = 0; t < 400; t++) { const d = fresh(); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } sum += runs(d); } console.assert(Math.abs(sum / 400 - 26.5) < .6 && runs([2, 1, 3]) === 2 && runs([3, 2, 1]) === 3, 'a pack in random order has about twenty-six and a half rising runs');
  console.log('SHUFFLE SELFTEST DONE', $('readout').textContent);
}
window.shuffle = { fresh, riffle, perfect, runs };
