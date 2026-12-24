// Cruising cat 46, A: saloon, galley and the rooms in the hulls - owner's version, 3 cabins:
//   starboard hull: the owner's. Island berth aft, sofa and desk amidships, the toilet in a room of its own, then a bathroom with a
//                   washing machine and a basin, and the shower right forward
//   port hull:      a double cabin at each end, their two bathrooms next to each other amidships
//   saloon:         U-shaped galley to port of the door, refrigerators to starboard of it, table and sofa forward to starboard,
//                   navigation desk in the port forward corner, the stairs down to port just aft of that, to starboard aft of the sofa
// Positions are traced from the builder's plans (NOTES.md), except where the hull lines here leave less room; heights are estimates.
// In the hulls u is the distance from the boat's centreline (|t|). The joinery helpers below are the Cruising cat 51's
// (../cruisingcat51/interior.js), on this boat's lines.

import { S, Y, Di, sheer, tLin, tSole } from './lines.js';
import { range, HOUSE } from './hull.js';
import { pillow } from '../cruisingcat51/soft.js';
import { fronts, oven, burner, mixer, roundLight, cushion, slab, rr, lathe, disc, tube, readingLamp, bottle, block } from '../cruisingcat51/fittings.js';

const SOLE = Y.hullSole;
const BED = Y.bed;             // berth platform height in the hulls
const WALL = 1.56;             // inboard side of the cabins, over the bridgedeck
const AFT = 2.42;              // after bulkhead of the hull rooms
const STAIR = { port: [7.29, 7.97], stbd: [6.2, 6.84] };
const ceilY = (s) => sheer(s) - 0.1;
const uSole = (s) => Math.max(2.3, tSole(s, SOLE));   // inboard edge of the soles: the hull narrows forward

export function buildInterior(K, M) {
  saloon(K, M);
  ownerHull(K, M, 1);
  guestHull(K, M, -1);
}

// ------------------------------------------------------------------ saloon

