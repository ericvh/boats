// Building blocks of the hull rooms: walls, floors and ceilings that follow the hull, berths, heads and small fittings.
// They are the Cruising cat 48's (../cruisingcat48/interior.js), set to this boat's lines; bed() is her own.
// In the hulls, u is the distance from the boat centreline (|t|).

import { C, SOLE, BED, CHINE, wl, tLin, ceilY } from './lines.js';
import { tap, filletAll, shrink, lid, tube, lathe, plate, rounded, pic, kick, pillow, drape, spot, solid, soft, fronts, upright } from '../cruisingcat48/parts.js';
import { range, uniq } from '../cruisingcat50/util.js';

const PIPING = '#4a5560';          // on the bed linen

/** Heights at which to follow the lining from y0 to y1, with the step along the hull among them. */
const heights = (y0, y1) => uniq([...range(y0, y1, 0.2), ...CHINE.filter((y) => y > y0 && y < y1), CHINE[1] - 0.001].filter((y) => y >= y0 && y <= y1));

/** Inboard wall of the hull rooms, following the hull as it grows fine forward. */
export const inner = (s) => Math.max(1.88, C - wl(s) + 0.07);

export function tools(K, M, sd) {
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
    /** Ceiling ribbon under the side deck, from uIn to uOut (or the lining), with the joints of its panels every 0.6 m. */
    ceil(uIn, s0, s1, uOut, mat = M.liner) {
      const ss = range(s0, s1, 0.4), u = (s) => (typeof uIn === 'number' ? uIn : uIn(s));
      K.band(ss.map((s) => [sd * u(s), ceilY(s), s]), ss.map((s) => [sd * (uOut ?? tLin(s, ceilY(s)) + 0.03), ceilY(s), s]), mat, { face: [0, -1, 0] });
      for (let s = s0 + 0.6; s < s1 - 0.25; s += 0.6) {
        const i = Math.min(ss.length - 2, ss.findIndex((x) => x > s) - 1), f = (s - ss[i]) / (ss[i + 1] - ss[i]), y = ceilY(ss[i]) + (ceilY(ss[i + 1]) - ceilY(ss[i])) * f - 0.0015;
        H.quad([[u(s), y, s], [uOut ?? tLin(s, y), y, s], [uOut ?? tLin(s, y), y, s + 0.006], [u(s), y, s + 0.006]], M.dim, { face: [0, -1, 0] });
      }
    },
    /** Fore-and-aft wall at u (a number, or a function of s) from y0 up to the deckhead (or a fixed y1). dir +1 faces outboard. */
    wall(u, s0, s1, y0, y1, dir, mat) {
      if (typeof y1 === 'number' && typeof u === 'number') return H.wallU(u, s0, s1, y0, y1, dir, mat);
      const ss = range(s0, s1, 0.4), at = (s) => sd * (typeof u === 'number' ? u : u(s));
      return K.band(ss.map((s) => [at(s), y0, s]), ss.map((s) => [at(s), y1 ?? ceilY(s), s]), mat, { face: [sd * dir, 0, 0] });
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
      for (const yy of heights(y0, y1).reverse()) pts.push([tLin(s, yy) + 0.012, yy]);
      H.sheet(s, pts, mat, { holes: doors.map(([a, b, yt, yb = y0 + 0.02]) => [[a, yb], [b, yb], [b, yt], [a, yt]]) });
      for (const [a, b, yt, yb = y0] of doors) {                     // oak door frame gives the bulkhead its thickness
        for (const u of [a, b]) H.box(u - 0.012, u + 0.012, s - 0.03, s + 0.03, yb, yt, M.oak);
        H.box(a - 0.012, b + 0.012, s - 0.03, s + 0.03, yt, yt + 0.024, M.oak);
      }
    },
    /** Athwartships wall from uIn out to the hull, its edge following the curve of the lining. dir +1 faces forward. */
    endWall(s, uIn, dir, mat) {
      const ys = heights(SOLE, ceilY(s));
      if (mat === M.oak) return H.sheet(s, [[uIn, ceilY(s)], [uIn, SOLE], ...ys.map((y) => [tLin(s, y) + 0.008, y])], mat);      // so that the grain runs straight
      K.band(ys.map((y) => [sd * uIn, y, s]), ys.map((y) => [sd * (tLin(s, y) + 0.008), y, s]), mat, { face: [0, 0, -dir] });   // world z points aft
    },
    /** Glass across a shower at s from u0 to u1, or out to the lining if u1 is left out. */
    glass(s, u0, u1, y = SOLE) {
      const g = u1 ? [[u0, y], [u1, y], [u1, 1.82], [u0, 1.82]] : [[u0, 1.82], [u0, y], ...heights(y, 1.82).map((yy) => [tLin(s, yy) - 0.004, yy])];
      H.sheet(s, g, M.showerGlass); H.rod([u0, 1.82, s], [u1 ?? tLin(s, 1.82), 1.82, s], 0.01, M.steel, { seg: 6 }); H.rod([u1 ?? u0, y, s], [u1 ?? u0, 1.82, s], 0.01, M.steel, { seg: 6 });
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
    /** Strip light under a soffit at height y on a wall at u (dir: the side the room is on), and the warm wash it throws down the wall to y0. */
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
     * (f0..f1), on a platform at height y. Upholstered sides overhang an oak plinth that stops at uBase.
     */
    berth({ u0, u1, s0, s1, f0, f1, uBase, cloth, cushions = [], bolster = false, y = BED }) {
      const shape = (d, uFrom = u0) => {
        const k = u1 - 0.75, a = Math.max(uFrom, u0), at = (u, x, y) => (u <= k ? x : x + ((y - x) * (u - k)) / (u1 - 0.12 - k));
        const L = [[a, at(a, s0, f0) - d]]; if (a < k) L.push([k, s0 - d]);
        L.push([u1 - 0.12, f0 - d], [u1 + d, f0 + 0.14], [u1 + d, f1 - 0.14], [u1 - 0.12, f1 + d]); if (a < k) L.push([k, s1 + d]);
        L.push([a, at(a, s1, f1) + d]);
        return L;
      };
      const yB = y, yT = y + 0.2, S = (d, uFrom) => shape(d, uFrom).map(([u, s]) => [sd * u, s]), run = (d, u) => { const L = shape(d, u); return [L[0][1], L[L.length - 1][1]]; };
      if (uBase < u1) H.box(uBase - 0.02, u1 - 0.42, f0 + 0.05, f1 - 0.05, SOLE, yB, M.oak);
      soft(K, S(0), yB, yT + 0.012, M.fabricDark, 0.035);
      solid(K, S(-0.025), [[0, yT], [0, yT + 0.035], [0.012, yT + 0.055], [0.05, yT + 0.064]], M.linen, [0, 1]);
      const uq = u1 - 0.78; solid(K, S(0.014, uq), [[0.004, yB + 0.05], [0, yB + 0.07], [0, yT + 0.05], [0.016, yT + 0.072], [0.05, yT + 0.078]], cloth, [1, 1]);
      { const [a, b] = run(-0.06, u0 + 0.62); H.box(u0 + 0.62, u0 + 0.632, a, b, yT + 0.0635, yT + 0.0665, M.satin(PIPING)); H.box(u0 + 0.5, u0 + 0.62, a, b, yT + 0.0635, yT + 0.066, M.linen); }   // turned-down sheet with its piping
      const n = 3, hs = (s1 - s0 - 0.04) / n; for (let i = 0; i < n; i++) H.rbox(u0, u0 + 0.075, s0 + 0.02 + i * hs + 0.003, s0 + 0.02 + (i + 1) * hs - 0.003, yT, yT + 0.46, M.fabricDark, 0.03);   // headboard in three pads
      const w = (s1 - s0) / 2;
      for (const k of [0, 1]) H.rbox(u0 + 0.1, u0 + 0.46, s0 + 0.08 + k * w, s0 + w - 0.08 + k * w, yT + 0.045, yT + 0.18, M.linen, 0.06);
      if (bolster) { const sm = (s0 + s1) / 2; H.rod([u1 - 0.86, yT + 0.155, sm - 0.36], [u1 - 0.86, yT + 0.155, sm + 0.36], 0.08, M.linen, { seg: 12 }); }   // round bolster laid across the bed
      cushions.forEach((m, i) => pillow(K, M, m, sd * (u0 + 0.5), yT + 0.06, s0 + 0.3 + (i * (s1 - s0 - 0.6)) / Math.max(1, cushions.length - 1), sd * 90, i === 1 ? 0.4 : 0.44, 0.42, i === 1 ? 1.3 : 1));
    },
    /** Double berth lying fore and aft, its head at s0 against the after bulkhead, foot rounded. uBase: how far inboard its plinth can go. */
    bed({ u0, u1, s0, s1, uBase, cloth, cushions = [] }) {
      const yB = BED, yT = BED + 0.2, S = (d, a = s0) => filletAll([[u0 - d, a], [u1 + d, a], [u1 + d, s1 + d], [u0 - d, s1 + d]], [0, 0, 0, 0.22, 0.22]).map(([u, s]) => [sd * u, s]), m = (u0 + u1) / 2;
      H.box(uBase, u1 - 0.1, s0, s1 - 0.14, SOLE, yB, M.oak); fronts(H, M, 's', s1 - 0.14, 1, [uBase + 0.03, (uBase + u1 - 0.1) / 2, u1 - 0.13], [SOLE + 0.1, yB - 0.05], M.oak, () => 'bar');
      soft(K, S(0), yB, yT + 0.012, M.fabricDark, 0.035); solid(K, S(-0.025), [[0, yT], [0, yT + 0.035], [0.012, yT + 0.055], [0.05, yT + 0.064]], M.linen, [0, 1]);
      solid(K, S(0.012, s1 - 0.85), [[0.004, yB + 0.05], [0, yB + 0.07], [0, yT + 0.05], [0.016, yT + 0.072], [0.05, yT + 0.078]], cloth, [1, 1]);
      H.box(u0 + 0.02, u1 - 0.02, s0 + 0.62, s0 + 0.74, yT + 0.0635, yT + 0.066, M.linen); H.box(u0 + 0.02, u1 - 0.02, s0 + 0.74, s0 + 0.752, yT + 0.0635, yT + 0.0665, M.satin(PIPING));
      const w = (u1 - u0) / 3; for (let i = 0; i < 3; i++) H.rbox(u0 + i * w + 0.003, u0 + (i + 1) * w - 0.003, s0, s0 + 0.075, yT, yT + 0.52, M.fabricDark, 0.03);
      for (const k of [-1, 1]) H.rbox(m + k * 0.4 - 0.33, m + k * 0.4 + 0.33, s0 + 0.1, s0 + 0.48, yT + 0.045, yT + 0.18, M.linen, 0.06);
      cushions.forEach((c, i) => pillow(K, M, c, sd * (u0 + 0.35 + (i * (u1 - u0 - 0.7)) / Math.max(1, cushions.length - 1)), yT + 0.06, s0 + 0.5, 0, i === 1 ? 0.38 : 0.42, 0.42, i === 1 ? 1.3 : 1));
    },
    /** Toilet backing on to s0 (facing forward), on to s0 + .5 (facingAft), or on to the inboard wall at u0 (facing outboard, 'out'). */
    toilet(u0, s0, facing, y = SOLE) {
      const out = facing === 'out', aft = facing === true, d = aft ? -1 : 1, b = aft ? s0 + 0.5 : s0 - 0.1, um = u0 + 0.18;
      const at = (x, z) => (out ? [sd * (u0 + z), s0 + x] : [sd * (um + x), b + d * z]), pan = (k) => [[-0.17, 0], [-0.185, 0.2], [-0.15, 0.37], [-0.07, 0.45], [0.07, 0.45], [0.15, 0.37], [0.185, 0.2], [0.17, 0]].map(([x, z]) => at(x * k, 0.08 + z * k));
      solid(K, pan(1), [[0.07, y], [0.05, y + 0.16], [0.0, y + 0.35], [0, y + 0.385]], M.counter, [0, 1]);
      solid(K, pan(1.02), [[0, y + 0.39], [0, y + 0.408], [0.02, y + 0.418]], M.counter, [1, 1]);
      const p = at(-0.2, 0), q = at(0.2, 0.12), m = at(0, 0.06); K.rbox(Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1]), y, y + 0.78, M.counter, 0.03); K.rod([m[0], y + 0.78, m[1]], [m[0], y + 0.787, m[1]], 0.026, M.steel, { seg: 10 });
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
    /** Oak batten where the hull side meets the ceiling, following the deckhead. */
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
