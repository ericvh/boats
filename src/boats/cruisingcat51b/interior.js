// Saloon, galley and hull accommodation - owner's version (4 cabins, 3 heads), measured from the builder's saloon and cabin plans:
//   starboard hull: all owner's suite - berth aft, desk and lockers, the stairs, a chaise and dressing room amidships, then
//                   the toilet, two basins and a shower the full width of the hull forward
//   port hull:      aft cabin with its own head, the stairs, mid cabin under the saloon sofa and forward cabin, sharing a head
//   saloon:         galley aft either side of the door (sink and cooker to port, fridges to starboard), a U of sofas round
//                   the table to port forward, a long sideboard with the instruments to starboard
// Heights are not on the plans: they are fitted between the measured decks (NOTES.md). The hull rooms' fittings are the
// Cruising cat 51's; u is the distance from the boat centreline (|t|), so one description serves either side.
//
// The hull rooms reach in under the saloon and cockpit furniture: the aft berths below the cockpit settees, the mid
// cabin's below the saloon sofa, the lockers below the galley.

import { lerp } from '../../kit.js';
import { Y, sheer, tLin } from './lines.js';
import { range, AFT } from './hull.js';
import { GLASS, sill } from './exterior.js';
import { pillow } from '../cruisingcat51/soft.js';
import { fronts, oven, burner, mixer, roundLight, slab, rr, lathe, disc, tube, readingLamp, cushion } from '../cruisingcat51/fittings.js';

const SOLE = Y.hullSole;
const BED = Y.bed;             // berth platform height in the hulls
const SOFFIT = 1.26;           // over the inboard side of the aft berths, under the cockpit settees
const PSTAIR = [7.13, 7.73], SSTAIR = [6.87, 7.5];   // the stairs down, port and starboard
const ceilY = (s) => sheer(s) - 0.12;

export function buildInterior(K, M) {
  saloon(K, M);
  ownerHull(K, M, 1);
  threeCabinHull(K, M, -1);
}

// ------------------------------------------------------------------ saloon

