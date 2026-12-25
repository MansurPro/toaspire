// Stops: an organ makes its voices by adding pipes. Draw the 8-foot stop and each key sounds its own note; draw the 4-foot with it and a pipe an
// octave higher sounds too, the 2 2/3 a fifth above that, and so on up. The ear does not hear a chord: it hears one note with a different colour.
// The page draws each stop's wave by itself and, underneath, what they come to when added.
// Plain 2D canvas and WebAudio, no libraries.

// The stops, lowest first: the length an organ builder calls each by, how many times faster than the note its pipe vibrates, and what that is in a musician's words.
export const STOPS = [['8′', 1, 'the note itself'], ['4′', 2, 'an octave up'], ['2⅔′', 3, 'an octave and a fifth'], ['2′', 4, 'two octaves'], ['1⅗′', 5, 'two octaves and a major third'], ['1⅓′', 6, 'two octaves and a fifth']];
// The white keys from middle C up an octave, and how fast each vibrates.
export const KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'].map((name, i) => ({ name, hz: 261.6256 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][i] / 12) }));
// The height of the added wave at a point x along one vibration of the note (0 to 1), for the stops drawn.
export const sum = (drawn, x) => STOPS.reduce((s, [, h], i) => s + (drawn[i] ? Math.sin(2 * Math.PI * h * x) : 0), 0);
// The highest the added wave ever stands, found by looking along it.
// The pace at which the drawn pipes all come round together, as a multiple of the note's: their greatest common measure. 0 if none is drawn.
export const agree = drawn => { const g = (a, b) => (b ? g(b, a % b) : a); return STOPS.reduce((m, [, h], i) => (drawn[i] ? g(m, h) : m), 0); };
export const SPOKEN = ['8-foot', '4-foot', '2 and two-thirds foot', '2-foot', '1 and three-fifths foot', '1 and a third foot'];
export const peak = drawn => { let m = 0; for (let i = 0; i < 720; i++) m = Math.max(m, Math.abs(sum(drawn, i / 720))); return m; };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const FULL = 4.69;                                                          // as high as all six stops together ever stand
let drawn = [true, false, false, false, false, false], held = new Map(), audio = null, out = null, last = 0, shown = '', spoken = '', touched = false, geo = {};

