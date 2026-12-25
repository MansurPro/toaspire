// Monochord: one plucked string, shown as the shape it makes and as the eight simple motions that add up to it.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the string ----------
const PITCH = 220, SHOWN = 8, HEARD = 14, SLOW = 1.2;                      // the open string's pitch in hertz, how many modes are drawn, how many are sounded, and how many swings a second the first mode is shown making
// How strongly a pluck at `p` of the length sets mode `n` going (the string drawn aside to a height of one).
export const strength = (n, p) => 2 / (Math.PI * Math.PI * p * (1 - p)) * Math.sin(n * Math.PI * p) / (n * n);
// A finger resting at 1/k of the length stills every mode that moves there: only multiples of k survive. k = 0 is no finger.
export const survives = (n, k) => !k || n % k === 0;
// How fast mode `n` dies away, per second: the high ones go first, which is why a plucked note mellows.
export const fade = n => .45 + .22 * n;
// The string's shape at `x` of its length, `t` seconds after the pluck, built from `modes` modes turning at `hz`.
export function shape(x, t, p, k, modes, hz) {
  let y = 0; for (let n = 1; n <= modes; n++) if (survives(n, k)) y += strength(n, p) * Math.sin(n * Math.PI * x) * Math.cos(2 * Math.PI * n * hz * t) * Math.exp(-fade(n) * t);
  return y;
}
// Which of the first eight harmonics this pluck and touch leave sounding: those at least a hundredth as strong as the open string's first.
export const sounding = (p, k) => Array.from({ length: SHOWN }, (_, i) => i + 1).filter(n => survives(n, k) && Math.abs(strength(n, p)) > .01 * Math.abs(strength(1, p)));
// The plucking point as a simple fraction j/m of the length, if it is one (m up to 8).
export function fraction(p) { for (let m = 2; m <= 8; m++) { const j = Math.round(p * m); if (j > 0 && j < m && Math.abs(p - j / m) < .006) return [j, m]; } return null; }
const NTH = ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'], PART = ['', '', 'a half', 'a third', 'a quarter'];

// ---------- drawing, in the page's own pixels ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('string');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'pins']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1);
renderer.setClearColor(ground);
const rule = new LineMaterial({ color: ink, linewidth: 2 }), MAX = 1500, STEPS = 110;
const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(new Float32Array(MAX * 6)), rule); lines.frustumCulled = false; scene.add(lines);
$('pins').innerHTML = Array.from({ length: SHOWN }, (_, i) => `<span class="pin" id="pin${i + 1}">${i + 1} · ${PITCH * (i + 1)} Hz</span>`).join('') + `<span class="pin note" id="pinSlow">each swing shown about ${Math.round(PITCH / SLOW / 10) * 10} times slower; it fades at its true pace</span>`;

// ---------- state ----------
let p = .2, k = 0, struck = 0, ringing = false, eased = 1, held = false;      // where it is plucked, where it is touched (0: nowhere), when it was plucked, whether it is moving, how far it has been drawn aside again (0 to 1), and whether a hand holds it
let lay = { x0: 0, x1: 1, sy: 0, sa: 1, top: 0, row: 1 };
const said = msg => { $('said').textContent = msg; };
function tell() {
  const pct = Math.round(p * 100), f = fraction(p), on = sounding(p, k);
  $('readout').innerHTML = `<span>Plucked ${pct}% along</span> <span>touched ${k ? PART[k] + ' along' : 'nowhere'}</span> <span>${on.length ? 'of the first eight: ' + on.join(', ') : 'nothing sounds'}</span>`;
  $('atv').textContent = pct + '%' + (f ? ` (${f[0]}/${f[1]})` : ''); $('at').setAttribute('aria-valuetext', `${pct} percent of the way along${f ? `, ${f[0]}/${f[1]}` : ''}`);
  if (!on.length) return 'This pluck and this touch leave nothing to sound: the finger stills what the pluck would start.';
  const parts = [];
  if (k) parts.push(`A finger ${PART[k]} along stops every motion that moves there; only harmonics ${k}, ${2 * k}, ${3 * k}… stand still under it and go on.${Math.max(...on.map(n => Math.abs(strength(n, p)))) < .15 * Math.abs(strength(1, p)) ? ' Faint from here: pluck nearer a bridge.' : ''}`);
  if (f) parts.push(`Plucked at ${f[0]}/${f[1]}: a pluck cannot start a motion that stands still where it pulls, so every ${NTH[f[1]]} harmonic is silent.`);
  else if (!k) parts.push(p > .4 && p < .6 ? 'Near the middle the even harmonics barely start: a hollow note.' : p < .12 || p > .88 ? 'Near a bridge they all start: a bright note.' : `Sounding, of the first eight: ${on.join(', ')}.`);
  return parts.join(' ');
}

