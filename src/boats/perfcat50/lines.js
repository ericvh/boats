// Performance cat 50 - principal dimensions, hull lines and the vertical stack.
//
// Sources (URLs in NOTES.md):
//  * Published: LOA = LWL 15.25 m, beam 7.90 m, draft 1.16 / 2.27 m (boards up / down),
//    air draft 22.40 m, underwing clearance 0.827-0.932 m, headroom 6'10" (2.08 m),
//    owner's shower headroom 6'5" (1.96 m).
//  * Plan positions: traced from the builder's 502 general arrangement (three-cabin
//    owner's version) at 239.4 px/m; LOA and beam both calibrate to that figure.
//    Good to about +/-3 cm for everything drawn on it.
//  * Deck gear: traced from the builder's deck plan, which is drawn for the 482 (the
//    502 page still uses it). The 502 is 0.55 m longer, added at the stern, so deck
//    plan positions are shifted 0.6 m forward; they then agree with the 502 plan.
//  * Heights: read from the builder's vector side profile of the 482 (sheer, window
//    band, cabin, hardtop, boom) and tied to the 502 figures above. About +/-10 cm.
//  * Hull sections are NOT published: they are interpolated between the traced deck
//    edge, the traced waterline / knuckle (dashed lines on the plan) and the keel line.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline, lerp, smooth, clamp } from '../../kit.js';

export const SPEC = {
  name: 'Performance cat 50',
  short: 'Performance cat 50',
  layout: 'Owner’s version (suite to starboard, 3 cabins, 2 heads)',
  loa: 15.25, beam: 7.9, draft: 2.27, draftBoardsUp: 1.16, airDraft: 22.4, displacement: 12800,
};

/** Hull centreline offset from the boat centreline. */
export const C = 2.77;

/** Key heights above the waterline. */
export const Y = {
  hull: -0.12,   // cabin sole in the hulls (four 0.28 m risers below the saloon)
  pan: -0.2,     // recessed shower pan (gives the published 1.96 m to the deckhead)
  under: 0.88,   // bridgedeck underside (published 0.827-0.932 m)
  sole: 1.0,     // saloon and cockpit sole (one level)
  counter: 1.9,  // galley worktops
  ledge: 2.1,    // inside ledge below the saloon windows
  sill: 2.15,    // bottom of the saloon glazing
  winTop: 2.86,  // top of the saloon glazing
  fore: 2.02,    // raised foredeck / coachroof base
  helm: 2.0,     // upper helm foot level
  bed: 0.95,     // berth platform in the forward cabins (on the bridgedeck)
  bedAft: 0.43,  // berth platform in the port aft cabin
};

const lin = (k) => (x) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};

/** Outer deck edge |t| (traced from the 502 plan every 0.4 m). */
export const Do = spline([
  [0, 3.503], [0.4, 3.68], [0.8, 3.757], [1.2, 3.795], [2, 3.841], [2.8, 3.887], [3.6, 3.922], [4.4, 3.945],
  [5.2, 3.95], [6, 3.945], [6.8, 3.926], [7.6, 3.895], [8.4, 3.849], [9.2, 3.793], [10, 3.72], [10.8, 3.628],
  [11.6, 3.519], [12.4, 3.377], [13.2, 3.21], [14, 3.047], [14.8, 2.897], [15.1, 2.84], [15.25, 2.79],
]);
/** Inner edge |t| of the free-standing bows. */
export const Di = lin([[11.6, 2.1], [13, 2.37], [14, 2.6], [14.6, 2.71], [15.1, 2.76], [15.25, 2.775]]);
/** Inner edge |t| of the transom platforms. */
export const Si = lin([[0, 2.1], [0.95, 2.0], [1.4, 1.93], [1.78, 1.75]]);
/** Knuckle |t| where the inboard topside meets the bridgedeck underside. */
export const A = lin([[1.5, 1.94], [3.5, 1.85], [5.4, 1.775], [6, 1.75], [7.1, 1.75], [7.5, 1.775], [9, 1.9], [11.6, 2.1]]);
/** Shape of the inboard topside between the waterline (f = 0) and the knuckle (f = 1). Estimated: full, so that the
 *  companionway treads drawn on the plan fit inside the hull. */