const count = () => drawn.filter(Boolean).length;
function tell(line) {
  const n = count(), k = KEYS[last], text = `<span>${n} ${n === 1 ? 'stop' : 'stops'} drawn</span> <span>${k.name}, ${Math.round(k.hz)} vibrations a second</span> <span>${held.size ? 'sounding' : 'silent'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const g = agree(drawn), one = n === 1 ? STOPS[drawn.indexOf(true)] : null;
  const said = line ?? (!n ? 'No stop is drawn, so no pipe speaks. Draw one.'
    : n === 1 && drawn[0] ? `The 8-foot alone: one pipe to a key, here a pure tone, and the plain wave of the note.${touched ? '' : ' Hold a key (or a letter from A to K) and draw another stop.'}`
      : one ? `One pipe, and not the 8-foot: the key sounds ${one[2]}.`
        : drawn[0] ? `${n} pipes speak for every key, but their sum repeats just as often as the 8-foot, so it is heard as one note of another colour, not a chord.`
          : g === 1 ? 'No 8-foot, yet the sum still repeats at its pace, for that is where these pipes agree. The ear may even supply the missing low note.'
            : `Nothing drawn is slower than ${g} times the note, so the sum repeats ${g === 2 ? 'twice' : 'three times'} as often and is heard ${g === 2 ? 'an octave' : 'an octave and a fifth'} up.`);
  if (said !== spoken) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `Six rows, one for each stop, each showing that stop's wave across two vibrations of the note: ${STOPS.map(([f], i) => `${f} ${drawn[i] ? 'drawn' : 'not drawn'}`).join(', ')}. Beneath them a taller row with the waves of the drawn stops added together.`);
  for (const b of $('stops').children) b.setAttribute('aria-pressed', drawn[+b.dataset.i]);
  for (const b of $('keys').children) { b.classList.toggle('down', held.has(+b.dataset.i)); b.setAttribute('aria-pressed', held.has(+b.dataset.i)); }
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 14, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 14, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const H = bottom - top, lab = right - left < 700 ? 54 : Math.min(230, (right - left) * .34), row = H * .62 / 6;
  geo = { x0: left + lab, x1: right, top, row, sumY: top + row * 6 + 10, sumH: H - row * 6 - 10 };
  STOPS.forEach((_, i) => { const p = $('pin' + i); p.style.left = `${left}px`; p.style.top = `${top + row * (i + .5)}px`; p.style.width = `${lab - 12}px`; });
  $('pinSum').style.left = `${left}px`; $('pinSum').style.top = `${geo.sumY + geo.sumH / 2}px`; $('pinSum').style.width = `${lab - 12}px`;
  draw();
}
function draw() {
  const { x0, x1, top, row, sumY, sumH } = geo; if (!row) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  const wave = (mid, amp, f) => { ctx.beginPath(); for (let s = 0; s <= 480; s++) { const x = s / 480 * 2; ctx[s ? 'lineTo' : 'moveTo'](x0 + s / 480 * (x1 - x0), mid - f(x) * amp); } ctx.stroke(); };
  STOPS.forEach(([, h], i) => {                                              // each stop by itself: ruled if it is drawn, dotted if it is pushed in
    const mid = top + row * (i + .5); ctx.save(); if (!drawn[i]) ctx.setLineDash([2, 7]); wave(mid, row * .36, x => Math.sin(2 * Math.PI * h * x)); ctx.restore();
  });
  const mid = sumY + sumH / 2; ctx.beginPath(); ctx.moveTo(x0, sumY); ctx.lineTo(x1, sumY); ctx.stroke();      // a rule, and under it the sum, at a scale that always just holds it
  ctx.save(); ctx.setLineDash([2, 7]); ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x1, mid); ctx.stroke(); ctx.restore();
  if (count()) wave(mid, (sumH / 2 - 8) / FULL, x => sum(drawn, x));      // always at the one scale, so the wave is seen to grow as stops are drawn
  ctx.beginPath(); for (const x of [x0, (x0 + x1) / 2, x1]) { ctx.moveTo(x, sumY + sumH - 8); ctx.lineTo(x, sumY + sumH); } ctx.stroke();      // a tick at the start of each vibration of the note
}

// ---------- sound ----------
// Each key has six pipes of its own, all started together and each let speak or shut by its own stop, so drawing a stop under a held key changes nothing but what is heard.
const level = i => (drawn[i] ? .05 : 0);
function sound(i, on) {
  if (on === held.has(i)) return; touched = true;
  try {
    audio ||= new AudioContext(); audio.resume(); if (!out) { out = audio.createDynamicsCompressor(); out.connect(audio.destination); }
    if (on) { const at = audio.currentTime, pipes = STOPS.map(([, h], j) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = KEYS[i].hz * h; g.gain.value = 0; g.gain.setTargetAtTime(level(j), at, .015); o.connect(g).connect(out); o.start(at); return [o, g]; }); held.set(i, pipes); last = i; }
    else { for (const [o, g] of held.get(i)) { g.gain.setTargetAtTime(0, audio.currentTime, .03); o.stop(audio.currentTime + .3); } held.delete(i); }
  } catch { if (on) held.set(i, []); else held.delete(i); }                  // no sound here: the key still goes down and the waves are still drawn
  tell();
}

