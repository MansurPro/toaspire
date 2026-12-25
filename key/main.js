// Key: a telegraph key and the inker at the far end of the line. Hold the key and the pen is on the paper; let go and it lifts. A short mark is a dot,
// a long one a dash, and the gaps say where a letter ends. The tape shows your hand exactly as you sent it; the page reads it back and says how even it was.
// Plain 2D canvas and WebAudio, no libraries. Times in seconds; a unit is one dot.

export const CODE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
const BACK = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k]));
// A mark of this many units is a dot or a dash; the rule is one and three, and the line between them is drawn at two.
export const mark = units => (units < 2 ? '.' : '-');
// A silence of this many units ends nothing, a letter, or a word: the rule is one, three and seven.
export const gap = units => (units < 3 ? '' : units < 6 ? 'letter' : 'word');
// A word's length in units, sent by the book: a dot one, a dash three, one between marks and three between letters. And the pace a sending of it comes to.
export const units = word => [...word].reduce((n, ch, i) => n + [...CODE[ch]].reduce((m, k) => m + (k === '.' ? 1 : 3), 0) + CODE[ch].length - 1 + (i ? 3 : 0), 0);
export const pace = (word, seconds) => 1.2 * units(word) / seconds;
// The letter a run of marks spells, or nothing.
export const letter = marks => BACK[marks] || '';
// How long a dot lasts at so many words a minute.
export const unit = wpm => 1.2 / wpm;
// A hand measured: the middling dash against the middling dot. Three is the rule.
export function fist(marks) {
  const mid = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)], dots = marks.filter(m => mark(m) === '.'), dashes = marks.filter(m => mark(m) === '-');
  return dots.length && dashes.length ? mid(dashes) / mid(dots) : 0;
}
export const WORDS = ['SOS', 'TEA', 'SEND', 'MORE', 'INK', 'NOON', 'WIRE', 'EAST', 'TIDE', 'KEY', 'MAST', 'ROPE', 'STOP', 'QUAY', 'JIB', 'FLAX', 'VOW', 'ZINC', 'HUG'];

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), KEYB = 'keyPace', speed = () => 14 / unit(wpm);      // the tape runs fourteen pixels to a unit, so a dot comes out square
let wpm = 8, read1 = [], awayAt = 0, word = '', at = 0, wrong = 0, started = 0, total = 0, down = 0, last = 0, marks = [], run = '', tape = [], heard = '', state = 'ready', sound = true, shown = '', spoken = '', away = false, geo = {}, pick = Math.floor(Math.random() * WORDS.length);
let best = null; try { best = JSON.parse(localStorage.getItem(KEYB)); } catch { /* private window: no best kept */ }
let audio = null, tone = null;
const now = () => performance.now() / 1000;

