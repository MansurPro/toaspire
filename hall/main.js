// The hall, on foot: a yard with terraces of open-fronted pavilions rising around it, one project framed in each.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the yard and its pavilions: ground and ink are CSS tokens, so walls and page chrome always agree ----------
const YARD = { name: 'The yard', g: '--yellow', i: '--ink' };
export const PAVILIONS = [
  { name: 'Neon District', g: '--cobalt', i: '--cream', href: '../neon-district/', img: 'neon-district-speed', verb: 'Play' },
  { name: 'Thermal', g: '--cream', i: '--cobalt', href: '../thermal/', img: 'thermal-ring', verb: 'Play' },
  { name: 'Tracer 65', g: '--tomato', i: '--ink', href: '../tracer-65/', img: 'tracer-cover', verb: 'Open' },
  { name: 'Murmuration', g: '--ink', i: '--tomato', href: '../murmuration/', img: 'murmuration', verb: 'Open' },
  { name: 'Sixteen Storeys', g: '--cobalt', i: '--cream', href: '../skyline/', img: 'sixteen-storeys', verb: 'Open' },
  { name: 'Orrery', g: '--ink', i: '--yellow', href: '../orrery/', img: 'orrery', verb: 'Open', ar: 1450 / 693 },
  { name: 'Sundial', g: '--yellow', i: '--ink', href: '../sundial/', img: 'sundial', verb: 'Open', ar: 1450 / 693 },
  { name: 'Marbling', g: '--cream', i: '--cobalt', href: '../marbling/', img: 'marbling', verb: 'Open' },
  { name: 'Tilt', g: '--tomato', i: '--ink', href: '../tilt/', img: 'tilt', verb: 'Play', ar: 1450 / 693 },
  { name: 'Pinball', g: '--cobalt', i: '--cream', href: '../pinball/', img: 'pinball', verb: 'Play', ar: 1450 / 693 },
  { name: 'Drape', g: '--ink', i: '--cream', href: '../drape/', img: 'drape', verb: 'Open' },
  { name: 'Strider', g: '--cream', i: '--cobalt', href: '../strider/', img: 'strider', verb: 'Open', ar: 1450 / 693 },
  { name: 'Ripple Tank', g: '--yellow', i: '--ink', href: '../ripple/', img: 'ripple', verb: 'Open', ar: 1450 / 693 },
  { name: 'Harmonograph', g: '--cobalt', i: '--cream', href: '../harmonograph/', img: 'harmonograph', verb: 'Open', ar: 1450 / 693 },
  { name: 'Zoetrope', g: '--tomato', i: '--ink', href: '../zoetrope/', img: 'zoetrope', verb: 'Open', ar: 1450 / 693 },
  { name: 'Ferry', g: '--cobalt', i: '--cream', href: '../ferry/', img: 'ferry', verb: 'Play', ar: 1450 / 693 },
  { name: 'Monochord', g: '--ink', i: '--yellow', href: '../monochord/', img: 'monochord', verb: 'Open', ar: 1450 / 693 },
  { name: 'Stool', g: '--cream', i: '--cobalt', href: '../stool/', img: 'stool', verb: 'Open', ar: 1450 / 693 },
  { name: 'Hump Yard', g: '--ink', i: '--cream', href: '../hump/', img: 'hump', verb: 'Play', ar: 1450 / 693 },
  { name: 'Signal Box', g: '--tomato', i: '--ink', href: '../signal/', img: 'signal', verb: 'Play', ar: 1450 / 693 },
  { name: 'Mirrors', g: '--ink', i: '--tomato', href: '../mirrors/', img: 'mirrors', verb: 'Open', ar: 1450 / 693 },
  { name: 'Quay Crane', g: '--cobalt', i: '--cream', href: '../crane/', img: 'crane', verb: 'Play', ar: 1450 / 693 },
  { name: 'Loom', g: '--yellow', i: '--ink', href: '../loom/', img: 'loom', verb: 'Open', ar: 1450 / 693 },
  { name: 'Lathe', g: '--ink', i: '--cream', href: '../lathe/', img: 'lathe', verb: 'Open', ar: 1450 / 693 },
  { name: 'Balloon', g: '--cream', i: '--cobalt', href: '../balloon/', img: 'balloon', verb: 'Play', ar: 1450 / 693 },
  { name: 'Changes', g: '--ink', i: '--yellow', href: '../changes/', img: 'changes', verb: 'Open', ar: 1450 / 693 },
  { name: 'Staircase', g: '--yellow', i: '--ink', href: '../staircase/', img: 'staircase', verb: 'Play', ar: 1450 / 693 },
  { name: 'Geodesic', g: '--tomato', i: '--ink', href: '../geodesic/', img: 'geodesic', verb: 'Open', ar: 1450 / 693 },
  { name: 'Trebuchet', g: '--ink', i: '--cream', href: '../trebuchet/', img: 'trebuchet', verb: 'Play', ar: 1450 / 693 },
  { name: 'Wave', g: '--ink', i: '--tomato', href: '../wave/', img: 'wave', verb: 'Open', ar: 1450 / 693 },
  { name: 'Slide Rule', g: '--yellow', i: '--ink', href: '../sliderule/', img: 'sliderule', verb: 'Open', ar: 1450 / 693 },
  { name: 'Regulator', g: '--ink', i: '--yellow', href: '../regulator/', img: 'regulator', verb: 'Play', ar: 1450 / 693 },
  { name: 'Arch', g: '--cobalt', i: '--cream', href: '../arch/', img: 'arch', verb: 'Open', ar: 1450 / 693 },
  { name: 'Gears', g: '--tomato', i: '--ink', href: '../gears/', img: 'gears', verb: 'Open', ar: 1450 / 693 },
  { name: 'Landfall', g: '--ink', i: '--cream', href: '../landfall/', img: 'landfall', verb: 'Play', ar: 1450 / 693 },
  { name: 'Abacus', g: '--cream', i: '--cobalt', href: '../abacus/', img: 'abacus', verb: 'Play', ar: 1450 / 693 },
  { name: 'Semaphore', g: '--tomato', i: '--ink', href: '../semaphore/', img: 'semaphore', verb: 'Play', ar: 1450 / 693 },
  { name: 'Tide', g: '--cobalt', i: '--cream', href: '../tide/', img: 'tide', verb: 'Open', ar: 1450 / 693 },
  { name: 'Pantograph', g: '--ink', i: '--cream', href: '../pantograph/', img: 'pantograph', verb: 'Open', ar: 1450 / 693 },
  { name: 'Galton', g: '--tomato', i: '--ink', href: '../galton/', img: 'galton', verb: 'Open', ar: 1450 / 693 },
  { name: 'Tackle', g: '--cream', i: '--cobalt', href: '../tackle/', img: 'tackle', verb: 'Open', ar: 1450 / 693 },
  { name: 'Sextant', g: '--cobalt', i: '--cream', href: '../sextant/', img: 'sextant', verb: 'Play', ar: 1450 / 693 },
  { name: 'Letterpress', g: '--ink', i: '--cream', href: '../letterpress/', img: 'letterpress', verb: 'Play', ar: 1450 / 693 },
  { name: 'Pinhole', g: '--tomato', i: '--ink', href: '../pinhole/', img: 'pinhole', verb: 'Open', ar: 1450 / 693 },
  { name: 'Knot', g: '--cream', i: '--cobalt', href: '../knot/', img: 'knot', verb: 'Open', ar: 1450 / 693 },
  { name: 'Trammel', g: '--cobalt', i: '--cream', href: '../trammel/', img: 'trammel', verb: 'Open', ar: 1450 / 693 },
  { name: 'Soundings', g: '--ink', i: '--cream', href: '../soundings/', img: 'soundings', verb: 'Play', ar: 1450 / 693 },
  { name: 'Band', g: '--tomato', i: '--ink', href: '../band/', img: 'band', verb: 'Open', ar: 1450 / 693 },
  { name: 'Tesseract', g: '--cobalt', i: '--cream', href: '../tesseract/', img: 'tesseract', verb: 'Open', ar: 1450 / 693 },
  { name: 'Balance', g: '--cream', i: '--cobalt', href: '../balance/', img: 'balance', verb: 'Play', ar: 1450 / 693 },
  { name: 'Rotor', g: '--ink', i: '--cream', href: '../rotor/', img: 'rotor', verb: 'Open', ar: 1450 / 693 },
  { name: 'Engine', g: '--tomato', i: '--ink', href: '../engine/', img: 'engine', verb: 'Open', ar: 1456 / 839 },
  { name: 'Key', g: '--cobalt', i: '--cream', href: '../key/', img: 'key', verb: 'Play', ar: 1456 / 839 },
  { name: 'Stops', g: '--ink', i: '--cream', href: '../stops/', img: 'stops', verb: 'Open', ar: 1456 / 839 },
  { name: 'Moiré', g: '--tomato', i: '--ink', href: '../moire/', img: 'moire', verb: 'Open', ar: 1456 / 839 },
  { name: 'Cup', g: '--cobalt', i: '--cream', href: '../cup/', img: 'cup', verb: 'Open', ar: 1450 / 693 },
  { name: 'Sunflower', g: '--ink', i: '--cream', href: '../sunflower/', img: 'sunflower', verb: 'Open', ar: 1450 / 693 },
  { name: 'Descent', g: '--cream', i: '--cobalt', href: '../descent/', img: 'descent', verb: 'Open', ar: 1456 / 839 },
  { name: 'Roads', g: '--tomato', i: '--ink', href: '../roads/', img: 'roads', verb: 'Open', ar: 1456 / 839 },
  { name: 'Nim', g: '--cobalt', i: '--cream', href: '../nim/', img: 'nim', verb: 'Play', ar: 1456 / 839 },
  { name: 'Sieve', g: '--tomato', i: '--ink', href: '../sieve/', img: 'sieve', verb: 'Open', ar: 1456 / 839 },
  { name: 'Tower', g: '--ink', i: '--cream', href: '../tower/', img: 'tower', verb: 'Open', ar: 1456 / 839 },
  { name: 'Curve', g: '--cobalt', i: '--cream', href: '../curve/', img: 'curve', verb: 'Open', ar: 1456 / 839 },
  { name: 'Life', g: '--cream', i: '--cobalt', href: '../life/', img: 'life', verb: 'Open', ar: 1456 / 839 },
  { name: 'Wells', g: '--tomato', i: '--ink', href: '../wells/', img: 'wells', verb: 'Open', ar: 1456 / 839 },
  { name: 'Parity', g: '--ink', i: '--cream', href: '../parity/', img: 'parity', verb: 'Play', ar: 1456 / 839 },
  { name: 'Snowflake', g: '--cobalt', i: '--cream', href: '../snowflake/', img: 'snowflake', verb: 'Open', ar: 1456 / 839 },
  { name: 'Doors', g: '--tomato', i: '--ink', href: '../doors/', img: 'doors', verb: 'Play', ar: 1456 / 839 },
  { name: 'Lens', g: '--ink', i: '--cream', href: '../lens/', img: 'lens', verb: 'Open', ar: 1456 / 839 },
  { name: 'Truss', g: '--cobalt', i: '--cream', href: '../truss/', img: 'truss', verb: 'Open', ar: 1456 / 839 },
  { name: 'Shuffle', g: '--cream', i: '--cobalt', href: '../shuffle/', img: 'shuffle', verb: 'Open', ar: 1456 / 839 },
  { name: 'Needles', g: '--ink', i: '--cream', href: '../needles/', img: 'needles', verb: 'Open', ar: 1456 / 839 },
  { name: 'Cam', g: '--tomato', i: '--ink', href: '../cam/', img: 'cam', verb: 'Open', ar: 1456 / 839 },
  { name: 'Leap', g: '--cobalt', i: '--cream', href: '../leap/', img: 'leap', verb: 'Open', ar: 1456 / 839 },
  { name: 'Queens', g: '--ink', i: '--cream', href: '../queens/', img: 'queens', verb: 'Open', ar: 1456 / 839 },
  { name: 'Tack', g: '--cream', i: '--cobalt', href: '../tack/', img: 'tack', verb: 'Play', ar: 1456 / 839 },
  { name: 'Floor', g: '--tomato', i: '--ink', href: '../floor/', img: 'floor', verb: 'Open', ar: 1456 / 839 },
  { name: 'Rooftops', g: '--cobalt', i: '--cream', href: '../rooftops/', img: 'rooftops', verb: 'Play', ar: 1456 / 839 },
  { name: 'Switchback', g: '--cream', i: '--cobalt', href: '../switchback/', img: 'switchback', verb: 'Ride', ar: 1456 / 839 },
  { name: 'Links', g: '--ink', i: '--yellow', href: '../links/', img: 'links', verb: 'Play', ar: 1456 / 839 },
  { name: 'Tramlines', g: '--tomato', i: '--ink', href: '../tramlines/', img: 'tramlines', verb: 'Play', ar: 1456 / 839 },
  { name: 'Piste', g: '--cobalt', i: '--cream', href: '../piste/', img: 'piste', verb: 'Ski', ar: 1456 / 839 },
  { name: 'Dogfight', g: '--tomato', i: '--ink', href: '../dogfight/', img: 'dogfight', verb: 'Fly', ar: 1456 / 839 },
  { name: 'Kit House', g: '--cream', i: '--cobalt', href: '../kithouse/', img: 'kithouse', verb: 'Build', ar: 1456 / 839 },
  { name: 'Lighthouse', g: '--cobalt', i: '--cream', href: '../lighthouse/', img: 'lighthouse', verb: 'Climb', ar: 1456 / 839 },
];
const PW = 3, PD = 5, PH = 4.4, EYE = 1.6, TALL = innerWidth < innerHeight, FOV = TALL ? 84 : 70;
// A bowl: terraces of plots around the yard, each four metres above the one before so its signs show over the roofs in front, open at the gate behind you.
// Four stairs run up between them. Each terrace fills from its middle outward; a new one is begun when the last is full.
const RISE = 4, ROW = 14, FIRST = 22, rowR = n => FIRST + n * ROW, AISLES = [-90, -30, 30, 90, 150], SLOTS = [];
for (let row = 0; row < 8; row++) {
  const wide = 2 * Math.asin((PW + .1) / rowR(row)), gap = 2 / rowR(row), line = [];
  for (const end of AISLES) { const room = Math.PI / 3 - 2 * gap, n = Math.floor(room / wide), mid = (end - 30) * Math.PI / 180; for (let k = 0; k < n; k++) line.push(mid + (k - (n - 1) / 2) * room / n); }
  for (const a of line.sort((u, v) => Math.abs(u) - Math.abs(v) || v - u)) SLOTS.push({ a, row, y: row * RISE, x: Math.sin(a) * rowR(row), z: Math.cos(a) * rowR(row) });
}
export const plot = k => SLOTS[k], ROWS = plot(PAVILIONS.length).row + 1, EDGE = rowR(ROWS - 1) + PD + 4;
// How high the ground is, this far from the middle: level where the pavilions stand, a stair between.
export const ground = r => { const k = Math.floor((r - FIRST + 3) / ROW), t = (r - FIRST + 3) - k * ROW; return r < FIRST - 3 ? 0 : Math.min(k + clamp((t - 8.6) / (ROW - 8.6), 0, 1), ROWS - 1) * RISE; };
for (const [k, p] of PAVILIONS.entries()) Object.assign(p, plot(k));
// A point in a pavilion's own frame: x across its front, z into its depth.
export const local = (p, x, z) => { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.a), s = Math.sin(p.a); return [dx * c - dz * s, dx * s + dz * c]; };
const world = (p, lx, lz) => { const c = Math.cos(p.a), s = Math.sin(p.a); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };
export const inside = (x, z) => PAVILIONS.find(p => { const [lx, lz] = local(p, x, z); return Math.abs(lx) < PW && lz > 0 && lz < PD; }) || null;
// Every pavilion is three walls (two sides and a back); its front is open.
const START = [0, TALL ? 2 : -9];                                         // a wide window starts further back, and sees more of the bowl
const WALLS = PAVILIONS.flatMap(p => [[-PW, 0, -PW, PD], [PW, 0, PW, PD], [-PW, PD, PW, PD]].map(([a, b, c, d]) => [...world(p, a, b), ...world(p, c, d)]));
// Move by (dx, dz), then slide off any wall you ended up too close to, and stay in the yard.
export function walk(x, z, dx, dz, r = .4) {
  let nx = x + dx, nz = z + dz;
  for (let pass = 0; pass < 2; pass++) for (const [ax, az, bx, bz] of WALLS) {
    const ex = bx - ax, ez = bz - az, t = clamp(((nx - ax) * ex + (nz - az) * ez) / (ex * ex + ez * ez), 0, 1);
    const px = nx - (ax + ex * t), pz = nz - (az + ez * t), d = Math.hypot(px, pz);
    if (d < r && d > 1e-6) { nx += px / d * (r - d); nz += pz / d * (r - d); }
  }
  const far = Math.hypot(nx, nz);
  if (far > EDGE) { nx *= EDGE / far; nz *= EDGE / far; }
  return [nx, nz];
}

