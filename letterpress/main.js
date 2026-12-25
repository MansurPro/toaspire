// Letterpress: metal type is a mirror image read upside down, so the compositor sees every face turned over top to bottom. Turned over, b looks like p and d like q,
// and n like u: mind your p's and q's. An apprentice has set a line and muddled them. Read the proof, change the sorts, pull a clean one.
// No canvas: the copy, the proof and the forme are page text and buttons.

export const TWINS = ['bdpq', 'nu'];                                       // the sorts that pass for one another
// What a face looks like in the forme, turned over top to bottom.
export const LOOK = { b: 'p', p: 'b', d: 'q', q: 'd', n: 'u', u: 'n' };
export const family = ch => TWINS.find(f => f.includes(ch)) || '';
// The next sort of the same family, for changing one in the forme.
export const next = ch => { const f = family(ch); return f ? f[(f.indexOf(ch) + 1) % f.length] : ch; };
// The apprentice's setting of a line: so many of the sorts that have twins are wrong (two unless told), and nothing else is.
export function spoil(line, seed, want = 2) {
  const r = k => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const at = [...line].map((ch, i) => (family(ch) ? i : -1)).filter(i => i >= 0), bad = new Set();
  for (let k = 0; bad.size < Math.min(want, at.length); k++) bad.add(at[Math.floor(r(k) * at.length)]);
  return [...line].map((ch, i) => { if (!bad.has(i)) return ch; const others = family(ch).replace(ch, ''); return others[Math.floor(r(100 + i) * others.length)]; }).join('');
}
// Where a proof differs from the copy.
export const marks = (proof, copy) => [...proof].map((ch, i) => (ch !== copy[i] ? i : -1)).filter(i => i >= 0);
export const JOBS = ['pub quiz', 'bad pond pump', 'quip and be bound', 'upon a deep blue pond', 'a dab hand unbound', 'equip a pub band', 'dip a quill and nib'];
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const $ = id => document.getElementById(id), KEY = 'letterpressBest', LINES = 3, PENALTY = 10;
let seed = Math.floor(Math.random() * 9000) + 1, job = 0, copy = '', set = '', proof = '', time = 0, pulls = 0, bad = 0, state = 'ready', away = false, shown = '', last = performance.now();
let best = null; try { best = JSON.parse(localStorage.getItem(KEY)); } catch { /* private window: no best kept */ }

