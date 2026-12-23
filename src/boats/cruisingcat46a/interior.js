// Cruising cat 46, A: saloon, galley and the rooms in the hulls - owner's version, 3 cabins:
//   starboard hull: the owner's. Island berth aft, sofa, desk and lockers amidships, then a long bathroom with a bench of two
//                   basins and a walk-in shower, and the toilet in a room of its own right forward
//   port hull:      a double cabin at each end, their two bathrooms next to each other amidships
//   saloon:         U-shaped galley to port of the door, refrigerators to starboard of it, table and sofa to starboard,
//                   navigation desk in the port forward corner, the stairs down to port just aft of that
// The arrangement is as the reviews describe it; positions are estimates (NOTES.md). In the hulls u is the distance from the
// boat's centreline (|t|). The joinery helpers below are the Cruising cat 51's (../cruisingcat51/interior.js), on this boat's lines.

import { S, Y, sheer, tLin } from './lines.js';
import { range } from './hull.js';
import { pillow } from '../cruisingcat51/soft.js';
import { fronts, oven, burner, mixer, roundLight, cushion, slab, rr, lathe, disc, tube, readingLamp, bottle, block } from '../cruisingcat51/fittings.js';

const SOLE = Y.hullSole;
const BED = Y.bed;             // berth platform height in the hulls
const LOW = 1.92;              // headroom limit beneath the saloon's furniture
const AFT = 2.1;               // after bulkhead of the hull rooms
const STAIR = { port: [7.3, 7.94], stbd: [7.72, 8.36] };
const ceilY = (s) => sheer(s) - 0.12;

export function buildInterior(K, M) {
  saloon(K, M);
  ownerHull(K, M, 1);
  guestHull(K, M, -1);
}

// ------------------------------------------------------------------ saloon

