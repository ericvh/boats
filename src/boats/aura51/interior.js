// Saloon, galley and hull accommodation - Full Maestro layout (4 cabins):
//   port hull:      all owner's suite - berth aft, sofa/desk/wardrobes amidships,
//                   bathroom forward with a walk-in shower, separate WC in the forepeak
//   starboard hull: aft cabin (entered from the cockpit), mid cabin, forward cabin, each with its own head
// Positions are traced from the builder's saloon and hull plans; arrangement and
// finishes were checked against the builder's 360-degree photo tour. In the
// hulls, u is the distance from the boat centreline (|t|), so one description
// serves either side.
//
// The hull rooms tuck under the saloon and cockpit furniture, as on the real
// boat: berth heads sit in alcoves below the seating, and the passages run
// beneath the galley counter and sideboard.

import { Y, sheer, tLin } from './lines.js';
import { range, ENTRY } from './hull.js';
import { pillow } from './soft.js';

const SOLE = Y.hullSole;
const BED = Y.bed;             // berth platform height in the hulls
const LOW = 1.92;              // headroom limit beneath the galley counter / sideboard
const ceilY = (s) => sheer(s) - 0.12;

export function buildInterior(K, M) {
  saloon(K, M);
  ownerHull(K, M, -1);
  threeCabinHull(K, M, 1);
}

// ------------------------------------------------------------------ saloon

