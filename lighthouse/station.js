// The lighthouse in numbers: its walls, its stair, its lens and how far it is seen. No drawing here. Metres; y is up from the top of the rock.
export const ROCK = 7, TOP = 31, FOCUS = 34.2, GLASS = 1.5, FOCAL = .92, RISER = .19;      // the rock above the sea, the gallery, the middle of the lamp, how glass bends light, lamp to lens
export const outer = y => 4.4 - 1.5 * Math.pow(Math.max(0, Math.min(1, y / TOP)), .8), inner = y => outer(y) - (1.35 - .9 * Math.min(1, y / TOP));
export const FLOORS = [{ y: 0, name: 'Store' }, { y: 17, name: 'Kitchen' }, { y: 21.6, name: 'Bunk room' }, { y: 26.2, name: 'Watch room' }];
export const steps = Math.round(FLOORS[3].y / RISER), TURNS = 5.25;
export const stair = k => { const y = (k + .5) / steps * FLOORS[3].y; return { y, a: k / steps * TURNS * 2 * Math.PI, r: inner(y) - .5 }; };
// One ring of the lens, t radians above or below the lamp: how far its outer face must lean for the light to leave level.
export function lean(t, n = GLASS) { const i = Math.asin(Math.sin(t) / n); return Math.atan2(n * Math.sin(i), n * Math.cos(i) - 1); }
// A ray from the lamp through a ring leaned by f: the angle it leaves at.
export function through(t, f, n = GLASS) { const i = Math.asin(Math.sin(t) / n), s = n * Math.sin(i - f); return Math.abs(s) > 1 ? NaN : Math.asin(s) + f; }
export const RINGS = 9, PANEL = .74;                                     // rings in a panel, and its radius
export function profile() { const out = [], w = PANEL / RINGS; for (let k = 0; k < RINGS; k++) { const r0 = k * w, r1 = r0 + w, f = lean(Math.atan2((r0 + r1) / 2, FOCAL)); out.push({ r0, r1, f, deep: .05 + Math.tan(f) * w }); } return out; }
// A light's character: so many flashes, then dark, over and over. Panels stand this far apart round the lens, which turns once in the period.
export const APART = 42 * Math.PI / 180, FLASH = 9 * Math.PI / 180;
export const name = (n, period) => (n > 1 ? `Fl(${n})` : 'Fl') + ` ${period}s`;
export const say = (n, period) => `${['', 'One flash', 'Two flashes', 'Three flashes', 'Four flashes'][n]} every ${period} seconds`;
export const lit = (n, period, t) => { const a = (t / period % 1 + 1) % 1 * 2 * Math.PI; for (let k = 0; k < n; k++) { let d = a - k * APART; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < FLASH / 2) return 1 - Math.abs(d) / (FLASH / 2); } return 0; };
// How far off it can be seen before the sea hides it: light height and eye height in metres, answer in kilometres; the air bends light a little round the curve.
export const seen = (h, e) => 3.86 * (Math.sqrt(h) + Math.sqrt(e));
