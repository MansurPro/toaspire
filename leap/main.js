// Leap: the seasons come round every 365.2422 days, and no calendar of whole days can match that exactly. Give every year 365 days and the
// spring equinox slides a day later every four years, right round the calendar in fifteen centuries. Add a day every fourth year and it
// creeps the other way, a day in 128 years. Drop three of those leap days in four hundred years and it holds for three thousand years.
// Plain 2D canvas, no libraries. Days are counted from 1 January; the equinox starts on 21 March.

export const SEASONS = 365.2422, START = 79;                                 // 21 March is the eightieth day: 79 days after 1 January
export const RULES = { none: 365, four: 365.25, greg: 365.2425 };            // the calendar year's mean length under each rule
// How many days the calendar has run ahead of the seasons after so many years (negative: fallen behind).
export const adrift = (rule, years) => years * (RULES[rule] - SEASONS);
// The day of the year the equinox falls on then, 0 for 1 January: a calendar that has run ahead meets the equinox on an earlier date.
export const falls = (rule, years) => (((START - adrift(rule, years)) % 365) + 365) % 365;
const MONTHS = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
export function date(day) { let d = Math.floor(day) % 365; for (const [name, len] of MONTHS) { if (d < len) return `${d + 1} ${name}`; d -= len; } return '31 December'; }

const $ = id => document.getElementById(id), canvas = $('wall'), ctx = canvas.getContext('2d');
const css = getComputedStyle(document.documentElement), GROUND = css.getPropertyValue('--g').trim(), INK = css.getPropertyValue('--i').trim(), PIECE = css.getPropertyValue('--piece').trim();
const still = matchMedia('(prefers-reduced-motion: reduce)'), MOST = 3000;
let rule = 'none', years = 0, going = false, away = false, shown = '', spoken = '', geo = {};

function tell(line) {
  const off = adrift(rule, years), day = falls(rule, years), laps = Math.floor(Math.abs(off) / 365), rest = Math.abs(off) - laps * 365, way = off > 0 ? 'early' : 'late';
  const text = `<span>${years.toLocaleString('en')} years on</span> <span>spring begins ${date(day)}</span> <span>${Math.abs(off) < .05 ? 'on its day' : laps ? `${laps === 1 ? 'once' : 'twice'} round and ${rest.toFixed(1)} days ${way}` : `${rest.toFixed(1)} days ${way}`}</span>`;
  if (text !== shown) $('readout').innerHTML = shown = text;
  $('yv').textContent = years.toLocaleString('en'); $('years').value = years; $('years').setAttribute('aria-valuetext', `${years} years on: spring begins ${date(day)}`);
  $('go').textContent = going ? 'Hold' : years >= MOST ? 'From the start' : still.matches ? 'A century on' : 'Run the centuries';
  const said = line ?? (years === 0 ? 'Say spring begins on 21 March. The seasons take 365.2422 days to come round. Choose how to count the years, and run them.'
    : rule === 'none' ? (laps ? 'With 365 days every year, spring has been right round the calendar: it takes about 1,500 years.' : 'With 365 days every year the calendar is a quarter day short: spring comes a day later every four years, a month every 124.')
      : rule === 'four' ? 'A leap day every fourth year is eleven minutes too much: spring comes a day earlier every 128 years. From 325 to 1582 that came to ten days.'
        : 'Every fourth year, less three century years in four hundred: 365.2425 days. Spring slips a day in about 3,300 years. It holds.');
  if (said !== spoken) $('said').textContent = spoken = said;
  canvas.setAttribute('aria-label', `A calendar of twelve months as a strip, with a marker where spring begins. It began on 21 March; after ${years} years under this rule it begins on ${date(day)}.`);
}
function resize() {
  const rail = document.querySelector('.rail').getBoundingClientRect(), side = rail.top < innerHeight * .3, read = $('readout').getBoundingClientRect(), foot = read.top > innerHeight / 2, box = side && rail.bottom < innerHeight * .6;
  const top = Math.max(document.querySelector('.intro').getBoundingClientRect().bottom, foot ? 0 : read.bottom, box ? rail.bottom : 0) + 12, bottom = (side ? (foot ? read.top : innerHeight) : rail.top) - 12, left = 16, right = (side && !box ? rail.left : innerWidth) - 16;
  const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tall = right - left < 700, rows = tall ? 2 : 1, w = right - left - 8, h = Math.min(150, (bottom - top - 60 * rows - 40) / rows);      // on a narrow wall the year is laid in two rows of six months
  geo = { left: left + 4, w, h, rows, y0: (top + bottom) / 2 - (rows * h + (rows - 1) * 70) / 2 + 20 }; draw();
}
// Where a day of the year stands on the strip: [x, the top of its row]. In two rows the year is cut between June and July, at one day-width for both.
function place(day) { const { left, w, h, rows, y0 } = geo; if (rows === 1) return [left + day / 365 * w, y0]; const row = day < 181 ? 0 : 1; return [left + (day - row * 181) / 184 * w, y0 + row * (h + 70)]; }
function draw() {
  const { h } = geo; if (!h) return;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  let d = 0; MONTHS.forEach(([name, len], i) => {      // twelve months, each a box as wide as its days
    const [x, y] = place(d + .001), [x2] = place(d + len - .001); ctx.strokeRect(x, y, x2 - x, h);
    const pin = $(`m${i}`); pin.style.left = `${(x + x2) / 2}px`; pin.style.top = `${y + h + 8}px`; pin.textContent = x2 - x < 70 ? name.slice(0, 3) : name; d += len;
  });
  ctx.beginPath(); for (let c = 100; c <= years; c += 100) { const [tx, ty] = place(falls(rule, c) + .5); ctx.moveTo(tx, ty - 12); ctx.lineTo(tx, ty); } ctx.stroke();      // a tick left on the strip's top edge at each century passed: how fast spring is moving
  const [sx, sy] = place(START + .5), [ex, ey] = place(falls(rule, years) + .5);
  ctx.fillStyle = GROUND; ctx.beginPath(); ctx.arc(sx, sy + h / 2, 11, 0, 7); ctx.fill(); ctx.stroke();      // where the equinox began: a ring on 21 March
  ctx.fillStyle = PIECE; ctx.beginPath(); ctx.arc(ex, ey + h / 2, 13, 0, 7); ctx.fill(); ctx.stroke();      // the playing piece: where it falls now
  ctx.beginPath(); ctx.moveTo(ex, ey - 16); ctx.lineTo(ex, ey + h + 4); ctx.stroke();      // a ruled mark through its day
  $('pinNow').style.left = `${Math.max(geo.left + 92, Math.min(geo.left + geo.w - 92, ex))}px`; $('pinNow').style.top = `${ey - 46}px`; $('pinNow').textContent = `Spring begins ${date(falls(rule, years))}`;
}

