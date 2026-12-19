// Dufour 54 - principal dimensions, hull lines, the vertical stack and the stations of the layout.
//
// Version modelled: deep keel, standard rig with the self-tacking jib, three cabins with the owner's
// suite forward (forward-facing island bed, WC to port and shower to starboard of the way in), L galley
// and second head to starboard. Sources: NOTES.md.
//
// The model is built by ../dufour48/assemble.js from this file, which has the same shape as the
// Dufour 48's. It imports nothing.
//
// Coordinates: t to starboard, y above the waterline, s forward of the transom (metres).

export const SPEC = {
  name: 'Dufour 54', short: 'Dufour 54',
  layout: 'deep keel, self-tacking jib, 3 cabins, owner’s suite forward, longitudinal galley',
  loa: 16.84, hull: 15.9, beam: 5.25, draft: 2.4, lwl: 14.85, displacement: 16600, ballast: 4900,
  airDraft: 24.0,                                     // pub: YACHT, mast height above the water
};

// ---------------------------------------------------------------- hull lines, [s, value] knots

/** Deck-edge half-breadth: plumb bow, the beam carried well aft to a broad transom. */
export const DECK_HALF = [[0, 2.27], [0.7, 2.42], [1.7, 2.53], [3.3, 2.605], [5, 2.625], [6.7, 2.62], [8.3, 2.565], [10, 2.42], [11.7, 2.14], [13.1, 1.73], [14.2, 1.26], [15.1, 0.74], [15.6, 0.35], [15.9, 0.04]];
/** Deck-edge height. */
export const SHEER = [[0, 1.38], [3.3, 1.39], [6.7, 1.42], [10, 1.48], [13.3, 1.58], [15.9, 1.72]];
/** Underside of the canoe body on the centreline, then up the near-vertical stem. */
export const KEEL_LINE = [[0, 0.17], [0.65, 0.0], [1.7, -0.21], [3.3, -0.42], [5.5, -0.56], [7.8, -0.6], [10, -0.54], [12.2, -0.36], [14, -0.16], [15.2, -0.02], [15.5, 0.1], [15.68, 0.5], [15.82, 1.05], [15.9, 1.72]];
/** Section exponents: firm bilges (the chine) aft, softer and finer forward. */
export const N_S = [[0, 5.2], [2.2, 5.0], [5.5, 4.3], [8.9, 3.3], [11.7, 2.4], [13.9, 1.7], [15.9, 1.3]];
export const M_S = [[0, 2.6], [2.2, 2.6], [5.5, 2.4], [8.9, 2.1], [11.7, 1.6], [13.9, 1.25], [15.9, 1.05]];
/** Where the canoe body meets the water, aft and forward. */
export const WATERLINE = [0.65, 15.3];

// ---------------------------------------------------------------- the vertical stack (y above the waterline)

export const Y = {
  sole: -0.3,         // saloon sole: about 2.05 m under the deckhead
  aftSole: -0.24,     // aft cabin and heads soles, a step up (lowered 8 cm as on the 48, after YACHT's 48 figures)
  berth: 0.32,        // top of the aft-cabin mattresses
  fwdBerth: 0.44,     // owner's island bed, 0.6 m over its sole
  fwdSole: -0.16,     // owner's suite sole: 1.95 m at the way in (was -0.08, 1.87 m), the WC and shower tray drawn to fit the hull
  counter: 0.62,      // galley and vanity worktops
  cockpit: 0.9,       // cockpit sole
  seat: 1.36,         // cockpit benches and helm seats
  coaming: 1.7,       // cockpit backrests
  roofEdge: 1.76,     // cabin top at its edge
  roofCrown: 1.85,    // cabin top on the centreline
  platform: 0.45,     // bathing platform, folded down
  neck: 3.4,          // gooseneck: raised 0.3 m (from 3.1) so that the boom clears the hardtop and its panels by about 0.3 m
};

// ---------------------------------------------------------------- stations (s, metres forward of the transom)