function saloon(K, M) {
  const y = Y.sole, top = y + 0.9;
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.fabric) => K.rbox(t0, t1, s0, s1, y0, y1, mat, 0.05);
  const P = K.side(-1), S = K.side(1);

  K.prism([[-1.5, 5.74], [1.5, 5.74], [1.5, 9.57], [1.0, 9.72], [0, 9.75], [-1.0, 9.7], [-1.5, 9.57]], y - 0.08, y, M.sole, { walk: true });

  // forward: curved front below the windscreen, and the deep oak shelf behind the glass
  const ARC = [[-2.7, 8.9], [-2.4, 9.3], [-1.0, 9.7], [0, 9.75], [1.0, 9.72], [2.4, 9.25], [2.7, 8.9]];
  K.wall([[-2.3, 9.33], [-1.0, 9.7], [0, 9.75], [1.0, 9.72], [2.05, 9.37]], y, Y.sill - 0.06, 0.05, M.oak);
  K.wall([[-2.7, 8.9], [-2.3, 9.33]], top - 0.04, Y.sill - 0.06, 0.05, M.oak);   // outboard ends: only above the hull passages
  K.wall([[2.05, 9.37], [2.4, 9.25], [2.7, 8.9]], top - 0.04, Y.sill - 0.06, 0.05, M.oak);
  K.prism([...ARC, [2.74, 9.75], [2.58, 9.9], [0.9, 10.48], [-0.9, 10.48], [-2.58, 9.9], [-2.74, 9.75]], Y.sill - 0.06, Y.sill, M.oak);

  // sides below the glazing (only above counter height: the hull passages run underneath, outboard of the furniture)
  for (const H of [P, S]) {
    H.wallU(2.7, 5.82, 8.9, top - 0.04, Y.sill, -1, M.liner);
    H.floor(2.68, 2.77, 5.82, 9.2, Y.sill - 0.004, M.oak, { walk: false });
  }

  // --- galley, port: counter along the hull side with hob and double sink
  K.box(-2.7, -1.48, 5.82, 7.97, top - 0.04, top, M.counter);
  P.wallU(1.5, 5.82, 7.95, y, top - 0.04, -1, M.oak);
  P.wallS(7.95, 1.5, 2.3, y, top - 0.04, 1, M.oak);
  K.box(-2.68, -2.5, 5.9, 7.9, top, top + 0.14, M.oak);                       // upstand with the spice shelf
  K.box(-2.15, -1.65, 6.9, 7.5, top, top + 0.006, M.appliance);
  for (const [t, s] of [[-2.02, 7.05], [-1.78, 7.05], [-2.02, 7.35], [-1.78, 7.35]]) K.rod([t, top + 0.006, s], [t, top + 0.014, s], 0.075, M.steel, { seg: 18 });
  K.box(-2.03, -1.59, 6.11, 6.73, top, top + 0.004, M.steel);
  K.box(-1.99, -1.63, 6.15, 6.4, top + 0.004, top + 0.006, M.appliance);
  K.box(-1.99, -1.63, 6.44, 6.69, top + 0.004, top + 0.006, M.appliance);
  K.pipe([[-2.12, top, 6.42], [-2.12, top + 0.3, 6.42], [-1.92, top + 0.3, 6.42], [-1.92, top + 0.22, 6.42]], 0.012, M.steel);
  K.quad([[-1.495, y + 0.18, 6.92], [-1.495, y + 0.18, 7.48], [-1.495, y + 0.78, 7.48], [-1.495, y + 0.78, 6.92]], M.steel, { face: [1, 0, 0] });
  // island in the middle of the opening to the cockpit, which runs on over the end of the counter
  K.box(-0.8, -0.2, 5.82, 7.15, y, top - 0.04, M.oak);
  K.rbox(-0.84, -0.16, 5.8, 7.2, top - 0.04, top, M.counter, 0.018);
  K.rod([-0.5, top, 6.05], [-0.5, top + 0.004, 6.05], 0.09, M.liner, { seg: 20 });   // waste chute lid
  // forward unit with the two fridge drawers
  K.box(-2.7, -0.85, 8.64, 9.45, top - 0.04, top, M.counter);
  P.wallS(8.64, 0.85, 2.3, y, top - 0.04, -1, M.oak);
  P.wallU(0.85, 8.64, 9.45, y, top - 0.04, -1, M.oak);
  for (const [a, b] of [[0.14, 0.44], [0.47, 0.8]]) {
    K.quad([[-1.9, y + a, 8.635], [-0.95, y + a, 8.635], [-0.95, y + b, 8.635], [-1.9, y + b, 8.635]], M.appliance, { face: [0, 0, 1] });
  }

  // --- seating, starboard: L-shaped sofa, low table, sideboard behind
  K.faces(1.5, 2.15, 6.25, 8.7, y, y + 0.34, M.oak, ['-t', 'fwd', 'top']);
  K.box(0.8, 1.5, 6.25, 6.85, y, y + 0.34, M.oak);
  cush(1.52, 2.02, 6.42, 8.68, y + 0.34, y + 0.48); cush(0.82, 1.52, 6.42, 6.83, y + 0.34, y + 0.48);
  cush(1.98, 2.13, 6.4, 8.68, y + 0.44, y + 0.95); cush(0.82, 2.13, 6.27, 6.42, y + 0.44, y + 0.95);
  pillow(K, M.pillowCream, 1.86, y + 0.48, 6.75, 270); pillow(K, M.pillowTeal, 1.86, y + 0.48, 7.25, 270, 0.4);
  pillow(K, M.pillowTeal, 1.86, y + 0.48, 8.35, 270, 0.4); pillow(K, M.pillowCream, 1.2, y + 0.48, 6.55, 0, 0.4);
  K.box(2.13, 2.7, 5.9, 8.7, top - 0.04, top, M.oak);
  S.wallU(2.15, 5.9, 8.7, y, top - 0.04, -1, M.oak);
  S.wallS(8.7, 2.15, 2.3, y, top - 0.04, 1, M.oak);
  K.rbox(0.65, 1.45, 6.95, 8.4, y + 0.42, y + 0.47, M.oak, 0.02);
  for (const s of [7.3, 8.05]) K.box(1.0, 1.1, s - 0.05, s + 0.05, y, y + 0.42, M.steel);
  // navigation / electrical station in the aft corner: counter with the instrument panel on the bulkhead above
  K.faces(1.05, 1.5, 5.82, 6.25, y, top - 0.04, M.oak, ['-t', 'fwd']);
  K.faces(1.5, 2.15, 5.82, 6.25, y + 0.34, top - 0.04, M.oak, ['fwd']);
  K.box(1.03, 2.13, 5.82, 6.27, top - 0.04, top, M.oak);
  K.box(1.2, 2.5, 5.82, 5.86, top + 0.12, top + 0.98, M.oak);
  K.quad([[1.3, top + 0.2, 5.862], [2.4, top + 0.2, 5.862], [2.4, top + 0.9, 5.862], [1.3, top + 0.9, 5.862]], M.appliance, { face: [0, 0, -1] });
  for (const [kind, a, b, c, d] of [['chart', 1.74, 2.36, 0.4, 0.8], ['wind', 1.34, 1.71, 0.61, 0.8], ['num', 1.34, 1.515, 0.4, 0.58], ['num', 1.535, 1.71, 0.4, 0.58]]) K.screen(kind, [[a, top + c, 5.862], [b, top + c, 5.862], [b, top + d, 5.862], [a, top + d, 5.862]], [0, 0, -1]);
  // forward lounger
  const chaise = [[-0.85, 9.15], [0, 9.3], [0.85, 9.3], [0.7, 8.7], [0.15, 8.6], [0.15, 7.95], [-0.35, 7.8], [-0.6, 8.5]];
  K.prism(chaise, y, y + 0.32, M.oak);
  K.prism(chaise.map(([t, s]) => [t * 0.97, 8.6 + (s - 8.6) * 0.97]), y + 0.32, y + 0.46, M.fabric);
  K.wall([[-0.82, 9.24], [0, 9.38], [0.85, 9.38]], y + 0.32, y + 0.95, 0.14, M.fabric);
  pillow(K, M.pillowPeach, 0.38, y + 0.46, 9.12, 180); pillow(K, M.pillowCream, -0.12, y + 0.46, 9.08, 180, 0.46);
  pillow(K, M.pillowPeach, 0.62, y + 0.46, 9.14, 180, 0.36);
  K.rod([0, y, 9.56], [0, Y.ceil, 9.56], 0.04, M.black, { seg: 14 });         // mast compression post
  for (const [t, s] of [[-1.5, 6.4], [-1.5, 7.4], [0.1, 6.3], [1.5, 7.0], [1.5, 8.2], [-1.5, 9.0], [1.5, 9.1], [0, 7.1]]) {
    K.box(t - 0.05, t + 0.05, s - 0.05, s + 0.05, Y.ceil - 0.006, Y.ceil + 0.001, M.lamp);
  }
  for (const sd of [-1, 1]) K.box(sd * 2.28, sd * 2.33, 6.0, 9.0, Y.ceil - 0.012, Y.ceil + 0.001, M.lamp); // cove lighting

  companion(K, M, -1, 8.0, 8.64);
  companion(K, M, 1, 8.7, 9.38);
  S.floor(1.5, 2.5, 9.38, 9.62, y, M.sole, { walk: false });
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
      for (let i = 8; i >= 0; i--) { const yy = y0 + ((y1 - y0) * i) / 8; pts.push([tLin(s, yy) + 0.03, yy]); }
      H.sheet(s, pts, mat, { holes: doors.map(([a, b, yt, yb = y0 + 0.03]) => [[a, yb], [b, yb], [b, yt], [a, yt]]) });
    },
    lamp(u, s) { H.box(u - 0.05, u + 0.05, s - 0.05, s + 0.05, ceilY(s) - 0.012, ceilY(s) - 0.004, M.lamp); },
    /** Athwartships double berth: head inboard in an alcove (u0), foot at u1. */
    berth(u0, u1, s0, s1, yP, uBase, accent) {
      if (uBase < u1) H.box(uBase, u1 - 0.05, s0, s1, SOLE, yP, M.oak);
      H.rbox(u0 + 0.04, u1, s0 + 0.02, s1 - 0.02, yP, yP + 0.2, M.linen, 0.06);
      H.rbox(u1 - 0.75, u1 + 0.012, s0 + 0.012, s1 - 0.012, yP + 0.17, yP + 0.215, M.throw, 0.02);
      const w = (s1 - s0) / 2;
      for (const k of [0, 1]) H.rbox(u0 + 0.12, u0 + 0.52, s0 + 0.1 + k * w, s0 + w - 0.1 + k * w, yP + 0.19, yP + 0.33, M.linen, 0.06);
      H.rbox(u0, u0 + 0.07, s0 + 0.04, s1 - 0.04, yP + 0.2, yP + 0.62, M.fabricDark, 0.03);   // grey upholstered headboard
      if (accent) H.rbox(u0 + 0.5, u0 + 0.68, (s0 + s1) / 2 - 0.3, (s0 + s1) / 2 + 0.3, yP + 0.19, yP + 0.36, accent, 0.07);
    },
    toilet(u0, s0, facingAft) {
      const sb = facingAft ? s0 + 0.42 : s0 - 0.14;
      H.rbox(u0, u0 + 0.38, s0, s0 + 0.44, SOLE, SOLE + 0.4, M.ceramic, 0.07);
      H.rbox(u0 - 0.02, u0 + 0.4, sb, sb + 0.16, SOLE, SOLE + 0.78, M.ceramic, 0.04);
    },
    vanity(u0, s0, s1) {
      H.box(u0, t.out(s0, s1, SOLE), s0, s1, SOLE, SOLE + 0.8, M.oak);
      H.box(u0 - 0.02, t.out(s0, s1, 0.86) + 0.01, s0, s1, SOLE + 0.8, SOLE + 0.84, M.counter);
      const sm = (s0 + s1) / 2;
      H.rbox(u0 + 0.06, u0 + 0.34, sm - 0.2, sm + 0.2, SOLE + 0.84, SOLE + 0.94, M.ceramic, 0.03);
      H.rod([u0 + 0.38, SOLE + 0.84, sm], [u0 + 0.38, SOLE + 1.06, sm], 0.012, M.steel);
      H.rod([u0 + 0.38, SOLE + 1.06, sm], [u0 + 0.24, SOLE + 1.04, sm], 0.012, M.steel);
    },
    shower(u0, s0, s1) {
      t.floor(u0, s0, s1, M.wet, SOLE + 0.012);
      const sm = (s0 + s1) / 2, um = u0 + 0.35;
      H.rod([um, ceilY(sm) - 0.1, sm], [um, ceilY(sm) - 0.085, sm], 0.11, M.steel, { seg: 18 });
      H.rod([um, ceilY(sm) - 0.085, sm], [um, ceilY(sm), sm], 0.012, M.steel);
    },
  };
  return t;
}

