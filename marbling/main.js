// Marbling: every pixel asks "where did this bit of the bath come from?" by undoing each drop and stroke in reverse order.
// Nothing is simulated and nothing is stored as pixels: the sheet is an exact function of the list of moves.
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('tray'), gl = canvas.getContext('webgl2', { antialias: false });
if (!gl) { $('nogl').hidden = false; for (const id of ['rail', 'readout']) $(id).hidden = true; document.querySelector('.intro').hidden = true; throw new Error('WebGL 2 is not available'); }

// ---------- the two moves, as plain maths (mirrored in the shader below) ----------
// A drop of radius r at c pushes everything already on the bath outward so no ink is lost. Undoing it pulls a point back in.
export function undoDrop(p, c, r) {
  const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy), k = Math.sqrt(Math.max(l * l - r * r, 0)) / Math.max(l, 1e-9);
  return [c[0] + dx * k, c[1] + dy * k];
}
export function redoDrop(p, c, r) {
  const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy), k = Math.sqrt(l * l + r * r) / Math.max(l, 1e-9);
  return [c[0] + dx * k, c[1] + dy * k];
}
// A tine dragged from a to b carries nearby ink with it; the pull fades with distance from the stroke. A comb is five tines side by side.
const TINE_GAP = .075;
export function undoStroke(p, a, b, pull, reach, tines = 1) {
  const abx = b[0] - a[0], aby = b[1] - a[1], len = Math.hypot(abx, aby) || 1e-9, mx = abx / len, my = aby / len;
  let s = 0;
  for (let k = 0; k < tines; k++) {
    const off = (k - (tines - 1) / 2) * TINE_GAP, ax = a[0] - my * off, ay = a[1] + mx * off;
    const t = clamp((p[0] - ax) * mx + (p[1] - ay) * my, 0, len);
    s += pull * reach / (Math.hypot(p[0] - ax - mx * t, p[1] - ay - my * t) + reach);
  }
  return [p[0] - mx * s, p[1] - my * s];
}

