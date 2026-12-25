// Tack: a boat, a buoy straight upwind of it, and a wind that will not let any sail point within forty degrees of it. Steer at the buoy
// and the sail flaps and the boat stops. Bear away to forty-five degrees and she goes, slower than she could across the wind but gaining
// ground toward it; then turn through the wind and gain on the other side. The quickest way upwind is a zigzag. Plain 2D canvas, no
// libraries. The wind blows down the wall; headings are in degrees off the wind's eye, 0 pointing straight into it.

export const BUOY = [0, 6], HALF = 3.2, PACE = .95;                          // the buoy six lengths upwind; the banks 3.2 either side; lengths a second at full speed
// How fast the boat goes on each heading off the wind, as a share of her best: nothing inside 38 degrees, best with the wind abeam.
const TABLE = [[0, 0], [38, 0], [45, .62], [60, .82], [90, 1], [120, .95], [150, .8], [180, .7]];
export function speed(off) { const a = Math.min(180, Math.abs(off)); for (let i = 1; i < TABLE.length; i++) if (a <= TABLE[i][0]) { const [a0, v0] = TABLE[i - 1], [a1, v1] = TABLE[i]; return v0 + (v1 - v0) * (a - a0) / (a1 - a0); } return .7; }
// How fast that heading gains ground straight upwind.
export const gain = off => speed(off) * Math.cos(off * Math.PI / 180);
// The boat a moment later: [x, y, way], where way is the speed she is carrying. She picks speed up and loses it gradually, and stops on a bank.
export function sail(boat, heading, dt) {
  const want = speed(heading), way = boat[2] + (want - boat[2]) * Math.min(1, dt * (want > boat[2] ? 1.1 : 2.2)), h = heading * Math.PI / 180;
  const x = boat[0] + Math.sin(h) * way * PACE * dt, y = boat[1] + Math.cos(h) * way * PACE * dt;
  return Math.abs(x) > HALF ? [Math.sign(x) * HALF, boat[1], 0] : [x, Math.max(-1, y), way];
}

// Her head swinging toward the heading the helm asks for, the short way round, at so many degrees a second.
export function turn(heading, want, dt, rate = 135) { const d = ((want - heading + 540) % 360) - 180, step = Math.sign(d) * Math.min(Math.abs(d), rate * dt); return ((heading + step + 540) % 360) - 180; }

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const KEY = 'tackBest'; let best = null; try { best = JSON.parse(localStorage.getItem(KEY)); } catch { /* private window: no best kept */ } if (typeof best !== 'number') best = null;
let boat = [0, 0, 0], heading = 0, want = 0, time = 0, going = false, done = false, away = false, track = [[0, 0]], turns = 0, lastSide = 0, asked = -Infinity, shown = '', spoken = '', geo = {};