function saloon(K, M) {
  const y = Y.sole, top = y + 0.92, b = S.bulk + 0.08, W = M.gloss, ft = y + 0.08, fb = top - 0.06;
  const P = K.side(-1), R = K.side(1), cush = (t0, t1, s0, s1, y0, y1) => K.rbox(t0, t1, s0, s1, y0, y1, M.fabric, 0.05);

  // (a hair narrower than the berth alcoves below the furniture either side, whose walls stand at 1.5)
  K.prism([[-1.49, S.bulk + 0.04], [1.49, S.bulk + 0.04], [1.49, 8.87], [1.0, 9.02], [0, 9.05], [-1.0, 9.0], [-1.49, 8.87]], y - 0.08, y, M.sole, { walk: true });
  // forward: curved front below the windscreen, and the deep shelf behind the glass
  const ARC = [[-2.7, 8.2], [-2.4, 8.6], [-1.0, 9.0], [0, 9.05], [1.0, 9.02], [2.4, 8.55], [2.7, 8.2]];
  K.wall([[-2.3, 8.63], [-1.0, 9.0], [0, 9.05], [1.0, 9.02], [2.05, 8.67]], y, Y.sill - 0.06, 0.05, M.oak);
  K.wall([[-2.7, 8.2], [-2.3, 8.63]], top - 0.04, Y.sill - 0.06, 0.05, M.oak); K.wall([[2.05, 8.67], [2.4, 8.55], [2.7, 8.2]], top - 0.04, Y.sill - 0.06, 0.05, M.oak);
  K.prism([...ARC, [2.74, 9.03], [2.58, 9.17], [0.9, 9.7], [-0.9, 9.7], [-2.58, 9.17], [-2.74, 9.03]], Y.sill - 0.06, Y.sill, M.oak);
  // sides below the glazing, above counter height only: the hull passages run underneath
  for (const H of [P, R]) { H.wallU(2.7, b, 8.2, top - 0.04, Y.sill, -1, M.liner); H.floor(2.68, 2.77, b, 8.5, Y.sill - 0.004, M.oak, { walk: false }); }

  for (const H of [P, R]) H.wallS(b, 2.05, 2.72, top - 0.04, 2.2, 1, M.liner);                       // the bulkhead's outboard ends stop short of the counters

  // --- galley, port: a U open to starboard. After leg under the sliding window to the cockpit, long side with sink and hob, forward leg
  slab(K, [[-2.7, b], [-0.74, b], [-0.74, 5.7], [-1.47, 5.7], [-1.47, 6.62], [-0.84, 6.62], [-0.84, 7.22], [-2.7, 7.22]], top - 0.04, top, M.counter, 0.01);
  K.faces(-1.5, -0.78, b, 5.67, y, top - 0.04, M.gap, ['+t', 'fwd']);
  fronts(K, M, 's', 5.67, 1, [[-1.44, -1.12, ft, fb, W, 'slot'], [-1.12, -0.8, ft, fb, W, 'slot']]);
  fronts(K, M, 't', -0.78, 1, [[b + 0.02, 5.66, ft, fb, M.oak]]);
  fronts(K, M, 't', -1.5, 1, [[5.69, 6.0, ft, fb, W, 'slot'], [6.0, 6.6, ft, y + 0.2, W, 'slot']]);
  oven(K, M, -1.5, 1, 6.0, 6.6, y + 0.22, fb);
  K.faces(-1.5, -0.88, 6.65, 7.2, y, top - 0.04, M.oak, ['+t', 'aft', 'fwd']);
  fronts(K, M, 's', 6.65, -1, [[-1.46, -0.9, ft, fb, M.fridge, 'slot']]);                                      // under-counter refrigerator opposite the drawers (SAIL)
  fronts(K, M, 't', -0.88, 1, [[6.68, 7.18, ft, fb, M.oak]]);
  P.wallS(7.2, 1.5, 2.3, y, top - 0.04, 1, M.oak);
  K.box(-2.68, -2.52, b + 0.02, 7.2, top, top + 0.13, M.oak);
  K.box(-2.2, -1.7, 6.02, 6.6, top, top + 0.006, M.appliance);                                                // three burners (Yacht Style)
  for (const [t, s, r] of [[-2.05, 6.18, 0.07], [-2.05, 6.45, 0.06], [-1.83, 6.31, 0.07]]) burner(K, M, [t, top + 0.006, s], r);
  for (const s of [6.12, 6.31, 6.5]) K.rod([-1.715, top + 0.006, s], [-1.715, top + 0.024, s], 0.012, M.black, { seg: 8 });
  slab(K, rr(-2.1, -1.62, 5.2, 5.86, 0.04, 3), top, top + 0.004, M.steel, 0.001);
  for (const [a, c] of [[5.24, 5.51], [5.55, 5.82]]) slab(K, rr(-2.04, -1.67, a, c, 0.05, 3), top + 0.004, top + 0.006, M.appliance, 0.0005);
  mixer(K, M, [-2.2, top + 0.002, 5.53], [1, 0], 0.27, 0.2);
  for (const [t, s, h, m] of [[-2.42, 6.95, 0.28, M.glassDark], [-2.34, 7.05, 0.3, M.glassDark], [-2.45, 5.95, 0.2, M.ceramic]]) bottle(K, [t, top, s], m, h);
  block(K, [-2.36, top, 6.78], 0.1, 0.2, 0.14, M.oak, { lean: 0.15 }); for (const d of [-0.025, 0, 0.025]) K.rod([-2.36 + d, top + 0.19, 6.76], [-2.36 + d, top + 0.28, 6.74], 0.008, M.black, { seg: 6 });   // knife block

  // --- starboard of the door: two refrigerator drawers, with the microwave above at chest height (SAIL)
  K.faces(1.12, 1.5, b, 5.68, y, top - 0.04, M.gap, ['-t', 'fwd']); K.faces(1.5, 2.3, b, 5.68, y + 0.34, top - 0.04, M.oak, ['fwd']);
  fronts(K, M, 't', 1.12, -1, [[b + 0.02, 5.66, y + 0.08, y + 0.47, M.fridge, 'slot'], [b + 0.02, 5.66, y + 0.49, fb, M.fridge, 'slot']]);
  fronts(K, M, 's', 5.68, 1, [[1.14, 1.49, ft, fb, M.oak]]);
  slab(K, [[1.09, b], [2.7, b], [2.7, 5.71], [1.09, 5.71]], top - 0.04, top, M.counter, 0.01);
  K.rbox(2.05, 2.66, b + 0.02, 5.6, top, top + 0.42, M.oak, 0.01); K.faces(2.1, 2.62, 5.6, 5.606, top + 0.05, top + 0.37, M.appliance, ['fwd']); K.faces(2.1, 2.48, 5.606, 5.61, top + 0.07, top + 0.35, M.ovenGlass, ['fwd']);
  tube(K, [[2.5, top + 0.1, 5.61], [2.5, top + 0.1, 5.635], [2.5, top + 0.32, 5.635], [2.5, top + 0.32, 5.61]], 0.006, M.steel, { seg: 5 });

  // --- starboard: L-shaped sofa round the dining table, a chest behind it under the windows
  const s0 = 5.72, s1 = 7.55;
  K.faces(1.5, 2.15, s0, s1, y, y + 0.34, M.oak, ['-t', 'fwd', 'top']); K.box(0.72, 1.5, s0, 6.3, y, y + 0.34, M.oak);
  cush(1.52, 2.02, 5.88, s1 - 0.02, y + 0.34, y + 0.48); cush(0.74, 1.52, 5.88, 6.28, y + 0.34, y + 0.48);
  cush(1.98, 2.13, 5.88, s1 - 0.02, y + 0.44, y + 0.93); cush(0.74, 2.13, s0 + 0.01, 5.88, y + 0.44, y + 0.93);
  pillow(K, M.diamonds, 1.84, y + 0.48, 6.1, 270); pillow(K, M.sprigs, 1.86, y + 0.48, 6.75, 270, 0.4); pillow(K, M.diamonds, 1.86, y + 0.48, 7.28, 270, 0.4); pillow(K, M.sprigs, 1.1, y + 0.48, 6.0, 0, 0.4);
  K.box(2.13, 2.7, 5.71, s1, top - 0.04, top, M.oak); R.wallU(2.15, s0, s1, y, top - 0.04, -1, M.oak); R.wallS(s1, 2.15, 2.3, y, top - 0.04, 1, M.oak);
  slab(K, rr(0.55, 1.42, 6.42, 7.5, 0.06, 3), y + 0.7, y + 0.735, M.oak, 0.008);
  K.rbox(0.9, 1.06, 6.8, 7.12, y + 0.02, y + 0.7, M.steel, 0.02); slab(K, rr(0.74, 1.22, 6.66, 7.26, 0.05, 3), y, y + 0.02, M.steel, 0.006);
  K.rbox(0.02, 0.46, 6.5, 6.94, y + 0.4, y + 0.48, M.fabric, 0.03); for (const t of [0.07, 0.41]) for (const s of [6.55, 6.89]) K.rod([t, y, s], [t, y + 0.4, s], 0.012, M.steel, { seg: 6 });       // a stool that stows under the table
  // forward of the stairs a low chest, with books on it
  K.box(1.5, 2.3, 8.42, 8.6, y, y + 0.55, M.oak);

  // --- navigation desk in the port forward corner, set at an angle (SAIL)
  const d = [[-1.42, 8.02], [-0.72, 8.42], [-0.95, 8.94], [-1.42, 8.8]];
  K.prism(d, y, y + 0.7, M.oak); K.prism([[-1.5, 7.97], [-0.66, 8.42], [-0.92, 8.97], [-2.32, 8.58], [-2.62, 8.24], [-2.62, 7.97]], y + 0.9, y + 0.92, M.oak);
  K.prism([[-1.49, 7.99], [-0.68, 8.42], [-0.93, 8.96], [-1.49, 8.82]], y + 0.7, y + 0.9, M.oak);
  const nav = (a, c, h0, h1, k) => { const A = [-1.92, 8.62], B = [-0.98, 8.92], q = (f, h) => [A[0] + (B[0] - A[0]) * f + 0.1 * (h - 0.92) * 0.3, y + h, A[1] + (B[1] - A[1]) * f - k + 0.12 * (h - 0.92)]; return [q(a, h0), q(c, h0), q(c, h1), q(a, h1)]; };
  const look = [-0.3, 0.1, 0.95], panel = nav(0, 1, 0.93, 1.16, 0);
  K.quad(panel, M.oak, { face: look }); K.quad(nav(0.06, 0.94, 0.94, 1.15, 0.006), M.appliance, { face: look });
  K.screen('chart', nav(0.3, 0.68, 0.95, 1.14, 0.01), look); K.screen('wind', nav(0.1, 0.28, 0.97, 1.13, 0.01), look); K.screen('num', nav(0.72, 0.9, 0.97, 1.13, 0.01), look);
  K.rbox(-0.72, -0.34, 7.92, 8.3, y + 0.46, y + 0.54, M.fabricDark, 0.035); K.rbox(-0.38, -0.32, 7.94, 8.28, y + 0.54, y + 0.86, M.fabricDark, 0.025); lathe(K, [-0.53, y, 8.11], [[0.17, 0], [0.17, 0.012], [0.03, 0.03], [0.03, 0.46], [0, 0.46]], M.steel, 14);

  // mast post in the middle of the saloon (The Multihull Group)
  K.rod([0, y, S.mast], [0, Y.ceil, S.mast], 0.055, M.spar, { seg: 18 }); for (const h of [y, Y.ceil - 0.02]) K.rod([0, h, S.mast], [0, h + 0.02, S.mast], 0.09, M.steel, { seg: 18 });

  // ceiling: panels let down along both sides and aft, round lights, and a hidden strip of light under the edges
  const yL = Y.ceil - 0.1, low = (t0, t1, a, c, y0 = yL) => K.faces(t0, t1, a, c, y0, Y.ceil, M.liner, ['bottom', '+t', '-t', 'aft', 'fwd']);
  K.prism([[-2.68, b], [2.68, b], [2.66, 8.9], [2.5, 9.06], [0.88, 9.52], [-0.88, 9.52], [-2.5, 9.06], [-2.66, 8.9]], Y.ceil - 0.004, Y.ceil, M.liner, { holes: [[-0.86, -0.3], [0.3, 0.86]].map(([a, c]) => [[a, 7.5], [c, 7.5], [c, 8.35], [a, 8.35]]) });
  for (const sd of [-1, 1]) { const H = K.side(sd); H.box(1.95, 2.68, b, 8.3, yL, Y.ceil, M.liner); H.box(1.94, 1.95, 5.3, 8.1, yL + 0.012, yL + 0.04, M.lamp); }
  low(-1.95, 1.95, b, 5.4); low(-1.95, 1.95, 7.0, 7.2, Y.ceil - 0.06);
  for (const [t, s, k] of [[-2.32, 5.7, 1], [-2.32, 6.6, 1], [-2.32, 7.6, 1], [2.32, 5.7, 1], [2.32, 6.6, 1], [2.32, 7.6, 1], [-1.2, 6.2, 0], [1.1, 6.2, 0], [0, 6.2, 0], [-1.3, 7.9, 0], [1.3, 7.9, 0], [0, 8.7, 0], [0, 5.26, 1]]) roundLight(K, M, t, s, k ? yL : Y.ceil - 0.004, 0.035);

  companion(K, M, -1, ...STAIR.port);
  companion(K, M, 1, ...STAIR.stbd);
  for (const [H, a] of [[P, STAIR.port[1]], [R, STAIR.stbd[1]]]) H.floor(1.49, 2.3, a, 8.66, y, M.sole, { walk: false });
  for (const [sd, [a, c]] of [[-1, STAIR.port], [1, STAIR.stbd]]) K.pipe([[sd * 1.53, y, a + 0.02], [sd * 1.53, y + 0.9, a + 0.02], [sd * 2.2, y + 0.9, a + 0.02]], 0.014, M.steel);
}

