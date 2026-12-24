// Performance cat 52, aft helm - principal dimensions, hull lines and the vertical stack.
//
// Sources (NOTES.md):
//  * Published: hull length 15.73 m (16.00 m with the bowsprit), waterline 15.71 m, beam 7.89 m, draft 1.07 / 2.30 m
//    (boards up / down), air draft 23.05 m, headroom in the saloon 1.98 m, after berths 1.60 m wide.
//  * What stands where (helm, galley, chart table, cabins, heads) follows written descriptions in published tests.
//  * Shapes of the bows, hull windows, side windows, helm, seats and spars follow published photographs, by eye.
//  * NO drawing was found. Positions, most heights and all of the hull sections are ESTIMATED: from those, the published
//    totals, and the proportions of the Performance cat 50, a boat of the same beam, whose drawings were traced.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline, lerp, smooth, clamp } from '../../kit.js';

export const SPEC = {
  name: 'Performance cat 52, aft helm',
  short: 'Perf. cat 52, aft helm',
  layout: 'Owner’s version (suite to starboard, 3 cabins, 3 heads), wheel to starboard',
  loa: 15.73, beam: 7.89, draft: 2.3, draftBoardsUp: 1.07, airDraft: 23.05, displacement: 12800,
};

/** Hull length, and where the solid deck ends and the trampolines begin. */
export const L = 15.73, BF = 10.6;
/** Hull centreline offset from the boat centreline. */
export const C = 2.86;

/** Key heights above the waterline. */
export const Y = {
  hull: -0.12,   // cabin sole in the hulls
  pan: -0.2,     // recessed shower pan
  under: 0.88,   // bridgedeck underside
  sole: 1.0,     // saloon and cockpit sole (one level)
  counter: 1.9,  // galley worktops
  ledge: 2.02,   // inside ledge below the saloon windows
  sill: 2.07,    // bottom of the saloon glazing
  winTop: 2.78,  // top of the saloon glazing
  fore: 1.95,    // foredeck
  coam: 1.785,   // cockpit coamings, level with the side decks: the helm stands on the starboard one
  bed: 0.43,     // berth platform in the after cabins
  bedFwd: 0.56,  // berth platform in the forward cabin
};

const lin = (k) => (x) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};

/** Outer deck edge |t|: 7.89 m across at its widest. */
export const Do = spline([
  [0, 3.5], [0.4, 3.66], [0.8, 3.74], [1.2, 3.785], [2, 3.835], [2.8, 3.88], [3.6, 3.915], [4.6, 3.94],
  [5.6, 3.945], [6.6, 3.935], [7.6, 3.905], [8.6, 3.855], [9.6, 3.785], [10.6, 3.69], [11.6, 3.565],
  [12.6, 3.45], [13.6, 3.35], [14.6, 3.25], [15.3, 3.14], [15.6, 3.06], [L, 2.98],
]);
/** Inner edge |t| of the free-standing bows. */
export const Di = lin([[BF, 2.13], [12, 2.36], [13.4, 2.52], [14.6, 2.57], [15.4, 2.64], [L, 2.74]]);
/** Inner edge |t| of the transom platforms. */
export const Si = lin([[0, 2.16], [0.95, 2.04], [1.4, 1.95], [1.78, 1.76]]);
/** Knuckle |t| where the inboard topside meets the bridgedeck underside. */
export const A = lin([[1.5, 1.94], [3.5, 1.85], [5.4, 1.775], [6, 1.75], [7.6, 1.75], [8.2, 1.8], [9.4, 1.96], [BF, 2.13]]);
/** Shape of the inboard topside between the waterline (f = 0) and the knuckle (f = 1): full, so that the stairs fit inside. */
export const flare = (f) => 1 - Math.pow(1 - f, 2.5);
/** Ridge |t| between the side deck and the foredeck / foot of the coachroof. */
export const Dr = lin([[3, 2.92], [4, 2.97], [6, 2.97], [7, 2.96], [8, 2.9], [9, 2.8], [10, 2.62], [10.35, 2.5], [10.52, 2.34], [BF, 2.13]]);

/** Waterline half-beam of one hull: slender, about 11 times as long as wide. */
export const wl = spline([
  [0, 0.55], [1.5, 0.64], [3, 0.69], [5.4, 0.71], [7.4, 0.7], [9.2, 0.63], [10.5, 0.545], [11.8, 0.42],
  [12.9, 0.3], [13.9, 0.185], [14.9, 0.075], [15.5, 0.02], [L, 0.003],
]);
/** Canoe-body depth. */
export const yk = spline([
  [0, -0.12], [1.5, -0.32], [3, -0.48], [5, -0.61], [7, -0.66], [9, -0.65], [11, -0.59], [13, -0.5], [15.2, -0.4], [L, -0.3],
]);

/** Sheer height: slanted transoms aft. */
export const sheer = spline([
  [0, 0.45], [0.2, 0.68], [0.6, 1.02], [1.0, 1.3], [1.4, 1.52], [2.2, 1.6], [3.1, 1.71], [4, 1.785], [5.6, 1.84],
  [7.6, 1.86], [9.6, 1.87], [12.6, 1.89], [14.6, 1.9], [L, 1.9],
]);

/** The stems lean aft as they rise and round over into the deck (photos): how far the skin at station s and height y stands abaft s. */
const lean = lin([[0, 0], [0.3, 0.1], [0.6, 0.27], [0.8, 0.42], [0.92, 0.6], [1, 0.85]]);
export const rake = (s, y) => s - lean(Math.max(0, Math.min(1, y / sheer(s)))) * smooth(13.2, L, s);

/** Coaming / ridge height inboard of the side deck. */
export const ridge = lin([[3, 1.785], [5, 1.8], [5.4, Y.fore]]);

/** Transom platform levels. */
export const stepY = (s) => (s < 1.2 ? 0.4 : s < 1.53 ? 0.7 : Y.sole);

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

/** |t| of the inboard skin (below the bridgedeck; free-standing bow forward of BF). */
export function tIn(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return C - w * Math.sqrt(Math.max(0, 1 - r * r)); }
  const b = C - w, f = Math.min(1, y / Y.under), under = lerp(b, A(s), flare(f));
  const bow = lerp(b, Di(s), Math.pow(Math.min(1, y / sheer(s)), 0.6));
  return lerp(under, bow, smooth(BF - 0.15, BF + 0.05, s));
}

// ---------------------------------------------------------------- coachroof and bimini, one moulding

/** Half-breadth of the outline: narrow over the cockpit, so that the helm outside it sees forward along the side deck. */
export const hb = lin([
  [2.15, 0.3], [2.18, 1.0], [2.28, 1.75], [2.42, 2.02], [2.65, 2.18], [3.0, 2.26], [4.85, 2.3], [5.3, 2.5], [5.75, 2.76], [6.6, 2.8], [7.2, 2.7],
  [7.8, 2.46], [8.3, 2.1], [8.6, 1.68], [8.82, 1.0], [8.86, 0.3],
]);
/** Upper surface: cambered, falling towards the windscreen. */
export const roofTop = (t, s) => 3.07 - 0.19 * Math.pow(Math.min(1, Math.abs(t) / 2.8), 3) - 0.15 * smooth(6.8, 8.9, s);
/** Lower surface (saloon ceiling 1.98 m over the sole on the centreline / cockpit soffit). */
export const roofLow = (t, s) => roofTop(t, s) - lerp(0.09, 0.05, clamp(Math.abs(t) / 2.8, 0, 1));
