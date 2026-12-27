// The aeroplanes and the shooting: no drawing here. y is up; yaw 0 looks along +z and grows toward +x.
export const PULL = 9.81, FULL = 8, TOUGH = 3, SHOT = 190, LIFE = 1.35, HIT = 4.4, RATE = 9, RIM = 1100;      // hits you can take, hits they can, speed of a round, seconds it flies, how near counts, rounds a second, how wide the sky is
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const nose = a => { const c = Math.cos(a.pitch); return [Math.sin(a.yaw) * c, Math.sin(a.pitch), Math.cos(a.yaw) * c]; };
export const plane = (x, y, z, yaw, more = {}) => ({ x, y, z, yaw, pitch: 0, roll: 0, v: 40, hp: TOUGH, gun: 0, heat: 0, jam: false, ...more });
// want: { turn: -1 to 1, + toward +x; climb: -1 to 1; fire }. The aeroplane keeps itself in balance: it banks to turn, and height and speed are traded for one another.
export function fly(a, want, dt) {
  const hard = a.hard ?? 1, bank = clamp(want.turn, -1, 1) * 1.2 * hard; a.roll += clamp(bank - a.roll, -3.4 * dt, 3.4 * dt); a.yaw = wrap(a.yaw + 1.02 * Math.sin(a.roll) * Math.sqrt(40 / a.v) * dt);
  const lift = clamp((a.v - 17) / 12, 0, 1), up = clamp(want.climb, -1, 1) * .95; a.pitch += clamp(up * (up > 0 ? lift : 1) - (1 - lift) * .5 - a.pitch, -1.5 * dt, 1.5 * dt);      // too slow, and the nose drops whatever you ask
  a.v = clamp(a.v + (8.2 - .0046 * a.v * a.v - PULL * Math.sin(a.pitch) - 2.6 * Math.sin(a.roll) ** 2) * dt, 14, 78); const n = nose(a); a.x += n[0] * a.v * dt; a.y += n[1] * a.v * dt; a.z += n[2] * a.v * dt; if (a.y > 520) { a.y = 520; a.pitch = Math.min(a.pitch, 0); }
  a.gun -= dt; a.heat = Math.max(0, a.heat - dt * (a.jam ? .55 : .3)); if (a.jam && a.heat < .25) a.jam = false;
}
export function shoot(a, S) { if (a.gun > 0 || a.jam) return false; a.gun = 1 / RATE; a.heat += .062; if (a.heat >= 1) a.jam = true; const n = nose(a), j = () => (S.rnd() - .5) * .012; S.shots.push({ x: a.x + n[0] * 3, y: a.y + n[1] * 3, z: a.z + n[2] * 3, vx: (n[0] + j()) * (SHOT + a.v), vy: (n[1] + j()) * (SHOT + a.v), vz: (n[2] + j()) * (SHOT + a.v), t: LIFE, by: a }); return true; }
// Where to point so that a round and the other aeroplane arrive together.
export function lead(a, o) { const n = nose(o); let t = Math.hypot(o.x - a.x, o.y - a.y, o.z - a.z) / (SHOT + a.v); for (let i = 0; i < 3; i++) t = Math.hypot(o.x + n[0] * o.v * t - a.x, o.y + n[1] * o.v * t - a.y, o.z + n[2] * o.v * t - a.z) / (SHOT + a.v); return [o.x + n[0] * o.v * t, o.y + n[1] * o.v * t, o.z + n[2] * o.v * t, t]; }
export const off = (a, p) => { const n = nose(a), d = [p[0] - a.x, p[1] - a.y, p[2] - a.z], l = Math.hypot(...d) || 1; return Math.acos(clamp((n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l, -1, 1)); };
// A pilot: chases, shoots when the lead is right, and breaks away when someone settles behind.
export function pilot(a, foe, S, dt) {
  a.mood = (a.mood ?? 0) - dt; const d = Math.hypot(foe.x - a.x, foe.y - a.y, foe.z - a.z), chased = d < 210 && off(foe, [a.x, a.y, a.z]) < .45 && off(a, [foe.x, foe.y, foe.z]) > 1.6;
  if (a.mood <= 0) { a.mood = .9 + S.rnd() * 1.5; a.side = S.rnd() < .5 ? -1 : 1; a.lift = S.rnd() * 1.3 - .5; a.bold = S.rnd() < (a.calm ?? 0); a.err = [(S.rnd() - .5) * (a.wild ?? .1), (S.rnd() - .5) * (a.wild ?? .1)]; }
  let turn, climb, fire = false; if (chased && !a.bold) { turn = a.side; climb = a.lift; }
  else if (d < 45 && off(a, [foe.x, foe.y, foe.z]) < 1) { turn = a.side; climb = a.y > foe.y ? .6 : -.3; }      // too close: sheer off
  else { const p = lead(a, foe), dx = p[0] - a.x, dy = p[1] - a.y, dz = p[2] - a.z, y = wrap(Math.atan2(dx, dz) + (a.err?.[0] ?? 0) - a.yaw), up = Math.atan2(dy, Math.hypot(dx, dz)) + (a.err?.[1] ?? 0); turn = clamp(y * 2.6, -1, 1); climb = clamp(up / .95, -1, 1); fire = d < 230 && off(a, p) < .055 + 2.2 / Math.max(40, d); }
  if (a.y < 45) climb = Math.max(climb, .55); if (a.y < 90 && a.pitch < -.2) climb = Math.max(climb, 0); if (Math.hypot(a.x, a.z) > RIM * .95) turn = clamp(wrap(Math.atan2(-a.x, -a.z) - a.yaw) * 2, -1, 1); return { turn, climb, fire };
}
export function makeSky(rnd = Math.random) { const S = { rnd, shots: [], foes: [], wave: 0, downed: 0, you: plane(0, 150, -300, 0, { hp: FULL }), over: null }; muster(S); return S; }
// The next patrol: one more than the last, up to five, and each a little better than the one before.
export function muster(S) {
  S.wave++; const n = Math.min(5, S.wave), you = S.you, q = Math.min(1, (S.wave - 1) / 8); for (let i = 0; i < n; i++) { const a = you.yaw + (i - (n - 1) / 2) * .16 + (S.rnd() - .5) * .2, d = 520 + S.rnd() * 80; let x = you.x + Math.sin(a) * d, z = you.z + Math.cos(a) * d; const r = Math.hypot(x, z); if (r > RIM * .9) { x *= RIM * .9 / r; z *= RIM * .9 / r; } S.foes.push(plane(x, clamp(you.y + 20 + S.rnd() * 60, 90, 400), z, a + Math.PI, { hard: .68 + q * .27, wild: .16 - q * .09, wait: 1.2 + S.rnd() * 1.6, calm: .62 - q * .45 })); }
}
export function step(S, want, dt) {
  const said = [], you = S.you; if (S.over) return said;
  if (Math.hypot(you.x, you.z) > RIM) want = { ...want, turn: clamp(wrap(Math.atan2(-you.x, -you.z) - you.yaw) * 2, -1, 1) };      // the edge of the sky turns you round
  fly(you, want, dt); if (want.fire && shoot(you, S)) said.push('shot'); if (you.y < 3) { S.over = 'ground'; you.y = 3; said.push('over'); return said; }
  for (const a of S.foes) { if (a.falling !== undefined) { a.falling += dt; a.pitch += (-1.15 - a.pitch) * dt * .9; a.roll += dt * 4.5; const n = nose(a); a.v = Math.min(70, a.v + 9 * dt); a.x += n[0] * a.v * dt; a.y += n[1] * a.v * dt; a.z += n[2] * a.v * dt; if (a.y < 1) { a.gone = true; said.push('crash'); } continue; } const w = pilot(a, you, S, dt); fly(a, w, dt); a.wait -= dt; if (w.fire && a.wait <= 0) { a.burst = (a.burst ?? 0) + dt; if (shoot(a, S)) said.push('theirs'); if (a.burst > .55) { a.burst = 0; a.wait = 1.1 + S.rnd() * 1.4; } } if (a.y < 3) { a.gone = true; S.downed++; said.push('crash'); } }
  for (const s of S.shots) {
    s.t -= dt; const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt, nz = s.z + s.vz * dt, list = s.by === you ? S.foes : [you];
    for (const a of list) { if (a.falling !== undefined) continue; const dx = nx - s.x, dy = ny - s.y, dz = nz - s.z, l = dx * dx + dy * dy + dz * dz, t = clamp(((a.x - s.x) * dx + (a.y - s.y) * dy + (a.z - s.z) * dz) / l, 0, 1), near = Math.hypot(s.x + dx * t - a.x, s.y + dy * t - a.y, s.z + dz * t - a.z); if (near < (a === you ? 2.3 : HIT)) { s.t = 0; a.hp--; if (a === you) { said.push('hurt'); if (a.hp <= 0) { S.over = 'shot'; said.push('over'); } } else if (a.hp <= 0) { a.falling = 0; S.downed++; said.push('down'); } else said.push('hit'); break; } }
    s.x = nx; s.y = ny; s.z = nz; if (s.y < 0) s.t = 0;
  }
  S.shots = S.shots.filter(s => s.t > 0); S.foes = S.foes.filter(a => !a.gone); if (!S.over && S.foes.every(a => a.falling !== undefined)) { S.rest = (S.rest ?? 2.6) - dt; if (S.rest <= 0) { S.rest = undefined; you.hp = Math.min(FULL, you.hp + 2); muster(S); said.push('wave'); } } return said;
}
