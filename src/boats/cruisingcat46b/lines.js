// Cruising cat 46, B - principal dimensions and hull lines.
//
// Sources (listed in NOTES.md):
//  * Published: hull length 13.87 m (14.48 m with the sprit), waterline 13.42 m, beam 7.35 m, draft 1.65 m,
//    mast height above water 22.9 m, light displacement 17.67 t, bridgedeck clearance 1.02 m (3 ft 4 in).
//  * Published in words, by the reviews: which room is where, narrow waterlines under a step in the hull,
//    high boxy topsides with one long window strip, the roof carried forward over the forward cockpit.
//  * NOT published, so estimated here: every position within those outlines, and every height but the
//    bridgedeck's and the mast's. No plan drawing could be opened when this was made.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline, lerp } from '../../kit.js';

export const SPEC = {
  name: 'Cruising cat 46, B',
  short: 'Cruising cat 46 B',
  layout: 'owner’s version (owner’s cabin aft and a double forward to starboard, a double aft and a utility room to port)',
  loa: 14.48, hull: 13.87, beam: 7.35, draft: 1.65, airDraft: 22.9, displacement: 17670,
};

/** Hull centreline offset from the boat centreline. */
export const C = 2.62;

/** Key heights above the waterline. */
export const Y = {
  hullSole: -0.1,  // cabin sole in the hulls
  wing: 0.5,       // underside of the inboard hull flare the berths sit on
  under: 1.02,     // bridgedeck underside (published clearance)
  sole: 1.2,       // saloon + cockpit sole (one level)
  bed: 0.54,       // berth platform in the hulls
  sill: 2.17,      // bottom of the saloon glazing
  winTop: 2.93,    // top of the saloon glazing
  ceil: 3.2,       // saloon ceiling
  hardUnder: 3.28, // underside of the roof over the two cockpits
  top: 3.5,        // the roof, from the stern to the forward cockpit in one level
  helm: 2.3,       // helm station floor
  foot: 1.38,      // forward cockpit floor
  lounge: 1.92,    // the sunbeds either side of it
};

/** Outer deck edge |t| along the length. */
export const Do = spline([
  [0, 3.4], [0.5, 3.45], [1, 3.5], [2, 3.57], [3, 3.62], [4.5, 3.66], [6, 3.675], [7.5, 3.67], [9, 3.63], [10, 3.56],
  [11, 3.42], [12, 3.21], [12.8, 3.0], [13.4, 2.82], [13.75, 2.69], [13.87, 2.64],
]);

/** Inner deck edge |t| of the free-standing bows (forward of the foredeck). */
export const Di = spline([[11.6, 1.96], [12.0, 2.06], [12.6, 2.25], [13.2, 2.43], [13.7, 2.57], [13.87, 2.6]]);

/** Waterline half-beam of one hull (estimated, with the depth below, to float the published weight). */
export const wl = spline([
  [0, 0.58], [1, 0.72], [2.5, 0.84], [5.5, 0.87], [8, 0.83], [9.5, 0.74], [10.7, 0.6], [11.8, 0.4], [12.7, 0.2], [13.2, 0.08], [13.42, 0],
]);

/** Canoe-body depth (the fixed keels below it, down to 1.65 m, are in hull.js). */
export const yk = spline([
  [0, -0.16], [1, -0.4], [3, -0.63], [6, -0.75], [8.5, -0.73], [11, -0.61], [12.5, -0.47], [13.42, -0.3], [13.87, -0.22],
]);

/** Sheer height: high, and nearly straight. */
export const sheer = spline([
  [0, 0.36], [0.4, 0.44], [0.75, 1.0], [1.1, 1.62], [1.5, 1.98], [1.9, 2.08], [3, 2.12], [6, 2.15], [9, 2.16], [11.5, 2.12], [13.87, 2.04],
]);

/** Transom step heights, up from the platform to the cockpit. */
export const STEPS = [[0, 0.32, 0.36], [0.32, 0.6, 0.57], [0.6, 0.88, 0.78], [0.88, 1.16, 0.99]];
export const stepY = (s) => { for (const [, b, y] of STEPS) if (s < b) return y; return Y.sole; };
export const TOPSTEP = STEPS[3][1];

