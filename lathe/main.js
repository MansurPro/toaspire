// Lathe: a square stick of wood turning between two centres, and a tool that takes it down to round.
// The wood is one number per station along its length: the radius it has been cut to there.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const $ = id => document.getElementById(id);

// ---------- the wood, in units of 100 mm ----------
export const LEN = 6, N = 240, HALF = .35, FULL = HALF * Math.SQRT2, MIN = .08;      // length, stations, half the blank's side, the reach of its corners, and the least radius the tools will leave
const AROUND = 40, FREE = 4, FEED = .45, REST = 1;                                             // points round each station; how fast the tool moves in air, and in wood
export const at = i => (i / N - .5) * LEN;                                           // where station i sits along the bed
export const blank = () => new Float32Array(N + 1).fill(FULL);
// How far the wood reaches from the axis in direction `a` round it, where it has been cut to radius r: a square until the cut reaches its flats.
export const reach = (r, a) => Math.min(r, HALF / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
// The limit a round-nosed tool of nose radius R sets at a station dz along from it, its tip standing `tip` from the axis.
const under = (tip, R, dz) => Math.abs(dz) < R ? Math.max(MIN, tip + R - Math.sqrt(R * R - dz * dz)) : Infinity;
// Would the tool touch wood there?
export function bites(wood, x, tip, R) { for (let i = 0; i <= N; i++) if (wood[i] > under(tip, R, at(i) - x) + 1e-6) return true; return false; }
// Take away whatever the tool overlaps. Returns how much came off.
export function cut(wood, x, tip, R) { let took = 0; for (let i = 0; i <= N; i++) { const lim = Math.fround(under(tip, R, at(i) - x)); if (wood[i] > lim) { took += wood[i] - lim; wood[i] = lim; } } return took; }
// The patterns to turn to: radius at u, from 0 at the headstock to 1 at the tailstock.
export const PATTERNS = {
  none: null,
  taper: u => .32 - .17 * u,
  vase: u => .15 + .17 * Math.exp(-(((u - .3) / .17) ** 2)) + .07 * Math.exp(-(((u - .86) / .05) ** 2)),
  beads: u => .17 + .13 * Math.abs(Math.sin(u * Math.PI * 4)),
};
// How near the wood is to a pattern, 0 for the blank and 100 for the pattern itself; cutting too deep counts the same as leaving too much.
export function match(wood, f) { let err = 0, all = 0; for (let i = 0; i <= N; i++) { const t = f(i / N); err += Math.abs(Math.min(wood[i], FULL) - t); all += FULL - t; } return Math.max(0, Math.round(100 * (1 - err / all))); }
// How much of the length is round yet.
export const round = wood => { let n = 0; for (const r of wood) n += r <= HALF; return Math.round(100 * n / wood.length); };

// ---------- drawing ----------
const css = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
};
const canvas = $('bed');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('nogl').hidden = false; for (const id of ['rail', 'readout', 'pins']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL is not available'); }
const ground = css('--g'), ink = css('--i'), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20);
renderer.setClearColor(ground);

// The wood: a skin over the stations, lit from above so its upper side is ink and its under side is the wall, inside an ink outline.
const geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * (AROUND + 1) * 3), idx = [];
for (let i = 0; i < N; i++) for (let j = 0; j < AROUND; j++) { const a = i * (AROUND + 1) + j, b = a + AROUND + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
const vert = grow => `uniform float grow; varying vec3 n; void main() { n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * ${grow}, 1.); }`;
// Drawn in two passes, lit and unlit, so the lit part can mark the stencil: the pattern's dashes change colour where they cross it.
const face = pick => new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { grow: { value: 0 }, lit: { value: ink }, dark: { value: ground }, pick: { value: pick } }, vertexShader: vert('0.'),
  stencilWrite: !!pick, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  fragmentShader: 'uniform vec3 lit, dark; uniform float pick; varying vec3 n; void main() { bool l = dot(normalize(n), normalize(vec3(-.25, .8, .55))) > .5; if (l != (pick > .5)) discard; gl_FragColor = vec4(l ? lit : dark, 1.); \n#include <colorspace_fragment>\n }' }));
const hull = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { grow: { value: .02 }, lit: { value: ink } }, vertexShader: vert('grow'),
  fragmentShader: 'uniform vec3 lit; void main() { gl_FragColor = vec4(lit, 1.); \n#include <colorspace_fragment>\n }' }));
hull.renderOrder = -1; const stick = new THREE.Group(); stick.add(face(0), face(1), hull); scene.add(stick);
function shape(wood) {
  for (let i = 0, k = 0; i <= N; i++) for (let j = 0; j <= AROUND; j++) { const a = j / AROUND * 2 * Math.PI, r = reach(wood[i], a); pos[k++] = at(i); pos[k++] = r * Math.cos(a); pos[k++] = r * Math.sin(a); }
  geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
}

