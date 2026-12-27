// The town, its trams and the people waiting for them: no drawing here. The town is 100 by 62; a river runs down the middle of it.
export const W = 100, H = 62, LINES = 4, DAY = 50, HOLD = 6, ROOM = 8, PATIENCE = 16, BRIDGE = 10, KINDS = ['home', 'works', 'market'];      // seconds in a day, seats on a tram, how many a stop holds, how long it can be over full, what a crossing adds in rail
const PACE = 9, FROM = 5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function dice(n) { let a = Math.imul(n, 0x9e3779b9) >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hour = T => FROM + (T.t % DAY) / DAY * 19, day = T => Math.floor(T.t / DAY) + 1;
export const river = (T, y) => T.bed + 15 * Math.sin(y / H * 3.6 + T.bend);
export function makeTown(number) {
  const rnd = dice(number * 31 + 7), T = { number, rnd, t: 0, bed: 44 + rnd() * 12, bend: rnd() * 6.283, stops: [], lines: Array.from({ length: LINES }, () => ({ stops: [], trams: [] })), rail: 95, spare: 2, carried: 0, over: null, due: 9, far: {} };
  for (const k of ['home', 'works', 'home']) grow(T, k); return T;
}
// A new stop, somewhere in the part of town that has been reached, clear of the others and of the water.
export function grow(T, kind) {
  const r = T.rnd, n = T.stops.length, homes = T.stops.filter(s => s.kind === 'home').length; kind ??= homes < n * .52 ? 'home' : !T.stops.some(s => s.kind === 'market') && n > 4 ? 'market' : r() < .68 ? 'works' : 'market';
  for (let tries = 0, gap = 13; tries < 600; tries++) { if (tries % 60 === 59) gap *= .93; const reach = clamp(.34 + n * .045, 0, 1), x = W / 2 + (r() * 2 - 1) * (W / 2 - 7) * reach, y = H / 2 + (r() * 2 - 1) * (H / 2 - 7) * reach; if (Math.abs(x - river(T, y)) < 6 || T.stops.some(s => Math.hypot(s.x - x, s.y - y) < gap)) continue; T.stops.push({ x, y, kind, wait: [], full: 0, id: n }); chart(T); return T.stops.at(-1); }
  return null;
}
// Track runs straight or on the slant, as on a town map: the slant first, then the straight.
export function way(a, b) { const dx = b.x - a.x, dy = b.y - a.y, m = Math.min(Math.abs(dx), Math.abs(dy)); return [[a.x, a.y], [a.x + Math.sign(dx) * m, a.y + Math.sign(dy) * m], [b.x, b.y]]; }
export const wayLong = w => Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]) + Math.hypot(w[2][0] - w[1][0], w[2][1] - w[1][1]);
export const crosses = (T, a, b) => (a.x < river(T, a.y)) !== (b.x < river(T, b.y));
export const cost = (T, a, b) => wayLong(way(a, b)) + (crosses(T, a, b) ? BRIDGE : 0);
export const loops = l => l.stops.length > 3 && l.stops[0] === l.stops.at(-1);
// Lay track from one end of a line to a stop. Returns what went wrong, or nothing.
export function extend(T, k, id, front = false) {
  const l = T.lines[k], s = l.stops; if (!s.length) { s.push(id); return; } if (loops(l)) return 'loop'; const end = front ? s[0] : s.at(-1); if (id === end) return 'same';
  const closing = id === (front ? s.at(-1) : s[0]) && s.length > 2; if (s.includes(id) && !closing) return 'twice'; const c = cost(T, T.stops[end], T.stops[id]); if (c > T.rail + 1e-9) return 'rail';
  T.rail -= c; if (front) { s.unshift(id); for (const v of l.trams) v.i++; } else s.push(id); if (s.length === 2 && !l.trams.length && T.spare > 0) board(T, k); chart(T);
}
export function shorten(T, k, front = false) { const l = T.lines[k], s = l.stops; if (s.length < 2) { s.length = 0; return; } const a = front ? s[0] : s.at(-1), b = front ? s[1] : s.at(-2); T.rail += cost(T, T.stops[a], T.stops[b]); if (front) s.shift(); else s.pop(); for (const v of l.trams) { if (front) v.i--; if (v.i < 0 || v.i > s.length - 1) { v.i = clamp(v.i, 0, s.length - 1); v.p = 0; } if (v.p > 0 && s[v.i + v.dir] === undefined) v.p = 0; } if (s.length < 2) lift(T, k); chart(T); }
export function lift(T, k) { const l = T.lines[k], s = l.stops; for (let i = 1; i < s.length; i++) T.rail += cost(T, T.stops[s[i - 1]], T.stops[s[i]]); for (const v of l.trams) { T.spare++; const at = T.stops[s[clamp(v.i, 0, s.length - 1)]]; at?.wait.push(...v.load); } l.stops = []; l.trams = []; chart(T); }
export function board(T, k) { const l = T.lines[k]; if (T.spare < 1 || l.stops.length < 2) return false; T.spare--; l.trams.push({ i: l.trams.length % 2 ? l.stops.length - 1 : 0, dir: l.trams.length % 2 ? -1 : 1, p: 0, rest: .4, load: [] }); return true; }
// How far every stop is from the nearest place of each kind, along the track.
export function chart(T) {
  const n = T.stops.length, near = Array.from({ length: n }, () => []); for (const l of T.lines) for (let i = 1; i < l.stops.length; i++) { const a = l.stops[i - 1], b = l.stops[i], d = wayLong(way(T.stops[a], T.stops[b])) + 5; near[a].push([b, d]); near[b].push([a, d]); }
  for (const kind of KINDS) { const d = T.stops.map(s => s.kind === kind ? 0 : Infinity), open = new Set(d.keys()); while (open.size) { let u = -1; for (const v of open) if (u < 0 || d[v] < d[u]) u = v; open.delete(u); if (d[u] === Infinity) break; for (const [v, w] of near[u]) if (d[u] + w < d[v] - 1e-9) d[v] = d[u] + w; } T.far[kind] = d; }
}
export const ahead = (l, v) => { const n = l.stops.length; if (loops(l)) { const j = v.i + v.dir; return j < 0 ? n - 2 : j > n - 1 ? 1 : j; } return v.i + v.dir < 0 || v.i + v.dir > n - 1 ? v.i - v.dir : v.i + v.dir; };
const swell = (h, a, b) => h > a && h < b ? Math.sin((h - a) / (b - a) * Math.PI) : 0;
export function crowd(T, kind) {                                         // how fast people come to a stop at this hour, and where they mean to go
  const h = hour(T), more = 1 + .2 * (day(T) - 1) + .012 * (day(T) - 1) ** 2; if (kind === 'home') return [more * (.016 + .13 * swell(h, 5.5, 10.5)), h < 11 ? 'works' : 'market']; if (kind === 'works') return [more * (.01 + .15 * swell(h, 14.5, 20)), 'home']; return [more * (.02 + .09 * swell(h, 10, 21)), 'home'];
}
export function step(T, dt) {
  if (T.over) return null; const was = day(T); T.t += dt; let word = null; if (day(T) !== was) { T.rail += 42; T.spare++; word = 'day'; }
  T.due -= dt; if (T.due <= 0 && T.stops.length < 26) { grow(T); T.due = 13 + T.stops.length * .35; word ??= 'stop'; }
  for (const s of T.stops) {
    const [rate, want] = crowd(T, s.kind); if (T.rnd() < rate * dt && T.stops.some(o => o.kind === want)) s.wait.push(want);
    s.full = s.wait.length > ROOM ? s.full + dt / PATIENCE : Math.max(0, s.full - dt / PATIENCE * 1.5); if (s.full >= 1) { T.over = s; return 'over'; }
  }
  for (const l of T.lines) if (l.stops.length > 1) for (const v of l.trams) {
    if (v.rest > 0) { v.rest -= dt; continue; }
    if (v.p === 0) {                                                     // standing at a stop: off, then on
      const here = l.stops[v.i], s = T.stops[here], j = ahead(l, v); if (!v.done) { const kept = []; let moved = 0; const next = l.stops[j]; for (const w of v.load) { if (s.kind === w) { T.carried++; moved++; } else if (T.far[w][next] < T.far[w][here]) kept.push(w); else { s.wait.push(w); moved++; } } v.load = kept; const stay = []; for (const w of s.wait) { if (v.load.length < HOLD && T.far[w][next] < T.far[w][here]) { v.load.push(w); moved++; } else stay.push(w); } s.wait = stay; v.done = true; v.rest = .35 + moved * .09; continue; }
      if (!loops(l) && (v.i + v.dir < 0 || v.i + v.dir > l.stops.length - 1)) v.dir = -v.dir; v.to = j; v.done = false; if (loops(l)) { if (v.i === l.stops.length - 1 && j === 1) v.i = 0; if (v.i === 0 && j === l.stops.length - 2 && v.dir < 0) v.i = l.stops.length - 1; }
    }
    const a = T.stops[l.stops[v.i]], b = T.stops[l.stops[v.i + v.dir]]; if (!b) { v.p = 0; continue; } v.p += PACE * dt / Math.max(1, wayLong(way(a, b))); if (v.p >= 1) { v.i += v.dir; v.p = 0; v.done = false; }
  }
  return word;
}