function saloon(K, M) {
  const y = Y.sole, top = y + 0.92, b = S.bulk + 0.08, W = M.gloss, ft = y + 0.08, fb = top - 0.06, shelf = Y.sill - 0.06;
  const P = K.side(-1), R = K.side(1), cush = (t0, t1, s0, s1, y0, y1) => K.rbox(t0, t1, s0, s1, y0, y1, M.fabric, 0.05);
  const [pa, pb] = STAIR.port, [ra, rb] = STAIR.stbd, e = 1.54;

  K.prism([[-e, S.bulk + 0.04], [e, S.bulk + 0.04], [e, 8.62], [1.0, 8.73], [0, 8.78], [-1.0, 8.73], [-e, 8.62]], y - 0.08, y, M.sole, { walk: true });
  // forward: curved front below the windscreen, and the deep shelf behind the glass, running aft along both sides
  K.wall([[-e, 8.62], [-1.0, 8.73], [0, 8.78], [1.0, 8.73], [e, 8.62]], y, shelf, 0.05, M.oak);
  const glass = HOUSE.slice(2).map(([t, s]) => [t - 0.04, s - 0.05]);
  K.prism([[-e, 8.62], [-1.0, 8.73], [0, 8.78], [1.0, 8.73], [e, 8.62], [e, 7.98], [2.7, 7.6], ...glass.slice(1), ...glass.slice(1, -1).reverse().map(([t, s]) => [-t, s]), [-2.7, 7.6], [-e, 7.98]], shelf, Y.sill, M.oak);
  // sides: closed below the furniture, and lined from the counters up to the glass (the cabins run underneath)
  for (const H of [P, R]) {
    H.wallU(2.7, b, 8.0, 1.7, Y.sill, -1, M.liner); H.floor(2.68, 2.77, b, 8.0, Y.sill - 0.004, M.oak, { walk: false });
    H.wallS(b, 2.05, 2.72, top - 0.04, 2.2, 1, M.liner);                                                  // the bulkhead's outboard ends stop short of the counters
  }
  P.wallU(e, pb, 8.62, y, shelf, -1, M.oak); R.wallU(e, rb, 8.62, y, top, -1, M.oak);
  for (const [H, s, d] of [[P, pa, 1], [P, pb, -1], [R, ra, 1], [R, rb, -1]]) H.wallS(s, 1.5, 2.7, y, top, d, M.oak);        // ends of the furniture either side of the stairs
  P.wallS(pb, 1.5, 2.7, top, shelf, -1, M.oak);

  // --- galley, port: a U open to starboard. After leg under the sliding window to the cockpit, with sinks and refrigerator,
  // the hob on the long side, and a short forward leg
  slab(K, [[-2.7, b], [0.15, b], [0.15, 6.0], [-1.47, 6.0], [-1.47, 6.78], [-1.02, 6.78], [-1.02, 7.27], [-2.7, 7.27]], top - 0.04, top, M.counter, 0.01);
  K.faces(-1.5, 0.11, b, 5.97, y, top - 0.04, M.gap, ['+t', 'fwd']);
  fronts(K, M, 's', 5.97, 1, [[-1.44, -1.04, ft, fb, W, 'slot'], [-1.04, -0.44, ft, fb, W, 'slot'], [-0.44, 0.09, ft, fb, M.fridge, 'slot']]);
  fronts(K, M, 't', 0.11, 1, [[b + 0.02, 5.96, ft, fb, M.oak]]);
  oven(K, M, -1.5, 1, 6.12, 6.68, y + 0.22, fb); fronts(K, M, 't', -1.5, 1, [[6.0, 6.76, ft, y + 0.2, W, 'slot']]);
  K.faces(-1.5, -1.06, 6.82, 7.25, y, top - 0.04, M.oak, ['+t', 'aft', 'fwd']);
  fronts(K, M, 's', 6.82, -1, [[-1.48, -1.08, ft, fb, W, 'slot']]);
  fronts(K, M, 't', -1.06, 1, [[6.84, 7.23, ft, fb, M.oak]]);
  K.box(-2.68, -2.52, b + 0.02, 7.25, top, top + 0.1, M.oak);
  K.box(-2.2, -1.7, 6.18, 6.64, top, top + 0.006, M.appliance);
  for (const [t, s, r] of [[-2.05, 6.3, 0.07], [-2.05, 6.53, 0.06], [-1.83, 6.3, 0.06], [-1.83, 6.53, 0.07]]) burner(K, M, [t, top + 0.006, s], r);
  slab(K, rr(-1.1, -0.5, 5.48, 5.9, 0.04, 3), top, top + 0.004, M.steel, 0.001);
  for (const [a, c] of [[-1.06, -0.82], [-0.78, -0.54]]) slab(K, rr(a, c, 5.55, 5.86, 0.05, 3), top + 0.004, top + 0.006, M.appliance, 0.0005);
  mixer(K, M, [-0.8, top + 0.002, 5.5], [0, 1], 0.27, 0.2);
  for (const [t, s, h, m] of [[-2.42, 6.95, 0.28, M.glassDark], [-2.34, 7.05, 0.3, M.glassDark], [-2.45, 5.95, 0.2, M.ceramic]]) bottle(K, [t, top, s], m, h);
  block(K, [-2.36, top, 6.8], 0.1, 0.2, 0.14, M.oak, { lean: 0.15 }); for (const d of [-0.025, 0, 0.025]) K.rod([-2.36 + d, top + 0.19, 6.78], [-2.36 + d, top + 0.28, 6.76], 0.008, M.black, { seg: 6 });   // knife block
  K.rbox(-2.62, -2.1, b + 0.02, 5.75, top, top + 0.3, M.oak, 0.01); K.faces(-2.58, -2.14, 5.75, 5.756, top + 0.03, top + 0.27, M.appliance, ['fwd']);        // microwave in the corner

  // --- starboard of the door: two refrigerator drawers under a worktop
  K.faces(1.06, e, b, 5.97, y, top - 0.04, M.gap, ['-t', 'fwd']);
  fronts(K, M, 't', 1.06, -1, [[b + 0.02, 5.95, y + 0.08, y + 0.47, M.fridge, 'slot'], [b + 0.02, 5.95, y + 0.49, fb, M.fridge, 'slot']]);
  fronts(K, M, 's', 5.97, 1, [[1.08, e - 0.01, ft, fb, M.oak]]);
  R.wallU(e, 5.97, ra, y, top - 0.04, -1, M.oak);
  slab(K, [[1.03, b], [2.7, b], [2.7, ra], [e - 0.03, ra], [e - 0.03, 6.0], [1.03, 6.0]], top - 0.04, top, M.counter, 0.01);

  // --- starboard forward: L-shaped sofa round the dining table, with a chest behind it under the windows, and a bench on its after side
  const s0 = 6.9, s1 = 8.7, f0 = 8.12, u0 = 0.98;
  K.faces(u0, e, s0, s1, y, y + 0.34, M.oak, ['-t', 'aft', 'top']); K.box(-0.33, u0, f0, s1 - 0.05, y, y + 0.34, M.oak);
  cush(u0, e - 0.14, s0 + 0.02, 8.55, y + 0.34, y + 0.48); cush(-0.32, u0, f0, 8.55, y + 0.34, y + 0.48);
  cush(e - 0.15, e, s0 + 0.02, 8.55, y + 0.44, y + 0.9); cush(-0.32, e, 8.53, 8.68, y + 0.44, y + 0.9);
  pillow(K, M.diamonds, 1.26, y + 0.48, 7.3, 270); pillow(K, M.sprigs, 1.27, y + 0.48, 7.95, 270, 0.4); pillow(K, M.diamonds, 0.75, y + 0.48, 8.4, 0, 0.4); pillow(K, M.sprigs, -0.05, y + 0.48, 8.4, 0, 0.4);
  K.box(e, 2.7, rb, 7.99, top - 0.04, top, M.oak); K.box(e, 2.6, 7.99, 8.4, top - 0.04, top, M.oak);
  slab(K, rr(-0.13, 0.88, 7.3, 8.02, 0.06, 3), y + 0.7, y + 0.735, M.oak, 0.008);
  K.rbox(0.28, 0.48, 7.58, 7.74, y + 0.02, y + 0.7, M.steel, 0.02); slab(K, rr(0.1, 0.66, 7.44, 7.88, 0.05, 3), y, y + 0.02, M.steel, 0.006);
  K.rbox(0.0, 0.84, 6.95, 7.25, y + 0.4, y + 0.48, M.fabric, 0.03); for (const t of [0.05, 0.79]) for (const s of [6.99, 7.21]) K.rod([t, y, s], [t, y + 0.4, s], 0.012, M.steel, { seg: 6 });       // the bench

  // --- navigation desk in the port forward corner, set at an angle
  K.prism([[-1.5, 8.02], [-0.92, 8.32], [-1.0, 8.7], [-1.5, 8.6]], y, y + 0.7, M.oak);
  K.prism([[-e, 7.98], [-0.85, 8.32], [-0.97, 8.73], [-e, 8.62]], y + 0.7, y + 0.73, M.oak);
  const nav = (a, c, h0, h1, k) => { const A = [-1.5, 8.42], B = [-0.98, 8.66], q = (f, h) => [A[0] + (B[0] - A[0]) * f, y + h, A[1] + (B[1] - A[1]) * f - k + 0.12 * (h - 0.75)]; return [q(a, h0), q(c, h0), q(c, h1), q(a, h1)]; };
  const look = [-0.3, 0.1, 0.95];
  K.quad(nav(0, 1, 0.73, 0.96, 0), M.oak, { face: look }); K.quad(nav(0.03, 0.97, 0.745, 0.945, 0.006), M.appliance, { face: look });
  K.screen('chart', nav(0.32, 0.68, 0.755, 0.935, 0.01), look); K.screen('wind', nav(0.07, 0.29, 0.77, 0.92, 0.01), look); K.screen('num', nav(0.71, 0.93, 0.77, 0.92, 0.01), look);
  K.rbox(-1.02, -0.64, 7.78, 8.14, y + 0.46, y + 0.54, M.fabricDark, 0.035); K.rbox(-0.68, -0.62, 7.8, 8.12, y + 0.54, y + 0.86, M.fabricDark, 0.025); lathe(K, [-0.83, y, 7.96], [[0.17, 0], [0.17, 0.012], [0.03, 0.03], [0.03, 0.46], [0, 0.46]], M.steel, 14);

  // mast post in the middle of the saloon
  K.rod([0, y, S.mast], [0, Y.ceil, S.mast], 0.05, M.spar, { seg: 18 }); for (const h of [y, Y.ceil - 0.02]) K.rod([0, h, S.mast], [0, h + 0.02, S.mast], 0.09, M.steel, { seg: 18 });

  // ceiling: panels let down along both sides and aft, round lights, and a hidden strip of light under the edges
  const yL = Y.ceil - 0.1, low = (t0, t1, a, c, y0 = yL) => K.faces(t0, t1, a, c, y0, Y.ceil, M.liner, ['bottom', '+t', '-t', 'aft', 'fwd']);
  const half = [[2.66, 7.58], [2.48, 8.27], [2.03, 8.73], [1.45, 8.93]];
  K.prism([[-2.68, b], [2.68, b], ...half, [0, 9.01], ...half.slice().reverse().map(([t, s]) => [-t, s])], Y.ceil - 0.004, Y.ceil, M.liner, { holes: [[-0.86, -0.3], [0.3, 0.86]].map(([a, c]) => [[a, 7.5], [c, 7.5], [c, 8.35], [a, 8.35]]) });
  for (const sd of [-1, 1]) { const H = K.side(sd); H.box(1.95, 2.66, b, 7.5, yL, Y.ceil, M.liner); H.box(1.94, 1.95, 5.5, 7.4, yL + 0.012, yL + 0.04, M.lamp); }
  low(-1.95, 1.95, b, 5.65); low(-1.95, 1.95, 6.75, 6.93, Y.ceil - 0.06);
  for (const [t, s, k] of [[-2.32, 5.8, 1], [-2.32, 6.5, 1], [-2.32, 7.2, 1], [2.32, 5.8, 1], [2.32, 6.5, 1], [2.32, 7.2, 1], [-1.2, 6.2, 0], [1.1, 6.2, 0], [0, 6.2, 0], [-1.3, 7.7, 0], [1.3, 7.7, 0], [0, 8.6, 0], [0, 5.5, 1]]) roundLight(K, M, t, s, k ? yL : Y.ceil - 0.004, 0.035);

  companion(K, M, -1, pa, pb);
  companion(K, M, 1, ra, rb);
  for (const [sd, a] of [[-1, pb], [1, rb]]) K.pipe([[sd * 1.51, y, a - 0.03], [sd * 1.51, y + 1.02, a - 0.03], [sd * 2.2, y + 1.02, a - 0.03]], 0.014, M.steel);
}

