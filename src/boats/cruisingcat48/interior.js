// Saloon, galley and hull accommodation - owner's version layout:
//   port hull:      all owner's suite - berth aft, desk and dressing room amidships,
//                   bathroom with a walk-in shower, separate WC in the forepeak
//   starboard hull: aft cabin and forward cabin, with two heads back to back between
//                   them and a third in the forepeak
// Positions are traced from the builder's saloon and hull plans; arrangement and
// finishes were checked against the designer's 360-degree tour and the builder's
// photographs. In the hulls, u is the distance from the boat centreline (|t|).
//
// The hull rooms tuck under the saloon and cockpit furniture, as on the real
// boat: berth heads sit in alcoves below the seating, and the passages run
// beneath the galley counter and the sofa shelf.

import * as THREE from 'three';
import { Y, C, wl, tLin, COAM, SOLE, BED, ALC, LOW, DOOR, PS, SS, SLOT, SIDE, ceilY } from './lines.js';
import { range } from './hull.js';
import { buildSaloon } from './saloon.js';
import {
  filletAll, shrink, lid, tube, lathe, plate, rounded, pic, kick, pillow, drape, spot, solid, soft, fronts, upright, lamp, books, sprig, tap, bowl,
} from './parts.js';

const BLUE = '#3d6fb5';            // piping on the bed linen (interior photo 32)

export function buildInterior(K, M) {
  buildSaloon(K, M);
  ownerHull(K, M, -1);
  guestHull(K, M, 1);
}

// --------------------------------------------------------------- hull rooms

