// Orrery: where the planets are on a date, and what that means for the sky from Earth.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, RAD = Math.PI / 180;

// ---------- the sums ----------
// JPL's approximate elements (J2000 ecliptic, valid 1800 to 2050), https://ssd.jpl.nasa.gov/planets/approx_pos.html, Table 1:
// semi-major axis (au), eccentricity, inclination, mean longitude, longitude of perihelion, longitude of the node (degrees), then each one's change per century.
export const PLANETS = [
  ['Mercury', 0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  ['Venus', 0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  ['Earth', 1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],      // strictly the Earth-Moon barycentre
  ['Mars', 1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  ['Jupiter', 5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  ['Saturn', 9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  ['Uranus', 19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  ['Neptune', 30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
];
const EARTH = PLANETS[2];
export const julian = ms => ms / 86400000 + 2440587.5;                    // ponytail: clock time is used as ephemeris time; the 70 seconds between them move nothing visibly
const wrap = d => ((d % 360) + 540) % 360 - 180;
// Where a planet is around the Sun, in au, in the plane of Earth's orbit. Give `around` (radians) to get a point of its orbit instead of the planet itself.
export function helio(p, jd, around) {
  const T = (jd - 2451545) / 36525, [a, e, I, L, peri, node] = [1, 2, 3, 4, 5, 6].map(k => p[k] + p[k + 6] * T);
  let E = around;
  if (E === undefined) { const M = wrap(L - peri) * RAD; E = M + e * Math.sin(M); for (let k = 0; k < 8; k++) E += (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E)); }      // Kepler's equation, by Newton's method
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), w = (peri - node) * RAD, O = node * RAD, i = I * RAD;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  return [(cw * cO - sw * sO * ci) * x + (-sw * cO - cw * sO * ci) * y, (cw * sO + sw * cO * ci) * x + (-sw * sO + cw * cO * ci) * y, sw * si * x + cw * si * y];
}
// The sky from Earth: for every other planet, its angle from the Sun along the ecliptic (east is positive) and its distance in au.
export function sky(jd) {
  const E = helio(EARTH, jd), sun = Math.atan2(-E[1], -E[0]);
  return PLANETS.filter(p => p !== EARTH).map(p => { const P = helio(p, jd); return { name: p[0], elong: wrap((Math.atan2(P[1] - E[1], P[0] - E[0]) - sun) / RAD), dist: Math.hypot(P[0] - E[0], P[1] - E[1], P[2] - E[2]) }; });
}
// What an angle from the Sun means for someone looking up. East of the Sun sets after it; more than a quarter of the sky west of it rises before midnight.
export const when = e => { const a = Math.abs(e); return a < 15 ? 'glare' : a > 165 ? 'night' : a < 25 ? (e > 0 ? 'dusk' : 'dawn') : e > 0 ? 'evening' : e < -90 ? 'late' : 'morning'; };
const PHRASE = { glare: 'lost in the Sun\'s glare', night: 'up all night', dusk: 'low in the dusk after sunset', dawn: 'low in the dawn before sunrise', evening: 'in the evening sky', late: 'rising in the late evening and up until dawn', morning: 'in the morning sky' };
const LEADS = [['evening', 'After sunset'], ['dusk', 'Low in the dusk'], ['night', 'Up all night'], ['late', 'From late evening until dawn'], ['morning', 'Before sunrise'], ['dawn', 'Low in the dawn'], ['glare', 'Lost in the Sun\'s glare']];
const AID = { Uranus: ' It needs binoculars.', Neptune: ' It needs a telescope.' };
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// One sentence for the five planets you can see without help, and a word about the two you cannot.
export function tonight(s) {
  const by = k => s.filter(p => !AID[p.name] && when(p.elong) === k).map(p => p.name);
  return LEADS.filter(([k]) => by(k).length).map(([k, lead]) => `${lead}: ${list(by(k))}.`).join(' ') + ' Uranus and Neptune need binoculars or a telescope.';
}
const light = au => { const m = au * 8.3168; return m < 100 ? `${m.toFixed(0)} light-minutes` : `${(m / 60).toFixed(1)} light-hours`; };
const line = p => `${p.name} is ${Math.abs(p.elong).toFixed(0)}° ${p.elong > 0 ? 'east' : 'west'} of the Sun, ${PHRASE[when(p.elong)]}; ${p.dist.toFixed(2)} au from Earth, ${light(p.dist)}.${AID[p.name] || ''}`;

// ---------- drawing: orbits and sight lines are ruled in three.js; the Sun, the planets and the strip are page elements ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('plan');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { /* the strip and the sentence still work without the plan */ }
const noGl = renderer ? '' : 'The plan needs WebGL, which this browser is not offering; the strip still shows the sky. ';
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .01, 2000);
const rule = new LineMaterial({ color: css('--i'), linewidth: 2 }), dash = new LineMaterial({ color: css('--i'), linewidth: 2, dashed: true, dashSize: 1, gapSize: 1 });
renderer?.setClearColor(css('--g'));
const flat = ([x, y, z]) => [x, z, -y];                                  // ecliptic north is up; seen from above the planets go round anticlockwise
const SEG = 180, orbits = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(PLANETS.length * SEG * 6)), rule); orbits.frustumCulled = false; scene.add(orbits);
const sight = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(12)), dash); sight.frustumCulled = false; scene.add(sight);      // Earth to the Sun (the strip's nought), and Earth to the planet you picked
let orbitJd = -1e9;
function ruleOrbits(jd) {                                                // ponytail: orbits are redrawn only after a ten-year jump; in that time they shift by less than the line is wide
  if (Math.abs(jd - orbitJd) < 3652) return; orbitJd = jd;
  const arr = orbits.geometry.attributes.instanceStart.data.array; let o = 0;
  for (const p of PLANETS) for (let k = 0; k < SEG; k++) { arr.set(flat(helio(p, jd, k / SEG * 2 * Math.PI)), o); arr.set(flat(helio(p, jd, (k + 1) / SEG * 2 * Math.PI)), o + 3); o += 6; }
  orbits.geometry.attributes.instanceStart.data.needsUpdate = true;
}