/** Steps from the saloon down into a hull, descending outboard. */
function companion(K, M, sd, s0, s1) {
  const H = K.side(sd), rise = (Y.sole - SOLE) / 5;
  for (let i = 0; i < 4; i++) {
    const u0 = 1.5 + 0.26 * i, yT = Y.sole - rise * (i + 1);
    H.floor(u0, u0 + 0.26, s0, s1, yT, M.sole);
    H.wallU(u0, s0, s1, yT, yT + rise, 1, M.oak);
  }
  H.wallU(2.54, s0, s1, SOLE, SOLE + rise, 1, M.oak);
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
     * Double berth lying fore and aft, open at its foot: head at sH, foot at sF, between u0 and u1 (uh: the two at the head).
     * A dark grey upholstered base under a mattress with a bowed foot, a cover over its lower part, a headboard of padded grey
     * panels and a bendy reading lamp either side. base: [u0, u1] of the part that stands on the sole.
     */
    berth([u0, u1], [h0, h1], sH, sF, yP, base, accent, cover = M.throw, hb = 0.42) {
      const d = Math.sign(sF - sH), n = 8, at = (f, s) => { const k = Math.min(1, Math.abs(s - sH) / 0.9), a = h0 + (u0 - h0) * k, b = h1 + (u1 - h1) * k; return a + (b - a) * f; };
      const plan = (s0, m, x0 = 0, x1 = 1) => { const end = (f) => sF - d * (m + 0.12 - 0.12 * Math.sin(Math.PI * f)), P = [];
        for (const s of [s0, sH + d * 0.9]) if (d * (s - s0) >= 0) P.push([at(x0, s) + m, s]);
        for (let i = 0; i <= n; i++) { const f = x0 + ((x1 - x0) * i) / n; P.push([Math.min(Math.max(at(f, sF), u0 + m), u1 - m), end(i / n)]); }
        for (const s of [sH + d * 0.9, s0]) if (d * (s - s0) >= 0) P.push([at(x1, s) - m, s]);
        return P.map(([u, s]) => [sd * u, s]); };
      slab(K, rr(...[sd * base[0], sd * base[1]].sort((a, b) => a - b), ...[sH + d * 0.02, sF - d * 0.14].sort((a, b) => a - b), 0.08, 3), SOLE, yP, M.bedBase, 0.02);
      slab(K, plan(sH + d * 0.05, 0.02), yP, yP + 0.2, M.linen, 0.05);
      slab(K, plan(sF - d * 1.0, 0.008), yP + 0.19, yP + 0.225, cover, 0.015);   // throw over the foot
      const box = (a, b, p, q, y0, y1, m, r) => H.rbox(a, b, Math.min(p, q), Math.max(p, q), y0, y1, m, r), w = (h1 - h0) / 2, y0 = yP + 0.2, sp = 0.15;
      for (const k of [0, 1]) box(h0 + 0.08 + k * w, h0 + w - 0.08 + k * w, sH + d * 0.1, sH + d * 0.46, yP + 0.19, yP + 0.34, M.linen, 0.07);
      for (const a of [h0, h1 - sp]) box(a + 0.005, a + sp - 0.005, sH, sH + d * 0.06, y0, y0 + hb, M.fabricDark, 0.02);
      for (let r = 0; r < 2; r++) box(h0 + sp + 0.01, h1 - sp - 0.01, sH, sH + d * 0.065, y0 + (hb * r) / 2 + 0.005, y0 + (hb * (r + 1)) / 2 - 0.005, M.fabricDark, 0.025);
      for (const u of [h0 + sp / 2, h1 - sp / 2]) readingLamp(K, M, [sd * u, y0 + hb - 0.12, sH + d * 0.06], [0, d], 0.16);
      if (accent) { const m = (h0 + h1) / 2; box(m - 0.3, m + 0.3, sH + d * 0.5, sH + d * 0.68, yP + 0.19, yP + 0.36, accent, 0.07); }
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
    shower(u0, s0, s1, sw = s1 + 0.03, dir = -1, u = u0) {
      t.floor(u0, s0, s1, M.wet, SOLE + 0.012);
      const sm = (s0 + s1) / 2, um = u + 0.35, f = sw + dir * 0.012;
      H.rod([um, ceilY(sm) - 0.1, sm], [um, ceilY(sm) - 0.085, sm], 0.11, M.steel, { seg: 18 });
      H.rod([um, ceilY(sm) - 0.085, sm], [um, ceilY(sm), sm], 0.012, M.steel);
      H.rod([um, 0.8, sw], [um, 0.8, f + dir * 0.05], 0.03, M.steel, { seg: 10 });                 // mixer body and lever
      H.rod([um, 0.8, f + dir * 0.05], [um + 0.08, 0.83, f + dir * 0.06], 0.008, M.steel);
      H.rod([um + 0.18, 0.7, f], [um + 0.18, 1.55, f], 0.01, M.steel);                              // slide rail and hand shower
      H.rod([um + 0.18, 1.4, f + dir * 0.03], [um + 0.18, 1.26, f + dir * 0.07], 0.02, M.steel, { seg: 8 });
      tube(K, [[um, 0.78, f + dir * 0.04], [um + 0.04, 0.36, f + dir * 0.08], [um + 0.16, 0.38, f + dir * 0.09], [um + 0.18, 1.26, f + dir * 0.07]].map(([u, y, s]) => [sd * u, y, s]), 0.007, M.steel, { bend: 0.12, seg: 5 });
    },
    /** Oak trim inside the hull: a narrow ledge under the hull windows and a rail above them (photographs of the cabins). */
    rails(s0, s1) {
      const ss = range(s0, s1, 0.25), at = (y, d = 0.012) => ss.map((s) => [sd * (tLin(s, y) - d), y, s]);
      K.band(at(0.84), at(0.91), M.oak, { face: [-sd, 0, 0] });
      K.band(at(0.91), at(0.91, 0.09), M.oak, { face: [0, 1, 0] });
      K.band(at(0.91, 0.09), at(0.87, 0.09), M.oak, { face: [-sd, 0, 0] });
      K.band(at(1.4), at(1.46), M.oak, { face: [-sd, 0, 0] });
    },
  };
  return t;
}