// ---------- hands ----------
$('go').addEventListener('click', () => { let line; if (going) { going = false; line = held(); } else { if (years >= MOST) years = 0; if (still.matches) { years = Math.min(MOST, Math.floor(years / 100 + 1) * 100); line = held(); } else { going = true; last = performance.now(); } } tell(line); draw(); });      // where less motion is asked for, each press moves on a century and stands
$('rail').addEventListener('input', e => { if (e.target.id !== 'years') return; years = +e.target.value; going = false; tell(); draw(); });
$('rail').addEventListener('change', e => { if (e.target.name !== 'rule') return; rule = e.target.value; tell(); draw(); });
$('rail').addEventListener('submit', e => e.preventDefault());
addEventListener('blur', () => { away = true; }); addEventListener('focus', () => { away = false; last = performance.now(); });
addEventListener('resize', resize); document.fonts?.ready.then(resize); new ResizeObserver(resize).observe(document.querySelector('.rail'));

const held = () => `${years.toLocaleString('en')} years on, spring begins ${date(falls(rule, years))}.`;      // said when the run is held or ends, since the standing line does not change
let last = performance.now(), owed = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  if (away || !going) return; owed += dt * 120; if (owed < 1) return; years = Math.min(MOST, years + Math.floor(owed)); owed %= 1; if (years >= MOST) { going = false; tell(held()); } else tell(); draw();      // a hundred and twenty years a second
}
tell(); resize(); requestAnimationFrame(frame);

// ---------- self-check: open index.html?test ----------
if (location.search.includes('test')) {
  console.assert(Math.abs(adrift('none', 4) + .9688) < 1e-9 && Math.abs(adrift('four', 128) - .998) < .01 && Math.abs(adrift('four', 1257) - 9.8) < .05 && Math.abs(adrift('greg', 3300) - .99) < .01, 'a quarter day short each year without leap days; a day over in 128 years with one in four; ten days by 1582; a day in 3,300 years as it is now');
  console.assert(date(START) === '21 March' && date(0) === '1 January' && date(364) === '31 December' && date(59) === '1 March' && date(falls('none', 0)) === '21 March', 'days of the year are named rightly');
  console.assert(date(falls('four', 1257)) === '11 March' && falls('none', 40) > START + 9 && Math.abs(falls('none', Math.round(365 / .2422)) - START) < .3, 'under one-in-four the equinox had reached 11 March by 1582; with no leap days it moves later and comes right round in about 1,507 years');
  console.log('LEAP SELFTEST DONE', $('readout').textContent);
}
window.leap = { adrift, falls, date, RULES };