const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return { color: new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace), str: `rgb(${r},${g},${b})` };
};
const tone = Object.fromEntries(['--yellow', '--ink', '--cobalt', '--cream', '--tomato'].map(n => [n, css(n)]));

const canvas = $('hall');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('status').textContent = 'The walk needs WebGL, which this browser is not offering. The list of places still opens every project.'; throw new Error('no WebGL'); }      // (the status line shows at every size; the placard's instruction does not)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, .1, 200);
renderer.setClearColor(tone[YARD.g].color);
const faceMat = {}, lineMat = {};
for (const n in tone) { faceMat[n] = new THREE.MeshBasicMaterial({ color: tone[n].color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }); lineMat[n] = new LineMaterial({ color: tone[n].color, linewidth: 2 }); }

function quad(parent, mat, a, b, c, d, uw = 1) {                        // four corners in order; uw trims the texture to its lettering
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, uw, 0, uw, 1, 0, 0, uw, 1, 0, 1], 2));
  const m = new THREE.Mesh(g, mat); parent.add(m); return m;
}
const ruled = (parent, seg, ink) => { const g = new LineSegmentsGeometry(); g.setPositions(seg); parent.add(new LineSegments2(g, lineMat[ink])); };
function lettering(text, ink) {                                          // words as a texture, in the display face and the wall's ink
  const c = document.createElement('canvas'); c.width = 2048; c.height = 384;
  const g = c.getContext('2d'); g.fillStyle = ink; g.textBaseline = 'middle';
  g.font = '800 190px "Bricolage Grotesque", sans-serif'; g.fillText(text, 8, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { mat: new THREE.MeshBasicMaterial({ map: t, transparent: true }), uw: Math.min(1, (g.measureText(text).width + 16) / 2048) };
}
// Lettering on a wall that faces the viewer looking along +z: it reads from +x to -x.
// On the ground it is painted long, the way road lettering is, so it reads at walking height.
function sign(parent, text, ink, y, h, z, flat = false) {
  const l = lettering(text, ink), len = h * 2048 / 384 * l.uw;
  return flat ? quad(parent, l.mat, [len / 2, .02, z], [-len / 2, .02, z], [-len / 2, .02, z + h * 3.6], [len / 2, .02, z + h * 3.6], l.uw)
    : quad(parent, l.mat, [len / 2, y, z], [-len / 2, y, z], [-len / 2, y + h, z], [len / 2, y + h, z], l.uw);
}
const loader = new THREE.TextureLoader();
function build() {
  // the ground: one flat colour, its terraces told by a ring at every step of the stairs
  const profile = [[0, 0]], rings = [], ringAt = (rad, y) => { const n = 192; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832; rings.push(Math.sin(a) * rad, y, Math.cos(a) * rad, Math.sin(b) * rad, y, Math.cos(b) * rad); } };
  ringAt(FIRST - 5, .01);
  for (let k = 0; k < ROWS; k++) { profile.push([rowR(k) - 3, k * RISE], [rowR(k) + 5.6, k * RISE]); if (k < ROWS - 1) for (let q = 0; q <= 8; q++) { const rad = rowR(k) + 5.6 + (ROW - 8.6) * q / 8; ringAt(rad, ground(rad) + .02); } }
  profile.push([EDGE + 1.5, (ROWS - 1) * RISE]); ringAt(EDGE + 1.5, (ROWS - 1) * RISE + .02);
  scene.add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(q => new THREE.Vector2(...q)), 192), faceMat[YARD.g]));
  ruled(scene, rings, YARD.i);
  sign(scene, 'Walk the hall.', tone[YARD.i].str, 0, TALL ? .55 : 1.3, START[1] + (TALL ? 2.6 : innerHeight < 760 ? 5.4 : 3.6), true);      // further off in a short window, clear of the list of places
  // the empty plot: a dashed outline on the ground where the next pavilion will stand
  const next = Object.assign({ name: 'Next plot' }, plot(PAVILIONS.length)), g = new THREE.Group(), dash = [];
  g.position.set(next.x, next.y, next.z); g.rotation.y = next.a; scene.add(g);
  const side = (ax, az, bx, bz) => { for (let k = 0; k < 10; k += 2) dash.push(ax + (bx - ax) * k / 10, .01, az + (bz - az) * k / 10, ax + (bx - ax) * (k + 1) / 10, .01, az + (bz - az) * (k + 1) / 10); };
  side(-PW, 0, PW, 0); side(PW, 0, PW, PD); side(PW, PD, -PW, PD); side(-PW, PD, -PW, 0);
  ruled(g, dash, YARD.i); sign(g, 'Next plot', tone[YARD.i].str, 0, .8, 1.1, true);
  nextPlot = next;

  for (const p of PAVILIONS) {
    const g = p.group = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = p.a; scene.add(g);
    const f = faceMat[p.g], x = PW, d = PD, h = PH, ink = tone[p.i].str;
    quad(g, f, [-x, .005, 0], [x, .005, 0], [x, .005, d], [-x, .005, d]); quad(g, f, [-x, h, 0], [x, h, 0], [x, h, d], [-x, h, d]);      // floor, roof
    quad(g, f, [-x, 0, 0], [-x, 0, d], [-x, h, d], [-x, h, 0]); quad(g, f, [x, 0, 0], [x, 0, d], [x, h, d], [x, h, 0]);                  // sides
    quad(g, f, [-x, 0, d], [x, 0, d], [x, h, d], [-x, h, d]); quad(g, f, [-x, 3.1, 0], [x, 3.1, 0], [x, h, 0], [-x, h, 0]);              // back, and the fascia over the open front
    const L = [];
    for (const s of [-x, x]) L.push(s, 0, 0, s, 0, d, s, h, 0, s, h, d, s, 0, 0, s, h, 0, s, 0, d, s, h, d);
    L.push(-x, 0, d, x, 0, d, -x, h, d, x, h, d, -x, h, 0, x, h, 0, -x, 3.1, 0, x, 3.1, 0, -x, 0, 0, x, 0, 0);
    const fh = 2.5, fw = fh * (p.ar || 1493 / 812), y0 = 1.0, bz = d - .03;                                                              // sized from the picture's own proportions                                                                         // the capture on the back wall, ruled in ink
    const tex = loader.load(`../assets/img/${p.img}.webp`); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    quad(g, new THREE.MeshBasicMaterial({ map: tex }), [fw / 2, y0, bz], [-fw / 2, y0, bz], [-fw / 2, y0 + fh, bz], [fw / 2, y0 + fh, bz]);
    const e = bz - .01; L.push(-fw / 2, y0, e, fw / 2, y0, e, -fw / 2, y0 + fh, e, fw / 2, y0 + fh, e, -fw / 2, y0, e, -fw / 2, y0 + fh, e, fw / 2, y0, e, fw / 2, y0 + fh, e);
    ruled(g, L, p.i); p.frame = [fw / 2, y0, fh];
    sign(g, p.name, ink, 3.2, 1.1, -.03);                                                                                              // its name on the fascia, facing the yard
  }
}
let nextPlot = null;
// Four corner ticks around the picture that E would open, drawn in that pavilion's ink.
const ticks = (() => {
  const w = 2.5 * 1493 / 812 / 2 + .16, y0 = 1 - .16, y1 = 3.5 + .16, t = .45, z = PD - .06, L = [];
  for (const [x, y, sx, sy] of [[-w, y0, 1, 1], [w, y0, -1, 1], [-w, y1, 1, -1], [w, y1, -1, -1]]) L.push(x, y, z, x + sx * t, y, z, x, y, z, x, y + sy * t, z);
  const g = new LineSegmentsGeometry(); g.setPositions(L); const m = new LineSegments2(g, lineMat['--ink']); m.visible = false; return m;
})();