/**
 * An after cabin, from its bulkhead at AFT to the one at sE: the berth lies fore and aft with its head to the stern, its inboard
 * side in an alcove below the cockpit seats, and there is floor round its foot.
 */
function aftCabin(K, M, T, sE, spread) {
  const { H } = T, sd = H.sd, e = 5.02, lid = 1.48;
  T.floor(2.26, AFT, sE); T.ceil(2.08, AFT, sE);
  T.bulk(AFT, [[2.26, SOLE], [2.26, BED], [WALL, BED], [WALL, lid], [2.08, lid], [2.08, ceilY(AFT)]], M.oak2);
  H.floor(WALL, 2.26, AFT, sE, BED, M.oak, { walk: false });
  H.ceil(WALL, 2.08, AFT, e, lid, M.liner); H.wallU(WALL, AFT, e, BED, lid, 1, M.liner);
  T.wall(2.08, AFT, sE, lid, null, 1, M.liner); H.wallU(2.08, e, sE, BED, lid, 1, M.oak); H.wallS(e, WALL, 2.08, BED, lid, -1, M.oak);
  H.wallS(sE, 2.08, 2.3, BED, ceilY(sE), -1, M.oak); T.wall(2.26, AFT, sE, SOLE, BED, 1, M.oak);
  const o = T.out(AFT, 4.6, BED + 0.24);
  T.berth([1.9, 3.46], [1.9, 3.46], AFT + 0.02, 4.48, BED, [2.27, 3.28], spread === M.bedcover ? null : M.sprigs, spread);
  // shelves along both sides, a wardrobe inboard of the foot, a cabinet by the door
  H.box(WALL, 1.88, AFT, 4.55, BED, BED + 0.24, M.oak);
  H.box(3.48, T.out(AFT, 4.6, BED + 0.1), AFT, 4.6, BED + 0.1, BED + 0.24, M.oak); H.quad([[3.48, SOLE + 0.3, AFT], [3.48, SOLE + 0.3, 4.6], [3.48, BED + 0.1, 4.6], [3.48, BED + 0.1, AFT]], M.oak, { face: [-1, 0, 0] });
  H.box(WALL, 2.24, 4.55, e, BED, lid - 0.02, M.oak);
  fronts(K, M, 't', sd * 2.24, sd, [[4.57, 5.0, BED + 0.02, lid - 0.04, M.oak, 'side']]); fronts(K, M, 't', sd * 2.262, sd, [[4.52, 5.0, SOLE + 0.04, BED - 0.03, M.oak, 'slot']]);
  H.quad([[2.262, 0.95, 4.62], [2.262, 0.95, 4.96], [2.262, 1.2, 4.96], [2.262, 1.2, 4.62]], M.appliance, { face: [1, 0, 0] });
  const c = T.out(4.68, sE, SOLE);
  H.box(3.2, c, 4.7, sE, SOLE, 0.84, M.oak); fronts(K, M, 't', sd * 3.2, -sd, [[4.72, sE - 0.02, SOLE + 0.04, 0.8, M.oak, 'side']]);
  T.rails(AFT + 0.05, sE);
  T.lamp(2.7, 2.8); T.lamp(2.75, 4.8); T.lamp(3.25, 3.9);
}

