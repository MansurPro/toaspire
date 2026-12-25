// Parity: a message of four bits sent with three more that say nothing new. Seven places in three overlapping circles: the four where
// circles overlap carry the message, and the three outer ones are set so that every circle holds an even number of ones. Spoil any one of the
// seven on the way and some circles turn odd. Exactly one place lies in just those circles and no others: that is the spoiled bit.
// Plain 2D canvas for the circles, HTML buttons for the bits. No libraries.

// Which circles each of the seven places lies in, as A = 1, B = 2, C = 4 added up: the middle, the three overlaps of two, then the three outer.
export const IN = [7, 3, 5, 6, 1, 2, 4];
// The three check bits for a message of four: each makes its own circle even.
export const checks = data => [1, 2, 4].map(c => IN.slice(0, 4).reduce((s, m, i) => s ^ (m & c ? data[i] : 0), 0));
// Which circles are odd, as A = 1, B = 2, C = 4 added up. Nought when all is well.
export const odd = bits => [1, 2, 4].reduce((s, c) => s + (IN.reduce((p, m, i) => p ^ (m & c ? bits[i] : 0), 0) ? c : 0), 0);
// The one place that lies in exactly the odd circles, or -1 when none is odd.
export const culprit = bits => IN.indexOf(odd(bits));

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d'), box = $('bits');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const KEY = 'parityBest', NAMES = ['A', 'B', 'C'], PLACE = ['the middle', 'where A and B overlap', 'where A and C overlap', 'where B and C overlap', 'the outer part of A', 'the outer part of B', 'the outer part of C'];
let best = 0; try { best = +JSON.parse(localStorage.getItem(KEY)) || 0; } catch { /* private window: no best kept */ }
let bits = [1, 0, 1, 1, 0, 0, 0], sent = false, found = -1, flipped = -1, run = 0, tries = 0, shown = '', spoken = '', geo = {};
const fix = () => { const c = checks(bits); bits = [...bits.slice(0, 4), ...c]; };
const circles = m => { const n = NAMES.filter((_, k) => m & (1 << k)); return n.length === 3 ? 'all three circles' : n.length === 2 ? `circles ${n[0]} and ${n[1]}` : n.length ? `circle ${n[0]}` : 'no circle'; };

