// The sand plate: one field of grains that re-forms into a figure for every wall as the page scrolls.
import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)');
const COUNT = small.matches ? 26000 : 72000;
const canvas = document.getElementById('plate');
const FIGURES = ['1 × 4 nodal figure', '3 × 5 nodal figure', 'City blocks', 'Island', 'Sixty-eight keys', 'Flock', 'Sixteen towers', 'Orrery', 'Sundial', 'Marbled sheet', 'Maze', 'Pinball table', 'Hanging sheet', 'Walking leg', 'Ripples', 'Pendulum figure', 'Turntable', 'River crossing', 'String and its harmonics', 'Stool', 'Hump and wagons', 'Points and sidings', 'Six mirrors', 'Crane and ship', 'Houndstooth', 'Turned vase', 'Balloon and its winds', 'Six ropes crossing', 'Two locks', 'One face, cut four ways', 'Engine and its throw', 'Pendulum wave', 'Two scales, one slid', 'Dial and pendulum', 'Round and pointed', 'Two wheels in mesh', 'Five lights', 'Five rods of beads', 'Signaller sending R', 'A fortnight of tides', 'A star and its copy', 'The heap chance builds', 'Two blocks and a load', 'A star on the horizon', 'Four sorts, one shape', 'Two pencils of light', 'The trefoil', 'Two grooves and an ellipse', 'A line of buoys', 'A band with a half twist', 'A cube within a cube', 'Twelve coins and a balance', 'Three wheels of wire', 'A cylinder and its card', 'Three dots, three dashes, three dots', 'Three waves and their sum', 'Bands on neither sheet', 'The curve in a teacup', 'A seed head at the golden angle', 'Three ways down', 'The least road for four towns', 'Three, five and seven', 'What four strokes leave', 'Three pegs, five discs', 'A curve from straight cuts', 'Five squares that walk', 'Six wells, six parishes', 'Seven bits in three circles', 'An edge folded four times', 'Three doors, one open', 'Rays through a lens', 'Fifteen bars, seven triangles', 'A pack after three riffles', 'Needles on a ruled floor', 'A snail cam and its rod', 'Twelve months and a drifting spring', 'Eight queens, none in reach', 'A zigzag to windward', 'A floor running to a point', 'A leap from roof to roof', 'A track and its first hill', 'A hole in level lines', 'Three lines through a town', 'A run and its gates', 'Two biplanes over fields', 'Six frames and half a roof', 'A tower and its beam', 'Trefoil knot', 'Rings'];
const NOTES = [196, 330, 147, 220, 175, 262, 294, 110, 277, 349, 165, 440, 131, 233, 208, 311, 185, 156, 98, 139, 123, 104, 370, 117, 82, 73, 65, 58, 52, 46, 41, 37, 33, 29, 26, 24, 22, 20, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 131, 165, 196, 220, 233, 262, 277, 294, 311, 330, 349, 370, 415, 440, 466, 494, 523, 554, 587, 622, 659, 698, 740, 784, 831, 880, 932, 988, 1047, 1109, 1175, 1245, 247, 392];