/** Wardrobes along the inboard side of a hull between two stations, up to the deckhead. */
function lockers(K, M, T, a, b) {
  const { H } = T, sd = H.sd, n = Math.max(1, Math.round((b - a) / 0.5)), h = Math.min(ceilY(a), ceilY(b));
  T.wall(2.3, a, b, SOLE, null, 1, M.oak);
  fronts(K, M, 't', sd * 2.3, sd, Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n + 0.01, a + ((b - a) * (i + 1)) / n - 0.01, SOLE + 0.03, h - 0.04, M.oak, i % 2 ? 'sideA' : 'side']));
}

/** Ceiling, floor and lockers of the middle of a hull, from sE to e, with the stairs down from the saloon let in between a and b. */
function middle(K, M, T, sE, e, [a, b]) {
  T.floor(2.3, sE, e); lockers(K, M, T, sE, a); lockers(K, M, T, b, e);
  T.ceil(2.3, sE, a); T.ceil(2.7, a, b); T.ceil(2.3, b, e);
}

/** The forward end of a hull, from c0 to f: where it opens out inboard over the bridgedeck. */
const inner = (s) => Math.max(WALL, Di(s) + 0.07);
function foreEnd(K, M, T, c0, f, mat) {
  const { H } = T, sd = H.sd, ss = range(c0, f, 0.25), sm = (c0 + f) / 2, at = (u, y) => ss.map((s) => [sd * u(s), typeof y === 'function' ? y(s) : y, s]);
  T.ceil(inner, c0, f); T.floor(uSole, c0, f);
  K.band(at(inner, BED), at(inner, ceilY), M.liner, { face: [sd, 0, 0] });
  K.band(at(uSole, SOLE), at(() => 2.3, BED), mat, { face: [sd, 0, 0] });
  K.band(at(inner, BED), at(() => 2.3, BED), M.oak, { face: [0, 1, 0] });
  H.wallS(c0, WALL, 2.3, BED, ceilY(c0), 1, mat); T.lamp(2.7, sm - 0.5); T.lamp(2.7, sm + 0.7);
  T.bulk(f, [[uSole(f), SOLE], [2.3, BED], [inner(f), BED], [inner(f), ceilY(f)]], M.oak2);
}

