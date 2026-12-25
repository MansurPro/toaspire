// Ripple Tank: two droppers tap the water in step; where one's crest always meets the other's trough the water stays still.
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the water ----------
const SPEED = 48;                                                        // how fast a ring spreads, in pixels a second: slow enough that no point flashes more than twice a second at the shortest wavelength
// How many quiet lines two droppers `apart` make: one for every odd half wavelength that fits between them, on each side of the middle.
export const quiet = (apart, wave) => 2 * Math.max(0, Math.ceil(apart / wave - .5));

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('tank');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'drops']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const u = { uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uWave: { value: 56 }, uPhase: { value: 0 }, uLines: { value: 1 }, uDpr: { value: 1 }, uH: { value: 1 }, uG: { value: css('--g') }, uI: { value: css('--i') } };
const water = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: u,
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    uniform vec2 uA, uB; uniform float uWave, uPhase, uLines, uDpr, uH; uniform vec3 uG, uI;
    void main() {
      vec2 p = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uDpr;           // page pixels, from the top left like the droppers
      float ra = distance(p, uA), rb = distance(p, uB), k = 6.2831853 / uWave;
      float aa = inversesqrt(1. + ra / uWave), ab = inversesqrt(1. + rb / uWave);      // a ring thins as it spreads
      float h = aa * cos(k * ra - uPhase) + ab * cos(k * rb - uPhase) - .5 * (aa + ab);      // a crest is water standing above half of full height
      float ink = smoothstep(-1., 1., h / max(fwidth(h), 1e-5));
      float g = cos(3.14159265 * (ra - rb) / uWave);                      // nought along every quiet line
      float gd = abs(g) / max(length(vec2(dFdx(g), dFdy(g))), 1e-5);      // how many device pixels from the line
      ink = max(ink, uLines * step(abs(aa - ab), .5 * (aa + ab)) * (1. - smoothstep(uDpr - .5, uDpr + .5, gd)));      // ruled two pixels wide, and only where no crest can stand on it
      gl_FragColor = vec4(mix(uG, uI, ink), 1.);
      #include <colorspace_fragment>
    }`,
}));
const scene = new THREE.Scene().add(water), camera = new THREE.Camera();

// ---------- state ----------
let wave = 56, phase = 0, running = !reduce, lines = true;
const A = { x: 0, y: 0, el: $('dropA') }, B = { x: 0, y: 0, el: $('dropB') };
const said = msg => { $('said').textContent = msg; };
let moved = false, chrome = [];                                         // whether the visitor has moved a dropper yet, and the rectangles of the placards
function tell() {
  const apart = Math.hypot(A.x - B.x, A.y - B.y), n = quiet(apart, wave), by = (Math.floor(apart / wave * 10) / 10).toFixed(1), count = n ? n + ' quiet lines' : 'no quiet lines';
  $('readout').innerHTML = `<span>Droppers ${by} wavelengths apart</span> <span>${count}</span>`;
  $('wavev').textContent = wave + ' px'; $('wave').setAttribute('aria-valuetext', `${wave} pixels, ${count}`);
  return `Droppers ${by} wavelengths apart, ${count}.`;
}
// Keep a dropper on open water: inside the window, and out from under every placard through its nearest edge.
export function clear(d, rects = chrome, w = innerWidth, h = innerHeight) {
  d.x = Math.max(28, Math.min(w - 28, d.x)); d.y = Math.max(28, Math.min(h - 28, d.y));
  for (const r of rects) {
    if (d.x <= r.left || d.x >= r.right || d.y <= r.top || d.y >= r.bottom) continue;
    const ways = [[r.left, d.y, d.x - r.left], [r.right, d.y, r.right - d.x], [d.x, r.top, d.y - r.top], [d.x, r.bottom, r.bottom - d.y]].filter(([x, y]) => x >= 28 && x <= w - 28 && y >= 28 && y <= h - 28).sort((p, q) => p[2] - q[2]);
    if (ways[0]) [d.x, d.y] = ways[0];
  }
}
function draw() {
  for (const d of [A, B]) { clear(d); d.el.style.left = d.x + 'px'; d.el.style.top = d.y + 'px'; }
  u.uA.value.set(A.x, A.y); u.uB.value.set(B.x, B.y); u.uWave.value = wave; u.uPhase.value = phase; u.uLines.value = +lines;
  renderer.render(scene, camera);
}
function place() {                                                      // the droppers start side by side in the middle of the open water between the chrome
  const rail = document.querySelector('.rail').getBoundingClientRect(), top = Math.max(...chrome.filter(r => r.top < innerHeight / 2 && r.left < innerWidth / 2).map(r => r.bottom), 0);
  const cx = innerWidth / 2, cy = (top + rail.top) / 2, half = Math.min(wave * 1.5, cx - 40);
  A.x = cx - half; B.x = cx + half; A.y = B.y = cy;
}
function resize() {
  const k = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(k); renderer.setSize(innerWidth, innerHeight, false);
  u.uDpr.value = k; u.uH.value = innerHeight * k;
  chrome = [...document.querySelectorAll('.intro, .readout, .rail')].map(el => { const r = el.getBoundingClientRect(); return { left: r.left - 30, right: r.right + 30, top: r.top - 30, bottom: r.bottom + 30 }; });
  if (!moved) place();
  tell(); draw();
}
addEventListener('resize', resize);

// ---------- hands ----------
$('rail').addEventListener('submit', e => e.preventDefault());
let grip = null;                                                        // the dropper in hand, and where on it the pointer took hold
const take = (d, e, el) => { if (!e.isPrimary) return; moved = true; grip = { d, x: e.clientX - d.x, y: e.clientY - d.y }; el.setPointerCapture(e.pointerId); };
const drag = e => { if (!grip || !e.isPrimary) return; grip.d.x = e.clientX - grip.x; grip.d.y = e.clientY - grip.y; tell(); draw(); };
for (const d of [A, B]) {
  d.el.addEventListener('pointerdown', e => take(d, e, d.el));
  d.el.addEventListener('keydown', e => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!step || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); moved = true; const by = e.shiftKey ? 2 : 10; d.x += step[0] * by; d.y += step[1] * by; draw(); said(tell());
  });
}
// A press on the water brings the nearer dropper under the pointer and starts the drag: it teaches the wall on touch and fetches a stray dropper.
canvas.addEventListener('pointerdown', e => { const d = Math.hypot(e.clientX - A.x, e.clientY - A.y) <= Math.hypot(e.clientX - B.x, e.clientY - B.y) ? A : B; d.x = e.clientX; d.y = e.clientY; take(d, e, canvas); tell(); draw(); });
for (const el of [A.el, B.el, canvas]) { el.addEventListener('pointermove', drag); for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => { grip = null; }); }
$('wave').addEventListener('input', e => { wave = +e.target.value; if (!moved) place(); tell(); draw(); });
$('lines').addEventListener('click', () => { lines = !lines; $('lines').setAttribute('aria-pressed', lines); draw(); said(lines ? 'Quiet lines ruled: along each one a crest from one dropper always meets a trough from the other.' : 'Quiet lines rubbed out. The channels are still there in the water.'); });
function setRunning(on, msg) { running = on; $('run').textContent = on ? 'Stop' : 'Run'; said(msg); }
$('run').addEventListener('click', () => setRunning(!running, running ? 'Water stopped. The quiet lines do not depend on the moment you stop it.' : 'Running.'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (!running) return;
  phase = (phase + 2 * Math.PI * SPEED / wave * dt) % (2 * Math.PI); draw();
}
$('wave').value = wave; resize(); document.fonts?.ready.then(resize); requestAnimationFrame(frame);
setRunning(running, reduce ? 'The water is stopped. Drag a dropper, or press Run.' : 'Drag either dropper, or press anywhere on the water, and watch the quiet lines fan out.');

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(quiet(20, 56) === 0 && quiet(30, 56) === 2 && quiet(56, 56) === 2 && quiet(85, 56) === 4 && quiet(196, 56) === 6, 'a quiet line for each odd half wavelength that fits between the droppers, on both sides');
  let agree = true; for (let d = 10; d < 600; d += 7) { let n = 0; while ((n + .5) * 41 < d) n++; if (2 * n !== quiet(d, 41)) agree = false; }
  console.assert(agree, 'counting the odd half wavelengths one by one gives the same number');
  const stray = { x: 120, y: 520 }, box = [{ left: 0, right: 400, top: 500, bottom: 600 }]; clear(stray, box, 800, 600);
  console.assert(stray.y === 500 && stray.x === 120, 'a dropper left under a placard comes out through its nearest edge that is still in the window');
  const corner = { x: -50, y: 9999 }; clear(corner, [], 800, 600); console.assert(corner.x === 28 && corner.y === 572, 'and never leaves the window');
  console.log('RIPPLE SELFTEST DONE', $('readout').textContent);
}
window.ripple = { quiet, clear, A, B };
