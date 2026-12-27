// The town and the runner in it: no drawing here, so the same code runs the player, the rival and the checks.
export const R = .3, H = 1.7, SPEED = 8, LEAP = 9, G = 24, REACH = 1.35, CELLS = 9, LETTERS = 5;      // half the runner's width, height, running speed, speed off the ground, pull, how far above the feet a ledge can be caught, blocks a side, letters a round
const PITCH = 10.5, AVENUE = 6;                                         // one roof to the next, and how much wider every third gap is
export const at = i => (i - 4) * PITCH + (Math.floor(i / 3) - 1) * AVENUE;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function dice(n) { let a = n * 0x9e3779b9 >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function makeTown(number) {
  for (let go = 0; ; go++) { const town = lay(number, dice(number * 97 + go * 7919)); if (town) return town; }      // a town cut in two by its towers is thrown away and laid again
}
function lay(number, rnd) {
  const N = CELLS * CELLS, h = [], boxes = [], cells = [], links = Array.from({ length: N }, () => []), a0 = rnd() * 6, b0 = rnd() * 6;
  const tower = Array.from({ length: N }, () => rnd() < .06);
  for (let k = 0; k < N; k++) { const i = k % CELLS, j = Math.floor(k / CELLS); h[k] = Math.round(12 + 3 * Math.sin(i * .8 + a0) + 3 * Math.cos(j * .7 + b0) + rnd() * 5 - 2.5); }
  const near = k => { const i = k % CELLS; return [i > 0 ? k - 1 : -1, i < CELLS - 1 ? k + 1 : -1, k - CELLS, k + CELLS].filter(m => m >= 0 && m < N); };
  for (let pass = 0; pass < 20; pass++) for (let k = 0; k < N; k++) for (const m of near(k)) if (h[k] > h[m] + 2) h[k] = h[m] + 2;      // no roof stands more than a leap and a ledge above the next
  const box = (x, z, hx, hz, y0, y1, kind) => { const b = { x0: x - hx, x1: x + hx, y0, y1, z0: z - hz, z1: z + hz, kind }; boxes.push(b); return b; };
  for (let k = 0; k < N; k++) {
    const x = at(k % CELLS), z = at(Math.floor(k / CELLS)), hx = 3.4 + rnd() * .7, hz = 3.4 + rnd() * .7;
    if (tower[k]) h[k] += 9;
    cells.push(box(x, z, hx, hz, 0, h[k], tower[k] ? 'tower' : 'roof'));
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {      // things on the roof stand in its corners, so the two ways across the middle stay clear
      const u = rnd(), px = x + sx * 2.35, pz = z + sz * 2.35;
      if (u < .3) box(px, pz, .45, .45, h[k], h[k] + 1.2, 'chimney'); else if (u < .38) box(px, pz, .8, .8, h[k], h[k] + 2.4, 'tank'); else if (u < .5) box(px, pz, .8, .6, h[k], h[k] + .4, 'skylight');
    }
  }
  const link = (k, m, plank) => { links[k].push({ to: m, plank }); links[m].push({ to: k, plank }); };
  for (let line = 0; line < CELLS; line += 3) for (const edge of [2, 5]) for (const across of [true, false]) {      // one plank over each side of each square of nine, wherever two roofs come nearest to level
    let best = null;
    for (let n = line; n < line + 3; n++) { const k = across ? n * CELLS + edge : edge * CELLS + n, m = across ? k + 1 : k + CELLS; if (!tower[k] && !tower[m]) { const d = Math.abs(h[k] - h[m]) + rnd() * .5; if (!best || d < best.d) best = { d, k, m, across }; } }
    if (!best) return null;
    const { k, m } = best, A = cells[k], B = cells[m], top = Math.min(h[k], h[m]) + .06;      // it lies on the lower roof and runs up against the higher
    const b = across ? { x0: A.x1 - (h[k] <= h[m] ? .7 : 0), x1: B.x0 + (h[m] <= h[k] ? .7 : 0), z0: at(Math.floor(k / CELLS)) - .5, z1: at(Math.floor(k / CELLS)) + .5 } : { x0: at(k % CELLS) - .5, x1: at(k % CELLS) + .5, z0: A.z1 - (h[k] <= h[m] ? .7 : 0), z1: B.z0 + (h[m] <= h[k] ? .7 : 0) };
    boxes.push({ ...b, y0: top - .18, y1: top, kind: 'plank' }); link(k, m, true);
  }
  for (let k = 0; k < N; k++) { const i = k % CELLS; if (!tower[k]) for (const m of [i % 3 < 2 ? k + 1 : -1, Math.floor(k / CELLS) % 3 < 2 ? k + CELLS : -1]) if (m > 0 && !tower[m]) link(k, m, false); }
  const town = { number, boxes, cells, links, h, tower }, start = 40;
  if (tower[start]) return null;
  if (cells.some((_, k) => !tower[k] && !route(town, start, k))) return null;
  const stops = []; let from = start;
  while (stops.length < LETTERS) { const k = Math.floor(rnd() * N), far = Math.abs(k % CELLS - from % CELLS) + Math.abs(Math.floor(k / CELLS) - Math.floor(from / CELLS)); if (!tower[k] && k !== start && !stops.includes(k) && far >= 4) stops.push(from = k); }
  return Object.assign(town, { start, stops });
}
// The shortest way from roof to roof, as the list of roofs after the first.
export function route(town, from, to) {
  const back = new Map([[from, -1]]), line = [from];
  for (const k of line) { if (k === to) { const out = []; for (let n = k; n !== from; n = back.get(n)) out.unshift(n); return out; } for (const { to: m } of town.links[k]) if (!back.has(m)) { back.set(m, k); line.push(m); } }
  return null;
}

const hit = (boxes, x, y, z) => { for (const b of boxes) if (x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1 && y + H > b.y0 && y < b.y1) return b; return null; };
export const newBody = town => ({ x: at(4), y: town.h[town.start], z: at(4), vx: 0, vy: 0, vz: 0, ground: true, late: 0, early: 0, held: false, climb: null, down: 0, safe: [at(4), town.h[town.start], at(4)], face: 0, top: SPEED, event: null });
// One small step. want: { x, z } a direction no longer than 1, jump: the key went down since the last step, hold: it is still down.
export function step(b, want, dt, town) {
  b.event = null; const boxes = town.boxes;
  if (b.down > 0) { b.down -= dt; if (b.down <= 0) { [b.x, b.y, b.z] = b.safe; b.vx = b.vy = b.vz = 0; b.ground = true; b.event = 'back'; } return; }      // in the street: a moment, then back on the last roof
  const L = Math.hypot(want.x, want.z); if (L > .1) b.face = Math.atan2(want.x, want.z);
  if (b.climb) { const c = b.climb; b.y += 5.5 * dt; if (b.y >= c.top) { b.y = c.top; b.x += c.x * .5; b.z += c.z * .5; b.vx = c.x * 5; b.vz = c.z * 5; b.vy = 0; b.climb = null; b.ground = true; } return; }
  const pull = (b.ground ? 55 : 20) * dt, tx = want.x * b.top - b.vx, tz = want.z * b.top - b.vz, d = Math.hypot(tx, tz), k = d > pull ? pull / d : 1; b.vx += tx * k; b.vz += tz * k;
  b.late = b.ground ? .1 : b.late - dt; b.early = want.jump ? .12 : b.early - dt;      // a jump just off the edge, or just before landing, still counts
  if (b.early > 0 && b.late > 0) { b.vy = LEAP; b.ground = false; b.late = b.early = 0; b.event = 'jump'; }
  for (const axis of ['x', 'z']) {
    const v = axis === 'x' ? 'vx' : 'vz', next = b[axis] + b[v] * dt, X = axis === 'x' ? next : b.x, Z = axis === 'z' ? next : b.z, wall = hit(boxes, X, b.y, Z);
    if (!wall) { b[axis] = next; continue; }
    const rise = wall.y1 - b.y, s = Math.sign(b[v]);
    if (b.ground && rise <= .45 && !hit(boxes, X, wall.y1, Z)) { b[axis] = next; b.y = wall.y1; continue; }      // a kerb is stepped over
    const cx = axis === 'x' ? s : 0, cz = axis === 'z' ? s : 0;
    if (!b.ground && rise > 0 && rise <= REACH && want[axis] * s > .3 && !hit(boxes, b.x + cx * .5, wall.y1, b.z + cz * .5)) { b.climb = { top: wall.y1, x: cx, z: cz }; b.vx = b.vz = b.vy = 0; b.event = 'climb'; return; }      // a ledge in reach is caught
    b[v] = 0;
  }
  b.vy = Math.max(-30, b.vy - G * (b.vy > 3 && !want.hold ? 2 : 1) * dt);      // let go early for a short hop
  const y = b.y + b.vy * dt, floor = hit(boxes, b.x, y, b.z), was = b.ground;
  if (floor && b.vy <= 0) { if (!was) b.event = 'land'; b.y = floor.y1; b.vy = 0; b.ground = true; b.on = floor; if (floor.kind === 'roof') { const m = .7, p = [clamp(b.x, floor.x0 + m, floor.x1 - m), floor.y1, clamp(b.z, floor.z0 + m, floor.z1 - m)]; if (!hit(boxes, ...p)) b.safe = p; } }
  else if (floor) b.vy = 0; else { b.y = y; b.ground = false; }
  if (b.y <= 0) { b.y = 0; b.down = 1.2; b.event = 'fell'; }
}
export const cellOf = (town, b) => town.cells.findIndex(c => b.x > c.x0 - R && b.x < c.x1 + R && b.z > c.z0 - R && b.z < c.z1 + R);
export const reached = (town, b, k) => b.ground && Math.hypot(b.x - at(k % CELLS), b.z - at(Math.floor(k / CELLS))) < 1.6 && Math.abs(b.y - town.h[k]) < 1;
// The rival's head: along the shortest way, down the middle of each roof, a leap at each edge. m keeps where it is up to.
export function think(town, b, goal, m) {
  const here = cellOf(town, b), want = { x: 0, z: 0, jump: false, hold: true };
  if (here >= 0 && b.ground && (here !== m.here || goal !== m.goal)) { m.here = here; m.goal = goal; m.next = here === goal ? goal : route(town, here, goal)?.[0] ?? goal; }
  const c = town.cells[m.here], n = m.next, gx = at(n % CELLS), gz = at(Math.floor(n / CELLS)), hx = at(m.here % CELLS), hz = at(Math.floor(m.here / CELLS));
  const alongX = Math.abs(gx - hx) > 1, off = alongX ? gz - b.z : gx - b.x, on = b.on === c || here === m.here;
  if (n === m.here) { const dx = gx - b.x, dz = gz - b.z, L = Math.hypot(dx, dz) || 1; want.x = dx / L; want.z = dz / L; }
  else {
    const s = Math.sign(alongX ? gx - hx : gz - hz), plank = town.links[m.here].find(l => l.to === n)?.plank, edge = alongX ? (s > 0 ? c.x1 - b.x : b.x - c.x0) : (s > 0 ? c.z1 - b.z : b.z - c.z0);
    const fwd = on && Math.abs(off) > .35 && edge < 2.6 ? 0 : 1, side = clamp(off * 3, -1, 1), L = Math.hypot(fwd, side) || 1;      // square up to the middle before going over
    want[alongX ? 'x' : 'z'] = s * fwd / L; want[alongX ? 'z' : 'x'] = side / L;
    if (b.ground && fwd && (plank ? !on && town.h[n] > b.y + .3 && Math.abs(alongX ? (s > 0 ? town.cells[n].x0 - b.x : b.x - town.cells[n].x1) : (s > 0 ? town.cells[n].z0 - b.z : b.z - town.cells[n].z1)) < 1.6 : edge < .3)) want.jump = true;
  }
  return want;
}