/** Steps from the saloon down into a hull, descending outboard. */
function companion(K, M, sd, s0, s1) {
  const H = K.side(sd), rise = (Y.sole - SOLE) / 5;
  for (let i = 0; i < 4; i++) {
    const u0 = 1.5 + 0.24 * i, yT = Y.sole - rise * (i + 1);
    H.floor(u0, u0 + 0.24, s0, s1, yT, M.sole);
    H.wallU(u0, s0, s1, yT, yT + rise, 1, M.oak);
  }
  H.wallU(2.46, s0, s1, SOLE, SOLE + rise, 1, M.oak);
  const cheek = [[1.5, Y.wing + 0.03], [2.12, Y.wing - 0.08], [2.27, SOLE], [2.3, SOLE], [2.3, Y.sole], [1.5, Y.sole]];
  H.sheet(s0, cheek, M.oak2); H.sheet(s1, cheek, M.oak2);
  H.quad([[1.5, Y.wing + 0.03, s0], [2.12, Y.wing - 0.08, s0], [2.12, Y.wing - 0.08, s1], [1.5, Y.wing + 0.03, s1]], M.oak, { face: [0, 1, 0] });
  H.quad([[2.12, Y.wing - 0.08, s0], [2.27, SOLE, s0], [2.27, SOLE, s1], [2.12, Y.wing - 0.08, s1]], M.oak, { face: [1, 0.3, 0] });
}