// ---------- figures (plate spans -1..1 on x and z, y is up) ----------
const rnd = (a, b) => a + Math.random() * (b - a);
// Sand gathers where the plate does not move: the zero lines of a standing wave.
export function chladniValue(n, m, x, z) {
  const u = (x + 1) * Math.PI / 2, v = (z + 1) * Math.PI / 2;
  return Math.cos(n * u) * Math.cos(m * v) - Math.cos(m * u) * Math.cos(n * v);
}
// Every figure returns positions and a size per grain. Size carries the hierarchy:
// grains that make the figure are full size, strays between the lines are small.
const BIG = 1, STRAY = 0.5;
function chladni(n, m) {
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT;) {
    const x = rnd(-1, 1), z = rnd(-1, 1), on = Math.abs(chladniValue(n, m, x, z)) <= 0.07;
    if (!on && Math.random() > 0.0035) continue;                                        // a few strays stay between the lines
    s[i] = on ? BIG : STRAY; a.set([x, rnd(0, 0.012), z], i++ * 3);
  }
  return [a, s];
}
function rings() {
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT;) {
    const x = rnd(-1, 1), z = rnd(-1, 1), r = Math.hypot(x, z), on = Math.abs(Math.cos(r * Math.PI * 4.5)) <= 0.1;
    if (r > 0.98 || (!on && Math.random() > 0.003)) continue;
    s[i] = on ? BIG : STRAY; a.set([x, rnd(0, 0.012), z], i++ * 3);
  }
  return [a, s];
}
function city() {
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), blocks = [], G = small.matches ? 3 : 5, cell = 1.8 / G, w = cell * 0.6;   // phones get nine big blocks: twenty-five do not resolve at that size
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const x = -0.9 + cell * (i + 0.5), z = -0.9 + cell * (j + 0.5);
    const h = rnd(0.08, 0.42) + Math.max(0, 0.55 - Math.hypot(x, z)) * rnd(0.4, 1.3);
    blocks.push({ x, z, h, area: w * w + 4 * w * h });
  }
  const total = blocks.reduce((s, b) => s + b.area, 0);
  for (let i = 0; i < COUNT; i++) {
    let pick = Math.random() * total, b = blocks[0];
    for (const c of blocks) { b = c; if ((pick -= c.area) <= 0) break; }
    const u = rnd(-w / 2, w / 2), v = rnd(-w / 2, w / 2);
    if (Math.random() * b.area < w * w * 1.6) { s[i] = 1.25; a.set([b.x + u, b.h, b.z + v], i * 3); }   // roofs: large grains, so each block reads as a lit top on quieter walls
    else {
      s[i] = 0.55;
      const f = Math.random() * 4 | 0, y = rnd(0, b.h);
      a.set(f < 2 ? [b.x + (f ? w / 2 : -w / 2), y, b.z + v] : [b.x + u, y, b.z + (f === 2 ? w / 2 : -w / 2)], i * 3);
    }
  }
  return [a, s];
}
function island() {
  // one hilly island in an open sea; grain size is elevation, so the peaks read first
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT;) {
    const x = rnd(-1, 1), z = rnd(-1, 1), r2 = x * x * 1.25 + z * z * 1.6;
    const h = (1 - r2 * 1.5) * (0.42 + Math.sin(x * 5.1 + 1.3) * Math.cos(z * 4.3 + 0.7) * 0.22 + Math.sin(x * 11 + z * 7) * 0.07);
    if (h <= 0 && Math.random() > 0.05) continue;                                        // the sea keeps a thin scatter
    s[i] = h > 0 ? 0.55 + h * 2.2 : 0.4; a.set([x, Math.max(0, h), z], i++ * 3);
  }
  return [a, s];
}
function keys() {
  // the 65 percent layout as sixty-eight keycap tops; the space bar is the densest
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), caps = [], u = 1.9 / 16;
  const turn = 0.45 - 4 * 0.42, COS = Math.cos(turn), SIN = Math.sin(turn);     // the hall has turned 4 x 0.42 rad by the fifth stop
  const rows = [[...Array(13).fill(1), 2, 1], [1.5, ...Array(12).fill(1), 1.5, 1], [1.75, ...Array(11).fill(1), 2.25, 1], [2.25, ...Array(10).fill(1), 1.75, 1, 1], [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1, 1]];
  rows.forEach((row, r) => { let x = -0.95; for (const w of row) { caps.push({ x: x + w * u / 2, z: (r - 2) * u * 1.02, w: w * u - 0.022, space: w > 6 }); x += w * u; } });
  const total = caps.reduce((t, c) => t + c.w, 0);
  for (let i = 0; i < COUNT; i++) {
    let pick = Math.random() * total, c = caps[0];
    for (const k of caps) { c = k; if ((pick -= k.w) <= 0) break; }
    const edge = Math.random() < 0.45, fx = rnd(-0.5, 0.5), fz = rnd(-0.5, 0.5);
    const ex = edge ? (Math.random() < 0.5 ? Math.sign(fx) * 0.5 : fx) : fx, ez = edge && Math.abs(ex) < 0.5 ? Math.sign(fz) * 0.5 : fz;
    s[i] = c.space ? 1.15 : edge ? 0.9 : 0.5;
    const px = c.x + ex * c.w, pz = c.z + ez * (u - 0.022);
    a.set([px * COS + pz * SIN, 0.06, -px * SIN + pz * COS], i * 3);          // turned so the board faces the visitor at this stop
  }
  return [a, s];
}
function flockShape() {
  // one twisting body of birds: dense and heavy in its core, thin at both tails
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), o = new THREE.Vector3();
  for (let i = 0; i < COUNT; i++) {
    const t = Math.random() ** 0.8, r = 0.3 * Math.sin(Math.PI * t) ** 0.7 + 0.03, k = Math.random() ** 0.6;
    o.randomDirection().multiplyScalar(r * k);
    s[i] = 1.15 - k * 0.75;
    a.set([Math.cos(2.2 * t + 0.5) * 0.62 + o.x, 0.5 + 0.28 * Math.sin(3.2 * t) + o.y * 0.7, Math.sin(1.7 * t - 0.4) * 0.6 + o.z], i * 3);
  }
  return [a, s];
}
function towers() {
  // the sequencer's opening tune as a street: tower height is pitch, roofs carry the largest grains
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), tune = [1, 0, 4, 0, 5, 0, 4, 3, 1, 0, 6, 0, 5, 4, 0, 3];
  const turn = 0.5 - 6 * 0.42, COS = Math.cos(turn), SIN = Math.sin(turn), u = 1.9 / 16, w = u * 0.72, st = 0.085;
  const parts = [];
  tune.forEach((h, i) => { const x = -0.95 + u * (i + 0.5); if (h) parts.push({ x, z: -0.2, h: h * st, area: w * w * 2 + 4 * w * h * st }); });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) if (r === 0 ? i % 2 === 0 : r === 1 ? i % 8 === 4 : i % 4 === 0) parts.push({ x: -0.95 + u * (i + 0.5), z: 0.02 + r * u * 1.15, h: 0, area: w * w * 1.4 });
  const total = parts.reduce((t, p) => t + p.area, 0);
  for (let i = 0; i < COUNT; i++) {
    let pick = Math.random() * total, p = parts[0];
    for (const q of parts) { p = q; if ((pick -= q.area) <= 0) break; }
    const roof = !p.h || Math.random() * p.area < w * w * 2, fx = rnd(-0.5, 0.5), fz = rnd(-0.5, 0.5), side = Math.random() < 0.5;
    const px = p.x + (roof || side ? fx : Math.sign(fx) * 0.5) * w, pz = p.z + (roof || !side ? fz : Math.sign(fz) * 0.5) * w;
    s[i] = roof ? (p.h ? 1.2 : 0.85) : 0.5;
    a.set([px * COS + pz * SIN, roof ? p.h + 0.01 : rnd(0, p.h), -px * SIN + pz * COS], i * 3);
  }
  return [a, s];
}
function maze() {
  // Tilt's kind of board: carve a maze, then leave grains on its walls, its holes, its ball and its target
  const N = 7, c = 2 / N, open = new Set(), seen = new Set([0]), stack = [0], walls = [];
  while (stack.length) {
    const cur = stack[stack.length - 1], x = cur % N, y = cur / N | 0;
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(b * N + a));
    if (!opts.length) { stack.pop(); continue; }
    const [a, b] = opts[Math.random() * opts.length | 0], nx = b * N + a;
    open.add(Math.min(cur, nx) + ':' + Math.max(cur, nx)); seen.add(nx); stack.push(nx);
  }
  for (let k = 0; k < N * N; k++) {                                        // every wall is one cell long: [x, z, along x?]
    const x = k % N, y = k / N | 0;
    if (!x) walls.push([-1, y * c - 1, 0]); if (!y) walls.push([x * c - 1, -1, 1]);
    if (x === N - 1 || !open.has(k + ':' + (k + 1))) walls.push([(x + 1) * c - 1, y * c - 1, 0]);
    if (y === N - 1 || !open.has(k + ':' + (k + N))) walls.push([x * c - 1, (y + 1) * c - 1, 1]);
  }
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), mid = k => [(k % N + 0.5) * c - 1, ((k / N | 0) + 0.5) * c - 1];
  const holes = [9, 23, 33, 38].map(mid), ball = mid(0), goal = mid(N * N - 1);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = rnd(0, 6.2832);
    if (u < 0.8) { const [x, z, along] = walls[Math.random() * walls.length | 0], d = rnd(0, c), j = rnd(-0.012, 0.012); s[i] = 0.8; a.set([x + (along ? d : j), rnd(0, 0.07), z + (along ? j : d)], i * 3); }
    else if (u < 0.86) { const r = Math.sqrt(Math.random()) * 0.075; s[i] = 1.25; a.set([ball[0] + Math.cos(t) * r, Math.sqrt(Math.max(0, 0.075 * 0.075 - r * r)), ball[1] + Math.sin(t) * r], i * 3); }
    else if (u < 0.94) { const r = [0.1, 0.055, 0.012][i % 3] + rnd(-0.006, 0.006); s[i] = 0.7; a.set([goal[0] + Math.cos(t) * r, 0, goal[1] + Math.sin(t) * r], i * 3); }
    else { const h = holes[i % holes.length], r = Math.sqrt(Math.random()) * 0.065; s[i] = 0.7; a.set([h[0] + Math.cos(t) * r, 0, h[1] + Math.sin(t) * r], i * 3); }
  }
  return [a, s];
}
function orrery() {
  // a brass-and-pillar orrery: orbits ruled on the plate, and each planet a ball carried on an arm from the central post
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), arms = [[0.3, 0.9, 0.22, 0.035], [0.48, 2.6, 0.3, 0.05], [0.68, 4.4, 0.38, 0.055], [0.92, 5.6, 0.46, 0.075]];      // radius, angle, height, ball
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = rnd(0, 6.2832), [r, ang, h, ball] = arms[i % 4];
    if (u < 0.3) { s[i] = 0.6; a.set([Math.cos(t) * r, 0, Math.sin(t) * r], i * 3); }                                   // the orbit, on the plate
    else if (u < 0.45) { const d = rnd(0, r); s[i] = 0.6; a.set([Math.cos(ang) * d, h, Math.sin(ang) * d], i * 3); }    // the arm
    else if (u < 0.52) { s[i] = 0.7; a.set([rnd(-0.012, 0.012), rnd(0, 0.62), rnd(-0.012, 0.012)], i * 3); }           // the post
    else {
      const sun = u > 0.82, R = sun ? 0.13 : ball, z = rnd(-1, 1), q = Math.sqrt(1 - z * z);                           // points on a sphere: the Sun on top of the post, or the planet on its arm
      s[i] = sun ? 1.1 : 0.9; a.set(sun ? [q * Math.cos(t) * R, 0.7 + z * R, q * Math.sin(t) * R] : [Math.cos(ang) * r + q * Math.cos(t) * R, h + z * R, Math.sin(ang) * r + q * Math.sin(t) * R], i * 3);
    }
  }
  return [a, s];
}
function table() {
  // Pinball's table as a plan: side walls, the arc over the top, three drums, two slings, two flippers, and the ball
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), P = (x, y) => [(x - 5) * 0.105, 0, (9.5 - y) * 0.105];      // table units onto the plate
  const lines = [[0, 3.6, 0, 14], [10, 0, 10, 14], [9.1, 0, 9.1, 12.6], [0, 3.6, 2.8, 2.25], [9.1, 3.6, 6.3, 2.25], [1.1, 4.9, 1.1, 7.2], [1.1, 7.2, 2.6, 4.6], [2.6, 4.6, 1.1, 4.9], [8, 4.9, 8, 7.2], [8, 7.2, 6.5, 4.6], [6.5, 4.6, 8, 4.9], [2.7, 2.1, 4, 1.35], [6.4, 2.1, 5.1, 1.35], [0.67, 16.5, 2.3, 15]];
  const drums = [[3, 11.2], [6.1, 11.6], [4.55, 9.2]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = rnd(0, 6.2832);
    if (u < 0.5) { const [x1, y1, x2, y2] = lines[i % lines.length], k = Math.random(), p = P(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); p[1] = rnd(0, 0.03); s[i] = i % lines.length > 10 && i % lines.length < 13 ? 1.1 : 0.75; a.set(p, i * 3); }
    else if (u < 0.68) { const p = P(5 + 5 * Math.cos(t / 2), 14 + 5 * Math.sin(t / 2)); p[1] = rnd(0, 0.03); s[i] = 0.75; a.set(p, i * 3); }                      // the arc
    else if (u < 0.94) { const [x, y] = drums[i % 3], r = [0.62, 0.62, 0.2][i % 3 === 0 ? 0 : (i >> 2) % 3], p = P(x + Math.cos(t) * r, y + Math.sin(t) * r); p[1] = r > 0.3 ? rnd(0, 0.06) : 0.06; s[i] = 0.8; a.set(p, i * 3); }      // drums and their caps
    else { const r = Math.sqrt(Math.random()) * 0.03, p = P(5.4, 6.3); s[i] = 1.2; a.set([p[0] + Math.cos(t) * r, Math.sqrt(Math.max(0, 0.0009 - r * r)) + 0.03, p[2] + Math.sin(t) * r], i * 3); }      // the ball
  }
  return [a, s];
}
function strider() {
  // Strider's leg, standing on the plate: grains along the bars of Jansen's linkage, and along the loop its foot draws
  const n = { a: 38, b: 41.5, c: 39.3, d: 40.1, e: 55.8, f: 39.4, g: 36.7, h: 65.7, i: 49, j: 50, k: 61.9, l: 7.8, m: 15 };
  const meet = (p, r1, q, r2, side) => { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a)); return [p[0] + (a * dx - side * h * dy) / d, p[1] + (a * dy + side * h * dx) / d]; };
  const leg = t => { const B = [-n.a, -n.l], C = [n.m * Math.cos(t), n.m * Math.sin(t)], D = meet(C, n.j, B, n.b, -1), E = meet(D, n.e, B, n.d, -1), F = meet(C, n.k, B, n.c, 1), G = meet(E, n.f, F, n.g, -1), H = meet(G, n.h, F, n.i, -1); return { O: [0, 0], B, C, D, E, F, G, H }; };
  const L = leg(-1.3), bars = ['OC', 'CD', 'BD', 'DE', 'BE', 'CF', 'BF', 'EG', 'FG', 'GH', 'FH'], P = ([x, y]) => [(x + 32) * 0.0078, (y + 93.5) * 0.0078, 0];      // linkage units onto the plate, foot on the ground
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random();
    if (u < 0.7) { const [p, q] = bars[i % bars.length], k = Math.random(), v = P([L[p][0] + (L[q][0] - L[p][0]) * k, L[p][1] + (L[q][1] - L[p][1]) * k]); v[2] = rnd(-0.008, 0.008); s[i] = 0.8; a.set(v, i * 3); }
    else if (u < 0.9) { const v = P(leg(rnd(0, 6.2832)).H); s[i] = 0.5; a.set(v, i * 3); }                                              // the foot's loop
    else { const j = 'OBCDEFGH'[i % 8], t = rnd(0, 6.2832), v = P(L[j]); s[i] = 1; a.set([v[0] + Math.cos(t) * 0.018, v[1] + Math.sin(t) * 0.018, 0], i * 3); }      // a ring at every joint
  }
  const turn = -FIGURES.indexOf('Walking leg') * 0.42, co = Math.cos(turn), si = Math.sin(turn);      // the plate has turned this far by the leg's stop; turn the leg back so it faces the visitor
  for (let i = 0; i < COUNT * 3; i += 3) { const x = a[i] - 0.25, z = a[i + 2]; a[i] = x * co + z * si; a[i + 2] = -x * si + z * co; }
  return [a, s];
}
function sundial() {
  // a sundial for 45 degrees north: hour lines fanned from the gnomon's foot, the gnomon standing, and its mid-afternoon shadow filled in
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), sin = Math.SQRT1_2, O = [0, 0.45];      // the foot, toward the near edge so the lines have room to run north
  const line = h => { const t = Math.atan(sin * Math.tan((h - 12) * 0.2618)); return [Math.sin(t), -Math.cos(t)]; };      // tan of a line's angle = sin(latitude) x tan(hour angle)
  const reach = (dx, dz) => Math.min(dx ? (Math.sign(dx) * 0.95 - O[0]) / dx : 9, dz ? (Math.sign(dz) * 0.95 - O[1]) / dz : 9);
  const sh = line(14.6), shLen = 0.62;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random();
    if (u < 0.5) { const h = 6 + (i % 13), [dx, dz] = h === 6 ? [-1, 0] : h === 18 ? [1, 0] : line(h), k = rnd(0, reach(dx, dz)); s[i] = 0.6; a.set([O[0] + dx * k, 0, O[1] + dz * k], i * 3); }
    else if (u < 0.72) { let p = Math.random(), q = Math.random(); if (p + q > 1) { p = 1 - p; q = 1 - q; } s[i] = 0.85; a.set([O[0] + q * sh[0] * shLen, 0, O[1] - p * 0.3 + q * sh[1] * shLen], i * 3); }      // the shadow: the triangle between the gnomon's base and where its tip's shadow falls
    else { const k = Math.random(), edge = i % 3; const p = edge === 0 ? [0, k * 0.3, -k * 0.3] : edge === 1 ? [0, 0.3 * (1 - k), -0.3] : [0, 0, -0.3 * k]; s[i] = 0.9; a.set([O[0] + p[0], p[1], O[1] + p[2]], i * 3); }      // the gnomon: a triangle rising toward the pole
  }
  return [a, s];
}
function fortnight() {
  // Tide laid flat: fifteen days of water at a wall, the moon's wave and the sun's added, fat at springs and thin at neaps
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), rad = Math.PI / 180;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), hr = Math.random() * 360, x = -0.95 + 1.9 * hr / 360, y = (1.6 * Math.cos(28.9841042 * hr * rad) + 0.55 * Math.cos((30 * hr - 90) * rad)) / 2.15 * 0.62;
    if (u < 0.12) { s[i] = 0.9; a.set([-0.95 + 1.9 * Math.random(), 0, 0], i * 3); }
    else { s[i] = 0.8; a.set([x, 0, -y], i * 3); }
  }
  return [a, s];
}
function copied() {
  // Pantograph laid flat: a small star, the same star twice the size beyond it, and the bars that tie them to one fixed pin
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), star = (i, f) => { const t = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.42 : 1, u = (i + 1) * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 1 : 0.42; return [r * Math.cos(t) + (q * Math.cos(u) - r * Math.cos(t)) * f, r * Math.sin(t) + (q * Math.sin(u) - r * Math.sin(t)) * f]; };
  const O = [-0.95, 0.5], T = [-0.33, 0.02], C = [-0.72, -0.1], bars = [[O, [O[0] + 2 * (C[0] - O[0]), O[1] + 2 * (C[1] - O[1])]], [[O[0] + 2 * (C[0] - O[0]), O[1] + 2 * (C[1] - O[1])], [O[0] + 2 * (T[0] - O[0]), O[1] + 2 * (T[1] - O[1])]], [C, T], [T, [T[0] + C[0] - O[0], T[1] + C[1] - O[1]]]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), k = Math.floor(Math.random() * 10);
    if (u < 0.2) { const p = star(k, f); s[i] = 0.8; a.set([T[0] + p[0] * 0.2, 0, T[1] + 0.2 + p[1] * 0.2], i * 3); }
    else if (u < 0.62) { const p = star(k, f); s[i] = 1; a.set([O[0] + 2 * (T[0] - O[0]) + p[0] * 0.4, 0, O[1] + 2 * (T[1] + 0.2 - O[1]) + p[1] * 0.4], i * 3); }
    else { const b = bars[k % 4]; s[i] = 0.75; a.set([b[0][0] + (b[1][0] - b[0][0]) * f, 0, b[0][1] + (b[1][1] - b[0][1]) * f], i * 3); }
  }
  return [a, s];
}
function heap() {
  // Galton laid flat: a triangle of pegs, and under it eleven bins filled to a row of Pascal's triangle
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), w = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random();
    if (u < 0.22) { const r = Math.floor(Math.random() * 10), j = Math.floor(Math.random() * (r + 1)); s[i] = 0.9; a.set([(j - r / 2) * 0.17 + (Math.random() - 0.5) * 0.02, 0, -0.95 + r * 0.075 + (Math.random() - 0.5) * 0.02], i * 3); }
    else { let k = 0, t = Math.random() * 1024; while (t > w[k]) t -= w[k++]; s[i] = 0.8; a.set([(k - 5 + (Math.random() - 0.5) * 0.86) * 0.17, 0, 0.95 - Math.random() * w[k] / 252 * 1.1], i * 3); }
  }
  return [a, s];
}
function blocks() {
  // Tackle laid flat: a beam, two blocks with four parts of rope between them, a square load, and the hauling part running off to a ring
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), g = Math.random();
    if (u < 0.12) { s[i] = 0.8; a.set([-0.8 + f * 1.1, 0, -0.95], i * 3); }
    else if (u < 0.3) { const top = g < 0.5; s[i] = 0.85; a.set([-0.25 + (f - 0.5) * 0.36, 0, (top ? -0.72 : 0.02) + (Math.random() - 0.5) * 0.12], i * 3); }
    else if (u < 0.52) { s[i] = 0.7; a.set([-0.25 + (Math.floor(g * 4) - 1.5) * 0.08, 0, -0.66 + f * 0.62], i * 3); }
    else if (u < 0.84) { s[i] = 1; a.set([-0.25 + (f - 0.5) * 0.46, 0, 0.32 + g * 0.42], i * 3); }
    else if (u < 0.95) { s[i] = 0.7; a.set([-0.07 + f * 0.6, 0, -0.72 + f * 0.75], i * 3); }
    else { const t = f * Math.PI * 2; s[i] = 0.8; a.set([0.56 + Math.cos(t) * 0.07, 0, 0.1 + Math.sin(t) * 0.07], i * 3); }
  }
  return [a, s];
}
function sighted() {
  // Sextant laid flat: the round field of a telescope, a horizon across it, and one star sitting on the line
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random() * Math.PI * 2, f = Math.random();
    if (u < 0.42) { s[i] = 0.85; a.set([Math.cos(t) * 0.92, 0, Math.sin(t) * 0.92], i * 3); }
    else if (u < 0.7) { const x = (f - 0.5) * 1.78; s[i] = 0.8; a.set([x, 0, 0.25 + (Math.random() - 0.5) * 0.02], i * 3); }
    else if (u < 0.82) { const x = (f - 0.5) * 1.5, row = 1 + Math.floor(Math.random() * 3); s[i] = 0.6; a.set([x * Math.sqrt(1 - (0.25 + row * 0.14) ** 2), 0, 0.25 + row * 0.14], i * 3); }
    else { const r = Math.sqrt(f) * 0.09, ray = Math.random() < 0.3; s[i] = 1.2; a.set(ray ? [(Math.random() < 0.5 ? (f - 0.5) * 0.44 : 0), 0, 0.25 + (Math.random() < 0.5 ? 0 : (f - 0.5) * 0.44)] : [Math.cos(t) * r, 0, 0.25 + Math.sin(t) * r], i * 3); }
  }
  return [a, s];
}
function sorts() {
  // Letterpress laid flat: four squares of type, each the one shape (a bowl and a stem) turned a different way: b, d, p, q
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const k = i % 4, cx = (k - 1.5) * 0.48, u = Math.random(), f = Math.random(), right = k === 1 || k === 3 ? -1 : 1, down = k > 1 ? -1 : 1;
    if (u < 0.3) { const e = Math.floor(f * 4), g = Math.random() - 0.5; s[i] = 0.7; a.set([cx + (e < 2 ? g * 0.42 : (e === 2 ? -0.21 : 0.21)), 0, e < 2 ? (e ? 0.3 : -0.3) : g * 0.6], i * 3); }
    else if (u < 0.6) { s[i] = 1; a.set([cx - right * 0.09 + (Math.random() - 0.5) * 0.03, 0, down * (-0.2 + f * 0.36) ], i * 3); }
    else { const t = f * Math.PI * 2; s[i] = 1; a.set([cx + right * 0.01 + Math.cos(t) * 0.1, 0, down * 0.07 + Math.sin(t) * 0.1], i * 3); }
  }
  return [a, s];
}
function pencils() {
  // Pinhole laid flat: a tall card at the left, a box at the right, and two pencils of light crossing at the hole in its front
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random();
    if (u < 0.12) { s[i] = 0.9; a.set([-0.9, 0, -0.5 + f], i * 3); }
    else if (u < 0.5) { const e = Math.floor(f * 4), g = Math.random(); s[i] = 0.8; a.set(e === 0 ? [0.25 + g * 0.65, 0, -0.6] : e === 1 ? [0.25 + g * 0.65, 0, 0.6] : e === 2 ? [0.9, 0, -0.6 + g * 1.2] : [0.25, 0, (g < 0.5 ? -0.6 + g * 1.1 : 0.05 + (g - 0.5) * 1.1)], i * 3); }
    else { const top = u < 0.75, z0 = top ? -0.5 : 0.5, x = -0.9 + f * 1.8; s[i] = 0.7; a.set([x, 0, z0 + (0 - z0) * (x + 0.9) / 1.15], i * 3); }
  }
  return [a, s];
}
function trefoil() {
  // Knot laid flat: the trefoil as its three-lobed shadow, the rope a band of sand
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const t = Math.random() * Math.PI * 2, r = 0.56 + 0.26 * Math.cos(3 * t), w = (Math.random() - 0.5) * 0.09;
    s[i] = 0.9; a.set([(r + w) * Math.cos(2 * t), 0, (r + w) * Math.sin(2 * t)], i * 3);
  }
  return [a, s];
}
function ellipse() {
  // Trammel laid flat: two crossed grooves, the rod, and the ellipse its pen draws
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), t0 = 0.7;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), t = f * Math.PI * 2;
    if (u < 0.5) { s[i] = 1; a.set([0.92 * Math.cos(t), 0, 0.5 * Math.sin(t)], i * 3); }
    else if (u < 0.82) { const level = f < 0.5, g = (Math.random() - 0.5) * 1.3, side = Math.random() < 0.5 ? -0.03 : 0.03; s[i] = 0.7; a.set(level ? [g, 0, side] : [side, 0, g], i * 3); }
    else { s[i] = 0.8; a.set([0.92 * Math.cos(t0) * f, 0, -0.42 * Math.sin(t0) + f * 0.92 * Math.sin(t0)], i * 3); }
  }
  return [a, s];
}
function buoyed() {
  // Soundings laid flat: a chart of twelve by eight squares, faint, and a wandering line of filled ones across it
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), row = [3, 2, 2, 1, 1, 2, 3, 4, 4, 5, 4, 3];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), c = Math.floor(Math.random() * 12), f = Math.random() - 0.5, g = Math.random() - 0.5;
    if (u < 0.55) { s[i] = 1; a.set([(c - 5.5 + f * 0.8) * 0.155, 0, (row[c] - 3.5 + g * 0.8) * 0.155], i * 3); }
    else { const r = Math.floor(Math.random() * 8), edge = Math.random() < 0.5; s[i] = 0.55; a.set([(c - 5.5 + (edge ? f * 0.86 : (f < 0 ? -0.43 : 0.43))) * 0.155, 0, (r - 3.5 + (edge ? (g < 0 ? -0.43 : 0.43) : g * 0.86)) * 0.155], i * 3); }
  }
  return [a, s];
}
function twisted() {
  // Band laid flat: the shadow of a Moebius band, a ring whose width swells and closes once on the way round
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const t = Math.random() * Math.PI * 2, v = (Math.random() - 0.5) * 0.6, edge = Math.random() < 0.35 ? (v < 0 ? -0.3 : 0.3) : v, r = 0.62 + edge * Math.cos(t / 2);
    s[i] = edge === v ? 0.7 : 1; a.set([r * Math.cos(t), 0, r * Math.sin(t) * 0.8], i * 3);
  }
  return [a, s];
}
function hypercube() {
  // Tesseract laid flat: a small square inside a large one, their corners joined
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), sq = (h, e, f) => [[-h + 2 * h * f, -h], [h, -h + 2 * h * f], [h - 2 * h * f, h], [-h, h - 2 * h * f]][e];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), e = Math.floor(Math.random() * 4), f = Math.random();
    if (u < 0.45) { const p = sq(0.85, e, f); s[i] = 0.85; a.set([p[0], 0, p[1]], i * 3); }
    else if (u < 0.75) { const p = sq(0.38, e, f); s[i] = 1.1; a.set([p[0], 0, p[1]], i * 3); }
    else { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]][e], r = 0.38 + f * 0.47; s[i] = 0.75; a.set([c[0] * r, 0, c[1] * r], i * 3); }
  }
  return [a, s];
}
function weighed() {
  // Balance laid flat: a tipped beam, a pan hung from each end, and a dozen coins, four on each pan and four waiting
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), tip = 0.16, ends = [[-0.7, -0.45 + 0.7 * tip], [0.7, -0.45 - 0.7 * tip]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), t = Math.random() * Math.PI * 2, e = ends[i % 2];
    if (u < 0.14) { s[i] = 0.85; a.set([-0.7 + 1.4 * f, 0, -0.45 + (0.7 - 1.4 * f) * tip], i * 3); }
    else if (u < 0.22) { s[i] = 0.8; a.set([0, 0, -0.45 + f * 0.95], i * 3); }
    else if (u < 0.42) { const side = Math.random() < 0.5 ? -0.2 : 0.2; s[i] = 0.6; a.set([e[0] + side * f, 0, e[1] + 0.5 * f], i * 3); }
    else if (u < 0.52) { s[i] = 0.8; a.set([e[0] + (f - 0.5) * 0.44, 0, e[1] + 0.5], i * 3); }
    else if (u < 0.84) { const k = Math.floor(Math.random() * 4), col = [-0.11, 0, 0.11, -0.055][k], row = k === 3 ? 0.11 : 0; s[i] = 1; a.set([e[0] + col + Math.cos(t) * 0.045, 0, e[1] + 0.45 - row + Math.sin(t) * 0.045], i * 3); }
    else { const k = Math.floor(Math.random() * 4); s[i] = 1; a.set([(k - 1.5) * 0.13 + Math.cos(t) * 0.045, 0, 0.82 + Math.sin(t) * 0.045], i * 3); }
  }
  return [a, s];
}
function wired() {
  // Rotor laid flat: three wheels of crossing wires between four upright faces
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), to = [[5, 0, 9, 3, 11, 1, 7, 2, 10, 4, 8, 6], [3, 8, 0, 10, 5, 11, 2, 6, 1, 9, 4, 7], [9, 4, 6, 0, 2, 10, 5, 11, 3, 7, 1, 8]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), w = Math.floor(Math.random() * 3), f = Math.random(), x0 = -0.92 + w * 0.64, x1 = x0 + 0.56;
    if (u < 0.3) { s[i] = 0.9; a.set([Math.random() < 0.5 ? x0 : x1, 0, -0.8 + f * 1.6], i * 3); }
    else { const c = Math.floor(Math.random() * 12), z0 = -0.74 + c * 0.135, z1 = -0.74 + to[w][c] * 0.135; s[i] = c === 4 ? 1.2 : 0.55; a.set([x0 + (x1 - x0) * f, 0, z0 + (z1 - z0) * f], i * 3); }
  }
  return [a, s];
}
function cylinder() {
  // Engine laid flat: a cylinder with its piston, a rod to a crank on a flywheel, and under the cylinder the loop of its indicator card
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), g = Math.random(), t = f * Math.PI * 2;
    if (u < 0.2) { const e = Math.floor(g * 4); s[i] = 0.8; a.set(e < 2 ? [-0.9 + f * 0.6, 0, e ? -0.2 : -0.62] : [e === 2 ? -0.9 : -0.3, 0, -0.62 + f * 0.42], i * 3); }
    else if (u < 0.3) { s[i] = 1.1; a.set([-0.62 + (g - 0.5) * 0.05, 0, -0.62 + f * 0.42], i * 3); }
    else if (u < 0.42) { s[i] = 0.7; a.set(f < 0.45 ? [-0.62 + f / 0.45 * 0.62, 0, -0.41] : [0 + (f - 0.45) / 0.55 * 0.42, 0, -0.41 - (f - 0.45) / 0.55 * 0.2], i * 3); }
    else if (u < 0.7) { s[i] = 0.85; a.set([0.55 + Math.cos(t) * 0.38, 0, -0.41 + Math.sin(t) * 0.38], i * 3); }
    else { const top = f < 0.4, x = top ? f / 0.4 : 1 - (f - 0.4) / 0.6, z = top ? (x < 0.6 ? 0 : (x - 0.6) * 0.5) : (x < 0.15 ? 0.36 - (0.15 - x) * 2 : 0.36); s[i] = 1; a.set([-0.86 + x * 0.52, 0, 0.3 + z], i * 3); }
  }
  return [a, s];
}
function tapped() {
  // Key laid flat: a paper tape with SOS on it, three short marks, three long, three short
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), bars = []; let x = -0.86;
  for (const m of '...---...') { const w = m === '.' ? 0.07 : 0.21; bars.push([x, w]); x += w + 0.07; if (bars.length % 3 === 0) x += 0.1; }
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random();
    if (u < 0.3) { s[i] = 0.7; a.set([-0.95 + f * 1.9, 0, Math.random() < 0.5 ? -0.2 : 0.2], i * 3); }
    else { const b = bars[Math.floor(Math.random() * bars.length)]; s[i] = 1.1; a.set([b[0] + f * b[1], 0, (Math.random() - 0.5) * 0.1], i * 3); }
  }
  return [a, s];
}
function partials() {
  // Stops laid flat: three waves, each twice as busy as the last, and under them the wave they add up to
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), x = Math.random(), t = x * Math.PI * 4, k = Math.floor(Math.random() * 3);
    if (u < 0.5) { s[i] = 0.75; a.set([-0.92 + x * 1.84, 0, -0.72 + k * 0.3 - Math.sin(t * (k + 1)) * 0.09], i * 3); }
    else { s[i] = 1.1; a.set([-0.92 + x * 1.84, 0, 0.5 - (Math.sin(t) + Math.sin(2 * t) + Math.sin(3 * t)) * 0.11], i * 3); }
  }
  return [a, s];
}
function banded() {
  // Moire laid flat: sand lying only where two rulings, one a little turned, both leave the ground bare
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), c = Math.cos(0.09), sn = Math.sin(0.09);
  for (let i = 0; i < COUNT; i++) {
    let x = 0, z = 0;
    for (let tries = 0; tries < 40; tries++) { x = Math.random() * 1.9 - 0.95; z = Math.random() * 1.9 - 0.95; const u = x / 0.05, v = (x * c + z * sn) / 0.05; if (u - Math.floor(u) < 0.5 && v - Math.floor(v) < 0.5) break; }
    s[i] = 0.8; a.set([x, 0, z], i * 3);
  }
  return [a, s];
}
function caustic() {
  // Cup laid flat: a ring, and inside it the chords of sunlight bounced once, crowding into the pinched curve
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), R = 0.9;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random();
    if (u < 0.22) { const t = f * Math.PI * 2; s[i] = 0.9; a.set([R * Math.cos(t), 0, R * Math.sin(t)], i * 3); }
    else { const t = (Math.random() - 0.5) * Math.PI * 0.98, e = 3 * t + Math.PI, x0 = Math.cos(t), z0 = Math.sin(t); s[i] = 0.6; a.set([R * (x0 + (Math.cos(e) - x0) * f), 0, R * (z0 + (Math.sin(e) - z0) * f)], i * 3); }
  }
  return [a, s];
}
function seeded() {
  // Sunflower laid flat: grains heaped on the seats of a head grown at the golden angle, each seat the same room as the next
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), G = Math.PI * (3 - Math.sqrt(5)), N = 420;
  for (let i = 0; i < COUNT; i++) {
    const j = 1 + Math.floor(Math.random() * N), r = Math.sqrt(j / N) * 0.95, t = j * G, d = Math.random() * 0.012, w = Math.random() * 6.283;
    s[i] = 0.7; a.set([r * Math.cos(t) + d * Math.cos(w), 0, r * Math.sin(t) + d * Math.sin(w)], i * 3);
  }
  return [a, s];
}
function ways() {
  // Descent laid flat: three wires from one peg to another, the straight one, a shallow sag and the cycloid that dips below the far peg
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), TH = 4.376, R = 0.5 / (1 - Math.cos(TH));
  for (let i = 0; i < COUNT; i++) {
    const w = i % 3, f = Math.random(), j = (Math.random() - 0.5) * 0.012; let x, y;
    if (w === 0) { x = 2 * f; y = 0.5 * f; }
    else if (w === 1) { x = 2 * f; y = 0.5 * f + 0.22 * Math.sin(Math.PI * Math.pow(f, 0.76)); }
    else { const t = TH * f; x = R * (t - Math.sin(t)); y = R * (1 - Math.cos(t)); }
    s[i] = 0.7; a.set([-0.85 + 0.85 * x + j, 0, -0.42 + 0.85 * y + j], i * 3);
  }
  return [a, s];
}
function forked() {
  // Roads laid flat: four towns at the corners of a square, and the least road between them, forking twice at a third of a turn
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), T = 0.62, Q = T - T / Math.sqrt(3);
  const legs = [[-T, -T, -Q, 0], [-T, T, -Q, 0], [T, -T, Q, 0], [T, T, Q, 0], [-Q, 0, Q, 0]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), j = (Math.random() - 0.5) * 0.014, w = Math.random() * 6.283;
    if (u < 0.2) { const c = legs[i % 4], r = Math.sqrt(f) * 0.05; s[i] = 0.9; a.set([c[0] + r * Math.cos(w), 0, c[1] + r * Math.sin(w)], i * 3); }
    else { const c = legs[i % 5]; s[i] = 0.7; a.set([c[0] + (c[2] - c[0]) * f + j, 0, c[1] + (c[3] - c[1]) * f + j], i * 3); }
  }
  return [a, s];
}
function matches() {
  // Nim laid flat: three rows of matches, three, five and seven, each a short heap of sand with a round head
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), rows = [3, 5, 7], all = [];
  rows.forEach((n, r) => { for (let j = 0; j < n; j++) all.push([-0.66 + j * 0.22, -0.56 + r * 0.42]); });
  for (let i = 0; i < COUNT; i++) {
    const m = all[i % all.length], u = Math.random(), f = Math.random(), w = Math.random() * 6.283;
    if (u < 0.3) { const r = Math.sqrt(f) * 0.04; s[i] = 0.95; a.set([m[0] + r * Math.cos(w), 0, m[1] + r * Math.sin(w)], i * 3); }
    else { s[i] = 0.65; a.set([m[0] + (Math.random() - 0.5) * 0.03, 0, m[1] + 0.03 + f * 0.26], i * 3); }
  }
  return [a, s];
}
function sifted() {
  // Sieve laid flat: a hundred places ten to a row, a heap of sand on each prime and a few grains where a number was struck
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), primes = [], rest = [];
  for (let n = 2; n <= 100; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) p = false; (p ? primes : rest).push(n); }
  for (let i = 0; i < COUNT; i++) {
    const heap = Math.random() < 0.86, n = heap ? primes[i % primes.length] : rest[i % rest.length], r = Math.sqrt(Math.random()) * (heap ? 0.055 : 0.012), w = Math.random() * 6.283;
    s[i] = heap ? 0.9 : 0.5; a.set([-0.765 + ((n - 1) % 10) * 0.17 + r * Math.cos(w), 0, -0.765 + Math.floor((n - 1) / 10) * 0.17 + r * Math.sin(w)], i * 3);
  }
  return [a, s];
}
function stacked() {
  // Tower laid flat: a base, three rods, and five discs part way across, each a bar of sand
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), X = [-0.58, 0, 0.58], on = [[5, 4], [3], [2, 1]], bars = [];
  on.forEach((peg, p) => peg.forEach((d, j) => bars.push([X[p], 0.42 - j * 0.14, 0.05 + 0.04 * d])));
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), j = (Math.random() - 0.5) * 0.012;
    if (u < 0.1) { s[i] = 0.6; a.set([-0.86 + 1.72 * f, 0, 0.5 + j], i * 3); }
    else if (u < 0.22) { s[i] = 0.6; a.set([X[i % 3] + j, 0, -0.42 + f * 0.92], i * 3); }
    else { const b = bars[i % bars.length]; s[i] = 0.9; a.set([b[0] + (f - 0.5) * 2 * b[2], 0, b[1] + (Math.random() - 0.5) * 0.09], i * 3); }
  }
  return [a, s];
}
function cutting() {
  // Curve laid flat: three legs, the lines that join their cuts, and the smooth curve the last cut draws
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), P = [[-0.8, 0.55], [-0.45, -0.6], [0.4, -0.62], [0.8, 0.58]], T = 0.6;
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], on = t => { let l = P; while (l.length > 1) l = l.slice(1).map((p, i) => mix(l[i], p, t)); return l[0]; };
  const A = P.slice(1).map((p, i) => mix(P[i], p, T)), B = A.slice(1).map((p, i) => mix(A[i], p, T)), lines = [[P[0], P[1]], [P[1], P[2]], [P[2], P[3]], [A[0], A[1]], [A[1], A[2]], [B[0], B[1]]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), j = (Math.random() - 0.5) * 0.012; let p;
    if (u < 0.5) { p = on(f); s[i] = 0.95; } else { const l = lines[i % 6]; p = mix(l[0], l[1], f); s[i] = i % 6 < 3 ? 0.7 : 0.5; }
    a.set([p[0] + j, 0, p[1] + j], i * 3);
  }
  return [a, s];
}
function gliding() {
  // Life laid flat: a board of nine by nine marked by a grain or two a square, and a glider's five squares heaped on it
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), live = [[4, 2], [5, 3], [3, 4], [4, 4], [5, 4]];
  for (let i = 0; i < COUNT; i++) {
    const heap = Math.random() < 0.8, c = heap ? live[i % 5] : [i % 9, Math.floor(i / 9) % 9], h = heap ? 0.075 : 0.008;
    s[i] = heap ? 0.9 : 0.5; a.set([-0.72 + c[0] * 0.18 + (Math.random() - 0.5) * 2 * h, 0, -0.72 + c[1] * 0.18 + (Math.random() - 0.5) * 2 * h], i * 3);
  }
  return [a, s];
}
function parished() {
  // Wells laid flat: six wells heaped on a common, and sand along every boundary, which is wherever two wells are equally near
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), Wl = [[-0.58, -0.38], [-0.26, 0.4], [-0.1, -0.44], [0.2, 0.02], [0.52, -0.46], [0.62, 0.42]];
  let i = 0, guard = 0;
  while (i < COUNT && guard++ < COUNT * 400) {
    const u = Math.random();
    if (u < 0.14) { const w = Wl[i % 6], r = Math.sqrt(Math.random()) * 0.04, t = Math.random() * 6.283; s[i] = 0.95; a.set([w[0] + r * Math.cos(t), 0, w[1] + r * Math.sin(t)], i * 3); i++; continue; }
    if (u < 0.3) { const f = Math.random() * 2 - 1, e = Math.floor(Math.random() * 4); s[i] = 0.6; a.set(e < 2 ? [f * 0.86, 0, e ? 0.6 : -0.6] : [e === 2 ? 0.86 : -0.86, 0, f * 0.6], i * 3); i++; continue; }
    const x = (Math.random() * 2 - 1) * 0.86, z = (Math.random() * 2 - 1) * 0.6, d = Wl.map(w => Math.hypot(w[0] - x, w[1] - z)).sort((p, q) => p - q);
    if (d[1] - d[0] < 0.012) { s[i] = 0.7; a.set([x, 0, z], i * 3); i++; }
  }
  return [a, s];
}
function ringed() {
  // Parity laid flat: three overlapping circles of sand, and a heap in each of the seven places they make
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), R = 0.44, D = 0.27, C = [[-D * 0.87, -D * 0.5 - 0.06], [D * 0.87, -D * 0.5 - 0.06], [0, D - 0.06]];
  const at = [[0, -0.06], [0, -D * 0.95 - 0.06], [-D * 0.82, D * 0.47 - 0.06], [D * 0.82, D * 0.47 - 0.06], [C[0][0] - R * 0.42, C[0][1] - R * 0.36], [C[1][0] + R * 0.42, C[1][1] - R * 0.36], [C[2][0], C[2][1] + R * 0.52]];
  for (let i = 0; i < COUNT; i++) {
    const t = Math.random() * 6.283;
    if (Math.random() < 0.6) { const c = C[i % 3], j = (Math.random() - 0.5) * 0.012; s[i] = 0.7; a.set([c[0] + (R + j) * Math.cos(t), 0, c[1] + (R + j) * Math.sin(t)], i * 3); }
    else { const p = at[i % 7], r = Math.sqrt(Math.random()) * 0.045; s[i] = 0.95; a.set([p[0] + r * Math.cos(t), 0, p[1] + r * Math.sin(t)], i * 3); }
  }
  return [a, s];
}
function folded() {
  // Snowflake laid flat: a triangle's edge folded four times, sand along all 768 sides
  let p = [[-0.72, 0.42], [0, -0.83], [0.72, 0.42]];
  for (let n = 0; n < 4; n++) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3, h = Math.sqrt(3) / 2; o.push(a, [a[0] + dx, a[1] + dy], [a[0] + 1.5 * dx + dy * h, a[1] + 1.5 * dy - dx * h], [a[0] + 2 * dx, a[1] + 2 * dy]); } p = o; }
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) { const k = i % p.length, u = p[k], v = p[(k + 1) % p.length], f = Math.random(), j = (Math.random() - 0.5) * 0.008; s[i] = 0.8; a.set([u[0] + (v[0] - u[0]) * f + j, 0, u[1] + (v[1] - u[1]) * f + j], i * 3); }
  return [a, s];
}
function doored() {
  // Doors laid flat: two doors heaped solid, and a third thrown open, only its frame left
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), X = [-0.56, 0, 0.56], hw = 0.19, hh = 0.42;
  for (let i = 0; i < COUNT; i++) {
    const d = i % 3 === 2 && Math.random() < 0.75 ? 2 : i % 2, u = Math.random() * 2 - 1, v = Math.random() * 2 - 1;
    if (d < 2) { s[i] = 0.85; a.set([X[d] + u * hw, 0, v * hh], i * 3); }
    else { const e = Math.floor(Math.random() * 4), j = (Math.random() - 0.5) * 0.012; s[i] = 0.7; a.set(e < 2 ? [X[2] + u * hw, 0, (e ? hh : -hh) + j] : [X[2] + (e === 2 ? hw : -hw) + j, 0, v * hh], i * 3); }
  }
  return [a, s];
}
function gathered() {
  // Lens laid flat: a lens edge on, and nine level rays bent toward the middle line, the outer ones crossing soonest
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), LX = -0.42, HR = 0.44;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), j = (Math.random() - 0.5) * 0.01;
    if (u < 0.2) { const t = (f * 2 - 1) * 0.8, sd = i % 2 ? 1 : -1; s[i] = 0.85; a.set([LX + sd * (0.1 - 0.1 * t * t / 0.64) + j, 0, HR * t / 0.8], i * 3); }
    else { const y = ((i % 9) - 4) / 4 * HR * 0.9, fx = 0.42 - 0.2 * (y / HR) * (y / HR), x = -0.86 + f * 1.72; s[i] = 0.7; a.set([x, 0, (x < LX ? y : y * (1 - (x - LX) / (fx - LX))) + j], i * 3); }
  }
  return [a, s];
}
function trussed() {
  // Truss laid flat: fifteen bars pinned into seven triangles, sand along every bar and a heap at every pin
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), J = [[-0.8, 0.22], [-0.4, 0.22], [0, 0.22], [0.4, 0.22], [0.8, 0.22], [-0.6, -0.22], [-0.2, -0.22], [0.2, -0.22], [0.6, -0.22]];
  const B = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [0, 5], [5, 1], [1, 6], [6, 2], [2, 7], [7, 3], [3, 8], [8, 4]];
  for (let i = 0; i < COUNT; i++) {
    if (Math.random() < 0.2) { const p = J[i % 9], r = Math.sqrt(Math.random()) * 0.028, t = Math.random() * 6.283; s[i] = 0.95; a.set([p[0] + r * Math.cos(t), 0, p[1] + r * Math.sin(t)], i * 3); }
    else { const b = B[i % 15], p = J[b[0]], q = J[b[1]], f = Math.random(), j = (Math.random() - 0.5) * 0.012; s[i] = 0.7; a.set([p[0] + (q[0] - p[0]) * f + j, 0, p[1] + (q[1] - p[1]) * f + j], i * 3); }
  }
  return [a, s];
}
function riffled() {
  // Shuffle laid flat: fifty-two cards as heaps, across by place in the pack and down by which card, after three perfect riffles: eight stripes
  let p = Array.from({ length: 52 }, (_, i) => i);
  for (let n = 0; n < 3; n++) { const o = []; for (let i = 0; i < 26; i++) o.push(p[i], p[26 + i]); p = o; }
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) { const k = i % 52, r = Math.sqrt(Math.random()) * 0.02, t = Math.random() * 6.283; s[i] = 0.9; a.set([-0.8 + k * 1.6 / 51 + r * Math.cos(t), 0, 0.8 - p[k] * 1.6 / 51 + r * Math.sin(t)], i * 3); }
  return [a, s];
}
function strewn() {
  // Needles laid flat: a floor ruled with five lines, and sixty needles of sand lying on it anyhow
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), gapZ = 0.3, lie = [];
  for (let n = 0; n < 60; n++) { const t = Math.random() * Math.PI; lie.push([(Math.random() * 2 - 1) * 0.68, (Math.random() * 2 - 1) * 0.5, Math.cos(t) * gapZ / 2, Math.sin(t) * gapZ / 2]); }
  for (let i = 0; i < COUNT; i++) {
    const f = Math.random() * 2 - 1, j = (Math.random() - 0.5) * 0.01;
    if (Math.random() < 0.3) { s[i] = 0.55; a.set([f * 0.86, 0, -0.6 + (i % 5) * gapZ + j], i * 3); }
    else { const n = lie[i % 60]; s[i] = 0.9; a.set([n[0] + n[2] * f + j, 0, n[1] + n[3] * f + j], i * 3); }
  }
  return [a, s];
}
function cammed() {
  // Cam laid flat: a snail cam's rim, its shaft, and the rod standing on top of it
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), cx = -0.1, cz = 0.22;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), j = (Math.random() - 0.5) * 0.012;
    if (u < 0.62) { const rr = 0.22 + 0.36 * f, t = f * 6.283 - 1.5708; s[i] = 0.8; a.set([cx + (rr + j) * Math.cos(t), 0, cz + (rr + j) * Math.sin(t)], i * 3); }
    else if (u < 0.7) { s[i] = 0.8; a.set([cx + j, 0, cz - 0.22 - 0.36 * f], i * 3); }
    else if (u < 0.78) { const r = Math.sqrt(f) * 0.035, t = Math.random() * 6.283; s[i] = 0.95; a.set([cx + r * Math.cos(t), 0, cz + r * Math.sin(t)], i * 3); }
    else { s[i] = 0.7; a.set([cx + j, 0, cz - 0.58 - f * 0.4], i * 3); }
  }
  return [a, s];
}
function monthed() {
  // Leap laid flat: twelve months as boxes in two rows, a ring of sand on the day spring began and a heap where it has drifted to
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), bw = 0.28, bh = 0.34;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random() * 2 - 1, t = Math.random() * 6.283, j = (Math.random() - 0.5) * 0.01;
    if (u < 0.74) { const m = i % 12, x0 = -0.84 + (m % 6) * bw, z0 = m < 6 ? -0.42 : 0.08, e = Math.floor(Math.random() * 4); s[i] = 0.65; a.set(e < 2 ? [x0 + (f + 1) / 2 * bw, 0, z0 + (e ? bh : 0) + j] : [x0 + (e === 2 ? bw : 0) + j, 0, z0 + (f + 1) / 2 * bh], i * 3); }
    else if (u < 0.84) { s[i] = 0.8; a.set([-0.1 + 0.05 * Math.cos(t) + j, 0, -0.25 + 0.05 * Math.sin(t) + j], i * 3); }
    else { const r = Math.sqrt(Math.random()) * 0.06; s[i] = 0.95; a.set([0.45 + r * Math.cos(t), 0, -0.25 + r * Math.sin(t)], i * 3); }
  }
  return [a, s];
}
function queened() {
  // Queens laid flat: a board's edge and its squares marked with a few grains, and eight heaps where eight queens stand out of each other's reach
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), cols = [0, 4, 7, 5, 2, 6, 1, 3], q = 0.2;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random() * 6.283, f = Math.random() * 2 - 1;
    if (u < 0.62) { const r = i % 8, rr = Math.sqrt(Math.random()) * 0.07; s[i] = 0.95; a.set([-0.7 + cols[r] * q + rr * Math.cos(t), 0, -0.7 + r * q + rr * Math.sin(t)], i * 3); }
    else if (u < 0.82) { const e = Math.floor(Math.random() * 4), j = (Math.random() - 0.5) * 0.01; s[i] = 0.7; a.set(e < 2 ? [f * 0.8, 0, (e ? 0.8 : -0.8) + j] : [(e === 2 ? 0.8 : -0.8) + j, 0, f * 0.8], i * 3); }
    else { const k = i % 64, rr = Math.random() * 0.012; s[i] = 0.5; a.set([-0.7 + (k % 8) * q + rr * Math.cos(t), 0, -0.7 + Math.floor(k / 8) * q + rr * Math.sin(t)], i * 3); }
  }
  return [a, s];
}
function beaten() {
  // Tack laid flat: two banks, a buoy at the head of the channel, and a boat's zigzag track up to it
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), legs = [[0, 0.74, 0.34, 0.4], [0.34, 0.4, -0.34, -0.28], [-0.34, -0.28, 0, -0.62]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), j = (Math.random() - 0.5) * 0.012, t = Math.random() * 6.283;
    if (u < 0.3) { s[i] = 0.6; a.set([(i % 2 ? 0.5 : -0.5) + j, 0, -0.84 + f * 1.68], i * 3); }
    else if (u < 0.42) { const r = 0.05 + j; s[i] = 0.9; a.set([r * Math.cos(t), 0, -0.62 + r * Math.sin(t)], i * 3); }
    else { const l = legs[i % 3]; s[i] = 0.85; a.set([l[0] + (l[2] - l[0]) * f + j, 0, l[1] + (l[3] - l[1]) * f + j], i * 3); }
  }
  return [a, s];
}
function receding() {
  // Floor laid flat: a tiled floor in perspective, its sides running to a point and its rows closing up toward the horizon
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), eye = 1.3, back = 2.2, rows = 7, dep = k => eye * k / (k + back), far = dep(rows);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), f = Math.random(), j = (Math.random() - 0.5) * 0.01; let x, y;
    if (u < 0.5) { const c = (i % 9) - 4; y = far * f; x = c * 0.2 * (1 - y / eye); }
    else if (u < 0.9) { y = dep(i % (rows + 1)); x = (f * 2 - 1) * 0.8 * (1 - y / eye); }
    else { const r = Math.sqrt(f) * 0.035, t = Math.random() * 6.283; x = r * Math.cos(t); y = eye + r * Math.sin(t); }
    s[i] = u < 0.9 ? 0.7 : 0.95; a.set([x + j, 0, 0.72 - y + j], i * 3);
  }
  return [a, s];
}
function leaping() {
  // Rooftops laid flat: five houses with their windows, and the arcs of someone going over the top of them
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), top = [0.05, 0.25, -0.02, 0.16, 0.38], w = 0.3, X = k => -0.8 + k * 0.4;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(), j = (Math.random() - 0.5) * 0.01, k = i % 5, x0 = X(k) - w / 2; let x, y;
    if (u < 0.5) { const e = Math.random() * (w + 2 * (top[k] + 0.8)), side = top[k] + 0.8; [x, y] = e < w ? [x0 + e, top[k]] : e < w + side ? [x0, -0.8 + e - w] : [x0 + w, -0.8 + e - w - side]; }
    else if (u < 0.72) { x = X(k) + (Math.random() < 0.5 ? -0.07 : 0.07) + (t - 0.5) * 0.055; y = top[k] - 0.14 - 0.2 * Math.floor(Math.random() * Math.floor((top[k] + 0.62) / 0.2 + 1)) + (Math.random() - 0.5) * 0.09; }
    else if (u < 0.92) { const n = i % 4, p = (Math.floor(t * 9) + Math.random() * 0.5) / 9; x = X(n) + 0.4 * p; y = top[n] + (top[n + 1] - top[n]) * p + 0.03 + p * (1 - p) * 0.95; }
    else { const r = Math.sqrt(t) * 0.05, c = Math.random() * 6.283; x = X(1) + 0.2 + r * Math.cos(c); y = 0.115 + 0.03 + 0.2375 + 0.05 + r * Math.sin(c); }
    s[i] = u < 0.5 ? 0.65 : u < 0.72 ? 0.5 : 0.95; a.set([x + j, 0, 0.1 - y + j], i * 3);
  }
  return [a, s];
}
function switchback() {
  // Switchback standing on the plate: a closed track with one tall hill and a run of smaller ones, on posts
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), at = t => { const c = t * 6.2832; return [Math.cos(c) * 0.88, 0.06 + 0.78 * Math.exp(-(((t - 0.62) / 0.07) ** 2)) + (t < 0.5 ? 0.17 * (1 - Math.cos(t * 6.2832 * 6)) : 0), Math.sin(c) * 0.62]; };
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = u < 0.72 ? Math.random() : Math.floor(Math.random() * 44) / 44, [x, y, z] = at(t), out = u < 0.72 ? (i % 2 ? 1 : -1) * 0.022 : 0, h = u < 0.72 ? y : y * Math.random();
    s[i] = u < 0.72 ? 0.95 : 0.45; a.set([x * (1 + out), h, z * (1 + out)], i * 3);
  }
  return [a, s];
}
function golf() {
  // Links laid flat: a hole seen from above in level lines, the mown strip bending to a green with its flag
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), hill = (x, z) => 0.5 * Math.sin(x * 4.1 + 1) * Math.cos(z * 3.3) + 0.3 * Math.sin(x * 2.3 - z * 5.2), mid = z => 0.22 * Math.sin((z + 0.8) / 1.5 * Math.PI) - 0.05;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(), c = Math.random() * 6.283; let x, z;
    if (u < 0.6) { for (let k = 0; k < 60; k++) { x = Math.random() * 1.9 - 0.95; z = Math.random() * 1.9 - 0.95; const h = hill(x, z) / 0.16; if (Math.abs(h - Math.round(h)) < 0.05 && Math.abs(x - mid(z)) > 0.15) break; } s[i] = 0.55; }
    else if (u < 0.78) { z = -0.62 + 1.4 * t; x = mid(z) + (i % 2 ? 0.12 : -0.12); s[i] = 0.8; }
    else if (u < 0.92) { const r = 0.13 * Math.sqrt(t); x = mid(-0.72) + r * Math.cos(c); z = -0.72 + r * Math.sin(c); s[i] = 0.75; }
    else if (u < 0.97) { x = mid(-0.72); z = -0.72 - 0.24 * t; if (t > 0.6) x += 0.12 * Math.random(); s[i] = 1; }
    else { const r = 0.03 * Math.sqrt(t); x = mid(0.82) + r * Math.cos(c); z = 0.82 + r * Math.sin(c); s[i] = 1; }
    a.set([x, 0, z], i * 3);
  }
  return [a, s];
}
function tramway() {
  // Tramlines laid flat: a town map, a river through it, three lines on the slant and the straight, and a ring at every stop
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), L = [[[-0.85, -0.5], [-0.55, -0.5], [-0.2, -0.15], [0.35, -0.15], [0.6, 0.1], [0.6, 0.55]], [[-0.7, 0.75], [-0.7, 0.35], [-0.2, -0.15], [-0.2, -0.75]], [[0.85, -0.7], [0.35, -0.2], [0.35, 0.3], [-0.1, 0.75]]], run = L.flatMap(l => l.slice(1).map((p, i) => [...l[i], ...p])), stops = [[-0.85, -0.5], [-0.2, -0.15], [0.35, -0.15], [0.6, 0.55], [-0.7, 0.75], [-0.7, 0.35], [-0.2, -0.75], [0.85, -0.7], [0.35, 0.3], [-0.1, 0.75]];
  const total = run.reduce((n, r) => n + Math.hypot(r[2] - r[0], r[3] - r[1]), 0);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(), c = Math.random() * 6.283; let x, z;
    if (u < 0.5) { let d = Math.random() * total, r = run[0]; for (r of run) { const l = Math.hypot(r[2] - r[0], r[3] - r[1]); if (d < l) break; d -= l; } x = r[0] + (r[2] - r[0]) * t + (Math.random() - 0.5) * 0.024; z = r[1] + (r[3] - r[1]) * t + (Math.random() - 0.5) * 0.024; s[i] = 0.75; }
    else if (u < 0.82) { const p = stops[i % stops.length], r = 0.062 + Math.random() * 0.014; x = p[0] + r * Math.cos(c); z = p[1] + r * Math.sin(c); s[i] = 0.9; }
    else { z = t * 1.9 - 0.95; x = 0.06 + 0.22 * Math.sin(z * 2.4) + (i % 2 ? 0.05 : -0.05); s[i] = 0.45; }
    a.set([x, 0, z], i * 3);
  }
  return [a, s];
}
function skiing() {
  // Piste laid flat: a winding run between its edge sticks, gates either side of the line one skier took, and trees beyond
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), mid = z => 0.16 * Math.sin(z * 2.9 + 0.6), gates = [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75], swing = z => mid(z) + 0.1 * Math.cos((z + 0.75) / 0.3 * Math.PI), trees = Array.from({ length: 46 }, (_, k) => { const z = -0.92 + (k * 0.618 % 1) * 1.84; return [mid(z) + (k % 2 ? 1 : -1) * (0.42 + (k * 0.377 % 1) * 0.42), z]; }).filter(p => Math.abs(p[0]) < 0.9);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(), c = Math.random() * 6.283; let x, z, y = 0;
    if (u < 0.2) { z = -0.95 + 1.9 * t; x = mid(z) + (i % 2 ? 0.32 : -0.32); s[i] = 0.55; }
    else if (u < 0.45) { z = -0.9 + 1.8 * t; x = swing(z) + (i % 2 ? 0.011 : -0.011); s[i] = 0.75; }
    else if (u < 0.6) { const g = gates[i % 6]; z = g; x = swing(g) + (Math.floor(i / 6) % 2 ? 0.075 : -0.075); y = t * 0.13; if (t > 0.6) x += Math.sign(x - swing(g)) * Math.random() * 0.05; s[i] = 0.95; }
    else { const p = trees[i % trees.length], h = t * 0.26, r = 0.055 * (1 - t); x = p[0] + r * Math.cos(c); z = p[1] + r * Math.sin(c); y = h; s[i] = 0.6; }
    a.set([x, y, z], i * 3);
  }
  return [a, s];
}
function biplanes() {
  // Dogfight standing over the plate: a patchwork of fields below, and one biplane turning in behind another
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), X = [-0.95, -0.5, -0.12, 0.3, 0.62, 0.95], Z = [-0.95, -0.6, -0.2, 0.25, 0.6, 0.95], box = [[0, 0.06, 0.02, 0.36, 0.006, 0.06], [0, -0.03, 0, 0.32, 0.006, 0.05], [0, 0.01, -0.12, 0.024, 0.03, 0.17], [0, 0.02, -0.27, 0.12, 0.005, 0.035], [0, 0.055, -0.275, 0.004, 0.045, 0.035]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(), w = Math.random();
    if (u < 0.45) { const line = u < 0.25, k = i % 6; let x, z; if (line) { x = i % 12 < 6 ? X[k] : -0.95 + 1.9 * t; z = i % 12 < 6 ? -0.95 + 1.9 * t : Z[k]; } else { const c = i % 5, r = (i * 3 + 1) % 5, row = Math.floor(w * 5) / 5 + 0.1; x = X[c] + (X[c + 1] - X[c]) * t; z = Z[r] + (Z[r + 1] - Z[r]) * row; } s[i] = 0.5; a.set([x, 0, z], i * 3); continue; }
    const big = u < 0.8, q = big ? 1.15 : 0.75, area = box.map(b => b[3] * b[5] + b[4] * (b[3] + b[5])); let d = Math.random() * area.reduce((m, n) => m + n, 0), b = box[0]; for (let k = 0; k < box.length; k++) { b = box[k]; if ((d -= area[k]) <= 0) break; }
    let x = (b[0] + (t * 2 - 1) * b[3]) * q, y = (b[1] + (Math.random() * 2 - 1) * b[4]) * q, z = (b[2] + (w * 2 - 1) * b[5]) * q; const r = big ? 0.45 : 0.75, h = big ? 0.5 : 1.1, cr = Math.cos(r), sr = Math.sin(r), ch = Math.cos(h), sh = Math.sin(h); [x, y] = [x * cr + y * sr, y * cr - x * sr]; [x, z] = [x * ch + z * sh, z * ch - x * sh];
    s[i] = 0.7; a.set([x + (big ? -0.3 : 0.5), y + (big ? 0.42 : 0.62), z + (big ? -0.25 : 0.4)], i * 3);
  }
  return [a, s];
}
function frames() {
  // Kit House standing on the plate: six frames on their piles, the purlins through them, and the boards of the roof half laid
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), X = k => -0.8 + k * 0.32, run = []; for (let k = 0; k < 6; k++) { const x = X(k); for (const q of [-1, 1]) run.push([x, 0, q * 0.4, x, 0.46, q * 0.4], [x, 0.84, 0, x, 0.4, q * 0.47]); run.push([x, 0.46, -0.4, x, 0.46, 0.4], [x, 0.09, -0.4, x, 0.09, 0.4]); } for (const q of [-1, 1]) for (const t of [0, 0.33, 0.66, 1]) run.push([-0.87, 0.85 - 0.44 * t, q * 0.47 * t, 0.87, 0.85 - 0.44 * t, q * 0.47 * t]); for (const q of [-1, 1]) run.push([-0.8, 0.09, q * 0.4, 0.8, 0.09, q * 0.4]);
  const long = r => Math.hypot(r[3] - r[0], r[4] - r[1], r[5] - r[2]), total = run.reduce((n, r) => n + long(r), 0);
  for (let i = 0; i < COUNT; i++) {
    const t = Math.random(), j = () => (Math.random() - 0.5) * 0.02; if (Math.random() < 0.24) { const k = Math.floor(Math.random() * 11); s[i] = 0.55; a.set([-0.86 + k * 0.08 + j(), 0.88 - 0.44 * t, -0.47 * t], i * 3); continue; }
    let d = Math.random() * total, r = run[0]; for (r of run) { if ((d -= long(r)) <= 0) break; } s[i] = 0.7; a.set([r[0] + (r[3] - r[0]) * t + j(), r[1] + (r[4] - r[1]) * t + j(), r[2] + (r[5] - r[2]) * t + j()], i * 3);
  }
  return [a, s];
}
function tower() {
  // Lighthouse standing on the plate: a ringed tower with its stair winding up inside, a lantern, and one beam going out
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), wide = y => 0.2 - 0.09 * Math.pow(y / 0.95, 0.8);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(), c = Math.random() * 6.283; let x, y, z;
    if (u < 0.3) { y = Math.floor(t * 11) / 10 * 0.95; const r = wide(y); x = r * Math.cos(c); z = r * Math.sin(c); s[i] = 0.7; }
    else if (u < 0.4) { const k = i % 10 / 10 * 6.283; y = t * 0.95; const r = wide(y); x = r * Math.cos(k); z = r * Math.sin(k); s[i] = 0.55; }
    else if (u < 0.55) { const k = Math.floor(t * 90) / 90, r = wide(k * 0.85) * (0.55 + Math.random() * 0.35); y = k * 0.85; x = r * Math.cos(k * 31); z = r * Math.sin(k * 31); s[i] = 0.6; }
    else if (u < 0.66) { const top = t > 0.5, r = top ? 0.1 * (1 - (t - 0.5) * 2) : 0.085; y = top ? 1.1 + (t - 0.5) * 0.18 : 0.95 + t * 0.3; const k = top ? c : i % 8 / 8 * 6.283; x = r * Math.cos(k); z = r * Math.sin(k); s[i] = 0.75; }
    else if (u < 0.84) { const d = Math.sqrt(t) * 0.86, r = 0.02 + d * 0.13; x = 0.1 + d * 0.94; z = d * 0.32 + r * Math.cos(c); y = 1.03 + r * Math.sin(c); s[i] = 0.4; }
    else { const r = 0.24 + Math.floor(t * 9) / 9 * 0.66; x = r * Math.cos(c); z = r * Math.sin(c); y = 0; s[i] = 0.4; if ((Math.floor(c * r * 14) % 3) === 0) { x = r * Math.cos(c + 0.1); z = r * Math.sin(c + 0.1); } }
    a.set([x, y, z], i * 3);
  }
  return [a, s];
}
function signaller() {
  // Semaphore laid flat: one signaller sending R, both arms level, a square flag in each hand
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  const run = [[0, 0.32, 0, -0.25], [0, -0.25, -0.16, -0.75], [0, -0.25, 0.16, -0.75], [-0.62, 0.32, 0.62, 0.32], [-0.9, -0.75, 0.9, -0.75]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let x, y;
    if (u < 0.45) { const [x0, y0, x1, y1] = run[Math.floor(Math.random() * run.length)]; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t; }
    else if (u < 0.6) { const p = Math.random() * 2 * Math.PI; x = 0.11 * Math.cos(p); y = 0.5 + 0.11 * Math.sin(p); }
    else { const side = Math.random() < 0.5 ? -1 : 1, fx = Math.random() * 0.24, fy = Math.random() * 0.24; if (fx + fy > 0.24 && Math.random() < 0.8) { i--; continue; } x = side * (0.4 + fx); y = 0.32 + fy; }
    s[i] = u < 0.6 ? 0.9 : 0.5; a.set([x, 0, -y + 0.1], i * 3);
  }
  return [a, s];
}
function frame5() {
  // Abacus laid flat: the frame and its beam, five rods, and the beads standing as they do for 519
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), digits = [0, 0, 5, 1, 9], run = [[-0.8, 0.7, 0.8, 0.7], [-0.8, -0.7, 0.8, -0.7], [-0.8, -0.7, -0.8, 0.7], [0.8, -0.7, 0.8, 0.7], [-0.8, 0.28, 0.8, 0.28]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let x, y;
    if (u < 0.25) { const [x0, y0, x1, y1] = run[Math.floor(Math.random() * run.length)]; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t; }
    else {
      const k = Math.floor(Math.random() * 5), d = digits[k], b = Math.floor(Math.random() * 5), cx = -0.6 + k * 0.3, five = d >= 5, ones = d % 5;
      const cy = b === 0 ? (five ? 0.36 : 0.6) : (ones >= b ? 0.2 - (b - 1) * 0.15 : -0.6 + (4 - b) * 0.15), r = Math.sqrt(Math.random()), p = Math.random() * 2 * Math.PI;
      x = cx + 0.11 * r * Math.cos(p); y = cy + 0.06 * r * Math.sin(p);
    }
    s[i] = u < 0.25 ? 0.9 : 0.5; a.set([x, 0, -y], i * 3);
  }
  return [a, s];
}
function lights() {
  // Landfall laid flat: a horizon, a low line of land behind it, and five lights along it, three of them lit
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), hill = u => 0.5 + 0.5 * Math.sin(u * 7.1 + 1) * Math.sin(u * 2.3 + 0.4);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let x, y;
    if (u < 0.25) { x = -0.95 + 1.9 * t; y = -0.1; }
    else if (u < 0.55) { x = -0.95 + 1.9 * t; y = -0.06 + 0.22 * hill(t); }
    else { const k = Math.floor(Math.random() * 5), lx = (k + 0.5) / 5, r = (k % 2 ? 0.025 : 0.075) * Math.sqrt(Math.random()), p = Math.random() * 2 * Math.PI; x = -0.95 + 1.9 * lx + r * Math.cos(p); y = 0.04 + 0.22 * hill(lx) + r * Math.sin(p); }
    s[i] = u < 0.55 ? 0.9 : 0.5; a.set([x, 0, -y], i * 3);
  }
  return [a, s];
}
function wheels() {
  // Gears laid flat: a wheel of twelve teeth in mesh with one of twenty, each a toothed rim about a hub
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), m = 0.055, set = [[-0.47, 12, 0], [0.41, 20, Math.PI - Math.PI / 20]];
  for (let i = 0; i < COUNT; i++) {
    const [cx, n, turn] = set[Math.random() < 0.38 ? 0 : 1], r = n * m / 2, u = Math.random(), p = Math.random() * 2 * Math.PI; let rad;
    if (u < 0.12) rad = 0.05;
    else if (u < 0.3) rad = r - 2.2 * m;
    else { const k = ((p - turn) / (2 * Math.PI / n) % 1 + 1) % 1, tooth = k < 0.25 || k > 0.75; rad = tooth ? r + 0.9 * m * (0.3 + 0.7 * Math.random()) : r - 1.1 * m; }
    s[i] = 0.8; a.set([cx + rad * Math.cos(p), 0, rad * Math.sin(p)], i * 3);
  }
  return [a, s];
}
function arches() {
  // Arch laid flat as its two elevations: a round ring and a pointed one of the same span, standing on one ground line
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), thick = 0.82 + 0.18 * Math.random(); let x, y;
    if (u < 0.12) { x = -0.98 + 1.96 * Math.random(); y = 0; }
    else if (u < 0.5) { const p = Math.random() * Math.PI; x = -0.5 + 0.4 * thick * Math.cos(p); y = 0.4 * thick * Math.sin(p); }
    else { const side = Math.random() < 0.5 ? -1 : 1, r = 0.8 * thick, p = Math.random() * Math.acos(0.4 / r); x = 0.5 + side * (r * Math.cos(p) - 0.4); y = r * Math.sin(p); }
    s[i] = 0.75; a.set([x, 0, -(y - 0.3)], i * 3);
  }
  return [a, s];
}
function clock() {
  // the Regulator laid flat: a dial with its twelve marks and two hands, and the pendulum hanging under it, swung a little aside
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(); let x, y;
    if (u < 0.4) { const p = Math.random() * 2 * Math.PI; x = 0.42 * Math.cos(p); y = 0.45 + 0.42 * Math.sin(p); }
    else if (u < 0.55) { const k = Math.floor(Math.random() * 12) * Math.PI / 6, r = 0.34 + Math.random() * 0.08; x = r * Math.sin(k); y = 0.45 + r * Math.cos(k); }
    else if (u < 0.68) { const t = Math.random(), long = Math.random() < 0.6; x = (long ? 0.2 : -0.14) * t; y = 0.45 + (long ? 0.26 : 0.14) * t; }
    else if (u < 0.82) { const t = Math.random(); x = 0.12 * t; y = 0.03 - 0.72 * t; }
    else { const r = 0.11 * Math.sqrt(Math.random()), p = Math.random() * 2 * Math.PI; x = 0.12 + r * Math.cos(p); y = -0.69 + r * Math.sin(p); }
    s[i] = u < 0.82 ? 0.9 : 0.5; a.set([x, 0, -y + 0.1], i * 3);
  }
  return [a, s];
}
function scales() {
  // the Slide Rule laid flat: two matching scales of two decades, their marks crowding as the figures rise, the upper one slid along by the length of 2
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), at = [];
  for (let d = 0; d < 2; d++) for (let m = 1; m < 10; m++) at.push([d + Math.log10(m), m === 1 ? 0.2 : 0.12]); at.push([2, 0.2]);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), top = Math.random() < 0.5, shift = top ? Math.log10(2) : 0, X = p => -0.95 + (p + shift) * 0.83; let x, y;
    if (u < 0.3) { x = X(Math.random() * 2); y = top ? (Math.random() < 0.5 ? 0 : 0.34) : (Math.random() < 0.5 ? 0 : -0.34); }
    else { const [p, h] = at[Math.floor(Math.random() * at.length)]; x = X(p); y = (top ? 1 : -1) * Math.random() * h; }
    if (x > 0.97) { i--; continue; }
    s[i] = 0.85; a.set([x, 0, -y], i * 3);
  }
  return [a, s];
}
function snake() {
  // Wave laid flat as it is seen from above, a few seconds in: the row's middle line and fifteen bobs standing off it in a travelling wave
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), k = Math.floor(Math.random() * 15), x = -0.9 + 1.8 * (k + 0.5) / 15, len = 1 - k * 0.027, off = 0.62 * len * Math.sin(0.35 * Math.cos(2 * Math.PI * 6.3 * (51 + k) / 60)) / 0.343;
    if (u < 0.2) { s[i] = 0.9; a.set([-0.95 + 1.9 * Math.random(), 0, 0], i * 3); }
    else if (u < 0.45) { s[i] = 0.9; a.set([x, 0, -off * Math.random()], i * 3); }
    else { const r = 0.045 * Math.sqrt(Math.random()), p = Math.random() * 2 * Math.PI; s[i] = 0.5; a.set([x + r * Math.cos(p), 0, -off + r * Math.sin(p)], i * 3); }
  }
  return [a, s];
}
function engine() {
  // the Trebuchet laid flat as its side view: trestle, arm and weight at one end of the field, and the shot's arc over to the butt
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  const run = [[-0.95, -0.6, 0.95, -0.6], [-0.82, -0.6, -0.7, -0.25], [-0.58, -0.6, -0.7, -0.25], [-0.62, -0.38, -0.95, 0.12], [-0.69, -0.52, -0.55, -0.52], [-0.55, -0.52, -0.55, -0.38], [-0.69, -0.38, -0.55, -0.38], [-0.69, -0.52, -0.69, -0.38], [0.66, -0.6, 0.66, -0.48], [0.78, -0.6, 0.78, -0.48], [0.66, -0.48, 0.78, -0.48]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let x, y;
    if (u < 0.5) { const [x0, y0, x1, y1] = run[Math.floor(Math.random() * run.length)]; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t; }
    else { const k = Math.floor(t * 14) / 14 + Math.random() * 0.04; x = -0.9 + 1.62 * k; y = 0.15 + 1.62 * k * 1.9 - 1.62 * 1.62 * k * k * 1.42; }
    s[i] = u < 0.5 ? 0.9 : 0.7; a.set([x, 0, -y], i * 3);
  }
  return [a, s];
}
function facet() {
  // Geodesic laid flat: one triangular face cut four ways a side into sixteen, as it is before it is pushed out
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), n = 4, A = [0, 0.95], B = [-0.9, -0.6], C = [0.9, -0.6], at = (i, j) => [(A[0] * (n - i - j) + B[0] * i + C[0] * j) / n, (A[1] * (n - i - j) + B[1] * i + C[1] * j) / n], run = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) run.push([at(i, j), at(i + 1, j)], [at(i + 1, j), at(i, j + 1)], [at(i, j + 1), at(i, j)]);
  for (let i = 0; i < COUNT; i++) { const [p, q] = run[Math.floor(Math.random() * run.length)], t = Math.random(); s[i] = 0.85; a.set([p[0] + (q[0] - p[0]) * t, 0, -(p[1] + (q[1] - p[1]) * t)], i * 3); }
  return [a, s];
}
function locks() {
  // the Staircase laid flat as its side view: the bed climbing two steps, three gates, and water standing at four levels
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  const run = [[-0.95, -0.6, -0.3, -0.6], [-0.3, -0.6, 0.3, -0.6], [0.3, -0.6, 0.3, -0.15], [0.3, -0.15, 0.9, -0.15], [0.9, -0.15, 0.9, 0.3], [0.9, 0.3, 1.2, 0.3], [-0.3, -0.6, -0.3, 0.25], [0.3, -0.15, 0.3, 0.7], [0.9, 0.3, 0.9, 0.7]];
  const pool = [[-0.95, -0.3, -0.6, -0.38], [-0.3, 0.3, -0.6, -0.38], [0.3, 0.9, -0.15, 0.52], [0.9, 1.2, 0.3, 0.52]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(); let x, y;
    if (u < 0.45) { const [x0, y0, x1, y1] = run[Math.floor(Math.random() * run.length)], t = Math.random(); x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t; }
    else { const [x0, x1, y0, y1] = pool[Math.floor(Math.random() * 4)]; x = x0 + (x1 - x0) * Math.random(); y = y0 + (y1 - y0) * Math.random(); }
    s[i] = u < 0.45 ? 0.9 : 0.45; a.set([(x - 0.12) * 0.85, 0, -y], i * 3);
  }
  return [a, s];
}
function braid() {
  // Changes laid flat: six ropes through the twelve rows of plain hunt, crossing where the bells swap, straight again at the end
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), rows = [[0, 1, 2, 3, 4, 5]];
  for (let k = 0; k < 12; k++) { const r = rows[k].slice(); for (let p = k % 2; p < 5; p += 2) [r[p], r[p + 1]] = [r[p + 1], r[p]]; rows.push(r); }
  for (let i = 0; i < COUNT; i++) {
    const bell = Math.floor(Math.random() * 6), t = Math.random() * 12, k = Math.floor(t), f = t - k, x0 = rows[k].indexOf(bell), x1 = rows[k + 1].indexOf(bell);
    s[i] = 0.8; a.set([((x0 + (x1 - x0) * f) / 5 - 0.5) * 1.5, 0, (t / 12 - 0.5) * 1.8], i * 3);
  }
  return [a, s];
}
function aloft() {
  // the Balloon laid flat as a side view: the envelope, its ropes and basket, and three arrows of wind at three heights beside it
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  const run = [[-0.16, -0.28, -0.07, -0.62], [0.16, -0.28, 0.07, -0.62], [-0.07, -0.62, 0.07, -0.62], [-0.07, -0.78, 0.07, -0.78], [-0.07, -0.62, -0.07, -0.78], [0.07, -0.62, 0.07, -0.78],
    [0.5, 0.55, 0.9, 0.55], [0.9, 0.55, 0.8, 0.63], [0.9, 0.55, 0.8, 0.47], [0.9, 0.1, 0.5, 0.1], [0.5, 0.1, 0.6, 0.18], [0.5, 0.1, 0.6, 0.02], [0.5, -0.35, 0.8, -0.35], [0.8, -0.35, 0.7, -0.27], [0.8, -0.35, 0.7, -0.43], [-0.9, -0.9, 0.9, -0.9]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(); let x, y;
    if (u < 0.55) { const r = 0.42 * Math.sqrt(Math.random()), p = Math.random() * 2 * Math.PI; x = r * Math.cos(p); y = 0.15 + r * 1.1 * Math.sin(p); }
    else { const [x0, y0, x1, y1] = run[Math.floor(Math.random() * run.length)], t = Math.random(); x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t; }
    s[i] = u < 0.55 ? 0.5 : 0.9; a.set([x - 0.15, 0, -y], i * 3);
  }
  return [a, s];
}
function turned() {
  // the Lathe's vase laid flat: sand inside the profile the pattern asks for, between two centres
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), f = u => 0.15 + 0.17 * Math.exp(-(((u - 0.3) / 0.17) ** 2)) + 0.07 * Math.exp(-(((u - 0.86) / 0.05) ** 2));
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), edge = Math.random() < 0.35, y = (edge ? (Math.random() < 0.5 ? 1 : -1) : Math.random() * 2 - 1) * f(u) * 1.5;
    s[i] = edge ? 0.9 : 0.5; a.set([(u - 0.5) * 1.8, 0, y], i * 3);
  }
  return [a, s];
}
function cloth() {
  // the Loom's houndstooth laid flat: sand only where a dark thread shows (four dark, four light, both ways, in a 2/2 twill)
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), H = [1, 1, 1, 1, 0, 0, 0, 0], N = 24;
  for (let i = 0; i < COUNT; i++) {
    let x, y, c, r; do { x = Math.random() * N; y = Math.random() * N; c = Math.floor(x); r = Math.floor(y); } while (!(((c - r + 1) % 4 + 4) % 4 < 2 ? H[c % 8] : H[r % 8]));
    s[i] = 0.6; a.set([(x / N - 0.5) * 1.8, 0, (y / N - 0.5) * 1.8], i * 3);
  }
  return [a, s];
}
function quay() {
  // the Quay Crane laid flat as its side view: the beam on two legs, the rope and a box, the quay and the ship's hull with two boxes in it
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  const run = [[-0.9, 0.5, 0.9, 0.5], [-0.75, 0.5, -0.75, -0.45], [-0.3, 0.5, -0.3, -0.45], [-0.95, -0.45, -0.1, -0.45], [-0.1, -0.45, -0.1, -0.7], [0.55, 0.5, 0.55, 0.05], [0.05, -0.25, 0.15, -0.6], [0.15, -0.6, 0.8, -0.6], [0.8, -0.6, 0.9, -0.25]];
  const box = [[0.55, -0.05], [0.55, -0.5], [0.55, -0.3]];
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let x, y;
    if (u < 0.6) { const [x0, y0, x1, y1] = run[Math.floor(Math.random() * run.length)]; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t; }
    else { const [bx, by] = box[Math.floor(Math.random() * 3)]; x = bx + (Math.random() - 0.5) * 0.2; y = by + (Math.random() - 0.5) * 0.19; }
    s[i] = u < 0.6 ? 0.9 : 0.5; a.set([x, 0, -y], i * 3);
  }
  return [a, s];
}
function sixfold() {
  // the Mirrors sheet laid flat: a rim, and one petal stroke seen twelve times in six mirrors
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let x, z;
    if (u < 0.25) { const c = t * 6.2832; x = Math.cos(c) * 0.92; z = Math.sin(c) * 0.92; }
    else { const r = 0.12 + t * 0.7, c0 = 0.26 * Math.sin(t * 3.1416) * (0.4 + 0.6 * t), k = Math.floor(Math.random() * 6), c = k * 1.0472 + (Math.random() < 0.5 ? c0 : -c0); x = Math.cos(c) * r; z = Math.sin(c) * r; }
    s[i] = 0.75; a.set([x, 0, z], i * 3);
  }
  return [a, s];
}
function fan() {
  // the Signal Box's diagram laid flat: one line in, three sets of points, four sidings with their buffer stops
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), run = [[-0.9, 0, -0.45, 0]];
  for (const u of [1, -1]) { run.push([-0.45, 0, -0.1, u * 0.3]); for (const v of [1, -1]) { const z = u * 0.3 + v * 0.15; run.push([-0.1, u * 0.3, 0.22, z], [0.22, z, 0.9, z], [0.9, z - 0.05, 0.9, z + 0.05]); } }
  for (let i = 0; i < COUNT; i++) { const [x0, z0, x1, z1] = run[Math.floor(Math.random() * run.length)], t = Math.random(); s[i] = 1.1; a.set([x0 + (x1 - x0) * t + (Math.random() - 0.5) * 0.012, 0, z0 + (z1 - z0) * t + (Math.random() - 0.5) * 0.012], i * 3); }
  return [a, s];
}
function modes() {
  // the Monochord laid flat: the string drawn aside at a fifth of its length, and its first five modes beneath it
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random() * 1.8 - 0.9, x = (u + 0.9) / 1.8, k = Math.floor(Math.random() * 7); let z;
    if (k < 2) z = -0.72 - 0.2 * (x < 0.2 ? x / 0.2 : (1 - x) / 0.8);
    else { const n = k - 1; z = -0.38 + n * 0.25 - Math.sin(n * Math.PI * x) * Math.sin(n * Math.PI * 0.2) / (n * n) * 0.2; }
    s[i] = 0.6; a.set([u, 0, z], i * 3);
  }
  return [a, s];
}
function yard() {
  // the Hump Yard's profile laid flat on the plate: the hump, its slope, the level yard, three wagons at the buffer and one rolling
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), h = x => x < -0.55 ? 0.5 : x > -0.15 ? 0 : 0.5 * (-0.15 - x) / 0.4;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let x, y;
    if (u < 0.4) { x = t * 1.9 - 0.95; y = h(x) + (Math.random() - 0.5) * 0.015; }
    else { const k = Math.floor(Math.random() * 4), x0 = k < 3 ? 0.4 + k * 0.18 : -0.4; x = x0 + t * 0.15; y = h(x0 + 0.075) + 0.03 + Math.random() * 0.13; }
    s[i] = u < 0.4 ? 0.8 : 0.5; a.set([x, 0, 0.3 - y * 1.3], i * 3);
  }
  return [a, s];
}
function stool() {
  // the Stool standing on the plate: an eight-sided seat, four splayed legs and the stretchers between them
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), H = 0.95, R = 0.42, top = 0.3, foot = 0.5, rung = 0.33;
  const leg = k => { const c = (k + 0.5) / 4 * 6.2832; return [Math.cos(c), Math.sin(c)]; };
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let p;
    if (u < 0.3) { const k = Math.floor(Math.random() * 8), c0 = (k + 0.5) / 8 * 6.2832, c1 = (k + 1.5) / 8 * 6.2832, edge = Math.random() < 0.7; const x = Math.cos(c0) + (Math.cos(c1) - Math.cos(c0)) * t, z = Math.sin(c0) + (Math.sin(c1) - Math.sin(c0)) * t, r = edge ? R : R * Math.sqrt(Math.random()); p = [x * r, H + (Math.random() < 0.5 ? 0 : 0.06), z * r]; }
    else if (u < 0.78) { const [x, z] = leg(Math.floor(Math.random() * 4)), r = foot + (top - foot) * t; p = [x * r, t * H, z * r]; }
    else { const k = Math.floor(Math.random() * 4), [x0, z0] = leg(k), [x1, z1] = leg(k + 1), r = foot + (top - foot) * rung; p = [(x0 + (x1 - x0) * t) * r, rung * H, (z0 + (z1 - z0) * t) * r]; }
    s[i] = u < 0.3 ? 0.5 : 0.95; a.set(p, i * 3);      // the thin members get the larger grains, or they vanish beside the seat
  }
  return [a, s];
}
function river() {
  // the Ferry's reach from above: two banks, flow marks longest in midstream, and the track of a boat carried down as it crosses
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random(); let p;
    if (u < 0.3) p = [t * 1.9 - 0.95, 0, u < 0.15 ? 0.62 : -0.62];
    else if (u < 0.75) { const z = Math.random() * 1.1 - 0.55, k = Math.floor(Math.random() * 9), len = 0.05 + 0.16 * (1 - (z / 0.62) ** 2); p = [((k * 0.37 + z * 3.1) % 1.8 + 1.8) % 1.8 - 0.9 + t * len, 0, Math.round(z * 9) / 9]; }
    else { const z = t * 1.24 - 0.62; p = [-0.5 + (z + 0.62) * 0.45 + 0.42 * (z / 0.62 - (z / 0.62) ** 3 / 3 + 2 / 3) * 0.6, 0.02, -z]; }
    s[i] = 0.5; a.set(p, i * 3);
  }
  return [a, s];
}
function turntable() {
  // the Zoetrope: a rim, twelve balls at twelve heights of one bounce, and thirteen pegs
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), t = Math.random() * 6.2832; let p;
    if (u < 0.22) p = [Math.cos(t) * 0.95, 0, Math.sin(t) * 0.95];
    else if (u < 0.86) { const k = Math.floor(Math.random() * 12), q = k / 12, c = k / 12 * 6.2832, v = Math.acos(2 * Math.random() - 1), r = 0.11; p = [Math.cos(c) * 0.62 + r * Math.sin(v) * Math.cos(t), 0.11 + 4 * q * (1 - q) * 0.55 + r * Math.cos(v), Math.sin(c) * 0.62 + r * Math.sin(v) * Math.sin(t)]; }
    else { const k = Math.floor(Math.random() * 13), c = k / 13 * 6.2832; p = [Math.cos(c) * 0.86, Math.random() * 0.16, Math.sin(c) * 0.86]; }
    s[i] = 0.5; a.set(p, i * 3);
  }
  return [a, s];
}
function ripples() {
  // the Ripple Tank from above: sand lies on the crests of two sets of rings and stays off the quiet lines between them
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), k = 6.2832 / 0.21;
  for (let i = 0; i < COUNT; i++) {
    let x, z; do { x = Math.random() * 2 - 1; z = Math.random() * 2 - 1; } while (Math.cos(k * Math.hypot(x - 0.32, z)) + Math.cos(k * Math.hypot(x + 0.32, z)) < 0.9);
    s[i] = 0.55; a.set([x * 0.95, 0, z * 0.95], i * 3);
  }
  return [a, s];
}
function pendulums() {
  // the Harmonograph's figure, lying on the plate: three beats to four, a hair off true, winding inward as the swing dies
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) { const u = Math.random(), t = u * 13 * 6.2832, k = Math.exp(-3.2 * u) * 0.9; s[i] = 0.55; a.set([Math.cos(3 * t) * k, 0, Math.sin(4 * 1.004 * t) * k], i * 3); }
  return [a, s];
}
function sheet() {
  // Drape's cloth: grains strung along the warp and weft of a sheet hung from a rail, with one strip cut loose on the plate
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), step = 0.1, top = 0.95, bottom = 0.2;
  const billow = (x, y) => Math.sin(x * 5 + y * 2) * 0.13 * (top - y) / (top - bottom);       // pinned flat at the rail, fuller toward the hem
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random();
    if (u < 0.06) { s[i] = 1; a.set([rnd(-0.9, 0.9), top + 0.02, 0], i * 3); continue; }                                  // the rail
    if (u < 0.2) { const x = rnd(-0.75, -0.15), z = Math.round(rnd(0.45, 0.8) / 0.07) * 0.07; s[i] = 0.6; a.set(Math.random() < 0.5 ? [x, 0, z] : [Math.round(x / 0.07) * 0.07, 0, rnd(0.45, 0.8)], i * 3); continue; }   // the offcut, flat on the plate
    let x = rnd(-0.8, 0.8), y = rnd(bottom, top);
    if (Math.random() < 0.5) x = Math.round(x / step) * step; else y = top - Math.round((top - y) / step) * step;
    if (x > 0.15 && x < 0.7 && y < 0.55) { i--; continue; }                                                              // where the strip was cut away
    s[i] = 0.7; a.set([x, y, billow(x, y)], i * 3);
  }
  return [a, s];
}
function marbled() {
  // the marbling tray's own maths: pour drops, comb up and down, and keep the grains that land in ink
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT), drops = [], combs = [];
  for (let i = 0; i < 16; i++) drops.push([rnd(-0.9, 0.9), rnd(-0.9, 0.9), rnd(0.12, 0.3)]);
  for (let i = 0; i < 5; i++) combs.push([-0.8 + i * 0.4, i % 2 ? 1 : -1]);
  const inked = (x, z) => {
    for (let i = combs.length - 1; i >= 0; i--) z -= combs[i][1] * 0.55 * 0.07 / (Math.abs(x - combs[i][0]) + 0.07);       // undo each comb stroke
    for (let i = drops.length - 1; i >= 0; i--) {                                                                    // then each drop, newest first
      const [cx, cz, r] = drops[i], dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz);
      if (l < r) return i % 2 ? 0.55 : 1;                                   // alternate drops are a lighter ink: smaller grains
      const k = Math.sqrt(l * l - r * r) / l; x = cx + dx * k; z = cz + dz * k;
    }
    return 0;
  };
  for (let i = 0; i < COUNT;) {
    const x = rnd(-1, 1), z = rnd(-1, 1), ink = inked(x, z);
    if (!ink) continue;
    s[i] = ink; a.set([x, rnd(0, 0.012), z], i++ * 3);
  }
  return [a, s];
}
function knot() {
  // a (2,3) torus knot sampled continuously along its length, so no mesh rows show through
  const a = new Float32Array(COUNT * 3), s = new Float32Array(COUNT).fill(0.8), R = 0.52, T = 0.17;
  const at = u => { const c = Math.cos(1.5 * u), k = R * (2 + c) * 0.5; return new THREE.Vector3(k * Math.cos(u), R * Math.sin(1.5 * u) * 0.5 + 0.62, k * Math.sin(u)); };
  const d = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random() * Math.PI * 4, p = at(u);
    d.copy(at(u + 0.001)).sub(p).normalize();
    o.randomDirection(); o.addScaledVector(d, -o.dot(d)).normalize();                   // a point on the tube wall around p
    a.set([p.x + o.x * T, p.y + o.y * T, p.z + o.z * T], i * 3);
  }
  return [a, s];
}

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30);
camera.position.set(0, 2.75, 3.15);
camera.lookAt(0, 0.12, 0);
const hall = new THREE.Group();
scene.add(hall);

