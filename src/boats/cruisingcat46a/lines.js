// Cruising cat 46, A - principal dimensions and hull lines.
//
// Sources (NOTES.md has the list, and what they disagree about):
//  * Published by the builder: hull length 13.99 m, length overall 14.50 m, beam 7.96 m, draft 1.37 m, air draft 23.21 m,
//    light displacement 16.3 t. Waterline 45 ft (13.72 m): SAIL.
//  * Positions along and across her: traced from the builder's deck and accommodation plans, scaled on the 13.99 m hull (about 5 cm).
//  * Deck edge, hull windows, mast, shrouds and spreaders: from the builder's side view, a small line drawing (about 10 cm).
//  * Other heights are estimates; the reviews (YACHT, SAIL, Cruising World, Yacht Style, The Multihull Group) give the headroom.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline } from '../../kit.js';

export const SPEC = {
  name: 'Cruising cat 46, A',
  short: 'Cruising cat 46, A',
  layout: 'flybridge, owner’s version (owner’s hull to starboard, 2 doubles to port)',
  loa: 14.5, hull: 13.99, beam: 7.96, draft: 1.37, airDraft: 23.21, displacement: 16300,
};

/** Hull centreline offset from the boat centreline (est). */
export const C = 2.87;

/** Key heights above the waterline (est, but for the headroom they leave: 2 m in the saloon, 1.95 m in the cabins). */
export const Y = {
  hullSole: -0.2,  // cabin sole in the hulls: as low as her topsides need for 1.95 m of headroom (YACHT)
  wing: 0.5,       // underside of the inboard hull flare the berths sit on
  under: 0.88,     // bridgedeck underside (clearance)
  sole: 1.1,       // saloon + cockpit sole (one level)
  bed: 0.58,       // berth platform in the hulls
  sill: 2.12,      // bottom of saloon glazing
  winTop: 2.9,     // top of saloon glazing
  ceil: 3.2,       // saloon ceiling
  roof: 3.32,      // coachroof top
  hardUnder: 3.1,  // underside of the cockpit roof
  well: 3.2,       // structural floor of the flybridge, let into the cockpit roof
  top: 3.5,        // coaming round the flybridge
};

/** Stations that several files share. */
export const S = {
  coam: 2.05,      // after end of the cockpit coamings
  bulk: 5.28,      // saloon's after bulkhead
  mast: 6.84,      // half way along her, straight ahead of the wheel
  nose: 10.95,     // forward face of the bridgedeck, where the trampolines begin
  front: 11.65,    // forward end of the cabins in the hulls
  beam: 13.3,      // crossbeam
};

/** Outer deck edge |t| along the length. */
export const Do = spline([
  [0.05, 3.5], [0.4, 3.6], [0.8, 3.7], [1.2, 3.77], [2, 3.86], [3, 3.925], [4.5, 3.975], [6, 3.98], [7.5, 3.94], [8.5, 3.88],
  [9.5, 3.79], [10.5, 3.65], [11.5, 3.48], [12.5, 3.26], [13.3, 3.05], [13.8, 2.92], [13.99, 2.89],
]);

/** Inner deck edge |t| of the free-standing bows (forward of the bridgedeck). */
export const Di = spline([[10.9, 1.5], [11.65, 1.72], [12.5, 2.12], [13.3, 2.5], [13.7, 2.72], [13.9, 2.83], [13.99, 2.86]]);

/** How far inboard the flare under the bridgedeck reaches: narrower ahead of the bridgedeck's forward face. */
export const wingIn = (s) => (s >= S.nose ? Di(s) : s <= S.nose - 0.3 ? 1.2 : 1.2 + ((Di(S.nose) - 1.2) * (s - S.nose + 0.3)) / 0.3);

/** Waterline half-beam of one hull (est: with the depth below, it floats her published weight). */
export const wl = spline([[0.05, 0.52], [1, 0.64], [3, 0.74], [5.5, 0.78], [8, 0.75], [10, 0.62], [11.7, 0.42], [12.9, 0.19], [13.5, 0.06], [13.72, 0]]);

/** Canoe-body depth (the keels below it, down to 1.37 m, are in hull.js). */
export const yk = spline([[0.05, -0.11], [1, -0.33], [3, -0.57], [5.5, -0.68], [8, -0.67], [10.5, -0.56], [12.5, -0.4], [13.4, -0.29], [13.72, -0.24]]);

/** Sheer height: nearly level, dropping down the sugar scoops. (The side view has it 1.8 m up; a little is added for the headroom.) */
export const sheer = spline([
  [0.05, 0.47], [0.3, 0.75], [0.7, 1.3], [1.1, 1.68], [1.45, 1.77], [2.05, 1.8], [3.5, 1.85], [5.5, 1.88], [7.5, 1.89], [9.5, 1.88],
  [11.5, 1.85], [13, 1.8], [13.7, 1.74], [13.9, 1.66], [13.99, 1.53],
]);

/** Top of the inboard skin at the sugar scoops (just under the transom steps). */
export const scoopTop = spline([
  [0.05, 0.4], [0.55, 0.41], [0.7, 0.58], [0.85, 0.63], [1.0, 0.8], [1.15, 0.84], [1.3, 1.02], [1.6, 1.05],
]);

/** Two low steps up from the platform to the cockpit (SAIL). */
export const stepY = (s) => (s < 0.55 ? 0.45 : s < 0.85 ? 0.67 : s < 1.15 ? 0.88 : Y.sole);

/** The chine: the topsides step out just above the water (Cruising World), here between these two heights. */
export const CHINE = [0.55, 0.64];
const STEP = 0.7;                       // how much of the flare from waterline to deck edge the step takes

/** Outboard half-breadth from the hull centreline at height y. */
export function uOut(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return w * Math.sqrt(Math.max(0, 1 - r * r)); }
  const sh = sheer(s), k = Math.min(1, sh / 1.9), a = CHINE[0] * k, b = CHINE[1] * k, D = Do(s) - C - w;
  if (y <= a) return w + 0.1 * D * (y / a);
  if (y <= b) return w + D * (0.1 + ((STEP - 0.1) * (y - a)) / (b - a));
  return w + D * (STEP + (1 - STEP) * Math.pow(Math.min(1, (y - b) / (sh - b)), 0.8));
}
/** |t| of the outer skin on the outboard side. */
export const tOut = (s, y) => C + uOut(s, y);
/** |t| of the interior lining on the outboard side. */
export const tLin = (s, y) => tOut(s, y) - 0.05;
/** |t| of the hull's inboard side below the water, for the edge of the cabin sole. */
export const tSole = (s, y) => 2 * C - tOut(s, y) + 0.05;
