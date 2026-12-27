// Tramlines: four lines to lay through a town that keeps growing, and only so much rail.
import { DAY, HOLD, LINES, ROOM, W, H, ahead, board, cost, crosses, day, extend, grow, hour, lift, loops, makeTown, river, shorten, step, way, wayLong } from './net.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), canvas = $('town'), ctx = canvas.getContext('2d');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not kept */ } } };
const tone = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), root = getComputedStyle(document.documentElement);
const GROUND = tone('--g'), INK = tone('--i'), PIECE = tone('--piece'), HUE = [INK, PIECE, tone('--l2'), tone('--l3')], NAME = { home: 'Home', works: 'Works', market: 'Market' };
let T, pick = 0, running = true, fast = false, hand = null, u = 8, ox = 0, oy = 0, tall = false, seen = 0;
const said = t => { if ($('said').textContent !== t) $('said').textContent = t; }, key = () => `tramlines-${T.number}`, begun = () => T.lines.some(l => l.stops.length > 1);
const at = (x, y) => tall ? [ox + y * u, oy + x * u] : [ox + x * u, oy + y * u], spot = s => at(s.x, s.y);

function begin(n, hash = true) {
  T = makeTown(n); pick = 0; running = true; hand = null; seen = 0; if (hash) history.replaceState(null, '', location.search + '#' + n);
  choose(0); $('run').textContent = 'Pause'; $('run').setAttribute('aria-pressed', false); buttons(); resize(); said('Circles are homes, squares works, triangles markets. Drag from one stop to another to lay a line. The clock starts with the first.');
}
function choose(k) { pick = k; for (const r of document.querySelectorAll('input[name=line]')) r.checked = +r.value === k; tell(); }
function tell() {
  const h = hour(T), best = +store.get(key()), html = `<span>day ${day(T)}, ${Math.floor(h)}:${String(Math.floor(h % 1 * 6) * 10).padStart(2, '0')}</span> <span>${T.carried} carried</span> <span>${Math.round(T.rail)} rail left</span> <span>${best ? 'best ' + best : 'no best yet'}</span>`; if (html !== tell.was) $('readout').innerHTML = tell.was = html;
  const l = T.lines[pick], a = T.spare < 1 || l.stops.length < 2 || !!T.over, b = !l.stops.length || !!T.over; if ($('tram').disabled !== a) $('tram').disabled = a; if ($('lift').disabled !== b) $('lift').disabled = b; const t = `Add a tram (${T.spare})`; if ($('tram').textContent !== t) $('tram').textContent = t;
}
const label = s => `${NAME[s.kind]} ${s.id + 1}, ${s.wait.length} waiting${T.lines.map((l, k) => l.stops.includes(s.id) ? `, on line ${k + 1}` : '').join('')}`;
function buttons() { const box = $('stops'); while (box.children.length > T.stops.length) box.lastChild.remove(); while (box.children.length < T.stops.length) { const b = document.createElement('button'), id = box.children.length; b.type = 'button'; b.addEventListener('click', () => tap(id)); b.addEventListener('focus', () => b.setAttribute('aria-label', label(T.stops[id]))); box.append(b); } T.stops.forEach((s, i) => { const [x, y] = spot(s), b = box.children[i]; b.style.left = x + 'px'; b.style.top = y + 'px'; b.setAttribute('aria-label', label(s)); }); }

