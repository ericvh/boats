// Monohull 48 - principal dimensions, hull lines, the vertical stack and the stations of the layout.
//
// Version modelled: standard (deep) keel, standard rig with the 106% genoa, three cabins with the
// owner's suite forward, longitudinal galley to port, second head to starboard. Sources: NOTES.md.
//
// This file imports nothing: the Monohull 54, A has a file of the same shape, and the shared builders
// in this folder (assemble.js and the files it calls) take either one.
//
// Coordinates: t to starboard, y above the waterline, s forward of the transom (metres).

export const SPEC = {
  name: 'Monohull 48', short: 'Monohull 48',
  layout: 'deep keel, 3 cabins, owner’s suite forward, longitudinal galley',
  loa: 15.29, hull: 14.32, beam: 4.85, draft: 2.35, lwl: 13.35, displacement: 13900, ballast: 3850,
  airDraft: 21.4,                                     // est: not published
};

// ---------------------------------------------------------------- hull lines, [s, value] knots

/** Deck-edge half-breadth: plumb bow, the beam carried well aft to a broad transom. */
export const DECK_HALF = [[0, 2.08], [0.6, 2.22], [1.5, 2.33], [3, 2.405], [4.5, 2.425], [6, 2.42], [7.5, 2.37], [9, 2.24], [10.5, 1.98], [11.8, 1.6], [12.8, 1.16], [13.6, 0.68], [14.05, 0.32], [14.32, 0.04]];
/** Deck-edge height: a nearly straight sheer, rising a little to the bow. */
export const SHEER = [[0, 1.3], [3, 1.31], [6, 1.34], [9, 1.39], [12, 1.48], [14.32, 1.6]];
/** Underside of the canoe body on the centreline, then up the near-vertical stem. */
export const KEEL_LINE = [[0, 0.16], [0.6, 0.0], [1.5, -0.2], [3, -0.4], [5, -0.54], [7, -0.58], [9, -0.52], [11, -0.35], [12.6, -0.16], [13.7, -0.02], [13.95, 0.1], [14.12, 0.5], [14.25, 1.0], [14.32, 1.6]];
/** Section exponents: firm bilges (the chine) aft, softer and finer forward. */
export const N_S = [[0, 5.2], [2, 5.0], [5, 4.3], [8, 3.3], [10.5, 2.4], [12.5, 1.7], [14.32, 1.3]];
export const M_S = [[0, 2.6], [2, 2.6], [5, 2.4], [8, 2.1], [10.5, 1.6], [12.5, 1.25], [14.32, 1.05]];
/** Where the canoe body meets the water, aft and forward. */
export const WATERLINE = [0.6, 13.8];

// ---------------------------------------------------------------- the vertical stack (y above the waterline)

export const Y = {
  sole: -0.25,        // saloon sole: 2.0 m under the deckhead (YACHT measured 1.98-2.08 m in the saloon)
  aftSole: -0.2,      // aft cabin and heads soles, a step up: 1.95-2.0 m by the doors (YACHT 2.02 m aft cabin, 1.91-1.94 m heads; was -0.12)
  berth: 0.33,        // top of the aft-cabin mattresses
  fwdBerth: 0.52,     // owner's island bed, 0.57 m over its sole
  fwdSole: -0.05,     // owner's suite sole, raised where the hull narrows: 1.81 m at the way in (YACHT 1.91-1.95 m; lower puts the WC and shower tray through the hull)
  counter: 0.66,      // galley and vanity worktops
  cockpit: 0.85,      // cockpit sole
  seat: 1.3,          // cockpit benches and helm seats
  coaming: 1.62,      // cockpit backrests
  roofEdge: 1.74,     // cabin top at its edge
  roofCrown: 1.82,    // cabin top on the centreline
  platform: 0.42,     // bathing platform, folded down
  neck: 3.28,         // gooseneck: raised 0.3 m (from 2.98) so that the boom clears the hardtop and its panels by about 0.25 m
};

// ---------------------------------------------------------------- stations (s, metres forward of the transom)

export const S = {
  platform: -0.85,                 // aft edge of the bathing platform
  helmSeat: [0.12, 0.92],          // helmsman's benches across the stern
  wheel: 1.6, wheelT: 1.2, wheelR: 0.55,
  seats: [2.2, 4.6],               // cockpit benches
  table: [2.6, 4.15], tableW: 0.42,
  traveller: 2.32, track: 0.85,    // track: length of the mainsheet traveller, on the hardtop under the boom end (topside.js)
  trunkAft: 4.6,                   // aft face of the cabin trunk, companionway
  hatch: 5.65,                     // forward end of the sliding hatch
  stairs: [4.65, 5.75],
  aftCabin: [1.95, 5.85], aftBerth: [2.05, 4.3], cabinWall: 0.85,   // aft cabins: inboard wall at |t|
  head2: [5.85, 7.15],             // second head, starboard
  galley: [5.9, 8.45],             // longitudinal galley, port
  table2: [7.6, 9.25],             // saloon table, starboard
  settee: [7.2, 9.9],
  mainBulk: 10.0,                  // saloon / owner's suite
  mast: 8.85,                      // on the cabin top over the saloon, with a pillar under it
  ensuite: [10.05, 11.15],         // owner's shower (port) and WC (starboard)
  bed: [11.2, 13.1],
  fwdBulk: 13.3,                  // chain locker forward of it
  windscreen: [11.55, 12.3],       // the raked front of the trunk, over the owner's cabin
  trunkFwd: 12.3,
  sprit: 15.2,                     // tip of the bow roller and sprit (LOA)
};

