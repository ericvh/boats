// Cruising cat 50 - dimensions and hull lines.
//
// Sources (URLs in NOTES.md):
//  * Builder's published figures: LOA 16.63 m, hull length 15.44 m, waterline 15.25 m, beam 8.00 m,
//    draft 1.35 m, air draft 24 m, bridgedeck clearance 1.00 m, rail height 720 mm, wheel 800 mm,
//    typical headroom 2.05 m in the galley, +75 mm in the saloon, about 2.0 m in the hulls.
//  * Plan positions: traced from the builder's three-cabin plan at 73.6 px/m. Scaled on the 8.00 m
//    beam, the hull then reads 15.4 m against 15.44 m published. Good to about +/-5 cm.
//  * Heights: traced from the builder's sail plan / side profile at 33.45 px/m, tied to the 24 m
//    mast height. Good to about +/-8 cm.
//  * Hull section below the sheer, hull sole and saloon sole heights are NOT published; see NOTES.md.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern (hull, not davits).

import { spline, smooth, lerp, clamp } from '../../kit.js';

export const SPEC = {
  name: 'Cruising cat 50',
  short: 'Cruising cat 50',
  layout: 'Owner’s version (owner’s suite in the starboard hull, 3 cabins, 3 heads)',
  loa: 16.63, hullLength: 15.44, beam: 8.0, draft: 1.35, airDraft: 24, displacement: 16500,
};

/** Hull centreline offset from the boat centreline (bow tips 5.78 m apart). */
export const C = 2.89;

/** Key heights above the waterline. */
export const Y = {
  hullSole: -0.25, // cabin sole in the hulls (deckhead less the published 2 m headroom)
  bed: 0.46,       // berth platform
  mat: 0.62,       // top of the mattress
  under: 1.0,      // bridgedeck underside (published clearance)
  sole: 1.2,       // saloon, cockpit and aft deck, one level
  high: 1.94,      // raised deckhead in the hulls beneath the saloon furniture
  counter: 2.1,    // galley counter
  ledge: 2.06,     // ledge behind the saloon furniture, at the foot of the window panels
  helm: 2.15,      // helm floor
  lounge: 2.12,    // recessed lounge ahead of the windscreen
  tread: 1.52,     // teak tread between the cockpit and the side deck
  steps: [0.3, 0.6, 0.9], // transom platform and treads
};

/** Main transverse bulkheads (traced). */
export const BH = { aft: 3.38, main: 5.87, front: 10.5, fwd: 12.98 };
/** Companionways down to both hulls (traced), s range. */
export const STAIR = [7.83, 8.53];

/** Outer deck edge |t| (traced from the plan). */
export const Do = spline([
  [0.03, 3.3], [0.1, 3.4], [0.25, 3.47], [0.4, 3.5], [0.77, 3.56], [1.18, 3.595], [1.59, 3.63], [2.0, 3.67], [2.4, 3.705],
  [2.81, 3.74], [3.22, 3.77], [3.63, 3.8], [4.04, 3.83], [4.44, 3.86], [4.85, 3.885], [5.26, 3.905], [5.67, 3.925],
  [6.07, 3.94], [6.48, 3.953], [6.89, 3.965], [7.3, 3.973], [7.7, 3.98], [8.11, 3.99], [8.93, 3.997], [9.5, 4.0],
  [10.15, 3.993], [10.56, 3.98], [10.96, 3.96], [11.37, 3.935], [11.78, 3.89], [12.19, 3.83], [12.6, 3.756],
  [13.0, 3.668], [13.41, 3.553], [13.82, 3.437], [14.23, 3.315], [14.63, 3.18], [15.04, 3.05], [15.38, 2.93], [15.44, 2.9],
]);
/** Inner deck edge |t| of the free-standing bows. */
export const Di = spline([[13.39, 2.0], [13.5, 2.23], [13.75, 2.34], [14.0, 2.42], [14.5, 2.58], [15.0, 2.73], [15.35, 2.84], [15.44, 2.88]]);
/** Inner edge |t| of the transom steps, aft of the bridgedeck. */
export const Ei = spline([[0.03, 2.5], [0.1, 2.38], [0.25, 2.3], [1.0, 2.05], [1.28, 1.97]]);
/** Front edge of the solid foredeck, starboard half from the centreline [t, s] (trampoline edge). */
export const NOSE = [[0, 15.12], [0.2, 15.12], [0.3, 15.05], [0.5, 14.87], [0.75, 14.63], [1.0, 14.37], [1.25, 14.08], [1.5, 13.78], [1.75, 13.5], [1.88, 13.42], [2.0, 13.39]];
/** Aft edge of the bridgedeck, starboard half [t, s]. */
export const TAIL = [[0, 0.73], [0.5, 0.76], [1.0, 0.84], [1.5, 1.0], [1.8, 1.15], [1.97, 1.28]];