function draw() {
  const arr = lines.geometry.attributes.instanceStart.data.array; let c = 0;
  const seg = (x1, y1, x2, y2) => { if (c >= MAX) return; arr.set([x1, -y1, 0, x2, -y2, 0], c++ * 6); };
  const { x0, x1, sy, sa, top, row } = lay, X = u => x0 + u * (x1 - x0), now = ringing ? (performance.now() - struck) / 1000 : 0;
  const aside = u => (u < p ? u / p : (1 - u) / (1 - p)) * eased, Yof = u => ringing ? shape(u, now, p, k, 40, SLOW) : aside(u);
  for (const x of [x0, x1]) seg(x, sy - sa * .5, x, sy + sa * .5);            // the two bridges
  let px = x0, py = sy;                                                   // the string itself: drawn aside in two straight runs while it waits, then the sum of its modes
  for (let i = 1; i <= STEPS; i++) { const u = i / STEPS, qx = X(u), qy = sy - Yof(u) * sa; seg(px, py, qx, qy); px = qx; py = qy; }
  if (k) { const fx = X(1 / k), fy = sy - (ringing ? 0 : aside(1 / k)) * sa; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832; seg(fx + Math.cos(a) * 7, fy + Math.sin(a) * 7, fx + Math.cos(b) * 7, fy + Math.sin(b) * 7); } }      // the finger: a ring resting on the string
  const biggest = Math.abs(strength(1, p)) || 1;
  for (let n = 1; n <= SHOWN; n++) {
    const y0 = top + (n - .5) * row, a = survives(n, k) ? strength(n, p) / biggest * row * .9 * (ringing ? Math.cos(2 * Math.PI * n * SLOW * now) * Math.exp(-fade(n) * now) : eased) : 0;
    px = x0; py = y0; for (let i = 1; i <= 60; i++) { const u = i / 60, qx = X(u), qy = y0 - Math.sin(n * Math.PI * u) * a; seg(px, py, qx, qy); px = qx; py = qy; }
  }
  lines.geometry.instanceCount = c; lines.geometry.attributes.instanceStart.data.needsUpdate = true;
  renderer.render(scene, camera);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3;      // in a short wide window the rail stands at the right
  const top = Math.max(...[...document.querySelectorAll('.intro, .readout')].map(el => el.getBoundingClientRect().bottom)) + 10, bottom = (side ? innerHeight : rail.top) - 10;
  const w = innerWidth, h = Math.max(120, bottom - top), pad = Math.max(16, Math.min(32, w * .024)), label = $('pin8').offsetWidth + 14;
  const left = pad + label, right = (side ? rail.left : w) - pad - 4, span = Math.min(right - left, h * 2.6), x0 = left + (right - left - span) / 2;      // on a very wide wall the string keeps a sensible length and stands in the middle
  lay = { x0, x1: x0 + span, sy: top + h * .2, sa: Math.min(h * .15, 80), top: top + h * .4, row: h * .6 / SHOWN };
  for (let n = 1; n <= SHOWN; n++) { const el = $('pin' + n); el.style.left = x0 - el.offsetWidth - 10 + 'px'; el.style.top = lay.top + (n - .5) * lay.row + 'px'; }
  const slow = $('pinSlow'); slow.hidden = reduce || h < 260; slow.style.maxWidth = span + 'px'; slow.style.left = lay.x1 - slow.offsetWidth + 'px'; slow.style.top = lay.sy + lay.sa * .5 + 18 + 'px';
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, innerHeight, false); rule.resolution.set(w, innerHeight);
  camera.right = w; camera.bottom = -innerHeight; camera.updateProjectionMatrix();
  draw();
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- sound: one sine for every harmonic, each dying at its own rate ----------
let actx, voices = [], mute = false;
const wake = () => { try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { mute = true; } };
function hush() {                                                       // taking the string, or changing it, stops the note that was ringing
  if (actx) { const at = actx.currentTime; for (const v of voices) { v.g.gain.cancelScheduledValues(at); v.g.gain.setTargetAtTime(0, at, .01); v.o.stop(at + .1); } } voices = [];
  if (ringing) { ringing = false; eased = 1; }
}
function sound() {
  wake(); if (!actx) return; const at = actx.currentTime;
  try {
    for (let n = 1; n <= HEARD; n++) {
      // ponytail: heard at the bridge, where the string's push goes as n times its swing, so the spectrum falls as 1/n and a bright pluck sounds bright; one fixed scale, never levelled per pluck
      const level = survives(n, k) ? Math.abs(strength(n, p)) * n * .1 : 0; if (level < 1e-4) continue;
      const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = PITCH * n; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + .004); g.gain.setTargetAtTime(0, at + .004, 1 / fade(n));
      o.connect(g).connect(actx.destination); o.start(at); o.stop(at + 9); voices.push({ o, g });
    }
  } catch { mute = true; }
}
function pluck() { hush(); sound(); if (!reduce) { ringing = true; struck = performance.now(); } said(tell() + (mute ? ' (This browser gave no sound.)' : '')); draw(); }

