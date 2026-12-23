// Cruising cat 46, A - principal dimensions and hull lines.
//
// Sources (NOTES.md has the list, and what they disagree about):
//  * Published by the builder: hull length 13.99 m, length overall 14.50 m, beam 7.96 m, draft 1.37 m, air draft 23.21 m,
//    light displacement 16.3 t. Waterline 45 ft (13.72 m): SAIL.
//  * Arrangement: from the published reviews (YACHT, SAIL, Cruising World, Yacht Style, The Multihull Group), in words.
//  * NO PLAN OR PROFILE WAS TRACED: the builder's drawings could not be opened where this model was made. Positions and
//    heights are estimates, fitted to the published figures and proportioned on the Cruising cat 51 (../cruisingcat51/), whose arrangement is alike.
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
  hullSole: 0.05,  // cabin sole in the hulls
  wing: 0.5,       // underside of the inboard hull flare the berths sit on
  under: 0.88,     // bridgedeck underside (clearance)
  sole: 1.1,       // saloon + cockpit sole (one level)
  bed: 0.72,       // berth platform in the hulls
  sill: 2.3,       // bottom of saloon glazing
  winTop: 3.0,     // top of saloon glazing
  ceil: 3.2,       // saloon ceiling
  roof: 3.32,      // coachroof top
  hardUnder: 3.1,  // underside of the cockpit roof
  well: 3.2,       // structural floor of the flybridge, let into the cockpit roof
  top: 3.5,        // coaming round the flybridge
};

/** Stations that several files share. */
export const S = {
  coam: 2.05,      // after end of the cockpit coamings
  bulk: 5.04,      // saloon's after bulkhead
  mast: 7.1,       // half way along her (YACHT, The Multihull Group), straight ahead of the wheel
  front: 11.65,    // forward face of the bridgedeck
  beam: 13.35,     // crossbeam
};

/** Outer deck edge |t| along the length. */
export const Do = spline([
  [0.05, 3.56], [0.4, 3.62], [0.8, 3.72], [1.2, 3.79], [2, 3.86], [3, 3.915], [4.5, 3.965], [6, 3.98], [7.5, 3.975], [8.5, 3.95],
  [9.5, 3.89], [10.5, 3.785], [11.5, 3.61], [12.5, 3.36], [13.3, 3.09], [13.8, 2.93], [13.99, 2.89],
]);

/** Inner deck edge |t| of the free-standing bows (forward of the bridgedeck). */
export const Di = spline([[11.4, 2.08], [11.65, 2.13], [12.5, 2.4], [13.3, 2.66], [13.7, 2.78], [13.9, 2.84], [13.99, 2.86]]);

/** Waterline half-beam of one hull (est: with the depth below, it floats her published weight). */
export const wl = spline([[0.05, 0.52], [1, 0.64], [3, 0.74], [5.5, 0.78], [8, 0.75], [10, 0.62], [11.7, 0.42], [12.9, 0.19], [13.5, 0.06], [13.72, 0]]);

/** Canoe-body depth (the keels below it, down to 1.37 m, are in hull.js). */
export const yk = spline([[0.05, -0.11], [1, -0.33], [3, -0.57], [5.5, -0.68], [8, -0.67], [10.5, -0.56], [12.5, -0.4], [13.4, -0.29], [13.72, -0.24]]);

/** Sheer height: high and nearly level (YACHT: higher topsides than her predecessor), dropping down the sugar scoops. */
export const sheer = spline([
  [0.05, 0.47], [0.3, 0.75], [0.7, 1.35], [1.1, 1.85], [1.45, 1.94], [2.05, 1.99], [3.5, 2.12], [5.5, 2.23], [7.5, 2.27], [9.5, 2.25],
  [11.5, 2.18], [13, 2.09], [13.7, 2.03], [13.9, 1.95], [13.99, 1.82],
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