// ---------- laying track ----------
const WHY = { rail: c => `That needs ${Math.ceil(c)} of rail and there is ${Math.floor(T.rail)}. More comes each morning, or take some up.`, loop: () => 'That line is a ring already. Take it up to lay it another way.', twice: () => 'The line calls there already. Only its two ends can meet.' };
function lay(id, front) { const l = T.lines[pick], fresh = !begun(), e = l.stops.length ? T.stops[front ? l.stops[0] : l.stops.at(-1)] : null, bad = extend(T, pick, id, front); if (bad) { if (WHY[bad]) said(WHY[bad](e ? cost(T, e, T.stops[id]) : 0)); return false; } if (l.stops.length > 1) { blip(330, 440, .08, .08); said(fresh ? 'Off it goes. A new stop opens every little while; keep any from filling up.' : loops(l) ? `Line ${pick + 1} is a ring now.` : l.trams.length ? `Line ${pick + 1} calls at ${l.stops.length} stops.` : `Line ${pick + 1} is laid but has no tram. One comes each morning.`); } buttons(); tell(); return true; }
function back(front) { shorten(T, pick, front); buttons(); tell(); blip(300, 220, .07, .05); }
function tap(id) {                                                       // a stop pressed, not dragged from: the line goes on to it from whichever end is nearer
  if (T.over) return; const l = T.lines[pick], s = l.stops; if (!s.length) { s.push(id); said(`Line ${pick + 1} starts at ${NAME[T.stops[id].kind].toLowerCase()} ${id + 1}. Now the next stop.`); return; }
  if (loops(l)) { if (id === s[0]) back(false); else said(WHY.loop()); return; } if (id === s.at(-1)) { back(false); said(s.length ? 'One stop taken back.' : 'That line is clear again.'); return; } if (id === s[0] && s.length < 3) { back(true); return; }
  if (id === s[0]) { lay(id, false); return; } lay(id, s.length > 1 && cost(T, T.stops[s[0]], T.stops[id]) < cost(T, T.stops[s.at(-1)], T.stops[id]));
}
function reach(from, id) {                                               // a drag from a stop has come to another
  if (from.front === undefined) {                                        // the first one says which line is meant
    const ends = k => { const l = T.lines[k], s = l.stops; return !s.length || loops(l) ? null : s.at(-1) === from.id ? false : s[0] === from.id ? true : null; };
    let k = ends(pick) !== null ? pick : T.lines.findIndex((l, i) => ends(i) !== null); const free = T.lines[pick].stops.length ? T.lines.findIndex(l => !l.stops.length) : pick, l = k >= 0 && T.lines[k];
    if (l && l.stops.length > 1 && l.stops.includes(id) && id !== (ends(k) ? l.stops[1] : l.stops.at(-2)) && id !== (ends(k) ? l.stops.at(-1) : l.stops[0])) k = -1;
    if (k >= 0) { choose(k); from.front = ends(k); } else if (free >= 0) { from.was = pick; choose(free); T.lines[free].stops = [from.id]; from.front = false; from.fresh = true; } else { said('All four lines are in use. Drag from the end of one, or take one up.'); hand = null; return; }
  }
  const s = T.lines[pick].stops, prev = from.front ? s[1] : s.at(-2); if (id === (from.front ? s[0] : s.at(-1))) return; if (s.length > 1 && id === prev) back(from.front); else lay(id, from.front);
}
const near = (x, y, r) => { let b = r, id = -1; T.stops.forEach((s, i) => { const [a, c] = spot(s), d = Math.hypot(a - x, c - y); if (d < b) { b = d; id = i; } }); return id; };
canvas.addEventListener('pointerdown', e => { audio(); if (T.over || hand) return; const id = near(e.clientX, e.clientY, e.pointerType === 'mouse' ? 24 : 34); if (id < 0) return; canvas.setPointerCapture(e.pointerId); hand = { pointer: e.pointerId, id, last: id, x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointermove', e => { if (hand?.pointer !== e.pointerId) return; hand.x = e.clientX; hand.y = e.clientY; const id = near(e.clientX, e.clientY, 22); if (id >= 0 && id !== hand.last) { hand.last = id; hand.moved = true; reach(hand, id); } else if (id < 0) hand.last = -1; });
canvas.addEventListener('pointerup', e => { if (hand?.pointer !== e.pointerId) return; const h = hand; hand = null; if (!h.moved && near(e.clientX, e.clientY, 34) === h.id) tap(h.id); if (h.fresh) scrap(h); tell(); });
canvas.addEventListener('pointercancel', () => { if (hand?.fresh) scrap(hand); hand = null; });
function scrap(h) { if (T.lines[pick].stops.length < 2) { T.lines[pick].stops = []; choose(h.was); } }      // a new line that never got anywhere leaves the old one chosen

// ---------- the map, drawn ----------
const poly = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); };
function shape(kind, x, y, r) { ctx.beginPath(); if (kind === 'home') ctx.arc(x, y, r, 0, 7); else if (kind === 'works') ctx.rect(x - r * .9, y - r * .9, r * 1.8, r * 1.8); else { ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r * 1.1, y + r * .8); ctx.lineTo(x - r * 1.1, y + r * .8); ctx.closePath(); } }
const aside = k => (k - 1.5) * Math.max(4, u * .62);                      // each line keeps to its own side, so two on one street can both be seen
function track(k, a, b) { const o = aside(k); return way(a, b).map(p => { const [x, y] = at(...p); return [x + o, y + o * .6]; }); }
function stroke(k, wide, colour) { ctx.lineWidth = wide; ctx.strokeStyle = colour; const s = T.lines[k].stops; for (let i = 1; i < s.length; i++) { poly(track(k, T.stops[s[i - 1]], T.stops[s[i]])); ctx.stroke(); } }
function draw() {
  const wide = clamp(u * .62, 4, 7); ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 2; for (const side of [-3.2, 3.2]) { poly(Array.from({ length: 60 }, (_, i) => { const y = -2 + i / 59 * (H + 4); return at(river(T, y) + side, y); })); ctx.stroke(); }      // the river: two banks, and short strokes of current between
  ctx.lineWidth = 1.25; for (let y = 1, n = 0; y < H; y += 2.6, n++) { const x = river(T, y) + [-1.4, .9, -.2, 1.6][n % 4]; poly([at(x, y - .8), at(river(T, y + .9) + x - river(T, y), y + .9)]); ctx.stroke(); }
  for (let k = 0; k < LINES; k++) { stroke(k, wide + (k === pick ? 4 : 2), INK); if (k) stroke(k, wide, HUE[k]); }
  if (hand?.moved || (hand && Math.hypot(hand.x - spot(T.stops[hand.id])[0], hand.y - spot(T.stops[hand.id])[1]) > 22)) { const l = T.lines[pick].stops, e = hand.front === undefined ? T.stops[hand.id] : T.stops[hand.front ? l[0] : l.at(-1)]; if (e && !(hand.front !== undefined && loops(T.lines[pick]))) { ctx.setLineDash([6, 7]); ctx.lineWidth = 3; ctx.strokeStyle = INK; poly([spot(e), [hand.x, hand.y]]); ctx.stroke(); ctx.setLineDash([]); } }
  const r = clamp(u * 1.45, 9, 15), pip = clamp(u * .5, 3.2, 5.4);
  for (const s of T.stops) {
    const [x, y] = spot(s), on = T.lines[pick].stops, end = on.length && !loops(T.lines[pick]) && (s.id === on[0] || s.id === on.at(-1)); if (s.full > 0) { ctx.beginPath(); ctx.arc(x, y, r + 9, -Math.PI / 2, -Math.PI / 2 + s.full * 2 * Math.PI); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); }
    if (end) { ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]); }
    shape(s.kind, x, y, r); ctx.fillStyle = PIECE; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    const left = x > innerWidth - 90; ctx.fillStyle = INK; s.wait.slice(0, 20).forEach((w, i) => { shape(w, x + (left ? -1 : 1) * (r + 9 + (i % 5) * pip * 2.6), y - r * .6 + Math.floor(i / 5) * pip * 2.8, pip); ctx.fill(); });
  }
  for (let k = 0; k < LINES; k++) for (const v of T.lines[k].trams) {
    const s = T.lines[k].stops, a = T.stops[s[v.i]], b = T.stops[s[v.i + v.dir]] ?? T.stops[s[ahead(T.lines[k], v)]]; if (!a || !b) continue; const w = track(k, a, b), l1 = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]), l2 = Math.hypot(w[2][0] - w[1][0], w[2][1] - w[1][1]), d = v.p * (l1 + l2), first = d < l1 && l1 > 0 || l2 === 0, [p, q, f] = first ? [w[0], w[1], l1 ? d / l1 : 0] : [w[1], w[2], l2 ? (d - l1) / l2 : 0];
    ctx.save(); ctx.translate(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f); let turn = Math.atan2(q[1] - p[1], q[0] - p[0]); if (Math.abs(turn) > Math.PI / 2 + .01) turn += Math.PI; ctx.rotate(turn); const L = pip * 9.4, h = pip * 5.6; ctx.fillStyle = HUE[k]; ctx.strokeStyle = k ? INK : PIECE; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-L / 2, -h / 2, L, h, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = k === 0 || k === 2 ? PIECE : INK; v.load.forEach((w2, i) => { shape(w2, (i % 3 - 1) * pip * 2.7, (Math.floor(i / 3) - .5) * pip * 2.5, pip * .85); ctx.fill(); }); ctx.restore();
  }
}
function resize() {
  const d = Math.min(devicePixelRatio || 1, 2), [a, b, c] = ['.intro', '.readout', '.rail'].map(q => document.querySelector(q).getBoundingClientRect()), side = c.left > innerWidth / 2 && c.height > innerHeight * .4; canvas.width = innerWidth * d; canvas.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  const x0 = 6, x1 = (side ? c.left : innerWidth) - 6, y0 = (side ? a.bottom : Math.max(a.bottom, b.bottom)) + 6, y1 = (side ? b.top : c.top) - 6, w = x1 - x0, h = Math.max(120, y1 - y0); tall = h > w; u = Math.min(w / (tall ? H : W), h / (tall ? W : H)); ox = x0 + (w - (tall ? H : W) * u) / 2; oy = y0 + (h - (tall ? W : H) * u) / 2; buttons(); draw();      // a tall window gets the town turned on its side
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); for (const q of ['.rail', '.readout']) new ResizeObserver(resize).observe(document.querySelector(q));