// The lathe itself, ruled: headstock and its spur, tailstock and its point, the bed.
const rule = new LineMaterial({ color: ink, linewidth: 2 });
const segs = []; const seg = (x1, y1, x2, y2) => segs.push(x1, y1, -3, x2, y2, -3), box = (x1, y1, x2, y2) => { seg(x1, y1, x2, y1); seg(x2, y1, x2, y2); seg(x2, y2, x1, y2); seg(x1, y2, x1, y1); };
box(-4.6, -1.5, -3.5, .75); box(-3.5, -.3, -3.12, .3); seg(-3.12, -.42, -3.12, .42); seg(-3.12, 0, -3, 0);          // headstock, its spindle and the spur that drives the wood
box(3.6, -1.5, 4.5, .5); box(3.2, -.16, 3.6, .16); seg(3.2, -.16, 3, 0); seg(3.2, .16, 3, 0);                       // tailstock and its point
seg(-5.2, -1.5, 5.2, -1.5); seg(-5.2, -1.72, 5.2, -1.72);                                                            // the bed
scene.add(new LineSegments2(new LineSegmentsGeometry().setPositions(segs), rule));
// The pattern, dashed above and below the axis, over everything. Two copies: an ink one, and a wall-coloured one that shows only on the lit wood.
const dashes = new LineSegmentsGeometry(), dash = new LineMaterial({ color: ink, linewidth: 2, depthTest: false, depthWrite: false }), over = new LineMaterial({ color: ground, linewidth: 2, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });
const template = new THREE.Group(); template.add(new LineSegments2(dashes, dash), new LineSegments2(dashes, over)); template.children.forEach((l, k) => { l.frustumCulled = false; l.renderOrder = 1 + k; }); scene.add(template);
// The tool: a bar with a round nose, filled.
const toolMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide, depthTest: false, depthWrite: false })); toolMesh.renderOrder = 9; scene.add(toolMesh);
function forge(R) {
  const s = new THREE.Shape(), w = Math.max(R, .07); s.moveTo(-w, -R - .05); s.absarc(0, -R, R, Math.PI, 0, true); if (w > R) { s.lineTo(w, -R - .05); }
  s.lineTo(w, -.6); s.lineTo(w + .05, -.65); s.lineTo(w + .05, -1); s.lineTo(-w - .05, -1); s.lineTo(-w - .05, -.65); s.lineTo(-w, -.6); s.closePath();
  toolMesh.geometry.dispose(); toolMesh.geometry = new THREE.ShapeGeometry(s, 16);
}

// ---------- state ----------
const GRIP = matchMedia('(pointer: coarse)').matches ? .8 : 0;                      // a finger holds the tool by its handle, so the nose is not under it
const TOOLS = { gouge: .3, parting: .06 }, still = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)').matches;
let wood = blank(), pattern = 'vase', R = TOOLS.gouge, turned = false, zoom = 60, asked = 0, away = false, shown = '', chips = 0;
const tool = { x: 0, tip: REST, side: -1 }, keys = new Set(); let aim = null, held = false, keyed = false;      // the tool, and where the hand wants it; side -1 is below the wood
const said = msg => { $('said').textContent = msg; };