function tell(line) {
  const text = `<span>line ${Math.min(job + 1, LINES)} of ${LINES}</span> <span>${clock(time)}</span> <span>${bad} foul ${bad === 1 ? 'proof' : 'proofs'}</span> <span>${typeof best === 'number' ? `best ${clock(best)}` : 'no best yet'}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  if (line) $('said').textContent = line;
}
// What is wrong with a proof, in words: which letter printed for which, and in what word of the copy.
const faults = () => marks(proof, copy).map(i => `${proof[i]} for ${copy[i]} in ${copy.slice(copy.lastIndexOf(' ', i) + 1).split(' ')[0]}`).join('; ');
// The proof as printed, a reader's stroke under each wrong letter. Before the first pull of a line set without one, the slip is blank.
function print() {
  const wrong = new Set(marks(proof, copy)), blank = !proof;
  $('proof').innerHTML = blank ? '&nbsp;' : [...proof].map((ch, i) => (wrong.has(i) ? `<u>${ch}</u>` : ch)).join(''); stale(false);
  $('proof').setAttribute('aria-label', blank ? 'No proof pulled yet.' : `${proof}. ${wrong.size ? `Wrong: ${faults()}` : 'Clean'}.`);
}
const stale = on => { $('proof').classList.toggle('old', on); $('proofh').textContent = !proof ? 'No proof yet: read the metal' : on ? 'The proof, before your changes' : 'The proof'; };
// The forme: every sort as the compositor sees it. Those with twins are buttons; their labels give the look, not the letter.
function forme(focus) {
  let i = 0, nth = 0;
  $('forme').innerHTML = set.split(' ').map(word => { const out = `<span class="word">${[...word].map(ch => { const k = i++; nth++; return family(ch) ? `<button type="button" class="sort" data-i="${k}" aria-label="Sort ${nth}: looks like ${LOOK[ch]}. Change it."><span aria-hidden="true">${ch}</span></button>` : `<span class="sort" role="img" aria-label="Sort ${nth}: ${ch}, turned over"><span aria-hidden="true">${ch}</span></span>`; }).join('')}</span>`; i++; return out; }).join('');
  if (focus !== undefined) $('forme').querySelector(`[data-i="${focus}"]`)?.focus();
}
function line(n, said) {
  job = n; copy = JOBS[(seed + n * 3) % JOBS.length]; set = spoil(copy, seed + n, 2 + n); proof = n === LINES - 1 ? '' : set; pulls = 0;      // two wrong, then three, then four; and the last line comes with no proof at all
  $('copy').textContent = copy; print(); forme(); $('pull').textContent = 'Pull a proof';
  tell(said ?? 'The proof is wrong where it is struck under. Press a boxed sort in the forme to change it for a twin, then pull a proof.');
}
function start() { seed = (seed * 7 + 13) % 99991; time = 0; bad = 0; state = 'ready'; line(0); }

$('forme').addEventListener('click', e => {
  const b = e.target.closest('button.sort'); if (!b || state === 'done' || state === 'clean') return;
  if (state === 'ready') { state = 'run'; last = performance.now(); }
  const i = +b.dataset.i; set = set.slice(0, i) + next(set[i]) + set.slice(i + 1);
  forme(i); stale(!!proof && set !== proof); tell(set !== proof ? 'The forme is changed. Pull a proof to see what it prints.' : 'Back as it was when the proof was pulled.');
});
$('rail').addEventListener('submit', e => {
  e.preventDefault();
  if (state === 'done') return start();
  if (state === 'clean') { state = 'run'; last = performance.now(); return line(job + 1, job + 1 === LINES - 1 ? 'The last line, and no proof with it: read the metal, change what is wrong, and pull.' : 'The next line, and the apprentice has been at it too.'); }
  if (set === proof) return tell(pulls ? 'Nothing in the forme has changed since that proof.' : 'That is the proof of the forme as it stands. Change a boxed sort first.');
  if (state === 'ready') { state = 'run'; last = performance.now(); }
  proof = set; pulls++; print(); const wrong = marks(proof, copy).length;
  if (wrong) { bad++; time += PENALTY; return tell(`A foul proof, ${PENALTY} seconds lost. Still wrong: ${faults()}.`); }
  if (job + 1 < LINES) { state = 'clean'; $('pull').textContent = 'Next line'; return tell('A clean proof. The clock waits.'); }
  state = 'done'; const was = best, better = typeof best !== 'number' || time < best; if (better) { best = Math.floor(time); try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } }
  $('pull').textContent = 'Another job'; tell(`Three clean lines in ${clock(time)}, with ${bad} foul ${bad === 1 ? 'proof' : 'proofs'}.${better ? (typeof was === 'number' ? ' Your quickest yet.' : '') : ` Your best is ${clock(best)}.`} In the forme a p is a b turned over, and a q a d.`);
});
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
setInterval(() => { const now = performance.now(); if (state === 'run' && !away) { time += (now - last) / 1000; tell(); } last = now; }, 250);
start();

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(Object.entries(LOOK).every(([a, b]) => LOOK[b] === a && family(a) === family(b)) && next(next(next(next('b')))) === 'b' && next(next('n')) === 'n' && next('a') === 'a', 'turned over twice a face is itself, and a sort is changed only for one of its own family');
  for (const j of JOBS) for (let s = 1; s < 30; s++) {
    const sp = spoil(j, s), m = marks(sp, j);
    console.assert(marks(spoil(j, s, 3), j).length === 3 && marks(spoil(j, s, 4), j).length === 4 && /^[a-z ]+$/.test(j) && sp.length === j.length && m.length === 2 && m.every(i => family(j[i]) && family(j[i]) === family(sp[i])) && spoil(j, s) === sp, 'the apprentice gets just as many sorts wrong as asked, each for one of its twins, and the same way every time for the same job');
  }
  console.assert(marks('pub quiz', 'pub quiz').length === 0 && marks('qub puiz', 'pub quiz').join() === '0,4' && clock(75) === '1:15', 'a clean proof has no strokes; a wrong one is struck where it differs');
  console.log('LETTERPRESS SELFTEST DONE', $('readout').textContent);
}
window.letterpress = { TWINS, LOOK, family, next, spoil, marks, JOBS, get copy() { return copy; }, get set() { return set; }, get state() { return state; } };