/** Owner's hull: one suite. */
function ownerHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, sE = 5.15, m = 7.78, d = 8.98, box = (u0, u1) => [sd * u0, sd * u1].sort((p, q) => p - q);
  aftCabin(K, M, T, sE, M.bedcover);
  middle(K, M, T, sE, d, STAIR.stbd);

  // --- lounge amidships: a cabinet, the sofa and the desk along the hull side; lockers inboard, and the stairs down from the saloon
  const k0 = T.out(sE, 5.64, SOLE), a0 = 5.68, a1 = 6.88, oS = T.out(a0, a1, SOLE);
  H.box(3.14, k0, sE, 5.64, SOLE, 0.84, M.oak); fronts(K, M, 't', sd * 3.14, -sd, [[sE + 0.01, 5.62, SOLE + 0.04, 0.8, M.oak, 'sideA']]);
  H.box(3.02, oS, a0, a1, SOLE, SOLE + 0.36, M.oak);
  for (const [p, q] of [[a0 + 0.01, 6.27], [6.28, a1 - 0.01]]) {
    cushion(K, ...box(3.02, T.out(a0, a1, 0.2)), p, q, SOLE + 0.36, SOLE + 0.5, M.fabric, M.welt, 0.04);
    cushion(K, ...box(T.out(a0, a1, 0.3) - 0.15, T.out(a0, a1, 0.3)), p, q, SOLE + 0.5, SOLE + 0.98, M.fabric, M.welt, 0.04);
  }
  pillow(K, M.sprigs, sd * 3.38, SOLE + 0.5, 5.98, sd > 0 ? 270 : 90, 0.38); pillow(K, M.diamonds, sd * 3.38, SOLE + 0.5, 6.58, sd > 0 ? 270 : 90, 0.36);
  const e0 = 6.95, e1 = 7.72, oD = T.out(e0, e1, 0.52);
  H.box(3.12, oD, e0, e1, SOLE + 0.72, SOLE + 0.76, M.oak); H.box(3.2, T.out(7.4, e1, SOLE), 7.4, e1, SOLE, SOLE + 0.72, M.oak); H.box(3.2, T.out(e0, e0 + 0.04, SOLE), e0, e0 + 0.04, SOLE, SOLE + 0.72, M.oak);
  fronts(K, M, 's', 7.4, -1, [0, 1, 2].map((i) => [...box(3.22, T.out(7.4, e1, SOLE) - 0.03), SOLE + 0.04 + i * 0.22, SOLE + 0.25 + i * 0.22, M.oak, 'slot']));
  H.rbox(2.9, 3.2, 7.03, 7.36, SOLE, SOLE + 0.44, M.fabricDark, 0.05);
  [M.book1, M.book2, M.book3, M.paper, M.book2].forEach((c, i) => H.box(oD - 0.17, oD - 0.02, 7.46 + i * 0.045, 7.5 + i * 0.045, SOLE + 0.76, SOLE + 0.94 + 0.02 * (i % 3), c));
  T.rails(sE, m); T.lamp(2.9, 5.7); T.lamp(2.9, 6.9); T.lamp(2.6, 8.3);

  // --- toilet in a room of its own, outboard, with a small basin
  T.bulk(m, [[2.87, SOLE], [2.87, ceilY(m)]], M.oak2);
  for (const [p, q, y0] of [[m, 8.28, SOLE], [8.28, 8.84, 1.65], [8.84, d, SOLE]]) T.partition(2.85, p, q, y0, null, M.oak, M.wet);
  T.floor(2.87, m, d, M.wet, SOLE + 0.006); T.vanity(3.32, m + 0.05, m + 0.55); T.toilet(3.02, 8.4, true); T.lamp(3.3, 8.3);
  T.bulk(d, [[2.3, SOLE], [2.3, ceilY(d)]], M.oak2, [[2.34, 2.84, 1.64]]);

  // --- bathroom: worktop inboard with a washing machine and a basin, lockers opposite, the shower across the forward end
  const c0 = 9.25, f = 11.6, w0 = 10.65, yC = SOLE + 0.87;
  T.floor(2.3, d, c0); T.ceil(2.3, d, c0); T.wall(2.3, d, c0, SOLE, null, 1, M.liner);
  foreEnd(K, M, T, c0, f, M.liner);
  H.box(2.0, 2.315, c0, w0 - 0.06, SOLE + 0.01, yC - 0.04, M.oak);
  fronts(K, M, 't', sd * 2.315, sd, [[9.3, 9.88, SOLE + 0.06, yC - 0.06, M.white], [9.9, 10.23, SOLE + 0.06, yC - 0.06, M.oak, 'side'], [10.24, 10.57, SOLE + 0.06, yC - 0.06, M.oak, 'sideA']]);
  disc(K, [sd * 2.33, SOLE + 0.42, 9.59], 0.19, 0.012, M.steel, [sd, 0, 0], 24); disc(K, [sd * 2.342, SOLE + 0.42, 9.59], 0.155, 0.006, M.ovenGlass, [sd, 0, 0], 24);          // washing machine
  slab(K, rr(...box(WALL + 0.02, 2.35), c0 + 0.01, w0 - 0.04, 0.02, 2), yC - 0.04, yC, M.counter, 0.008);
  slab(K, rr(...box(1.92, 2.24), 10.08, 10.56, 0.08, 3), yC, yC + 0.002, M.wet, 0.0008); disc(K, [sd * 2.08, yC + 0.003, 10.32], 0.02, 0.002, M.steel, undefined, 8); mixer(K, M, [sd * 1.82, yC, 10.32], [sd, 0], 0.2, 0.16);
  H.quad([[WALL + 0.012, yC + 0.12, 9.45], [WALL + 0.012, yC + 0.12, 10.55], [WALL + 0.012, 1.62, 10.55], [WALL + 0.012, 1.62, 9.45]], M.mirror, { face: [1, 0, 0] });
  for (const [k, c] of [[0, M.linen], [1, M.peach]]) H.rbox(1.62, 1.86, 9.4, 9.7, yC + 0.07 * k, yC + 0.07 * (k + 1), c, 0.02);
  const oL = T.out(9.05, w0 - 0.1, SOLE); H.box(3.0, oL, 9.05, w0 - 0.1, SOLE, 0.82, M.oak);
  fronts(K, M, 't', sd * 3.0, -sd, [0, 1, 2].map((i) => [9.07 + i * 0.49, 9.54 + i * 0.49, SOLE + 0.04, 0.79, M.oak, i % 2 ? 'sideA' : 'side']));
  const uW = 2.3; T.wall(uW, w0, f, BED, null, 1, M.wet); H.wallS(w0, WALL, uW, BED, ceilY(w0), -1, M.liner);
  T.shower(uSole, w0 + 0.02, f - 0.03, f - 0.02, -1, 2.4); T.bulk(w0, [[uSole(w0), SOLE + 0.01], [uW, BED], [uW, 1.68]], M.showerGlass, [[2.5, 3.0, 1.66]]);
}