function tell(line) {
  const text = `<span>${time.toFixed(1)} s</span> <span>speed ${Math.round(boat[2] * 100)}% of her best</span> <span>gaining upwind ${Math.round(Math.max(0, boat[2] * Math.cos(heading * Math.PI / 180)) * 100)}%</span> <span>best ${best === null ? '\u2014' : `${best.toFixed(1)} s`}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  const where = v => (v ? `${Math.abs(v)}° ${v < 0 ? 'left' : 'right'} of the wind` : 'dead upwind');
  $('hv').textContent = where(want); $('h').value = want; $('h').setAttribute('aria-valuetext', `${where(want)}: ${speed(want) === 0 ? 'the sail flaps' : `gaining ${Math.round(Math.max(0, gain(want)) * 100)} percent upwind`}`);
  $('go').textContent = done ? 'Sail it again' : going ? 'Hold' : time ? 'Sail on' : 'Cast off';
  if (line === undefined && performance.now() - asked < 3000) return;      // a question just asked stands until it is answered or lapses
  const a = Math.abs(heading), said = line ?? (done ? '' : !time && !going ? 'The buoy lies dead upwind. Cast off, and steer for it.'
    : Math.abs(boat[0]) >= HALF ? 'On the bank. Put the helm over, through the wind, and sail off on the other side.'
      : a < 38 ? 'Head to wind: the sail flaps and she loses her way. No boat sails here. Bear away to about 45 degrees.'
        : a < 45 ? 'Pinching: so near the wind that the sail is half asleep. Bear away a little.'
          : a <= 55 ? 'Close-hauled: slow through the water, but most of it toward the buoy. This is how a boat goes upwind.'
            : a <= 85 ? 'A close reach: faster through the water, and a little less of it toward the buoy.'
              : a <= 100 ? 'A beam reach: her best speed, and none of it toward the buoy.'
                : a < 150 ? 'Bearing away: fast, and losing ground from the buoy.'
                  : 'Running before the wind: the wrong way.');
  if (said && said !== spoken) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `Seen from above: a boat ${boat[1].toFixed(1)} lengths up a channel toward a buoy ${BUOY[1]} lengths upwind, heading ${where(Math.round(heading))}, ${Math.abs(boat[0]).toFixed(1)} lengths ${boat[0] < 0 ? 'left' : 'right'} of the middle. The wind blows straight down the channel.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = Math.min((right - left - 20) / (HALF * 2), (bottom - top - 30) / 7.6);      // the channel is 6.4 wide and the course, with room at both ends, 7.6 long
  geo = { k, x0: (left + right) / 2, y0: bottom - .9 * k - 6 }; draw();
}
function draw() {
  const { k, x0, y0 } = geo; if (!k) return; const X = p => x0 + p[0] * k, Y = p => y0 - p[1] * k;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(X([s * HALF, -.8]), Y([0, -.8])); ctx.lineTo(X([s * HALF, 6.7]), Y([0, 6.7])); } ctx.stroke();      // the two banks
  const gusts = [[-2.2, 6.7], [2.2, 6.7], [-2.2, 3.5], [2.2, 3.5]];      // the wind, coming down the wall: arrows by the banks, at the head of the channel and half way
  ctx.setLineDash([6, 8]); ctx.beginPath(); for (const [x, y] of gusts) { ctx.moveTo(X([x, y]), Y([0, y])); ctx.lineTo(X([x, y - .5]), Y([0, y - .5])); } ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); for (const [x, y] of gusts) { const tip = [x, y - .5]; ctx.moveTo(X(tip) - 6, Y(tip) - 8); ctx.lineTo(X(tip), Y(tip)); ctx.lineTo(X(tip) + 6, Y(tip) - 8); } ctx.stroke();
  ctx.beginPath(); track.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p)))); ctx.lineTo(X(boat), Y(boat)); ctx.stroke();      // her track
  ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(X(BUOY), Y(BUOY), 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(X(BUOY), Y(BUOY), .4 * k, 0, 7); ctx.setLineDash([4, 7]); ctx.stroke(); ctx.setLineDash([]);      // the buoy, and how near counts as reaching it
  const h = heading * Math.PI / 180, bx = X(boat), by = Y(boat), L = Math.max(16, .34 * k), fx = Math.sin(h), fy = -Math.cos(h), px = -fy, py = fx;
  ctx.fillStyle = PIECE; ctx.beginPath(); ctx.moveTo(bx + fx * L, by + fy * L); ctx.lineTo(bx - fx * L * .7 + px * L * .28, by - fy * L * .7 + py * L * .28); ctx.lineTo(bx - fx * L * .7 - px * L * .28, by - fy * L * .7 - py * L * .28); ctx.closePath(); ctx.fill(); ctx.stroke();      // the playing piece: the boat
  const flap = speed(heading) === 0, sa = flap ? Math.PI : h + Math.PI - Math.sign(heading || 1) * Math.min(80, Math.abs(heading) / 2) * Math.PI / 180;      // the sail lies half way between her heading and the wind; in the wind's eye it streams straight aft of the wind
  ctx.beginPath(); ctx.moveTo(bx + fx * L * .2, by + fy * L * .2); ctx.lineTo(bx + fx * L * .2 + Math.sin(sa) * L * 1.1, by + fy * L * .2 - Math.cos(sa) * L * 1.1); if (flap) ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]);
  $('pinWind').style.left = `${X([-2.2, 0]) + 34}px`; $('pinWind').style.top = `${Y([0, 6.55])}px`; $('pinBuoy').style.left = `${X(BUOY) + 18}px`; $('pinBuoy').style.top = `${Y(BUOY) - 9}px`;
}
function fresh() { boat = [0, 0, 0]; heading = want; time = 0; track = [[0, 0]]; turns = 0; lastSide = 0; going = done = false; asked = -Infinity; spoken = ''; }