/** Waterline half-beam of one hull (estimated). */
export const wl = spline([
  [0.03, 0.46], [1.0, 0.55], [2.0, 0.64], [3.0, 0.72], [4.0, 0.78], [6.0, 0.83], [8.0, 0.84], [9.5, 0.82],
  [11.0, 0.76], [12.0, 0.67], [13.0, 0.54], [14.0, 0.36], [15.0, 0.13], [15.38, 0.02], [15.44, 0.004],
]);
/** Canoe-body depth (traced from the profile). */
export const yk = spline([
  [0.03, -0.05], [1.0, -0.14], [2.0, -0.24], [3.0, -0.32], [4.5, -0.42], [6.0, -0.48], [8.0, -0.5], [11.0, -0.5],
  [12.0, -0.47], [13.0, -0.38], [14.0, -0.24], [15.0, -0.1], [15.44, -0.06],
]);
/** Sheer height (traced). */
export const sheer = spline([
  [0.03, 0.42], [0.2, 0.5], [0.5, 0.7], [1.0, 1.06], [1.5, 1.35], [2.0, 1.55], [2.7, 1.73], [3.3, 1.815],
  [4.0, 1.845], [5.0, 1.85], [8.0, 1.83], [10.0, 1.8], [12.0, 1.78], [14.0, 1.76], [15.44, 1.75],
]);
/** Deckhead in the hulls under the side deck. */
export const deckhead = (s) => sheer(s) - 0.1;

/** Hull section functions for a given sheer line (the Cruising cat 54 shares the hull but not the stern). */
export function hullSection(sh) {
  /** Outboard half-breadth from the hull centreline at height y. */
  const uOut = (s, y) => {
    const w = wl(s);
    if (y <= 0) { const r = Math.min(1, y / yk(s)); return w * Math.pow(Math.max(0, 1 - Math.pow(r, 3)), 1 / 3); }
    return w + (Do(s) - C - w) * Math.pow(Math.min(1, y / sh(s)), 0.45);
  };
  const tOut = (s, y) => C + uOut(s, y);
  /** tLin: |t| of the interior lining, outboard side. */
  return { uOut, tOut, tLin: (s, y) => tOut(s, y) - 0.05 };
}
export const { uOut, tOut, tLin } = hullSection(sheer);

// ------------------------------------------------------------ superstructure

