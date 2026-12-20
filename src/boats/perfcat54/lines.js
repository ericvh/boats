// Performance cat 54 - principal dimensions and hull lines.
//
// Published (builder's site and September 2025 brochure):
//   length 16.24 m, beam 7.98 m, draft 1.05 / 2.35 m (boards up / down), 12.8 t light.
// Published (katamarans.com): bridgedeck clearance 0.90 m.
// Plan positions: traced from the builder's nacelle and hull plans. The nacelle plan
//   gives 67.17 px/m from the beam and 67.15 px/m from the length, so it is true to
//   scale; the hull plan was scaled on the length (74.75 px/m) and checked on the
//   1.60 m owner's berth and on the companionway, which appears in both. +/-3 cm.
// Heights: traced from the brochure's small side view (about 16 px/m), +/-8 cm. The
//   waterline is placed so that the rudders reach the published 1.05 m draft.
// Hull sections are NOT published: a fair shape through the traced deck edge, the
//   traced cabin-sole width (taken as the waterline beam) and the traced keel line.
// See NOTES.md.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { spline, smooth, clamp } from '../../kit.js';

export const SPEC = {
  // name and layout: see index.js here and in ../perfcat54l/
  loa: 16.24, beam: 7.98, draft: 1.05, draftBoardsDown: 2.35, airDraft: 23.9, displacement: 12800,
};

/** Hull centreline offset from the boat centreline. */
export const C = 2.97;

/** Key heights above the waterline. */
export const Y = {
  hull: 0.0,       // cabin sole in the hulls
  wing: 0.62,      // underside of the inboard flare the owner's berth head sits on
  under: 0.9,      // bridgedeck underside (published clearance)
  sole: 1.17,      // cockpit, saloon and forward cockpit sole (one level)
  bed: 0.78,       // berth platforms
  low: 1.9,        // ceiling of the aft cabins, under the pilot berth / galley counter
  mid: 2.0,        // ceiling of the hulls amidships, under the helm console
  sill: 2.24,      // foot of the glazing
  head: 3.0,       // head of the glazing
};

/** Windscreen / cabin side line in plan: half-width at the foot of the glazing. */
export const SIDE = 2.74;
export const FRONT = { s0: 8.03, s1: 9.05, t1: 1.15 };

/** Outer deck edge |t| (traced; mean of both sides). */
export const Do = spline([
  [0.05, 3.66], [0.7, 3.79], [1.3, 3.865], [1.9, 3.885], [2.5, 3.905], [3.1, 3.92], [3.7, 3.94],
  [4.6, 3.97], [5.5, 3.988], [6.1, 3.982], [6.7, 3.972], [7.3, 3.955], [7.9, 3.928], [8.4, 3.9],
  [9.0, 3.865], [9.6, 3.83], [10.2, 3.78], [10.8, 3.73], [11.4, 3.67], [12.0, 3.61], [12.6, 3.54],
  [13.2, 3.46], [13.8, 3.37], [14.4, 3.27], [15.0, 3.17], [15.5, 3.08], [16.0, 2.985],
]);

/** Inner deck edge |t| of the free-standing bows (traced). */
export const Di = spline([
  [10.2, 1.95], [11.3, 1.96], [12.0, 2.0], [13.0, 2.1], [14.0, 2.25], [15.1, 2.48], [15.6, 2.68], [16.0, 2.955],
]);

/** Waterline half-beam of one hull, from the traced cabin-sole width. */
export const wl = spline([
  [0.05, 0.58], [1.0, 0.64], [3.0, 0.73], [5.0, 0.78], [7.0, 0.79], [9.0, 0.73], [10.0, 0.68],
  [11.0, 0.61], [12.5, 0.49], [14.25, 0.3], [15.3, 0.15], [16.0, 0.015],
]);

/** Canoe-body depth (traced from the side view). */
export const yk = spline([
  [0.05, -0.03], [1.0, -0.1], [2.0, -0.22], [3.0, -0.35], [4.0, -0.45], [6.0, -0.55], [8.0, -0.55],
  [10.0, -0.5], [12.0, -0.41], [14.0, -0.25], [15.5, -0.1], [16.0, -0.04],
]);

/** Sheer height; aft of s = 3 this is the top of the cockpit bulwark. */
export const sheer = spline([
  [0.05, 0.86], [0.7, 1.4], [1.25, 1.86], [1.5, 1.95], [2.5, 1.99], [4.0, 2.02], [5.5, 2.08], [7.0, 2.16],
  [9.0, 2.24], [11.0, 2.25], [13.0, 2.22], [14.5, 2.16], [16.0, 2.05],
]);

/** The stems are raked backwards: 0.24 m longer at the waterline than at the deck. */
export const rake = (s, y) => 0.22 * smooth(13.2, 16, s) * (1 - clamp(y / 2.05, 0, 1));

const full = (y) => 1 - Math.pow(1 - Math.min(1, y / 1.0), 2.2);