function tools(K, M, sd) {
  const H = K.side(sd);
  /** White basin with a sunken floor, standing on a worktop. */
  const basin = (u0, u1, s0, s1, y, h) => {
    const q = rounded(u0, u1, s0, s1, 0.05).map(([u, s]) => [sd * u, s]); solid(K, q, [[0.02, y], [0, y + 0.02], [0, y + h - 0.004], [0.004, y + h]], M.counter, [0, 0]);
    const A = [[0.004, h], [0.014, h], [0.028, 0.035], [0.046, 0.022]]; loftIn(K, q, A.map(([d, dy]) => [d, y + dy]), M.wet); H.rod([(u0 + u1) / 2, y + 0.022, (s0 + s1) / 2], [(u0 + u1) / 2, y + 0.027, (s0 + s1) / 2], 0.022, M.steel, { seg: 10 });
  };
  const t = {
    basin,
    H,
    /** Furthest outboard a piece may reach between two stations at height y without touching the lining. */
    out: (s0, s1, y) => Math.min(tLin(s0, y), tLin(s1, y)) - 0.02,
    /** Floor ribbon from u out to the hull lining. */
    floor(uIn, s0, s1, mat = M.sole, y = SOLE) {
      const ss = range(s0, s1, 0.4), u = typeof uIn === 'function' ? uIn : () => uIn;
      K.band(ss.map((s) => [sd * u(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { walk: true, face: [0, 1, 0] });
    },
    /** Ceiling ribbon under the side deck, from uIn to uOut (or the lining), with the joints of its panels every 0.6 m (YACHT cabin photos). */
    ceil(uIn, s0, s1, uOut, mat = M.liner) {
      const ss = range(s0, s1, 0.4);
      K.band(ss.map((s) => [sd * uIn, ceilY(s), s]), ss.map((s) => [sd * (uOut ?? tLin(s, ceilY(s)) + 0.03), ceilY(s), s]), mat, { face: [0, -1, 0] });
      for (let s = s0 + 0.6; s < s1 - 0.25; s += 0.6) {
        const i = Math.min(ss.length - 2, ss.findIndex((x) => x > s) - 1), f = (s - ss[i]) / (ss[i + 1] - ss[i]), y = ceilY(ss[i]) + (ceilY(ss[i + 1]) - ceilY(ss[i])) * f - 0.0015;
        H.quad([[uIn, y, s], [uOut ?? tLin(s, y), y, s], [uOut ?? tLin(s, y), y, s + 0.006], [uIn, y, s + 0.006]], M.dim, { face: [0, -1, 0] });
      }
    },
    /** Fore-and-aft wall at constant u from y0 up to the deckhead (or a fixed y1). dir +1 faces outboard. */
    wall(u, s0, s1, y0, y1, dir, mat) {
      if (typeof y1 === 'number') return H.wallU(u, s0, s1, y0, y1, dir, mat);
      const ss = range(s0, s1, 0.4);
      return K.band(ss.map((s) => [sd * u, y0, s]), ss.map((s) => [sd * u, ceilY(s), s]), mat, { face: [sd * dir, 0, 0] });
    },
    /** Straight partition between two plan points [u, s]: matIn faces inboard, matOut outboard. lintel: leave a doorway below this height. */
    screen([ua, sa], [ub, sb], matIn, matOut, lintel) {
      const y0 = lintel ?? SOLE, n = Math.hypot(ub - ua, sb - sa), nu = Math.abs(sb - sa) / n, ns = ((ub - ua) / n) * (sb > sa ? 1 : -1);
      for (const [k, mat] of [[-1, matIn], [1, matOut]]) {           // k = side: -1 inboard face, +1 outboard face
        const du = k * 0.015 * nu, ds = -k * 0.015 * ns;
        const g = H.quad([[ua + du, y0, sa + ds], [ub + du, y0, sb + ds], [ub + du, ceilY(sb), sb + ds], [ua + du, ceilY(sa), sa + ds]], mat, { face: [k * nu, 0, k * ns] }); if (mat === M.oak) upright(g);
      }
    },
    /** Transverse bulkhead from an inboard profile [[u, y] bottom..top] out to the lining. doors: [u0, u1, yTop, yBottom?]. */
    bulk(s, inner, mat, doors = []) {
      const y0 = inner[0][1], y1 = inner[inner.length - 1][1], pts = inner.slice();
      for (let i = 8; i >= 0; i--) { const yy = y0 + ((y1 - y0) * i) / 8; pts.push([tLin(s, yy) + 0.03, yy]); }
      H.sheet(s, pts, mat, { holes: doors.map(([a, b, yt, yb = y0 + 0.02]) => [[a, yb], [b, yb], [b, yt], [a, yt]]) });
      for (const [a, b, yt, yb = y0] of doors) {                     // oak door frame gives the bulkhead its thickness
        for (const u of [a, b]) H.box(u - 0.012, u + 0.012, s - 0.03, s + 0.03, yb, yt, M.oak);
        H.box(a - 0.012, b + 0.012, s - 0.03, s + 0.03, yt, yt + 0.024, M.oak);
      }
    },
    /** Athwartships wall from uIn out to the hull, its edge following the curve of the lining. dir +1 faces forward. */
    endWall(s, uIn, dir, mat) {
      const ys = range(SOLE, ceilY(s), 0.2);
      K.band(ys.map((y) => [sd * uIn, y, s]), ys.map((y) => [sd * (tLin(s, y) + 0.01), y, s]), mat, { face: [0, 0, -dir] });   // world z points aft
    },
    lamp(u, s, y = ceilY(s)) { spot(K, M, sd * u, y - 0.001, s, 0.034); },
    /** Opening deck hatch seen from below: white trim, black frame with its two handles, daylight. */
    hatch(u0, u1, s0, s1) {
      const w = u1 - u0, l = s1 - s0, y = ceilY((s0 + s1) / 2), o = (d) => [Math.min(sd * u0, sd * u1), y - d, s0];
      plate(K, o(0), [1, 0, 0], [0, 0, 1], rounded(-0.045, w + 0.045, -0.045, l + 0.045, 0.07), -0.014, M.white, [rounded(0, w, 0, l, 0.05)]);
      plate(K, o(0.002), [1, 0, 0], [0, 0, 1], rounded(0, w, 0, l, 0.05), -0.007, M.black, [rounded(0.03, w - 0.03, 0.03, l - 0.03, 0.035)]);
      H.quad([[u0 + 0.02, y - 0.005, s0 + 0.02], [u1 - 0.02, y - 0.005, s0 + 0.02], [u1 - 0.02, y - 0.005, s1 - 0.02], [u0 + 0.02, y - 0.005, s1 - 0.02]], M.daylight, { face: [0, -1, 0] });
      for (const f of [0.28, 0.72]) { const u = u0 + w * f; H.box(u - 0.01, u + 0.01, s0 + 0.012, s0 + 0.09, y - 0.026, y - 0.016, M.black); H.box(u - 0.014, u + 0.014, s0 + 0.008, s0 + 0.03, y - 0.018, y - 0.008, M.black); }
    },
    /** Light strip along the foot of a wall at u; dir is the side the room is on. */
    kick(u, s0, s1, dir) { kick(K, M, sd * dir > 0 ? [[sd * u, s0], [sd * u, s1]] : [[sd * u, s1], [sd * u, s0]], SOLE); },
    /** Strip light under a soffit at height y on a wall at u (dir: the side the room is on), and the warm wash it throws down the wall to y0 (interior photos 32 and 35, YACHT cabin photo). */
    wash(u, s0, s1, y0, y, dir = 1) { H.box(u, u + dir * 0.014, s0, s1, y - 0.02, y - 0.008, M.lamp); pic(K, M, 'wash', 't', sd * (u + dir * 0.002), sd * dir, s0, s1, y0, y - 0.02); },
    /** Upright shadow gap between two lining panels on a wall at u. */
    seam(u, s, y0, y1, dir = 1, mat = M.dim) { H.quad([[u + dir * 0.002, y0, s], [u + dir * 0.002, y0, s + 0.004], [u + dir * 0.002, y1, s + 0.004], [u + dir * 0.002, y1, s]], mat, { face: [dir, 0, 0] }); },
    /** The same on an athwartships wall. */
    seamS(s, u, y0, y1, dir, mat = M.dim) { H.quad([[u, y0, s + dir * 0.002], [u + 0.004, y0, s + dir * 0.002], [u + 0.004, y1, s + dir * 0.002], [u, y1, s + dir * 0.002]], mat, { face: [0, 0, -dir] }); },
    socket(axis, at, dir, x, y, name = 'socket') { if (axis === 'u') pic(K, M, name, 't', sd * at, sd * dir, x - 0.05, x + 0.05, y, y + 0.05); else pic(K, M, name, 's', at, dir, Math.min(sd * (x - 0.05), sd * (x + 0.05)), Math.max(sd * (x - 0.05), sd * (x + 0.05)), y, y + 0.05); },
    /** Reading light on a short flexible arm. */
    reader(u, y, s, ds) {
      const o = [sd * u, y, s], tip = [sd * (u + 0.13), y + 0.06, s + ds * 0.08]; K.rod(o, [sd * (u + 0.012), y, s], 0.024, M.steel, { seg: 10 });
      tube(K, [o, [sd * (u + 0.07), y - 0.015, s + ds * 0.02], [sd * (u + 0.11), y + 0.02, s + ds * 0.06], tip], 0.006, M.black, { seg: 5, bend: 0.04 }); K.rod(tip, [tip[0] + sd * 0.045, y + 0.045, tip[2] + ds * 0.02], 0.014, M.black, { seg: 8, r2: 0.018 });
    },
    /**
     * Athwartships double berth, head inboard at u0, foot at u1, tapering to the foot
     * (f0..f1). Upholstered sides overhang an oak plinth that stops at uBase.
     */
    berth({ u0, u1, s0, s1, f0, f1, uBase, cloth, cushions = [], bolster = false }) {
      const shape = (d, uFrom = u0) => {
        const k = u1 - 0.75, a = Math.max(uFrom, u0), at = (u, x, y) => (u <= k ? x : x + ((y - x) * (u - k)) / (u1 - 0.12 - k));
        const L = [[a, at(a, s0, f0) - d]]; if (a < k) L.push([k, s0 - d]);
        L.push([u1 - 0.12, f0 - d], [u1 + d, f0 + 0.14], [u1 + d, f1 - 0.14], [u1 - 0.12, f1 + d]); if (a < k) L.push([k, s1 + d]);
        L.push([a, at(a, s1, f1) + d]);
        return L;
      };
      const yB = BED, yT = BED + 0.2, S = (d, uFrom) => shape(d, uFrom).map(([u, s]) => [sd * u, s]), run = (d, u) => { const L = shape(d, u); return [L[0][1], L[L.length - 1][1]]; };
      if (uBase < u1) H.box(uBase - 0.02, u1 - 0.42, f0 + 0.05, f1 - 0.05, SOLE, yB, M.oak);
      soft(K, S(0), yB, yT + 0.012, M.fabricDark, 0.035);
      solid(K, S(-0.025), [[0, yT], [0, yT + 0.035], [0.012, yT + 0.055], [0.05, yT + 0.064]], M.linen, [0, 1]);
      const uq = u1 - 0.78; solid(K, S(0.014, uq), [[0.004, yB + 0.05], [0, yB + 0.07], [0, yT + 0.05], [0.016, yT + 0.072], [0.05, yT + 0.078]], cloth, [1, 1]);
      { const [a, b] = run(-0.06, u0 + 0.62); H.box(u0 + 0.62, u0 + 0.632, a, b, yT + 0.0635, yT + 0.0665, M.satin(BLUE)); H.box(u0 + 0.5, u0 + 0.62, a, b, yT + 0.0635, yT + 0.066, M.linen); }   // turned-down sheet with its blue piping
      const n = 3, hs = (s1 - s0 - 0.04) / n; for (let i = 0; i < n; i++) H.rbox(u0, u0 + 0.075, s0 + 0.02 + i * hs + 0.003, s0 + 0.02 + (i + 1) * hs - 0.003, yT, yT + 0.46, M.fabricDark, 0.03);   // headboard in three pads
      const w = (s1 - s0) / 2;
      for (const k of [0, 1]) H.rbox(u0 + 0.1, u0 + 0.46, s0 + 0.08 + k * w, s0 + w - 0.08 + k * w, yT + 0.045, yT + 0.18, M.linen, 0.06);
      if (bolster) { const sm = (s0 + s1) / 2; H.rod([u1 - 0.86, yT + 0.155, sm - 0.36], [u1 - 0.86, yT + 0.155, sm + 0.36], 0.08, M.linen, { seg: 12 }); }   // round bolster laid across the bed (photo 35)
      cushions.forEach((m, i) => pillow(K, M, m, sd * (u0 + 0.5), yT + 0.06, s0 + 0.3 + (i * (s1 - s0 - 0.6)) / Math.max(1, cushions.length - 1), sd * 90, i === 1 ? 0.4 : 0.44, 0.42, i === 1 ? 1.3 : 1));
    },
    toilet(u0, s0, facingAft) {
      const d = facingAft ? -1 : 1, b = facingAft ? s0 + 0.5 : s0 - 0.1, um = u0 + 0.18, pan = (k) => [[-0.17, 0], [-0.185, 0.2], [-0.15, 0.37], [-0.07, 0.45], [0.07, 0.45], [0.15, 0.37], [0.185, 0.2], [0.17, 0]].map(([x, z]) => [sd * (um + x * k), b + d * (0.08 + z * k)]);
      solid(K, pan(1), [[0.07, SOLE], [0.05, SOLE + 0.16], [0.0, SOLE + 0.35], [0, SOLE + 0.385]], M.counter, [0, 1]);
      solid(K, pan(1.02), [[0, SOLE + 0.39], [0, SOLE + 0.408], [0.02, SOLE + 0.418]], M.counter, [1, 1]);
      H.rbox(um - 0.2, um + 0.2, Math.min(b, b + d * 0.12), Math.max(b, b + d * 0.12), SOLE, SOLE + 0.78, M.counter, 0.03); H.rod([um, SOLE + 0.78, b + d * 0.06], [um, SOLE + 0.787, b + d * 0.06], 0.026, M.steel, { seg: 10 });
    },
    roll(u, y, s, dir) { H.rod([u, y, s - 0.05], [u, y, s + 0.05], 0.05, M.linen, { seg: 12 }); H.rod([u - dir * 0.07, y, s + 0.065], [u, y, s + 0.065], 0.006, M.steel, { seg: 5 }); H.rod([u, y, s + 0.065], [u, y, s - 0.06], 0.006, M.steel, { seg: 5 }); },
    /** Washbasin unit against the hull side: two greige drawers with steel lips, basin, mixer, soap. */
    vanity(u0, s0, s1) {
      const uo = t.out(s0, s1, SOLE), yc = SOLE + 0.84, sm = (s0 + s1) / 2;
      H.box(u0, uo, s0, s1, SOLE + 0.08, SOLE + 0.8, M.greige); fronts(H, M, 'u', u0, -1, [s0, s1], [SOLE + 0.1, SOLE + 0.46, SOLE + 0.795], M.greige, () => 'edge'); t.kick(u0, s0, s1, -1);
      H.rbox(u0 - 0.025, t.out(s0, s1, 0.8) + 0.01, s0, s1, SOLE + 0.8, yc, M.counter, 0.012);
      basin(u0 + 0.02, u0 + 0.3, sm - 0.2, sm + 0.2, yc, 0.1);
      tap(K, M, sd * (u0 + 0.345), yc, sm, [-sd, 0], 0.2, 0.15); lathe(K, sd * (u0 + 0.34), yc, sm + 0.14, [[0.028, 0], [0.03, 0.09], [0.01, 0.11], [0.01, 0.135]], M.satin(0xc9a56a), 10); lathe(K, sd * (u0 + 0.33), yc, sm - 0.15, [[0.03, 0], [0.034, 0.09], [0.028, 0.09], [0.026, 0.02], [0, 0.02]], M.white, 10);
    },
    /** Mirror in a slim steel frame with a lit edge, on a wall at u facing inboard. */
    mirror(u, s0, s1, y0, y1, dir = -1) {
      H.box(u, u + dir * 0.012, s0 - 0.02, s1 + 0.02, y0 - 0.02, y1 + 0.02, M.lamp); H.box(u + dir * 0.012, u + dir * 0.02, s0 - 0.008, s1 + 0.008, y0 - 0.008, y1 + 0.008, M.steel);
      H.quad([[u + dir * 0.021, y0, s0], [u + dir * 0.021, y0, s1], [u + dir * 0.021, y1, s1], [u + dir * 0.021, y1, s0]], M.mirror, { face: [dir, 0, 0] });
    },
    /** Rail with a towel over it, on a wall at u (dir: the side it stands off). */
    towel(u, s, y, dir, cloth = M.towel, w = 0.3) {
      tube(K, [[sd * u, y, s - w / 2 - 0.05], [sd * (u + dir * 0.06), y, s - w / 2 - 0.05], [sd * (u + dir * 0.06), y, s + w / 2 + 0.05], [sd * u, y, s + w / 2 + 0.05]], 0.008, M.steel, { bend: 0.02 });
      for (const [d, h] of [[0.045, 0.34], [0.075, 0.42]]) H.box(u + dir * (d - 0.006), u + dir * (d + 0.006), s - w / 2, s + w / 2, y - h, y + 0.008, cloth); H.box(u + dir * 0.039, u + dir * 0.081, s - w / 2, s + w / 2, y + 0.006, y + 0.016, cloth);
    },
    /** Teak duckboard on the shower floor. */
    duckboard(u0, u1, s0, s1) { const n = Math.round((u1 - u0) / 0.075); for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n; H.box(a, a + (u1 - u0) / n - 0.014, s0, s1, SOLE + 0.022, SOLE + 0.036, M.tableTop, { walk: true }); } for (const s of [s0 + 0.08, s1 - 0.1]) H.box(u0, u1 - 0.014, s, s + 0.03, SOLE + 0.011, SOLE + 0.022, M.tableTop); },
    /** Rain head in the ceiling, and on the wall (at s, facing dir) a bar mixer with a hand shower on its rail. */
    showerHead(u, s, wall) {
      const y = ceilY(s); H.rod([u, y - 0.1, s], [u, y - 0.085, s], 0.11, M.steel, { seg: 18 }); H.rod([u, y - 0.085, s], [u, y, s], 0.012, M.steel);
      if (!wall) return; const [uw, sw, d] = wall, p = (x, yy, z) => [sd * (uw + x), yy, sw + d * z];
      K.rod(p(-0.13, 1.0, 0.045), p(0.13, 1.0, 0.045), 0.02, M.steel, { seg: 8 }); for (const x of [-0.07, 0.07]) K.rod(p(x, 1.0, 0), p(x, 1.0, 0.04), 0.014, M.steel, { seg: 6 });
      K.rod(p(0.1, 1.08, 0.04), p(0.1, 1.62, 0.04), 0.009, M.steel, { seg: 6 }); for (const yy of [1.1, 1.6]) K.rod(p(0.1, yy, 0), p(0.1, yy, 0.04), 0.009, M.steel, { seg: 6 });
      K.rod(p(0.1, 1.5, 0.05), p(0.1, 1.56, 0.12), 0.013, M.steel, { seg: 6 }); K.rod(p(0.1, 1.545, 0.12), p(0.1, 1.565, 0.14), 0.045, M.steel, { seg: 10 });
      tube(K, [p(0.0, 0.98, 0.045), p(-0.03, 0.72, 0.06), p(0.05, 0.74, 0.06), p(0.1, 1.5, 0.05)], 0.006, M.steel, { seg: 5, bend: 0.1 });
    },
    /** Oak rail along the hull side at height y (the ledge over the wainscot, the batten over the windows). */
    rail(s0, s1, y, deep, high = 0.03) {
      const ss = range(s0, s1, 0.35);
      const P = (d, yy) => ss.map((s) => [sd * (tLin(s, yy) - d), yy, s]);
      K.band(P(0, y), P(deep, y), M.oak, { face: [0, 1, 0] }); K.band(P(deep, y - high), P(deep, y), M.oak, { face: [-sd, 0, 0] }); K.band(P(0, y - high), P(deep, y - high), M.oak, { face: [0, -1, 0] });
    },
    /** Oak batten where the hull side meets the ceiling, following the deckhead (interior photo 35). */
    cornice(s0, s1, deep = 0.045, high = 0.055) {
      const ss = range(s0, s1, 0.35), P = (d, dy) => ss.map((s) => { const yy = ceilY(s) - dy; return [sd * (tLin(s, yy) - d), yy, s]; });
      K.band(P(deep, high), P(deep, 0.002), M.oak, { face: [-sd, 0, 0] }); K.band(P(0, high), P(deep, high), M.oak, { face: [0, -1, 0] });
    },
    /** Curtain gathered beside a hull window, hung from the batten above it (or from top). */
    drape(s, top = ceilY(s) - 0.065) { const u = tLin(s, 1.2) - 0.05; drape(K, M, [sd * u, s - 0.09], [sd * u, s + 0.09], 0.88, top, { tie: 1.08, deep: 0.05, pleats: 3 }); },
  };
  return t;
}

/** Inside of a bowl: rings drawn in and down from the rim, closed at the bottom. */
function loftIn(K, poly, levels, mat) {
  const R = levels.map(([d, y]) => shrink(poly, d).map(([t, s]) => [t, y, s]));
  for (let i = 0; i + 1 < R.length; i++) K.band([...R[i], R[i][0]], [...R[i + 1], R[i + 1][0]], mat, { face: faceIn(R[i], R[i + 1]) });
  lid(K, R[R.length - 1].map(([t, , s]) => [t, s]), levels[levels.length - 1][1], mat);
}
/** Which way a ring of such a bowl looks at the middle of its outline: inwards and up. */
function faceIn(A) { const p = A[A.length >> 1], c = A.reduce((m, q) => [m[0] + q[0] / A.length, m[1] + q[2] / A.length], [0, 0]); return [c[0] - p[0], 0.2, -(c[1] - p[2])]; }

/** Owner's hull (one suite): the whole port hull is one suite (interior photos 32 to 34; YACHT's cabin, dressing-room and bathroom photos). */
function ownerHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, a0 = 2.46, a1 = 5.42, aft = 5.82, mid = 9.25;

  // --- sleeping cabin aft, s 2.46..5.82, its berth head in an alcove beneath the cockpit settee
  T.floor(2.07, a0, aft);
  T.ceil(COAM, a0, aft);
  H.floor(1.15, 2.07, a0, a1, BED, M.oak, { walk: false });
  H.ceil(1.15, COAM, a0, a1, ALC, M.liner);
  H.wallU(1.15, a0, a1, BED, ALC, 1, M.liner);
  T.wall(COAM, a0, a1, ALC, null, 1, M.liner); for (const s of [3.45, 4.55]) T.seam(COAM, s, ALC + 0.08, ceilY(s) - 0.01);
  H.box(COAM - 0.02, COAM + 0.03, a0, a1, ALC - 0.01, ALC + 0.07, M.oak);                  // oak pelmet with its light
  H.box(COAM - 0.06, COAM - 0.03, 3.6, 5.3, ALC - 0.012, ALC, M.lamp);
  T.wall(2.07, a0, a1, SOLE, BED, 1, M.oak); T.kick(2.07, a0, aft, 1);
  H.wallS(a1, 1.15, 2.07, BED, ALC, -1, M.oak); H.wallS(a1, COAM, 2.07, ALC, ceilY(a1), -1, M.oak);
  T.wall(2.07, a1, aft, SOLE, null, 1, M.oak);
  for (const [a, b] of [[a0, 3.7], [5.4, a1]]) H.box(1.15, 2.06, a, b, BED, BED + 0.14, M.oak);  // bedside shelves
  fronts(H, M, 'u', 2.07, 1, [2.5, 3.08, 3.68], [SOLE + 0.1, 0.27, BED - 0.01], M.oak, () => 'knob');
  T.berth({ u0: 1.18, u1: 3.28, s0: 3.73, s1: 5.38, f0: 4.1, f1: 5.0, uBase: 2.07, cloth: M.throw, cushions: [M.pillowCream, M.pillowTan, M.pillowCream] });
  // lit shelf in the alcove beside the bed, with books; lamp, reading lights, sockets (photo 32)
  H.box(1.15, 1.34, a0, 3.7, 1.0, 1.02, M.oak); H.box(1.15, 1.34, 3.69, 3.71, BED + 0.14, ALC, M.oak); H.box(1.16, 1.175, a0 + 0.04, 3.66, 0.985, 0.998, M.lamp); T.wash(1.15, 3.75, 5.36, BED + 0.66, ALC);
  books(K, M, sd * 1.31, 1.02, 2.95, sd, 6); lamp(K, M, sd * 1.5, BED + 0.14, 3.5, 0.95); bowl(K, M.satin(0x9a6a3c), sd * 1.6, BED + 0.14, 3.0, 0.1, 0.06);
  T.reader(1.27, 1.12, 3.9, 1); T.reader(1.27, 1.12, 5.2, -1); T.socket('u', 1.152, 1, 3.3, 0.8);
  // black floating treads lit from below, up to the smoked door and hatch (shown, but there is no headroom to walk them with the hatch shut)
  for (let i = 0; i < 4; i++) { const yT = SOLE + 0.21 * (i + 1), s1 = 3.37 - 0.2 * i; H.rbox(2.1, 2.6, s1 - 0.23, s1, yT - 0.04, yT, M.black, 0.012); H.box(2.14, 2.56, s1 - 0.03, s1 - 0.02, yT - 0.044, yT - 0.04, M.satin('#7fb2ff')); }
  H.box(2.31, 2.39, 2.56, 2.62, 0.4, 0.8, M.black); K.rod([sd * 2.35, SOLE, 3.32], [sd * 2.35, 0.8, 2.56], 0.03, M.black, { seg: 8 });
  H.quad([[1.98, ceilY(2.6) - 0.004, 2.6], [2.61, ceilY(2.6) - 0.004, 2.6], [2.61, ceilY(3.55) - 0.004, 3.55], [1.98, ceilY(3.55) - 0.004, 3.55]], M.daylight, { face: [0, -1, 0] });
  for (const [a, b, c, d] of [[1.96, 2.63, 3.55, 3.58], [2.61, 2.64, 2.87, 3.58]]) H.box(a, b, c, d, ceilY(3) - 0.02, ceilY(3) + 0.005, M.white);
  const yS = 1.48, sS = 2.875;                                                            // soffit under the deck steps
  H.sheet(a0, [[1.15, BED], [2.07, BED], [2.07, SOLE], [T.out(a0, a0, SOLE) + 0.03, SOLE], [T.out(a0, a0, 0.9) + 0.03, 0.9], [T.out(a0, a0, 1.75) + 0.03, ceilY(a0)], [COAM, ceilY(a0)], [COAM, ALC], [1.15, ALC]],
    M.liner2, { holes: [[[2.05, 1.06], [2.56, 1.06], [2.56, 1.74], [2.05, 1.74]]] });
  H.quad([[2.05, 1.06, a0], [2.56, 1.06, a0], [2.56, 1.74, a0], [2.05, 1.74, a0]], M.glass); plate(K, [Math.min(sd * 2.02, sd * 2.59), 1.03, a0 + 0.001], [1, 0, 0], [0, 1, 0], rounded(0, 0.57, 0, 0.74, 0.05), -0.014, M.black, [rounded(0.035, 0.535, 0.035, 0.705, 0.035)]);
  const uS = T.out(a0, sS, yS) + 0.04;                                                     // panels only: the second deck step (y 1.6) is just above
  H.ceil(2.63, uS, a0, sS, yS, M.liner); H.wallS(sS, 2.63, uS, yS, 1.84, 1, M.liner); H.wallU(2.63, a0, sS, yS, 1.84, -1, M.liner);
  // three drawers with steel knobs, the television above them (photo 32)
  const uD = T.out(a0, 2.82, SOLE); H.box(2.64, uD, a0, 2.82, SOLE, SOLE + 0.82, M.oak); H.box(2.63, T.out(a0, 2.84, 0.79) + 0.04, 2.43, 2.845, SOLE + 0.815, SOLE + 0.842, M.oak);
  fronts(H, M, 's', 2.82, 1, [2.65, uD - 0.01], [SOLE + 0.1, SOLE + 0.34, SOLE + 0.58, SOLE + 0.81], M.oak, () => 'knob'); kick(K, M, [[-2.64, 2.82], [-uD, 2.82]], SOLE);
  H.rbox(2.78, 3.5, a0 + 0.005, 2.5, 0.98, 1.41, M.black, 0.008); pic(K, M, 'tv', 's', 2.5012, 1, -3.488, -2.792, 0.992, 1.398);
  const yD = SOLE + 0.842; lathe(K, sd * 2.78, yD, 2.64, [[0.035, 0], [0.06, 0.05], [0.04, 0.13], [0.026, 0.15], [0.032, 0.17]], M.counter, 12); sprig(K, M.satin(0xc2a878), sd * 2.78, yD + 0.14, 2.64, 0.09, 0.24, 10); lathe(K, sd * 2.93, yD, 2.68, [[0.03, 0], [0.045, 0.03], [0.03, 0.08], [0.034, 0.09]], M.satin(0x50656c), 12); books(K, M, sd * 3.28, yD, 2.66, sd, 3, true);
  T.rail(2.85, aft, 0.86, 0.06); T.cornice(2.89, aft); T.drape(4.08); T.drape(5.5);
  for (const [u, s] of [[2.4, 4.3], [3.2, 4.05], [2.9, 5.5], [3.2, 3.2]]) T.lamp(u, s);
  T.hatch(3.02, 3.53, 4.3, 4.82);
  T.bulk(aft, [[2.07, SOLE], [2.07, ceilY(aft)]], M.oak2, [[2.35, 3.4, DOOR]]); T.socket('s', aft - 0.002, -1, 2.21, 1.05, 'label');

  // --- dressing room and desk amidships, s 5.82..9.25 (under the galley)
  const s7 = PS.s0, s8 = PS.s1;
  T.floor(2.12, aft, mid);
  T.ceil(SIDE, aft, mid);
  for (const [a, b] of [[aft, s7 - 0.01], [s8 + 0.01, mid]]) {
    H.ceil(1.88, SIDE + 0.012, a, b, LOW, M.liner); T.wall(SIDE + 0.008, a, b, LOW, null, 1, M.liner);   // 8 mm off the cabinet backs
  }
  H.quad([[SIDE, ceilY(s7), s7 - 0.01], [SIDE, ceilY(s8), s8 + 0.01], [SIDE, Y.sole + 0.87, s8 + 0.01], [SIDE, Y.sole + 0.87, s7 - 0.01]], M.liner, { face: [-1, 0, 0] });
  for (const [s, d] of [[s7 - 0.01, 1], [s8 + 0.01, -1]]) H.wallS(s, 2.3, SIDE, LOW, Y.sole + 0.83, d, M.oak);
  // sideboard inboard: drawers with bars, lit white splashback, cupboards above
  const sE = s7 - 0.035, sb = [aft + 0.02, 6.42, 7.02, sE - 0.005];                        // just short of the stair well
  T.wall(2.2, aft, sE, SOLE, 0.78, 1, M.oak); fronts(H, M, 'u', 2.2, 1, sb, [SOLE + 0.1, 0.42, 0.772], M.oak, () => 'bar'); T.kick(2.2, aft, sE, 1);
  H.box(1.9, 2.235, aft, sE, 0.78, 0.81, M.oak);
  H.wallU(1.9, aft, sE, 0.81, 1.16, 1, M.liner); T.socket('u', 1.902, 1, 6.2, 0.9); T.socket('u', 1.902, 1, 7.2, 0.9);
  H.box(1.89, 1.96, aft, sE, 1.16, LOW, M.oak); fronts(H, M, 'u', 1.96, 1, sb, [1.17, LOW - 0.012], M.oak, () => 'knob');
  H.box(1.94, 1.955, aft + 0.05, s7 - 0.06, 1.148, 1.16, M.lamp);
  lathe(K, sd * 2.02, 0.81, 6.0, [[0.04, 0], [0.05, 0.08], [0.03, 0.15], [0.036, 0.16]], M.satin(0xb9a894), 12); sprig(K, M.satin(0x6f8459), sd * 2.02, 0.95, 6.0, 0.08, 0.16, 12); books(K, M, sd * 2.1, 0.81, 6.72, sd, 4, true); bowl(K, M.wicker, sd * 2.05, 0.81, 7.3, 0.1, 0.1);
  H.sheet(s7 - 0.034, [[1.88, 0.27], [1.95, 0.24], [2.1, SOLE], [2.32, SOLE], [2.32, LOW], [1.88, LOW]], M.oak2); H.wallS(s7 - 0.008, 2.2, 2.32, SOLE, LOW, 1, M.oak); T.wall(2.32, s7 - 0.034, s7 - 0.007, SOLE, LOW, 1, M.oak);
  H.wallS(aft + 0.004, 1.9, 2.2, 0.81, LOW, 1, M.oak);
  // locker forward of the stairs
  T.wall(2.15, s8 + 0.02, mid, SOLE, LOW, 1, M.oak); H.wallS(s8 + 0.012, 2.15, 2.3, SOLE, LOW, -1, M.oak);
  fronts(H, M, 'u', 2.15, 1, [s8 + 0.05, 8.79, mid - 0.02], [SOLE + 0.1, LOW - 0.04], M.oak, (i) => (i ? 'barL' : 'barR'), { vert: true }); T.kick(2.15, s8 + 0.02, mid, 1);
  // outboard: low cupboard, desk with its lit mirror and a cube to sit on, cream overhead lockers (YACHT dressing-room photo)
  H.box(3.45, T.out(5.86, 6.85, 0.6), 5.86, 6.85, 0.64, 0.68, M.oak); H.box(3.5, T.out(5.86, 6.85, SOLE), 5.86, 6.85, SOLE, 0.64, M.oak); fronts(H, M, 'u', 3.5, -1, [5.87, 6.36, 6.84], [SOLE + 0.1, 0.632], M.oak, (i) => (i ? 'barL' : 'barR')); T.kick(3.5, 5.86, 6.85, -1);
  H.box(3.18, T.out(6.85, 7.78, 0.6), 6.85, 7.78, 0.64, 0.68, M.oak); H.box(3.3, T.out(6.85, 7.78, 0.5), 6.89, 7.76, 0.52, 0.64, M.oak); fronts(H, M, 'u', 3.3, -1, [6.9, 7.75], [0.525, 0.637], M.oak, () => 'knob');
  H.box(3.45, T.out(6.85, 6.9, SOLE), 6.85, 6.88, SOLE, 0.64, M.oak);
  const uM = T.out(6.95, 7.7, 0.75); T.mirror(uM - 0.012, 6.97, 7.68, 0.76, 1.38); T.reader(uM - 0.14, 1.22, 7.72, -1); T.socket('u', T.out(5.9, 6.8, 0.8) - 0.005, -1, 5.94, 0.74);
  lathe(K, sd * 3.35, 0.68, 7.62, [[0.03, 0], [0.034, 0.09], [0.026, 0.1]], M.counter, 10); for (const [i, c] of [0x31506b, 0xb35c33, 0x2b241f].entries()) K.rod([sd * 3.35, 0.7, 7.62], [sd * (3.33 + i * 0.02), 0.86, 7.6 + i * 0.015], 0.004, M.satin(c), { seg: 4 }); K.rbox(sd * 3.24, sd * 3.48, 7.12, 7.44, 0.68, 0.692, M.satin(0x9ea3a8), 0.004); books(K, M, sd * 3.62, 0.68, 6.2, sd, 3, true);
  H.box(3.5, T.out(5.86, 7.78, 1.45) + 0.02, 5.84, 7.78, 1.45, ceilY(7) - 0.005, M.white); fronts(H, M, 'u', 3.5, -1, [5.85, 6.48, 7.12, 7.775], [1.478, ceilY(7) - 0.012], M.white, () => 'knob');
  H.box(3.48, 3.52, 5.84, 7.78, 1.43, 1.47, M.oak); H.box(3.53, 3.545, 5.9, 7.74, 1.44, 1.452, M.lamp);
  const cube = (d, y0, y1, m, r) => soft(K, filletAll([[2.76, 7.07], [3.16, 7.07], [3.16, 7.47], [2.76, 7.47]], 0.06).map(([u, s]) => [sd * (u + (u > 2.96 ? -d : d)), s + (s > 7.27 ? -d : d)]), y0, y1, m, r);
  cube(0.03, SOLE, SOLE + 0.05, M.black, 0.01); cube(0, SOLE + 0.05, SOLE + 0.43, M.fabricDark, 0.04); cube(-0.004, SOLE + 0.335, SOLE + 0.347, M.satin(0x8b7d70), 0.004);
  // hanging lockers with a white band and knobs across them
  const loc = T.out(7.8, 9.22, SOLE);
  H.wallU(3.17, 7.78, mid, SOLE, ceilY(8.5), -1, M.oak); T.endWall(7.78, 3.17, -1, M.oak); T.kick(3.17, 7.78, mid, -1);
  const ld = [7.79, 8.27, 8.76, mid - 0.02], gr = { vert: true }; fronts(H, M, 'u', 3.17, -1, ld, [SOLE + 0.1, 0.97], M.oak, () => null, gr); fronts(H, M, 'u', 3.17, -1, ld, [0.97, 1.05], M.white, () => 'knob'); fronts(H, M, 'u', 3.17, -1, ld, [1.05, 1.86], M.oak, () => null, gr);
  if (loc < 3.2) throw new Error('cruisingcat48: lockers outside the hull');
  T.drape(6.86, 1.42);
  for (const [u, s] of [[2.85, 5.98], [2.85, 7.4], [2.85, 8.6]]) T.lamp(u, s);
  T.hatch(3.02, 3.48, 6.25, 6.77);
  T.bulk(mid, [[2.15, SOLE], [2.15, LOW], [SIDE, LOW], [SIDE, ceilY(mid)]], M.oak2, [[2.27, 2.83, DOOR]]);

  // --- bathroom, s 9.25..11.27: long vanity inboard, walk-in shower outboard (photo 34; YACHT bathroom photo)
  const b0 = mid + 0.02, b1 = 11.27, yV = 0.8, yC = yV + 0.04;
  T.floor(2.2, b0 - 0.02, b1, M.sole);
  T.ceil(1.6, mid, b1);
  const bW = 9.292; H.wallS(bW, 1.55, 2.25, yV, ceilY(b0), 1, M.wet); H.wallS(bW, 2.25, 2.87, DOOR + 0.026, ceilY(b0), 1, M.wet); H.wallS(b0, 2.15, 2.25, SOLE, yC, 1, M.wet);
  T.endWall(mid + 0.008, 2.85, 1, M.wet); T.endWall(b1 - 0.008, 3.0, -1, M.wet);
  T.wall(2.2, b0, b1, SOLE, yV, 1, M.greige); fronts(H, M, 'u', 2.2, 1, [b0 + 0.005, 9.78, 10.27, 10.76, b1 - 0.015], [SOLE + 0.1, 0.36, yV - 0.006], M.greige, () => 'edge'); T.kick(2.2, b0, b1, 1);
  H.rbox(1.57, 2.235, b0 - 0.012, b1, yV, yC, M.quartz, 0.01);                                  // cream quartz (YACHT bathroom photo)
  T.wall(1.6, b0, b1, yC, null, 1, M.wet);
  // three mirror-fronted cupboards, an open oak niche at the end, light under them
  H.box(1.6, 1.7, 9.4, 10.87, 1.14, 1.84, M.greige); for (const [a, b] of [[9.4, 9.89], [9.89, 10.38], [10.38, 10.87]]) { H.box(1.7, 1.712, a + 0.003, b - 0.003, 1.142, 1.838, M.steel); H.quad([[1.7135, 1.146, a + 0.006], [1.7135, 1.146, b - 0.006], [1.7135, 1.834, b - 0.006], [1.7135, 1.834, a + 0.006]], M.mirror, { face: [1, 0, 0] }); }
  for (const [a, b, c, d] of [[10.875, 11.2, 1.14, 1.16], [10.875, 11.2, 1.82, 1.84], [10.875, 11.2, 1.48, 1.495], [10.875, 10.89, 1.16, 1.82], [11.185, 11.2, 1.16, 1.82]]) H.box(1.602, 1.71, a, b, c, d, M.oak);
  for (const [s, yy, c, h] of [[10.95, 1.16, 0xe9e4da, 0.15], [11.02, 1.16, 0x50656c, 0.12], [11.11, 1.16, 0xc9a56a, 0.17], [10.97, 1.495, 0xc7bbb5, 0.12], [11.06, 1.495, 0xe9e4da, 0.16]]) lathe(K, sd * 1.655, yy, s, [[0.025, 0], [0.026, h * 0.7], [0.01, h * 0.8], [0.011, h]], M.satin(c), 8);
  H.box(1.62, 1.66, 9.4, 11.18, 1.122, 1.136, M.lamp);
  H.wallS(b1 - 0.012, 1.6, 2.48, yC, ceilY(b1), -1, M.wet); T.socket('s', b1 - 0.014, -1, 1.85, 0.98); T.socket('s', bW + 0.002, 1, 1.95, 1.05);
  T.basin(1.78, 2.13, 9.68, 10.86, yC, 0.11); tap(K, M, sd * 1.7, yC, 10.27, [sd, 0], 0.22, 0.2);
  lathe(K, sd * 1.72, yC, 11.0, [[0.032, 0], [0.034, 0.11], [0.011, 0.13], [0.011, 0.16]], M.satin(0xc9a56a), 10); lathe(K, sd * 1.72, yC, 9.52, [[0.034, 0], [0.038, 0.1], [0.032, 0.1], [0.03, 0.02], [0, 0.02]], M.white, 10); for (const d of [-0.012, 0.014]) K.rod([sd * 1.72, yC + 0.03, 9.52 + d], [sd * 1.73, yC + 0.2, 9.52 + d * 2], 0.005, M.satin(d < 0 ? 0x7fb2ff : 0xc7bbb5), { seg: 5 });
  K.rbox(sd * 1.95, sd * 2.15, 11.0, 11.2, yC, yC + 0.05, M.towel, 0.015); K.rbox(sd * 1.96, sd * 2.14, 11.01, 11.19, yC + 0.05, yC + 0.095, M.linen, 0.015);
  // shower: glass, duckboard, bar mixer, moulded ledge at the forward end, towels on the glass
  T.floor((s) => (s < 10.6 ? 2.88 : 2.88 + ((s - 10.6) * 0.22) / 0.65), b0, b1 - 0.02, M.greige, SOLE + 0.01); T.duckboard(2.95, 3.38, 9.4, 10.62); soft(K, [[3.4, b0 + 0.03], [T.out(b0, 10.8, 0.4) + 0.02, b0 + 0.03], [T.out(b0, 10.8, 0.4) + 0.02, 10.8], [3.4, 10.8]].map(([u, s]) => [sd * u, s]), SOLE, 0.4, M.counter, 0.03);   // moulded bench along the hull side (YACHT bathroom photo)
  for (const [p, q] of [[[2.87, b0 + 0.6], [2.87, 10.6]], [[2.87, 10.6], [3.1, 11.25]]]) { H.quad([[p[0], SOLE, p[1]], [q[0], SOLE, q[1]], [q[0], 1.84, q[1]], [p[0], 1.84, p[1]]], M.showerGlass); K.rod([sd * p[0], SOLE + 0.015, p[1]], [sd * q[0], SOLE + 0.015, q[1]], 0.01, M.steel, { seg: 5 }); }
  H.box(2.862, 2.878, b0 + 0.592, b0 + 0.608, SOLE, 1.84, M.steel); H.rod([2.87, 1.84, b0], [2.87, 1.84, 10.6], 0.01, M.steel, { seg: 6 }); H.rod([2.87, 1.84, 10.6], [3.1, 1.84, 11.25], 0.01, M.steel, { seg: 6 });
  T.towel(2.862, 10.22, 1.12, -1, M.towel, 0.34); T.showerHead(3.25, 10.1, [3.2, mid + 0.008, 1]); soft(K, [[3.16, 10.78], [T.out(10.75, 11.2, 0.35), 10.78], [T.out(10.75, 11.2, 0.35), 11.24], [3.3, 11.24]].map(([u, s]) => [sd * u, s]), SOLE, 0.36, M.counter, 0.02);
  for (const [s, c] of [[10.95, 0xe9e4da], [11.04, 0x50656c]]) lathe(K, sd * 3.45, 0.36, s, [[0.03, 0], [0.032, 0.14], [0.012, 0.16], [0.012, 0.19]], M.satin(c), 8);
  T.lamp(2.5, 9.7); T.lamp(2.5, 10.8); T.lamp(1.95, 9.8); T.lamp(1.95, 10.8); T.hatch(2.75, 3.2, 10.52, 11.1);
  T.bulk(b1, [[2.2, SOLE], [2.2, ceilY(b1)]], M.oak2, [[2.5, 2.97, DOOR]]);

  // --- separate WC, s 11.27..12.17 (no photograph found: fittings as in the bathroom)
  forepeak(K, M, T, sd, b1, 2.36);
  T.toilet(2.7, 11.72, true);
  for (const [u0, u1] of [[2.38, 2.62], [3.16, T.out(11.9, 12.15, 0.5)]]) { H.box(u0, u1, 11.8, 12.15, SOLE, 0.72, M.oak); H.box(u0 - 0.005, u1 + 0.005, 11.785, 12.16, 0.72, 0.745, M.counter); fronts(H, M, 's', 11.8, -1, [u0 + 0.01, u1 - 0.01], [SOLE + 0.08, 0.715], M.oak, () => 'knob'); }
  lathe(K, sd * 2.5, 0.745, 11.98, [[0.04, 0], [0.05, 0.06], [0.034, 0.12]], M.counter, 10); sprig(K, M.satin(0x6f8459), sd * 2.5, 0.85, 11.98, 0.08, 0.14, 10);
  T.roll(2.42, 0.6, 11.55, 1); T.hatch(2.9, 3.2, 11.57, 11.87); T.lamp(2.6, 11.6);
}

/** Small compartment ahead of the last bulkhead: floor, ceiling, inboard wall and forward bulkhead. */
function forepeak(K, M, T, sd, s0, u) {
  const s1 = 12.17, H = T.H;
  T.floor(u, s0, s1); T.ceil(u, s0, s1);
  T.wall(u, s0, s1, SOLE, null, 1, M.wet);
  H.wallS(s0 + 0.012, u, 2.5, SOLE, ceilY(s0), 1, M.wet); T.endWall(s0 + 0.012, 3.03, 1, M.wet);
  T.bulk(s1, [[u, SOLE], [u, ceilY(s1)]], M.liner2); for (const x of [2.65, 3.0]) T.seamS(s1, x, 0.9, ceilY(s1), -1);
}

/** Starboard hull: aft cabin, two heads back to back, forward cabin with a third head in the forepeak. */
function guestHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, a0 = 2.46, aft = 5.53, mid = 9.25, q = 2.13;

  // --- aft cabin, s 2.46..5.53, berth head in an alcove beneath the cockpit settee and helm (photo 35)
  T.floor(2.07, a0, aft);
  T.ceil(COAM, 2.86, aft);
  H.floor(1.2, 2.07, a0, aft, BED, M.oak, { walk: false });
  H.ceil(1.2, COAM, 2.86, aft, ALC, M.liner);
  H.wallU(1.215, a0, aft, BED, ALC, 1, M.liner);
  T.wall(COAM, 2.86, aft, ALC, null, 1, M.liner); for (const s of [3.7, 4.6]) T.seam(COAM, s, ALC + 0.08, ceilY(s) - 0.01);
  H.box(COAM - 0.02, COAM + 0.03, 2.86, aft, ALC - 0.01, ALC + 0.07, M.oak);
  H.box(COAM - 0.06, COAM - 0.03, 3.5, 5.1, ALC - 0.012, ALC, M.lamp);
  T.wall(2.07, 2.97, aft, SOLE, BED, 1, M.oak); T.kick(2.07, 2.985, aft, 1);
  for (const [a, b] of [[2.97, 3.48], [5.15, aft]]) { H.box(1.2, 2.06, a, b, BED, BED + 0.14, M.oak); fronts(H, M, 'u', 2.07, 1, [a + 0.02, b - 0.02], [SOLE + 0.1, 0.27, BED - 0.01], M.oak, () => 'knob'); }
  T.berth({ u0: 1.22, u1: 3.28, s0: 3.5, s1: 5.13, f0: 3.86, f1: 4.78, uBase: 2.07, cloth: M.throwNavy, cushions: [M.pillowSea, M.pillowCream, M.pillowSea], bolster: true });
  T.wash(1.215, 3.52, 5.11, BED + 0.66, ALC); lamp(K, M, sd * 1.5, BED + 0.14, 3.24, 0.9); T.reader(1.31, 1.12, 3.66, 1); T.reader(1.31, 1.12, 4.96, -1); T.socket('u', 1.218, 1, 5.32, 0.78); books(K, M, sd * 1.6, BED + 0.14, 5.33, sd, 3, true);
  // lockers across the aft end, and the little window that looks out under the cockpit seat
  const uo = T.out(a0, 2.97, SOLE), yL = SOLE + 0.844;
  H.box(2.12, uo, a0, 2.97, SOLE, SOLE + 0.83, M.oak); H.wallS(2.969, 2.065, 2.14, SOLE, SOLE + 0.84, 1, M.oak); H.box(1.2, 2.07, a0, 2.97, BED, SOLE + 0.83, M.oak);
  H.box(2.04, T.out(a0, 2.99, 0.79) + 0.04, 2.43, 2.995, SOLE + 0.815, yL, M.oak); H.box(1.2, 2.04, 2.43, 2.97, SOLE + 0.815, yL - 0.001, M.oak);
  fronts(H, M, 's', 2.97, 1, [2.13, 2.5, 2.95, 3.38, uo - 0.01], [SOLE + 0.1, SOLE + 0.81], M.oak, () => 'knob'); kick(K, M, [[uo, 2.97], [2.1, 2.97]], SOLE);
  H.sheet(a0, [[1.2, 0.79], [T.out(a0, a0, 0.79) + 0.05, 0.79], [T.out(a0, a0, ALC) + 0.05, ALC], [1.2, ALC]], M.liner2, { holes: [[[2.05, 1.09], [2.58, 1.09], [2.58, 1.29], [2.05, 1.29]]] });
  plate(K, [Math.min(sd * 2.02, sd * 2.61), 1.06, a0 + 0.001], [1, 0, 0], [0, 1, 0], rounded(0, 0.59, 0, 0.26, 0.06), -0.016, M.black, [rounded(0.03, 0.56, 0.03, 0.23, 0.04)]);
  H.box(1.2, T.out(a0, 2.86, ALC) + 0.03, a0 - 0.01, 2.86, ALC, ALC + 0.02, M.liner);       // soffit under the seat and deck steps
  H.sheet(2.86, [[COAM, ALC], [T.out(2.86, 2.86, ALC) + 0.04, ALC], [T.out(2.86, 2.86, 1.75) + 0.04, ceilY(2.86)], [COAM, ceilY(2.86)]], M.liner2);
  H.box(2.1, 3.5, 2.8, 2.815, ALC - 0.012, ALC, M.lamp); drape(K, M, [sd * 2.66, a0 + 0.07], [sd * 2.84, a0 + 0.07], yL + 0.005, ALC - 0.06, { tie: 1.0, deep: 0.05, pleats: 3 });
  lathe(K, sd * 3.1, yL, 2.7, [[0.05, 0], [0.065, 0.05], [0.045, 0.12], [0.05, 0.14]], M.satin(0xb9a894), 12); sprig(K, M.satin(0xc9a765), sd * 3.1, yL + 0.12, 2.7, 0.1, 0.2, 12); books(K, M, sd * 2.36, yL, 2.74, sd, 4, true); bowl(K, M.wicker, sd * 1.75, yL, 2.74, 0.13, 0.14);
  T.rail(2.98, aft, 0.86, 0.06); T.cornice(2.87, aft); T.drape(3.4); T.drape(4.9); H.box(1.2, T.out(a0, a0 + 0.05, ALC - 0.05), a0, a0 + 0.045, ALC - 0.055, ALC - 0.002, M.oak);   // the batten carried across the aft wall
  for (const [u, s] of [[2.4, 4.0], [3.2, 3.6], [2.8, 5.3]]) T.lamp(u, s);
  T.hatch(3.02, 3.52, 4.3, 4.8);
  T.bulk(aft, [[2.07, SOLE], [2.07, BED], [1.2, BED], [1.2, ALC], [COAM, ALC], [COAM, ceilY(aft)]], M.oak2, [[2.32, 3.17, DOOR]]); T.socket('s', aft - 0.002, -1, 2.2, 1.05, 'label');

  // --- passage, s 5.53..9.25, with a lobby at each end for the cabin it serves
  T.floor(q, aft, mid);
  T.ceil(q, aft, SLOT[0], 2.8); T.ceil(SIDE, SLOT[0], mid, 2.8);
  T.ceil(2.8, aft, mid);
  H.ceil(q, SIDE, SLOT[1], mid, LOW, M.liner); T.wall(SIDE, SLOT[1], mid, LOW, null, 1, M.liner);
  T.wall(q, aft, SS.s0, SOLE, null, 1, M.oak); upright(T.wall(q, SS.s1, SLOT[1], SOLE, Y.sole + 0.86, 1, M.oak)); T.wall(q, SLOT[1], mid, SOLE, LOW, 1, M.oak);
  H.wallS(SLOT[0], q, SIDE, ceilY(SLOT[0]) - 0.02, ceilY(SLOT[0]) + 0.02, 1, M.oak);
  // cupboards, and the washer-dryer behind its steel-ringed door
  fronts(H, M, 'u', q, 1, [aft + 0.04, 5.96, 6.39], [SOLE + 0.1, 1.12, 1.8], M.oak, (i) => (i ? 'barL' : 'barR'), { vert: true }); fronts(H, M, 'u', q, 1, [8.45, 8.84, mid - 0.04], [SOLE + 0.1, 1.12, 1.79], M.oak, (i) => (i ? 'barL' : 'barR'), { vert: true });
  H.rbox(q - 0.01, q + 0.014, 7.67, 8.18, SOLE + 0.1, SOLE + 0.97, M.white, 0.01); K.add(new THREE.TorusGeometry(0.18, 0.018, 6, 24).rotateY(Math.PI / 2).translate(sd * (q + 0.016), SOLE + 0.5, -7.925), M.steel); H.rod([q + 0.012, SOLE + 0.5, 7.925], [q + 0.022, SOLE + 0.5, 7.925], 0.17, M.darkGlass, { seg: 20 }); pic(K, M, 'audio', 't', sd * (q + 0.0155), sd, 7.9, 8.14, SOLE + 0.82, SOLE + 0.91);
  T.kick(q, aft, SS.s0, 1); T.kick(q, SS.s1, mid, 1); T.kick(2.8, 6.1, 8.68, -1); for (const s of [6.95, 7.83]) T.seam(2.785, s, SOLE, ceilY(s), -1, M.gap);
  for (const [s, yt] of [[6.42, 1.76], [8.4, 1.76]]) {                                     // lobby doors across the passage
    const top = s < 7 ? ceilY(s) : LOW;
    H.sheet(s, [[q, SOLE], [2.8, SOLE], [2.8, ceilY(s)], [SIDE, ceilY(s)], [SIDE, top], [q, top]], M.oak2, { holes: [[[2.26, SOLE + 0.02], [2.76, SOLE + 0.02], [2.76, yt], [2.26, yt]]] });
    for (const u of [2.26, 2.76]) H.box(u - 0.012, u + 0.012, s - 0.025, s + 0.025, SOLE, yt, M.oak); H.box(2.248, 2.772, s - 0.025, s + 0.025, yt, yt + 0.024, M.oak);
  }
  T.lamp(2.5, 5.95); T.lamp(2.68, 7.4); T.lamp(2.68, 8.0); T.lamp(2.68, 8.9); tube(K, [[sd * 2.785, 1.0, 7.1], [sd * 2.735, 1.0, 7.1], [sd * 2.735, 1.0, 7.75], [sd * 2.785, 1.0, 7.75]], 0.012, M.steel, { bend: 0.03 });   // grab rail (estimated)

  // two heads back to back outboard of it, each entered across a cut corner. No photograph of them was found:
  // layout from the plan, fittings as in the owner's bathroom
  T.screen([2.8, 6.07], [2.8, 8.7], M.oak, M.wet);
  T.screen([3.27, aft], [2.8, 6.07], M.oak, M.wet, DOOR); T.screen([2.8, 8.7], [3.27, mid], M.oak, M.wet, DOOR);
  for (const r of [[3.27, aft + 0.03], [2.8, 6.07], [2.8, 8.7], [3.27, mid - 0.03]]) H.box(r[0] - 0.02, r[0] + 0.02, r[1] - 0.02, r[1] + 0.02, SOLE, ceilY(7), M.oak);
  T.bulk(7.38, [[2.8, SOLE], [2.8, ceilY(7.38)]], M.liner2); T.endWall(7.375, 2.82, -1, M.wet); T.endWall(7.385, 2.82, 1, M.wet);
  T.endWall(aft + 0.012, 3.27, 1, M.wet); T.endWall(mid - 0.012, 3.27, -1, M.wet);
  T.toilet(3.27, 5.78, false); T.vanity(3.4, 6.22, 6.68); T.roll(T.out(5.9, 6.1, 0.6) - 0.06, 0.6, 6.09, -1);
  T.toilet(3.27, 8.56, true); T.vanity(3.4, 8.06, 8.52); T.roll(T.out(8.6, 8.8, 0.6) - 0.06, 0.6, 8.64, -1);
  for (const [a, b, g, wall] of [[6.74, 7.36, 6.74, [3.2, 7.375, -1]], [7.4, 8.0, 8.0, [3.2, 7.385, 1]]]) {
    T.floor(2.82, a, b, M.greige, SOLE + 0.01); T.duckboard(2.92, T.out(a, b, SOLE) - 0.03, a + 0.06, b - 0.04);
    H.sheet(g, [[2.82, SOLE + 0.01], [2.82, 1.84], [3.3, 1.84], [3.3, SOLE + 0.01]], M.showerGlass); K.rod([sd * 3.3, SOLE + 0.01, g], [sd * 3.3, 1.84, g], 0.01, M.steel, { seg: 6 }); K.rod([sd * 2.82, 1.84, g], [sd * T.out(g, g, 1.7), 1.84, g], 0.01, M.steel, { seg: 6 });
    T.showerHead(3.3, (a + b) / 2, wall);
  }
  for (const [a, b] of [[6.24, 6.66], [8.08, 8.5]]) {                                      // mirror cupboard over each basin
    const u = T.out(a, b, 1.04) - 0.03; T.mirror(u, a, b, 1.04, 1.62); H.box(u - 0.1, u, a - 0.02, b + 0.02, 1.66, 1.675, M.oak);
    for (const [k, c] of [0xe9e4da, 0x50656c, 0xc9a56a].entries()) lathe(K, sd * (u - 0.05), 1.675, a + 0.06 + k * 0.08, [[0.022, 0], [0.023, 0.07 + k * 0.015], [0.01, 0.09 + k * 0.015]], M.satin(c), 8);
  }
  T.towel(2.815, 6.42, 1.2, 1, M.towel, 0.28); T.towel(2.815, 8.3, 1.2, 1, M.towel, 0.28); for (const s of [6.2, 8.55]) T.seam(2.815, s, SOLE, ceilY(s), 1);
  T.lamp(3.15, 6.2); T.lamp(3.15, 8.55); T.hatch(3.2, 3.48, 6.4, 6.68); T.hatch(3.2, 3.48, 8.1, 8.4);
  T.bulk(mid, [[q, SOLE], [q, LOW], [SIDE, LOW], [SIDE, ceilY(mid)]], M.oak2, [[2.4, 3.2, 1.76]]);

  // --- forward cabin, s 9.25..11.48 (no photograph found: finished like the aft cabin)
  const b0 = mid + 0.02, b1 = 11.48, uW = 0.93;
  T.floor(2.2, b0 - 0.02, b1);
  T.ceil(uW, mid, b1);
  H.floor(uW, 2.22, b0, b1, BED, M.oak, { walk: false });
  T.wall(2.22, b0, b1, SOLE, BED, 1, M.oak); T.kick(2.22, b0, b1, 1);
  T.wall(uW, b0, b1, BED, null, 1, M.liner); for (const s of [10.0, 10.75]) T.seam(uW, s, 1.58, ceilY(s) - 0.01);
  H.wallS(b0, uW, SIDE, BED, ceilY(b0), 1, M.oak); H.wallS(b0, 2.13, 2.39, SOLE, ceilY(b0), 1, M.oak);
  H.wallS(b1 - 0.012, uW, 2.22, BED, ceilY(b1), -1, M.oak);
  for (const [a, b] of [[b0, 9.6], [11.15, b1]]) { H.box(uW, 2.2, a, b, BED, BED + 0.14, M.oak); fronts(H, M, 'u', 2.22, 1, [a + 0.02, b - 0.02], [SOLE + 0.1, 0.27, BED - 0.01], M.oak, () => 'knob'); }
  T.berth({ u0: 1.0, u1: 3.0, s0: 9.62, s1: 11.13, f0: 9.95, f1: 10.75, uBase: 2.22, cloth: M.throwNavy, cushions: [M.pillowSage, M.pillowCream, M.pillowSage] });
  H.box(3.3, T.out(9.3, 9.78, SOLE), b0, 9.78, SOLE, ceilY(9.6) - 0.005, M.oak); fronts(H, M, 'u', 3.3, -1, [b0 + 0.02, 9.77], [SOLE + 0.1, 1.05, 1.82], M.oak, (i, j) => (j ? 'barL' : 'barL'), { vert: true }); T.kick(3.3, b0, 9.78, -1);   // hanging locker
  T.rail(9.79, b1, 0.86, 0.14); T.cornice(9.79, b1); T.drape(9.9); T.drape(11.0);
  H.box(uW + 0.005, uW + 0.18, 9.3, 11.46, 1.36, 1.38, M.oak); T.wash(uW, 9.65, 11.1, BED + 0.66, 1.36); H.box(uW + 0.17, uW + 0.18, 9.3, 11.46, 1.38, 1.4, M.oak);   // lit shelf over the headboard
  books(K, M, sd * (uW + 0.16), 1.38, 9.4, sd, 5); lathe(K, sd * (uW + 0.09), 1.38, 11.2, [[0.035, 0], [0.05, 0.06], [0.03, 0.13], [0.034, 0.14]], M.satin(0x50656c), 10); bowl(K, M.wicker, sd * (uW + 0.09), 1.38, 10.9, 0.07, 0.07);
  for (const [s, d] of [[9.44, 1], [11.31, -1]]) { lamp(K, M, sd * 1.3, BED + 0.14, s, 0.85); T.reader(1.09, 1.08, s + d * 0.3, d); T.socket('u', uW + 0.002, 1, s, 0.75); }
  lathe(K, sd * 3.42, 0.86, 11.2, [[0.03, 0], [0.045, 0.04], [0.03, 0.1]], M.counter, 10);
  for (const [u, s] of [[1.7, 9.9], [1.7, 10.9], [2.7, 9.6], [2.7, 11.3]]) T.lamp(u, s);
  T.hatch(2.7, 3.2, 10.52, 11.1);
  T.bulk(b1, [[2.2, SOLE], [2.2, ceilY(b1)]], M.oak2, [[2.53, 3.0, DOOR]]);

  // --- its head in the forepeak, s 11.48..12.17 (fittings estimated)
  forepeak(K, M, T, sd, b1, 2.38);
  H.box(2.39, 2.6, 11.75, 12.15, SOLE + 0.1, SOLE + 0.78, M.greige); fronts(H, M, 'u', 2.6, 1, [11.76, 12.14], [SOLE + 0.12, SOLE + 0.775], M.greige, () => 'edge'); H.rbox(2.385, 2.635, 11.73, 12.16, SOLE + 0.78, SOLE + 0.82, M.counter, 0.01);
  T.basin(2.4, 2.62, 11.8, 12.1, SOLE + 0.82, 0.09); K.rod([sd * 2.4, SOLE + 1.02, 11.95], [sd * 2.5, SOLE + 1.0, 11.95], 0.011, M.steel, { seg: 8 }); T.mirror(2.383, 11.78, 12.12, 1.0, 1.6, 1);
  T.toilet(3.02, 11.72, true); T.towel(2.384, 11.6, 1.15, 1, M.towel, 0.12);
  T.showerHead(2.8, 11.9);
  T.hatch(2.6, 2.9, 11.57, 11.83); T.lamp(3.05, 11.6);
}

/** Waterplane outlines just inside each hull: keeps the viewer's sea out of the cabins, whose soles are below the waterline. */
export function dryOutlines() {
  const ss = range(2.3, 12.4, 0.4);
  return [-1, 1].map((sd) => [...ss.map((s) => [sd * (C - wl(s) - 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C + wl(s) - 0.01), s])]);
}