function buzz(on) {
  if (!sound) return;
  try { audio ||= new AudioContext(); if (!tone) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 620; g.gain.value = 0; o.connect(g).connect(audio.destination); o.start(); tone = g; } audio.resume(); tone.gain.setTargetAtTime(on ? .16 : 0, audio.currentTime, .004); } catch { /* no sound here: the tape still shows the hand */ }
}
const said = ch => CODE[ch].replace(/\./g, 'dot ').replace(/-/g, 'dash ').trim(), shownCode = () => $('hint').getAttribute('aria-pressed') === 'true';
function tell(line) {
  const text = `<span>${word.slice(0, at)}${at < word.length ? `<u>${word[at]}</u>` : ''}${word.slice(at + 1)}</span> <span>${wrong} misread</span> <span>${typeof best === 'number' ? `best ${best.toFixed(1)} words a minute` : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('copy').innerHTML = [...word].map((ch, i) => (i === at && state !== 'done' ? `<u>${ch}</u>` : ch)).join('');
  $('code').innerHTML = shownCode() ? [...word].map((ch, i) => `<span${i === at && state !== 'done' ? ' class="now"' : ''}>${CODE[ch].replace(/\./g, '·').replace(/-/g, '–')}</span>`).join('') : ''; $('heard').textContent = heard || '—';
  $('next').textContent = state === 'done' ? 'Another word' : 'Skip this word';
  if (line) { if (line === spoken) $('said').textContent = ''; $('said').textContent = spoken = line; }      // a second identical misreading is still said
  canvas.setAttribute('aria-label', `A telegraph key, ${down ? 'held down' : 'up'}, and a paper tape running from the inker with the marks of your hand on it. The word to send is ${word}; ${heard ? `read back so far: ${heard}` : 'nothing read back yet'}.`);
}
function fresh(line) {
  pick = (pick + 1) % WORDS.length; word = WORDS[pick]; at = 0; wrong = 0; marks = []; run = ''; heard = ''; state = 'ready'; total = 0;
  tell(line ?? `Send ${word}. Hold the key or the space bar: short for a dot, long for a dash, and a clear pause after each letter. First ${word[0]}${shownCode() ? `: ${said(word[0])}` : ''}.`); draw();
}
// The letter just finished is read, written under its marks on the tape, and judged.
function read() {
  if (!run) return; const got = letter(run), want = word[at]; read1.push([(runFrom + last) / 2, got || '?']); if (read1.length > 14) read1.shift(); const was = run; run = '';
  heard += got || '?';
  if (got === want) { at++; if (at === word.length) return finish(); return tell(`${got}. Now ${word[at]}${shownCode() ? `: ${said(word[at])}` : ''}.`); }
  wrong++; tell(CODE[want].startsWith(was) ? `You paused inside the letter: that read as ${got || 'nothing'}, the start of ${want}. Keep the marks of ${want} close together: ${said(want)}.` : `That read as ${got || 'no letter at all'}, not ${want}. ${want} is ${said(want)}. Send it again.`);
}
function finish() {
  state = 'done'; total = last - started; const got = pace(word, total), ratio = fist(marks), better = !wrong && (typeof best !== 'number' || got > best);
  if (better) { best = Math.round(got * 10) / 10; try { localStorage.setItem(KEYB, JSON.stringify(best)); } catch { /* not kept */ } }
  tell(`${word} sent in ${total.toFixed(1)} s: ${got.toFixed(1)} words a minute, ${wrong} misread.${ratio ? ` Your dashes ran ${ratio.toFixed(1)} dots long; three is the rule.` : ''}${better ? ' Your best.' : wrong ? ' Only a clean sending counts for the best.' : ''}`);
}
let runFrom = 0;
function press(on) {
  if (state === 'done' || on === !!down) return; const t = now();
  if (on) { if (run && gap((t - last) / unit(wpm))) read(); if (state === 'done') return; if (state === 'ready') { state = 'run'; started = t; } if (!run) runFrom = t; down = t; buzz(true); }      // a pause long enough ends the letter even if no frame came between
  else { const d = t - down; marks.push(d / unit(wpm)); run += mark(d / unit(wpm)); tape.push([down, t]); if (tape.length > 80) tape.shift(); down = 0; last = t; buzz(false); if (run.length > 5) read(); }
  $('tap').classList.toggle('held', !!down); draw();
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read0 = $('readout').getBoundingClientRect(), foot = read0.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read0.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read0.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const h = bottom - top, wh = $('words').offsetHeight, ky = h > 380 ? top + h * .78 : bottom - 34, ty = Math.max(top + 34, Math.min(top + h * .3, ky - 66 - wh));      // on a low wall the tape and the key move apart to let the word stand between them
  geo = { left, right, top, bottom, ty, ky, cx: (left + right) / 2 };
  $('words').style.left = `${geo.cx}px`; $('words').style.top = `${Math.min(geo.ty + 78, geo.ky - 30 - wh)}px`;
  draw();
}
function draw() {
  const { left, right, ty, ky, cx } = geo; if (!right) return; const t = now(), line = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); ctx.stroke(); };
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  // the tape: paper, so the pair turns inside out, cream with the marks in the wall's colour; the pen at its right-hand end, and every mark carried away to the left as the paper runs
  const pen = right - 70, X = q => pen - (t - q) * speed();
  ctx.fillRect(left, ty - 24, pen + 26 - left, 48); line(pen + 26, ty - 32, pen + 26, ty + 32); ctx.fillStyle = GROUND;
  for (const [a, b] of tape) { const xa = Math.max(left, X(a)), xb = X(b); if (xb > left) ctx.fillRect(xa, ty - 7, xb - xa, 14); }
  if (down) ctx.fillRect(Math.max(left, X(down)), ty - 7, pen - Math.max(left, X(down)), 14);
  ctx.fillStyle = INK; line(pen, ty - 54, pen, down ? ty - 7 : ty - 30); ctx.beginPath(); ctx.arc(pen, ty - 58, 6, 0, 7); ctx.fill();      // the pen, down on the paper while the key is held
  const pins = $('tapepins').children; for (let i = 0; i < pins.length; i++) { const r = read1[read1.length - 1 - i], x = r ? X(r[0]) : -99; pins[i].hidden = !r || x < left + 8; if (r) { pins[i].textContent = r[1]; pins[i].style.left = `${x}px`; pins[i].style.top = `${ty + 30}px`; } }      // what each run of marks was read as, written under it and carried along
  // the key, from the side: a base, a lever on its trunnion, the knob at the left and the contact under it
  const w = Math.min(230, (right - left) * .36), tilt = down ? -.06 : .05, c = Math.cos(tilt), s = Math.sin(tilt), P = (x, y) => [cx + x * c - y * s, ky + x * s + y * c];
  line(cx - w - 20, ky + 34, cx + w + 20, ky + 34); line(cx, ky + 34, cx, ky); line(cx - w + 14, ky + 34, cx - w + 14, ky + 20);      // base, trunnion post, and the anvil under the knob
  line(...P(-w, 0), ...P(w, 0)); ctx.beginPath(); ctx.arc(cx, ky, 6, 0, 7); ctx.fill(); line(...P(-w + 14, 0), ...P(-w + 14, 12));      // lever and its contact
  const k = P(-w + 14, -16); ctx.beginPath(); ctx.ellipse(k[0], k[1], 34, 11, tilt, 0, 7); ctx.fill(); line(...P(-w + 14, -8), ...P(-w + 14, 0));      // the knob
  line(...P(w - 10, 0), ...P(w - 10, 16)); line(cx + w - 24, ky + 22, cx + w + 4, ky + 22);      // the back stop
}

// ---------- hands ----------
const hold = $('tap');
hold.addEventListener('pointerdown', e => { if (e.button > 0) return; try { hold.setPointerCapture(e.pointerId); } catch { /* still keys */ } press(true); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) hold.addEventListener(type, () => press(false));
hold.addEventListener('click', e => { if (e.detail === 0 && !down) { press(true); setTimeout(() => press(false), unit(wpm) * 900); } });      // pressed by a switch or a screen reader, it sends one dot
addEventListener('keydown', e => { if (e.code !== 'Space' || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (!e.repeat) press(true); });      // the space bar is the key wherever the focus happens to be
addEventListener('keyup', e => { if (e.code === 'Space') { e.preventDefault(); press(false); } });
$('rail').addEventListener('change', e => { if (e.target.name === 'pace') { wpm = +e.target.value; tell(`At ${wpm} words a minute a mark under ${(2 * unit(wpm)).toFixed(2)} s is a dot, and a pause over ${(3 * unit(wpm)).toFixed(2)} s ends the letter.`); draw(); } });
$('hint').addEventListener('click', () => { const on = !shownCode(); $('hint').setAttribute('aria-pressed', on); tell(on ? `The code is shown. ${word[at] ? `${word[at]} is ${said(word[at])}.` : ''}` : 'The code is put away.'); });
$('sound').addEventListener('click', () => { sound = !sound; $('sound').setAttribute('aria-pressed', sound); if (!sound && tone) tone.gain.value = 0; tell(sound ? 'The sounder is on.' : 'The sounder is off: the tape still shows your hand.'); });
$('next').addEventListener('click', () => fresh());
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; awayAt = now(); if (down) { down = 0; buzz(false); $('tap').classList.remove('held'); } run = ''; });      // a mark cut off by leaving is thrown away, not misread
addEventListener('focus', () => { if (away && state === 'run') { started += now() - awayAt; last = now(); } away = false; });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

function frame() {
  requestAnimationFrame(frame); if (away) return; const t = now();
  if (state === 'run' && !down && run && gap((t - last) / unit(wpm))) read();           // a long enough silence ends the letter
  if ((down || (tape.length && t - tape[tape.length - 1][1] < 14)) && !still.matches) draw();      // the paper runs while there is something on it to carry away; where less motion is asked for it moves only when the key does
}
fresh(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(new Set(Object.values(CODE)).size === 26 && letter('...') === 'S' && letter('---') === 'O' && letter('.-.-.-') === '' && [...'SOS'].map(ch => CODE[ch]).join(' ') === '... --- ...', 'twenty-six letters, each with its own run of dots and dashes');
  console.assert(mark(1) === '.' && mark(1.9) === '.' && mark(3) === '-' && gap(1) === '' && gap(2.5) === '' && gap(3) === 'letter' && gap(7) === 'word' && units('E') === 1 && units('SOS') === 27 && Math.abs(pace('SOS', 2.7) - 12) < 1e-9 && Math.abs(unit(12) - .1) < 1e-12, 'one unit is a dot and three a dash; a gap of three ends a letter and of seven a word; at twelve words a minute a dot is a tenth of a second');
  console.assert(Math.abs(fist([1, 1, 3, 3, 1, 3]) - 3) < 1e-12 && fist([1, 1, 1]) === 0 && Math.abs(fist([.8, 1, 1.2, 2.4, 2.6]) - 2.6) < 1e-12, 'a hand is measured by its middling dash against its middling dot');
  console.assert(WORDS.every(w => /^[A-Z]+$/.test(w)) && new Set(WORDS.join('')).size === 26, 'every letter of the alphabet turns up among the words');
  console.log('KEY SELFTEST DONE', $('readout').textContent);
}
window.key = { CODE, mark, gap, letter, unit, fist, WORDS, press, get word() { return word; }, get heard() { return heard; }, get state() { return state; } };
