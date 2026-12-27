// The mountain and the skier on it: no drawing here, so the player, the pacer and the checks all run the same snow. z runs downhill.
export const PULL = 9.81, HALF = 15, WIDE = 78, GATE = 3.6, MISS = 3;     // half the piste, half the mountain, half a gate, seconds lost for each one missed
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function dice(n) { let a = Math.imul(n, 0x9e3779b9) >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function makeMountain(number) {
  const rnd = dice(number * 53 + 11), length = 1150 + Math.round(rnd() * 25) * 10, bends = [[16 + rnd() * 10, 380 + rnd() * 120, rnd() * 6.283], [5 + rnd() * 4, 170 + rnd() * 50, rnd() * 6.283]], lumps = Array.from({ length: 5 }, () => { const a = rnd() * 6.283, long = 26 + rnd() * 50; return [Math.cos(a) * 6.283 / long, Math.sin(a) * 6.283 / long, rnd() * 6.283, long * .011]; }), pitch = [rnd() * 6.283, rnd() * 6.283];
  const wander = z => bends.reduce((s, b) => s + b[0] * Math.sin(z / b[1] * 6.283 + b[2]), 0), mid = z => wander(z) * ease((z - 20) / 230), fall = z => -.3 * z + 3.6 * Math.sin(z / 210 * 6.283 + pitch[0]) + .9 * Math.sin(z / 83 * 6.283 + pitch[1]), jumps = [];
  for (let z = 190 + rnd() * 60; z < length - 150; z += 190 + rnd() * 110) jumps.push({ z, x: mid(z), tall: 1.5 + rnd() * .8 });
  const height = (x, z) => {
    const off = Math.abs(x - mid(z)), out = Math.max(0, off - HALF); let h = fall(z) + Math.min(9, out * out * .018); h += lumps.reduce((s, w) => s + w[3] * Math.sin(x * w[0] + z * w[1] + w[2]), 0) * (.25 + .75 * ease(out / 12));
    for (const j of jumps) { const d = z - j.z; if (d > -16 && d < 3) h += j.tall * (d < 0 ? ease((d + 16) / 16) * (.35 + .65 * (d + 16) / 16) : 1 - ease(d / 3)) * (1 - ease((Math.abs(x - j.x) - 5) / 3)); }
    return h;
  };
  const gates = []; for (let z = 75, s = rnd() < .5 ? 1 : -1; z < length - 45; z += 48 + rnd() * 16) { if (jumps.some(j => z > j.z - 26 && z < j.z + 34)) { const j = jumps.find(j => z > j.z - 26 && z < j.z + 34); if (gates.at(-1)?.z !== j.z - 3) gates.push({ x: j.x, z: j.z - 3 }); z = j.z + 34; continue; } gates.push({ x: mid(z) + s * (3.5 + rnd() * 5.5), z }); s = -s; }
  const trees = []; for (let i = 0; i < 520; i++) { const z = -20 + rnd() * (length + 90), side = rnd() < .5 ? -1 : 1, x = mid(z) + side * (HALF + 4 + rnd() ** 1.4 * 46); if (Math.abs(x) < WIDE - 3 && !trees.some(t => Math.hypot(t.x - x, t.z - z) < 4.5)) { const tall = 5 + rnd() * 6; trees.push({ x, z, y: height(x, z), tall, r: tall * .23 }); } } trees.sort((a, b) => a.z - b.z);
  return { number, length, mid, height, jumps, gates, trees };
}
export const slope = (m, x, z) => [(m.height(x + .4, z) - m.height(x - .4, z)) / .8, (m.height(x, z + .4) - m.height(x, z - .4)) / .8];
export const newSkier = m => ({ x: 0, z: 0, y: m.height(0, 0), vx: 0, vz: 1, vy: 0, yaw: 0, turn: 0, air: false, down: 0, clock: 0, missed: 0, gate: 0, done: false, lean: 0, aloft: 0 });
// want: { turn: -1 to 1 (1 is toward +x), tuck, brake }. Returns a word when something happens.
export function step(b, want, dt, m) {
  if (!b.done) b.clock += dt; let word = null;
  if (b.down > 0) { b.down -= dt; if (b.down <= 0) { b.x = m.mid(b.z); b.y = m.height(b.x, b.z); b.yaw = Math.atan2(m.mid(b.z + 10) - b.x, 10); b.vx = Math.sin(b.yaw) * 3; b.vz = Math.cos(b.yaw) * 3; b.vy = 0; b.air = false; return 'up'; } return null; }
  b.turn += (clamp(want.turn, -1, 1) - b.turn) * Math.min(1, dt * 9); b.yaw = clamp(b.yaw + b.turn * (b.air ? .9 : want.tuck ? 1.15 : 2.1) * dt, -1.5, 1.5);
  const was = b.z, v = Math.hypot(b.vx, b.vz), way = Math.atan2(b.vx, b.vz); let off = b.yaw - way; off = Math.atan2(Math.sin(off), Math.cos(off));
  if (!b.air) {
    if (!want.turn) b.yaw -= off * Math.min(1, dt * 1.2); const [sx, sz] = slope(m, b.x, b.z), k = PULL / (1 + sx * sx + sz * sz), soft = Math.abs(b.x - m.mid(b.z)) > HALF + 1;
    const bite = clamp(off, -13 / Math.max(v, 1) * dt, 13 / Math.max(v, 1) * dt), w = way + bite, slow = (.035 + .55 * Math.sin(off) ** 2) * PULL + (want.tuck ? .0016 : .0036) * v * v + (want.brake || b.done ? 6 : 0) + (soft ? .7 + v * .2 : 0), u = Math.max(0, v - slow * dt);      // the edges turn the skier, but only so hard; the more the skis are across the way they are going, the more they scrape
    b.vx = Math.sin(w) * u - sx * k * dt; b.vz = Math.cos(w) * u - sz * k * dt; if (b.done && v < .6) b.vx = b.vz = 0; b.lean += (clamp(bite / dt * v / PULL, -1, 1) - b.lean) * Math.min(1, dt * 8);
  } else { b.vx *= 1 - .02 * dt; b.vz *= 1 - .02 * dt; b.vy -= PULL * dt; b.aloft += dt; b.lean *= 1 - 3 * dt; }
  b.x = clamp(b.x + b.vx * dt, -WIDE + 1, WIDE - 1); b.z = Math.max(-10, b.z + b.vz * dt); const g = m.height(b.x, b.z), [sx, sz] = slope(m, b.x, b.z), climb = sx * b.vx + sz * b.vz;
  if (b.air) { b.y += b.vy * dt; if (b.y <= g) { const hard = climb - b.vy; b.y = g; b.air = false; b.vy = climb; if (hard > 12 || Math.abs(off) > 1.15) { b.down = 1.6; return 'fall'; } word = b.aloft > .35 ? 'land' : null; } }
  else { const fly = b.y + b.vy * dt - PULL * dt * dt / 2; if (fly > g + .012 && v > 6) { b.air = true; b.aloft = 0; b.y = fly; b.vy -= PULL * dt; word = 'air'; } else { b.y = g; b.vy = climb; } }
  for (const t of m.trees) { if (t.z < b.z - 2) continue; if (t.z > b.z + 2) break; if (b.y < t.y + t.tall * .8 && Math.hypot(t.x - b.x, t.z - b.z) < .75) { b.down = 1.6; b.vx = b.vz = 0; return 'tree'; } }
  while (b.gate < m.gates.length && b.z >= m.gates[b.gate].z) { const q = m.gates[b.gate], f = (q.z - was) / Math.max(1e-6, b.z - was), x = b.x - b.vx * dt * (1 - clamp(f, 0, 1)); b.gate++; if (Math.abs(x - q.x) <= GATE) word = 'gate'; else { b.missed++; word = 'miss'; } }
  if (!b.done && b.z >= m.length) { b.done = true; word = 'finish'; } return word;
}
export const total = b => b.clock + b.missed * MISS;
// The pacer: aims just inside the next gate, and slows in time for the turn to the one after.
export function think(b, m, nerve = 1) {
  const q = m.gates[b.gate] ?? { x: m.mid(m.length), z: m.length + 30 }, r = m.gates[b.gate + 1] ?? { x: q.x, z: q.z + 60 }, far = Math.max(3, q.z - b.z), aim = Math.atan2(q.x + clamp((r.x - q.x) * .1, -1.2, 1.2) - b.x, far); let off = aim - Math.atan2(b.vx, b.vz); const v = Math.hypot(b.vx, b.vz);
  const bend = (dx, dz) => Math.sqrt(9.5 * nerve * dz * dz / (4 * Math.max(.5, Math.abs(dx)))), now = 9.5 * nerve * far / (2 * Math.max(.02, Math.abs(Math.sin(off)))), most = Math.min(Math.sqrt(now), Math.sqrt(bend(r.x - q.x, r.z - q.z) ** 2 + 2 * 5 * far));
  return { turn: clamp((aim - b.yaw) * 5 + off, -1, 1), tuck: Math.abs(off) < .1 && v < most * .92, brake: v > most };
}
