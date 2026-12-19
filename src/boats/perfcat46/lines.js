// Performance cat 46 - principal dimensions, hull lines and the vertical stack.
//
// Sources (URLs and the full published / traced / estimated split are in NOTES.md):
//  * PUBLISHED for the 464: LOA = LWL 14.19 m, beam 7.60 m, draft 1.14 / 2.27 m (boards
//    up / down), air draft 21.61 m, underwing clearance 0.832-0.899 m.
//  * TRACED from 464 material: two of the builder's perspective views of the 464's internal
//    structure. Both cameras were solved (worst residual 8.5 px in 2500), which gives every
//    bulkhead station, the hull sections at five of them, the sheer, the bridgedeck, the door
//    heads and the roof. Stations about +/-5 cm, heights and widths about +/-8 cm. The topside
//    profile, window band and transom come from a side-on photo of hull no. 1 (+/-20 cm).
//  * CARRIED OVER from the 442: the builder publishes no 464 plan, and its 464 page shows the
//    442's. The structure views prove the two boats share their bulkhead spacing, with the
//    464's extra 0.69 m all at the stern, so furniture is traced from the 442 plan and moved
//    0.69 m forward: s464 = s442 + 0.69. The one difference found is the forward cabins, which
//    run 0.43 m further forward on the 464.
//  * ESTIMATED: where the waterline cuts the hull (so the absolute height of everything), and
//    the hull sections between the measured stations.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline, lerp, smooth, clamp } from '../../kit.js';

export const SPEC = {
  name: 'Performance cat 46',
  short: 'Performance cat 46',
  layout: 'Owner’s version (suite to starboard, 3 cabins, 2 heads)',
  loa: 14.19, beam: 7.6, draft: 2.27, draftBoardsUp: 1.14, airDraft: 21.61, displacement: 11900,
};

/** Hull centreline offset from the boat centreline. */
export const C = 2.75;

/** Key heights above the waterline. */
export const Y = {
  hull: -0.13,   // cabin sole in the hulls (five 0.216 m risers below the saloon)
  pan: -0.2,     // lowered shower pan in the owner's bathroom
  under: 0.87,   // bridgedeck underside (published 0.832-0.899 m)
  sole: 0.95,    // saloon and cockpit sole (one level)
  counter: 1.85, // galley worktops
  ledge: 1.97,   // inside ledge below the saloon windows
  sill: 2.04,    // bottom of the saloon glazing
  winTop: 2.76,  // top of the saloon glazing
  fore: 1.98,    // raised foredeck / coachroof base
  helm: 1.88,    // upper helm foot level
  bed: 0.9,      // berth deck in the forward cabins (on the bridgedeck)
  bedAft: 0.4,   // bunk in the port aft cabin
};

/** Transverse stations, from the 464 structure views. */
export const S = {
  beam: 1.79,    // aft face of the aft beam (442 + 0.69)
  aft: 3.12,     // aft end of the accommodation (442 + 0.69)
  shower: 3.58,  // aft wall of the owner's shower
  head: 4.34,    // shower screen bulkhead
  main: 5.19,    // cockpit / saloon bulkhead
  board0: 6.97, board1: 7.7, // daggerboard case
  fwd: 8.64,     // forward saloon bulkhead
  bow: 10.82,    // forward cabin / bow locker bulkhead (measured 10.86)
  front: 10.92,  // front of the bridgedeck
  locker: 13.1,  // forward end of the bow lockers (442 + 0.69)
  cross: 13.54,  // forward crossbeam (442 + 0.69)
};

const lin = (k) => (x) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};

/** Outer deck edge |t|: the 442 plan moved forward, checked against the 464 sections at 5.19, 8.64 and 10.86. */
export const Do = spline([
  [0, 3.36], [0.5, 3.5], [1.0, 3.6], [1.69, 3.69], [2.7, 3.755], [3.6, 3.785], [4.7, 3.8], [5.2, 3.8],
  [6.2, 3.785], [7.2, 3.75], [7.7, 3.72], [8.7, 3.62], [9.2, 3.57], [10.0, 3.47], [10.86, 3.35], [11.6, 3.18],
  [12.3, 3.0], [13.2, 2.86], [13.75, 2.8], [14.05, 2.77], [14.19, 2.752],
]);
/** Inner edge |t| of the free-standing bows. */
export const Di = lin([[10.86, 2.13], [11.8, 2.32], [13.0, 2.56], [13.6, 2.67], [14.0, 2.725], [14.19, 2.748]]);
/** Inner edge |t| of the transom platforms. */
export const Si = lin([[0, 2.14], [1.2, 2.06], [1.5, 1.96], [1.8, 1.74]]);
/** Knuckle |t| where the inboard topside meets the bridgedeck underside. */
export const A = lin([[1.5, 1.8], [3.6, 1.72], [4.4, 1.7], [6.4, 1.7], [7.3, 1.74], [8.64, 1.9], [10.86, 2.13]]);
/** Shape of the inboard topside between the waterline (f = 0) and the knuckle (f = 1); fits the section at 4.34. */
export const flare = (f) => 1 - Math.pow(1 - f, 2.5);
/** Ridge |t| between the side deck and the raised foredeck / cabin base. */
export const Dr = lin([[3, 2.86], [4, 2.92], [5.5, 2.93], [6.7, 2.91], [7.5, 2.84], [8.3, 2.74], [9.4, 2.6], [10.4, 2.46], [10.92, 2.38]]);

