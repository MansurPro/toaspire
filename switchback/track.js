// A closed track through a list of points, and the train that runs it: no drawing here.
export const G = 9.81, DS = .5, CHAIN = 5, ROLL = .012, AIR = .0011;     // pull, metres between samples, the chain's speed, what the wheels cost, what the air costs
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), mix = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// The smoothest curve through the points and round again: its bend changes without a jump anywhere, so the riders feel no knocks.
export function curve(P) {
  const n = P.length, h = P.map((p, i) => Math.max(.5, len(sub(P[(i + 1) % n], p)))), M = P.map(() => [0, 0, 0]);
  for (let pass = 0; pass < 60; pass++) for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n;
    for (let c = 0; c < 3; c++) M[i][c] = (6 * ((P[b][c] - P[i][c]) / h[i] - (P[i][c] - P[a][c]) / h[a]) - h[a] * M[a][c] - h[i] * M[b][c]) / (2 * (h[a] + h[i]));
  }
  const look = (i, u) => {                                               // place, direction and bend, u of the way from point i to the next
    const b = (i + 1) % n, H = h[i], t = u * H, r = H - t, p = [], d = [], q = [];
    for (let c = 0; c < 3; c++) { const A = P[i][c] / H - M[i][c] * H / 6, B = P[b][c] / H - M[b][c] * H / 6; p[c] = (M[i][c] * r ** 3 + M[b][c] * t ** 3) / (6 * H) + A * r + B * t; d[c] = (M[b][c] * t * t - M[i][c] * r * r) / (2 * H) - A + B; q[c] = (M[i][c] * r + M[b][c] * t) / H; }
    const v = len(d) || 1e-9, T = [d[0] / v, d[1] / v, d[2] / v]; return { p, t: T, k: mix(q, T, -dot(q, T)).map(x => x / v / v) };
  };
  const out = [], SUB = 40; let owed = 0, last = P[0];
  for (let i = 0; i < n; i++) for (let s = 0; s < SUB; s++) {
    const next = look(i, (s + 1) / SUB), step = len(sub(next.p, last)); let from = 0;
    while (owed + step - from >= DS || (i === 0 && s === 0 && !out.length)) { if (!out.length) { out.push({ ...look(0, 0), at: 0 }); continue; } from += DS - owed; owed = 0; const f = Math.min(1, from / step); out.push({ ...look(i, (s + f) / SUB), at: i + (s + f) / SUB }); }
    owed += step - from; last = next.p;
  }
  return out;
}
// Send a train round. Each sample gets its speed, the time it is reached, which way is up for the riders, and what they feel along that way (in g).
export function run(S) {
  const n = S.length; let top = 0; while (top < n - 1 && !(S[top].p[1] > S[0].p[1] + 3 && S[top + 1].p[1] < S[top].p[1])) top++;      // the chain pulls to the top of the first hill
  let w = CHAIN * CHAIN, time = 0, up = [0, 1, 0], stall = -1; const lift = top;
  for (let i = 0; i < n; i++) {
    const s = S[i], was = S[Math.max(0, i - 1)];
    if (i) { w += -2 * G * (s.p[1] - was.p[1]) - 2 * DS * (ROLL * G + AIR * w); if (i <= lift) w = Math.max(w, CHAIN * CHAIN); }
    if (w < .25 && stall < 0) stall = i;
    s.v = stall < 0 ? Math.sqrt(w) : 0; if (i) time += DS / Math.max(.5, (s.v + was.v) / 2); s.time = time;
    // up: carried along the track without twisting, then leaned by degrees toward the way the riders are pressed
    const press = [s.k[0] * s.v ** 2, s.k[1] * s.v ** 2 + G, s.k[2] * s.v ** 2], across = mix(press, s.t, -dot(press, s.t)); up = unit(mix(up, s.t, -dot(up, s.t)));
    if (dot(across, up) > 0) up = unit(mix(up, across, .16 * DS / G * Math.min(1, 14 / Math.max(6, s.v)) * 3)); up = unit(mix(up, s.t, -dot(up, s.t)));
    s.up = up; s.g = dot(press, up) / G; s.side = dot(press, cross(s.t, up)) / G;
  }
  const live = stall < 0 ? S : S.slice(0, stall), dt = s => DS / Math.max(.5, s.v);
  return { S, lift, stall, time, length: n * DS, fast: Math.max(...live.map(s => s.v)), most: Math.max(...live.map(s => s.g)), least: Math.min(...live.map(s => s.g)), side: Math.max(...live.map(s => Math.abs(s.side))), high: Math.max(...S.map(s => s.p[1])), low: Math.min(...S.map(s => s.p[1])), air: live.reduce((a, s) => a + (s.g < .1 ? dt(s) : 0), 0), over: live.reduce((a, s, i) => a + (i && s.up[1] < 0 && live[i - 1].up[1] >= 0 ? 1 : 0), 0) };
}
export const TRACKS = {
  'Out and back': [[-12, 2, 0], [4, 2, 0], [20, 8, 0], [38, 23, 0], [50, 28, 0], [70, 17, 0], [90, 5, 0], [112, 13, 0], [134, 4, -2], [154, 8, -10], [162, 11, -26], [152, 8, -41], [132, 4, -47], [110, 11.5, -47], [88, 4, -47], [67, 10, -47], [46, 4, -47], [26, 8, -47], [6, 4, -47], [-18, 5, -46], [-38, 7, -38], [-47, 6, -22], [-42, 3, -6], [-28, 2, 0]],
  'With a loop': [[-12, 2, 0], [4, 2, 0], [18, 8, 0], [36, 26, 0], [48, 32, 0], [61, 20, 0], [74, 4, 0], [88, 2.5, 0], [100, 6, -.5], [105, 14, -1.5], [97, 21, -2.5], [89, 14, -3.5], [94, 6, -4.5], [106, 2.5, -5], [122, 4, -7], [135, 9, -17], [133, 11, -32], [118, 8, -43], [98, 4, -46], [76, 11, -46], [54, 4, -46], [33, 9, -46], [12, 4, -46], [-14, 6, -45], [-36, 7, -37], [-45, 6, -21], [-41, 3, -6], [-28, 2, 0]],
  'Figure of eight': [[-12, 2, 0], [4, 2, 0], [18, 7, 0], [34, 20, 0], [46, 25, -3], [59, 18, -13], [58, 8, -30], [42, 4, -42], [22, 10, -47], [2, 14, -41], [-9, 12, -26], [2, 8, -13], [20, 9, -13], [36, 12, -22], [40, 12, -38], [27, 10, -54], [6, 6, -62], [-18, 4, -58], [-38, 7, -44], [-48, 7, -25], [-43, 3, -7], [-28, 2, 0]],
};