// ---------- you ----------
const me = { x: START[0], z: START[1], yaw: 0, pitch: 0, bob: 0 };       // yaw 0 looks from the gate towards the pavilions (+z)
const K = {}, touch = { move: null, look: null, mx: 0, my: 0 };
let near = null, shown = undefined, ticked = null, moved = false;
const coarse = matchMedia('(pointer: coarse)').matches, PHONE = matchMedia('(max-width: 760px), (pointer: coarse)').matches,   // where the placard drops its instruction
      HOW = coarse ? 'Left thumb walks, right thumb looks.' : 'Click to look around. W A S D to walk.';
const open = () => { if (near) location.href = near.href; };
canvas.addEventListener('click', () => { if (near && document.pointerLockElement === canvas) open(); else canvas.requestPointerLock?.()?.catch?.(() => {}); });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { me.yaw -= e.movementX * .0024; me.pitch = clamp(me.pitch - e.movementY * .0024, -1.1, 1.1); } });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;                        // browser shortcuts keep their meaning
  if (e.target.closest?.('a, button')) return;                           // a focused link or button keeps its own keys
  K[e.code] = true;
  if (e.code === 'KeyE' || e.code === 'Enter') open();
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => K[e.code] = false);
addEventListener('blur', () => { for (const k in K) K[k] = false; });
const _v = new THREE.Vector3();
function onPicture(px, py) {                                             // does this screen point land on the picture you are facing?
  if (!near) return false;
  const [hw, y0, fh] = near.frame; let x0 = 1e9, x1 = -1e9, ya = 1e9, yb = -1e9;
  for (const [lx, y] of [[-hw, y0], [hw, y0], [-hw, y0 + fh], [hw, y0 + fh]]) {
    const [wx, wz] = world(near, lx, PD); _v.set(wx, near.y + y, wz).project(camera);
    const sx = (_v.x + 1) / 2 * innerWidth, sy = (1 - _v.y) / 2 * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); ya = Math.min(ya, sy); yb = Math.max(yb, sy);
  }
  return px >= x0 && px <= x1 && py >= ya && py <= yb;
}
const stick = $('stick');                                                // touch: left half walks, right half looks, a tap opens what you face
stick.addEventListener('pointerdown', e => { stick.classList.add('used'); const t = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; if (e.clientX < innerWidth / 2) touch.move ??= t; else touch.look ??= t; });
stick.addEventListener('pointermove', e => {
  if (touch.move?.id === e.pointerId) { touch.mx = clamp((e.clientX - touch.move.x0) / 60, -1, 1); touch.my = clamp((touch.move.y0 - e.clientY) / 60, -1, 1); }
  if (touch.look?.id === e.pointerId) { me.yaw -= (e.clientX - touch.look.x) * .005; me.pitch = clamp(me.pitch - (e.clientY - touch.look.y) * .005, -1.1, 1.1); touch.look.x = e.clientX; touch.look.y = e.clientY; }
});
for (const ev of ['pointerup', 'pointercancel']) stick.addEventListener(ev, e => {
  for (const key of ['move', 'look']) if (touch[key]?.id === e.pointerId) {
    const t = touch[key]; if (ev === 'pointerup' && performance.now() - t.t < 300 && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) < 10 && onPicture(e.clientX, e.clientY)) open();
    touch[key] = null; if (key === 'move') touch.mx = touch.my = 0;
  }
});

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.fov = FOV; camera.updateProjectionMatrix();
  for (const n in lineMat) lineMat[n].resolution.set(innerWidth, innerHeight);
}
addEventListener('resize', resize);