/** Foot of the coachroof on the side deck, |t|. */
export const tBase = spline([[5.87, 2.62], [8.0, 2.62], [9.0, 2.58], [10.0, 2.48], [11.0, 2.32], [11.6, 2.15], [12.0, 2.0]]);
/** Edge of the coachroof (eyebrow line, traced). */
export const yEdge = spline([[2.0, 3.32], [5.87, 3.3], [7.0, 3.28], [8.0, 3.25], [8.5, 3.2], [9.0, 3.14], [9.5, 3.05], [10.0, 2.92], [10.5, 2.7], [11.0, 2.44], [11.5, 2.17], [12.0, 1.82]]);
/** Crown of the roof on the centreline (traced). */
export const yCrown = spline([[2.0, 3.52], [4.0, 3.58], [5.87, 3.58], [7.0, 3.53], [8.0, 3.46], [8.5, 3.41], [9.0, 3.33], [9.5, 3.2], [10.0, 3.06], [10.15, 3.02]]);
/** Side glazing, lower and upper edge (traced). It closes to a point at both ends. */
export const winLo = spline([[6.3, 3.02], [6.6, 2.84], [7.0, 2.64], [7.5, 2.45], [8.0, 2.33], [8.5, 2.26], [9.5, 2.15], [10.5, 2.08], [11.5, 2.05]]);
export const winHi = spline([[6.3, 3.025], [6.6, 3.07], [7.0, 3.09], [7.5, 3.09], [8.0, 3.07], [8.5, 3.02], [9.0, 2.95], [9.5, 2.85], [10.0, 2.68], [10.5, 2.48], [11.0, 2.27], [11.5, 2.06]]);
/** |t| of the coachroof side at height y. */
export const tSide = (s, y) => tBase(Math.max(5.87, s)) - 0.2 * (y - 1.83);
export const tEdge = (s) => tSide(s, yEdge(Math.max(5.87, s)));
/** Roof surface (cambered). */
export const roofY = (t, s) => { const f = clamp(Math.abs(t) / tEdge(s), 0, 1); return lerp(yCrown(s), yEdge(s), f * f); };
/** Saloon ceiling: 2.05 m at the sides, 2.13 m in the middle, falling away towards the windscreen. */
export const ceilY = (t, s) => {
  const f = clamp(Math.abs(t) / tEdge(s), 0, 1);
  return lerp(Math.min(3.33, yCrown(s) - 0.1), yEdge(s) - 0.06, f * f);
};
/** Front wall of the saloon (traced: 10.17 on the centreline, 10.03 at the sides). */
export const sFront = (t) => 10.17 - 0.14 * (t / 2.35) ** 2;
/** Inner edge |t| of the two arms that carry the coachroof forward beside the lounge (estimated from photos). */
export const tArm = spline([[10.0, 1.72], [10.6, 1.78], [11.2, 1.78], [11.7, 1.72], [12.0, 1.66]]);

// ------------------------------------------------------------ hull windows: [s, y] corners (traced)
const lean = (b, t, h = 0.17, y0 = 0.79, y1 = 1.6) => [[b - h, y0], [b + h, y0], [t + h, y1], [t - h, y1]];
const slot = (a, b) => [[a + 0.05, 0.9], [b, 0.9], [b - 0.05, 1.27], [a, 1.27]];
/** Panels of topside [s0, s1] and the windows cut in each: seven a side, 14 in all as published. */
export const WINDOWS = [
  { s0: 3.55, s1: 6.0, w: [lean(4.37, 3.815), lean(4.78, 4.27), lean(5.23, 4.74), lean(5.67, 5.21)] },
  { s0: 6.0, s1: 7.75, w: [slot(6.05, 7.5)] },
  { s0: 8.45, s1: 10.25, w: [slot(8.65, 10.0)] },
  { s0: 11.0, s1: 12.75, w: [slot(11.2, 12.55)] },
];
/** Opening deck hatches over the hull rooms, same both sides: [|t|, s, size] (positions from the plan and photos). */
export const DECK_HATCHES = [[3.0, 4.95, 0.5], [3.3, 7.2, 0.5], [3.3, 9.65, 0.4], [3.1, 11.7, 0.5]];
export const hatchOutline = ([t, s, w]) => [[s - w / 2, t - w / 2], [s + w / 2, t - w / 2], [s + w / 2, t + w / 2], [s - w / 2, t + w / 2]];
export { spline, smooth, lerp, clamp };
