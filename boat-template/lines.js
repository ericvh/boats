// Example 30: principal dimensions, hull lines and the heights everything else is built to.
//
// This file imports nothing, so the sailing specification (sailing.js) and the physics checks
// can read it without loading any graphics. Replace every number here with your boat's own,
// and write down where each one came from in NOTES.md.
//
// Boat coordinates, metres: t to starboard of the centreline (port negative), y above the
// waterline, s forward of the stern. Stern at s = 0, bow at s = LOA.

export const SPEC = {
  name: 'Example 30',                     // full name, shown as the page title
  short: 'Example 30',                    // short name for menus
  layout: 'fin keel, fractional sloop, saloon and V-berth',   // the version modelled, in one line
  loa: 9.2, beam: 3.1, draft: 1.8, lwl: 7.75, displacement: 4300,
};

/** Same smooth curve through [x, y] knots as kit.js and the physics use. */
export function spline(knots) {
  const xs = knots.map((k) => k[0]), ys = knots.map((k) => k[1]), n = xs.length;
  const m = xs.map((_, i) => { const a = Math.max(i - 1, 0), b = Math.min(i + 1, n - 1); return (ys[b] - ys[a]) / (xs[b] - xs[a]); });
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

// ---------------------------------------------------------------- hull lines, as [s, value] knots

/** Half-breadth of the deck edge. */
export const DECK_HALF = [[0, 1.22], [0.5, 1.33], [1.5, 1.46], [2.5, 1.53], [3.5, 1.55], [4.5, 1.54], [5.5, 1.47], [6.5, 1.3], [7.3, 1.07], [8, 0.78], [8.6, 0.45], [9, 0.18], [9.2, 0.03]];
/** Height of the deck edge. */
export const SHEER = [[0, 1.0], [3, 1.0], [5, 1.04], [7, 1.12], [9.2, 1.25]];
/** Underside of the canoe body on the centreline, then up the stem (keel and rudder are separate). */
export const KEEL_LINE = [[0, 0.12], [0.4, 0.02], [1, -0.12], [2, -0.3], [3, -0.42], [4, -0.48], [5, -0.47], [6, -0.4], [7, -0.27], [7.8, -0.12], [8.25, 0], [8.6, 0.2], [8.95, 0.6], [9.2, 1.15]];
/** Section shape: two exponents per station. Bigger N gives a firmer bilge; bigger M a flatter bottom. */
export const N_S = [[0, 2.6], [2, 3.4], [4, 3.6], [6, 3.0], [7.5, 2.0], [8.5, 1.4], [9.2, 1.2]];
export const M_S = [[0, 2.4], [2, 2.4], [4, 2.2], [6, 1.8], [7.5, 1.3], [8.5, 1.05], [9.2, 1.0]];
/** Where the canoe body meets the water, aft and forward (where KEEL_LINE crosses 0). */
export const WATERLINE = [0.5, 8.25];

export const Do = spline(DECK_HALF), sheer = spline(SHEER), keelLine = spline(KEEL_LINE);
const nS = spline(N_S), mS = spline(M_S);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Half-breadth of the outer skin at height y: the same shape the physics floats. */
export function hb(s, y) {
  const k = keelLine(s), h = sheer(s), v = clamp((y - k) / Math.max(1e-3, h - k), 0, 1);
  return (Do(s) - 0.02) * Math.pow(1 - Math.pow(1 - v, nS(s)), 1 / mS(s));
}
/** Half-breadth of the inside of the hull liner. */
export const lin = (s, y) => Math.max(0.004, hb(s, y) - 0.03);

// ---------------------------------------------------------------- the vertical stack

export const Y = {
  sole: -0.15,        // cabin sole
  berth: 0.32,        // V-berth top
  cockpit: 0.5,       // cockpit sole: above the waterline, so it drains
  seat: 0.9,          // cockpit seats
  coaming: 1.25,      // top of the cockpit coamings
  roofEdge: 1.6,      // cabin top at its edge
  roofCrown: 1.72,    // cabin top on the centreline
  neck: 2.55,         // gooseneck: high enough to clear a standing helmsman
};

/** Lengthwise stations of the layout. */
export const S = {
  cockpitAft: 0.25, cockpitFwd: 2.9,      // cockpit well
  hatch: 3.6,                             // forward end of the companionway opening in the cabin top
  trunkFwd: 6.5,                          // front of the cabin trunk, and the forward bulkhead
  mast: 5.0, wheel: 0.95, traveller: 1.5,
};

/** Half-width of the cockpit and of the cabin trunk. */
export const COCKPIT = 1.0, WELL = 0.45;
export const trunkHalf = spline([[2.9, 1.0], [5.2, 1.0], [6.5, 0.62]]);
/** Deck height at (s, t), with a little camber. */
export const deckY = (s, t) => sheer(s) + 0.04 * (1 - Math.min(1, (t / Do(s)) ** 2));
/** Cabin top height at (s, t). */
export const roofY = (s, t) => Y.roofCrown - (Y.roofCrown - Y.roofEdge) * Math.min(1, (t / trunkHalf(s)) ** 2);
