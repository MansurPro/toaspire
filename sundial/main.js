// Sundial: the wall is the dial. Hour lines for your latitude, and the real shadow for any moment.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RAD = Math.PI / 180, wrap = d => ((d % 360) + 540) % 360 - 180;

// ---------- the sums ----------
// The sun's declination (degrees) and the equation of time (minutes) at a moment, by the standard low-precision formulas: good to about a hundredth of a degree.
export function sun(ms) {
  const n = ms / 86400000 + 2440587.5 - 2451545, L = 280.46 + .9856474 * n, g = (357.528 + .9856003 * n) * RAD;
  const lam = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, eps = (23.439 - 4e-7 * n) * RAD;
  return { dec: Math.asin(Math.sin(eps) * Math.sin(lam)) / RAD, eot: 4 * wrap(L - Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / RAD) };
}
// Local sun time in hours at a longitude (east positive): what a perfect sundial there would read.
export function sunTime(ms, lon) { const d = new Date(ms); return (((d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + lon / 15 + sun(ms).eot / 60) % 24) + 24) % 24; }
// The direction to the sun as [east, up, north], for a latitude, a declination and an hour of sun time.
export function toSun(lat, dec, hour) {
  const H = (hour - 12) * 15 * RAD, p = lat * RAD, q = dec * RAD;
  return [-Math.cos(q) * Math.sin(H), Math.sin(p) * Math.sin(q) + Math.cos(p) * Math.cos(q) * Math.cos(H), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(H)];
}
// The tip of the gnomon: one unit along the line to the pole that stands above the horizon, as [east, up, north].
export const tip = lat => { const s = Math.sign(lat) || 1, p = lat * RAD; return [0, s * Math.sin(p), s * Math.cos(p)]; };
// Where a point's shadow falls on the ground, or null when the sun is too low to cast one.
export function shadow([e, u, n], s) { return s[1] > .035 ? [e - s[0] * u / s[1], 0, n - s[2] * u / s[1]] : null; }
// How the sun stands: up and casting a shadow, up but too low for one this wall can hold, or down (its upper edge below the horizon).
export const standing = s => s[1] > .035 ? 'up' : s[1] > Math.sin(-.833 * RAD) ? 'low' : 'down';
// The outline of a set of ground points [east, 0, north]: their convex hull, in order.
export function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[2] - b[2]), cross = (o, a, b) => (a[0] - o[0]) * (b[2] - o[2]) - (a[2] - o[2]) * (b[0] - o[0]), half = list => { const h = []; for (const q of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
// Sun-time hours of sunrise and sunset (the sun's upper edge on the horizon), or how the day stands at the poles.
export function daylight(lat, dec) {
  const c = (Math.sin(-.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec * RAD)) / (Math.cos(lat * RAD) * Math.cos(dec * RAD));
  if (c >= 1) return { night: true }; if (c <= -1) return { day: true };
  const h = Math.acos(c) / RAD / 15; return { rise: 12 - h, set: 12 + h };
}
// Why the clock and the sun disagree, in minutes the clock is ahead: the place within its time zone, the time of year, and summer time.
export function gap(ms, lon, offMin, stdMin) { return { place: stdMin - lon * 4, season: -sun(ms).eot, summer: offMin - stdMin }; }

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('dial');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2 }), dash = new LineMaterial({ color: ink, linewidth: 2, dashed: true, dashSize: 1, gapSize: 1 });
const lines = (count, mat) => { const m = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(count * 6)), mat); m.frustumCulled = false; scene.add(m); return m; };
const put = (m, segs) => { const a = m.geometry.attributes.instanceStart.data.array; a.fill(0); a.set(segs.flat()); m.geometry.attributes.instanceStart.data.needsUpdate = true; };
const V = ([e, u, n]) => [e, u, -n];                                     // east, up, north into the scene
const hours = lines(24, rule), outline = lines(9, rule), path = lines(150, dash);
const flatMesh = (mat, verts) => { const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3)), mat); m.frustumCulled = false; scene.add(m); return m; };
const shade = flatMesh(new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide }), 12), face = flatMesh(new THREE.MeshBasicMaterial({ color: ground, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 6);
const fill = (m, tris) => { const a = m.geometry.attributes.position.array; a.fill(0); a.set(tris.flat(2)); m.geometry.attributes.position.needsUpdate = true; };
const marks = $('marks'), label = (text, cls = '') => { const s = document.createElement('span'); s.className = 'hour ' + cls; s.textContent = text; marks.append(s); return s; };
const numerals = Array.from({ length: 24 }, (_, h) => label(String(h))), north = label('North', 'north');
const THICK = .03;                                                       // half the gnomon's thickness: a plate with none would cast no shadow at noon

// ---------- state ----------
const tzOff = ms => -new Date(ms).getTimezoneOffset();
const stdOf = ms => { const y = new Date(ms).getFullYear(); return Math.min(tzOff(new Date(y, 0, 1).getTime()), tzOff(new Date(y, 6, 1).getTime())); };      // the zone's standard offset that year: the smaller of midwinter's and midsummer's
let ms = Date.now(), live = true, lat = 45, lon = clamp(stdOf(ms) / 4, -180, 180), dirty = true, zoomPx = 100, placed = false, here = false, note = '', lastState = '';
// Which clock to set the sun against. At the visitor's own place (or near their zone's meridian) it is their clock, summer time and all;
// anywhere else nobody's clock is known, so it is a clock keeping the nearest whole-hour zone, and the page says so.
export function zone(ms, lon, own = tzOff(ms), std = stdOf(ms), mine = false) {
  if (mine || Math.abs(std - lon * 4) <= 90) return { off: own, std, name: 'Your clock', mine: true };
  const h = Math.round(lon / 15); return { off: h * 60, std: h * 60, name: `A clock on UTC${h < 0 ? '−' : '+'}${Math.abs(h)}`, tag: `UTC${h < 0 ? '−' : '+'}${Math.abs(h)}`, mine: false };
}
const hm = h => { const m = Math.floor((((h % 24) + 24) % 24) * 60 + 1e-6) % 1440; return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };      // the minute a clock would be showing
const clock = (t, off) => { const d = new Date(t); return (((d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + off / 60) % 24) + 24) % 24; };
const mins = v => `${Math.abs(v)} ${Math.abs(v) === 1 ? 'minute' : 'minutes'}`, way = v => v >= 0 ? 'ahead' : 'behind';
const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };

const band = { x0: 0, y0: 0, x1: 1, y1: 1 }, ELEV = 55 * RAD, TURN = 40 * RAD, origin = new THREE.Vector2(), v3 = new THREE.Vector3();
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3;      // in a short wide window the rail stands at the right
  const top = Math.max(...[...document.querySelectorAll('.intro, .readout')].map(el => { const r = el.getBoundingClientRect(); return r.top < innerHeight / 2 ? r.bottom : 0; })) + 8;
  Object.assign(band, { x0: 8, y0: top, x1: (side ? rail.left : innerWidth) - 8, y1: Math.max(top + 80, (side ? innerHeight : rail.top) - 8) });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  for (const m of [rule, dash]) m.resolution.set(innerWidth, innerHeight);
  dirty = true;
}
function aim() {                                                         // a parallel view from the sunward side, turned a little so the gnomon shows as a triangle, with its foot low on the wall so the shadows have room
  const w = band.x1 - band.x0, h = band.y1 - band.y0, south = lat < 0; zoomPx = Math.min(w, h) * .3;
  origin.set(band.x0 + w / 2, band.y0 + h * .7);
  camera.left = -innerWidth / 2 / zoomPx; camera.right = innerWidth / 2 / zoomPx; camera.top = innerHeight / 2 / zoomPx; camera.bottom = -innerHeight / 2 / zoomPx;
  const az = TURN + (south ? Math.PI : 0);                               // south of the equator the sun is in the north, so the view comes from there and south runs up the wall
  camera.position.set(100 * Math.cos(ELEV) * Math.sin(az), 100 * Math.sin(ELEV), 100 * Math.cos(ELEV) * Math.cos(az)); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  camera.position.addScaledVector(up, (origin.y - innerHeight / 2) / zoomPx).addScaledVector(right, -(origin.x - innerWidth / 2) / zoomPx);      // slide the view so the gnomon's foot lands on its spot
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  dash.dashScale = zoomPx / 5;
}
const screen = p => { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
// Where a ray from the gnomon's foot, heading along a ground direction, meets the margin of the free wall; `inset` pulls the point back along the ray.
function margin(dir, inset = 0) {
  const [ax, ay] = screen([0, 0, 0]), [bx, by] = screen(V(dir)), dx = bx - ax, dy = by - ay, pad = 26; let t = Infinity;
  if (dx > 0) t = Math.min(t, (band.x1 - pad - ax) / dx); if (dx < 0) t = Math.min(t, (band.x0 + pad - ax) / dx);
  if (dy > 0) t = Math.min(t, (band.y1 - pad - ay) / dy); if (dy < 0) t = Math.min(t, (band.y0 + pad - ay) / dy);
  t = Math.max(0, t - inset / (Math.hypot(dx, dy) || 1));
  return [ax + dx * t, ay + dy * t];
}

function show() {
  aim();
  const T = tip(lat), { dec, eot } = sun(ms), solar = sunTime(ms, lon), s = toSun(lat, dec, solar), state = standing(s), summer = 23.44 * (Math.sign(lat) || 1), segs = [], spots = [];
  const dirs = Array.from({ length: 24 }, (_, h) => { const sh = shadow(T, toSun(lat, summer, h)); if (!sh) return null; const len = Math.hypot(sh[0], sh[2]); return [sh[0] / len, 0, sh[2] / len]; });      // an hour line is where the gnomon's shadow lies at that hour; its direction does not depend on the season
  for (const h of [12, 6, 18, ...Array.from({ length: 24 }, (_, k) => k).filter(k => k % 2 === 0), ...Array.from({ length: 24 }, (_, k) => k).filter(k => k % 2)]) {
    const d = dirs[h], el = numerals[h]; if (!d || segs[h]) { if (!d) el.hidden = true; continue; }
    segs[h] = [0, .001, 0, ...V([d[0] * 60, .001, d[2] * 60])];
    const [x, y] = margin(d); el.hidden = spots.some(([px, py]) => Math.hypot(px - x, py - y) < 30);      // where lines bunch (low latitudes), the even hours keep their numbers and the odd ones give way
    if (!el.hidden) { spots.push([x, y]); el.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${y.toFixed(1)}px - 50%)`; }
  }
  put(hours, segs.filter(Boolean));
  const pole = [0, 0, lat >= 0 ? 1 : -1], [nx, ny] = margin(pole, 34); north.textContent = lat >= 0 ? 'North' : 'South'; north.style.translate = `calc(${nx.toFixed(1)}px - 50%) calc(${ny.toFixed(1)}px - 50%)`;
  // the gnomon: a plate with a little thickness, so that even at noon its shadow is a shape and not a hair
  const foot = [0, 0, T[2]], side = x => [[x, 0, 0], [x, T[1], T[2]], [x, 0, foot[2]]], L = side(-THICK), Rr = side(THICK);
  put(outline, [[...V(L[0]), ...V(L[1])], [...V(L[1]), ...V(L[2])], [...V(L[2]), ...V(L[0])], [...V(Rr[0]), ...V(Rr[1])], [...V(Rr[1]), ...V(Rr[2])], [...V(Rr[2]), ...V(Rr[0])], [...V(L[0]), ...V(Rr[0])], [...V(L[1]), ...V(Rr[1])], [...V(L[2]), ...V(Rr[2])]]);
  fill(face, [[V(L[0]), V(L[1]), V(L[2])], [V(Rr[0]), V(Rr[1]), V(Rr[2])]]);
  shade.visible = state === 'up';
  if (shade.visible) { const h = hull([...L, ...Rr].map(p => shadow(p, s))), tris = []; for (let k = 1; k + 1 < h.length && tris.length < 4; k++) tris.push([V([h[0][0], .002, h[0][2]]), V([h[k][0], .002, h[k][2]]), V([h[k + 1][0], .002, h[k + 1][2]])]); fill(shade, tris); }
  const day = daylight(lat, dec), dots = [];                             // the path the shadow's tip takes today, dashed
  if (!day.night) { const a = day.day ? 0 : day.rise, b = day.day ? 24 : day.set; let prev = null; for (let k = 0; k <= 150; k++) { const p = shadow(T, toSun(lat, dec, a + (b - a) * k / 150)), q = p && Math.hypot(p[0], p[2]) < 40 ? p : null; if (prev && q && dots.length < 150) dots.push([...V([prev[0], .003, prev[2]]), ...V([q[0], .003, q[2]])]); prev = q; } }
  put(path, dots); path.computeLineDistances();

  // the words: a short line that is spoken, the causes beside it, and a caption for what is still a guess
  const z = zone(ms, lon, tzOff(ms), stdOf(ms), here), off = z.off, g = gap(ms, lon, off, z.std), parts = { place: Math.round(g.place), season: Math.round(g.season), summer: Math.round(g.summer) }, ahead = parts.place + parts.season + parts.summer;
  const toClock = h => hm(h - lon / 15 - eot / 60 + off / 60), noon = 90 - Math.abs(lat - dec), who = z.mine ? 'your clock' : z.name.slice(2);
  $('readout').innerHTML = `<span>Sun time ${hm(solar)}</span><span>${who} ${hm(clock(ms, off))}</span>`;
  const lead = state === 'up' ? `By the sun it is ${hm(solar)}.` : state === 'low' ? 'The sun is up, but too low to cast a shadow this wall can hold.' : day.night ? 'The sun does not rise here today.' : `The sun is down until ${toClock(day.rise)}; drag back to daylight.`;
  const say = $('said'), speak = !(live || drag !== null) || state !== lastState; lastState = state;
  say.setAttribute('aria-live', speak ? 'polite' : 'off');               // following the clock or being dragged, the line changes too often to be read out; a change in the sun's state is always spoken
  set('said', `${lead} ${ahead ? `${z.name} is ${mins(ahead)} ${ahead > 0 ? 'ahead of' : 'behind'} the sun.` : `${z.name} agrees with the sun to the minute.`}`);
  const why = [placed && parts.place ? `${mins(parts.place)} ${way(parts.place)} for where this longitude sits in ${z.mine ? 'your' : 'that'} time zone` : '', parts.season ? `${mins(parts.season)} ${way(parts.season)} for the time of year` : '', parts.summer ? `${mins(parts.summer)} ${way(parts.summer)} for ${parts.summer > 0 ? 'summer' : 'winter'} time` : ''].filter(Boolean);
  set('why', (why.length ? `That is ${why.join(', ')}.` : '') + (z.mine ? '' : ' The clocks really kept there may differ (half-hour zones, summer time).'));
  set('guess', note + (placed ? '' : 'Your place is not set yet: longitude is taken as the middle of your time zone, so it is not counted, and latitude as 45°. ') + (coarse && !moved ? 'Drag the wall to move through the day.' : ''));
  set('almanac', (day.night ? 'No sunrise today' : day.day ? `No sunset today · sun ${noon.toFixed(0)}° high at noon` : `Sunrise ${toClock(day.rise)} · sunset ${toClock(day.set)}${z.mine ? '' : ` (${z.tag})`} · sun ${noon.toFixed(0)}° high at noon`) + (live ? ' · following the clock' : ' · holding this moment'));
  if (document.activeElement !== $('date')) $('date').value = new Date(ms + off * 60000).toISOString().slice(0, 10);      // the date as that clock has it
  $('now').setAttribute('aria-pressed', live);
  renderer.render(scene, camera);
}

// ---------- hands ----------
const coarse = matchMedia('(max-width: 760px)').matches;
let drag = null, moved = false;
const move = d => { live = false; moved = true; ms = clamp(ms + d, Date.UTC(1900, 0, 1), Date.UTC(2100, 11, 31)); dirty = true; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (drag === null || !e.isPrimary) return; move((e.clientX - drag) * 120000 * (lat < 0 ? -1 : 1)); drag = e.clientX; });      // a pixel is two minutes; seen from the north the day runs the other way, so the shadow still follows the hand
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (!e.isPrimary) return; drag = null; dirty = true; });
addEventListener('keydown', e => {
  if (e.target.closest?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (d) { move(d * (e.shiftKey ? 3600000 : 600000)); e.preventDefault(); }
  if (e.code === 'Home') { live = true; ms = Date.now(); dirty = true; e.preventDefault(); }
});
$('rail').addEventListener('submit', e => e.preventDefault());           // Enter in the date field must not reload the page
$('date').addEventListener('input', e => {
  if (!e.target.value || !e.target.validity.valid) return;
  const off = zone(ms, lon, tzOff(ms), stdOf(ms), here).off, [y, m, d] = e.target.value.split('-').map(Number), inDay = ((ms + off * 60000) % 86400000 + 86400000) % 86400000;
  live = false; moved = true; ms = Date.UTC(y, m - 1, d) + inDay - off * 60000; dirty = true;      // the same time of day on that clock, on the chosen date
});
$('now').addEventListener('click', () => { live = !live; if (live) ms = Date.now(); dirty = false; show(); });      // a switch: on, the dial follows the clock; off, it holds the moment
function place(la, lo, by) {
  const was = lat; lat = clamp(la, -66, 66); note = '';
  if (Math.abs(lat) < 5) lat = by === 'slider' ? (la < was ? -5 : 5) : (lat < 0 ? -5 : 5);      // a flat dial cannot be made for the equator, where its gnomon would lie on the ground: the slider steps across it
  if (by === 'device' && Math.abs(la) !== Math.abs(lat)) note = `Drawn for ${Math.abs(lat)}° ${lat >= 0 ? 'N' : 'S'}, the ${Math.abs(la) > 66 ? 'furthest' : 'nearest the equator'} this dial goes; your own latitude is ${Math.abs(la).toFixed(1)}°. `;
  lon = clamp(lo, -180, 180); $('lat').value = lat; $('lon').value = lon;
  $('latv').textContent = `${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? 'N' : 'S'}`; $('lonv').textContent = `${Math.abs(lon).toFixed(1)}° ${lon >= 0 ? 'E' : 'W'}`;
  if (by) { placed = true; here = by === 'device'; } dirty = true;       // a place given by the device is the visitor's own, whatever its distance from the zone's meridian; moving a slider makes it somewhere else
}
$('lat').addEventListener('input', e => place(+e.target.value, lon, 'slider'));
$('lon').addEventListener('input', e => place(lat, +e.target.value, 'slider'));
$('place').addEventListener('click', () => {                             // only ever asked for by the visitor pressing this button
  const fail = msg => { note = msg + ' Set the latitude and longitude by hand. '; dirty = true; };
  if (!navigator.geolocation) return fail('This browser cannot say where it is.');
  navigator.geolocation.getCurrentPosition(p => place(p.coords.latitude, p.coords.longitude, 'device'), () => fail('The browser did not share a place.'), { maximumAge: 600000, timeout: 10000 });
});
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let tick = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (live && t - tick > 1000) { tick = t; ms = Date.now(); dirty = true; }      // following the clock: once a second is plenty for a shadow
  if (dirty) { dirty = false; show(); }
}
place(lat, lon); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const at = (...a) => Date.UTC(...a), near = (a, b, e) => Math.abs(a - b) < e;
  console.assert(near(sun(at(2025, 10, 3, 12)).eot, 16.45, .3) && near(sun(at(2025, 1, 11, 12)).eot, -14.2, .3), 'the equation of time has its November and February extremes', sun(at(2025, 10, 3, 12)).eot);
  console.assert(near(sun(at(2025, 5, 21, 3)).dec, 23.44, .02) && near(sun(at(2025, 2, 20, 9, 1)).dec, 0, .02), 'the sun stands at the tropic at the solstice and on the equator at the equinox');
  const g = toSun(51.48, sun(at(2025, 5, 21, 12)).dec, sunTime(at(2025, 5, 21, 12), 0));
  console.assert(near(Math.asin(g[1]) / RAD, 61.95, .1) && g[2] < 0, 'at Greenwich on midsummer noon the sun is 62 degrees up, in the south', Math.asin(g[1]) / RAD);
  const noon = shadow(tip(50), toSun(50, 10, 12)), six = shadow(tip(50), toSun(50, 23.44, 6)), south = shadow(tip(-35), toSun(-35, -10, 12));
  console.assert(near(noon[0], 0, 1e-9) && noon[2] > 0 && near(six[2], 0, 1e-9) && six[0] < 0 && south[2] < 0, 'the noon shadow lies due north (due south below the equator) and the six o\'clock line runs east and west', noon, six, south);
  const a = shadow(tip(40), toSun(40, -20, 15)), b = shadow(tip(40), toSun(40, 20, 15));
  console.assert(near(Math.atan2(a[0], a[2]), Math.atan2(b[0], b[2]), 1e-9), 'an hour line points the same way in winter and summer');
  const d = daylight(0, 0); console.assert(near(d.rise, 6, .08) && near(d.set, 18, .08) && daylight(80, 23).day && daylight(80, -23).night, 'days are twelve hours on the equator, and the pole has its long day and long night');
  const parts = gap(at(2025, 6, 1, 12), 10, 120, 60); console.assert(parts.place === 20 && parts.summer === 60 && near(parts.season, -sun(at(2025, 6, 1, 12)).eot, 1e-9), 'the gap between clock and sun splits into place, season and summer time', parts);
  console.assert(zone(0, -88, -300, -360).mine && zone(0, 151, -300, -360).off === 600 && zone(0, 151, -300, -360).name === 'A clock on UTC+10' && zone(0, -8.7, 120, 60, true).mine, 'far from your own time zone the sun is set against the nearest whole-hour zone, unless the place is your own');
  console.assert(standing(toSun(45, 0, 12)) === 'up' && standing(toSun(45, 0, 6.05)) === 'low' && standing(toSun(45, 0, 3)) === 'down', 'a sun just over the horizon is up but casts no shadow the wall can hold');
  const h = hull([[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], [.5, 0, .5]]); console.assert(h.length === 4, 'the outline of a shadow leaves out the points inside it', h);
  const wide = hull([...[-THICK, THICK].flatMap(x => [[x, 0, 0], [x, .7, .7], [x, 0, .7]])].map(p => shadow(p, toSun(45, 10, 12)))); console.assert(Math.max(...wide.map(p => p[0])) - Math.min(...wide.map(p => p[0])) > THICK * 1.9, 'at noon the shadow is as wide as the gnomon is thick');
  console.assert(hm(18.999) === '18:59' && hm(-.5) === '23:30', 'a clock shows the minute it is in, not the nearest one');
  console.log('SUNDIAL SELFTEST DONE', hm(sunTime(ms, lon)), hm(clock(ms, zone(ms, lon).off)));
}
window.sundial = { get ms() { return ms; }, set ms(v) { live = false; ms = v; dirty = true; }, place, sunTime, sun };