/** Steps from an aft cabin up to the aft deck, under the smoked L-shaped hatch. */
function aftEntrance(K, M, T, s1) {
  const H = T.H, sd = H.sd, rise = (Y.sole - SOLE) / 5;
  for (let i = 0; i < 4; i++) {
    H.box(2.28, 2.82, 2.47, 3.35 - 0.19 * i, SOLE + rise * i, SOLE + rise * (i + 1), M.oak);
    // (shown but not walkable: there is no standing headroom on these steps under the closed hatch)
    H.floor(2.28, 2.82, 3.35 - 0.19 * (i + 1), 3.35 - 0.19 * i, SOLE + rise * (i + 1) + 0.002, M.sole, { walk: false });
  }
  const { u0, u1, s1: sH, sill } = ENTRY, yS = Y.sole + sill, top = ceilY(2.47);
  // aft bulkhead in two leaves and a sill, so that the companionway is open right up through the deck
  H.sheet(2.47, [[2.26, SOLE], [2.26, BED], [2.08, BED], [2.08, top], [u0, top], [u0, yS], [u1, yS], [u1, SOLE]], M.oak2);
  T.bulk(2.47, [[u1, SOLE], [u1, top]], M.oak2);
  T.floor(2.26, 2.47, s1);
  K.band([2.47, 3.0, sH].map((s) => [sd * 2.08, ceilY(s), s]), [2.47, 3.0, sH].map((s) => [sd * u0, ceilY(s), s]), M.liner, { face: [0, -1, 0] });
  T.ceil(u1, 2.47, sH);
  T.ceil(2.08, sH, s1);
  // white trunk between the deckhead and the deck
  for (const [u, dir] of [[u0, 1], [u1, -1]]) {
    K.band([2.45, 3.0, sH].map((s) => [sd * u, ceilY(s), s]), [2.45, 3.0, sH].map((s) => [sd * u, sheer(s), s]), M.liner, { face: [sd * dir, 0, 0] });
  }
  H.wallS(sH, u0, u1, ceilY(sH), sheer(sH), -1, M.liner);
  T.wall(2.26, 2.47, s1, SOLE, BED, 1, M.oak);
}

