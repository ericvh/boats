// Performance cat 52 - principal dimensions, heights and hull lines.
//
// Plan positions are traced from the builder's general-arrangement drawing (scaled on the 7.44 m beam
// and checked on the 15.80 m hull length; good to about 5 cm). No side elevation is published, so the
// heights come from fitting a camera to the builder's broadside photograph (about 8 cm), and the hull
// section below the sheer is an assumption made to carry the published displacement. See NOTES.md.
//
// Coordinates: t to starboard, y above the waterline, s forward of the transom. u means |t|.

import { spline, lerp, smooth } from '../../kit.js';
import { poly } from './util.js';

export const SPEC = {
  name: 'Performance cat 52',
  short: 'Performance cat 52',
  layout: 'Standard 3-cabin: owner’s suite fills the port hull, two guest cabins share a head to starboard',
  loa: 17.05, beam: 7.44, draft: 1.56, airDraft: 23.31, hullLength: 15.8, lwl: 15.11, displacement: 13000,
};

/** Key heights above the waterline. */
export const Y = {
  hullSole: -0.17,   // cabin soles (estimated: gives 2.0 m headroom)
  under: 0.8,        // bridgedeck underside on the centreline (estimated from stern photographs)
  sole: 0.95,        // saloon, cockpit and forward cockpit: one level
  bed: 0.5,          // berth platforms
  ledge: 1.0,        // shelf beside the aft berths
  beam: 1.68,        // top of the aft beam
  sill: 1.98,        // shelf behind the saloon furniture
  foot: 2.04,        // foot of the saloon glass
  seat: 1.4,         // top of the saloon and cockpit seats
  mast: 2.02,
};

/** Forward end of the bridgedeck. */
export const SF = 10.41;

/** Centreline of each hull. */
export const C = spline([[0, 2.81], [2, 2.87], [7, 2.9], [11, 2.87], [15, 2.805], [15.8, 2.81]]);

/** Outer deck edge (traced). */
export const Do = spline([
  [0, 3.46], [0.16, 3.47], [0.85, 3.56], [1.55, 3.61], [2.25, 3.64], [3.64, 3.69], [5.03, 3.716], [5.73, 3.72], [7.12, 3.72],
  [7.82, 3.71], [8.51, 3.69], [9.21, 3.655], [9.9, 3.605], [10.6, 3.55], [11.65, 3.45], [12.34, 3.375], [13.04, 3.275], [13.73, 3.17],
  [14.43, 3.055], [15.13, 2.92], [15.47, 2.86], [15.78, 2.812],
]);
/** Inner deck edge of the free-standing bows (traced). */
export const Di = spline([
  [10.41, 2.0], [11.65, 2.16], [12.34, 2.26], [13.04, 2.345], [13.73, 2.44], [14.43, 2.56], [15.13, 2.69], [15.47, 2.755], [15.78, 2.808],
]);

/** Half-breadth of one hull at its lowest topside row, that row's height, and the keel line (all assumed). */
export const wl = spline([
  [0, 0.5], [0.67, 0.58], [1.5, 0.65], [3, 0.71], [6, 0.74], [9, 0.71], [10.5, 0.65], [12, 0.51], [13.5, 0.33], [14.7, 0.15], [15.4, 0.05], [15.78, 0.002],
]);
export const yBase = spline([[0, 0.2], [0.67, 0.05], [1.3, 0], [2, 0]]);
export const yk = spline([
  [0, 0.12], [0.67, 0], [1.5, -0.17], [3, -0.42], [6, -0.62], [9, -0.63], [12, -0.55], [14, -0.44], [15.2, -0.34], [15.78, -0.1],
]);

/** Sheer (from the photograph): low transom lip, quick rise up the quarters, reverse stem. */
export const sheer = spline([
  [0, 0.34], [0.38, 0.35], [0.6, 0.46], [0.95, 0.85], [1.45, 1.34], [1.76, 1.6], [2.44, 1.77], [3.4, 1.84], [4.9, 1.91], [7.1, 1.92], [8.9, 1.93],
  [10.41, 1.93], [11.6, 1.96], [13.3, 1.92], [14.7, 1.83], [14.98, 1.79], [15.12, 1.56], [15.29, 1.22], [15.55, 0.8], [15.7, 0.39], [15.78, 0.03],
]);

/** Black window band along the topsides. */
const band0 = spline([[1.3, 1.02], [3.4, 1.04], [7.1, 1.11], [10.85, 1.3], [13.04, 1.5]]);
const band1 = spline([[1.3, 1.1], [2.2, 1.31], [3.4, 1.41], [7.1, 1.49], [10.85, 1.52], [13.04, 1.53]]);
export const BAND = [1.3, 13.04];
export const win0 = (s) => Math.min(band0(s), lerp(yBase(s), sheer(s), 0.84));
export const win1 = (s) => Math.min(band1(s), lerp(yBase(s), sheer(s), 0.92));
/** Glazed openings in the band; the rest is gloss black paint. */
export const OPEN = [[3.5, 4.75], [5.15, 5.82], [6.12, 7.3], [7.5, 8.95], [9.35, 10.85]];

