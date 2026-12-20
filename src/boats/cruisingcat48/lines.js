// Cruising cat 48 - principal dimensions and hull lines.
//
// Sources (URLs in NOTES.md):
//  * Published: hull length 14.43 m, length overall with bowsprit 14.93 m, beam 7.90 m,
//    draft 1.64 m, mast height above water 22.35 m, light displacement 16.7 t.
//  * Plan positions: traced from the builder's three plans (hulls, saloon/cockpit,
//    fly/deck), each calibrated on the hull length. Good to about +/-5 cm.
//  * Heights: scaled from the builder's side profile (+/-10 cm) and, inside, solved
//    from the designer's 360-degree tour (+/-5 cm).
//  * NOT published, so estimated here: bridgedeck clearance, hull sole height, berth
//    heights, hull section shape below the deck edge.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline } from '../../kit.js';

export const SPEC = {
  name: 'Cruising cat 48',
  short: 'Cruising cat 48',
  layout: 'owner’s version (whole port hull for the owner, two double cabins to starboard)',
  loa: 14.93, hull: 14.43, beam: 7.9, draft: 1.64, airDraft: 22.35, displacement: 16700,
};

/** Hull centreline offset from the boat centreline. */
export const C = 2.89;

/** Key heights above the waterline. */
export const Y = {
  hullSole: -0.05, // cabin sole in the hulls (estimated)
  wing: 0.46,      // underside of the inboard hull flare the berths sit on (estimated)
  under: 0.8,      // bridgedeck underside (estimated)
  sole: 1.0,       // saloon + cockpit sole (one level)
  bed: 0.5,        // berth platform in the hulls (estimated)
  sill: 2.15,      // bottom of saloon glazing
  winTop: 2.83,    // top of saloon glazing
  ceil: 3.08,      // saloon ceiling
  roof: 3.18,      // coachroof top
  hardUnder: 3.2,  // underside of the cockpit hardtop
  top: 3.45,       // rim of the hardtop
  well: 3.08,      // lounge footwell floor, dropped through the hardtop
  helm: 2.28,      // helm station floor
  foot: 1.7,       // foredeck footwell floor (estimated)
};

/** Outer deck edge |t| along the length (traced from the hull plan). */
export const Do = spline([
  [0, 3.62], [0.18, 3.64], [0.44, 3.66], [0.7, 3.715], [0.96, 3.777], [1.22, 3.788], [1.74, 3.82], [2.26, 3.84],
  [2.78, 3.86], [3.3, 3.88], [3.82, 3.9], [4.34, 3.912], [4.86, 3.923], [5.9, 3.944], [7.46, 3.95], [8.5, 3.933],
  [9.02, 3.912], [9.54, 3.892], [10.06, 3.85], [10.58, 3.8], [11.1, 3.725], [11.62, 3.642], [12.14, 3.538],
  [12.66, 3.434], [13.18, 3.3], [13.7, 3.153], [14.22, 2.99], [14.36, 2.93], [14.43, 2.9],
]);

/** Inner deck edge |t| of the free-standing bows (forward of the bridgedeck). */
export const Di = spline([[12.8, 2.36], [13.0, 2.42], [13.4, 2.5], [14.0, 2.72], [14.36, 2.85], [14.43, 2.88]]);

/** Waterline half-beam of one hull (estimated: wide enough for the traced cabin soles; with the depth below, about 18 t). */
export const wl = spline([
  [0, 0.56], [1.0, 0.71], [2.4, 0.845], [6.0, 0.87], [8.5, 0.85], [10.5, 0.77], [11.5, 0.71], [12.2, 0.6], [13.2, 0.33], [14.1, 0.1], [14.4, 0],
]);

/** Canoe-body depth (the fixed keels below it, down to 1.64 m, are in hull.js). */
export const yk = spline([
  [0, -0.14], [1.0, -0.33], [3.0, -0.54], [6.0, -0.64], [8.5, -0.64], [11.0, -0.57], [13.0, -0.46], [14.1, -0.34], [14.43, -0.28],
]);

/** Sheer height (side profile). */
export const sheer = spline([
  [0, 0.34], [0.45, 0.44], [0.8, 0.95], [1.15, 1.45], [1.5, 1.74], [1.8, 1.79], [2.43, 1.87], [2.8, 1.91], [4.0, 1.99],
  [6.0, 2.02], [8.0, 2.04], [9.5, 2.06], [11.0, 2.02], [12.5, 1.94], [14.0, 1.83], [14.43, 1.79],
]);

/** Transom step heights. */
export const STEPS = [[0, 0.42, 0.34], [0.42, 0.7, 0.56], [0.7, 0.97, 0.78]];
export const stepY = (s) => { for (const [, b, y] of STEPS) if (s < b) return y; return Y.sole; };

/** Top of the inboard skin at the sugar scoops (just under the transom steps). */
export const scoopTop = spline([[0, 0.29], [0.42, 0.3], [0.5, 0.45], [0.7, 0.52], [0.8, 0.68], [0.97, 0.74], [1.1, 0.8], [1.4, 0.8]]);

/** Inboard reach of the hull flare: wider forward, where the guest berth needs it. */
export const wingU = spline([[8.8, 1.1], [9.25, 0.85], [12.6, 0.85]]);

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

/** Foot of the coachroof (|t| at station s): the inner edge of the side deck. */
export const houseFoot = spline([[5.75, 3.0], [6.2, 3.0], [7.0, 2.95], [7.8, 2.9], [8.5, 2.78], [9.3, 2.62]]);

// Room levels and the openings where the stairs pass, shared by the saloon and the hull rooms.
export const SOLE = Y.hullSole, BED = Y.bed;
export const ALC = 1.34;              // alcove ceiling under the cockpit seats
export const LOW = 1.82;              // headroom limit beneath the galley counter and sofa shelf
export const DOOR = 1.8;              // top of the hull doorways
export const LEDGE = 1.97;            // oak ledge round the saloon, just over the hull deckheads
export const SIDE = 2.55;             // inner face of the saloon sides
export const PS = { s0: 7.64, s1: 8.34, us: [1.28, 1.6, 1.83, 2.07, 2.3] };   // port stairs
export const SS = { s0: 6.82, s1: 7.52, us: [1.4, 1.6, 1.8, 1.98, 2.15] };    // starboard stairs
export const SLOT = [6.82, 8.2];      // starboard passage open to the saloon above
export const ceilY = (s) => Math.min(sheer(s) - 0.1, LEDGE - 0.035);

/** Port settee, hatch and deck edges shared between files. */
export const COAM = 1.95;            // inboard face of the cockpit coamings
export const PIT = { s0: 11.5, s1: 12.35, half: 1.72 };  // foredeck footwell