/** Forward guest cabin: berth on the bridgedeck, standing room in the hull, head in the forepeak. */
function fwdCabin(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, yP = 1.0;
  T.floor(2.3, 9.6, 11.8);
  T.ceil(0.85, 9.8, 11.8); T.ceil(2.3, 9.6, 9.8);
  T.wall(2.3, 9.6, 9.8, SOLE, null, 1, M.oak);
  H.wallS(9.8, 0.85, 2.3, yP, ceilY(9.8), 1, M.oak);
  T.wall(2.3, 9.8, 11.8, SOLE, yP, 1, M.oak);
  T.wall(0.85, 9.8, 11.8, yP, null, 1, M.liner);
  H.wallS(11.8, 0.85, 2.3, yP, ceilY(11.8), -1, M.oak);
  H.floor(0.85, 2.3, 9.8, 11.8, yP, M.oak, { walk: false });
  T.berth(0.85, 2.85, 9.95, 11.5, yP, 2.3, M.pillowTeal);
  H.box(0.85, 2.3, 9.8, 9.95, yP, yP + 0.22, M.oak); H.box(0.85, 2.3, 11.5, 11.8, yP, yP + 0.22, M.oak);
  H.box(2.82, 3.14, 10.45, 11.0, SOLE, SOLE + 0.42, M.oak, { walk: true });        // step up to the berth
  H.box(3.02, T.out(9.63, 10.1, SOLE), 9.63, 10.1, SOLE, 1.95, M.oak);              // hanging locker
  H.box(3.28, T.out(10.1, 11.75, 0.8), 10.1, 11.75, 0.78, 0.82, M.oak);             // shelf under the hull window
  T.bulk(11.8, [[2.3, SOLE], [2.3, ceilY(11.8)]], M.oak2, [[2.5, 2.95, 1.86]]);
  T.lamp(2.7, 10.6); T.lamp(1.6, 10.7);

  // forepeak head
  const uIn = (s) => 2.45 + (0.15 * (s - 11.8)) / 1.25;
  T.floor(uIn, 11.8, 13.05, M.wet);
  T.ceil(uIn, 11.8, 13.05);
  const ss = range(11.8, 13.05, 0.4);
  K.band(ss.map((s) => [sd * uIn(s), SOLE, s]), ss.map((s) => [sd * uIn(s), ceilY(s), s]), M.wet, { face: [sd, 0, 0] });
  T.bulk(13.05, [[2.6, SOLE], [2.6, ceilY(13.05)]], M.liner2);
  T.toilet(2.95, 11.95, false);
  H.box(2.47, 2.74, 12.0, 12.4, SOLE + 0.72, SOLE + 0.8, M.counter); H.box(2.5, 2.72, 12.02, 12.38, SOLE, SOLE + 0.72, M.oak);
  H.rbox(2.5, 2.72, 12.08, 12.32, SOLE + 0.8, SOLE + 0.88, M.ceramic, 0.03);
  T.shower(2.62, 12.5, 13.02);
  T.bulk(12.5, [[2.56, SOLE + 0.02], [2.56, 1.85]], M.showerGlass, [[2.6, 3.05, 1.8]]);
  T.lamp(2.9, 12.3);
}