/** Outer skin, outboard side: |t| at height y. */
export function tOut(s, y) {
  const c = C(s), w = wl(s), b = yBase(s);
  if (y <= b) { const r = Math.min(1, (b - y) / (b - yk(s))); return c + w * Math.sqrt(Math.max(0, 1 - r * r)); }
  return c + w + (Do(s) - c - w) * Math.pow(Math.min(1, (y - b) / (sheer(s) - b)), 0.6);
}
/** Height of the ledge under the window band, and how far the foot of the band is let in (judged from photographs; the lining is 5 cm in). */
export const ledge = spline([[1.45, 0], [2.3, 0.1], [3.4, 0.16], [6, 0.2], [9, 0.175], [11, 0.11], [13.0, 0]]);
export const letIn = (s) => 0.036 * Math.min(1, ledge(s) / 0.1);
/** Plane of the hull windows. */
export const tPane = (s, y) => tOut(s, y) - letIn(s) * lerp(1, 0.4, Math.min(1, Math.max(0, (y - win0(s)) / (win1(s) - win0(s))))) - 0.002;
/** Interior lining on the outboard side. */
export const tLin = (s, y) => tOut(s, y) - 0.05;

/** The stairs need room below the bridgedeck, so the underside is faired down around them. */
const stairs = (s) => smooth(6.85, 7.25, s) * (1 - smooth(8.15, 8.55, s));
/** Inboard skin between the waterline and the bridgedeck: seven [u, y] points, bottom to top. */
export function innerRows(s) {
  const k = stairs(s), u0 = C(s) - wl(s);
  const A = [[u0, 0], [Math.min(u0, 2.13), 0.1], [2.07, 0.3], [2.02, 0.55], [1.85, 0.64], [1.6, 0.76], [1.42, Y.under]];
  const B = [[u0, 0], [2.1, 0.1], [2.02, 0.17], [1.84, 0.33], [1.6, 0.51], [1.36, 0.69], [1.26, Y.under]];
  return A.map(([u, y], i) => [lerp(u, B[i][0], k), lerp(y, B[i][1], k)]);
}
/** Inner skin of the sugar scoops. */
export const inEdge = spline([[0, 2.16], [0.35, 2.13], [1.2, 2.08], [2.08, 2.05]]);
export const inTop = spline([[0, 0.33], [1.22, 0.33], [1.32, 0.42], [1.6, 1.05], [1.85, 1.48], [2.08, Y.beam]]);

/** Foot of the saloon glass, [u, s] from the aft bulkhead round to the forward cockpit (traced), and its head (from photographs). */
export const FOOT = [[2.81, 4.96], [2.71, 5.9], [2.62, 6.8], [2.535, 7.75], [2.49, 8.15], [2.42, 8.54], [2.31, 8.8], [2.15, 9.03], [1.99, 9.2], [1.8, 9.33], [1.58, 9.43], [1.35, 9.5]];
export const HEAD = [[2.5, 4.96], [2.36, 5.7], [2.3, 6.35], [2.25, 6.95], [2.2, 7.4], [2.08, 7.72], [1.95, 7.92], [1.79, 8.08], [1.66, 8.18], [1.5, 8.26], [1.32, 8.32], [1.15, 8.35]];
export const footU = poly(FOOT.map(([u, s]) => [s, u]));

/** Hardtop plan: half-width along s (traced from the deck plan). */
export const ROOF = [1.45, 8.42];
export const roofU = poly([
  [1.45, 1.4], [1.52, 1.52], [1.65, 1.63], [2.3, 2.02], [3.0, 2.33], [3.5, 2.5], [4.2, 2.58], [5.0, 2.55], [6.0, 2.42], [7.0, 2.31],
  [7.5, 2.22], [7.8, 2.1], [8.05, 1.9], [8.25, 1.63], [8.36, 1.38], [8.42, 1.15],
]);
const crown = spline([[1.45, 2.91], [2.2, 2.97], [3.4, 3.02], [5, 3.05], [7, 3.03], [8.42, 2.96]]);
export const roofY = (t, s) => crown(s) - 0.15 * Math.pow(Math.min(1, Math.abs(t) / roofU(s)), 2.6);
export const ceilY = (t, s) => roofY(t, s) - 0.085;

/** Forward cockpit ("pit") side walls. */
export const pitU = poly([[7.98, 1.08], [9.5, 1.35]]);

/** Inner skin of the free-standing bows at height y; it starts out nearly upright where it leaves the bridgedeck. */
export const bowIn = (s, y) => lerp(C(s) - wl(s), Di(s), Math.pow(Math.min(1, Math.max(0, y / sheer(s))), lerp(0.22, 0.6, smooth(SF, 11.7, s))));

/** Interior lining on the inboard side of a hull (not used beside the stairs, where the skin is faired out). */
export function tIn(s, y) {
  const c = C(s), w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return c - w * Math.sqrt(Math.max(0, 1 - r * r)) + 0.05; }
  return (s > SF ? bowIn(s, y) : lerp(c - w, 2.02, Math.pow(Math.min(1, y / 0.55), 0.6))) + 0.05;
}
