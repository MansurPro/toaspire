// Nine holes from a number, and the ball that is played round them: no drawing here.
export const PULL = 9.81, HOLES = 9, CUP = .16, WIDE = 95, FAIR = 15;    // the cup is half as wide again as a real one; half the width of the land, and of the mown strip
export const CLUBS = [{ name: 'Wood', v: 66, loft: 13 }, { name: 'Long iron', v: 55, loft: 21 }, { name: 'Short iron', v: 43, loft: 34 }, { name: 'Wedge', v: 29, loft: 52 }, { name: 'Putter', v: 9.5, loft: 0 }];
export const LIE = { tee: { word: 'on the tee', keep: 1, up: .35, along: .7, drag: .16 }, fairway: { word: 'on the fairway', keep: 1, up: .38, along: .72, drag: .16 }, green: { word: 'on the green', keep: 1, up: .32, along: .72, drag: .062 }, rough: { word: 'in the rough', keep: .82, up: .25, along: .55, drag: .42 }, sand: { word: 'in the sand', keep: .6, up: .04, along: .25, drag: .95 }, water: { word: 'in the water' }, out: { word: 'off the land' } };      // how much of the swing gets through, what a bounce keeps, how fast a roll dies
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function dice(n) { let a = Math.imul(n, 0x9e3779b9) >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PARS = [4, 3, 5, 4, 3, 4, 5, 3, 4];                                // which kind of hole comes when: two fives, three threes and four fours, thirty-five in all
export function makeHole(course, k) {
  const rnd = dice(course * 131 + k * 17 + 5), par = PARS[(k + course) % 9], length = Math.round(par === 3 ? 105 + rnd() * 65 : par === 4 ? 230 + rnd() * 100 : 380 + rnd() * 70), bend = par === 3 ? 0 : (rnd() < .5 ? -1 : 1) * (12 + rnd() * 26), waves = [];
  for (let i = 0; i < 7; i++) { const long = 55 + rnd() * 130, a = rnd() * 6.283; waves.push([Math.cos(a) * 6.283 / long, Math.sin(a) * 6.283 / long, rnd() * 6.283, long / 75 * (.45 + rnd() * .55)]); }
  const mid = z => bend * Math.sin(clamp(z / length, 0, 1) * Math.PI), wild = (x, z) => waves.reduce((s, w) => s + w[3] * Math.sin(x * w[0] + z * w[1] + w[2]), 0);
  const tee = { x: 0, z: 0, y: wild(0, 0) }, cup = { x: 0, z: length }, lean = rnd() * 6.283, tilt = .012 + rnd() * .018, gy = wild(0, length), green = { x: (rnd() - .5) * 6, z: length + (rnd() - .5) * 6, r: 11 + rnd() * 3 }, ponds = [], sand = [], trees = [];
  const pool = (list, x, z, a, b, turn) => list.push({ x, z, a, b, c: Math.cos(turn), s: Math.sin(turn) }), within = (e, x, z) => { const dx = x - e.x, dz = z - e.z; return Math.hypot((dx * e.c + dz * e.s) / e.a, (dz * e.c - dx * e.s) / e.b); };
  for (let i = 0, n = 2 + Math.floor(rnd() * 2); i < n; i++) { const a = lean + i * 6.283 / n + rnd(), d = green.r + 6 + rnd() * 2; pool(sand, green.x + Math.cos(a) * d, green.z + Math.sin(a) * d, 5 + rnd() * 2, 3 + rnd(), a + 1.57); }
  if (par > 3) pool(sand, mid(length * .62) + (rnd() < .5 ? -1 : 1) * (FAIR + 1), length * .62, 8, 5, rnd() * 3);
  if (rnd() < .62) { if (par === 3) pool(ponds, (rnd() - .5) * 20, length * .5, 15 + rnd() * 9, 11 + rnd() * 6, rnd()); else { const z = length * (.38 + rnd() * .3), s = rnd() < .5 ? -1 : 1; pool(ponds, mid(z) + s * (FAIR + 12), z, 13 + rnd() * 5, 22 + rnd() * 8, 0); } }
  for (const p of ponds) p.y = Math.min(...Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283, u = Math.cos(a) * p.a * 1.25, v = Math.sin(a) * p.b * 1.25; return wild(p.x + u * p.c - v * p.s, p.z + u * p.s + v * p.c); })) - .4;
  const height = (x, z) => {
    let h = wild(x, z); h += (tee.y - h) * (1 - ease((Math.hypot(x, z) - 4) / 9));
    const g = Math.hypot(x - green.x, z - green.z), flat = gy + ((x - cup.x) * Math.cos(lean) + (z - cup.z) * Math.sin(lean)) * tilt; h += (flat - h) * (1 - ease((g - green.r) / 14));
    for (const p of ponds) { const d = within(p, x, z); if (d < 1.6) h += (p.y - .3 - h) * (1 - ease((d - .95) / .6)); } for (const p of sand) { const d = within(p, x, z); if (d < 1.1) h -= .9 * (1 - ease((d - .5) / .6)); }
    return h;
  };
  const lie = (x, z) => { if (Math.abs(x) > WIDE || z < -30 || z > length + 60) return 'out'; if (ponds.some(p => within(p, x, z) < 1)) return 'water'; if (Math.hypot(x - green.x, z - green.z) < green.r) return 'green'; if (sand.some(p => within(p, x, z) < 1)) return 'sand'; if (Math.hypot(x, z) < 4) return 'tee'; return z > 25 && z < length - 5 && Math.abs(x - mid(z)) < FAIR || Math.hypot(x - green.x, z - green.z) < green.r + 5 ? 'fairway' : 'rough'; };
  for (let tries = 0; tries < 400 && trees.length < 46; tries++) { const x = (rnd() * 2 - 1) * (WIDE - 6), z = rnd() * (length + 50) - 5; if (Math.abs(x - mid(z)) > FAIR + 7 && Math.hypot(x, z) > 20 && Math.hypot(x - green.x, z - green.z) > green.r + 13 && !ponds.some(p => within(p, x, z) < 1.25) && !sand.some(p => within(p, x, z) < 1.5) && !trees.some(t => Math.hypot(t.x - x, t.z - z) < 7)) { const tall = 6 + rnd() * 6; trees.push({ x, z, y: height(x, z), tall, r: tall * .24 }); } }
  const wa = rnd() * 6.283, ws = rnd() * 7; cup.y = height(cup.x, cup.z);
  return { k, par, length, tee, cup, green, ponds, sand, trees, height, lie, mid, wind: { x: Math.sin(wa) * ws, z: Math.cos(wa) * ws, speed: ws } };
}
export const slope = (h, x, z) => [(h.height(x + .25, z) - h.height(x - .25, z)) * 2, (h.height(x, z + .25) - h.height(x, z - .25)) * 2];
export const newBall = h => ({ x: 0, z: 0, y: h.height(0, 0), vx: 0, vy: 0, vz: 0, mode: 'still', on: 'tee' });
// aim is a bearing, 0 straight up the hole; power is 0 to 1.
export function hit(b, club, power, aim) { const v = club.v * power * (club.loft ? LIE[b.on].keep : 1), a = club.loft * Math.PI / 180; b.vx = Math.sin(aim) * Math.cos(a) * v; b.vz = Math.cos(aim) * Math.cos(a) * v; b.vy = Math.sin(a) * v; b.mode = club.loft ? 'fly' : 'roll'; b.spin = club.loft ? 1 : 0; b.age = 0; }
// One small step; returns a word when something happens.
export function step(b, h, dt, wind = h.wind) {
  if (b.mode === 'still' || b.mode === 'in') return null; b.age += dt;
  if (b.mode === 'fly') {
    const rx = b.vx - wind.x, rz = b.vz - wind.z, v = Math.hypot(rx, b.vy, rz) || 1e-9, flat = Math.hypot(rx, rz) || 1e-9, D = .0046 * v, L = .0034 * v * b.spin;      // the air holds it back; the spin off the club holds it up
    b.vx += (-D * rx - L * b.vy * rx / flat) * dt; b.vz += (-D * rz - L * b.vy * rz / flat) * dt; b.vy += (-PULL - D * b.vy + L * flat) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.spin *= 1 - .05 * dt;
    for (const t of h.trees) if (b.y < t.y + t.tall && b.y > t.y + t.tall * .15 && Math.hypot(b.x - t.x, b.z - t.z) < t.r * (1.15 - (b.y - t.y) / t.tall)) { if (b.tree !== t) { b.tree = t; b.vx *= .18; b.vz *= .18; b.vy *= .3; b.spin = 0; return 'tree'; } }
    const g = h.height(b.x, b.z); if (b.y > g) return null; b.y = g; const on = h.lie(b.x, b.z); b.on = on; if (on === 'water' || on === 'out') { b.mode = 'still'; return on; }
    const [sx, sz] = slope(h, b.x, b.z), nl = Math.hypot(sx, 1, sz), n = [-sx / nl, 1 / nl, -sz / nl], into = b.vx * n[0] + b.vy * n[1] + b.vz * n[2], q = LIE[on]; b.spin *= .4;
    const back = 1 - Math.min(.5, .012 * -into); b.vx = (b.vx - into * n[0]) * q.along * back - into * q.up * n[0]; b.vy = (b.vy - into * n[1]) * q.along * back - into * q.up * n[1]; b.vz = (b.vz - into * n[2]) * q.along * back - into * q.up * n[2];
    if (-into * q.up < .7) b.mode = 'roll'; return 'bounce';
  }
  const [sx, sz] = slope(h, b.x, b.z), on = h.lie(b.x, b.z); b.on = on; if (on === 'water' || on === 'out') { b.mode = 'still'; return on; }
  let v = Math.hypot(b.vx, b.vz); const drag = LIE[on].drag * PULL, steep = Math.hypot(sx, sz) * PULL * 5 / 7;
  if (v < .06 && steep < drag) { b.vx = b.vz = b.vy = 0; b.mode = 'still'; return 'rest'; }
  b.vx -= (sx * PULL * 5 / 7 + (v ? b.vx / v : 0) * drag) * dt; b.vz -= (sz * PULL * 5 / 7 + (v ? b.vz / v : 0) * drag) * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y = h.height(b.x, b.z);
  if (b.age > 45) { b.mode = 'still'; return 'rest'; }
  const d = Math.hypot(b.x - h.cup.x, b.z - h.cup.z); if (d < CUP && Math.hypot(b.vx, b.vz) < 2.4) { b.mode = 'in'; b.x = h.cup.x; b.z = h.cup.z; b.y = h.cup.y - .1; return 'in'; }
  return null;
}
// Where a stroke would come to rest, or first come down if carry is asked for.
export function tryOut(h, from, club, power, aim, wind = h.wind, carry = false, dt = 1 / 120) { const b = { ...from, tree: null }; hit(b, club, power, aim); for (let i = 0; i < 60 / dt && b.mode !== 'still' && b.mode !== 'in'; i++) { const e = step(b, h, dt, wind); if (carry && (e === 'bounce' || e === 'water' || e === 'out')) break; } return b; }
export const toPin = (h, b) => Math.hypot(h.cup.x - b.x, h.cup.z - b.z), bearing = (h, b) => Math.atan2(h.cup.x - b.x, h.cup.z - b.z);
export function advise(h, b) { const d = toPin(h, b); if (b.on === 'green') return 4; if (b.on === 'sand') return d > 90 ? 2 : 3; return d > 190 ? 0 : d > 135 ? 1 : d > 72 ? 2 : 3; }