function tell(line) {
  const text = `<span>mended in a row ${run}</span> <span>best ${best}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('go').textContent = sent && found < 0 ? 'Show me' : sent ? 'A new message' : 'Send it';
  const o = odd(bits), said = line ?? (!sent ? 'Set the four inner bits. The dashed outer three are check bits: they set themselves so every circle holds an even number of ones. Then send it.'
    : found >= 0 ? `Mended. The spoiled bit was ${PLACE[found]}: the only place that lies in ${circles(IN[found])}${IN[found] === 7 ? '' : ' and no other'}.`
      : `One of the seven, check bits included, now reads the other way. ${circles(o).replace(/^c/, 'C').replace(/^a/, 'A')} ${[1, 2, 4].includes(o) ? 'holds' : 'hold'} an odd number of ones. Tap the bit that puts that right.`);
  if (said !== spoken) $('said').textContent = spoken = said;
}
function draw() {
  const { cx, cy, r, d } = geo; if (!r) return; const o = odd(bits);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2;
  const C = [[cx - d * .87, cy - d * .5], [cx + d * .87, cy - d * .5], [cx, cy + d]];      // circles A, B and C: A upper left, B upper right, C below
  for (const c of C) { ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 7); ctx.stroke(); }
  const at = [[cx, cy], [cx, cy - d * .95], [cx - d * .82, cy + d * .47], [cx + d * .82, cy + d * .47], [C[0][0] - r * .42, C[0][1] - r * .36], [C[1][0] + r * .42, C[1][1] - r * .36], [C[2][0], C[2][1] + r * .52]];
  bits.forEach((b, i) => {
    const el = box.children[i]; el.style.left = `${at[i][0]}px`; el.style.top = `${at[i][1]}px`; el.textContent = b; el.classList.toggle('on', !!b); el.classList.toggle('found', i === found);
    el.disabled = sent ? found >= 0 : i > 3; el.setAttribute('aria-label', `${b}, ${i > 3 ? 'check bit, ' : ''}${PLACE[i]}${i === found ? ', the bit that was spoiled, now mended' : ''}`);
  });
  [[C[0][0] - r * .74, C[0][1] - r * .86], [C[1][0] + r * .74, C[1][1] - r * .86], [C[2][0] + r * .86, C[2][1] + r * .72]].forEach((p, k) => { const pin = $(`pin${k}`); pin.style.left = `${p[0]}px`; pin.style.top = `${p[1]}px`; const ones = IN.reduce((s, m, i) => s + (m & (1 << k) ? bits[i] : 0), 0); pin.textContent = `${NAMES[k]}: ${ones} ${ones === 1 ? 'one' : 'ones'}, ${ones % 2 ? 'odd' : 'even'}`; pin.classList.toggle('odd', ones % 2 === 1); });      // an odd circle's label is inverted
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, boxed = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, boxed ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !boxed ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = Math.min((bottom - top - 44) / 3.3, (right - left - 20) / 3.5), d = r * .62;      // the three circles together are about 3.3 radii high and 3.5 wide
  geo = { r, d, cx: (left + right) / 2, cy: (top + bottom) / 2 - d * .25 + 10 }; box.style.setProperty('--b', `${Math.max(22, Math.min(58, r * .3))}px`); draw();
}

// ---------- hands ----------
box.addEventListener('click', e => {
  const b = e.target.closest('.bit'); if (!b) return; const i = [...box.children].indexOf(b);
  if (!sent) { if (i > 3) return; bits[i] ^= 1; fix(); draw(); return tell(`The message is ${bits.slice(0, 4).join(' ')}, and the check bits make every circle even. Send it.`); }
  if (found >= 0) return;
  if (i === flipped) { bits[i] ^= 1; found = i; if (!tries) { run++; if (run > best) { best = run; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } } } draw(); tell(); $('go').focus({ preventScroll: true }); return; }
  tries++; run = 0; const o = odd(bits);
  tell(`Not that one. It lies in ${circles(IN[i])}: flipping it would leave ${circles(o ^ IN[i])} odd. Find the place in ${circles(o)}${o === 7 ? '' : ' and no other'}.`);
});
$('go').addEventListener('click', e => {
  if (e.detail > 1) return;      // a double click must not run on into Show me
  if (!sent) { fix(); flipped = Math.floor(Math.random() * 7); bits[flipped] ^= 1; sent = true; found = -1; tries = 0; draw(); tell(); box.focus({ preventScroll: true }); return; }      // focus goes to the group, not to a bit: no hint, and a held key guesses nothing
  if (found < 0) { bits[flipped] ^= 1; found = flipped; run = 0; draw(); return tell(`It was ${PLACE[flipped]}: the only place in ${circles(IN[flipped])}${IN[flipped] === 7 ? '' : ' and no other'}. Shown, so the run starts again.`); }
  sent = false; found = flipped = -1; bits = [...Array.from({ length: 4 }, () => Math.round(Math.random())), 0, 0, 0]; fix(); draw(); tell();
});
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
box.innerHTML = bits.map((_, i) => `<button type="button" class="bit${i > 3 ? ' check' : ''}"></button>`).join('');
fix(); tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  let ok = true; for (let w = 0; w < 16; w++) { const data = [0, 1, 2, 3].map(k => (w >> k) & 1), word = [...data, ...checks(data)]; if (odd(word) !== 0 || culprit(word) !== -1) ok = false; for (let f = 0; f < 7; f++) { const got = word.map((b, i) => (i === f ? b ^ 1 : b)); if (culprit(got) !== f) ok = false; } }
  console.assert(ok, 'every one of the sixteen messages goes out with all three circles even, and whichever of its seven bits is spoiled is the one found');
  console.assert(new Set(IN).size === 7 && IN.every(m => m > 0 && m < 8) && checks([1, 0, 1, 1]).join() === '0,0,1' && odd([1, 0, 1, 1, 0, 0, 0]) === 4, 'the seven places are the seven ways of lying in some of three circles');
  const two = [1, 0, 1, 1, 0, 0, 1].map((b, i) => (i < 2 ? b ^ 1 : b)); console.assert(culprit(two) !== 0 && culprit(two) !== 1 && odd(two) !== 0, 'two spoiled bits are noticed, and the wrong one is blamed: the code mends one');
  console.log('PARITY SELFTEST DONE', $('readout').textContent);
}
window.parity = { IN, checks, odd, culprit };