/** Outboard half-breadth from the hull centreline at height y. */
export function uOut(s, y) {
  const w = wl(s);
  if (y <= 0) { const r = Math.min(1, y / yk(s)); return w * Math.sqrt(Math.max(0, 1 - r * r)); }
  return w + (Do(s) - C - w) * full(y);
}
/** Inboard half-breadth of a free-standing hull whose inner top edge is at |t| = ti. */
export function uIn(s, y, ti) {
  const w = wl(s);
  return w + (C - ti - w) * full(y);
}
/** |t| of the outer skin, the interior lining, and the inboard lining of the bows. */
export const tOut = (s, y) => C + uOut(s, y);
export const tLin = (s, y) => tOut(s, y) - 0.05;
/** Inboard skin where a hull joins the bridgedeck: near-vertical, then flaring out into the wing. */
export function tWing(s, y) {
  const w = wl(s);
  if (y <= 0.42) return C - w - 0.09 * Math.max(0, y) / 0.42;
  return y <= Y.wing ? C - w - 0.09 - (C - 1.42 - w - 0.09) * (y - 0.42) / (Y.wing - 0.42) : 0;
}
export const tLinIn = (s, y) => Math.max(C - uIn(s, y, Di(s)), s < 10.57 ? tWing(s, y) : 0) + 0.05;

/** Transom steps. */
export const STEPS = [[0.05, 0.6, 0.47], [0.6, 0.93, 0.82]];

// ---- openings in the topsides: [s0, s1], lower and upper edge (traced from the side view)
const ramp = (s, a, b, ya, yb) => ya + (yb - ya) * clamp((s - a) / (b - a), 0, 1);
export const ROW = [1.17, 1.72];    // the band of the topsides that holds every opening
export const OPENINGS = {
  bulwark: { s: [1.35, 3.13], lo: () => 1.171, hi: (s) => ramp(s, 1.35, 1.8, 1.171, 1.65) },
  aft: { s: [3.13, 5.05], lo: (s) => ramp(s, 4.35, 5.05, 1.2, 1.62), hi: (s) => (s < 4.85 ? ramp(s, 2.81, 4.85, 1.64, 1.71) : ramp(s, 4.85, 5.05, 1.71, 1.62)) }, // and on round the corner: see wrap
  band: { s: [5.05, 9.8], lo: () => 1.2, hi: () => 1.6 },
  port: { s: [7.45, 7.95], lo: () => 1.3, hi: () => 1.5 },
  fwd: { s: [9.8, 12.05], lo: (s) => ramp(s, 9.8, 10.4, 1.6, 1.18), hi: () => 1.6 },
};

/**
 * The after cabins' window is one bent pane: across the transom wall from u0, round the corner, then along the topsides.
 * Plan [[|t|, s], ...] of that wall as far as the topsides, `a` inboard of the outer skin and `b` forward of the wall's after face.
 */
export const WRAP = { u0: 2.95, s: 2.81, r: OPENINGS.aft.s[0] - 2.81, u1: Do(OPENINGS.aft.s[0]) - (OPENINGS.aft.s[0] - 2.81) };
export const wrap = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => {
  const q = (Math.PI / 2) * (i / n);
  return [WRAP.u1 + (WRAP.r - a) * Math.sin(q), WRAP.s + WRAP.r - (WRAP.r - b) * Math.cos(q)];
});

/** Coachroof: crown height, half-width, height of the outer edge, and the ceiling under it. */
export const roofY = spline([[1.3, 3.53], [2.2, 3.6], [3.6, 3.66], [5.0, 3.57], [7.0, 3.42], [8.5, 3.25], [9.2, 3.2]]);
export const roofW = (s) => (s < 2.8
  ? spline([[1.35, 2.35], [1.6, 2.6], [2.2, 2.8], [2.8, 2.9]])(s)
  : s < 3.6 ? 2.9 + 0.04 * (s - 2.8) / 0.8 : s < 7.4 ? 2.94 : s < 8.1 ? 2.94 - 0.1 * (s - 7.4) / 0.7
    : 2.84 + (1.27 - 2.84) * (s - 8.1) / 1.07);
export const roofEdge = (s) => Y.head + (roofY(s) - Y.head) * 0.35;
export const ceilS = (s) => Math.min(3.36, roofY(s) - 0.1);
/** Inner half-width of the superstructure at the glazing head. */
export const inW = (s) => (s <= FRONT.s0 ? 2.64 : 2.64 + (1.12 - 2.64) * (s - FRONT.s0) / (FRONT.s1 - 0.03 - FRONT.s0));

/** Roof openings [t0, t1, s0, s1]; the last is modelled slid open (way out to the foredeck). */
export const SKYLIGHTS = [
  [-0.75, 0.75, 4.9, 6.3], [-2.0, -1.2, 7.4, 8.15], [1.2, 2.0, 7.4, 8.15], [-0.95, -0.08, 8.2, 9.0], [0.08, 0.95, 8.2, 9.0],
];
