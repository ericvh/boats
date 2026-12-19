// Monohull 26, sport: principal dimensions, hull lines and the heights the layout is built to.
//
// Sources, and what is published, traced or estimated: NOTES.md. The sailing
// specification (src/sail/specs.js, entry mono26) copies the hull knots below; if they
// change, copy them there again.
//
// Boat coordinates, metres: t to starboard, y above the waterline, s forward of the transom.

import { spline, clamp } from '../../kit.js';

const FT = 0.3048;

export const SPEC = {
  name: 'Monohull 26, sport',
  short: 'Monohull 26, sport',
  layout: 'fixed fin keel, fractional sloop, retracting bowsprit, cuddy cabin',
  loa: 8.0, beam: 2.51, draft: 1.49, lwl: 6.71,            // pub: builder, class
  displacement: 1315, ballast: 635,                         // pub
  stoop: true,
};

// ---------------------------------------------------------------- hull lines, as [s, value] knots

/** Deck-edge half-breadth. Plumb, fairly wide transom; greatest beam a little aft of amidships. */
export const DECK_HALF = [[0, 0.93], [0.5, 1.03], [1, 1.11], [1.5, 1.17], [2, 1.215], [2.5, 1.243], [3, 1.255], [3.5, 1.255], [4, 1.243],
  [4.5, 1.215], [5, 1.165], [5.5, 1.09], [6, 0.98], [6.5, 0.83], [7, 0.63], [7.4, 0.44], [7.7, 0.27], [7.9, 0.12], [8.0, 0.03]];
/** Deck-edge height: a low, almost straight sheer rising gently to the bow. */
export const SHEER = [[0, 0.72], [2, 0.73], [4, 0.77], [6, 0.85], [7, 0.91], [8, 0.98]];
/** Underside of the canoe body on the centreline, then up the raked stem (keel and rudder are separate). */
export const KEEL_LINE = [[0, 0.06], [0.3, 0.0], [0.8, -0.08], [1.5, -0.17], [2.5, -0.25], [3.5, -0.29], [4.3, -0.29], [5, -0.26],
  [5.8, -0.2], [6.5, -0.11], [7.05, 0], [7.4, 0.24], [7.7, 0.5], [7.9, 0.77], [8.0, 0.95]];
/** Section shape: bigger N, firmer bilge; bigger M, flatter bottom. Fitted to the displacement (not published). */
export const N_S = [[0, 3.2], [1, 3.6], [2.5, 3.6], [4, 3.2], [5, 2.6], [6, 1.9], [7, 1.4], [8, 1.2]];
export const M_S = [[0, 2.6], [1, 2.5], [2.5, 2.2], [4, 1.9], [5, 1.6], [6, 1.3], [7, 1.1], [8, 1.0]];
/** Where the canoe body meets the water, aft and forward. */
export const WATERLINE = [0.3, 7.05];

export const Do = spline(DECK_HALF), sheer = spline(SHEER), keelLine = spline(KEEL_LINE);
const nS = spline(N_S), mS = spline(M_S);

/** Half-breadth of the outer skin at height y: the same shape the physics floats. */
export function hb(s, y) {
  const k = keelLine(s), h = sheer(s), v = clamp((y - k) / Math.max(1e-3, h - k), 0, 1);
  return (Do(s) - 0.02) * Math.pow(1 - Math.pow(1 - v, nS(s)), 1 / mS(s));
}
/** Inside of the hull liner. */
export const lin = (s, y) => Math.max(0.004, hb(s, y) - 0.03);

// ---------------------------------------------------------------- the vertical stack

export const Y = {
  sole: -0.17,        // cabin sole, over the keel sump (est: sitting headroom about 1.25 m under the cabin top)
  berth: 0.2,         // settee and V-berth flats
  cushion: 0.3,
  cockpit: 0.34,      // cockpit sole: above the waterline, drained by scuppers in the transom
  bench: 0.56,        // the low moulded benches along the cockpit sides
  roofEdge: 1.07,     // cabin top at its edge
  roofCrown: 1.13,    // cabin top on the centreline
  neck: 1.78,         // gooseneck
};

/** Lengthwise stations. */
export const S = {
  cockpitAft: 0.12, cockpitFwd: 3.78,     // the 12 ft cockpit (pub: 3.7 m)
  bench0: 0.9, bench1: 3.7,
  hatch: 4.45,                            // forward end of the companionway opening in the cabin top
  trunkFwd: 5.95,                         // front of the cabin trunk
  bulk: 6.95,                             // forward bulkhead: the sealed bow buoyancy compartment lies ahead of it (pub)
  mast: 5.08, traveller: 1.05, rudder: -0.06, chain: 5.05,
  sprit: 9.25,                            // bowsprit end, run out (est: about 1.25 m beyond the stem)
};

/** Half-widths: cockpit well (to the bench fronts), cockpit to the coaming, and the cabin trunk. */
export const WELL = 0.5;
export const cockHalf = (s) => Do(s) - 0.3;
export const trunkHalf = spline([[3.78, 0.82], [4.6, 0.84], [5.3, 0.78], [5.95, 0.55]]);
/** Deck height at (s, t), with a little camber. */
export const deckY = (s, t) => sheer(s) + 0.035 * (1 - Math.min(1, (t / Do(s)) ** 2));
/** Cabin top height at (s, t): a low, slightly cambered top sloping down at the front. */
export const roofY = (s, t) => {
  const fall = s > 5.3 ? (s - 5.3) * 0.22 : 0;
  return Y.roofCrown - fall - (Y.roofCrown - Y.roofEdge) * Math.min(1, (t / trunkHalf(s)) ** 2);
};

export { FT };
