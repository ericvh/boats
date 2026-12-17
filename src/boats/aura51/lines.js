// Fountaine Pajot Aura 51 - principal dimensions and hull lines.
//
// Sources:
//  * Builder's published figures: LOA 15.54 m, beam 8.08 m, draft 1.30 m,
//    air draft 23.25 m, light displacement 18.1 t, berths 1.60 x 2.00 m.
//  * Plan positions: traced from the builder's presentation plans
//    (deck, saloon/cockpit and hull layouts), scaled on the 8.08 m beam.
//    Good to roughly +/-5 cm in plan.
//  * Heights: scaled from the published side profile (+/-10 cm), tied to
//    review figures (bridgedeck clearance ~0.9 m, saloon headroom ~2.1 m).
//  * Arrangement, proportions and finishes checked against the builder's own
//    360-degree photo tour of an Aura 51 (cockpit, aft deck, flybridge,
//    foredeck, saloon, galley, owner's suite, guest cabins).
//  * Hull section shape below the sheer is NOT published; it is a fair
//    interpolation between the traced deck edge, an assumed waterline beam
//    and the stated draft.
//  * Detail from press photographs of hull 1 (March 2022), viewed online:
//    yachtstyle.co/review-fountaine-pajot-aura-51/,
//    cruisingworld.com/sailboats/review-fountaine-pajot-aura-51/,
//    yachtingworld.com/reviews/boat-tests/aura-51-review-space-in-abundance,
//    sailmagazine.com/boats/boat-review-fountaine-pajot-aura-51/.
//    From them: stainless wheel, black winches with chrome tops, six clutches,
//    instrument pod and plotter; piped cockpit cushions, table on two legs;
//    hardtop and saloon ceilings with soffits and round downlights; white mast
//    and boom, grey lazy bag, radar dome about 8 m up; white gloss galley
//    drawers, oven under a three-burner hob, oak island doors; cabins with
//    panelled grey headboards, dark grey bases, black reading lamps, oak rails
//    along the hull windows; owner's lounge sofa (Maestro photo lf_0907).
//  * Estimated, not seen: wheel spokes, masthead fittings, furler drum,
//    anchor, line organiser on the roof, desk drawers and wardrobe doors.
//    The bathrooms follow a photo of the successor FP51 (basin let into the
//    top, wall mixer with hand shower); the Full Maestro forward bathroom,
//    desk and wardrobes are from the plan only. No inside doors.
//  * Model: about 78,000 triangles, 27 materials.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline } from '../../kit.js';

export const SPEC = {
  name: 'Fountaine Pajot Aura 51',
  layout: 'Full Maestro (owner’s hull to port, 4 cabins)',
  loa: 15.54, beam: 8.08, draft: 1.3, airDraft: 23.25, displacement: 18100,
};

/** Hull centreline offset from the boat centreline (stems are 5.83 m apart). */
export const C = 2.915;

/** Key heights above the waterline. */
export const Y = {
  hullSole: 0.05,  // cabin sole in the hulls
  wing: 0.5,       // underside of the inboard hull flare the berths sit on
  under: 0.9,      // bridgedeck underside (clearance)
  sole: 1.1,       // saloon + cockpit sole (one level)
  bed: 0.72,       // berth platform in the hulls
  sill: 2.38,      // bottom of saloon glazing
  winTop: 3.0,     // top of saloon glazing
  ceil: 3.25,      // saloon ceiling
  roof: 3.35,      // coachroof top
  top: 3.45,       // rim of the cockpit hardtop
  well: 3.2,       // lounge-deck floor, recessed into the hardtop
  hardUnder: 3.1,  // underside of the hardtop over the cockpit
  helm: 2.25,      // helm station floor (side-deck level)
};

/** Outer deck edge |t| along the length (traced from the deck plan). */
export const Do = spline([
  [0.05, 3.6], [0.39, 3.66], [0.78, 3.78], [1.17, 3.84], [1.56, 3.87], [1.96, 3.9], [2.74, 3.94],
  [3.53, 3.97], [4.31, 4.0], [5.1, 4.02], [5.88, 4.035], [6.6, 4.04], [7.45, 4.04], [8.23, 4.02],
  [9.02, 4.0], [9.8, 3.955], [10.59, 3.89], [11.37, 3.81], [12.16, 3.7], [12.94, 3.56],
  [13.73, 3.39], [14.51, 3.2], [15.3, 2.99], [15.5, 2.93],
]);

/** Inner deck edge |t| of the free-standing bows (forward of the bridgedeck). */
export const Di = spline([[12.8, 2.1], [13.0, 2.15], [14.0, 2.45], [15.0, 2.72], [15.3, 2.82], [15.5, 2.9]]);

/** Waterline half-beam of one hull (assumed; length/beam about 10). */
export const wl = spline([
  [0.05, 0.5], [1.0, 0.62], [3.0, 0.72], [6.0, 0.76], [9.0, 0.72], [11.0, 0.6],
  [13.0, 0.4], [14.5, 0.18], [15.2, 0.05], [15.47, 0],
]);

/** Canoe-body depth (the stub keels that reach 1.30 m are not modelled). */
export const yk = spline([
  [0.05, -0.12], [1.0, -0.35], [3.0, -0.62], [6.0, -0.75], [9.0, -0.74], [12.0, -0.6],
  [14.0, -0.42], [15.0, -0.3], [15.47, -0.25],
]);

/** Sheer height: 1.9 m aft, 2.25 m amidships, 1.8 m at the stem, where the corner is rounded off; drops down the sugar scoops. */
export const sheer = spline([
  [0.05, 0.47], [0.3, 0.75], [0.7, 1.35], [1.1, 1.85], [1.5, 1.92], [2.45, 1.97], [4.0, 2.12],
  [6.0, 2.23], [8.0, 2.25], [10.0, 2.2], [12.0, 2.08], [14.0, 1.92], [15.0, 1.84], [15.3, 1.77], [15.43, 1.66], [15.5, 1.5],
]);

/** Top of the inboard skin at the sugar scoops (just under the transom steps). */
export const scoopTop = spline([
  [0.05, 0.4], [0.55, 0.41], [0.7, 0.58], [0.85, 0.63], [1.0, 0.8], [1.15, 0.84], [1.3, 1.02], [1.6, 1.05],
]);

/** Transom step heights. */
export const stepY = (s) => (s < 0.55 ? 0.45 : s < 0.85 ? 0.67 : s < 1.15 ? 0.88 : Y.sole);

/** Outboard half-breadth from the hull centreline at height y. */
export function uOut(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return w * Math.sqrt(Math.max(0, 1 - r * r)); }
  return w + (Do(s) - C - w) * Math.pow(Math.min(1, y / sheer(s)), 0.75);
}
/** |t| of the outer skin on the outboard side. */
export const tOut = (s, y) => C + uOut(s, y);
/** |t| of the interior lining on the outboard side. */
export const tLin = (s, y) => tOut(s, y) - 0.05;