// ---------- hands ----------
$('rail').addEventListener('input', e => { if (e.target.id !== 'h') return; want = +e.target.value; if (!time && !going) heading = want; tell(); draw(); });      // the helm asks for a heading; under way she swings round to it, and at the mooring she is simply pointed
$('go').addEventListener('click', () => { if (done) { fresh(); going = true; } else going = !going; last = performance.now(); tell(); draw(); });
$('again').addEventListener('click', () => { if (time > 3 && !done && performance.now() - asked > 3000) { asked = performance.now(); return tell(`Press again to go back to the start: ${time.toFixed(0)} seconds will be lost.`); } fresh(); tell(); draw(); });
addEventListener('keydown', e => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (!d || e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); const r = $('h'); r.value = Math.max(-120, Math.min(120, want + d)); r.dispatchEvent(new Event('input', { bubbles: true })); });      // the left and right keys steer from anywhere on the page
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return;
  const was = heading; heading = turn(heading, want, dt); boat = sail(boat, heading, dt); time += dt;
  if (was !== heading && (track.length < 2 || Math.hypot(boat[0] - track[track.length - 1][0], boat[1] - track[track.length - 1][1]) > .06)) track.push([boat[0], boat[1]]);      // her track bends where she turned
  const sd = Math.abs(heading) >= 38 ? Math.sign(heading) : 0; if (sd && sd !== lastSide) { if (lastSide && Math.abs(heading) < 90) turns++; lastSide = sd; }      // a turn through the wind is counted when she fills on the other side
  if (Math.hypot(boat[0] - BUOY[0], boat[1] - BUOY[1]) < .4) {
    going = false; done = true; const was = best, better = best === null || time < best; if (better) { best = Math.round(time * 10) / 10; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* not kept */ } }
    tell(`At the buoy in ${time.toFixed(1)} seconds, with ${turns} ${turns === 1 ? 'turn' : 'turns'} through the wind${better && was !== null ? ': your best yet' : ''}. Straight there would be ${(6 / PACE).toFixed(1)} s at full speed, if the wind allowed it. It never does.`);
  } else tell();
  draw();
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(speed(0) === 0 && speed(37) === 0 && speed(-90) === 1 && speed(45) === speed(-45) && speed(180) === .7 && gain(90) < 1e-9 && gain(150) < 0, 'nothing inside thirty-eight degrees of the wind, her best with the wind abeam, the same on either tack, and no gain upwind from a reach');
  let top = 0, at = 0; for (let a = 0; a <= 90; a++) if (gain(a) > top) { top = gain(a); at = a; } console.assert(at >= 42 && at <= 52 && top > .4 && top < .5, 'the best gain upwind comes close-hauled, at about forty-five degrees, and is under half her best speed');
  const run = (pick, limit = 90) => { let b = [0, 0, 0], h = pick(b), t = 0; while (t < limit) { h = turn(h, pick(b), .02); b = sail(b, h, .02); t += .02; if (Math.hypot(b[0] - BUOY[0], b[1] - BUOY[1]) < .4) return t; } return Infinity; };
  let side = 1; const zig = off => run(b => { if (b[0] > HALF - 1.1) side = -1; if (b[0] < -(HALF - 1.1)) side = 1; const need = Math.atan2(BUOY[0] - b[0], BUOY[1] - b[1]) * 180 / Math.PI; return Math.abs(need) >= off ? Math.sign(need) * Math.max(off, Math.min(Math.abs(need), 90)) : side * off; });
  side = 1; const t45 = zig(45); side = 1; const t70 = zig(70); console.assert(run(() => 0) === Infinity && t45 < 35 && t45 < t70 && t45 > 6 / PACE / .5, 'steering at the buoy never arrives; tacking at forty-five degrees does, sooner than at seventy, and takes more than twice the straight time');
  console.assert(turn(45, -45, .1) === 31.5 && turn(170, -170, .1) === -176.5 && turn(10, 10, 1) === 10 && Math.abs(turn(45, -45, 5) + 45) < 1e-9, 'her head swings the short way round at a fixed rate, through the wind from one tack to the other');
  console.assert(sail([HALF - .001, 2, 1], 90, .1)[2] === 0 && sail([0, 0, 0], 90, .1)[2] > 0 && sail([0, 0, 0], 90, .1)[2] < .2, 'she stops on a bank, and takes time to gather way');
  console.log('TACK SELFTEST DONE', $('readout').textContent, t45.toFixed(1), t70.toFixed(1));
}
window.tack = { speed, gain, sail, turn };