// ---------- hands ----------
$('rail').addEventListener('submit', e => e.preventDefault());
for (const r of document.querySelectorAll('input[name=touch]')) r.addEventListener('change', () => { k = +r.value; hush(); said(tell()); draw(); });
$('at').addEventListener('input', e => { p = e.target.value / 100; hush(); tell(); draw(); });
$('at').addEventListener('change', () => { if (fraction(p) || k) said(tell()); });
$('pluck').addEventListener('click', pluck);
// Take the string anywhere along its length, slide to choose the place, and let go to pluck it there.
const along = e => Math.max(.04, Math.min(.96, (e.clientX - lay.x0) / (lay.x1 - lay.x0))), onString = e => Math.abs(e.clientY - lay.sy) <= lay.sa + 40 && e.clientX > lay.x0 - 20 && e.clientX < lay.x1 + 20;
const take = e => { p = along(e); $('at').value = Math.round(p * 100); tell(); draw(); };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || !onString(e)) return; held = true; canvas.setPointerCapture(e.pointerId); wake(); hush(); take(e); });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = held ? 'grabbing' : onString(e) ? 'grab' : ''; if (held && e.isPrimary) take(e); });
canvas.addEventListener('pointerup', () => { if (held) { held = false; pluck(); } }); canvas.addEventListener('pointercancel', () => { held = false; });

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (ringing) { if (now - struck > 7000) { ringing = false; eased = 0; } draw(); }      // once the sound has gone the string is drawn aside again, over a third of a second
  else if (eased < 1) { eased = Math.min(1, eased + dt / .3); draw(); }
}
$('at').value = Math.round(p * 100); tell(); resize(); requestAnimationFrame(frame);
said('Press Pluck, or take the string and let go, to hear it. The eight lines are the simple motions that add up to its shape.');

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const zero = v => Math.abs(v) < 1e-9;
  console.assert(zero(strength(2, .5)) && zero(strength(4, .5)) && zero(strength(3, 1 / 3)) && Math.abs(strength(1, .5)) > Math.abs(strength(3, .5)), 'a pluck at 1/m leaves every m-th mode still, and the first mode is the strongest');
  console.assert(survives(6, 3) && !survives(4, 3) && survives(5, 0), 'a finger at 1/k leaves only the multiples of k');
  console.assert(Math.abs(shape(.2, 0, .2, 0, 400, 1) - 1) < .01 && Math.abs(shape(.6, 0, .2, 0, 400, 1) - .5) < .01, 'added together, the modes make the two straight runs of the string drawn aside');
  console.assert(Math.abs(shape(.3, 1, .2, 0, 40, 1)) < Math.abs(shape(.3, 0, .2, 0, 40, 1)) && fade(8) > fade(1), 'the motion dies away, the high modes first');
  console.assert(zero(shape(1 / 3, .37, .2, 3, 40, 1)), 'a touched string stands still under the finger');
  console.assert(sounding(.25, 4).length === 0 && sounding(.5, 2).length === 0 && sounding(.2, 0).join() === '1,2,3,4,6,7,8' && sounding(.2, 3).join() === '3,6', 'what is listed as sounding is what sounds: nothing when the finger stills all the pluck starts');
  console.assert(fraction(.2).join() === '1,5' && fraction(.8).join() === '4,5' && fraction(.5).join() === '1,2' && fraction(.23) === null, 'the plucking point is named when it is a simple fraction');
  console.log('MONOCHORD SELFTEST DONE', $('readout').textContent);
}
window.monochord = { strength, survives, fade, shape, sounding, fraction };
