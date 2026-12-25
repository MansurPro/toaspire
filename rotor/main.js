// Rotor: a cipher machine laid open. A key sends current in at one side; it runs through three wired wheels, is turned back by a fourth plate,
// and returns through the same wheels by another way to light a lamp. Before each letter the wheels step on like a mileometer, so the same key
// seldom lights the same lamp twice. Because the current comes back the way it could have gone, the machine deciphers what it enciphered.
// The wirings are this page's own, shuffled from fixed seeds. No libraries.

export const A = 26, LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const shuffle = seed => { const p = Array.from({ length: A }, (_, i) => i); let s = seed; for (let i = A - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1);[p[i], p[j]] = [p[j], p[i]]; } return p; };
// Three wheels, each a scrambling of the twenty-six contacts; and a turning plate that joins the contacts in thirteen pairs.
export const WHEELS = [shuffle(7), shuffle(40), shuffle(911)], BACK = WHEELS.map(w => { const inv = []; w.forEach((v, i) => { inv[v] = i; }); return inv; });
export const PLATE = (() => { const order = shuffle(2024), pair = []; for (let i = 0; i < A; i += 2) { pair[order[i]] = order[i + 1]; pair[order[i + 1]] = order[i]; } return pair; })();
// Through one wheel standing at a given place: in at contact c on one face, out at another on the other face.
const mod = n => ((n % A) + A) % A;
export const through = (w, at, c, back) => mod((back ? BACK[w] : WHEELS[w])[mod(c + at)] - at);
// The wheels step before each letter: the right one always, each other when the one to its right comes round to A.
export function step([l, m, r]) { r = mod(r + 1); if (r === 0) { m = mod(m + 1); if (m === 0) l = mod(l + 1); } return [l, m, r]; }
// The whole path of the current for a key, with the wheels standing as given: the contact it is at after each stage.
export function path(at, key) {
  const p = [key]; let c = key;
  for (const w of [2, 1, 0]) { c = through(w, at[w], c); p.push(c); }      // right wheel, middle, left
  c = PLATE[c]; p.push(c);
  for (const w of [0, 1, 2]) { c = through(w, at[w], c, true); p.push(c); }  // and back: left, middle, right
  return p;
}
// A message through the machine from a starting place.
export function run(text, start) { let at = [...start], out = ''; for (const ch of text) { const k = LETTERS.indexOf(ch); if (k < 0) continue; at = step(at); out += LETTERS[path(at, k)[7]]; } return out; }

const $ = id => document.getElementById(id), canvas = $('wiring'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], FULL = 60, word = p => p.map(v => LETTERS[v]).join('');
const fives = s => [...s].map((ch, i) => `<b${i % 5 === 4 ? ' class="gap"' : ''}>${ch}</b>`).join('') || '—';      // every letter in its own cell, so typed and lit stand in columns; a wider gap after each five
let start = [0, 0, 0], at = [0, 0, 0], typed = '', lit = '', last = '', lastSet = '', live = null, shown = '', prev = -1;