const bodies = $('bodies'), strip = $('strip'), dots = {}, marks = {};
const button = (cls, name, parent) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = `<i></i><span>${name}</span>`; parent.append(b); return b; };
const sunDot = document.createElement('div'); sunDot.className = 'body sun'; sunDot.innerHTML = '<i></i><span>Sun</span>'; bodies.append(sunDot);
for (const p of PLANETS) {
  const faint = AID[p[0]] ? ' faint' : '', b = dots[p[0]] = button('body' + (p === EARTH ? ' home' : faint), p[0], bodies);
  b.addEventListener('click', () => pick(p[0])); b.addEventListener('focus', () => pick(p[0], true));
  if (p === EARTH) continue;
  const m = marks[p[0]] = button('mark' + faint, p[0], strip);
  m.addEventListener('click', () => pick(p[0])); m.addEventListener('focus', () => pick(p[0], true));
}

// ---------- state ----------
const MIN = julian(new Date(1800, 0, 1).getTime()), MAX = julian(new Date(2050, 11, 31, 23, 59).getTime());      // by the visitor's own calendar, like the date field
const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), day = j => fmt.format((j - 2440587.5) * 86400000);
const now = () => julian(Date.now());
let jd = now(), wide = false, span = 1.72, playing = false, picked = null, dirty = true, stepT = 0, note = '', drag = null, hush = false, stepped = false, order = '';
const say = $('said');
function setDate(v) {
  const c = clamp(v, MIN, MAX); note = c === v ? '' : 'These sums are only good from 1800 to 2050, so time stops here. '; if (note) stop();      // the note stays until time next moves
  jd = c; dirty = true;
}
function pick(name, byFocus) { picked = name; hush = !!byFocus; dirty = true; }       // a focused button already speaks its own label, so the status line keeps quiet for that one change
function settle() { say.textContent = ''; dirty = true; }                               // time has stopped moving: let the status line speak once
function stop() { if (playing) { playing = false; $('play').setAttribute('aria-pressed', 'false'); settle(); } }

const band = { w: 1, h: 1, cx: 0, cy: 0 }, ELEV = 52 * RAD, v = new THREE.Vector3(), rect = sel => document.querySelector(sel).getBoundingClientRect();
function frameView() {
  const dock = rect('.dock'), side = dock.top < innerHeight * .3, top = rect('.intro').bottom, bottom = side ? rect('.readout').top : dock.top, right = side ? dock.left : innerWidth;      // on a short wide window the dock stands at the right
  band.w = Math.max(120, right - 24); band.h = Math.max(100, bottom - Math.max(top, side ? 0 : rect('.readout').bottom) - 24); band.cx = right / 2; band.cy = bottom - 12 - band.h / 2;
  renderer?.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer?.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; for (const m of [rule, dash]) m.resolution.set(innerWidth, innerHeight);
  dirty = true;
}
function aim() {                                                         // far enough back that a circle of `span` au fits the free band, seen from 52 degrees up
  const tan = Math.tan(camera.fov * RAD / 2), d = Math.max(span / (tan * camera.aspect * band.w / innerWidth), span * Math.sin(ELEV) / (tan * band.h / innerHeight)) * 1.07;
  camera.position.set(0, d * Math.sin(ELEV), d * Math.cos(ELEV)); camera.lookAt(0, 0, 0); camera.near = d / 50; camera.far = d * 4;
  camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - band.cx, innerHeight / 2 - band.cy, innerWidth, innerHeight);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