function saloon(K, M) {
  const y = Y.sole, top = y + 0.9, shelf = Y.sill - 0.05;
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.fabricDark) => K.rbox(t0, t1, s0, s1, y0, y1, mat, 0.05);
  const P = K.side(-1), S = K.side(1), ft = y + 0.08, fb = top - 0.05, seat = y + 0.3, sh = seat + 0.14, back = sh + 0.36;

  // sole, cut round the two stairs; and the boards that close the space under the furniture forward
  K.prism([[-1.66, 5.63], [1.62, 5.63], [1.62, 6.86], [1.42, 6.86], [1.42, 7.51], [1.8, 7.51], [1.8, 9.78], [-1.11, 9.78], [-1.11, 7.74], [-1.46, 7.74], [-1.46, 7.12], [-1.66, 7.12]], y - 0.06, y, M.sole, { walk: true });
  const plan = GLASS.filter(([, s]) => s > 8).map(([t, s]) => [Math.max(0, t - 0.06), Math.min(s, 10.08)]);
  const ends = [...plan.map(([t, s]) => [-t, s]), ...plan.slice(0, -1).reverse()];
  K.prism([[-2.72, 7.76], ...ends, [2.72, 7.53], [1.79, 7.53], [1.79, 9.74], [-1.84, 9.74], [-1.84, 7.76]], shelf, Y.sill - 0.01, M.oak);      // deep oak shelf behind the sofa and the sideboard, up to the glass
  for (const H of [P, S]) {
    H.wallU(2.73, 5.7, 7.8, ceilY(7.5) - 0.02, Y.sill, -1, M.liner);
    H.quad([[2.73, Y.sill, 6.3], [2.73, Y.sill, 7.32], [2.73, sill(6.72), 6.72], [2.73, sill(6.3), 6.3]], M.liner, { face: [-1, 0, 0] });       // where the glass sweeps up
    H.wallS(9.76, 1.75, 2.3, y, shelf, -1, M.oak);
    // corner by the door: the moulding round the outside stairs comes in here, cased in oak, with an open niche in its face
    // (faces only: the stairs are behind them)
    H.wallU(2.08, 5.63, 6.32, top + 0.44, Y.ceil, -1, M.oak); H.wallS(6.32, 2.08, 2.75, top + 0.44, Y.ceil, 1, M.oak); H.ceil(2.08, 2.75, 5.63, 6.32, top + 0.44, M.oak);
    H.wallU(2.1, 5.63, 6.3, top, top + 0.44, -1, M.appliance); H.wallS(6.3, 2.1, 2.75, top, top + 0.44, 1, M.appliance);
    H.box(1.98, 2.1, 5.7, 6.28, top + 0.2, top + 0.22, M.oak);
    fronts(K, M, 't', H.sd * 2.08, -H.sd, [[5.66, 6.3, top + 0.46, Y.ceil - 0.06, M.oak, 'slotB']]);
    for (const [s, m, h] of [[5.8, M.glassDark, 0.24], [5.9, M.terracotta, 0.14], [6.02, M.ceramic, 0.12], [6.14, M.wicker, 0.15]]) K.rod([H.sd * 2.03, top + 0.22, s], [H.sd * 2.03, top + 0.22 + h * 0.7, s], 0.034, m, { seg: 10 });
  }
  K.box(-1.2, 1.2, 5.66, 5.72, Y.ceil - 0.12, Y.ceil, M.oak);                     // pelmet over the door

  // --- galley, port: sink on the after counter, four-burner hob over the oven on the side, cupboards above
  slab(K, [[-2.73, 5.66], [-0.42, 5.66], [-0.42, 6.26], [-1.6, 6.26], [-1.6, 7.13], [-2.73, 7.13]], top - 0.04, top, M.taupe, 0.01);
  K.faces(-1.62, -0.44, 5.66, 6.24, y, top - 0.04, M.gap, ['fwd']); K.box(-0.46, -0.43, 5.66, 6.25, y, top - 0.04, M.oak);
  fronts(K, M, 's', 6.24, 1, [[-1.6, -1.02, ft, fb, M.oak, 'slot'], [-1.0, -0.47, ft, y + 0.3, M.oak, 'slot'], [-1.0, -0.47, y + 0.31, y + 0.57, M.oak, 'slot'], [-1.0, -0.47, y + 0.58, fb, M.oak, 'slot']]);
  for (let i = 0; i < 5; i++) K.box(-1.62, -1.6, 6.27, 6.4, y + 0.1 + i * 0.15, y + 0.2 + i * 0.15, M.gap);                    // bottle rack
  oven(K, M, -1.62, 1, 6.42, 7.08, y + 0.2, fb); K.box(-1.64, -1.61, 6.26, 7.13, y, y + 0.19, M.oak);
  P.wallS(7.125, 1.46, 2.3, y - 0.05, top - 0.04, 1, M.oak); P.wallU(1.625, 6.25, 7.13, y, top - 0.04, -1, M.oak);
  K.box(-2.16, -1.66, 6.44, 7.04, top, top + 0.006, M.steel);
  for (const t of [-2.03, -1.79]) for (const s of [6.6, 6.88]) burner(K, M, [t, top + 0.006, s], 0.075);
  K.box(-1.24, -0.76, 5.8, 6.16, top, top + 0.004, M.steel); K.box(-1.2, -0.8, 5.84, 6.12, top + 0.004, top + 0.006, M.appliance);
  mixer(K, M, [-1.02, top + 0.004, 5.76], [0, 1], 0.26, 0.2);
  K.box(-2.7, -2.42, 6.34, 7.1, 2.52, Y.ceil, M.oak); fronts(K, M, 't', -2.42, 1, [[6.36, 7.08, 2.54, Y.ceil - 0.04, M.oak, 'slotB']]);
  // ... starboard: fridge and freezer behind dark steel doors
  slab(K, [[0.6, 5.66], [2.73, 5.66], [2.73, 6.87], [1.56, 6.87], [1.56, 6.26], [0.6, 6.26]], top - 0.04, top, M.taupe, 0.01);
  K.faces(0.62, 1.58, 5.66, 6.24, y, top - 0.04, M.gap, ['fwd']); K.box(0.61, 0.64, 5.66, 6.25, y, top - 0.04, M.oak);
  fronts(K, M, 's', 6.24, 1, [[0.66, 1.1, ft, y + 0.45, M.fridge, 'slot'], [0.66, 1.1, y + 0.46, fb, M.fridge, 'slot'], [1.12, 1.56, ft, y + 0.45, M.fridge, 'slot'], [1.12, 1.56, y + 0.46, fb, M.fridge, 'slot']]);
  fronts(K, M, 't', 1.58, -1, [[6.28, 6.84, ft, y + 0.45, M.fridge, 'slot'], [6.28, 6.84, y + 0.46, fb, M.fridge, 'slot']]); S.wallU(1.585, 6.25, 6.87, y, top - 0.04, -1, M.oak);
  S.wallS(6.865, 1.42, 2.3, y - 0.05, top - 0.04, 1, M.oak);
  K.rbox(1.7, 2.0, 6.42, 6.7, top, top + 0.32, M.black, 0.03);                 // coffee machine

  // --- the sofas, port forward: a leg along the side, a long one across the front, and one facing forward, over the wine locker
  K.faces(-1.84, -1.1, 7.75, 9.72, y, seat, M.oak, ['+t', 'top']); K.box(-1.1, 1.11, 9.08, 9.74, y, seat, M.oak);
  P.wallS(7.75, 1.1, 2.3, y, seat, -1, M.oak); P.wallS(7.75, 1.72, 2.3, seat, shelf, -1, M.oak); P.wallU(1.835, 7.75, 9.76, seat, shelf, -1, M.oak); K.quad([[-1.84, y, 9.75], [1.79, y, 9.75], [1.79, shelf, 9.75], [-1.84, shelf, 9.75]], M.oak, { face: [0, 0, 1] });
  for (const [a, b] of [[7.76, 8.4], [8.41, 9.06]]) { cush(-1.7, -1.08, a, b, seat, sh); cush(-1.84, -1.68, a, b, sh - 0.04, back); }
  cush(-1.84, -1.08, 9.07, 9.72, seat, sh);
  for (let i = 0; i < 3; i++) { const a = -1.08 + i * 0.73; cush(a, a + 0.72, 9.07, 9.62, seat, sh); cush(a, a + 0.72, 9.58, 9.74, sh - 0.04, back); }
  cush(-1.7, -1.1, 9.58, 9.74, sh - 0.04, back);
  slab(K, rr(-1.0, 0.36, 7.86, 8.96, 0.05, 3), y + 0.55, y + 0.59, M.oak, 0.008);
  lathe(K, [-0.32, y, 8.41], [[0.26, 0], [0.26, 0.012], [0.06, 0.03], [0.05, 0.53], [0.14, 0.55], [0, 0.55]], M.steel, 18);
  K.box(-0.78, 0.4, 7.12, 7.7, y, seat, M.oak); K.box(-0.7, -0.14, 7.108, 7.13, y + 0.05, seat - 0.04, M.gap); fronts(K, M, 's', 7.12, -1, [[-0.12, 0.38, y + 0.04, seat - 0.02, M.oak, 'slot']]);
  for (let i = 0; i < 4; i++) K.rod([-0.62 + i * 0.13, y + 0.14, 7.115], [-0.62 + i * 0.13, y + 0.14, 7.35], 0.036, M.glassDark, { seg: 10 });
  cush(-0.78, 0.4, 7.2, 7.72, seat, sh); cush(-0.78, 0.4, 7.09, 7.25, sh - 0.04, back); K.rod([-0.8, back + 0.02, 7.14], [0.42, back + 0.02, 7.14], 0.014, M.leather);
  K.rbox(0.44, 0.9, 8.1, 8.66, y + 0.02, y + 0.43, M.fabricDark, 0.05);        // stool
  pillow(K, M.yellow, -1.5, sh, 8.9, 100); pillow(K, M.coral, -1.0, sh, 9.42, 180, 0.4); pillow(K, M.yellow, 0.75, sh, 9.42, 180, 0.4); pillow(K, M.coral, 0.32, sh, 9.42, 180, 0.38);

  // --- starboard: the long sideboard, its after end a desk under the instruments
  const desk = y + 0.74;
  K.box(1.13, 1.79, 7.53, 9.06, desk - 0.05, desk, M.oak); K.box(1.17, 1.75, 7.9, 8.98, desk, desk + 0.004, M.leather);
  K.faces(1.22, 1.79, 8.35, 9.06, y, desk - 0.05, M.oak, ['-t', 'aft', 'fwd']); K.faces(1.15, 1.79, 7.53, 7.57, y, desk - 0.05, M.oak, ['-t', 'aft', 'fwd']);
  fronts(K, M, 't', 1.22, -1, [[8.37, 9.04, y + 0.05, y + 0.36, M.oak, 'slot'], [8.37, 9.04, y + 0.38, desk - 0.07, M.oak, 'slot']]);
  S.wallS(7.515, 1.42, 2.3, y - 0.05, shelf, -1, M.oak); S.wallU(1.79, 7.52, 9.76, y, shelf, -1, M.oak);
  const face = [-1, 0.35, 0], q = (a, b, v0, v1) => { const at = (s, v) => [lerp(1.8, 1.96, v), lerp(Y.sill, Y.sill + 0.34, v), s]; return [at(b, v0), at(a, v0), at(a, v1), at(b, v1)]; };
  K.quad(q(7.56, 8.32, 0, 1), M.appliance, { face }); K.quad([[1.96, Y.sill + 0.34, 7.56], [1.96, Y.sill + 0.34, 8.32], [2.2, Y.sill, 8.32], [2.2, Y.sill, 7.56]], M.oak, { face: [1, 0.6, 0] });
  for (const s of [7.56, 8.32]) K.quad([[1.8, Y.sill, s], [1.96, Y.sill + 0.34, s], [2.2, Y.sill, s], [2.2, Y.sill, s]], M.oak, { face: [0, 0, s < 8 ? 1 : -1] });
  for (const [k, a, b, v0, v1] of [['chart', 7.86, 8.28, 0.1, 0.92], ['wind', 7.6, 7.82, 0.52, 0.94], ['num', 7.6, 7.82, 0.06, 0.46]]) K.screen(k, q(a, b, v0, v1).map(([t, h, s]) => [t - 0.006, h + 0.002, s]), face);

  // ceiling: a lowered oak-edged border along the sides, two long slots with lamps in them, and downlights
  K.prism([[-2.7, 6.3], ...GLASS.filter(([, s]) => s > 8).map(([t, s]) => [-Math.max(0, t - 0.02), s - 0.02]), ...GLASS.filter(([, s]) => s > 8).slice(0, -1).reverse().map(([t, s]) => [t - 0.02, s - 0.02]), [2.7, 6.3], [2.07, 6.3], [2.07, 5.64], [-2.07, 5.64], [-2.07, 6.3]], Y.ceil, Y.ceil + 0.01, M.liner);
  for (const H of [P, S]) { H.box(2.05, 2.76, 6.32, 8.6, Y.ceil - 0.1, Y.ceil, M.liner); H.box(2.02, 2.05, 6.32, 8.6, Y.ceil - 0.11, Y.ceil, M.oak); H.box(2.0, 2.02, 6.4, 8.5, Y.ceil - 0.06, Y.ceil - 0.03, M.lamp); }
  for (const [a, b] of [[[-1.25, 6.5], [-0.75, 8.9]], [[1.05, 6.5], [0.55, 8.9]]]) {
    K.prism([[a[0] - 0.09, a[1]], [a[0] + 0.09, a[1]], [b[0] + 0.09, b[1]], [b[0] - 0.09, b[1]]], Y.ceil - 0.012, Y.ceil, M.oak);
    for (const f of [0.12, 0.37, 0.62, 0.87]) roundLight(K, M, lerp(a[0], b[0], f), lerp(a[1], b[1], f), Y.ceil - 0.012, 0.03);
  }
  for (const [t, s] of [[0, 6.0], [-0.1, 7.6], [1.6, 8.0], [-1.6, 9.2], [0.2, 9.4]]) roundLight(K, M, t, s, Y.ceil, 0.035);
  for (const t of [-2.0, 2.0]) K.rod([t, Y.sill, 9.6], [t, Y.ceil, 9.6], 0.045, M.gloss, { seg: 14 });   // white posts in the front corners

  companion(K, M, -1, 1.46, ...PSTAIR);
  companion(K, M, 1, 1.42, ...SSTAIR);
}