export const S = {
  platform: -0.95,
  helmSeat: [0.12, 1.0],
  wheel: 1.75, wheelT: 1.32, wheelR: 0.6,
  seats: [2.4, 4.3],
  table: [2.6, 3.95], tableW: 0.45,
  traveller: 2.55, track: 0.95,
  trunkAft: 4.3,                   // companionway, off D54-Classic-Master-scaled.png; it lies well under the hardtop and windscreen
  hatch: 5.4,
  stairs: [4.35, 5.45],
  aftCabin: [1.75, 4.92], aftBerth: [1.8, 3.75], cabinWall: 0.48,   // inboard wall beside the engine box and stairs
  head2: [4.34, 5.6],              // beside the stairs, outboard of the lobby (LOBBY)
  galley: [9.2, 11.0],             // these three only for the 48's layout: the 54's are in SALOON
  table2: [7.5, 8.6],
  settee: [6.87, 9.2],
  mainBulk: 9.55,                  // its middle part, with the door: it is stepped either side (FORWARD)
  mast: 9.9,                       // on the cabin top over the saloon, just forward of the main bulkhead
  bed: [11.5, 13.66],
  fwdBulk: 13.78,                  // the sail locker (or skipper's cabin) is forward of it
  windscreen: [12.75, 13.6],
  trunkFwd: 13.6,
  sprit: 16.84,
};

export const IN = { galley: 1.62, locker: 2.1, settee: 1.45, vanity: 1.78, aftLocker: 1.5, tableT: [0.35, 1.32] };

/**
 * Lobbies either side of the stairs (Dufour's plan and photo 01): s from the aft cabin's door to the open portal from
 * the saloon; wall: |t| of the inboard wall of the second head (S.head2) and of the port room (port: s).
 */
export const LOBBY = { s: [4.92, 5.5], wall: 1.16, port: [4.34, 6.25] };

/**
 * The stepped main bulkhead and the owner's suite (D54-Classic-Master-scaled.png). door: t of the way in. wc: the WC and
 * basin to port, s, inboard wall at |t| wcIn, reaching aft of the bulkhead beside the saloon. shower: to starboard, inboard
 * wall at |t| showerIn; the galley reaches forward to it, inside |t| galleyIn. cupboard: s1 of the one beside the door.
 * wardrobe, vanity (port), locker, seat (starboard): s, with their fronts at |t| ...In; from s sides on the bed is boxed in.
 */
export const FORWARD = {
  door: [-0.73, -0.15], wc: [8.96, 10.28], wcIn: 0.85, wcLining: 1.9, shower: [10.08, 11.0], showerIn: 0.58, galleyIn: 0.72, cupboard: 9.95,
  wardrobe: [10.3, 11.3], wardrobeIn: 1.19, vanity: [11.3, 12.13], vanityIn: 1.1, locker: [11.02, 11.5], seat: [11.5, 12.13], lockerIn: 1.12, seatIn: 0.98, sides: 12.15,
};

/** Cabin trunk half-width. */
export const TRUNK_HALF = [[4.3, 1.82], [5.1, 1.78], [7.8, 1.78], [10, 1.7], [11.6, 1.5], [12.75, 1.18], [13.6, 0.8]];
/** Cockpit: bench fronts and coamings at |t|. */
export const COCKPIT = { seatIn: 1.36, coaming: 1.95, walk: [1.0, 1.76], console: 'white' };

// ---------------------------------------------------------------- rig (heights y, stations s)

export const RIG = {
  main: { area: 77, neck: [Y.neck, 9.77], clew: [Y.neck + 0.1, 3.4], head: [22.4, 9.81] },     // area pub; P 19.0 (19.3 before the hardtop raised the boom), E 6.4 est
  hounds: 20.3,
  jib: { area: 56, tack: [1.75, 15.8], head: [20.1, 10.05], clew: [2.6, 10.25] },             // area pub: self-tacking jib
  gennaker: { area: 170, tack: [1.9, 16.7], head: [21.5, 9.8], clew: [3.4, 4.6] },           // est
  spreaders: [7.2, 12.4, 17.2], chainT: 2.35, chainS: 9.65,
};

/** Fin keel (iron, with a bulb) and spade rudder: leading edges s0 at the root, s1 at the tip. */
export const KEEL = { s0: 9.55, root: 1.55, s1: 9.15, tip: 1.0, draft: SPEC.draft, bulb: 1.7 };
export const RUDDER = { s0: 1.95, root: 0.66, tip: 0.45, draft: 2.1 };
/** Hull windows [s0, s1, y0, y1] (each side), and the trunk-side window band [s0, s1]. */
export const HULL_WINDOWS = [[7.2, 10.1, 0.78, 0.95], [11.9, 13.3, 0.9, 1.04], [3.6, 4.5, 0.92, 1.05]];
export const TRUNK_WINDOW = [5.7, 12.5];
export const ROOF_HATCHES = [8.0, 10.7, 12.0];
export const DECK_HATCHES = [14.1];
export const STANCHIONS = [2.7, 5.1, 7.5, 9.9, 12.3, 14.0];