const screen = p => { v.set(...p).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
const place = (el, [x, y]) => { el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; };
function show() {
  ruleOrbits(jd); aim();
  const sun = screen([0, 0, 0]), pxAu = screen([1, 0, 0])[0] - sun[0], k = clamp(1.25 - span / 8, .28, 1), disc = 17.6 * k, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  bodies.style.setProperty('--k', k.toFixed(3)); sunDot.style.translate = `${(sun[0] - 14.4 * k).toFixed(1)}px calc(${sun[1].toFixed(1)}px - 50%)`; sunDot.lastChild.hidden = span > 3;      // anchored on the disc's centre, not on the middle of disc and name
  const where = Object.fromEntries(PLANETS.map(p => [p[0], flat(helio(p, jd))]));
  for (const p of PLANETS) {
    const d = dots[p[0]], reach = p[1] * pxAu, small = reach < 30;      // too close to the Sun on screen for a name: a bare disc, and none at all once its orbit is smaller than the disc
    d.hidden = p[1] > span * 1.15 || reach < disc * .9; if (d.hidden) continue;
    const [x, y] = screen(where[p[0]]);
    d.classList.toggle('small', small); d.lastChild.hidden = small; d.classList.toggle('left', !small && x < sun[0] - 4); d.classList.toggle('picked', picked === p[0]);
    if (small) d.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${y.toFixed(1)}px - 50%)`; else place(d, [x, y]);
  }
  const target = picked && picked !== 'Earth' ? where[picked] : where.Earth;                           // the two sight lines, dashed at a steady length on screen whatever the view
  sight.geometry.setPositions([...where.Earth, 0, 0, 0, ...where.Earth, ...target]); sight.computeLineDistances(); dash.dashScale = 1 / (span * .018);

  const s = sky(jd).sort((a, b) => a.elong - b.elong), W = strip.clientWidth, rows = matchMedia('(max-width: 760px)').matches ? [-9, -9, -9, -9] : [-9, -9, -9];      // a phone's strip is taller, with a fourth row for names
  if (s.map(p => p.name).join() !== order && !strip.contains(document.activeElement)) { order = s.map(p => p.name).join(); strip.append(...s.map(p => marks[p.name])); }      // tab order follows the strip, left to right
  for (const p of s) {                                                  // every dot sits on the rule; a name climbs to the lowest row that has room for it, and stays inside the strip
    const m = marks[p.name], w = m.lastChild.offsetWidth, x = (p.elong + 180) / 360 * W, c = clamp(x, w / 2 + 2, W - w / 2 - 2);
    let r = rows.findIndex(right => right + 8 <= c - w / 2); if (r < 0) r = rows.indexOf(Math.min(...rows));
    rows[r] = c + w / 2;
    m.style.left = (x / W * 100).toFixed(2) + '%'; m.style.setProperty('--stem', (.85 + r * 1.4) + 'rem'); m.style.setProperty('--dx', (c - x).toFixed(1) + 'px'); m.classList.toggle('picked', picked === p.name);
    m.setAttribute('aria-label', line(p)); dots[p.name].setAttribute('aria-label', line(p));
  }
  dots.Earth.setAttribute('aria-label', 'Earth: this is where you are standing.');
  $('readout').textContent = day(jd);
  if (document.activeElement !== $('date')) $('date').value = new Date((jd - 2440587.5) * 86400000).toLocaleDateString('sv');      // the Swedish form is year-month-day, which is what a date field takes
  const chosen = s.find(p => p.name === picked), text = noGl + note + (stepped ? day(jd) + '. ' : '') + (picked === 'Earth' ? 'Earth: this is where you are standing. ' + tonight(s) : chosen ? line(chosen) : tonight(s));
  say.setAttribute('aria-live', hush || playing || drag !== null ? 'off' : 'polite'); hush = stepped = false;      // while time is running or being dragged the line changes too fast to be read out
  if (say.textContent !== text) say.textContent = text;
  renderer?.render(scene, camera);
}

// ---------- hands ----------
let moved = 0;
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; drag = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); stop(); });
canvas.addEventListener('pointermove', e => { if (drag === null || !e.isPrimary) return; moved += Math.abs(e.clientX - drag); setDate(jd + (e.clientX - drag) * (wide ? 8 : 1)); drag = e.clientX; });      // a pixel is a day, or eight with all the planets in view
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (drag === null || !e.isPrimary) return; drag = null; if (moved < 4) picked = null; settle(); });      // a tap on empty wall lets go of the picked planet; a drag keeps it
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;                        // browser shortcuts keep their meaning
  if (e.target.closest?.('input')) return;
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.code];
  if (d) { stop(); stepped = true; setDate(jd + d * (e.shiftKey ? 30 : 1)); e.preventDefault(); }
  if (e.code === 'Home') { stop(); stepped = true; setDate(now()); e.preventDefault(); }
  if (e.code === 'Escape') pick(null);
});
$('date').addEventListener('input', e => { if (!e.target.value || !e.target.validity.valid) return; stop(); setDate(julian(Date.parse(e.target.value + 'T12:00:00'))); });      // a half-typed year is not a date yet
$('date').addEventListener('change', e => { const t = Date.parse(e.target.value + 'T12:00:00'); if (!isNaN(t) && !e.target.validity.valid) { stop(); setDate(julian(t)); } });      // a finished date outside the range stops at its edge, with a note
$('date').addEventListener('blur', () => { dirty = true; });
$('rail').addEventListener('submit', e => e.preventDefault());           // Enter in the date field must not reload the page
$('today').addEventListener('click', () => { stop(); pick(null); setDate(now()); });
$('play').addEventListener('click', () => { if (playing) return stop(); playing = true; $('play').setAttribute('aria-pressed', 'true'); if (jd >= MAX - 1) setDate(now()); });
$('wide').addEventListener('click', () => { wide = !wide; $('wide').setAttribute('aria-pressed', wide); dirty = true; });
addEventListener('resize', frameView);
document.fonts?.ready.then(frameView);
new ResizeObserver(frameView).observe(document.querySelector('.dock'));      // the placard grows when its sentence runs to another line

let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t;
  const goal = wide ? 31.5 : 1.72;
  if (span !== goal) { span = reduce || Math.abs(Math.log(span / goal)) < .002 ? goal : span * Math.exp(Math.log(goal / span) * (1 - Math.exp(-dt * 5))); dirty = true; }      // the view eases in and out by ratio, so the inner planets do not vanish in one frame
  if (playing) { const rate = wide ? 160 : 14; if (!reduce) setDate(jd + rate * dt); else if ((stepT += dt) >= 1) { stepT = 0; setDate(jd + rate); } }
  if (dirty) { dirty = false; show(); }
}
frameView(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const at = (...d) => julian(Date.UTC(...d)), lon = (p, j) => wrap(Math.atan2(helio(p, j)[1], helio(p, j)[0]) / RAD), find = (j, n) => sky(j).find(p => p.name === n);
  console.assert(Math.abs(lon(EARTH, 2451545) - 100.38) < .05, 'Earth sits where the almanac puts it at J2000', lon(EARTH, 2451545));
  const gc = at(2020, 11, 21, 18), sep = Math.abs(wrap(find(gc, 'Jupiter').elong - find(gc, 'Saturn').elong));
  console.assert(sep < .4, 'Jupiter and Saturn meet on 21 December 2020', sep);
  console.assert(Math.abs(find(at(2020, 9, 13, 23), 'Mars').elong) > 179, 'Mars is opposite the Sun on 13 October 2020', find(at(2020, 9, 13, 23), 'Mars').elong);
  console.assert(Math.abs(find(at(2022, 0, 9, 1), 'Venus').elong) < .6, 'Venus passes between us and the Sun on 9 January 2022', find(at(2022, 0, 9, 1), 'Venus').elong);
  console.assert(Math.abs(find(at(2012, 5, 6, 1), 'Venus').elong) < .3 && Math.abs(find(at(2019, 10, 11, 15), 'Mercury').elong) < .3, 'the 2012 transit of Venus and the 2019 transit of Mercury fall on their days');
  console.assert(Math.abs(Math.hypot(...helio(PLANETS[4], at(2023, 0, 21))) - 4.951) < .01, 'Jupiter is at perihelion distance in January 2023', Math.hypot(...helio(PLANETS[4], at(2023, 0, 21))));
  console.assert(['evening', 'morning', 'glare', 'night', 'late', 'dusk', 'dawn'].join() === [40, -40, 5, -175, -126, 20, -20].map(when).join(), 'each stretch of sky has its name', [40, -40, 5, -175, -126, 20, -20].map(when));
  const t = tonight([{ name: 'Venus', elong: 40 }, { name: 'Mars', elong: -80 }, { name: 'Jupiter', elong: -126 }, { name: 'Uranus', elong: 60 }]);
  console.assert(t === 'After sunset: Venus. From late evening until dawn: Jupiter. Before sunrise: Mars. Uranus and Neptune need binoculars or a telescope.', t);
  console.log('ORRERY SELFTEST DONE', tonight(sky(jd)));
}
window.orrery = { setDate, julian, sky, pick, get jd() { return jd; } };