// the list of places doubles as the way in for anyone not walking: every exhibit is a plain link
function stand(x, z, tx, tz) { me.x = x; me.z = z; me.yaw = Math.atan2(tx - x, tz - z); me.pitch = 0; canvas.focus(); }
$('yard').addEventListener('click', () => stand(START[0], START[1], 0, 0));
$('plot').addEventListener('click', () => { if (!nextPlot) return; const [x, z] = world(nextPlot, 0, -7); stand(x, z, nextPlot.x, nextPlot.z); });
const places = [...$('rooms').querySelectorAll('a, button')];

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  const turn = (K.ArrowLeft ? 1 : 0) - (K.ArrowRight ? 1 : 0), fwd = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) + touch.my, strafe = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + touch.mx;
  me.yaw += turn * 2 * dt;
  const sp = (K.ShiftLeft ? 7.5 : 4.2) * dt, s = Math.sin(me.yaw), c = Math.cos(me.yaw);
  const push = Math.max(1, Math.hypot(fwd, strafe));                    // a diagonal is no faster than straight ahead, so no single step is long enough to cross a wall
  for (let k = 0; k < 2; k++) [me.x, me.z] = walk(me.x, me.z, (s * fwd - c * strafe) * sp / push / 2, (c * fwd + s * strafe) * sp / push / 2);
  if (!reduce) me.bob += (fwd || strafe ? 9 : 0) * dt;
  camera.position.set(me.x, ground(Math.hypot(me.x, me.z)) + EYE + Math.sin(me.bob) * .035, me.z);
  camera.rotation.set(0, 0, 0); camera.rotateY(me.yaw + Math.PI); camera.rotateX(me.pitch);        // a camera looks down -z, so turn it round to face the pavilions

  const here = inside(me.x, me.z), place = here || YARD;
  if (here !== shown) {                                                  // stepping into a pavilion turns the whole page its two colours
    shown = here; document.documentElement.style.setProperty('--g', `var(${place.g})`); document.documentElement.style.setProperty('--i', `var(${place.i})`);
    const at = here ? PAVILIONS.indexOf(here) + 1 : 0;
    places.forEach((a, k) => k === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }
  // facing a capture from close enough? then it can be opened
  near = null; let best = 9;
  for (const p of here ? [here] : PAVILIONS) {                           // inside a pavilion only its own picture counts; from the yard you must be in front of the open side
    const [bx, bz] = world(p, 0, PD), dx = bx - me.x, dz = bz - me.z, d = Math.hypot(dx, dz), [lx, lz] = local(p, me.x, me.z);
    if (d < best && (p === here || (lz <= 0 && Math.abs(lx) < PW + 1)) && (dx * s + dz * c) / d > .8) { best = d; near = p; }
  }
  if (near !== ticked) { ticked = near; ticks.visible = !!near; if (near) { near.group.add(ticks); ticks.material = lineMat[near.i]; } }
  if (!moved && Math.hypot(me.x - START[0], me.z - START[1]) > 1.5) { moved = true; document.body.classList.add('moved'); }
  if ($('readout').textContent !== place.name) $('readout').textContent = place.name;
  const say = near ? (coarse ? `Tap the picture to open ${near.name}` : `${near.verb} ${near.name}: E or Enter`) : moved || !PHONE ? '' : HOW;
  if ($('status').textContent !== say) $('status').textContent = say;
  renderer.render(scene, camera);
}