// ---------- GL ----------
const VS = `#version 300 es
in vec2 p; out vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
// The loop below has no branches and no early exit on purpose: with uniform control flow fwidth() is defined, and
// fwidth of the undone distance is exactly one screen pixel's worth of it, however much later moves have stretched the ink.
const FS = `#version 300 es
precision highp float;
uniform sampler2D uOps, uBase;
uniform int uCount; uniform float uAspect, uBaseAspect; uniform bool uHasBase; uniform vec3 uPaper;
in vec2 vUv; out vec4 o;
void main(){
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  vec3 col = vec3(0.); float a = 0.;
  for (int i = uCount - 1; i >= 0; i--) {                      // newest move first
    vec4 A = texelFetch(uOps, ivec2(i, 0), 0), B = texelFetch(uOps, ivec2(i, 1), 0);
    float drop = 1. - step(.5, A.x);
    // as a drop: centre A.yz, radius A.w, pigment B.rgb
    vec2 d = p - A.yz; float l = length(d), r = A.w, w = max(fwidth(l), 1e-6);                 // a full pixel of band: hair-thin filaments fade instead of breaking into dashes
    float k = drop * (1. - smoothstep(r - w, r + w, l)) * (1. - a);
    col += B.rgb * k; a += k;
    vec2 pd = A.yz + d * (sqrt(max(l * l - r * r, 0.)) / max(l, 1e-5));
    // as a stroke: from A.yz to B.xy, pull B.z, reach A.w, B.w tines side by side
    vec2 ab = B.xy - A.yz; float len = max(length(ab), 1e-5); vec2 m = ab / len, nrm = vec2(-m.y, m.x);
    float comb = step(1.5, B.w), s = 0.;
    for (int t = 0; t < 5; t++) {
      vec2 a0 = A.yz + nrm * (float(t) - 2.) * ${TINE_GAP} * comb;
      float u = clamp(dot(p - a0, m), 0., len);
      s += mix(float(t == 2), 1., comb) * A.w / (length(p - (a0 + m * u)) + A.w);
    }
    p = mix(p - m * B.z * s, pd, drop);
  }
  vec3 paper = uPaper;
  if (uHasBase) { vec2 q = vec2(p.x / uBaseAspect, p.y); if (q.x >= 0. && q.x <= 1. && q.y >= 0. && q.y <= 1.) paper = texture(uBase, q).rgb; }
  o = vec4(col + paper * (1. - a), 1.);
}`;
function program(vs, fs) {
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(pr, s);
  }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  return pr;
}
const prog = program(VS, FS), U = Object.fromEntries(['uOps', 'uBase', 'uCount', 'uAspect', 'uBaseAspect', 'uHasBase', 'uPaper'].map(n => [n, gl.getUniformLocation(prog, n)]));
gl.bindVertexArray(gl.createVertexArray());
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

const MAX = 320, SET_AT = 240;                                 // past SET_AT moves the sheet "sets": it is drawn once into a texture and the list starts again
const ops = new Float32Array(MAX * 8), rows = new Float32Array(MAX * 8);
let count = 0;
const opsTex = gl.createTexture(), fbo = gl.createFramebuffer();
const texture = (filter) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); return t; };
gl.bindTexture(gl.TEXTURE_2D, opsTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, MAX, 2, 0, gl.RGBA, gl.FLOAT, null);
for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
let baseTex = texture(gl.LINEAR), hasBase = false, baseAspect = 1, aspect = 1, dirty = true, busy = false;

const cssRgb = name => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name); c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return [r / 255, g / 255, b / 255];
};
const PAPER = cssRgb('--cream'), INKS = ['--ink', '--cobalt', '--tomato', '--yellow', '--cream'].map(cssRgb), INK_NAMES = ['aubergine', 'cobalt', 'tomato', 'yellow', 'clear water'];

function resize() {
  const dpr = busy ? 1 : Math.min(devicePixelRatio, 2), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);   // while a hand is on the tray it is drawn at one sample per CSS pixel, then resharpened
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  aspect = w / h; dirty = true; placeMark();
}
addEventListener('resize', resize);

function paint(target = null, w = canvas.width, h = canvas.height) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h);
  gl.useProgram(prog);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, opsTex);
  for (let i = 0; i < count; i++) { rows.set(ops.subarray(i * 8, i * 8 + 4), i * 4); rows.set(ops.subarray(i * 8 + 4, i * 8 + 8), MAX * 4 + i * 4); }   // row 0: each move's first texel; row 1: its second
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAX, 2, gl.RGBA, gl.FLOAT, rows);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, baseTex);
  gl.uniform1i(U.uOps, 0); gl.uniform1i(U.uBase, 1); gl.uniform1i(U.uCount, count);
  gl.uniform1f(U.uAspect, aspect); gl.uniform1f(U.uBaseAspect, baseAspect);
  gl.uniform1i(U.uHasBase, hasBase ? 1 : 0); gl.uniform3fv(U.uPaper, PAPER);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// Draw the sheet into a fresh texture of the given size (used when the sheet sets, and for the print).
function render(w, h) {
  const tex = texture(gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  paint(fbo, w, h);
  return tex;
}
// The sheet sets: it becomes the paper under every later move, and the list starts again.
function set() {
  const scale = Math.min(2, gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(canvas.width, canvas.height));      // set at twice the screen so later pulls stay crisp
  const tex = render(Math.round(canvas.width * scale), Math.round(canvas.height * scale));
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteTexture(baseTex); baseTex = tex; hasBase = true; baseAspect = aspect; count = 0; gestures.length = 0; dirty = true;
  say('Sheet set. Undo starts again from here.'); tell();
}

// ---------- moves ----------
const gestures = [];                                           // how many list entries each gesture added, for Undo
let moves = 0;
function push(a, b) {
  if (count >= MAX) set();
  ops.set(a, count * 8); ops.set(b, count * 8 + 4); count++; dirty = true;
  return count - 1;
}
export const drop = (x, y, r, ink) => push([0, x, y, r], [...INKS[ink], 0]);
export const stroke = (ax, ay, bx, by, pull, reach, tines = 1) => push([1, ax, ay, reach], [bx, by, pull, tines]);
function endGesture(n, what) { if (n) { gestures.push(n); moves++; if (what) say(what); } if (count > SET_AT) set(); tell(); }
const say = s => $('said').textContent = s;
function tell() { $('readout').textContent = `${moves} ${moves === 1 ? 'move' : 'moves'}${hasBase ? ' · set' : ''}`; }

function newPattern() {
  count = 0; hasBase = false; gestures.length = 0;
  const R = Math.random, drops = clamp(Math.round(55 * aspect), 40, 90);                    // a wide wall gets as dense a pour as a narrow one
  for (let i = 0; i < drops; i++) drop(R() * aspect, R(), .035 + R() * .09, (i * 3 + (R() * 2 | 0)) % 4);
  const n = Math.max(4, Math.round(aspect / .115));
  for (let i = 0; i < n; i++) { const x = aspect * (i + .5) / n, up = i % 2; stroke(x, up ? -.1 : 1.1, x, up ? 1.1 : -.1, .3, .03); }   // comb up and down ("gel-git")
  const raked = R() < .6;
  if (raked) for (let j = 0; j < 5; j++) { const y = (j + .5) / 5; stroke(-.1, y, aspect + .1, y, .12, .012); }                     // sometimes a fine rake across
  gestures.push(count); moves = 1; tell(); dirty = true;
  say(raked ? 'Fresh sheet: poured, combed and raked.' : 'Fresh sheet: poured and combed.');
}

// ---------- hands: a press drops ink (hold to feed it), a drag pulls it; Comb makes the drag five tines wide ----------
const ink = () => +document.querySelector('input[name="ink"]:checked').value;
let combOn = false;
$('comb').addEventListener('click', () => { combOn = !combOn; $('comb').setAttribute('aria-pressed', combOn); say(combOn ? 'Comb on: a drag pulls five tines side by side.' : 'Comb off: a drag pulls one tine.'); });
const at = e => [e.clientX / innerWidth * aspect, 1 - e.clientY / innerHeight];
const STEP = () => combOn ? .045 : .035;
let hold = null, grown = null;                                 // the gesture in progress; a released drop that is still spreading
function pullTo(x, y) {                                        // extend the stroke in progress to (x, y), one list entry per step of the hand
  const dx = x - hold.x, dy = y - hold.y, len = Math.hypot(dx, dy);
  if (len < STEP()) return;
  stroke(hold.x, hold.y, x, y, len, combOn ? .012 : .03, combOn ? 5 : 1); hold.n++; hold.x = x; hold.y = y;
  if (count > MAX - 4) { set(); hold.n = 0; }
}
function startDrop(x, y) { hold = { kind: 'ink', x, y, i: drop(x, y, .004, ink()), want: .045, n: 1, t: performance.now() }; }
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); startDrop(...at(e)); });
canvas.addEventListener('pointermove', e => {
  if (!hold) return;
  const [x, y] = at(e);
  if (hold.kind === 'ink') {
    if (Math.hypot(x - hold.x, y - hold.y) < .012 || performance.now() - hold.t > 260) return;       // still a press, or already a fed drop
    count = hold.i; dirty = true; hold = { kind: 'pull', x: hold.x, y: hold.y, n: 0 };              // the hand moved at once: this was a pull, not a drop
  }
  pullTo(x, y);
});
function release() {
  if (!hold) return;
  if (hold.kind === 'ink') { if (reduce) { ops[hold.i * 8 + 3] = hold.want; dirty = true; } else grown = hold; endGesture(1, `Dropped ${INK_NAMES[ink()]}.`); }
  else endGesture(hold.n, hold.n ? (combOn ? 'Combed.' : 'Pulled.') : null);
  hold = null;
}
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

// keyboard: the tray is one focus stop with a marker. Arrows move it, Space drops (hold to feed), Shift+arrows pull, C toggles the comb.
const mark = { x: .5, y: .5 };
function placeMark() { const m = $('mark'); m.style.transform = `translate(${mark.x / aspect * innerWidth}px, ${(1 - mark.y) * innerHeight}px) translate(-50%, -50%)`; }
canvas.addEventListener('keydown', e => {
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (dir) {
    e.preventDefault();
    const nx = clamp(mark.x + dir[0] * .05, 0, aspect), ny = clamp(mark.y + dir[1] * .05, 0, 1);
    if (e.shiftKey) { hold = { kind: 'pull', x: mark.x, y: mark.y, n: 0 }; pullTo(nx, ny); endGesture(hold.n, combOn ? 'Combed one step.' : 'Pulled one step.'); hold = null; }
    mark.x = nx; mark.y = ny; placeMark();
  } else if (e.key === ' ') { e.preventDefault(); if (!e.repeat && !hold) startDrop(mark.x, mark.y); }
  else if (e.key.toLowerCase() === 'c') $('comb').click();
});
canvas.addEventListener('keyup', e => { if (e.key === ' ' && hold?.kind === 'ink') release(); });
canvas.addEventListener('blur', () => { if (hold) release(); });

for (const r of document.querySelectorAll('input[name="ink"]')) r.addEventListener('change', () => say(`${INK_NAMES[ink()][0].toUpperCase()}${INK_NAMES[ink()].slice(1)} loaded.`));
$('undo').addEventListener('click', () => {
  if (!gestures.length) { say(hasBase ? 'Nothing to undo: the sheet has set.' : 'Nothing to undo.'); return; }
  count -= gestures.pop(); moves = Math.max(0, moves - 1); grown = null; dirty = true; tell(); say('Undone.');
});
$('pattern').addEventListener('click', newPattern);
$('clear').addEventListener('click', () => { count = 0; hasBase = false; gestures.length = 0; moves = 0; dirty = true; tell(); say('Clean bath. Press to drop ink.'); });
// The print is drawn again from the list of moves at print size, not copied from the screen.
$('save').addEventListener('click', () => {
  const w = Math.min(3200, gl.getParameter(gl.MAX_TEXTURE_SIZE)), h = Math.round(w / aspect), px = new Uint8Array(w * h * 4);
  const tex = render(w, h);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(tex); dirty = true;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const img = new ImageData(w, h);
  for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);      // GL rows run bottom-up
  out.getContext('2d').putImageData(img, 0, 0);
  out.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'marbling.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); say(`Print pulled: marbling.png, ${w} by ${h}.`); }, 'image/png');
});

// ---------- frame: only draws when something changed ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  const g = hold?.kind === 'ink' ? hold : grown;
  if (g && g.i < count) {
    if (g === hold) g.want = Math.min(.2, g.want + dt * .11);  // held: the drop keeps feeding
    const r = ops[g.i * 8 + 3], nr = r + (g.want - r) * Math.min(1, dt * 9);
    ops[g.i * 8 + 3] = nr; dirty = true;
    if (g === grown && g.want - nr < .0005) grown = null;
  }
  const nowBusy = !!hold;                                      // full sharpness returns the moment the hand lifts
  if (nowBusy !== busy) { busy = nowBusy; resize(); }
  if (dirty) { dirty = false; paint(); }
}
resize(); newPattern(); say('Press to drop ink. Drag to pull it.');
requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  const c = [.5, .5], p = [.9, .2], q = undoDrop(redoDrop(p, c, .2), c, .2);
  console.assert(Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9, 'undoing a drop returns the point it pushed');
  const edge = undoDrop([.7, .5], c, .2);
  console.assert(Math.hypot(edge[0] - .5, edge[1] - .5) < 1e-9, 'the rim of a drop came from its centre');
  const ring = r0 => { const a = redoDrop([c[0] + r0, c[1]], c, .2); return Math.PI * ((a[0] - c[0]) ** 2); };
  console.assert(Math.abs(ring(.3) - ring(.1) - Math.PI * (.09 - .01)) < 1e-9, 'a drop moves ink without losing any area');
  const s0 = undoStroke([.5, .5], [.2, .5], [.8, .5], .3, .03), s1 = undoStroke([.5, .9], [.2, .5], [.8, .5], .3, .03);
  console.assert(Math.abs(s0[0] - .2) < 1e-9 && s1[0] > .47 && s1[1] === .9, 'ink on the stroke moves its full length, far ink barely moves', s0, s1);
  const c5 = undoStroke([.5, .5 + TINE_GAP], [.2, .5], [.8, .5], .3, .012, 5), c1 = undoStroke([.5, .5 + TINE_GAP], [.2, .5], [.8, .5], .3, .012, 1);
  console.assert(.5 - c5[0] > .29 && .5 - c1[0] < .06, 'a comb pulls fully under each of its tines, a single tine does not reach that far', c5, c1);
  newPattern();
  console.assert(count <= SET_AT - 60 && count >= 40, 'a fresh sheet leaves room for the visitor before it sets', count);
  paint(); gl.finish(); const t0 = performance.now(); for (let i = 0; i < 4; i++) paint(); gl.finish();
  console.assert(gl.getError() === gl.NO_ERROR, 'the tray draws without a GL error');
  const px = new Uint8Array(4); gl.readPixels(canvas.width >> 1, canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  console.assert(px[3] === 255 && px[0] + px[1] + px[2] > 0, 'the centre of the sheet has a colour', px);
  console.log(`MARBLING SELFTEST DONE entries=${count} paint=${((performance.now() - t0) / 4).toFixed(1)}ms at ${canvas.width}x${canvas.height}`);
}
window.marbling = { get count() { return count; }, get moves() { return moves; }, get set() { return hasBase; }, newPattern, drop, stroke, endGesture };
