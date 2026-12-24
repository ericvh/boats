// Cruising cat 51, B - principal dimensions and hull lines.
//
// Sources (NOTES.md has the list, and says what is measured and what is estimated):
//  * Builder's published figures: LOA 15.35 m, waterline 14.31 m, beam 8.10 m, draft 1.40 m,
//    air draft 23.53 m, light displacement 19.9 t, berths 1.60 x 2.00 m.
//  * Outlines, windows, decks, rig and furniture: measured from the builder's three layout plans (hulls, saloon and
//    flybridge) and the profile drawing. Plan positions are good to about 5 cm, heights in the profile to about 3 cm.
//  * Hull section shape, and everything under water, is not published: a fair interpolation, as on the Cruising cat 51.
//    So are the heights inside, which are fitted between the measured decks and windows.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline, lerp } from '../../kit.js';

export const SPEC = {
  name: 'Cruising cat 51, B',
  layout: 'flybridge, owner’s version (owner’s hull to starboard, 4 cabins, 3 heads)',
  loa: 15.35, beam: 8.1, draft: 1.4, airDraft: 23.53, displacement: 19914,
};

/** Hull centreline offset from the boat centreline. */
export const C = 2.75;

/** Key heights above the waterline. */
export const Y = {
  hullSole: -0.2,  // cabin sole in the hulls
  wing: 0.36,      // underside of the inboard hull flare the berths sit on
  under: 0.72,     // bridgedeck underside (clearance)
  sole: 0.95,      // saloon + cockpit sole (one level, two steps up from the platforms)
  bed: 0.4,        // berth platform in the hulls
  sill: 2.03,      // bottom of saloon glazing
  winTop: 2.72,    // top of saloon glazing
  ceil: 2.92,      // saloon ceiling
  roof: 2.88,      // edge of the coachroof (it is domed: see exterior.js)
  fly: 2.96,       // flybridge sole
  hardUnder: 2.9,  // underside of the flybridge over the cockpit
  coam: 3.5,       // top of the flybridge coaming
  bimini: 4.88,    // underside of the hard bimini
};

/** Straight lines between knots: for the sterns, where a smooth curve would overshoot. */
const poly = (k) => (x) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};

/** Outer deck edge |t| along the length (measured): widest amidships, full bows. */
export const Do = spline([
  [0.05, 3.42], [0.5, 3.5], [1.0, 3.58], [1.8, 3.76], [2.8, 3.86], [4.0, 3.95], [5.3, 4.02], [7.0, 4.05], [8.0, 4.02], [8.9, 3.95],
  [9.8, 3.87], [10.56, 3.78], [11.4, 3.73], [12.2, 3.66], [12.8, 3.55], [13.4, 3.39], [14.0, 3.23], [14.6, 3.05], [15.0, 2.9], [15.25, 2.79], [15.35, 2.74],
]);

/** Inner deck edge |t| of the free-standing bows, forward of the bridgedeck (measured). */
export const Di = spline([[12.1, 1.42], [12.5, 1.56], [13.3, 1.84], [14.0, 2.08], [14.55, 2.27], [15.0, 2.48], [15.25, 2.63], [15.35, 2.72]]);

/** Waterline half-beam of one hull (assumed); it runs from the raised transom at 0.87 m to the foot of the stem at 15.15 m (measured). */
export const wl = spline([
  [0.05, 0.6], [0.87, 0.66], [2.0, 0.74], [4.0, 0.81], [6.5, 0.83], [9.0, 0.8], [11.0, 0.7], [13.0, 0.48], [14.3, 0.23], [15.15, 0],
]);

/** Canoe-body depth: full ends and a deep forefoot, assumed to go with the plumb stems (the stub keels below it, down to 1.40 m, are in hull.js). */
export const yk = spline([
  [0.05, -0.04], [0.87, -0.12], [2.0, -0.38], [4.0, -0.62], [6.0, -0.72], [8.5, -0.73], [11.0, -0.7], [13.0, -0.62], [14.4, -0.52], [15.15, -0.4],
]);

/** Where the bottom comes clear of the water: up to the raised transom, and the stem raked back at its foot (measured). */
export const base = poly([[0.04, 0.4], [0.12, 0.33], [0.53, 0.15], [0.87, 0], [15.15, 0], [15.2, 0.15], [15.28, 0.6], [15.33, 1.1], [15.35, 1.35]]);

/** Sheer height: low platforms, then a bulwark that climbs to a nearly level deck, rounded off at the stem (measured). */
export const sheer = poly([
  [0.05, 0.545], [0.96, 0.56], [1.0, 0.74], [1.03, 0.9], [1.1, 1.0], [1.4, 1.31], [1.78, 1.66], [1.92, 1.74], [2.06, 1.78], [3.0, 1.81], [4.0, 1.845],
  [6.0, 1.89], [8.0, 1.92], [10.15, 1.93], [12.0, 1.9], [13.4, 1.85], [14.6, 1.8], [15.0, 1.74], [15.18, 1.68], [15.28, 1.59], [15.35, 1.48],
]);

/** Transom steps: [after end, forward end, height]; the last leads onto the aft deck. "Just two steps." */
export const STEPS = [[0.05, 0.96, 0.56], [0.96, 1.33, 0.755]];
export const stepY = (s) => { for (const [, b, y] of STEPS) if (s < b) return y; return Y.sole; };

/** Top of the inboard skin at the sugar scoops (just under the transom steps). */
export const scoopTop = poly([[0.05, 0.49], [0.96, 0.51], [1.0, 0.68], [1.33, 0.7], [1.4, 0.88], [1.6, 0.88]]);

/** Outboard half-breadth from the hull centreline at height y. */
export function uOut(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return w * Math.sqrt(Math.max(0, 1 - r * r)); }
  return w + (Do(s) - C - w) * Math.pow(Math.min(1, y / Math.max(sheer(s), 0.9)), 0.62);
}
/** |t| of the outer skin on the outboard side. */
export const tOut = (s, y) => C + uOut(s, y);
/** |t| of the interior lining on the outboard side. */
export const tLin = (s, y) => tOut(s, y) - 0.05;