// --------------------------------------------------------------- hull rooms

function tools(K, M, sd) {
  const H = K.side(sd);
  const t = {
    H,
    /** Furthest outboard a piece may reach between two stations at height y without touching the lining. */
    out: (s0, s1, y) => Math.min(tLin(s0, y), tLin(s1, y)) - 0.02,
    /** Floor ribbon from u out to the hull lining. */
    floor(uIn, s0, s1, mat = M.sole, y = SOLE) {
      const ss = range(s0, s1, 0.4), u = typeof uIn === 'function' ? uIn : () => uIn;
      K.band(ss.map((s) => [sd * u(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { walk: true, face: [0, 1, 0] });
    },
    /** Ceiling ribbon under the side deck. */
    ceil(uIn, s0, s1) {
      const ss = range(s0, s1, 0.4), u = typeof uIn === 'function' ? uIn : () => uIn;
      K.band(ss.map((s) => [sd * u(s), ceilY(s), s]), ss.map((s) => [sd * (tLin(s, ceilY(s)) + 0.03), ceilY(s), s]), M.liner, { face: [0, -1, 0] });
    },
    /** Fore-and-aft wall at constant u from y0 up to the deckhead (or a fixed y1). dir +1 faces outboard. */
    wall(u, s0, s1, y0, y1, dir, mat) {
      if (typeof y1 === 'number') return H.wallU(u, s0, s1, y0, y1, dir, mat);
      const ss = range(s0, s1, 0.4);
      K.band(ss.map((s) => [sd * u, y0, s]), ss.map((s) => [sd * u, ceilY(s), s]), mat, { face: [sd * dir, 0, 0] });
    },
    /** Both faces of a partition at constant u. */
    partition(u, s0, s1, y0, y1, matIn, matOut) {
      t.wall(u - 0.015, s0, s1, y0, y1, -1, matIn); t.wall(u + 0.015, s0, s1, y0, y1, 1, matOut);
    },
    /** Transverse bulkhead from an inboard profile [[u, y] bottom..top] out to the lining. doors: [u0, u1, yTop, yBottom?]. */
    bulk(s, inner, mat, doors = []) {
      const y0 = inner[0][1], y1 = inner[inner.length - 1][1], pts = inner.slice();
      for (let i = 24; i >= 0; i--) { const yy = y0 + ((y1 - y0) * i) / 24; pts.push([tLin(s, yy) + 0.03, yy]); }
      H.sheet(s, pts, mat, { holes: doors.map(([a, b, yt, yb = y0 + 0.03]) => [[a, yb], [b, yb], [b, yt], [a, yt]]) });
    },
    lamp(u, s) { roundLight(K, M, sd * u, s, ceilY(s) - 0.004, 0.04); },
    /**
     * Athwartships double berth: head inboard (u0), foot at u1, as in the photographs of the cabins: a dark grey upholstered
     * base under a mattress with a bowed foot, a cover over its lower part, a headboard of padded grey panels and a
     * bendy reading lamp either side. uBase: where the base stands on the sole (the head end lies in an alcove).
     */
    berth(u0, u1, s0, s1, yP, uBase, accent, cover = M.throw, hb = 0.42) {
      const plan = (a, b, e = 0.12) => [[a, s0 + b], ...Array.from({ length: 9 }, (_, k) => { const f = k / 8; return [u1 - b - e + e * Math.sin(Math.PI * f), s0 + b + (s1 - s0 - 2 * b) * f]; }), [a, s1 - b]]
        .map(([u, s]) => [sd * u, s]);
      if (uBase < u1) slab(K, plan(uBase, 0.05, 0.1), SOLE, yP, M.bedBase, 0.02);
      slab(K, plan(u0 + 0.04, 0.02), yP, yP + 0.2, M.linen, 0.05);
      slab(K, plan(Math.max(u0 + 0.62, u1 - 0.95), 0.008), yP + 0.19, yP + 0.225, cover, 0.015);   // throw over the foot
      const w = (s1 - s0) / 2;
      for (const k of [0, 1]) H.rbox(u0 + 0.1, u0 + 0.46, s0 + 0.1 + k * w, s0 + w - 0.1 + k * w, yP + 0.19, yP + 0.34, M.linen, 0.07);
      const y0 = yP + 0.2, sp = 0.15;                                   // headboard: tall panels at the ends, stacked panels between
      for (const [a, b] of [[s0 + 0.03, s0 + 0.03 + sp], [s1 - 0.03 - sp, s1 - 0.03]]) H.rbox(u0, u0 + 0.06, a + 0.005, b - 0.005, y0, y0 + hb, M.fabricDark, 0.02);
      const rows = hb > 0.5 ? 3 : 2;
      for (let r = 0; r < rows; r++) H.rbox(u0, u0 + 0.065, s0 + 0.04 + sp, s1 - 0.04 - sp, y0 + (hb * r) / rows + 0.005, y0 + (hb * (r + 1)) / rows - 0.005, M.fabricDark, 0.025);
      for (const s of [s0 + 0.03 + sp / 2, s1 - 0.03 - sp / 2]) readingLamp(K, M, [sd * (u0 + 0.06), y0 + hb - 0.12, s], [sd, 0], 0.16);
      if (accent) H.rbox(u0 + 0.5, u0 + 0.68, (s0 + s1) / 2 - 0.3, (s0 + s1) / 2 + 0.3, yP + 0.19, yP + 0.36, accent, 0.07);
    },
    /** Toilet: pedestal, rounded bowl, white seat and lid, cistern box with a flush button (no photograph: typical). */
    toilet(u0, s0, facingAft) {
      const sb = facingAft ? s0 + 0.42 : s0 - 0.14;
      H.rbox(u0 + 0.08, u0 + 0.3, s0 + 0.1, s0 + 0.34, SOLE, SOLE + 0.26, M.ceramic, 0.05);
      H.rbox(u0, u0 + 0.38, s0, s0 + 0.44, SOLE + 0.2, SOLE + 0.39, M.ceramic, 0.09);
      H.rbox(u0 + 0.005, u0 + 0.375, s0 + 0.005, s0 + 0.435, SOLE + 0.39, SOLE + 0.42, M.white, 0.03);
      H.rbox(u0 - 0.02, u0 + 0.4, sb, sb + 0.16, SOLE, SOLE + 0.78, M.ceramic, 0.04);
      disc(K, [sd * (u0 + 0.19), SOLE + 0.78, sb + 0.08], 0.03, 0.006, M.steel, undefined, 10);
    },
    /** Washbasin unit against the hull side: oak doors, moulded top with the basin let in, mixer tap . */
    vanity(u0, s0, s1) {
      const o = t.out(s0, s1, SOLE), sm = (s0 + s1) / 2;
      H.box(u0 + 0.016, o, s0, s1, SOLE, SOLE + 0.8, M.oak);
      fronts(K, M, 't', sd * (u0 + 0.016), -sd, [[s0 + 0.01, sm, SOLE + 0.08, SOLE + 0.78, M.oak, 'sideA'], [sm, s1 - 0.01, SOLE + 0.08, SOLE + 0.78, M.oak, 'side']]);
      slab(K, rr(...[sd * (u0 - 0.02), sd * (t.out(s0, s1, 0.86) + 0.01)].sort((a, b) => a - b), s0, s1, 0.02, 2), SOLE + 0.8, SOLE + 0.84, M.counter, 0.008);
      disc(K, [sd * (u0 + 0.2), SOLE + 0.84, sm], 0.17, 0.002, M.wet, undefined, 18);
      disc(K, [sd * (u0 + 0.2), SOLE + 0.842, sm], 0.02, 0.002, M.steel, undefined, 8);
      mixer(K, M, [sd * (u0 + 0.42), SOLE + 0.84, sm], [-sd, 0], 0.15, 0.15);
    },
    /** Shower: wet floor, rain head under the deckhead, and a mixer with a hand shower on a slide rail on the wall at sw. */
    shower(u0, s0, s1, sw = s1 + 0.03, dir = -1) {
      t.floor(u0, s0, s1, M.wet, SOLE + 0.012);
      const sm = (s0 + s1) / 2, um = u0 + 0.35, f = sw + dir * 0.012;
      H.rod([um, ceilY(sm) - 0.1, sm], [um, ceilY(sm) - 0.085, sm], 0.11, M.steel, { seg: 18 });
      H.rod([um, ceilY(sm) - 0.085, sm], [um, ceilY(sm), sm], 0.012, M.steel);
      H.rod([um, 1.02, sw], [um, 1.02, f + dir * 0.05], 0.03, M.steel, { seg: 10 });                 // mixer body and lever
      H.rod([um, 1.02, f + dir * 0.05], [um + 0.08, 1.05, f + dir * 0.06], 0.008, M.steel);
      H.rod([um + 0.18, 0.95, f], [um + 0.18, 1.8, f], 0.01, M.steel);                              // slide rail and hand shower
      H.rod([um + 0.18, 1.62, f + dir * 0.03], [um + 0.18, 1.48, f + dir * 0.07], 0.02, M.steel, { seg: 8 });
      tube(K, [[um, 1.0, f + dir * 0.04], [um + 0.04, 0.6, f + dir * 0.08], [um + 0.16, 0.62, f + dir * 0.09], [um + 0.18, 1.48, f + dir * 0.07]].map(([u, y, s]) => [sd * u, y, s]), 0.007, M.steel, { bend: 0.12, seg: 5 });
    },
    /** Oak trim inside the hull: a narrow ledge under the hull windows and a rail above them (photographs of the cabins). */
    rails(s0, s1) {
      const ss = range(s0, s1, 0.25), at = (y, d = 0.012) => ss.map((s) => [sd * (tLin(s, y) - d), y, s]);
      K.band(at(1.08), at(1.15), M.oak, { face: [-sd, 0, 0] });
      K.band(at(1.15), at(1.15, 0.09), M.oak, { face: [0, 1, 0] });
      K.band(at(1.15, 0.09), at(1.11, 0.09), M.oak, { face: [-sd, 0, 0] });
      K.band(at(1.6), at(1.66), M.oak, { face: [-sd, 0, 0] });
    },
  };
  return t;
}

/**
 * An after cabin, from its bulkhead at AFT to the bulkhead of the saloon: the berth's head lies in an alcove below the cockpit
 * seats, and there is floor on both sides of its foot.
 */
function aftCabin(K, M, T, sE, spread) {
  const { H } = T, a = 2.62, e = 5.02;
  T.floor(2.26, AFT, sE); T.ceil(2.08, AFT, sE);
  T.bulk(AFT, [[2.26, SOLE], [2.26, BED], [2.08, BED], [2.08, ceilY(AFT)]], M.oak2);
  H.floor(1.45, 2.26, a, sE, BED, M.oak, { walk: false });
  H.ceil(1.45, 2.08, a, e, 1.48, M.liner); H.wallU(1.45, a, e, BED, 1.48, 1, M.liner);
  T.wall(2.08, AFT, sE, 1.48, null, 1, M.liner); H.wallU(2.08, e, sE, BED, 1.48, 1, M.oak);
  for (const [s, dir] of [[a, 1], [e, -1]]) H.wallS(s, 1.45, 2.08, BED, 1.48, dir, M.oak);
  H.wallS(sE, 2.08, 2.3, BED, ceilY(sE), -1, M.oak);
  T.wall(2.08, AFT, a, BED, 1.48, 1, M.oak); T.wall(2.26, AFT, sE, SOLE, BED, 1, M.oak); H.floor(2.08, 2.26, AFT, a, BED, M.oak, { walk: false });
  T.berth(1.45, 3.42, 2.78, 4.38, BED, 2.26, spread === M.bedcover ? null : M.sprigs, spread);
  H.box(1.45, 2.26, a, 2.78, BED, BED + 0.24, M.oak); H.box(1.45, 2.26, 4.38, e, BED, BED + 0.24, M.oak);
  T.rails(AFT + 0.05, sE);
  // chest of drawers across the after end, with the television over it
  const o = T.out(AFT, AFT + 0.4, SOLE);
  H.box(2.72, o, AFT + 0.02, AFT + 0.4, SOLE, SOLE + 0.82, M.oak);
  fronts(K, M, 's', AFT + 0.4, 1, [0, 1, 2].map((i) => [...[H.sd * 2.74, H.sd * (o - 0.02)].sort((p, q) => p - q), SOLE + 0.04 + i * 0.26, SOLE + 0.29 + i * 0.26, M.oak, 'slot']));
  H.quad([[2.8, 1.12, AFT + 0.02], [3.42, 1.12, AFT + 0.02], [3.42, 1.52, AFT + 0.02], [2.8, 1.52, AFT + 0.02]], M.appliance, { face: [0, 0, -1] });
  T.lamp(2.7, 2.6); T.lamp(2.75, 4.7); T.lamp(3.25, 3.6);
}

/** Wardrobes along the inboard side of a hull between two stations, with the soffit of the saloon's furniture over the passage. */
function lockers(K, M, T, a, b) {
  const { H } = T, sd = H.sd, n = Math.max(1, Math.round((b - a) / 0.5));
  T.wall(2.3, a, b, SOLE, LOW, 1, M.oak);
  fronts(K, M, 't', sd * 2.3, sd, Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n + 0.01, a + ((b - a) * (i + 1)) / n - 0.01, SOLE + 0.03, LOW - 0.03, M.oak, i % 2 ? 'sideA' : 'side']));
  H.ceil(2.3, 2.7, a, b, LOW, M.liner); T.wall(2.7, a, b, LOW, null, 1, M.liner);
}

/** Owner's hull: one suite. */
function ownerHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, sE = 5.1, [a, b] = STAIR.stbd;
  aftCabin(K, M, T, sE, M.bedcover);

  // --- lounge amidships: sofa, desk and shelves along the hull side, lockers inboard, the stairs down from the saloon
  T.floor(2.3, sE, 8.8); T.ceil(2.7, sE, 8.8);
  lockers(K, M, T, sE, a); lockers(K, M, T, b, 8.8);
  H.wallS(sE, 2.3, 2.7, LOW, ceilY(sE), -1, M.liner);
  const box = (u0, u1) => [sd * u0, sd * u1].sort((p, q) => p - q), oS = T.out(5.35, 6.7, SOLE);
  H.box(3.1, oS, 5.35, 6.7, SOLE, SOLE + 0.36, M.oak);
  for (const [p, q] of [[5.37, 6.02], [6.03, 6.68]]) {
    cushion(K, ...box(3.1, T.out(5.35, 6.7, 0.45)), p, q, SOLE + 0.36, SOLE + 0.5, M.fabricDark, M.weltDark, 0.04);
    cushion(K, ...box(T.out(5.35, 6.7, 0.52) - 0.15, T.out(5.35, 6.7, 0.52)), p, q, SOLE + 0.5, SOLE + 0.94, M.fabricDark, M.weltDark, 0.04);
  }
  pillow(K, M.sprigs, sd * 3.42, SOLE + 0.5, 5.6, sd > 0 ? 270 : 90, 0.38);
  const oD = T.out(6.85, 7.85, 0.77);
  H.box(3.2, oD, 6.85, 7.85, SOLE + 0.72, SOLE + 0.76, M.oak); H.box(3.28, T.out(7.45, 7.85, SOLE), 7.45, 7.85, SOLE, SOLE + 0.72, M.oak); H.box(3.28, T.out(6.85, 6.9, SOLE), 6.85, 6.89, SOLE, SOLE + 0.72, M.oak);
  fronts(K, M, 's', 7.45, -1, [0, 1, 2].map((i) => [...box(3.3, T.out(7.45, 7.85, SOLE) - 0.03), SOLE + 0.04 + i * 0.22, SOLE + 0.25 + i * 0.22, M.oak, 'slot']));
  H.rbox(2.94, 3.26, 6.98, 7.32, SOLE, SOLE + 0.44, M.fabricDark, 0.05);
  // book rack above the desk (SAIL)
  const oR = T.out(6.95, 7.8, 1.72);
  H.box(oR - 0.2, oR, 6.95, 7.8, 1.7, 1.72, M.oak); H.box(oR - 0.2, oR - 0.185, 6.95, 7.8, 1.72, 1.77, M.oak);
  [M.book1, M.book2, M.book3, M.paper, M.book2, M.book1, M.book3].forEach((m, i) => H.box(oR - 0.17, oR - 0.02, 7.0 + i * 0.045, 7.04 + i * 0.045, 1.72, 1.9 + 0.02 * (i % 3), m));
  H.box(3.18, T.out(7.95, 8.76, SOLE), 7.95, 8.76, SOLE, 1.95, M.oak);                                          // hanging locker opposite the stairs
  fronts(K, M, 't', sd * 3.18, -sd, [[7.97, 8.35, SOLE + 0.04, 1.92, M.oak, 'side'], [8.36, 8.74, SOLE + 0.04, 1.92, M.oak, 'sideA']]);
  T.bulk(8.8, [[2.3, SOLE], [2.3, LOW], [2.7, LOW], [2.7, ceilY(8.8)]], M.oak2, [[2.36, 2.88, 1.88]]);
  T.rails(sE, 7.9); T.lamp(2.9, 6.0); T.lamp(2.9, 7.2); T.lamp(2.95, 8.2);

  // --- bathroom: a long bench with two basins inboard, over the bridgedeck; the shower outboard at its forward end
  const yC = 0.92, f = 11.1, c0 = 9.1;
  T.floor(2.3, 8.8, f); T.ceil(1.35, c0, f); T.ceil(2.3, 8.8, c0);
  H.wallS(8.8, 2.3, 2.7, LOW, ceilY(8.8), 1, M.liner); T.wall(2.3, 8.8, c0, SOLE, null, 1, M.liner);
  T.wall(2.3, c0, f, SOLE, yC - 0.04, 1, M.oak);
  fronts(K, M, 't', sd * 2.3, sd, [0, 1, 2, 3].map((i) => [c0 + 0.02 + i * 0.49, c0 + 0.5 + i * 0.49, SOLE + 0.06, yC - 0.06, M.oak, i % 2 ? 'sideA' : 'side']));
  slab(K, rr(...box(1.75, 2.33), c0, f, 0.02, 2), yC - 0.04, yC, M.counter, 0.008);
  H.wallU(1.75, c0, f, yC, yC + 0.22, 1, M.liner); H.floor(1.35, 1.75, c0, f, yC + 0.22, M.oak, { walk: false }); T.wall(1.35, c0, f, yC + 0.22, null, 1, M.liner);
  H.quad([[1.362, 1.28, 9.3], [1.362, 1.28, 10.9], [1.362, 1.95, 10.9], [1.362, 1.95, 9.3]], M.mirror, { face: [1, 0, 0] });
  H.wallS(c0, 1.35, 2.3, yC, ceilY(c0), 1, M.liner); H.wallS(f, 1.35, 2.3, yC, ceilY(f), -1, M.liner);
  for (const s of [9.65, 10.6]) {
    slab(K, rr(...box(1.9, 2.2), s - 0.25, s + 0.25, 0.1, 3), yC, yC + 0.002, M.wet, 0.0008);
    disc(K, [sd * 2.05, yC + 0.003, s], 0.02, 0.002, M.steel, undefined, 8); mixer(K, M, [sd * 1.82, yC, s], [sd, 0], 0.2, 0.16);
  }
  for (const [s, m] of [[10.1, M.linen], [10.16, M.peach]]) H.rbox(1.42, 1.7, s - 0.02, s + 0.24, yC + 0.22 + (m === M.peach ? 0.07 : 0), yC + 0.29 + (m === M.peach ? 0.06 : 0), m, 0.02);       // folded towels
  const w0 = 9.75, uS = 2.95;                                                   // walk-in shower
  T.shower(uS, w0, f - 0.04, f - 0.02, -1);
  T.bulk(w0, [[uS, SOLE + 0.02], [uS, 1.9]], M.showerGlass); H.quad([[uS, SOLE, w0], [uS, SOLE, 10.4], [uS, 1.9, 10.4], [uS, 1.9, w0]], M.showerGlass);
  H.box(3.3, T.out(9.0, 9.7, 0.8), 9.0, 9.7, 0.76, 0.8, M.oak); H.box(3.42, T.out(9.0, 9.7, SOLE), 9.0, 9.7, SOLE, 0.76, M.oak);
  T.bulk(f, [[2.3, SOLE], [2.3, ceilY(f)]], M.liner2, [[2.42, 2.86, 1.86]]);
  T.lamp(2.7, 9.3); T.lamp(2.7, 10.6); T.lamp(1.85, 10.1);
  forepeak(K, M, T, f);
}