function drawPattern() {
  const f = PATTERNS[pattern], p = [];
  if (f) for (let i = 0; i < N; i += 6) for (const s of [1, -1]) p.push(at(i), s * f(i / N), 0, at(i + 3), s * f((i + 3) / N), 0);
  dashes.setPositions(p.length ? p : [0, 0, 0, 0, 0, 0]); template.visible = !!f;
}
function tell() {
  let thin = Infinity; for (const r of wood) thin = Math.min(thin, r);
  const f = PATTERNS[pattern], text = `<span>${thin > HALF ? '70 mm square' : `thinnest ${Math.round(thin * 200)} mm`}</span> <span>${f ? `${match(wood, f)}% to the pattern` : `${round(wood)}% round`}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
}
// What the wood has come to, said once each time it changes.
let judged = '';
function judge() {
  const f = PATTERNS[pattern], all = round(wood) === 100; let deep = false;
  if (f) for (let i = 0; i <= N; i++) deep ||= wood[i] < f(i / N) - .02;
  const j = deep ? 'Too deep in one place, and what is off cannot be put back. The rest can still be turned true.' : f && match(wood, f) >= 92 ? 'There: the wood is at the line. Stop here.' : all ? (f ? 'Round all along. Now down to the dashed line, and no further.' : 'Round from end to end.') : '';
  if (j && j !== judged) said(judged = j);
}
function describe() {
  const f = PATTERNS[pattern];
  canvas.setAttribute('aria-label', `A wood lathe seen from the front: a square stick 600 millimetres long turning between the headstock on the left and the tailstock on the right, with a ${R > .1 ? 'round-nosed gouge' : 'narrow parting tool'} held to it. ${f ? `A dashed pattern, the ${pattern}, shows the shape to turn it to. ` : ''}Arrow keys move the tool along the wood and into it.`);
}
const pinAt = (id, x, y) => { const v = new THREE.Vector3(x, y, 0).project(camera), el = $(id); el.style.left = (v.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - v.y) / 2 * innerHeight + 'px'; };

function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3;
  const read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2;      // in a short wide window the readout sits at the foot
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom) + 10, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 10;
  const w = (side ? rail.left - 10 : innerWidth), h = Math.max(120, bottom - top), cx = w / 2, cy = top + h / 2;
  turned = h > w * 1.15;                                                  // in a tall window the lathe stands on end, headstock at the top
  const long = turned ? h : w, across = turned ? w : h; const whole = !turned && long / 10.2 >= 80;      // both stocks in the picture where that leaves the wood big enough to work
  zoom = Math.min(long / (whole ? 10.2 : 7.4), across / 3.3);      // pixels to 100 mm: the wood whole, with room for the tool under it
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); rule.resolution.set(innerWidth, innerHeight); over.resolution.set(innerWidth, innerHeight); dash.resolution.set(innerWidth, innerHeight);
  hull.material.uniforms.grow.value = 2 / zoom;
  const mx = 0, my = -.45;                                                // what sits at the middle of the band: a little below the axis, for the tool
  if (turned) { camera.up.set(-1, 0, 0); camera.left = my - cx / zoom; camera.right = my + (innerWidth - cx) / zoom; camera.top = mx + cy / zoom; camera.bottom = mx - (innerHeight - cy) / zoom; }
  else { camera.up.set(0, 1, 0); camera.left = mx - cx / zoom; camera.right = mx + (innerWidth - cx) / zoom; camera.top = my + cy / zoom; camera.bottom = my - (innerHeight - cy) / zoom; }
  camera.position.set(0, 0, 10); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  $('pins').hidden = !whole;                                   // the stocks are named only where they are in the picture
  pinAt('pinHead', -4.05, .75); pinAt('pinTail', 4.05, .5);
  render();
}
function render() {
  toolMesh.position.set(tool.x, tool.side * tool.tip, 2); toolMesh.scale.y = -tool.side;      // the nose points at the axis from whichever side the hand is on
  renderer.render(scene, camera);
}
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

// ---------- hands ----------
const point = e => { const v = new THREE.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0).unproject(camera); return { x: Math.max(-LEN / 2, Math.min(LEN / 2, v.x)), tip: Math.max(MIN, Math.abs(v.y) - GRIP), side: v.y > 0 ? 1 : -1 }; };
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* still cuts */ } held = true; aim = point(e); if (tool.tip >= REST - .01) { tool.side = aim.side; tool.x = aim.x; } else aim.side = tool.side; });      // from rest the tool is carried along in the air first, then fed in: no slanting cut on the way
canvas.addEventListener('pointermove', e => {
  if (!e.isPrimary) return; const p = point(e);
  if (held) aim = { ...p, side: tool.side };
  else if (!aim && !GRIP && tool.tip >= REST - .01) { tool.x = p.x; tool.side = p.side; }      // at rest the tool follows the pointer along the bed
});
function lift() { if (held) aim = { x: tool.x, tip: REST, side: tool.side, home: true }; held = false; }      // let go and the tool draws straight back
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || document.activeElement !== canvas || !e.key.startsWith('Arrow')) return; e.preventDefault(); keys.add(e.key); });
addEventListener('keyup', e => keys.delete(e.key));
addEventListener('blur', () => { away = true; keys.clear(); lift(); }); addEventListener('focus', () => { away = false; last = performance.now(); });

$('rail').addEventListener('change', e => {
  if (e.target.name === 'pattern') { pattern = e.target.value; drawPattern(); said(PATTERNS[pattern] ? 'Cut down to the dashed line, and no further: what is off cannot be put back.' : 'No pattern: turn what you like.'); }
  if (e.target.name === 'tool') { R = TOOLS[e.target.value]; forge(R); said(R > .1 ? 'The gouge: a round nose for long hollows and roughing the square off.' : 'The parting tool: a narrow nose for grooves and sharp shoulders.'); }
  judged = ''; tell(); describe(); render();
});
$('rail').addEventListener('submit', e => e.preventDefault());
$('fresh').addEventListener('click', () => {
  if (wood.some(r => r < FULL) && performance.now() - asked > 3000) { asked = performance.now(); return said('Press again to throw this piece away and mount a new blank.'); }
  wood = blank(); asked = 0; judged = ''; shape(wood); tell(); said('A new blank, 70 mm square. ' + (coarse ? 'Press below the wood and push up to cut.' : 'Press on the wood and hold to cut, or use the arrow keys.')); render();
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (away) return;
  if (keys.size) {                                                        // the keys move the hand itself: along the wood, and towards or away from the axis
    const sx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), sy = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
    const along = turned ? -sy : sx, inward = -tool.side * (turned ? sx : sy);      // a key moves the tool the way it points on the screen, whichever way the lathe stands
    aim = { x: Math.max(-LEN / 2, Math.min(LEN / 2, tool.x + along * 1.2 * dt)), tip: Math.max(MIN, Math.min(REST, tool.tip - inward * .6 * dt)), side: tool.side }; keyed = true;
  } else if (keyed) {                                                     // keys up: the tool stops where it is, and says where that is
    keyed = false; aim = null; said(`Tool ${Math.round((tool.x + LEN / 2) * 100)} mm from the headstock, its nose ${Math.round(tool.tip * 100)} mm from the axis. ${$('readout').textContent}.`);
  }
  if (aim) {
    const dx = aim.x - tool.x, dy = aim.tip - tool.tip, far = Math.hypot(dx, dy);
    if (far <= 1e-4) { if (aim.home) aim = null; }                          // back at rest: the hand is free again
    else {
      const go = speed => { const k = Math.min(1, speed * dt / far); return [tool.x + dx * k, tool.tip + dy * k]; };
      let [x, tip] = go(FREE); if (bites(wood, x, tip, R)) [x, tip] = go(FEED);      // wood slows the hand: it comes off at the feed, not at the speed of the pointer
      tool.x = x; tool.tip = tip;
      if (cut(wood, x, tip, R) > 0) { shape(wood); tell(); chips++; if (chips === 1) said('That is the cut. Move along the wood while you hold, and stop at the dashed line.'); else judge(); }
    }
  }
  if (!still.matches) stick.rotation.x -= dt * 2.6;                       // turned slowly enough to watch: a real lathe would be a blur
  render();
}

stick.rotation.x = Math.PI / 4; forge(R); shape(wood); drawPattern(); tell(); describe(); resize();
said(coarse ? 'Press below the wood and push up: you hold the gouge by its handle, and it cuts where its nose is. Turn the square down to the dashed line.' : 'Press on the wood and hold: the gouge cuts where you hold it. Turn the square down to the dashed line. Arrow keys work too.');
requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const w = blank(); console.assert(Math.abs(reach(w[0], Math.PI / 4) - FULL) < 1e-6 && Math.abs(reach(w[0], 0) - HALF) < 1e-9 && reach(.2, Math.PI / 4) === .2 && reach(.2, 0) === .2, 'the blank is square until a cut reaches inside its flats, and round there after');
  console.assert(!bites(w, 0, FULL + .01, .3) && bites(w, 0, FULL - .01, .3) && !bites(w, 0, .2, .3) === false, 'the tool touches wood only once its nose is inside it');
  const took = cut(w, 0, .2, .3), mid = N / 2; console.assert(took > 0 && Math.abs(w[mid] - .2) < 1e-6 && w[mid + 4] > w[mid] && w[mid + 4] < FULL && w[mid + 13] === w[0] && w[0] === Math.fround(FULL), 'a round nose leaves a hollow as deep as its tip, shallower to either side and nothing beyond its width');
  console.assert(cut(w, 0, .2, .3) === 0 && cut(w, 0, .3, .3) === 0, 'a cut already made takes nothing more, and wood cannot be put back');
  cut(w, 1, -1, .06); console.assert(Math.abs(w[Math.round((1 / LEN + .5) * N)] - MIN) < 1e-6, 'no tool goes through the middle');
  for (const [k, f] of Object.entries(PATTERNS)) if (f) { let hi = 0, lo = 9; for (let i = 0; i <= N; i++) { hi = Math.max(hi, f(i / N)); lo = Math.min(lo, f(i / N)); } console.assert(hi <= HALF && lo > MIN, `the ${k} fits inside the round the blank allows`); const done = Float32Array.from({ length: N + 1 }, (_, i) => f(i / N)); console.assert(match(done, f) === 100 && match(blank(), f) === 0 && match(done.map(r => r - .05), f) < 100, `the ${k} is matched by itself, not by the blank, and not by cutting past it`); }
  console.assert(round(blank()) === 0 && round(blank().fill(.3)) === 100, 'round is counted where the flats are gone');
  console.log('LATHE SELFTEST DONE', $('readout').textContent);
}
window.lathe = { cut, bites, match, round, reach, tool, get wood() { return wood; }, get zoom() { return zoom; }, get turned() { return turned; }, camera };
