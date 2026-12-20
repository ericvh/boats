// Monohull 25 - principal dimensions and hull lines.
//
// Configuration: standard rig, pop-top, two-settee interior, the deck moulding used
// until the 1987 redesign, and any of the three keels she was sold with (KEELS).
// Sources, what is traced and what is estimated: NOTES.md.
//
// Coordinates: t to starboard, y above the waterline, s forward of the transom.

import { spline, clamp } from '../../kit.js';

const FT = 0.3048;

export const SPEC = {
  name: 'Monohull 25',
  layout: 'standard rig, pop-top, two-settee interior',
  loa: 7.62, beam: 2.44, draft: 1.52, draftKeelUp: 0.81, lwl: 6.76,          // draft, displacement and ballast: with the swing keel
  airDraft: +(33 * FT).toFixed(2), displacement: 1882, ballast: 680,
  headroom: { popTopDown: 1.69, popTopUp: 1.95, underDeckhead: 1.625 },
};

/**
 * The keels she was sold with (drafts, displacements and ballast published: NOTES.md). The swing keel, 1,500 lb on a pin, was
 * much the most common; the fixed fin, 1,900 lb, was the other; the wing keel, 1,750 lb, came later.
 * hull.js builds all three and index.js offers them as her Keel option; sail/specs.js sails her by the one chosen.
 */
export const KEELS = {
  swing: { label: 'Swing keel', draft: 1.52, draftUp: 0.81, displacement: 1882, ballast: 680, note: 'swing keel, draft 0.81 to 1.52 m' },
  fin: { label: 'Fin keel', draft: 1.22, displacement: 2064, ballast: 862, note: 'fin keel, draft 1.22 m' },
  wing: { label: 'Wing keel', draft: 0.86, displacement: 1996, ballast: 794, note: 'wing keel, draft 0.86 m' },
};

/** Key heights above the waterline. */
export const Y = {
  sole: -0.225,     // main cabin sole: 5 ft 4 in under the fixed deckhead
  seatBase: 0.07,   // moulded seat and berth flats
  cushion: 0.17,    // top of the seat cushions
  counter: 0.66,    // galley counter, level with the top of the ladder
  vberth: 0.33,     // V-berth flat
  cockpit: 0.47,    // cockpit sole
  seat: 0.84,       // cockpit seats
  sill: 0.82,       // companionway sill
  masthead: 33 * FT,
};

/** Deck edge half-breadth, over the rub rail (mean of two traced brochure plans). */
export const Do = spline([
  [0, 0.7], [0.2, 0.775], [0.5, 0.845], [1, 0.957], [1.5, 1.055], [2, 1.135], [2.5, 1.19], [3, 1.217],
  [3.3, 1.22], [3.6, 1.216], [4, 1.195], [4.5, 1.14], [5, 1.047], [5.5, 0.92], [6, 0.775], [6.25, 0.68],
  [6.5, 0.58], [6.75, 0.475], [7, 0.363], [7.2, 0.27], [7.4, 0.17], [7.5, 0.115], [7.62, 0.035],
]);

/** Deck level at the edge (traced from the side profile). */
export const sheer = spline([
  [0, 1.005], [1, 1.0], [2, 1.003], [3, 1.02], [4, 1.052], [5, 1.1], [6, 1.145], [7, 1.18], [7.62, 1.2],
]);

/** Underside of the canoe body on the centreline, then up the stem (traced; skeg and keel are separate). */
export const keelLine = spline([
  [0, 0.03], [0.2, 0], [0.5, -0.07], [1, -0.165], [1.5, -0.232], [2, -0.28], [2.5, -0.315], [3, -0.325],
  [3.5, -0.323], [4, -0.31], [4.6, -0.285], [5, -0.255], [5.5, -0.22], [6, -0.17], [6.3, -0.13], [6.6, -0.07],
  [6.8, 0.0], [6.92, 0.13], [7.0, 0.23], [7.2, 0.52], [7.4, 0.82], [7.55, 1.04], [7.62, 1.12],
]);

