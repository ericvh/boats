// Cruising cat 51, B - principal dimensions and hull lines.
//
// Sources (NOTES.md has the list, and says what is published and what is estimated):
//  * Builder's published figures: LOA 15.35 m, waterline 14.31 m, beam 8.10 m, draft 1.40 m,
//    air draft 23.53 m, light displacement 19.9 t, berths 1.60 x 2.00 m.
//  * Arrangement: the builder's list of layouts and four published reviews, in words. No plan or
//    profile drawing has been traced, so positions in plan are estimates (+/-0.3 m) and heights
//    too (+/-0.2 m), made to fit together round those figures.
//  * Hull section shape is not published: a fair interpolation, as on the Cruising cat 51.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline } from '../../kit.js';

export const SPEC = {
  name: 'Cruising cat 51, B',
  layout: 'flybridge, owner’s version (owner’s hull to starboard, 4 cabins, 3 heads)',
  loa: 15.35, beam: 8.1, draft: 1.4, airDraft: 23.53, displacement: 19914,
};

/** Hull centreline offset from the boat centreline. */
export const C = 2.94;

/** Key heights above the waterline. */
export const Y = {
  hullSole: 0.1,   // cabin sole in the hulls
  wing: 0.55,      // underside of the inboard hull flare the berths sit on
  under: 1.05,     // bridgedeck underside (clearance)
  sole: 1.35,      // saloon + cockpit sole (one level)
  bed: 0.76,       // berth platform in the hulls
  sill: 2.55,      // bottom of saloon glazing
  winTop: 3.33,    // top of saloon glazing
  ceil: 3.45,      // saloon ceiling
  roof: 3.62,      // coachroof top
  fly: 3.66,       // flybridge sole: teak on the coachroof, one level from the helm to the after sofa
  hardUnder: 3.45, // underside of the flybridge over the cockpit
  coam: 4.1,       // top of the flybridge coaming
  bimini: 5.72,    // underside of the hard bimini
};

/** Outer deck edge |t| along the length: full bows, nearly parallel sides. */
export const Do = spline([
  [0.05, 3.72], [0.4, 3.78], [0.8, 3.84], [1.2, 3.88], [1.6, 3.91], [2.0, 3.94], [2.8, 3.98],
  [3.6, 4.01], [4.4, 4.03], [5.2, 4.045], [6.0, 4.05], [7.6, 4.05], [8.4, 4.04],
  [9.2, 4.02], [10.0, 3.985], [10.8, 3.94], [11.6, 3.87], [12.4, 3.78], [13.0, 3.68],
  [13.7, 3.53], [14.3, 3.36], [14.9, 3.14], [15.2, 3.02], [15.35, 2.96],
]);

/** Inner deck edge |t| of the free-standing bows (forward of the bridgedeck). */
export const Di = spline([[12.8, 2.1], [13.0, 2.15], [14.0, 2.46], [14.8, 2.73], [15.1, 2.83], [15.35, 2.92]]);

/** Waterline half-beam of one hull (assumed). Plumb stems: the waterline runs right up to the bow. */
export const wl = spline([
  [0.05, 0.66], [1.0, 0.76], [3.0, 0.81], [6.0, 0.83], [9.0, 0.8], [11.0, 0.69],
  [13.0, 0.47], [14.4, 0.2], [15.1, 0.05], [15.33, 0],
]);

/** Canoe-body depth (the stub keels below it, down to 1.40 m, are in hull.js). */
export const yk = spline([
  [0.05, -0.06], [1.0, -0.33], [3.0, -0.63], [6.0, -0.78], [9.0, -0.78], [12.0, -0.66],
  [14.0, -0.5], [15.0, -0.38], [15.33, -0.32],
]);

/** Sheer height: high, straight topsides; drops down the sugar scoops, and the corner is rounded off at the stem. */
export const sheer = spline([
  [0.05, 0.47], [0.3, 0.72], [0.7, 1.3], [1.1, 1.85], [1.5, 2.1], [2.45, 2.2], [4.0, 2.28],
  [6.0, 2.33], [8.0, 2.35], [10.0, 2.33], [12.0, 2.27], [14.0, 2.18], [14.9, 2.13], [15.15, 2.08], [15.28, 1.98], [15.35, 1.8],
]);

/** Transom steps: [after end, forward end, height]; the last leads onto the aft deck. */
export const STEPS = [[0.05, 0.6, 0.45], [0.6, 0.86, 0.675], [0.86, 1.12, 0.9], [1.12, 1.38, 1.125]];
export const stepY = (s) => { for (const [, b, y] of STEPS) if (s < b) return y; return Y.sole; };

/** Top of the inboard skin at the sugar scoops (just under the transom steps). */
export const scoopTop = spline([
  [0.05, 0.4], [0.6, 0.41], [0.72, 0.6], [0.86, 0.63], [1.0, 0.82], [1.12, 0.85], [1.26, 1.05], [1.4, 1.08], [1.6, 1.28],
]);

/** Outboard half-breadth from the hull centreline at height y. */
export function uOut(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return w * Math.sqrt(Math.max(0, 1 - r * r)); }
  return w + (Do(s) - C - w) * Math.pow(Math.min(1, y / sheer(s)), 0.7);
}
/** |t| of the outer skin on the outboard side. */
export const tOut = (s, y) => C + uOut(s, y);
/** |t| of the interior lining on the outboard side. */
export const tLin = (s, y) => tOut(s, y) - 0.05;