const NSEC = document.querySelectorAll('.sec').length;                  // one ink per wall of the page
const ink = { uInk: { value: Array.from({ length: NSEC }, () => new THREE.Vector3()) }, uEdge: { value: new Array(NSEC).fill(0) } };
const INK_GLSL = `
  uniform vec3 uInk[${NSEC}]; uniform float uEdge[${NSEC}];
  vec3 inkHere() { vec3 k = uInk[0]; for (int i = 1; i < ${NSEC}; i++) if (gl_FragCoord.y < uEdge[i]) k = uInk[i]; return k; }`;   // grains take the ink of the panel behind them

const figs = [chladni(1, 4), chladni(3, 5), city(), island(), keys(), flockShape(), towers(), orrery(), sundial(), marbled(), maze(), table(), sheet(), strider(), ripples(), pendulums(), turntable(), river(), modes(), stool(), yard(), fan(), sixfold(), quay(), cloth(), turned(), aloft(), braid(), locks(), facet(), engine(), snake(), scales(), clock(), arches(), wheels(), lights(), frame5(), signaller(), fortnight(), copied(), heap(), blocks(), sighted(), sorts(), pencils(), trefoil(), ellipse(), buoyed(), twisted(), hypercube(), weighed(), wired(), cylinder(), tapped(), partials(), banded(), caustic(), seeded(), ways(), forked(), matches(), sifted(), stacked(), cutting(), gliding(), parished(), ringed(), folded(), doored(), gathered(), trussed(), riffled(), strewn(), cammed(), monthed(), queened(), beaten(), receding(), leaping(), switchback(), golf(), tramway(), skiing(), biplanes(), frames(), tower(), knot(), rings()];
// Every figure's grains live in one float texture: a block of rows per figure, one texel per grain (xyz position, w size).
// The shader looks a grain up by its index, so a new figure costs no vertex attribute (the old one-attribute-per-figure plate stopped linking at fifteen).
// ponytail: one texture, a block of rows a figure. At 256 wide it ran past the 16384-row limit at the fifty-ninth figure; at 1024 it holds about 230. Past that, or if memory matters (16 bytes a grain a figure), load only the figures near the scroll.
const TW = 1024, ROWS = Math.ceil(COUNT / TW), texels = new Float32Array(TW * ROWS * figs.length * 4);
figs.forEach(([p, s], f) => { for (let i = 0, o = f * ROWS * TW * 4; i < COUNT; i++, o += 4) { texels[o] = p[i * 3]; texels[o + 1] = p[i * 3 + 1]; texels[o + 2] = p[i * 3 + 2]; texels[o + 3] = s[i]; } });
const figTex = new THREE.DataTexture(texels, TW, ROWS * figs.length, THREE.RGBAFormat, THREE.FloatType); figTex.needsUpdate = true;
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));          // only there to give the draw its count
geo.setAttribute('rnd', new THREE.BufferAttribute(Float32Array.from({ length: COUNT * 4 }, Math.random), 4));
const uni = { uT: { value: 0 }, uTime: { value: 0 }, uPulse: { value: 0 }, uSize: { value: 10 }, uCalm: { value: reduce ? 0 : 1 }, uPtr: { value: new THREE.Vector3(9, 0, 9) }, uFigs: { value: figTex }, ...ink };
const grains = new THREE.Points(geo, new THREE.ShaderMaterial({
  uniforms: uni, alphaToCoverage: true,
  vertexShader: `
    attribute vec4 rnd; uniform sampler2D uFigs;
    uniform float uT, uTime, uPulse, uSize, uCalm; uniform vec3 uPtr;
    vec4 fig(float i) { return texelFetch(uFigs, ivec2(gl_VertexID % ${TW}, int(i) * ${ROWS} + gl_VertexID / ${TW}), 0); }       // this grain in figure i
    void main() {
      float i = floor(min(uT, ${(figs.length - 1.001).toFixed(3)})), f = uT - i;
      float e = clamp((f - rnd.x * .45) / .55, 0., 1.); e = e * e * (3. - 2. * e);     // every grain leaves at its own moment
      vec4 a = fig(i), b = fig(i + 1.); vec3 p = mix(a.xyz, b.xyz, e);
      float lift = sin(3.14159 * e) * uCalm, shake = (lift * .9 + uPulse) * uCalm;
      p.xz += vec2(sin(uTime * 17. + rnd.z * 40.), cos(uTime * 13. + rnd.w * 40.)) * shake * .03;
      p.y += abs(sin(uTime * 23. + rnd.x * 60.)) * shake * .06 + lift * rnd.y * .22;
      vec3 d = p - uPtr; d.y *= .3;
      p.xz += normalize(d.xz + 1e-5) * .2 * exp(-dot(d, d) * 16.);                      // a finger pushes the sand aside
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      gl_PointSize = uSize * mix(a.w, b.w, e) * (.85 + rnd.y * .3) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: INK_GLSL + `
    void main() {
      float r = length(gl_PointCoord - .5);
      if (r > .5) discard;
      gl_FragColor = vec4(inkHere(), smoothstep(.5, .38, r));
    }`,
}));
grains.frustumCulled = false;
const sq = r => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => new THREE.Vector2(x, y));
const frameShape = new THREE.Shape(sq(1.06)); frameShape.holes.push(new THREE.Path(sq(1.045).reverse()));
const edge = new THREE.Mesh(
  new THREE.ShapeGeometry(frameShape).rotateX(-Math.PI / 2),
  new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: ink, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: INK_GLSL + 'void main(){gl_FragColor=vec4(inkHere(),1.);}' }));
hall.add(grains, edge);

// ---------- layout: read colours and section edges from the page ----------
const secs = [...document.querySelectorAll('.sec')];
const stops = [document.getElementById('top'), ...document.querySelectorAll('[data-stop]')];
const FIG_TOP = [0, 0, 0.95, 0.5, 0.08, 0.95, 0.72, 0.85, 0.32, 0.02, 0.1, 0.1, 1, 1, 0.02, 0.02, 0.8, 0.05, 0.02, 1.05, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.84, 0.02, 0.02, 0.27, 0.85, 0.9, 1.2, 1.05, 0];      // how tall each figure stands above the plate, so the fit leaves room for it
function cssRgb(el, prop) {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(el).getPropertyValue(prop); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}
let dpr = 1, anchors = [], baseSize = 10, fits = [];
const probe = camera.clone(), corner = new THREE.Vector3();
// Where the plate may go at a stop: the part of the viewport its placard leaves free.
function bandFor(i) {
  const W = innerWidth, H = innerHeight, pad = Math.max(16, W * 0.03);
  const panel = i === 0 ? document.querySelector('.intro') : stops[i].matches('.panel') ? stops[i] : stops[i].querySelector('.panel');
  const r = panel.getBoundingClientRect();
  if (small.matches) return i === 0 ? { x0: 8, x1: W - 8, y0: Math.min(r.bottom + scrollY + 12, H * 0.72), y1: H - 10 } : { x0: 8, x1: W - 8, y0: 58, y1: H * 0.39 - 10 };
  const left = (r.left + r.right) / 2 > W / 2;                      // placard on the right, so the plate takes the left
  return { x0: left ? pad : r.right + pad, x1: left ? r.left - pad : W - pad, y0: 92, y1: H - pad };
}
// Scale and place the plate (and the figure standing on it) so its projected outline sits inside that band.
function fitFor(i) {
  const b = bandFor(i), rot = i * 0.42, c = Math.cos(rot), s0 = Math.sin(rot);
  const box = s => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const y of [0, FIG_TOP[i]]) for (const [x, z] of [[-1.06, -1.06], [1.06, -1.06], [1.06, 1.06], [-1.06, 1.06]]) {
      corner.set((x * c + z * s0) * s, y * s, (-x * s0 + z * c) * s).project(probe);
      const px = (corner.x + 1) / 2 * innerWidth, py = (1 - corner.y) / 2 * innerHeight;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  let s = 1, o = box(1);
  for (let n = 0; n < 3; n++) { s = Math.min(1, s * Math.min((b.x1 - b.x0) / o.w, (b.y1 - b.y0) / o.h)); o = box(s); }
  return { s, ox: (b.x0 + b.x1) / 2 - o.cx, oy: (b.y0 + b.y1) / 2 - o.cy, cx: (b.x0 + b.x1) / 2 };
}
function layout() {
  dpr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < innerHeight ? 58 : 38; camera.updateProjectionMatrix();
  baseSize = uni.uSize.value = innerHeight * dpr * 0.0125;
  secs.forEach((s, i) => ink.uInk.value[i].set(...cssRgb(s, '--i')));
  // on phones a wall's figure should have settled when its window above the placard comes into view, not at the wall's middle
  anchors = stops.map((el, i) => i === 0 ? innerHeight / 2 : el.getBoundingClientRect().top + scrollY + (small.matches && i > 1 ? Math.min(el.offsetHeight / 2, innerHeight * 0.3) : el.offsetHeight / 2));
  probe.copy(camera); probe.clearViewOffset(); probe.updateProjectionMatrix(); probe.updateMatrixWorld();
  fits = stops.map((_, i) => fitFor(i));
}
addEventListener('resize', layout); layout();
document.fonts?.ready.then(layout);
addEventListener('load', layout);

function target() {
  const y = scrollY + innerHeight / 2;
  for (let i = 0; i < anchors.length - 1; i++) if (y < anchors[i + 1]) return i + Math.max(0, (y - anchors[i]) / (anchors[i + 1] - anchors[i]));
  return anchors.length - 1;
}

// ---------- touch ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), want = new THREE.Vector3(9, 0, 9);
addEventListener('pointermove', e => {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(floor, hit)) want.copy(hall.worldToLocal(hit));
});
document.documentElement.addEventListener('pointerleave', () => want.set(9, 0, 9));
addEventListener('pointerup', e => { if (e.pointerType === 'touch') want.set(9, 0, 9); });        // a lifted finger stops pushing the sand
let actx;
addEventListener('click', e => {                      // click, not pointerdown: a swipe to scroll must not ring the plate
  if (e.target.closest('a, button, summary')) return;
  uni.uPulse.value = 1;
  actx ??= new AudioContext(); actx.resume();                      // ring the plate at the current figure's note
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
  o.frequency.value = NOTES[Math.round(uni.uT.value)];
  g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.4);
});

// the exhibits menu closes when a link in it is followed, on Escape, and on a click anywhere else
const menu = document.querySelector('.menu');
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
addEventListener('click', e => { if (!e.target.closest('.menu')) menu.open = false; });

// ---------- loop ----------
const readout = document.getElementById('readout');
const navLinks = document.querySelector('.nav > ul');
const at = new URLSearchParams(location.search).get('at');      // ?at=0..1 or ?at=<section id> opens the page part-way down, for captures
if (at) {
  document.documentElement.style.scrollBehavior = 'auto';
  const el = document.getElementById(at);
  if (el) el.scrollIntoView({ block: el.offsetHeight > innerHeight ? 'start' : 'center' });
  else scrollTo(0, at * (document.documentElement.scrollHeight - innerHeight));
}
let last = performance.now(), shown = -1, first = true, readoutSec = null;
const now3 = { s: 1, ox: 0, oy: 0, cx: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  const goal = target(), k = reduce || first ? 1 : 1 - Math.exp(-dt * 3.2);
  if (first && !(first = false) && !at) uni.uT.value = Math.round(goal);     // arriving at an anchor shows a settled figure              // the figure follows the scroll with some weight
  uni.uT.value += (goal - uni.uT.value) * k;
  uni.uTime.value += dt;
  uni.uPulse.value *= Math.exp(-dt * 2.6);
  uni.uPtr.value.lerp(want, 1 - Math.exp(-dt * 9));
  const t = uni.uT.value, i = Math.min(fits.length - 2, Math.floor(t)), f = t - i, e = f * f * (3 - 2 * f), A = fits[i], B = fits[i + 1];
  for (const key in now3) now3[key] = A[key] + (B[key] - A[key]) * e;          // the plate glides from one wall's free space to the next
  camera.setViewOffset(innerWidth, innerHeight, -now3.ox, -now3.oy, innerWidth, innerHeight);
  hall.scale.setScalar(now3.s);
  uni.uSize.value = baseSize * Math.pow(now3.s, 0.8);
  if (!small.matches) readout.style.left = now3.cx + 'px';                     // the readout rides above the plate, clear of the placard
  { const links = navLinks.getBoundingClientRect(); readout.style.top = !small.matches && now3.cx + readout.offsetWidth / 2 > links.left - 12 ? links.bottom + 12 + 'px' : ''; }      // and steps down under the links when the plate stands beneath them
  hall.rotation.y = t * 0.42 + (reduce ? 0 : Math.sin(uni.uTime.value * 0.15) * 0.06);
  secs.forEach((s, n) => ink.uEdge.value[n] = (innerHeight - s.getBoundingClientRect().top) * dpr);
  const ry = readout.getBoundingClientRect().top + 16, under = secs.findLast(s => s.getBoundingClientRect().top <= ry) || secs[0];
  if (under !== readoutSec) { readoutSec = under; readout.style.setProperty('--g', getComputedStyle(under).getPropertyValue('--g')); readout.style.setProperty('--i', getComputedStyle(under).getPropertyValue('--i')); }
  const fig = Math.round(t);
  if (fig !== shown) readout.textContent = FIGURES[shown = fig];
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(Math.abs(chladniValue(1, 4, 0.3, 0.3)) < 1e-9, 'diagonal is a nodal line');
  console.assert(Math.abs(chladniValue(1, 4, -1, -1)) < 1e-9 && Math.abs(chladniValue(1, 4, 0.2, -0.7)) > 0.07, 'off-line points move');
  const p = figs[0][0]; let worst = 0, strays = 0;
  for (let i = 0; i < COUNT; i++) { const v = Math.abs(chladniValue(1, 4, p[i * 3], p[i * 3 + 2])); v > 0.07 ? strays++ : worst = Math.max(worst, v); }
  console.assert(strays / COUNT < 0.05, 'nearly all grains rest on nodal lines', strays);
  console.assert([figs, FIGURES, NOTES, FIG_TOP].every(l => l.length === anchors.length) && anchors.every((a, i) => !i || a > anchors[i - 1]), 'the stops are in page order, and each has a figure, a name, a note and a height', anchors);
  console.log('HUB SELFTEST DONE');
}