/** One of the two guest bathrooms, outboard amidships between two stations; its door is in the partition at 2.85 or in a bulkhead. */
function guestHead(K, M, T, a, b, door) {
  const L = b - a, dh = 1.65;
  for (const [p, q, y0] of door ? [[a, door[0], SOLE], [door[0], door[1], dh], [door[1], b, SOLE]] : [[a, b, SOLE]]) T.partition(2.85, p, q, y0, null, M.oak, M.wet);
  T.floor(2.87, a, b, M.wet, SOLE + 0.006);
  if (door) { T.toilet(2.98, a + 0.2, false); T.vanity(3.32, a + 0.5, a + 1.04); T.shower(2.9, b - 0.62, b - 0.03, b - 0.02, -1); T.bulk(b - 0.66, [[2.87, SOLE + 0.01], [2.87, dh]], M.showerGlass, [[2.92, 3.4, dh - 0.05]]); }
  else { T.toilet(2.98, b - 0.62 - 0.55, false); T.vanity(3.32, b - 0.62, b - 0.06); T.shower(2.9, a + 0.03, a + 0.62, a + 0.02, 1); T.bulk(a + 0.66, [[2.87, SOLE + 0.01], [2.87, dh]], M.showerGlass, [[2.92, 3.4, dh - 0.05]]); }        // the shower lies at the end away from the door
  T.lamp(3.25, a + L * 0.3); T.lamp(3.25, a + L * 0.75);
}