/** Steps from the saloon down into a hull, descending outboard. */
function companion(K, M, sd, u, s0, s1) {
  const H = K.side(sd), rise = (Y.sole - SOLE) / 5, d = 0.235;
  for (let i = 0; i < 4; i++) {
    const u0 = u + d * i, yT = Y.sole - rise * (i + 1);
    H.floor(u0, u0 + d, s0, s1, yT, M.sole);
    H.wallU(u0, s0, s1, yT, yT + rise, 1, M.oak);
    H.box(u0 + d - 0.012, u0 + d + 0.004, s0, s1, yT - 0.02, yT + 0.003, M.steel);
  }
  H.wallU(u + 4 * d, s0, s1, SOLE, SOLE + rise, 1, M.oak);
  const out = u + 4 * d, cheek = [[u - 0.02, 0.8], [out, SOLE], [out, Y.sole - 0.02], [u - 0.02, Y.sole - 0.02]];
  H.sheet(s0, cheek, M.oak2); H.sheet(s1, cheek, M.oak2);
  tube(K, [[u + 0.05, Y.sole + 0.5, s1 - 0.03], [u + 0.9, Y.sole - 0.3, s1 - 0.03]].map(([a, h, s]) => [sd * a, h, s]), 0.014, M.steel);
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
    ceil(uIn, s0, s1, mat = M.liner) {
      const ss = range(s0, s1, 0.4), u = typeof uIn === 'function' ? uIn : () => uIn;
      K.band(ss.map((s) => [sd * u(s), ceilY(s), s]), ss.map((s) => [sd * (tLin(s, ceilY(s)) + 0.03), ceilY(s), s]), mat, { face: [0, -1, 0] });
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
    lamp(u, s) { roundLight(K, M, sd * u, s, ceilY(s) - 0.004, 0.04); },
    /**
     * Fore-and-aft double berth on its platform at height yP, plan outline [[u, s], ...] of its mattress given as inner and
     * outer edges at the head and at the foot. The head is at sH, its foot at sF. Grey headboard panels, white linen, a
     * throw over the foot, a reading lamp either side.
     */
    berth([a0, b0], sH, [a1, b1], sF, yP, accent, cover = M.throw, hb = 0.4) {
      const f = Math.sign(sF - sH), L = Math.abs(sF - sH), at = (k, e = 0) => [a0 + (a1 - a0) * k + e, b0 + (b1 - b0) * k - e], s = (k) => sH + f * L * k;
      const plan = (p, q, e) => { const A = at(p, e), B = at(q, e); return [[A[0], s(p)], [A[1], s(p)], [B[1], s(q) - f * 0.12], [B[1] - 0.12, s(q)], [B[0] + 0.12, s(q)], [B[0], s(q) - f * 0.12]].map(([u, z]) => [sd * u, z]); };
      slab(K, plan(0.02, 1, 0.01), yP, yP + 0.19, M.linen, 0.045);
      slab(K, plan(0.62, 0.995, 0), yP + 0.18, yP + 0.212, cover, 0.014);
      const w = (b0 - a0) / 2, y0 = yP + 0.19, lo = (p, q) => [s(p), s(q)].sort((x, y) => x - y);
      for (const k of [0, 1]) {
        H.rbox(a0 + 0.08 + k * w, a0 + w - 0.08 + k * w, ...lo(0.05, 0.24), y0 - 0.01, y0 + 0.14, M.linen, 0.07);
        H.rbox(a0 + 0.02 + k * w, a0 + w - 0.02 + k * w, ...lo(-0.01, 0.025), y0 - 0.04, y0 + hb, M.fabricDark, 0.025);
        readingLamp(K, M, [sd * (a0 + 0.05 + k * (2 * w - 0.1)), y0 + hb - 0.04, s(0.03)], [0, f], 0.15);
      }
      if (accent) H.rbox((a0 + b0) / 2 - 0.27, (a0 + b0) / 2 + 0.27, ...lo(0.25, 0.34), y0 - 0.01, y0 + 0.17, accent, 0.07);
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
    /** Washbasin unit against the hull side: oak doors, moulded top with the basin let in, mixer tap. */
    vanity(u0, s0, s1) {
      const o = t.out(s0, s1, SOLE), sm = (s0 + s1) / 2;
      H.box(u0 + 0.016, o, s0, s1, SOLE, SOLE + 0.8, M.oak);
      fronts(K, M, 't', sd * (u0 + 0.016), -sd, [[s0 + 0.01, sm, SOLE + 0.08, SOLE + 0.78, M.oak, 'sideA'], [sm, s1 - 0.01, SOLE + 0.08, SOLE + 0.78, M.oak, 'side']]);
      slab(K, rr(...[sd * (u0 - 0.02), sd * (t.out(s0, s1, SOLE + 0.8) + 0.01)].sort((a, b) => a - b), s0, s1, 0.02, 2), SOLE + 0.8, SOLE + 0.84, M.counter, 0.008);
      disc(K, [sd * (u0 + 0.2), SOLE + 0.84, sm], 0.17, 0.002, M.wet, undefined, 18);
      disc(K, [sd * (u0 + 0.2), SOLE + 0.842, sm], 0.02, 0.002, M.steel, undefined, 8);
      mixer(K, M, [sd * (u0 + 0.42), SOLE + 0.84, sm], [-sd, 0], 0.15, 0.15);
    },
    /** Shower: wet floor, rain head under the deckhead, and a mixer with a hand shower on a slide rail on the wall at sw. */
    shower(u0, s0, s1, sw = s1 + 0.03, dir = -1) {
      t.floor(u0, s0, s1, M.wet, SOLE + 0.012);
      const sm = (s0 + s1) / 2, um = u0 + 0.35, f = sw + dir * 0.012, h = (y) => SOLE + y - 0.1;
      H.rod([um, ceilY(sm) - 0.1, sm], [um, ceilY(sm) - 0.085, sm], 0.11, M.steel, { seg: 18 });
      H.rod([um, ceilY(sm) - 0.085, sm], [um, ceilY(sm), sm], 0.012, M.steel);
      H.rod([um, h(1.02), sw], [um, h(1.02), f + dir * 0.05], 0.03, M.steel, { seg: 10 });                 // mixer body and lever
      H.rod([um, h(1.02), f + dir * 0.05], [um + 0.08, h(1.05), f + dir * 0.06], 0.008, M.steel);
      H.rod([um + 0.18, h(0.95), f], [um + 0.18, h(1.8), f], 0.01, M.steel);                              // slide rail and hand shower
      H.rod([um + 0.18, h(1.62), f + dir * 0.03], [um + 0.18, h(1.48), f + dir * 0.07], 0.02, M.steel, { seg: 8 });
      tube(K, [[um, h(1.0), f + dir * 0.04], [um + 0.04, h(0.6), f + dir * 0.08], [um + 0.16, h(0.62), f + dir * 0.09], [um + 0.18, h(1.48), f + dir * 0.07]].map(([u, y, s]) => [sd * u, y, s]), 0.007, M.steel, { bend: 0.12, seg: 5 });
    },
    /** Oak trim inside the hull: a narrow ledge under the hull windows and a rail above them (photographs of the cabins). */
    rails(s0, s1) {
      const ss = range(s0, s1, 0.25), at = (y, d = 0.012) => ss.map((s) => [sd * (tLin(s, y) - d), y, s]);
      K.band(at(0.98), at(1.05), M.oak, { face: [-sd, 0, 0] });
      K.band(at(1.05), at(1.05, 0.08), M.oak, { face: [0, 1, 0] });
      K.band(at(1.05, 0.08), at(1.01, 0.08), M.oak, { face: [-sd, 0, 0] });
      K.band(at(1.54), at(1.59), M.oak, { face: [-sd, 0, 0] });
    },
  };
  return t;
}

/**
 * The aft cabin, the same shape in both hulls: a fore-and-aft berth with its head against the after bulkhead under a window
 * onto the platforms, its inboard side below the cockpit settee; standing room at its foot.
 */
function aftCabin(K, M, sd, end, floor, cover) {
  const T = tools(K, M, sd), H = T.H, s0 = AFT + 0.02, foot = 5.28, uB = 1.72, uIn = 1.99, step = 1.92;
  T.floor(uIn, foot, 5.56, floor); T.floor(2.27, 5.56, end, floor);
  T.ceil(step, s0, end);
  // after bulkhead, with the window over the berth; oak round it
  T.bulk(s0, [[uB, BED], [uB, SOFFIT], [step, SOFFIT], [step, ceilY(s0)]], M.oak2, [[2.2, 3.0, 1.42, 1.06]]);
  for (const [a, b, c, d] of [[2.14, 3.06, 1.0, 1.06], [2.14, 3.06, 1.42, 1.47], [2.14, 2.2, 1.06, 1.42], [3.0, 3.06, 1.06, 1.42]]) H.box(a, b, s0, s0 + 0.025, c, d, M.oak);
  // inboard side: a low alcove under the settee, then the coaming
  H.wallU(uB, s0, foot, BED, SOFFIT, 1, M.liner); H.ceil(uB, step, s0, 5.56, SOFFIT, M.liner);
  T.wall(step, s0, 5.56, SOFFIT, null, 1, M.liner); H.wallU(uB, foot, 5.56, BED, SOFFIT, 1, M.oak);
  H.floor(uB, uIn, foot, 5.56, BED, M.oak, { walk: false }); T.wall(uIn, foot, 5.56, SOLE, BED, 1, M.oak);
  H.wallS(5.56, uB, step, BED, SOFFIT, -1, M.oak); T.wall(step, 5.56, 5.57, SOFFIT, null, 1, M.oak);
  H.wallS(5.56, uIn, 2.27, SOLE, ceilY(5.56), -1, M.oak); H.wallS(5.56, step, uIn, BED, ceilY(5.56), -1, M.oak);
  // berth platform right across the hull, with drawers in its forward face
  const ss = range(s0, foot, 0.4);
  K.band(ss.map((s) => [sd * uB, BED, s]), ss.map((s) => [sd * (tLin(s, BED) + 0.02), BED, s]), M.oak, { face: [0, 1, 0] });
  H.wallS(foot, uIn, tLin(foot, 0) - 0.02, SOLE, BED, 1, M.oak);
  fronts(K, M, 's', foot, 1, [[2.08, 2.68], [2.7, 3.3]].map(([a, b]) => [Math.min(sd * a, sd * b), Math.max(sd * a, sd * b), SOLE + 0.06, BED - 0.05, M.oak, 'slot']));
  T.berth([1.76, 3.36], s0 + 0.05, [1.76, 3.36], foot - 0.02, BED, M.sprigs, cover, 0.36);
  T.rails(s0 + 0.1, 5.2);
  T.lamp(2.6, 3.8); T.lamp(2.6, 5.0); T.lamp(2.6, 6.1);
  // hanging lockers inboard, under the galley
  T.wall(2.27, 5.56, end, SOLE, null, 1, M.oak);
  const n = 3, w = (end - 5.58) / n;
  fronts(K, M, 't', sd * 2.27, sd, [0, 1, 2].map((i) => [5.58 + i * w + 0.01, 5.58 + (i + 1) * w - 0.01, SOLE + 0.05, 1.7, M.oak, i % 2 ? 'sideA' : 'side']));
  return T;
}

/** Owner's hull, one suite: berth aft, desk, the stairs, chaise and dressing room, then toilet, basins and shower forward. */
function ownerHull(K, M, sd) {
  const pale = M.wet, [a0, a1] = SSTAIR, T = aftCabin(K, M, sd, a0, pale, M.bedcover), H = T.H;

  // --- desk along the hull side, abreast of the lockers, with a round stool
  const d = SOLE + 0.74;
  H.box(3.22, T.out(5.62, 7.36, d), 5.3, 7.39, d - 0.05, d, M.oak); H.box(3.26, 3.6, 5.9, 6.7, d, d + 0.004, M.leather);
  H.box(3.26, T.out(5.3, 5.75, SOLE), 5.3, 5.75, SOLE, d - 0.05, M.oak); H.box(3.26, T.out(6.95, 7.39, SOLE), 6.95, 7.39, SOLE, d - 0.05, M.oak);
  fronts(K, M, 't', sd * 3.26, -sd, [0, 1, 2].flatMap((i) => [[5.32, 5.73], [6.97, 7.37]].map(([a, b]) => [a, b, SOLE + 0.05 + i * 0.21, SOLE + 0.25 + i * 0.21, M.oak, 'slot'])));
  lathe(K, [sd * 3.05, SOLE, 6.35], [[0.17, 0], [0.18, 0.02], [0.18, 0.4], [0.16, 0.44], [0, 0.45]], M.fabricDark, 20);

  // --- foot of the stairs, chaise under the long window, dressing room inboard
  T.floor(2.3, a0, 8.98, pale); T.ceil(2.73, a0, a1); T.ceil(2.27, a1, 12.62);
  T.wall(2.73, a0, a1, ceilY(7), null, 1, M.liner);
  H.box(2.95, T.out(7.44, 8.7, SOLE), 7.44, 8.7, SOLE, SOLE + 0.3, M.oak);
  const cu = [sd * 2.92, sd * T.out(7.44, 8.7, SOLE + 0.36)].sort((a, b) => a - b), cb = [sd * 3.5, sd * T.out(7.44, 8.7, SOLE + 0.5)].sort((a, b) => a - b);
  cushion(K, ...cu, 7.44, 8.7, SOLE + 0.3, SOLE + 0.43, M.fabricDark, M.weltDark, 0.04); cushion(K, ...cb, 7.44, 8.7, SOLE + 0.43, SOLE + 0.75, M.fabricDark, M.weltDark, 0.04);
  T.wall(2.29, a1, 7.76, SOLE, null, 1, M.oak); T.wall(2.29, 8.5, 9.0, SOLE, null, 1, M.oak); T.wall(2.29, 7.76, 8.5, 1.68, null, 1, M.oak);
  // the walk-in part: as deep as the floor of the hull goes, its rails and shelves running on in under the sideboard
  const uD = 1.98, low = Y.sole - 0.08;
  H.floor(uD, 2.3, 7.76, 8.98, SOLE, pale); H.ceil(uD, 2.29, 7.76, 8.98, 1.66, M.liner);
  H.wallU(uD, 7.76, 8.98, SOLE, BED, 1, M.oak); H.floor(1.3, uD, 7.76, 8.98, BED, M.oak, { walk: false }); H.wallU(1.3, 7.76, 8.98, BED, low, 1, M.oak); H.ceil(1.3, 1.84, 7.76, 8.98, low, M.liner);
  H.wallU(1.84, 7.76, 8.98, low, 1.66, 1, M.oak);
  for (const [s, f] of [[7.76, 1], [8.98, -1]]) { H.wallS(s, 1.3, 2.29, BED, low, f, M.oak); H.wallS(s, uD, 2.29, SOLE, BED, f, M.oak); H.wallS(s, 1.84, 2.29, low, 1.66, f, M.oak); }
  H.rod([1.92, 1.52, 7.78], [1.92, 1.52, 8.96], 0.012, M.steel);
  [M.linen, M.taupe, M.fabricDark, M.linen2, M.blush, M.linen, M.book1].forEach((m, i) => H.rbox(1.86, 2.1, 7.86 + i * 0.13, 7.92 + i * 0.13, 0.78, 1.47, m, 0.02));
  T.rails(5.2, 12.55);
  T.lamp(2.6, 8.0); T.lamp(2.6, 8.8);
  T.bulk(9.0, [[2.29, SOLE], [2.29, ceilY(9.0)]], M.oak2, [[2.34, 2.84, 1.68]]);

  // --- toilet, outboard behind a partition
  T.floor(2.29, 9.0, 10.26, pale); T.wall(2.29, 9.0, 10.0, SOLE, null, 1, M.liner);
  T.partition(2.9, 9.0, 9.35, SOLE, null, M.oak, M.wet); T.partition(2.9, 9.35, 9.95, 1.68, null, M.oak, M.wet); T.partition(2.9, 9.95, 10.24, SOLE, null, M.oak, M.wet);
  T.bulk(10.24, [[2.9, SOLE], [2.9, ceilY(10.24)]], M.liner2);
  T.toilet(3.08, 9.72, true); T.lamp(3.2, 9.6); T.lamp(2.6, 9.7);

  // --- two basins, one each side, and beyond them a shower the full width of the hull
  const uI = 2.16, yC = SOLE + 0.84;
  T.floor(uI, 10.26, 11.62, pale); H.floor(uI, 2.3, 10.0, 10.26, SOLE, pale);
  H.wallS(10.0, uI, 2.29, SOLE, ceilY(10.0), 1, M.liner); T.wall(uI, 10.0, 11.62, SOLE, yC - 0.04, 1, M.oak);
  T.ceil(1.84, 10.0, 12.62); T.wall(1.84, 10.0, 11.62, yC, null, 1, M.liner); H.floor(1.84, uI, 10.0, 11.62, yC - 0.03, M.taupe, { walk: false });
  H.wallS(10.0, 1.84, uI, yC - 0.05, ceilY(10.0), 1, M.liner);
  fronts(K, M, 't', sd * uI, sd, [0, 1].map((i) => [10.3 + i * 0.65, 10.93 + i * 0.65, SOLE + 0.06, yC - 0.06, M.oak, i ? 'sideA' : 'side']));
  slab(K, rr(...[sd * 1.85, sd * (uI + 0.12)].sort((a, b) => a - b), 10.27, 11.6, 0.02, 2), yC - 0.04, yC, M.taupe, 0.008);
  for (const [u, s, o, tap] of [[2.06, 10.95, 1, 1.89]]) { lathe(K, [sd * u, yC, s], [[0.1, 0], [0.17, 0.09], [0.165, 0.09], [0.1, 0.012], [0, 0.01]], M.ceramic, 20); mixer(K, M, [sd * tap, yC, s], [sd * o, 0], 0.22, 0.12); }
  H.quad([[1.852, yC + 0.16, 10.4], [1.852, yC + 0.16, 11.5], [1.852, 1.62, 11.5], [1.852, 1.62, 10.4]], M.mirror, { face: [1, 0, 0] });
  T.vanity(3.04, 10.35, 11.55);
  T.lamp(2.6, 10.7); T.lamp(2.6, 11.3);
  T.bulk(11.63, [[uI, SOLE], [uI, ceilY(11.63)]], M.showerGlass, [[2.3, 2.85, 1.7]]);
  H.wallS(11.62, 1.84, uI, yC - 0.05, ceilY(11.62), -1, M.liner);
  const uS = 2.23; H.wallS(11.635, uI, uS, SOLE, ceilY(11.6), -1, M.wet); T.wall(uS, 11.64, 12.62, SOLE, null, 1, M.wet); T.shower(uS, 11.64, 12.62, 12.62, -1);
  T.bulk(12.62, [[uS, SOLE], [uS, ceilY(12.62)]], M.liner2);
  H.box(uS + 0.02, 3.2, 12.38, 12.6, SOLE, SOLE + 0.42, M.wet); T.lamp(2.7, 12.1);
}

/** Port hull: aft cabin with its own head; from the foot of the stairs, the mid cabin inboard, a shared head outboard and the forward cabin. */
function threeCabinHull(K, M, sd) {
  const [a0, a1] = PSTAIR, T = aftCabin(K, M, sd, 7.09, M.sole, M.throw), H = T.H, uP = 2.93;

  // --- its head, outboard: toilet, basin, shower
  T.bulk(5.6, [[uP, SOLE], [uP, ceilY(5.6)]], M.oak2);
  T.partition(uP, 5.6, 6.25, SOLE, null, M.oak, M.wet); T.partition(uP, 6.25, 6.8, 1.68, null, M.oak, M.wet); T.partition(uP, 6.8, 7.66, SOLE, null, M.oak, M.wet);
  T.floor(uP + 0.02, 5.6, 7.66, M.wet, SOLE + 0.006);
  T.toilet(3.1, 5.72, false); T.vanity(3.3, 6.3, 6.95); T.shower(uP + 0.02, 7.05, 7.62, 7.64, -1);
  T.bulk(7.02, [[uP + 0.02, SOLE + 0.01], [uP + 0.02, 1.62]], M.showerGlass, [[uP + 0.06, 3.42, 1.58]]);
  T.lamp(3.3, 6.0); T.lamp(3.3, 7.3);
  T.bulk(7.1, [[2.27, SOLE], [2.27, ceilY(7.1)], [uP, ceilY(7.1)], [uP, SOLE]].slice(0, 2), M.oak2, [[2.35, 2.87, 1.68], [uP + 0.02, tLin(7.1, 0.4) - 0.06, 1.7]]);

  // --- foot of the stairs and the passage forward
  T.floor(2.27, 7.09, 9.0); T.ceil(2.73, a0 - 0.04, a1); T.ceil(2.27, a1, 10.26);
  T.wall(2.29, a1, 7.82, SOLE, null, 1, M.oak); T.wall(2.29, 7.82, 9.0, 1.68, null, 1, M.oak); T.wall(2.29, 9.0, 10.26, SOLE, null, 1, M.oak);

  // --- mid cabin: a single-and-a-half berth, waist high under the saloon sofa, its head forward (published: 1.15 m wide)
  const yB = 0.72, uB = 1.14, roof = Y.sole + 0.28, uStep = 1.86, hi = 1.7;
  H.floor(1.99, 2.31, 7.8, 9.0, SOLE, M.sole); T.wall(1.99, 7.8, 9.98, SOLE, yB, 1, M.oak);
  H.floor(uB, 1.99, 7.8, 10.24, yB, M.oak, { walk: false }); H.floor(1.99, 2.29, 9.0, 10.24, yB, M.oak, { walk: false }); H.wallS(9.0, 1.99, 2.29, SOLE, yB, -1, M.oak);
  H.wallU(uB, 7.8, 10.24, yB, roof, 1, M.liner); H.ceil(uB, uStep, 7.8, 9.8, roof, M.liner); H.wallU(uStep, 7.8, 9.8, roof, hi, 1, M.liner); H.ceil(uStep, 2.29, 7.8, 10.24, hi, M.liner);
  H.wallS(9.8, uB, uStep, roof, hi, -1, M.liner); H.ceil(uB, uStep, 9.8, 10.24, hi, M.liner);
  H.wallU(2.28, 9.0, 10.24, yB, hi, -1, M.oak);
  for (const [s, f] of [[7.8, 1], [10.24, -1]]) { H.wallS(s, uB, uStep, yB, f > 0 ? roof : hi, f, M.oak); H.wallS(s, uStep, 2.29, f > 0 ? SOLE : yB, hi, f, M.oak); }
  T.berth([uB + 0.02, 2.24], 10.2, [uB + 0.02, 1.97], 8.22, yB, M.zigzag, M.throw, 0.4);
  H.quad([[1.45, 1.2, 10.232], [2.0, 1.2, 10.232], [2.0, 1.55, 10.232], [1.45, 1.55, 10.232]], M.coral, { face: [0, 0, 1] });

  // --- the head it shares with the forward cabin, outboard: shower aft, basin, toilet
  T.partition(uP, 7.66, 8.35, SOLE, null, M.oak, M.wet); T.partition(uP, 8.35, 8.9, 1.68, null, M.oak, M.wet); T.partition(uP, 8.9, 9.64, SOLE, null, M.oak, M.wet);
  T.floor(uP + 0.02, 7.68, 9.64, M.wet, SOLE + 0.006); T.bulk(7.66, [[uP, SOLE], [uP, ceilY(7.66)]], M.liner2);
  T.shower(uP + 0.02, 7.7, 8.28, 7.68, 1); T.bulk(8.3, [[uP + 0.02, SOLE + 0.01], [uP + 0.02, 1.62]], M.showerGlass, [[uP + 0.06, 3.42, 1.58]]);
  T.vanity(3.3, 8.36, 8.98); T.toilet(3.1, 9.06, true);
  T.bulk(9.64, [[uP, SOLE], [uP, ceilY(9.64)]], M.oak2);
  T.lamp(2.6, 7.9); T.lamp(2.6, 8.7); T.lamp(3.3, 8.6);
  T.rails(9.7, 12.6);

  // --- forward cabin: standing room, lockers, and a berth with its head forward, tapering with the bow
  T.bulk(9.0, [[2.29, SOLE], [2.29, ceilY(9.0)]], M.oak2, [[2.35, 2.87, 1.68], [uP + 0.02, tLin(9.0, 0.4) - 0.06, 1.7]]);
  T.floor(2.29, 9.0, 10.26); T.floor(2.06, 10.26, 10.62); T.ceil(1.78, 10.26, 12.66);
  H.wallS(10.26, 1.78, 2.29, SOLE, ceilY(10.26), 1, M.oak); T.wall(1.78, 10.26, 12.66, BED, null, 1, M.liner);
  T.wall(2.06, 10.26, 10.62, SOLE, BED, 1, M.oak); H.floor(1.78, 2.06, 10.26, 10.62, BED, M.oak, { walk: false });
  H.box(3.2, T.out(9.68, 10.3, SOLE), 9.68, 10.3, SOLE, 1.0, M.oak); fronts(K, M, 't', sd * 3.2, -sd, [[9.7, 10.28, SOLE + 0.05, 0.38, M.oak, 'slot'], [9.7, 10.28, 0.4, 0.98, M.oak, 'slot']]);
  const ss = range(10.6, 12.66, 0.34);
  K.band(ss.map((s) => [sd * 1.78, BED, s]), ss.map((s) => [sd * (tLin(s, BED) + 0.02), BED, s]), M.oak, { face: [0, 1, 0] });
  H.wallS(10.6, 2.06, tLin(10.6, 0) - 0.02, SOLE, BED, -1, M.oak);
  T.berth([1.88, 3.12], 12.6, [1.84, 3.34], 10.62, BED, M.diamonds, M.throw, 0.55);
  T.bulk(12.66, [[1.78, BED], [1.78, ceilY(12.66)]], M.oak2);
  T.lamp(2.5, 10.3); T.lamp(2.5, 11.6); T.lamp(2.6, 9.4);
}