export const flare = (f) => 1 - Math.pow(1 - f, 2.5);
/** Ridge |t| between the side deck and the raised foredeck / cabin base. */
export const Dr = lin([[3, 2.92], [4, 2.97], [6, 2.97], [7, 2.96], [8, 2.9], [9, 2.82], [10, 2.73], [11, 2.62], [11.35, 2.56], [11.52, 2.42], [11.6, 2.1]]);

/** Waterline half-beam of one hull (traced from the dashed lines on the plan). */
export const wl = spline([
  [0, 0.6], [1.5, 0.67], [3, 0.7], [5.4, 0.715], [7.2, 0.7], [9, 0.63], [10.2, 0.54], [11.5, 0.415],
  [12.5, 0.3], [13.5, 0.185], [14.5, 0.08], [15.1, 0.025], [15.25, 0.004],
]);
/** Canoe-body depth (from the side profile). */
export const yk = spline([
  [0, -0.22], [1.5, -0.4], [3, -0.53], [5, -0.64], [7, -0.68], [9, -0.68], [11, -0.62], [13, -0.52], [14.8, -0.42], [15.25, -0.3],
]);

const sheerMain = spline([
  [0, 0.45], [0.2, 0.68], [0.6, 1.02], [1.0, 1.3], [1.4, 1.52], [2.2, 1.6], [3.1, 1.7], [4, 1.78], [5.6, 1.86],
  [7.6, 1.9], [9.6, 1.9], [12.6, 1.87], [14.5, 1.85], [15.3, 1.85],
]);
const sheerBow = lin([[14.5, 1.85], [14.72, 1.65], [14.97, 1.4], [15.2, 1.07], [15.25, 1.03]]);
/** Sheer height: slanted transoms aft, knuckled-back stem forward (side profile). */
export const sheer = (s) => (s < 14.5 ? sheerMain(s) : sheerBow(s));

/** Coaming / ridge height inboard of the side deck. */
export const ridge = lin([[3, 1.78], [3.8, 1.9], [4.5, 1.97], [5.3, Y.fore]]);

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

/** |t| of the inboard skin (below the bridgedeck; free-standing bow forward of 11.6). */
export function tIn(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return C - w * Math.sqrt(Math.max(0, 1 - r * r)); }
  const b = C - w, f = Math.min(1, y / Y.under), under = lerp(b, A(s), flare(f));
  const bow = lerp(b, Di(s), Math.pow(Math.min(1, y / sheer(s)), 0.6));
  return lerp(under, bow, smooth(11.45, 11.65, s));
}

// ---------------------------------------------------------------- hardtop

/** Half-breadth of the hardtop / coachroof outline. */
export const hb = lin([
  [2.05, 0.3], [2.08, 1.0], [2.2, 2.0], [2.32, 2.35], [2.45, 2.6], [2.62, 2.76], [2.85, 2.87], [3.5, 2.92], [6.4, 2.94], [7.0, 2.85],
  [7.75, 2.5], [8.3, 2.15], [8.6, 1.7], [8.85, 1.0], [8.88, 0.3],
]);
/** Hardtop upper surface: cambered, falling towards the windscreen. */
export const roofTop = (t, s) => 3.17 - 0.2 * Math.pow(Math.min(1, Math.abs(t) / 2.94), 3) - 0.17 * smooth(6.6, 8.9, s);
/** Hardtop lower surface (saloon ceiling / cockpit soffit). */
export const roofLow = (t, s) => roofTop(t, s) - lerp(0.09, 0.05, clamp(Math.abs(t) / 2.9, 0, 1));
