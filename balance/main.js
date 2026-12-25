// Balance: twelve coins alike to look at, one of them false and a little heavier or lighter than the rest, and a balance that may be used three times.
// (Or nine coins, one of them heavy, and two weighings, to warm up.) Load the pans by hand, weigh, reason, and name the coin.
// The balance is drawn on a 2D canvas; the coins are buttons laid over it, so they can be dragged, pressed or worked from the keyboard.

// Which way the balance goes: 1 if the left pan goes down, -1 if the right, 0 if it stays level.
export const tip = (left, right, coin, heavy) => (left.includes(coin) ? 1 : right.includes(coin) ? -1 : 0) * (heavy ? 1 : -1);
// The two games: how many coins, how many weighings, and whether the false coin might be light.
export const GAMES = { 9: { weighings: 2, light: false }, 12: { weighings: 3, light: true } };
// Weighings fixed in advance that tell every case apart, to show it can always be done.
export const PLAN = { 9: [[[1, 2, 3], [4, 5, 6]], [[1, 4, 7], [2, 5, 8]]], 12: [[[1, 4, 6, 10], [5, 7, 9, 12]], [[2, 4, 5, 11], [6, 7, 8, 10]], [[3, 5, 6, 12], [4, 8, 9, 11]]] };
export const told = n => { const seen = new Set(); for (let c = 1; c <= n; c++) for (const heavy of GAMES[n].light ? [true, false] : [true]) seen.add(PLAN[n].map(([l, r]) => tip(l, r, c, heavy)).join()); return seen.size; };

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), KEY = 'balanceBest', WORDS = { 1: 'the left pan went down', '-1': 'the right pan went down', 0: 'it stayed level' }, SHORT = { 1: 'left down', '-1': 'right down', 0: 'level' };
let n = 12, coin = 1, heavy = true, where = [], log = [], state = 'play', naming = false, accused = 0, tilt = 0, aim = 0, weighed = '', drag = null, shown = '', geo = {}, asked = -Infinity;
const streak = { 9: 0, 12: 0 }; let best = { 9: 0, 12: 0 }; try { best = { ...best, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* private window: no best kept */ }      // a run for each game: nine coins are no practice for twelve

const on = side => where.map((w, i) => (w === side ? i + 1 : 0)).filter(Boolean), loaded = () => `${on(1).join()}|${on(-1).join()}`;
function tell(line) {
  const g = GAMES[n], text = `<span>${state !== 'play' ? `${log.length} ${log.length === 1 ? 'weighing' : 'weighings'} used` : log.length < g.weighings ? `weighing ${log.length + 1} of ${g.weighings}` : 'no weighings left'}</span> <span>${streak[n]} right in a row</span> <span>best ${best[n]}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('weigh').textContent = state === 'done' ? 'Another set' : 'Weigh'; $('name').setAttribute('aria-pressed', naming); $('name').hidden = state === 'done';
  const sure = naming && accused && state === 'play'; $('heavier').textContent = g.light ? 'Heavier' : 'It is this one'; $('heavier').classList.toggle('off', !sure); $('lighter').classList.toggle('off', !(sure && g.light)); $('name').classList.toggle('ghost', log.length < g.weighings); $('coins').classList.toggle('naming', naming);
  $('log').innerHTML = log.map(([l, r, d]) => `<li>${l.join(' ')} v ${r.join(' ')}: ${SHORT[d]}</li>`).join('');
  if (line) $('said').textContent = line;
  canvas.setAttribute('aria-label', `A beam balance with two pans${on(1).length + on(-1).length ? `: coins ${on(1).join(', ') || 'none'} on the left pan and ${on(-1).join(', ') || 'none'} on the right` : ', both empty'}. ${Math.abs(aim) > .01 ? `The ${aim > 0 ? 'left' : 'right'} pan is down.` : weighed && weighed === loaded() ? 'The beam swings free and stands level.' : 'The beam is held on its rests.'} The other coins lie in a tray below.`);
  for (const b of $('coins').children) { const i = +b.dataset.n, w = where[i - 1]; b.setAttribute('aria-label', `Coin ${i}, ${w === 1 ? 'on the left pan' : w === -1 ? 'on the right pan' : 'in the tray'}${accused === i ? ', accused' : ''}`); b.classList.toggle('accused', accused === i); b.classList.toggle('false', state === 'done' && i === coin); }
}
function begin(line) {
  const g = GAMES[n]; coin = 1 + Math.floor(Math.random() * n); heavy = g.light ? Math.random() < .5 : true;
  where = Array(n).fill(0); log = []; state = 'play'; naming = false; accused = 0; aim = 0; weighed = ''; asked = -Infinity;
  $('coins').innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" class="coin" data-n="${i + 1}">${i + 1}</button>`).join('');
  tell(line ?? `${n === 12 ? 'Twelve coins, one false: heavier or lighter, nobody knows which. Three weighings.' : 'Nine coins, one of them heavy. Two weighings.'} Drag coins onto the pans, or press a coin (or use the arrow keys on it) to move it along.`); place(true); draw();
}
// Where each coin sits: on its pan, riding with the beam, or in the tray.
const PILE = [[-1, 0], [0, 0], [1, 0], [-.5, 1], [.5, 1], [0, 2]];                // six coins on a pan lie three, two and one, inside the cords
function place(now, pansOnly) {
  const { cx, fy, beam, drop, d, trayY, perRow } = geo; if (!d) return;
  for (const b of $('coins').children) {
    const i = +b.dataset.n; if (drag && drag.n === i) continue; const w = where[i - 1]; let x, y; if (pansOnly && !w) continue;
    if (w) { const k = on(w).indexOf(i), px = cx - w * beam * Math.cos(tilt), py = fy + w * beam * Math.sin(tilt) + drop; x = px + PILE[k][0] * (d + 3); y = py - d / 2 - 3 - PILE[k][1] * (d - 3); }
    else { const tray = where.map((v, j) => (v ? 0 : j + 1)).filter(Boolean), k = tray.indexOf(i), rows = Math.ceil(tray.length / perRow), row = Math.floor(k / perRow), inRow = Math.min(perRow, tray.length - row * perRow); x = cx + ((k % perRow) - (inRow - 1) / 2) * (d + 6); y = trayY + row * (d + 6) - (rows - 1) * 0; }
    b.style.transition = now || still.matches ? 'none' : ''; b.style.left = `${x}px`; b.style.top = `${y}px`; b.style.width = b.style.height = `${d}px`;
  }
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = right - left, H = bottom - top, perRow = W < 620 ? 6 : 12, d = Math.max(30, Math.min(44, (W - 10) / perRow - 6, H / 9)), trayRows = Math.ceil(12 / perRow), trayY = bottom - d / 2 - (trayRows - 1) * (d + 6) - 2;
  const beam = Math.min(W * .3, 340, (W - 3.4 * d) / 2 - 8), fy = top + 26, drop = Math.max(3.4 * d + 10, Math.min(trayY - 1.3 * d - fy - beam * .17 - 40, 440));
  geo = { cx: left + W / 2, fy, beam, drop, d, trayY, perRow, plate: 3.4 * d };
  place(true); draw();
}
function draw() {
  const { cx, fy, beam, drop, d, trayY, plate } = geo; if (!d) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  const line = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); ctx.stroke(); }, c = Math.cos(tilt), s = Math.sin(tilt), foot = fy + drop + 26;
  line(cx, fy, cx, foot); line(cx - 46, foot, cx + 46, foot);                 // the post and its foot
  line(cx - beam * c, fy + beam * s, cx + beam * c, fy - beam * s); ctx.beginPath(); ctx.arc(cx, fy, 6, 0, 7); ctx.fill();      // the beam on its knife edge
  const reach = drop * .55; line(cx, fy, cx + reach * s, fy + reach * c); line(cx - 12, fy + reach + 7, cx + 12, fy + reach + 7); line(cx, fy + reach + 2, cx, fy + reach + 12);      // the pointer, and beneath its tip the mark it stands over when the beam is level
  if (!(weighed && weighed === loaded())) for (const w of [1, -1]) { const rx = cx + w * beam * .82; line(rx, fy + 5, rx, fy + 22); line(rx - 7, fy + 5, rx + 7, fy + 5); }      // until a weighing is made the beam is held on two rests; a beam standing level without them is an answer
  for (const w of [1, -1]) { const px = cx - w * beam * c, py = fy + w * beam * s; line(px, py, px - plate / 2, py + drop); line(px, py, px + plate / 2, py + drop); line(px - plate / 2 - 4, py + drop, px + plate / 2 + 4, py + drop); }      // each pan: two cords and a plate
  line(cx - (geo.perRow * (d + 6)) / 2, trayY + d / 2 + 5 + (Math.ceil(12 / geo.perRow) - 1) * (d + 6), cx + (geo.perRow * (d + 6)) / 2, trayY + d / 2 + 5 + (Math.ceil(12 / geo.perRow) - 1) * (d + 6));      // the tray's edge
}
const settle = () => { aim = weighed && weighed === loaded() ? log[log.length - 1][2] * .16 : 0; };      // the beam shows the last weighing only while the pans still hold what was weighed