document.fonts.load('800 190px "Bricolage Grotesque"').catch(() => {}).then(() => { build(); resize(); requestAnimationFrame(frame); });      // without the face the lettering falls back; the hall is still built
addEventListener('pageshow', () => { for (const k in K) K[k] = false; touch.move = touch.look = null; touch.mx = touch.my = 0; });      // coming back with the Back button, nothing is still held down

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const p = PAVILIONS[2], [cx, cz] = world(p, 0, 2.5), [fx, fz] = world(p, 0, -3);
  console.assert(inside(cx, cz) === p && inside(fx, fz) === null && inside(0, 0) === null, 'a pavilion knows its own floor');
  let [x, z] = [fx, fz]; const [sx, sz] = [(cx - fx) / 60, (cz - fz) / 60];
  for (let i = 0; i < 60; i++) [x, z] = walk(x, z, sx, sz);
  console.assert(inside(x, z) === p, 'the open front lets you in', x, z);
  [x, z] = world(p, 0, 2.5); const [ox, oz] = world(p, 9, 2.5);
  for (let i = 0; i < 90; i++) [x, z] = walk(x, z, (ox - cx) / 60, (oz - cz) / 60);
  console.assert(inside(x, z) === p, 'a side wall keeps you in', local(p, x, z));
  [x, z] = [0, 0]; for (let i = 0; i < 400; i++) [x, z] = walk(x, z, 0, -.2);
  console.assert(Math.hypot(x, z) <= EDGE + 1e-9, 'the yard has an edge', x, z);
  console.assert(PAVILIONS.every((q, k) => PAVILIONS.slice(k + 1).every(o => o.row !== q.row || Math.hypot(o.x - q.x, o.z - q.z) >= PW * 2 + .1)) && PAVILIONS.every(q => [0, PD].every(d => [-PW, 0, PW].every(w => Math.abs(ground(Math.hypot(...world(q, w, d))) - q.y) < 1e-9))), 'pavilions stand clear of each other, on level ground');
  [x, z] = [0, 0]; for (let i = 0; i < 1200; i++) [x, z] = walk(x, z, Math.sin(Math.PI / 6) * .07, Math.cos(Math.PI / 6) * .07);
  console.assert(Math.hypot(x, z) > EDGE - .1 && ground(Math.hypot(x, z)) === (ROWS - 1) * RISE, 'a stair runs clear from the yard to the top', x, z);
  console.assert(PAVILIONS.every(q => tone[q.g] && tone[q.i] && q.g !== q.i) && WALLS.length === PAVILIONS.length * 3 && places.length === PAVILIONS.length + 2 && PAVILIONS.every((q, k) => places[k + 1].getAttribute('href') === q.href), 'every pavilion has two colours and three walls, and the list of places matches them');
  console.log('HALL SELFTEST DONE');
}
window.hall = { me, PAVILIONS, world, stand, onPicture };