function tell(line) {
  const text = `<span>set at ${word(start)}</span> <span>now ${word(at)}</span> <span>${typed.length} ${typed.length === 1 ? 'letter' : 'letters'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  ['l', 'm', 'r'].forEach((id, i) => { $(id).textContent = LETTERS[at[i]]; $(id).setAttribute('aria-label', `${['Left', 'Middle', 'Right'][i]} wheel stands at ${LETTERS[at[i]]}`); });
  $('typed').innerHTML = fives(typed); $('lit').innerHTML = fives(lit); $('last').innerHTML = fives(last); $('lastrow').hidden = $('last').hidden = !last; $('lastrow').textContent = `lit last time, set at ${lastSet}`;
  for (const b of $('lamps').querySelectorAll('span')) b.classList.toggle('on', !!live && b.textContent === LETTERS[live[7]]);
  for (const b of $('keys').querySelectorAll('button')) b.classList.toggle('down', !!live && b.textContent === LETTERS[live[0]]);
  if (line) $('said').textContent = line;
  canvas.setAttribute('aria-label', `The machine's wiring laid open: three wheels of twenty-six wires each and a turning plate at the left, the wheels standing at ${word(at)}. ${live ? `Current from the key ${LETTERS[live[0]]} runs through the right, middle and left wheels to ${LETTERS[live[3]]}, is turned back as ${LETTERS[live[4]]}, and returns to light ${LETTERS[live[7]]}.` : 'No key is down.'}`);
}
function size() { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = r.width * dpr; canvas.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); }
function draw() {
  const { width: W, height: H } = canvas.getBoundingClientRect(); if (!W) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, W, H); ctx.lineJoin = ctx.lineCap = 'round';
  const top = 8, row = (H - 16) / (A - 1), y = c => top + c * row, tail = W < 500 ? 52 : 74, gap = (W - tail) * .045, plateW = (W - tail) * .07, wheelW = (W - tail - plateW - 4 * gap - 8) / 3, x0 = i => 4 + plateW + gap + i * (wheelW + gap);      // the plate at the left, then the left, middle and right wheels, each with a gap of open air to the next
  const line = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); ctx.stroke(); };
  ctx.strokeStyle = INK; ctx.lineWidth = 1;                                 // every wire of every wheel, as it lies with the wheel where it stands: hairlines, so twenty-six of them can cross and still be followed
  for (let w = 0; w < 3; w++) for (let c = 0; c < A; c++) line(x0(w) + wheelW, y(c), x0(w), y(through(w, at[w], c)));
  for (let c = 0; c < A; c++) if (PLATE[c] > c) { const d = Math.max(.3, (PLATE[c] - c) / A) * plateW; ctx.beginPath(); ctx.moveTo(4 + plateW, y(c)); ctx.bezierCurveTo(4 + plateW - d * 1.3, y(c), 4 + plateW - d * 1.3, y(PLATE[c]), 4 + plateW, y(PLATE[c])); ctx.stroke(); }      // the plate: thirteen loops, each joining two contacts
  ctx.lineWidth = 2; for (let w = 0; w < 3; w++) { line(x0(w), top - 6, x0(w), H - 2); line(x0(w) + wheelW, top - 6, x0(w) + wheelW, H - 2); } line(4 + plateW, top - 6, 4 + plateW, H - 2);      // the faces of the wheels and of the plate
  ['l', 'm', 'r'].forEach((id, i) => { $(id).closest('.win').style.left = `${x0(i) + wheelW / 2}px`; });      // each window stands over its own wheel
  $('pinKey').hidden = $('pinLamp').hidden = !live; if (!live) return;
  ctx.strokeStyle = PIECE; ctx.lineWidth = 3;                               // the playing piece: where the current runs, out along the solid line and back along the dashed
  const xs = [W - tail + 8, x0(2) + wheelW, x0(2), x0(1) + wheelW, x0(1), x0(0) + wheelW, x0(0), 4 + plateW], out = [live[0], live[0], live[1], live[1], live[2], live[2], live[3], live[3]], back = [live[7], live[7], live[6], live[6], live[5], live[5], live[4], live[4]];
  ctx.beginPath(); xs.forEach((x, i) => ctx[i ? 'lineTo' : 'moveTo'](x, y(out[i]))); ctx.stroke();
  ctx.setLineDash([7, 6]); ctx.beginPath(); xs.forEach((x, i) => ctx[i ? 'lineTo' : 'moveTo'](x, y(back[i]))); ctx.stroke();
  const d = Math.max(.3, Math.abs(live[4] - live[3]) / A) * plateW; ctx.beginPath(); ctx.moveTo(4 + plateW, y(live[3])); ctx.bezierCurveTo(4 + plateW - Math.abs(d) * 1.3, y(live[3]), 4 + plateW - Math.abs(d) * 1.3, y(live[4]), 4 + plateW, y(live[4])); ctx.stroke(); ctx.setLineDash([]);
  const pin = (id, c, words) => { $(id).textContent = words; $(id).style.left = `${W - tail + 12}px`; $(id).style.top = `${y(c)}px`; };      // the two ends named: where the key feeds in, and where the lamp is fed
  pin('pinKey', live[0], `${LETTERS[live[0]]} key`); pin('pinLamp', live[7], `${LETTERS[live[7]]} lamp`);
}