// ---------- hands ----------
$('stops').innerHTML = STOPS.map(([f, , words], i) => `<button type="button" class="btn ghost stop" data-i="${i}" aria-pressed="${drawn[i]}" aria-label="${SPOKEN[i]} stop: ${words}">${f}</button>`).join('');
$('keys').innerHTML = KEYS.map((k, i) => `<button type="button" class="key" data-i="${i}" aria-pressed="false" aria-label="${k.name}${i === 7 ? ' above' : ''}">${k.name}</button>`).join('');
$('pins').innerHTML = STOPS.map(([f, , words], i) => `<span class="pin" id="pin${i}"><b>${f}</b><span> ${words}</span></span>`).join('') + '<span class="pin" id="pinSum"><b>sum</b><span> what reaches the ear</span></span>';
$('stops').addEventListener('click', e => { const b = e.target.closest('.stop'); if (!b) return; const i = +b.dataset.i; drawn[i] = !drawn[i]; touched = true; if (audio) for (const pipes of held.values()) if (pipes[i]) pipes[i][1].gain.setTargetAtTime(level(i), audio.currentTime, .015); tell(); draw(); });
$('keys').addEventListener('pointerdown', e => { const b = e.target.closest('.key'); if (!b || e.button > 0) return; try { b.setPointerCapture(e.pointerId); } catch { /* still plays */ } sound(+b.dataset.i, true); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) $('keys').addEventListener(type, e => { const b = e.target.closest('.key'); if (b) sound(+b.dataset.i, false); });
$('keys').addEventListener('keydown', e => { const b = e.target.closest('.key'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) sound(+b.dataset.i, true); } });      // held on the keyboard as it is under a finger
$('keys').addEventListener('keyup', e => { const b = e.target.closest('.key'); if (b && (e.key === ' ' || e.key === 'Enter')) sound(+b.dataset.i, false); });
const ROW = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'];      // by place on the keyboard, whatever letters it carries
addEventListener('keydown', e => { const i = ROW.indexOf(e.code); if (i < 0 || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); sound(i, true); });
addEventListener('keyup', e => { const i = ROW.indexOf(e.code); if (i >= 0) sound(i, false); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { for (const k of [...held.keys()]) sound(k, false); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
tell(); resize();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(STOPS.map(s => s[1]).join() === '1,2,3,4,5,6' && Math.abs(KEYS[5].hz - 440) < .01 && Math.abs(KEYS[7].hz / KEYS[0].hz - 2) < 1e-12, 'six stops at one to six times the note; A is 440 and the top C twice the bottom one');
  const all = [true, true, true, true, true, true], some = [true, false, true, false, false, true];
  console.assert([0, .13, .5, .77].every(x => Math.abs(sum(some, x + 1) - sum(some, x)) < 1e-9) && Math.abs(sum(all, 0)) < 1e-12 && Math.abs(sum([true, false, false, false, false, false], .25) - 1) < 1e-12, 'whatever is drawn, the added wave repeats once for every vibration of the note');
  console.assert(agree(all) === 1 && agree([false, true, false, true, false, false]) === 2 && agree([false, false, true, false, false, true]) === 3 && agree([false, false, true, true, false, false]) === 1 && agree([false, false, false, false, false, false]) === 0 && Math.abs(peak(all) - FULL) < .02, 'the pipes drawn agree at their greatest common measure: without the 8-foot, the 2 2/3 and the 2 still come round together at its pace');
  console.assert(Math.abs(peak([true, false, false, false, false, false]) - 1) < 1e-6 && peak(all) > 3 && peak(all) < 6 && peak([false, false, false, false, false, false]) === 0, 'one stop stands as high as itself; six together stand higher, but not six times, because they seldom all push the same way');
  console.assert([false, true, false, true, false, false].every((v, i) => !v || STOPS[i][1] % 2 === 0) && Math.abs(sum([false, true, false, true, false, false], .5 + .2) - sum([false, true, false, true, false, false], .2)) < 1e-9, 'without the 8-foot, the 4 and the 2 repeat twice as often: the note is heard an octave up');
  console.log('STOPS SELFTEST DONE', $('readout').textContent);
}
window.stops = { STOPS, KEYS, sum, peak, get drawn() { return drawn; } };
