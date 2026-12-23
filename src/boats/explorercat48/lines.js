// Explorer cat 48 - principal dimensions and lines.
//
// Sources (URLs in NOTES.md):
//  * Published: length 14.70 m, beam 7.85 m, draft 1.50 m, 17 t empty, mast 24.3 m above the water.
//  * Plan positions: traced from the builder's cutaway plan, scaled on the length. Good to about +/-5 cm.
//  * Heights outside: traced from the builder's side view, scaled the same way (+/-5 cm).
//  * NOT published, so estimated: heights inside, bridgedeck clearance, hull sections, how the hull rooms meet the saloon.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline } from '../../kit.js';

export const SPEC = {
  name: 'Explorer cat 48',
  short: 'Explorer cat 48',
  layout: 'owner’s cabin to starboard with its own door to the aft deck, two double cabins and a bunk in the saloon',
  loa: 14.7, beam: 7.85, draft: 1.5,
};

/** Piecewise-linear interpolation through [x, y] knots: she is made of flat plates. */
export const pl = (k) => (x) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (x - k[i - 1][0])) / (k[i][0] - k[i - 1][0] || 1);
  return k[k.length - 1][1];
};

export const C = 3.02;                         // hull centreline from the boat's centreline
export const Y = {
  under: 0.72, sole: 0.85, step: 1.0,          // bridgedeck underside; saloon sole; wooden step in the saloon and the cockpit sole
  aft: 0.58, swim: 0.18, fore: 1.3,            // wooden aft decks, swim platforms, foredeck
  hull: -0.35, ceil: 2.88, house: 2.21,        // hull soles, saloon ceiling, top of the white deckhouse sides
  roofSole: 2.95, helm: 2.21,                  // soles of the roof cockpit and of the helm well
};

const doT = spline([[0, 3.2], [0.12, 3.46], [0.4, 3.74], [1, 3.77], [3, 3.86], [5, 3.92], [6.5, 3.925], [8, 3.925], [9, 3.91], [10, 3.86], [11, 3.73], [12, 3.55], [13, 3.37], [14, 3.2], [14.39, 3.12]]);
/** Outer edge of the deck. */
export const Do = (s) => doT(s);
/** Inner edge of the sterns and of the free bows. */
export const Di = pl([[0, 2.84], [0.15, 2.63], [1, 2.47], [2.2, 2.35], [12.34, 2.34], [12.8, 2.36], [13.3, 2.38], [13.7, 2.5], [14.2, 2.75], [14.39, 2.98]]);
export const wl = spline([[0.12, 0.3], [1, 0.46], [2.4, 0.61], [4.3, 0.735], [6.5, 0.79], [8.5, 0.775], [10, 0.69], [11.3, 0.56], [12.5, 0.38], [13.6, 0.18], [14.3, 0.055], [14.55, 0.02]]);
export const yk = spline([[0, -0.03], [0.12, -0.06], [1.5, -0.27], [2.9, -0.48], [4.3, -0.64], [7.1, -0.83], [9.5, -0.81], [11.3, -0.75], [12.8, -0.55], [13.9, -0.36], [14.55, -0.22]]);
const sheerF = spline([[1.77, 1.12], [3.2, 1.22], [6, 1.4], [8.95, 1.52], [12, 1.545], [14.4, 1.55]]);
export const sheer = (s) => (s < 1.77 ? 0.2 + (s * 0.92) / 1.77 : sheerF(s));

/** Topsides, |t| at height y, with a little hollow in the bows. */
export const tOut = (s, y) => { const w = C + wl(s); return w + (Do(s) - w) * Math.pow(Math.min(1, Math.max(0, y) / sheer(s)), 0.8); };
/** The bows rake backwards: how far a point at height y stands ahead of its station. */
export const rake = (s, y) => (s < 13 ? 0 : (0.2 * (s - 13) * (1 - Math.max(0, y) / 1.55)) / 1.39);

/** Underside of the bridgedeck where it meets the hulls, |t| and height: lower under the aft decks. */
export const WING = 1.8;
export const yWing = pl([[3.2, 0.5], [3.4, Y.under]]);

/** White deckhouse sides: foot on the side deck, top edge, its height; and the inner faces of the arms beside the foredeck. */
export const foot = pl([[2.8, 3.36], [9, 3.36], [10, 3.18], [12.3, 2.55]]);
export const topT = pl([[3, 2.95], [8.6, 2.95], [12.3, 2.44]]);
export const topY = pl([[7.5, Y.house], [12.3, 1.58]]);
export const armT = pl([[9.55, 1.65], [12.3, 1.92]]);

/** Glazing round the saloon, half outline [|t|, s]; its foot stands on the deckhouse, and drops to the foredeck in front. */
export const GLASS = [[0, 9.83], [1.15, 9.83], [1.5, 9.55], [2.95, 8.3], [2.95, 3.45]];
export const ROOM = 4.3;                       // after bulkhead of the saloon

/** Inside of the hull plating, |t| at height y: outboard, and inboard below the saloon's level. */
export const lin = (s, y) => (y < 0 ? C + wl(s) * Math.sqrt(Math.max(0, 1 - (y / yk(s)) ** 2)) : tOut(s, y)) - 0.06;
export const linIn = (s, y) => (y < 0 ? C - wl(s) * Math.sqrt(Math.max(0, 1 - (y / yk(s)) ** 2)) + 0.06 : (C - wl(s)) + (WING - C + wl(s)) * Math.min(1, y / Y.under) ** 1.3 + 0.06);

/** Panes of the hull windows, [s, y]: triangles and wedges between diagonal struts. */
export const PANES = [
  [[5.54, 1.02], [6.02, 1.045], [5.67, 0.88]], [[5.93, 0.86], [6.26, 1.055], [6.52, 1.07], [6.64, 0.9]],
  [[6.65, 1.07], [7.1, 1.095], [7.2, 1.02], [7.08, 0.915], [6.8, 0.89]], [[7.26, 1.11], [7.37, 1.12], [7.31, 1.055]], [[7.24, 0.915], [7.36, 0.92], [7.3, 0.985]],
  [[7.41, 1.01], [7.57, 1.12], [7.94, 1.145], [8.01, 0.965], [7.54, 0.92]], [[8.06, 1.13], [8.72, 1.175], [8.35, 0.97], [8.15, 0.96]], [[8.58, 1.01], [8.94, 1.17], [8.94, 1.0]],
];
export const BAND = { s0: 5.45, s1: 9.02, y0: 0.82, y1: 1.21 };
/** Windows in the deckhouse sides, [s, y] corners; each with a mullion. */
export const SIDE = [[[4.87, 1.42], [5.05, 2.04], [6.05, 2.04], [6.05, 1.44]], [[9.07, 1.58], [9.17, 1.84], [9.96, 1.74], [9.96, 1.59]]];

/** Hexagonal window in the saloon floor, [t, s]. */
export const HEX = [[-0.15, 7.02], [0.36, 7.3], [0.36, 7.9], [-0.15, 8.18], [-0.66, 7.9], [-0.66, 7.3]];
/** Mast: foot on the roof, head [y, s]; she rakes it well aft. */
export const MAST = { foot: [3.16, 9.08], head: [24.1, 8.2] };
export const mastS = (y) => MAST.foot[1] + ((MAST.head[1] - MAST.foot[1]) * (y - MAST.foot[0])) / (MAST.head[0] - MAST.foot[0]);