/** Guests' hull: a cabin at each end, two bathrooms between, and the landing at the foot of the stairs. */
function guestHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, sE = 5.15, m0 = 7.04, m1 = 8.95, dh = 1.64;
  aftCabin(K, M, T, sE, M.throw);
  // passage from the after cabin to the landing, its bathroom outboard
  middle(K, M, T, sE, m1, STAIR.port);
  T.bulk(sE, [[2.87, SOLE], [2.87, ceilY(sE)]], M.oak2);
  guestHead(K, M, T, sE, m0, [5.4, 5.93]);
  T.bulk(m0, [[2.3, SOLE], [2.3, ceilY(m0)]], M.oak2, [[2.34, 2.82, dh]]);          // the cabin's door, at the landing
  guestHead(K, M, T, m0, m1, null);
  T.bulk(m1, [[2.3, SOLE], [2.3, ceilY(m1)]], M.oak2, [[2.34, 2.82, dh], [2.9, 3.3, dh]]);   // to the forward cabin, and from that to its bathroom
  T.lamp(2.6, 6.2); T.lamp(2.78, 7.6); T.lamp(2.6, 8.5);

  // --- forward cabin: the berth lies with its head to the bow, half in the hull and half over the bridgedeck
  const c0 = 9.25, f = 11.6;
  T.floor(2.3, m1, c0); T.ceil(2.3, m1, c0); T.wall(2.3, m1, c0, SOLE, null, 1, M.oak2);
  foreEnd(K, M, T, c0, f, M.oak);
  T.berth([1.9, 3.3], [1.98, 3.2], f - 0.02, 9.6, BED, [2.42, 3.05], M.sprigs, M.throw);
  H.box(inner(f), 1.89, c0 + 0.02, f, BED, BED + 0.22, M.oak);
  const o = T.out(c0, 9.5, SOLE); H.box(3.34, o, m1 + 0.02, 9.5, SOLE, 0.82, M.oak);          // cabinet by the bathroom door
  T.rails(9.55, f);
}