let actx; const audio = () => { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); };
function blip(a, b, len, vol, wait = 0) { if (!actx) return; const t = actx.currentTime + wait, o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len); }

// ---------- hands ----------
$('rail').addEventListener('submit', e => e.preventDefault());
const pause = on => { running = !on; $('run').textContent = on ? 'Go on' : 'Pause'; $('run').setAttribute('aria-pressed', on); };
$('run').addEventListener('click', () => { audio(); if (T.over) return begin(T.number); pause(running); said(running ? 'Running.' : 'Stopped the clock. Lines can still be laid.'); });
$('fast').addEventListener('click', () => { fast = !fast; $('fast').setAttribute('aria-pressed', fast); });
$('tram').addEventListener('click', () => { if (board(T, pick)) said(`Line ${pick + 1} has ${T.lines[pick].trams.length} trams.`); tell(); });
$('lift').addEventListener('click', () => { lift(T, pick); buttons(); said(`Line ${pick + 1} is taken up. Its rail and trams are yours to use again.`); tell(); });
$('next').addEventListener('click', () => begin(T.number + 1));
for (const r of document.querySelectorAll('input[name=line]')) r.addEventListener('change', () => { choose(+r.value); const n = T.lines[pick].stops.length; said(n > 1 ? `Line ${pick + 1} calls at ${n} stops. Drag from either end to lay more.` : `Line ${pick + 1} is not laid yet.`); });
addEventListener('keydown', e => { if (e.code !== 'KeyP' || e.ctrlKey || e.metaKey || e.altKey || T.over) return; pause(running); });
const asked = () => { const n = parseInt(location.hash.slice(1), 10); return n > 0 && n < 1e6 ? n : 1; }; addEventListener('hashchange', () => { if (asked() !== T.number) begin(asked()); });

