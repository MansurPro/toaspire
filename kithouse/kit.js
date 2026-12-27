// Every piece of the house, once: what it is, how big, where it goes and when. The drawing, the parts list and the sun all read this. Metres; +z is south, y up.
export const BAY = 2.16, BAYS = 5, LONG = BAY * BAYS, DEEP = 5.4, FLOOR = .6, EAVE = 3.1, RISE = 2.43, TILT = Math.atan2(RISE, DEEP / 2), RAFTER = 3.98;
export const STAGES = ['Floor', 'Frame', 'Walls', 'Roof', 'Rooms'];
const X = i => -LONG / 2 + BAY * i, RIDGE = EAVE + RISE;
// w, h, d are along x, y, z before turning; turn is about x (or [x, y, z]). hole: [x, y, w, h] from the middle of a panel. peak: a gable's extra height.
export const PIECES = [];
const put = (stage, kind, look, [w, h, d], [x, y, z], more = {}) => PIECES.push({ stage, kind, look, w, h, d, x, y, z, turn: [0, 0, 0], ...more });
for (let i = 0; i <= BAYS; i++) for (const s of [-1, 1]) put(0, 'Pile', 'stone', [.24, .5, .24], [X(i), .05, s * (DEEP / 2 - .2)]);
for (let i = 0; i <= BAYS; i++) put(0, 'Floor beam', 'timber', [.1, .2, DEEP], [X(i), .4, 0]);
for (let k = 0; k < 18; k++) for (const s of [-1, 1]) put(0, 'Floorboard', 'ply', [LONG / 2 - .01, .05, DEEP / 18 - .012], [s * LONG / 4, FLOOR - .05, (k + .5) * DEEP / 18 - DEEP / 2]);
for (let i = 0; i <= BAYS; i++) { for (const s of [-1, 1]) put(1, 'Post', 'timber', [.12, EAVE - FLOOR, .12], [X(i), (EAVE + FLOOR) / 2, s * (DEEP / 2 - .08)]); put(1, 'Tie', 'timber', [.1, .18, DEEP], [X(i), EAVE - .02, 0]); }
const onRoof = (s, along, off) => [EAVE + RISE - Math.sin(TILT) * along + Math.cos(TILT) * off, s * (Math.cos(TILT) * along + Math.sin(TILT) * off)];
for (let i = 0; i <= BAYS; i++) for (const s of [-1, 1]) { const [y, z] = onRoof(s, RAFTER / 2, 0); put(1, 'Rafter', 'timber', [.1, .18, RAFTER], [X(i), y, z], { turn: [s * TILT, 0, 0] }); }
put(1, 'Ridge beam', 'timber', [LONG + .2, .26, .1], [0, RIDGE - .16, 0]); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const [y, z] = onRoof(s, .45 + k * 1.08, .14); put(1, 'Purlin', 'timber', [LONG + .6, .1, .08], [0, y, z], { turn: [s * TILT, 0, 0] }); }
const wallH = EAVE - FLOOR, wallY = (EAVE + FLOOR) / 2; export const GLASS = [];      // the south openings, for the sun: [x, y, w, h]
for (let i = 0; i < BAYS; i++) {
  const x = X(i + .5), small = i === 0 || i === 4, w = small ? .9 : 1.82, h = small ? .9 : 2.24, up = small ? .15 : -.01; put(2, small ? 'Wall panel' : 'Window wall', 'card', [BAY - .02, wallH, .1], [x, wallY, DEEP / 2 + .05], { hole: [0, up, w, h] }); put(2, 'Pane', 'glass', [w, h, .03], [x, wallY + up, DEEP / 2 + .05]); GLASS.push([x, wallY + up, w, h]);
  const n = i === 1 || i === 3; put(2, 'Wall panel', 'card', [BAY - .02, wallH, .1], [x, wallY, -DEEP / 2 - .05], n ? { hole: [0, .35, .8, .6] } : {}); if (n) put(2, 'Pane', 'glass', [.8, .6, .03], [x, wallY + .35, -DEEP / 2 - .05]);
}
for (const s of [-1, 1]) { put(2, 'Gable', 'card', [DEEP + .2, wallH, .1], [s * (LONG / 2 + .06), wallY, 0], { turn: [0, Math.PI / 2, 0], peak: RISE + .06, hole: s > 0 ? [0, 2.05, 1.1, 1.1] : [.9, -.1, 1.1, 1.3] }); put(2, 'Pane', 'glass', s > 0 ? [.03, 1.1, 1.1] : [.03, 1.3, 1.1], s > 0 ? [s * (LONG / 2 + .06), wallY + 2.05, 0] : [s * (LONG / 2 + .06), wallY - .1, -.9]); }
for (const s of [-1, 1]) { for (let i = 0; i < BAYS; i++) for (let k = 0; k < 2; k++) { const [y, z] = onRoof(s, RAFTER * (k + .5) / 2, .21); put(3, 'Roof sheet', 'ply', [BAY + (i === 0 || i === 4 ? .28 : -.01), .04, RAFTER / 2 - .01], [X(i + .5) + (i === 0 ? -.145 : i === 4 ? .145 : 0), y, z], { turn: [s * TILT, 0, 0] }); } for (let k = 0; k < 21; k++) { const [y, z] = onRoof(s, RAFTER / 2, .26); put(3, 'Roof batten', 'paint', [.07, .06, RAFTER], [(k - 10) * .555, y, z], { turn: [s * TILT, 0, 0] }); } }
put(3, 'Ridge cap', 'paint', [LONG + .75, .06, .34], [0, RIDGE + .33, 0]);
for (let k = 0; k < 9; k++) put(4, 'Deck board', 'ply', [BAY * 3, .05, .24], [0, FLOOR - .06, DEEP / 2 + .28 + k * .255]); for (const x of [-1, 0, 1]) put(4, 'Deck bearer', 'timber', [.12, .5, 2.2], [x * BAY * 1.4, .29, DEEP / 2 + 1.3]); put(4, 'Step', 'ply', [1.4, .28, .36], [0, .14, DEEP / 2 + 2.75]);
for (let k = 0; k < 7; k++) put(4, 'Loft board', 'ply', [BAY * 2 - .12, .04, .72], [X(4), EAVE + .1, (k - 3) * .74]);
for (const s of [-1, 1]) put(4, 'Ladder side', 'timber', [.05, 2.9, .1], [X(3) - .42, FLOOR + 1.36, -.9 + s * .25], { turn: [0, 0, -.22] }); for (let k = 0; k < 7; k++) put(4, 'Rung', 'timber', [.05, .05, .5], [X(3) - .42 + (k - 3) * .37 * Math.sin(.22), FLOOR + 1.36 + (k - 3) * .37 * Math.cos(.22), -.9]);
put(4, 'Inner wall', 'card', [2.6, wallH - .15, .08], [X(3) + .04, wallY - .08, 1.36], { turn: [0, Math.PI / 2, 0] }); put(4, 'Inner wall', 'card', [1.3, wallH - .15, .08], [X(3) + .04, wallY - .08, -2.0], { turn: [0, Math.PI / 2, 0] });
put(4, 'Stove', 'iron', [.6, .8, .5], [X(1), FLOOR + .4, -2.1]); put(4, 'Stove pipe', 'iron', [.14, 4.6, .14], [X(1), FLOOR + 3.1, -2.1 + .0]); put(4, 'Counter', 'gold', [2.6, .9, .6], [X(2) + .3, FLOOR + .45, -2.32]); put(4, 'Table top', 'ply', [2, .05, .9], [X(1.5), FLOOR + .74, .9]); for (const s of [-1, 1]) put(4, 'Trestle', 'timber', [.08, .7, .7], [X(1.5) + s * .75, FLOOR + .36, .9]); for (const s of [-1, 1]) for (const t of [-1, 1]) put(4, 'Stool', 'paint', [.34, .45, .34], [X(1.5) + s * .45, FLOOR + .23, .9 + t * .72]);
put(4, 'Bed', 'blue', [2, .45, 1.6], [X(4.35), FLOOR + .23, 1.5]); put(4, 'Mattress', 'card', [1.6, .3, 2], [X(4.2), EAVE + .28, -.6]); put(4, 'Shelf', 'gold', [.35, 1.9, 1.8], [X(5) - .3, FLOOR + .95, -1.5]);
PIECES.forEach((p, i) => { p.i = i; });
export const count = PIECES.length;
// The parts list, added up from the pieces themselves.
export function list() { const rows = new Map(); for (const p of PIECES) { const r = rows.get(p.kind) ?? { kind: p.kind, stage: p.stage, n: 0, long: 0, run: 0, m3: 0 }, long = Math.max(p.w, p.h, p.d), hole = p.hole ? p.hole[2] * p.hole[3] : 0; r.n++; r.long = Math.max(r.long, long); r.run += long; r.m3 += (p.w * p.h + (p.peak ? p.w * p.peak / 2 : 0) - hole) * p.d; rows.set(p.kind, r); } return [...rows.values()]; }
// The kit laid flat: every piece on its broadest side, in rows, in the order it will be wanted.
export function layFlat(width = 27, gap = .22) {
  const out = []; let x = 0, z = 0, row = 0, stage = 0; for (const p of PIECES) { const h = p.h + (p.peak ?? 0), dims = [[p.w, 0], [h, 1], [p.d, 2]].sort((a, b) => b[0] - a[0]), [L, B, T] = dims; if (x > 0 && (x + L[0] > width || p.stage !== stage)) { z += row + gap + (p.stage !== stage ? .7 : 0); x = 0; row = 0; } stage = p.stage; out.push({ x: x + L[0] / 2, z: z + B[0] / 2, y: T[0] / 2 + .02, axes: [L[1], T[1], B[1]] }); x += L[0] + gap; row = Math.max(row, B[0]); }
  const deep = z + row; for (const o of out) { o.x -= width / 2; o.z -= deep / 2; } return { spots: out, width, deep };
}
// Where the sun stands: month 1 to 12 (the 21st of it), hour by the sun, latitude in degrees north. dir points to it; +z is south, +x east.
export function sun(month, hour, lat) {
  const day = (month - 1) * 30.44 + 21, tip = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365.25) * Math.PI / 180, f = lat * Math.PI / 180, H = (hour - 12) * 15 * Math.PI / 180, up = Math.sin(f) * Math.sin(tip) + Math.cos(f) * Math.cos(tip) * Math.cos(H), east = -Math.cos(tip) * Math.sin(H), south = Math.sin(f) * Math.cos(tip) * Math.cos(H) - Math.cos(f) * Math.sin(tip);
  const c = -Math.tan(f) * Math.tan(tip), half = c <= -1 ? 12 : c >= 1 ? 0 : Math.acos(c) * 12 / Math.PI; return { dir: [east, up, south], high: Math.asin(up) * 180 / Math.PI, rise: 12 - half, set: 12 + half };
}
// How much of the floor the sun reaches through the south openings, in square metres, the roof's overhang allowed for.
export function patch(dir) { if (dir[1] <= .02 || dir[2] <= .02) return 0; const N = 60, M = 30, lip = onRoof(1, RAFTER, .2); let lit = 0; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const x = (i + .5) / N * LONG - LONG / 2, z = (j + .5) / M * DEEP - DEEP / 2, t = (DEEP / 2 - z) / dir[2], hx = x + dir[0] * t, hy = FLOOR + dir[1] * t, u = (lip[1] - z) / dir[2]; if (FLOOR + dir[1] * u > lip[0] && Math.abs(x + dir[0] * u) < LONG / 2 + .3) continue; if (GLASS.some(g => Math.abs(hx - g[0]) < g[2] / 2 && Math.abs(hy - g[1]) < g[3] / 2)) lit++; } return lit / N / M * LONG * DEEP; }