// Section shape. The sections themselves are NOT published: these two exponents are fitted so the
// waterline beam, the displacement and the drawn interior widths all come out right.
const nS = spline([[0, 3.0], [1, 3.6], [2, 4.1], [3.2, 4.3], [4, 3.9], [5, 3.0], [6, 2.1], [6.8, 1.55], [7.62, 1.3]]);
const mS = spline([[0, 2.1], [1, 2.3], [2, 2.4], [3.2, 2.45], [4, 2.25], [5, 1.8], [6, 1.35], [6.8, 1.12], [7.62, 1.05]]);

/** Half-breadth of the outer skin at height y. */
export function hb(s, y) {
  const k = keelLine(s), h = sheer(s), v = clamp((y - k) / Math.max(1e-3, h - k), 0, 1);
  return (Do(s) - 0.02) * Math.pow(1 - Math.pow(1 - v, nS(s)), 1 / mS(s));
}
/** Half-breadth of the inside of the hull liner. */
export const lin = (s, y) => Math.max(0.004, hb(s, y) - 0.035);

// ---------------------------------------------------------------- cabin trunk

/** Foot of the trunk sides, their top edge, and the heights of that edge and of the crown. */
export const trunkFoot = spline([[2.2, 0.925], [2.5, 0.922], [3, 0.91], [3.5, 0.87], [4, 0.81], [4.5, 0.725], [5, 0.625], [5.5, 0.505], [6.12, 0.27]]);
export const trunkEdge = spline([[2.2, 0.805], [2.5, 0.803], [3, 0.793], [3.5, 0.756], [4, 0.698], [4.5, 0.615], [5, 0.52], [5.5, 0.415], [6.12, 0.25]]);
const F0 = 5.5, F1 = 6.12;     // the sloping front of the trunk, which carries the forward hatch
export const TRUNK_END = F1;
const edgeFlat = spline([[2.2, 1.328], [4.5, 1.335], [5, 1.352], [5.5, 1.365]]);
const crownFlat = spline([[2.2, 1.474], [3, 1.468], [4, 1.457], [4.4, 1.449], [5, 1.435], [5.5, 1.422]]);
export const edgeY = (s) => (s <= F0 ? edgeFlat(s) : edgeFlat(F0) + (sheer(F1) + 0.004 - edgeFlat(F0)) * ((s - F0) / (F1 - F0)));
export const crownY = (s) => (s <= F0 ? crownFlat(s) : crownFlat(F0) + (sheer(F1) + 0.008 - crownFlat(F0)) * ((s - F0) / (F1 - F0)));
/** Cabin top height at t. */
export const topY = (s, t) => { const f = Math.min(1, Math.abs(t) / trunkEdge(s)); return crownY(s) - (crownY(s) - edgeY(s)) * f * f; };
/** Deckhead (inside) is this far below the cabin top; trunk sides and liner are this thick. */
export const ROOF = 0.05, SIDE = 0.04;

/** The aft face of the trunk slopes; s of its outer surface at height y. */
export const aftFace = (y) => 2.0 + (y - Y.seat) * 0.7;

// Companionway, pop-top and main bulkheads
export const HATCH = { wBot: 0.25, wTop: 0.385, top: 1.46 };      // hatchboard opening half-widths
export const POP = { s0: 2.5, s1: 4.03 };                          // opening under the pop-top
export const popHalf = spline([[2.3, 0.39], [2.5, 0.39], [2.62, 0.56], [3.3, 0.53], [4.03, 0.43]]);
export const BULK = { main: 4.545, fwd: 5.155, fore: 6.82 };       // centre planes of the bulkheads
export const DOOR = { main: [0.05, 0.48, 1.25], fwd: [0.03, 0.37, 1.22] };

/** Cabin sole: level in the main cabin, rising forward of the main bulkhead with the hull. */
export const soleY = (s) => (s <= 4.5 ? Y.sole : Y.sole + (Math.min(s, 5.7) - 4.5) * 0.085);