function tick(dt) {
  if (!running || T.over || !begun()) return; const n = T.stops.length, was = T.carried, e = step(T, dt); if (T.carried > was) blip(620, 660, .05, .025);
  if (T.stops.length > n) { const s = T.stops.at(-1); buttons(); blip(440, 587, .16, .07); if (e !== 'day') said(`A new ${NAME[s.kind].toLowerCase()} has opened.`); }
  if (e === 'day') { said(`Day ${day(T)}: one more tram, and 42 more of rail.`); blip(523, 523, .15, .07); blip(659, 659, .2, .07, .12); }
  const tight = T.stops.find(s => s.full > .3); if (tight && T.t - seen > 9) { seen = T.t; said(`${NAME[tight.kind]} ${tight.id + 1} has more waiting than it can hold. Get a tram to it before its ring closes.`); blip(220, 200, .25, .08); }
  if (e === 'over') { const best = +store.get(key()), record = T.carried > best; if (record) store.set(key(), T.carried); $('run').textContent = 'Start again'; $('run').setAttribute('aria-pressed', false); said(`${NAME[T.over.kind]} ${T.over.id + 1} was left waiting too long, on day ${day(T)}. You carried ${T.carried}.${record ? ' That is your best for this town.' : ` Your best here is ${best}.`}`); blip(300, 80, .7, .12); }
}
let last = performance.now();
function frame(t) { requestAnimationFrame(frame); const dt = clamp((t - last) / 1000, 0, .05); last = t; tick(dt); if (fast) tick(dt); tell(); draw(); }
begin(asked(), location.hash.length > 1); if (new URLSearchParams(location.search).has('test')) test(); else requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
function test() {
  const q = new URLSearchParams(location.search), sum = T => T.stops.reduce((a, s) => a + s.wait.length, 0) + T.lines.reduce((a, l) => a + l.trams.reduce((b, v) => b + v.load.length, 0), 0);
  const tend = (T, all = true) => { for (let g = 0; g < 6; g++) { const on = new Set(T.lines.flatMap(l => l.stops)), s = T.stops.find(o => !on.has(o.id)); if (!s) break; let best = null; T.lines.forEach((l, k) => { if (l.stops.length > 1 && !loops(l)) for (const f of [true, false]) { const c = cost(T, T.stops[f ? l.stops[0] : l.stops.at(-1)], s) + l.stops.length * 2.5; if (!best || c < best.c) best = { c, k, f }; } }); const k = T.lines.findIndex(l => !l.stops.length); if (k >= 0 && T.spare) { const o = T.stops.filter(p => p !== s).sort((a, b) => cost(T, a, s) - cost(T, b, s))[0]; if (!best || cost(T, o, s) + 6 < best.c) { if (cost(T, o, s) > T.rail) break; extend(T, k, o.id); extend(T, k, s.id); continue; } } if (!best || extend(T, best.k, s.id, best.f)) break; } if (all && T.spare) { const l = T.lines.map((l, k) => [l.stops.length > 1 ? l.stops.reduce((a, i) => a + T.stops[i].wait.length, 0) / (l.trams.length + .5) : -1, k]).sort((a, b) => b[0] - a[0])[0]; if (l[0] > 4) board(T, l[1]); } };
  for (const n of [1, 2, 9]) { const t = makeTown(n); let i = 0, laid = 0; while (!t.over && t.t < DAY * 5) { if (i++ % 60 === 0) tend(t); step(t, 1 / 30); laid = t.lines.reduce((a, l) => a + l.stops.reduce((b, s, j) => b + (j ? cost(t, t.stops[l.stops[j - 1]], t.stops[s]) : 0), 0), 0); if (Math.abs(laid + t.rail - 95 - 42 * (day(t) - 1)) > .01) { console.assert(false, 'rail is neither made nor lost', laid, t.rail); break; } } console.assert(t.carried > 60 && t.t > DAY * 3, `town ${n} can be kept going for three days by a plain hand`, t.carried, t.t / DAY); console.assert(t.lines.every(l => l.trams.every(v => v.load.length <= HOLD && v.i >= 0 && v.i < l.stops.length)), 'no tram is over full or off its line'); }
  const a = makeTown(4), b = makeTown(4), c = makeTown(5); console.assert(a.stops.every((s, i) => s.x === b.stops[i].x) && a.stops[0].x !== c.stops[0].x, 'a number is always the same town');
  for (let i = 0; i < 23; i++) grow(a); console.assert(a.stops.length === 26 && a.stops.every((s, i) => Math.abs(s.x - river(a, s.y)) >= 6 && a.stops.every((o, j) => j <= i || Math.hypot(o.x - s.x, o.y - s.y) > 4)), 'stops stand clear of the water and of each other', a.stops.length);
  extend(b, 0, 0); extend(b, 0, 1); b.rail = 999; extend(b, 0, 2); const rail = b.rail; extend(b, 0, 0); console.assert(loops(b.lines[0]) && extend(b, 0, 1) === 'loop', 'two ends that meet make a ring'); shorten(b, 0); console.assert(Math.abs(b.rail - rail) < 1e-9 && !loops(b.lines[0]) && extend(b, 0, 1) === 'twice', 'track taken back gives all its rail back'); b.rail = 0; const far = b.rnd; b.stops.push({ x: 95, y: 5, kind: 'home', wait: [], full: 0, id: 3 }); console.assert(extend(b, 0, 3) === 'rail' && far, 'no rail, no track');
  const p = way({ x: 0, y: 0 }, { x: 10, y: 4 }); console.assert(p[1][0] === 4 && p[1][1] === 4 && Math.abs(wayLong(p) - (6 + 4 * Math.SQRT2)) < 1e-9, 'the slant first, then the straight');
  begin(1, false); tap(0); tap(1); console.assert(T.lines[0].stops.length === 2 && T.lines[0].trams.length === 1 && begun(), 'pressing two stops lays a line and puts a tram on it'); console.log('TRAMLINES SELFTEST DONE', $('readout').textContent);
  // a town part-way, to look at: index.html?test&days=5
  begin(+q.get('town') || 1, false); const days = +q.get('days'); if (days) { let i = 0; while (!T.over && T.t < DAY * days) { if (i++ % 60 === 0) tend(T); step(T, 1 / 30); } buttons(); said('Circles are homes, squares works, triangles markets.'); tell(); } draw();
}