// ---------- hands ----------
function move(i, to) {
  if (state !== 'play') return;
  if (to && on(to).length >= 6 && where[i - 1] !== to) return tell('That pan is full: six coins is as many as it holds.');
  const free = weighed && weighed === loaded(); where[i - 1] = to; settle(); place(); draw(); tell((to ? `Coin ${i} on the ${to > 0 ? 'left' : 'right'} pan.` : `Coin ${i} back in the tray.`) + (free && weighed !== loaded() ? ' The pans have changed, so the beam is held again.' : ''));
}
function accuse(i) { accused = i; tell(GAMES[n].light ? `Coin ${i} accused. Heavier or lighter?` : `Coin ${i} accused. Say so if you are sure.`); }
$('coins').addEventListener('pointerdown', e => {
  const b = e.target.closest('.coin'); if (!b || !e.isPrimary || e.button > 0 || state !== 'play') return;
  if (naming) return; try { b.setPointerCapture(e.pointerId); } catch { /* still drags */ }
  drag = { n: +b.dataset.n, x: e.clientX, y: e.clientY, moved: false, b }; b.style.transition = 'none'; b.style.zIndex = 5;
});
$('coins').addEventListener('pointermove', e => { if (!drag || !e.isPrimary) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true; if (drag.moved) { drag.b.style.left = `${e.clientX}px`; drag.b.style.top = `${e.clientY}px`; } });
for (const type of ['pointerup', 'pointercancel']) $('coins').addEventListener(type, e => {
  if (!drag) return; drag.b.style.zIndex = ''; const { n: i, moved } = drag, { cx, beam, plate, trayY, d } = geo; drag = null;
  if (!moved || type === 'pointercancel') return place();                   // a press without a drag is a click, handled below
  const high = e.clientY < trayY - d, side = high && Math.abs(e.clientX - (cx - beam)) < plate / 2 + 24 ? 1 : high && Math.abs(e.clientX - (cx + beam)) < plate / 2 + 24 ? -1 : high ? where[i - 1] : 0;      // dropped on neither pan nor the tray, a coin goes back where it was
  if (side !== where[i - 1]) move(i, side); place(); $('coins').dataset.dragged = performance.now();
});
$('coins').addEventListener('click', e => {
  const b = e.target.closest('.coin'); if (!b || state !== 'play' || performance.now() - (+$('coins').dataset.dragged || 0) < 300) return; const i = +b.dataset.n;
  if (naming) return accuse(i);
  move(i, where[i - 1] === 0 ? 1 : where[i - 1] === 1 ? -1 : 0);                // pressed, a coin goes tray, left pan, right pan, tray
});
$('coins').addEventListener('keydown', e => { const b = e.target.closest('.coin'), to = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 0 }[e.key]; if (!b || to === undefined || naming) return; e.preventDefault(); move(+b.dataset.n, to); });
$('name').addEventListener('click', () => { if (state !== 'play') return; naming = !naming; accused = 0; tell(naming ? 'Press the coin you accuse.' : 'Back to the pans.'); });
function verdict(saysHeavy) {
  const right = accused === coin && (saysHeavy === heavy || !GAMES[n].light); state = 'done'; naming = false; streak[n] = right ? streak[n] + 1 : 0;
  if (streak[n] > best[n]) { best[n] = streak[n]; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } }
  tell(`${right ? 'Right.' : 'Wrong.'} The false coin was ${coin}, ${heavy ? 'heavier' : 'lighter'} than the rest. ${right ? `${log.length === 0 ? 'A guess, and a lucky one. ' : log.length < GAMES[n].weighings ? 'With a weighing to spare. ' : ''}${streak[n]} right in a row.` : 'The run is broken.'}`);
}
$('heavier').addEventListener('click', () => verdict(true)); $('lighter').addEventListener('click', () => verdict(false));
$('rail').addEventListener('change', e => {
  if (e.target.name !== 'coins') return;
  if (log.length && state === 'play') { if (performance.now() - asked > 3000) { asked = performance.now(); document.querySelector(`input[name=coins][value="${n}"]`).checked = true; return tell('Press again to give up this set: the run will be broken.'); } streak[n] = 0; }
  n = +e.target.value; begin(); resize();
});
$('rail').addEventListener('submit', e => {
  e.preventDefault();
  if (state === 'done') return begin();
  const l = on(1), r = on(-1), g = GAMES[n];
  if (log.length >= g.weighings) return tell('The weighings are used up. Name the false coin.');
  if (!l.length || l.length !== r.length) return tell(l.length + r.length ? `There are ${l.length} on the left and ${r.length} on the right: a weighing only tells you something with the same number on each.` : 'Both pans are empty.');
  const dn = tip(l, r, coin, heavy); log.push([l, r, dn]); weighed = loaded(); settle();
  tell(`${l.join(' ')} against ${r.join(' ')}: ${dn ? WORDS[dn] : 'the beam is let go and stands level'}.${log.length === g.weighings ? ' That was the last weighing: name the false coin.' : ''}`); if (still.matches) tilt = aim; place(true); draw();
});
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));
function frame() { requestAnimationFrame(frame); if (Math.abs(aim - tilt) < 1e-4) return; tilt += (aim - tilt) * (still.matches ? 1 : .12); if (Math.abs(aim - tilt) < 1e-3) tilt = aim; place(true, true); draw(); }
document.querySelector(`input[name=coins][value="${n}"]`).checked = true; begin(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(tip([1, 2], [3, 4], 2, true) === 1 && tip([1, 2], [3, 4], 2, false) === -1 && tip([1, 2], [3, 4], 3, true) === -1 && tip([1, 2], [3, 4], 9, true) === 0, 'a heavy coin takes its pan down, a light one lets it rise, and a coin on neither pan leaves the beam level');
  console.assert(told(12) === 24 && told(9) === 9, 'three weighings can tell all twenty-four cases of twelve coins apart, and two all nine of the easier game');
  console.assert(PLAN[12].every(([l, r]) => l.length === r.length && new Set([...l, ...r]).size === 8) && PLAN[9].every(([l, r]) => l.length === 3 && r.length === 3), 'every weighing has the same number of coins on each pan');
  console.log('BALANCE SELFTEST DONE', $('readout').textContent);
}
window.balance = { tip, GAMES, PLAN, told, move, get coin() { return coin; }, get heavy() { return heavy; }, get state() { return state; } };