// ---------- hands ----------
function key(k) {
  if (typed.length >= FULL) return tell(`The tape is full at ${FULL} letters. Wind back to go on.`);
  const again = k === prev; prev = k; at = step(at); live = path(at, k); typed += LETTERS[k]; lit += LETTERS[live[7]];
  const decoding = last && last.startsWith(typed), K = LETTERS[k], L = LETTERS[live[7]];
  tell(decoding && typed === last ? `${K} lit ${L}. There is the message back on the lamps: the same setting turns the cipher into plain again.`
    : `${K} lit ${L}.${decoding ? '' : again ? ' The same key, but the right wheel has stepped and every wire in it has moved up one, so the current goes another way.' : typed.length === 1 ? ` Press ${K} again and see what the wheel's step does.` : typed.length === 5 && !last ? ' Wind back when you like, then type the lit letters in to read your message again.' : ''}`); draw();
}
const bank = () => { if (lit && !(last && last.startsWith(typed))) { last = lit; lastSet = word(start); } };      // what just came out is kept, with its setting, unless it was the last message being read back
$('keys').addEventListener('click', e => { const b = e.target.closest('button'); if (b) key(LETTERS.indexOf(b.textContent)); });
addEventListener('keydown', e => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input, select, textarea')) return;
  const ch = e.key.length === 1 && LETTERS.includes(e.key.toUpperCase()) ? e.key.toUpperCase() : /^Key[A-Z]$/.test(e.code) && e.key.length === 1 ? e.code[3] : '';      // on a keyboard with other letters, the key's place stands for its Latin letter
  if (!ch) return; e.preventDefault(); key(LETTERS.indexOf(ch));
});
$('windows').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.w, by = +b.dataset.by;
  bank(); at[i] = mod(at[i] + by); start = [...at]; typed = lit = ''; live = null; prev = -1; tell(`The wheels are set at ${word(at)}: that is the key to the cipher. Whoever has the same machine and the same three letters can read it.`); draw();
});
$('rail').addEventListener('submit', e => {
  e.preventDefault(); bank(); at = [...start]; typed = lit = ''; live = null; prev = -1;
  tell(last ? `Wound back to ${word(start)}. Type in the letters that lit last time and watch the lamps.` : 'Wound back to the setting.'); draw();
});
addEventListener('resize', size); new ResizeObserver(size).observe(canvas);
$('keys').innerHTML = '<p class="lab" aria-hidden="true">keys</p>' + ROWS.map(r => `<div>${[...r].map(ch => `<button type="button" class="key" aria-label="Key ${ch}">${ch}</button>`).join('')}</div>`).join('');
$('lamps').innerHTML = '<p class="lab">lamps</p>' + ROWS.map(r => `<div>${[...r].map(ch => `<span>${ch}</span>`).join('')}</div>`).join('');
tell('Press a key, on the page or your own keyboard, and follow the current: in at the right, through three wheels, turned back, and out to a lamp.'); size();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(WHEELS.every(w => new Set(w).size === A) && PLATE.every((p, i) => p !== i && PLATE[p] === i), 'each wheel joins every contact to one other, and the plate joins them in thirteen pairs');
  for (const pos of [[0, 0, 0], [3, 25, 11], [25, 25, 25]]) for (let k = 0; k < A; k++) { const p = path(pos, k); console.assert(p[7] !== k && path(pos, p[7])[7] === k && p.length === 8, 'no key lights its own lamp, and the lamp\'s key lights the first key\'s lamp: the machine is its own undoing'); }
  console.assert(step([0, 0, 24]).join() === '0,0,25' && step([0, 0, 25]).join() === '0,1,0' && step([0, 25, 25]).join() === '1,0,0', 'the wheels step like a mileometer');
  const plain = 'MEETMEBYTHEQUAYATNINE', secret = run(plain, [12, 2, 10]); console.assert(secret !== plain && secret.length === plain.length && run(secret, [12, 2, 10]) === plain && run(secret, [12, 2, 11]) !== plain, 'a message comes back from the same setting and from no other');
  console.assert(run('AAAAAA', [0, 0, 0]).length === 6 && new Set(run('AAAAAAAAAAAA', [0, 0, 0])).size > 4, 'the same key pressed again and again lights different lamps');
  console.log('ROTOR SELFTEST DONE', $('readout').textContent);
}
window.rotor = { WHEELS, PLATE, through, step, path, run, key, get at() { return at; } };