/** Top of the inboard skin at the stern (just under the transom steps). */
export const scoopTop = spline([[0, 0.31], [0.32, 0.32], [0.4, 0.5], [0.6, 0.53], [0.68, 0.71], [0.88, 0.74], [0.96, 0.93], [1.16, 0.96], [1.4, 1.02]]);

/** Inboard reach of each hull's flare (sd: which hull): further in where a berth or a stair needs the room. */
const WING = {
  1: spline([[1.2, 1.5], [4.4, 1.5], [4.88, 1.04], [11.2, 1.02]]),
  '-1': spline([[1.2, 1.5], [6.1, 1.5], [6.62, 1.04], [7.5, 1.04], [7.95, 1.5], [11.2, 1.5]]),
};
export const wingU = (s, sd) => WING[sd](s);

/** The step along the hull: its foot, its top, and how far it stands out. It dies away at both ends. */
export const CHINE = [0.56, 0.62];
/** Outboard half-breadth from the hull centreline at height y. */
export function uOut(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return w * Math.sqrt(Math.max(0, 1 - r * r)); }
  const top = Do(s) - C, h = sheer(s), k = Math.min(1, h / 2), a = CHINE[0] * k, b = CHINE[1] * k;      // squashed with the sheer at the stern
  const full = lerp(w, top, 0.22), out = lerp(w, top, 0.72);
  if (y <= a) return lerp(w, full, (y / a) ** 0.8);
  if (y <= b) return lerp(full, out, (y - a) / (b - a));
  return lerp(out, top, Math.min(1, (y - b) / (h - b)));
}
/** |t| of the outer skin on the outboard side. */
export const tOut = (s, y) => C + uOut(s, y);
/** |t| of the interior lining on the outboard side. It runs straight past the step. */
export const tLin = (s, y) => (y > 0 && y < CHINE[1] ? C + lerp(wl(s), uOut(s, CHINE[0]), Math.min(1, y / CHINE[0])) : tOut(s, y)) - 0.05;

/** Foot of the deckhouse (|t| at station s): the inner edge of the side deck. */
export const houseFoot = spline([[4.8, 2.78], [6.5, 2.77], [7.8, 2.72], [8.6, 2.64]]);

// The deckhouse and what lies ahead and astern of it.
export const AFT = 4.8;                                   // after bulkhead, with the sliding doors
export const FWD = 8.62;                                  // forward bulkhead, with the door to the forward cockpit
export const MAST = [8.28, 7.86];                         // the mast's s at the roof and at its head
export const COAM = 1.86;                                 // inboard face of the cockpit coamings
export const PIT = { s0: 8.66, s1: 10.72, half: 0.98 };   // forward cockpit: its floor between the sunbeds
export const DECKEND = 11.62;                             // forward edge of the solid foredeck
export const ROOF1 = 9.55;                                // forward edge of the roof, over the forward cockpit
export const FDOOR = [-0.98, -0.32];                      // forward door (t range)

// Room levels and the stairs, shared by the saloon and the hull rooms.
export const SOLE = Y.hullSole, BED = Y.bed;
export const ALC = 1.53;                                  // alcove ceiling under the cockpit seats
export const DOOR = 1.84;                                 // top of the hull doorways
export const SIDE = 2.4;                                  // inner face of the saloon sides
export const LEDGE = 2.09;                                // ledge round the saloon, just over the hull deckheads
export const LOW = 2.0;                                   // headroom limit beneath the saloon's joinery
const down = (u) => [0, 1, 2, 3, 4, 5].map((i) => +(u + i * 0.205).toFixed(3));
export const PS = { s0: 6.72, s1: 7.4, us: down(1.1) };    // port stairs, amidships
export const SA = { s0: 4.98, s1: 5.62, us: down(1.1) };   // starboard, to the owner's cabin
export const SF = { s0: 7.18, s1: 7.8, us: down(1.1) };    // starboard, to the forward cabin
export const ceilY = (s) => Math.min(sheer(s) - 0.1, LEDGE - 0.035);