/** Inboard edges (|t|) of the furniture: galley front, lockers over it, settee fronts, head vanity, aft-cabin
 *  locker, the owner’s ensuite walls; and the saloon table's span. */
export const IN = { galley: 1.5, locker: 1.95, settee: 1.35, vanity: 1.55, aftLocker: 1.65, ensuiteWall: 0.45, tableT: [0.3, 1.22] };

/** Cabin trunk half-width. */
export const TRUNK_HALF = [[4.6, 1.64], [7, 1.64], [9, 1.57], [10.5, 1.38], [11.55, 1.08], [12.3, 0.72]];
/**
 * Cockpit: bench fronts and coamings at |t|. walk: |t| from..to of the two walk-throughs aft, one each side down
 * the stern steps to the platform, either side of a raised lounge block across the middle of the stern (the
 * hardtop's aft frame stands on its corners) and inboard of the quarters (the builder's photos from astern).
 * console: colour of the moulded instrument console in front of each wheel.
 */
export const COCKPIT = {
  seatIn: 1.25, coaming: 1.8, walk: [1.0, 1.62], console: 'black',
  // galley: the block across the stern is an outdoor galley (plancha under a clear lid on top; on its after face a
  // locker door at |t| door and an open liferaft recess at t raft; shower box at t shower). Leave out for a lounge cushion.
  galley: { door: [-0.62, -0.1], raft: [0.06, 0.64], shower: 0.74 },
};

// ---------------------------------------------------------------- rig (heights y, stations s)

export const RIG = {
  main: { area: 64, neck: [Y.neck, 8.72], clew: [Y.neck + 0.1, 2.6], head: [19.8, 8.76] },     // area pub; P 16.5 (16.8 before the hardtop raised the boom), E 6.1 est
  hounds: 18.3,
  genoa: { area: 53, tack: [1.6, 14.22], head: [18.1, 9.0], clew: [2.1, 7.7] },              // area pub
  gennaker: { area: 140, tack: [1.75, 15.1], head: [19.3, 8.9], clew: [3.2, 4.0] },            // est
  spreaders: [6.6, 11.2, 15.3], chainT: 2.15, chainS: 8.6,
};

/** Fin keel (iron, with a bulb) and spade rudder: leading edges s0 at the root, s1 at the tip. */
export const KEEL = { s0: 8.45, root: 1.45, s1: 8.05, tip: 0.95, draft: SPEC.draft, bulb: 1.5 };
export const RUDDER = { s0: 1.75, root: 0.62, tip: 0.42, draft: 2.0 };
/** Hull windows [s0, s1, y0, y1] (each side), and the trunk-side window band [s0, s1]. */
export const HULL_WINDOWS = [[6.5, 9.1, 0.74, 0.9], [10.7, 12.0, 0.84, 0.98], [3.3, 4.1, 0.86, 0.98]];
export const TRUNK_WINDOW = [5.15, 11.3];
/** Opening hatches: in the cabin top, and in the foredeck over the owner's cabin (s of their centres). */
export const ROOF_HATCHES = [7.2, 9.7, 10.9];
export const DECK_HATCHES = [12.95];
/** Stanchions along each side. */
export const STANCHIONS = [2.5, 4.7, 6.9, 9.1, 11.3];

/**
 * Composite hardtop over the cockpit (est: the builder's option, with 1,300 W of solar panels; no drawing published - the
 * plan is measured off the builder's photo from straight above, against the 4.85 m beam). s0..s1: its aft and forward
 * edges; under: its underside, 1.97 m over the cockpit sole; aft / wide / nose: half-widths of the narrow part over
 * the helm stations, of the full-width part over the cockpit, and of the short front edge; notch: where it steps
 * out from the one to the other, s from..to; chamfer: where the slanted front corners begin; legAft: |t| of the
 * stainless frame on the helm benches; mid, midKind: where the middle legs stand, and what they are;
 * skylights: [s from, s to, |t| from, |t| to] of the two openings over the wheels.
 */
export const HARDTOP = {
  s0: 0.3, s1: 4.98, under: Y.cockpit + 1.97, aft: 1.17, wide: 1.71, nose: 0.92, notch: [1.6, 2.18], chamfer: 3.95,
  legAft: 0.95, mid: 2.55, midKind: 'ladder', skylights: [1.45, 2.3, 0.4, 0.98], front: 'tubes',
};
/**
 * Black-framed glass windscreen across the front of the cockpit (an option, on by default: a builder photo of the
 * 48 shows it). Measured off the side and quarter photos (est, about ±15 cm): its sides start on the coamings at s0
 * (|t| = halfAft), just ahead of the middle legs, and run forward onto the coachroof edge (|t| = half), the top rail
 * rising in a straight line from h0 over the coaming to h over the roof at top (on the centreline; arch lower at the
 * sides); the raked front comes down to the roof at base, just ahead of the closed sliding hatch. bow: how far the
 * middle of the front stands forward of its ends, in plan; round: how much the front bulges (the 48's is rounder).
 * posts: the front's mullions, as fractions of half; brace: a diagonal (the 54) or upright post in each side.
 */
export const WINDSCREEN = { s0: 3.35, halfAft: 1.72, top: 5.3, base: 5.72, half: 1.56, h0: 0.12, h: 0.52, arch: 0.06, bow: 0.1, round: 0.14, posts: [0.42], brace: false };

/** Swim ladder: its centre stands `edge` m in from the starboard end of the bathing platform (Yachting Monthly's photo
 *  from astern). Leave out for a ladder 45% of the way out to starboard. */
export const LADDER = { edge: 0.3 };

export const MAT = { hullColour: 0xf2f2ee, stripe: 0x3d4247 };