/** Owner's hull (Full Maestro): the whole hull is one suite. */
function ownerHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H;

  // --- sleeping cabin aft, s 2.47..5.85 (under the cockpit seating)
  aftEntrance(K, M, T, 5.85);
  // berth head in an alcove beneath the cockpit settee, under a white soffit
  H.floor(1.45, 2.26, 3.4, 5.85, BED, M.oak, { walk: false });
  H.ceil(1.45, 2.08, 3.4, 5.85, 1.48, M.liner);
  H.wallU(1.45, 3.4, 5.85, BED, 1.48, 1, M.liner);
  T.wall(2.08, 3.4, 5.85, 1.48, null, 1, M.liner);
  for (const [s, dir] of [[3.4, 1], [5.85, -1]]) {
    H.wallS(s, 1.45, 2.08, BED, 1.48, dir, M.oak);
    H.wallS(s, 2.08, 2.26, BED, ceilY(s), dir, M.oak);
  }
  T.wall(2.26, 2.47, 3.4, BED, null, 1, M.oak);
  T.berth(1.45, 3.35, 3.8, 5.4, BED, 2.26);
  H.box(1.45, 2.26, 3.4, 3.8, BED, BED + 0.24, M.oak); H.box(1.45, 2.26, 5.4, 5.85, BED, BED + 0.24, M.oak);
  // aft: drawers with the television above, beside the steps up to the cockpit
  H.box(2.95, T.out(2.5, 3.1, SOLE), 2.5, 3.1, SOLE, SOLE + 0.85, M.oak);
  H.quad([[3.0, 1.05, 2.49], [3.62, 1.05, 2.49], [3.62, 1.48, 2.49], [3.0, 1.48, 2.49]], M.appliance, { face: [0, 0, -1] });
  T.lamp(2.8, 3.1); T.lamp(2.8, 4.6); T.lamp(3.3, 5.5);

  // --- lounge and dressing room amidships, s 5.85..9.5 (under the galley): sofa and desk outboard, wardrobes inboard
  T.floor(2.3, 5.85, 9.5);
  T.ceil(2.7, 5.85, 9.5);
  for (const [a, b] of [[5.85, 8.0], [8.64, 9.5]]) {
    T.wall(2.3, a, b, SOLE, LOW, 1, M.oak);            // wardrobe fronts
    H.ceil(2.3, 2.7, a, b, LOW, M.liner);
    T.wall(2.7, a, b, LOW, null, 1, M.liner);
  }
  H.wallS(5.85, 2.26, 2.3, SOLE, ceilY(5.85), -1, M.oak);
  H.wallS(5.85, 2.3, 2.7, LOW, ceilY(5.85), -1, M.liner);
  H.box(3.12, T.out(5.95, 7.3, SOLE), 5.95, 7.3, SOLE, SOLE + 0.36, M.oak);                       // sofa under the hull window
  H.rbox(3.12, T.out(5.95, 7.3, 0.45), 5.97, 7.28, SOLE + 0.36, SOLE + 0.5, M.fabricDark, 0.05);
  H.rbox(T.out(5.95, 7.3, 0.55) - 0.15, T.out(5.95, 7.3, 0.55), 5.97, 7.28, SOLE + 0.46, SOLE + 0.92, M.fabricDark, 0.05);
  H.box(3.22, T.out(7.6, 8.72, 0.77), 7.6, 8.72, SOLE + 0.72, SOLE + 0.76, M.oak);                // desk along the hull side
  H.box(3.3, T.out(8.25, 8.72, SOLE), 8.25, 8.72, SOLE, SOLE + 0.72, M.oak);
  H.box(3.3, T.out(7.6, 7.64, SOLE), 7.6, 7.64, SOLE, SOLE + 0.72, M.oak);
  H.rbox(2.98, 3.3, 7.78, 8.12, SOLE, SOLE + 0.44, M.fabricDark, 0.05);                            // stool
  H.box(3.2, T.out(8.76, 9.46, SOLE), 8.76, 9.46, SOLE, 1.95, M.oak);                              // hanging locker
  T.bulk(9.5, [[2.3, SOLE], [2.3, LOW], [2.7, LOW], [2.7, ceilY(9.5)]], M.oak2, [[2.36, 2.86, 1.88]]);
  T.lamp(2.9, 6.6); T.lamp(2.9, 8.2); T.lamp(3.3, 9.0);

  // --- bathroom forward, s 9.5..11.8: vanity along the inboard side, walk-in shower outboard
  const yC = 0.92;                                                  // vanity top (it runs over the bridgedeck)
  T.floor(2.3, 9.5, 11.8);
  T.ceil(1.35, 9.7, 11.8); T.ceil(2.3, 9.5, 9.7);
  H.wallS(9.5, 2.3, 2.7, LOW, ceilY(9.5), 1, M.liner);
  T.wall(2.3, 9.5, 9.7, SOLE, null, 1, M.liner);
  T.wall(2.3, 9.7, 11.8, SOLE, yC - 0.04, 1, M.oak);               // cabinet fronts
  H.box(1.75, 2.32, 9.7, 11.8, yC - 0.04, yC, M.counter);
  H.wallU(1.75, 9.7, 11.8, yC, yC + 0.22, 1, M.liner);
  H.floor(1.35, 1.75, 9.7, 11.8, yC + 0.22, M.oak, { walk: false });
  T.wall(1.35, 9.7, 11.8, yC + 0.22, null, 1, M.liner);
  H.quad([[1.362, 1.3, 10.05], [1.362, 1.3, 11.25], [1.362, 1.92, 11.25], [1.362, 1.92, 10.05]], M.mirror, { face: [1, 0, 0] });
  H.wallS(9.7, 1.35, 2.3, yC, ceilY(9.7), 1, M.liner);
  H.wallS(11.8, 1.35, 2.3, yC, ceilY(11.8), -1, M.liner);
  H.rbox(1.85, 2.2, 10.35, 10.95, yC, yC + 0.1, M.ceramic, 0.03);
  H.rod([1.8, yC, 10.65], [1.8, yC + 0.24, 10.65], 0.012, M.steel);
  H.rod([1.8, yC + 0.24, 10.65], [1.95, yC + 0.22, 10.65], 0.012, M.steel);
  T.shower(2.95, 9.55, 10.8);
  H.quad([[2.95, SOLE, 9.55], [2.95, SOLE, 10.2], [2.95, 1.9, 10.2], [2.95, 1.9, 9.55]], M.showerGlass);
  T.bulk(10.8, [[2.95, SOLE + 0.02], [2.95, 1.9]], M.showerGlass);
  H.box(3.28, T.out(10.9, 11.75, 0.8), 10.9, 11.75, 0.78, 0.82, M.oak);
  T.bulk(11.8, [[2.3, SOLE], [2.3, ceilY(11.8)]], M.liner2, [[2.5, 2.95, 1.86]]);
  T.lamp(2.7, 10.3); T.lamp(2.7, 11.3); T.lamp(1.9, 10.7);

  // --- separate WC in the forepeak, s 11.8..12.75
  const uIn = (s) => 2.45 + (0.13 * (s - 11.8)) / 0.95;
  T.floor(uIn, 11.8, 12.75);
  T.ceil(uIn, 11.8, 12.75);
  const ss = range(11.8, 12.75, 0.32);
  K.band(ss.map((s) => [sd * uIn(s), SOLE, s]), ss.map((s) => [sd * uIn(s), ceilY(s), s]), M.liner, { face: [sd, 0, 0] });
  T.bulk(12.75, [[2.58, SOLE], [2.58, ceilY(12.75)]], M.liner2);
  T.toilet(2.72, 12.14, true);
  T.lamp(2.9, 12.25);
}