/** Composite hardtop over the cockpit with solar panels (est from Dufour's photos; see ../dufour48/lines.js for the fields). */
export const HARDTOP = {
  s0: 0.32, s1: 5.5, under: Y.cockpit + 1.97, aft: 1.14, wide: 1.86, nose: 1.0, notch: [1.75, 2.4], chamfer: 4.35,
  legAft: 0.95, mid: 2.8, midKind: 'blade', skylights: [1.62, 2.5, 0.4, 0.96], front: 'tubes',
};
/** Black-framed glass windscreen across the front of the cockpit (an option, on by default; see ../dufour48/lines.js for the
 *  fields). Taller and squarer-fronted than the 48's, with a diagonal brace in each side (the header photo): its top
 *  bar stands about two-thirds of the way from the coachroof up to the hardtop, which the front struts land on. */
export const WINDSCREEN = { s0: 3.0, halfAft: 1.86, top: 5.95, base: 6.36, half: 1.7, h0: 0.24, h: 0.8, arch: 0.07, bow: 0.12, round: 0.06, posts: [0.36], brace: true };

/** Swim ladder at the starboard end of the bathing platform, as on the 48 (IMG-1-Dufour-54.jpg from astern). */
export const LADDER = { edge: 0.3 };

/**
 * The 54's saloon (D54-Classic-Master-scaled.png and Dufour-54-Sailboat-Interior-01..08.jpg), unlike the 48's: an L galley
 * forward to starboard (galley: s of its run along the hull, galleyIn: |t| of its front; peninsula: |t| of the inboard
 * end of the peninsula across its after end, which carries the sink), a U settee aft of it (settee: s, setteeIn: |t|
 * of the seat fronts, returnIn: |t| of the inboard ends of the returns), a square table (table: s, tableT: |t|), a long
 * sofa along the port side (sofa: s, sofaIn: |t|), a sideboard forward of it, a chart cabinet aft (chart: s) against the port room's inboard wall (storage or office, photo 04); the galley's return: galleyReturn deep across the
 * main bulkhead, in to |t| returnGalleyIn; returnAftIn: the settee's after return stops short of the lobby; lockerIn: |t| of the white
 * overhead lockers' fronts. All est off the plan against the 15.9 m hull, ±15 cm.
 */
export const SALOON = {
  galley: [8.05, 10.065], galleyIn: 1.2, peninsula: 0.5, galleyReturn: 0.6, returnGalleyIn: 0.74,
  settee: [5.62, 8.035], setteeIn: 1.28, returnIn: 0.55, returnAftIn: 0.85, table: [6.25, 7.4], tableT: [0.5, 1.42], pouf: 0.2,
  sofa: [6.27, 7.55], sofaIn: 1.25, sideboard: [7.57, 8.25], sideboardIn: 0.65, cabinet: [8.25, 8.945], cabinetIn: 1.6, chart: [5.62, 6.22], chartIn: 0.86,
  // the upright linings: |t| of the lining and of the locker fronts over it, the lockers' underside, and the window
  // openings (s on each side, and y) in front of the long hull window
  lining: 2.0, lockerIn: 1.84, lockerY: 1.08, windows: [[7.25, 7.9]], windowsPort: [[7.3, 8.0], [8.3, 8.85]], windowY: [0.78, 0.95],
  portRoom: true, post: false,   // post: no compression post in the saloon (photos 01, 07: the centre is clear)
};

/** sole: colour of the saloon sole; the 54 in Dufour's photos has a light grey-beige oak (the 48's is smoked). */
export const MAT = {
  hullColour: 0xf2f2ee, stripe: 0x2f3438, sole: ['#b8ab98', '#7d7262'],
  oak: '#dfbd92', cushion: '#a08c78', hullLiner: '#a59c90',   // taupe upholstery and a warm grey-beige lining (photos 02, 03, 05)
};