/** The toilet in a room of its own right forward. */
function forepeak(K, M, T, f) {
  const { H } = T, sd = H.sd, e = 12.1, uIn = (s) => 2.4 + (0.17 * (s - f)) / (e - f), ss = range(f, e, 0.25);
  T.floor(uIn, f, e); T.ceil(uIn, f, e);
  K.band(ss.map((s) => [sd * uIn(s), SOLE, s]), ss.map((s) => [sd * uIn(s), ceilY(s), s]), M.liner, { face: [sd, 0, 0] });
  T.bulk(e, [[2.57, SOLE], [2.57, ceilY(e)]], M.liner2);
  T.toilet(2.68, 11.46, true); T.lamp(2.85, 11.55);
}

/** One of the two guest bathrooms, outboard amidships between two stations; its door is in the partition at 2.85 or in a bulkhead. */
function guestHead(K, M, T, a, b, door) {
  const L = b - a;
  for (const [p, q, y0] of door ? [[a, door[0], SOLE], [door[0], door[1], 1.9], [door[1], b, SOLE]] : [[a, b, SOLE]]) T.partition(2.85, p, q, y0, null, M.oak, M.wet);
  T.floor(2.87, a, b, M.wet, SOLE + 0.006);
  const aft = !door;                                                        // which way round it is: the shower lies at the end away from the door
  if (aft) { T.toilet(2.98, b - 0.62 - 0.55, false); T.vanity(3.36, b - 0.62, b - 0.06); T.shower(2.9, a + 0.03, a + 0.62, a + 0.02, 1); T.bulk(a + 0.66, [[2.87, SOLE + 0.01], [2.87, 1.9]], M.showerGlass, [[2.92, 3.4, 1.85]]); }
  else { T.toilet(2.98, a + 0.2, false); T.vanity(3.36, a + 0.5, a + 1.04); T.shower(2.9, b - 0.62, b - 0.03, b - 0.02, -1); T.bulk(b - 0.66, [[2.87, SOLE + 0.01], [2.87, 1.9]], M.showerGlass, [[2.92, 3.4, 1.85]]); }
  T.lamp(3.25, a + L * 0.3); T.lamp(3.25, a + L * 0.75);
}