/** Three-cabin hull: aft cabin from the cockpit, mid cabin and forward cabin from the saloon stairs. */
function threeCabinHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H;

  // --- aft cabin, s 2.47..5.82
  aftEntrance(K, M, T, 5.82);
  H.floor(1.45, 2.26, 4.3, 5.82, BED, M.oak, { walk: false });
  H.ceil(1.45, 2.08, 4.3, 5.82, 1.48, M.liner);
  H.wallU(1.45, 4.3, 5.82, BED, 1.48, 1, M.liner);
  T.wall(2.08, 4.3, 5.82, 1.48, null, 1, M.liner);
  H.wallS(4.3, 1.45, 2.08, BED, 1.48, 1, M.oak); H.wallS(4.3, 2.08, 2.26, BED, ceilY(4.3), 1, M.oak);
  T.wall(2.26, 2.47, 4.3, BED, null, 1, M.oak);
  T.berth(1.45, 3.3, 4.32, 5.78, BED, 2.26, M.pillowOchre);
  H.box(3.3, T.out(4.55, 5.8, 0.8), 4.55, 5.8, 0.78, 0.82, M.oak);
  // head outboard
  T.partition(2.85, 2.47, 3.3, SOLE, null, M.oak, M.wet);
  T.partition(2.85, 3.3, 3.85, 1.9, null, M.oak, M.wet);
  T.partition(2.85, 3.85, 4.5, SOLE, null, M.oak, M.wet);
  T.floor(2.87, 2.47, 4.5, M.wet, SOLE + 0.006);
  T.bulk(4.5, [[2.85, SOLE], [2.85, ceilY(4.5)]], M.oak2);
  T.toilet(2.98, 2.62, false);
  T.vanity(3.38, 3.2, 3.75);
  T.shower(2.9, 3.9, 4.47);
  T.bulk(3.86, [[2.87, SOLE + 0.01], [2.87, 1.9]], M.showerGlass, [[2.92, 3.4, 1.85]]);
  T.bulk(5.82, [[2.26, SOLE], [2.26, BED], [1.45, BED], [1.45, 1.48], [2.08, 1.48], [2.08, ceilY(5.82)]], M.oak2);
  T.lamp(2.55, 3.8); T.lamp(2.7, 5.0); T.lamp(3.3, 3.4);

  // --- mid cabin, s 5.82..7.95 (berth head in an alcove under the saloon sofa)
  const yA = 1.42;
  T.floor(2.3, 5.82, 9.6);
  T.ceil(2.7, 5.82, 9.6);
  H.floor(1.5, 2.3, 5.83, 7.95, BED, M.oak, { walk: false });
  T.wall(2.3, 5.83, 7.95, SOLE, BED, 1, M.oak);
  H.wallU(1.5, 5.83, 7.95, BED, yA, 1, M.liner);
  H.ceil(1.5, 2.15, 5.83, 7.95, yA, M.liner);
  H.wallU(2.15, 5.83, 7.95, yA, LOW, 1, M.liner);
  H.ceil(2.15, 2.7, 5.83, 7.95, LOW, M.liner);
  T.wall(2.7, 5.83, 7.95, LOW, null, 1, M.liner);
  const prof = (s) => [[2.3, SOLE], [2.3, BED], [1.5, BED], [1.5, yA], [2.15, yA], [2.15, LOW], [2.7, LOW], [2.7, ceilY(s)]];
  T.bulk(5.84, prof(5.84), M.oak2);
  T.bulk(7.95, prof(7.95), M.oak2, [[2.36, 2.84, 1.88]]);
  T.berth(1.5, 3.42, 5.9, 7.4, BED, 2.3, M.pillowPeach);
  H.box(1.5, 2.3, 7.4, 7.93, BED, BED + 0.24, M.oak);
  H.box(3.42, T.out(5.9, 7.4, 0.8), 5.9, 7.4, 0.78, 0.82, M.oak);
  T.lamp(2.9, 6.6); T.lamp(2.9, 7.65);

  // --- landing at the foot of the saloon stairs, with the mid cabin's head outboard
  for (const [a, b] of [[7.95, 8.7], [9.38, 9.6]]) {
    T.wall(2.3, a, b, SOLE, LOW, 1, M.oak);
    H.ceil(2.3, 2.7, a, b, LOW, M.liner);
    T.wall(2.7, a, b, LOW, null, 1, M.liner);
  }
  T.partition(2.85, 7.95, 8.15, SOLE, null, M.oak, M.wet);
  T.partition(2.85, 8.15, 8.65, 1.9, null, M.oak, M.wet);
  T.partition(2.85, 8.65, 9.6, SOLE, null, M.oak, M.wet);
  T.floor(2.87, 7.96, 9.6, M.wet, SOLE + 0.006);
  T.toilet(2.98, 8.02, false);
  T.vanity(3.38, 8.25, 8.8);
  T.shower(2.9, 8.95, 9.57);
  T.bulk(8.9, [[2.87, SOLE + 0.01], [2.87, 1.9]], M.showerGlass, [[2.92, 3.4, 1.85]]);
  T.bulk(9.6, [[2.3, SOLE], [2.3, LOW], [2.7, LOW], [2.7, ceilY(9.6)]], M.oak2, [[2.4, 2.83, 1.88]]);
  T.lamp(2.78, 8.3); T.lamp(3.3, 8.5); T.lamp(3.3, 9.25);

  fwdCabin(K, M, sd);
}