/** Waterline half-beam of one hull, fitted to the 464 sections. */
export const wl = spline([
  [0, 0.5], [1.5, 0.56], [3.58, 0.62], [4.34, 0.66], [5.2, 0.69], [6.5, 0.69], [7.5, 0.65], [8.64, 0.59],
  [9.8, 0.48], [10.86, 0.38], [12, 0.24], [13, 0.13], [13.9, 0.035], [14.19, 0.004],
]);
/** Canoe-body depth: about 0.40 m below the sole at the measured bulkheads. */
export const yk = spline([
  [0, -0.2], [1.5, -0.36], [3.58, -0.5], [5.2, -0.55], [7, -0.56], [8.64, -0.54], [10.86, -0.5], [12.5, -0.42], [13.8, -0.34], [14.19, -0.26],
]);

const STEM = 13.73; // deck end of the reverse-raked stem (side photo: 0.45-0.5 m aft of the waterline)
const sheerMain = lin([
  [0, 0.36], [0.2, 0.44], [0.25, 0.63], [0.92, 1.33], [1.27, 1.41], [2.4, 1.56], [3.6, 1.71], [4.4, 1.8], [5.2, 1.86],
  [6.5, 1.89], [9, 1.9], [11.5, 1.88], [STEM, 1.86],
]);
/** Sheer height: slanted transoms aft, straight reverse-raked stem forward. */
export const sheer = (s) => (s < STEM ? sheerMain(s) : lerp(1.86, 0.03, Math.min(1, (s - STEM) / (SPEC.loa - STEM))));

/** Coaming / ridge height inboard of the side deck. */
export const ridge = lin([[3, 1.79], [3.6, 1.8], [4.4, 1.86], [5.2, Y.fore]]);
/** Flat top of the cockpit coamings. */
export const COAM = 1.79;

/** Transom levels: platform, step, cockpit. */
export const STEP = [1.49, 1.79];
export const stepY = (s) => (s < STEP[0] ? 0.34 : s < STEP[1] ? 0.65 : Y.sole);

/** Outboard half-breadth from the hull centreline at height y. */
export function uOut(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return w * Math.sqrt(Math.max(0, 1 - r * r)); }
  return w + (Do(s) - C - w) * Math.pow(Math.min(1, y / sheer(s)), 0.55);
}
/** |t| of the outer skin, outboard side. */
export const tOut = (s, y) => C + uOut(s, y);
/** |t| of the interior lining, outboard side. */
export const tLin = (s, y) => tOut(s, y) - 0.05;

/** |t| of the inboard skin (below the bridgedeck; free-standing bow forward of it). */
export function tIn(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return C - w * Math.sqrt(Math.max(0, 1 - r * r)); }
  const b = C - w, f = Math.min(1, y / Y.under), under = lerp(b, A(s), flare(f));
  const bow = lerp(b, Di(s), Math.pow(Math.min(1, y / sheer(s)), 0.6));
  return lerp(under, bow, smooth(S.bow, S.front, s));
}

/** |t| moved, if need be, to lie just inside the skin of the hull. */
const within = (s, y, u) => Math.min(Math.max(u, tIn(s, y) + 0.018), tOut(s, y) - 0.018);
const inHull = (s, y, u) => y <= Y.under - 0.005 && u >= 1.4 && s >= S.aft && s <= S.locker;

/** Keeps a piece of the hull interior inside the skin: anything that would reach past it is pulled in behind the lining. */
export function keepInside(g) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i), y = p.getY(i), s = -p.getZ(i), u = Math.abs(t);
    if (inHull(s, y, u)) p.setX(i, Math.sign(t) * within(s, y, u));
  }
  return g;
}

/** Outline [t, y] of a bulkhead, with a corner added wherever it crosses the waterline: the hull section changes shape there. */
export const cornered = (s, pts) => pts.flatMap((p, i) => {
  const q = pts[(i + 1) % pts.length];
  if (p[1] * q[1] > -1e-6) return [p];
  const t = p[0] + ((q[0] - p[0]) * p[1]) / (p[1] - q[1]), u = Math.abs(t);
  return [p, [inHull(s, 0, u) ? Math.sign(t) * within(s, 0, u) : t, 0]];
});

// ---------------------------------------------------------------- hardtop

/** Half-breadth of the hardtop / coachroof outline (442 plan + 0.69; its aft edge agrees with the 464 side photo). */
export const hb = lin([
  [2.08, 0.3], [2.11, 1.3], [2.2, 1.95], [2.32, 2.3], [2.48, 2.58], [2.68, 2.76], [2.95, 2.84], [3.5, 2.86], [6.15, 2.86], [6.5, 2.77],
  [7.2, 2.49], [7.89, 2.2], [8.17, 1.7], [8.42, 1.0], [8.47, 0.3],
]);
/** Hardtop lower surface (saloon ceiling / cockpit soffit): 3.05 m at the centre, 2.90 m at the sides on the main bulkhead. */
export const roofLow = (t, s) => 3.05 - 0.15 * Math.pow(Math.min(1, Math.abs(t) / 2.86), 2.4) - 0.1 * smooth(6.4, 8.5, s);
/** Hardtop upper surface. */
export const roofTop = (t, s) => roofLow(t, s) + lerp(0.08, 0.05, clamp(Math.abs(t) / 2.86, 0, 1));