/** Guests' hull: a cabin at each end, two bathrooms between, and the landing at the foot of the stairs. */
function guestHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, sE = 5.1, m0 = 7.05, m1 = 8.9, [a, b] = STAIR.port;
  aftCabin(K, M, T, sE, M.throw);
  // passage from the after cabin to the landing, its bathroom outboard
  T.floor(2.3, sE, m1); T.ceil(2.7, sE, m1);
  lockers(K, M, T, sE, a); lockers(K, M, T, b, m1);
  H.wallS(sE, 2.3, 2.7, LOW, ceilY(sE), -1, M.liner);
  T.bulk(sE, [[2.87, SOLE], [2.87, ceilY(sE)]], M.oak2);
  guestHead(K, M, T, sE, m0, [5.35, 5.88]);
  T.bulk(m0, [[2.3, SOLE], [2.3, LOW], [2.7, LOW], [2.7, ceilY(m0)]], M.oak2, [[2.36, 2.81, 1.88]]);          // the cabin's door, at the landing
  guestHead(K, M, T, m0, m1, null);
  T.bulk(m1, [[2.3, SOLE], [2.3, LOW], [2.7, LOW], [2.7, ceilY(m1)]], M.oak2, [[2.36, 2.81, 1.88], [2.93, 3.36, 1.86]]);   // to the forward cabin, and from that to its bathroom
  T.lamp(2.78, 6.2); T.lamp(2.78, 7.6); T.lamp(2.78, 8.5);

  // --- forward cabin: berth on the bridgedeck, floor in the hull
  const yP = 1.0, c0 = 9.1, f = 11.1;
  T.floor(2.3, m1, f); T.ceil(0.85, c0, f); T.ceil(2.3, m1, c0);
  T.wall(2.3, m1, c0, SOLE, null, 1, M.oak2); H.wallS(c0, 0.85, 2.3, yP, ceilY(c0), 1, M.oak2); H.wallS(m1, 2.3, 2.7, LOW, ceilY(m1), 1, M.liner);
  T.wall(2.3, c0, f, SOLE, yP, 1, M.oak); T.wall(0.85, c0, f, yP, null, 1, M.liner); H.wallS(f, 0.85, 2.3, yP, ceilY(f), -1, M.oak);
  H.floor(0.85, 2.3, c0, f, yP, M.oak, { walk: false });
  T.berth(0.85, 2.85, 9.3, 10.9, yP, 2.3, M.sprigs, M.throw, 0.6);
  T.rails(m1 + 0.02, f);
  H.box(0.85, 2.3, c0, 9.3, yP, yP + 0.22, M.oak); H.box(0.85, 2.3, 10.9, f, yP, yP + 0.22, M.oak);
  H.box(2.82, 3.12, 9.8, 10.35, SOLE, SOLE + 0.42, M.oak, { walk: true });
  H.box(3.2, T.out(10.4, 11.05, SOLE), 10.4, 11.05, SOLE, 1.9, M.oak);                                          // hanging locker
  fronts(K, M, 't', sd * 3.2, -sd, [[10.42, 11.03, SOLE + 0.04, 1.87, M.oak, 'sideA']]);
  H.box(3.36, T.out(9.0, 10.38, 0.8), 9.45, 10.38, 0.78, 0.82, M.oak);
  T.bulk(f, [[2.3, SOLE], [2.3, ceilY(f)]], M.oak2);
  T.lamp(2.65, 9.4); T.lamp(2.65, 10.6); T.lamp(1.6, 10.1);
}
