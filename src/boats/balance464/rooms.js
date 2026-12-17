// Helpers for the hull rooms. u is the distance from the boat centreline (|t|), so one
// description serves either hull.

import * as THREE from 'three';
import { Y, Dr, sheer, tIn, tLin } from './lines.js';
import { range } from './hull.js';

export const SO = Y.hull;                        // hull sole
export const ceil = (s) => sheer(s) - 0.06;      // deckhead under the side decks
export const DOOR = 1.7;                         // top of the hull doorways (1.83 m clear)

/** Cabinet front let into a face at constant s ('s') : a thin dark reveal and a panel. dir = +1 faces aft, -1 forward. */
export function drawer(K, X, M, at, a, b, y0, y1, dir) {
  const f = dir > 0 ? [0, 0, 1] : [0, 0, -1], d = dir > 0 ? -1 : 1;
  const q = (m, at2, i) => K.quad([[a + i, y0 + i, at2], [b - i, y0 + i, at2], [b - i, y1 - i, at2], [a + i, y1 - i, at2]], m, { face: f });
  q(M.black, at + d * 0.003, 0); q(X.veneer, at + d * 0.006, 0.008);
}

/**
 * Companionway: four criss-cross treads between the saloon and a hull sole, as photographed.
 * lines = the nosings, each [|t| on the aft half, |t| on the forward half].
 */
export function stairs(K, M, X, sd, s0, s1, lines, uWall, cheekTop) {
  const H = K.side(sd), n = lines.length, rise = (Y.sole - SO) / n, mid = (a) => s0 + (s1 - s0) * a;
  const line = (l, d = 0) => [[l[0] + d, s0], [l[0] + d, mid(0.36)], [l[1] + d, mid(0.64)], [l[1] + d, s1]];
  for (let i = 0; i < n; i++) {
    const yT = Y.sole - rise * i, p = line(lines[i]);
    p[0][1] -= 0.006; p[3][1] += 0.006;                                               // close up to the side walls
    for (let k = 0; k < 3; k++) { // riser below each nosing, set back under the tread edge
      H.quad([[p[k][0] - 0.02, yT - rise - 0.02, p[k][1]], [p[k + 1][0] - 0.02, yT - rise - 0.02, p[k + 1][1]], [p[k + 1][0] - 0.02, yT - 0.02, p[k + 1][1]], [p[k][0] - 0.02, yT - 0.02, p[k][1]]], M.gel2, { face: [1, 0, 0] });
    }
    if (i) H.prism([...line(lines[i], -0.028), ...line(lines[i]).reverse()], yT - 0.03, yT + 0.001, X.nosing);
    if (i === n - 1) break;
    H.prism([...line(lines[i], -0.03), ...line(lines[i + 1], -0.02).reverse()], yT - rise - 0.025, yT - rise, X.sole, { walk: true });
  }
  H.box(lines[0][0] - 0.035, lines[0][0], s0, s1, Y.sole - 0.03, Y.sole + 0.001, X.nosing);
  // side walls, stepping down just behind the risers so nothing shows beside the treads
  for (const [s, dir, e] of [[s0 - 0.005, 1, 0], [s1 + 0.005, -1, 1]]) {
    const edge = (i) => Math.min(uWall - 0.01, lines[i][e] - 0.035), top = cheekTop[e];
    const pts = [[uWall, SO], [uWall, top], [edge(0), top]];
    for (let i = 0; i < n; i++) {
      if (i) pts.push([edge(i), Y.sole - rise * i - 0.028]);
      pts.push([edge(i), i === n - 1 ? SO : Y.sole - rise * (i + 1) - 0.028]);
    }
    if (lines[n - 1][e] > uWall) H.quad([[uWall - 0.01, SO, s], [lines[n - 1][e] - 0.02, SO, s], [lines[n - 1][e] - 0.02, SO + rise, s], [uWall - 0.01, SO + rise, s]], M.gel2);
    H.sheet(s, pts, M.liner2);
  }
  const hs = s1 - 0.03;                                                              // handrail
  H.rod([uWall - 0.1, 1.0, hs], [lines[0][0] + 0.2, 1.75, hs], 0.015, M.black);
  H.rod([uWall - 0.1, 1.0, hs], [uWall - 0.1, 0.98, s1 + 0.004], 0.012, M.black); H.rod([lines[0][0] + 0.2, 1.75, hs], [lines[0][0] + 0.2, 1.74, s1 + 0.004], 0.012, M.black);
}

export function tools(K, M, X, sd) {
  const H = K.side(sd);
  const fn = (u) => (typeof u === 'function' ? u : () => u);
  const T = {
    H,
    /** Sole from uIn out to the topsides (or to uOut). */
    floor(uIn, s0, s1, mat = X.sole, y = SO) {
      const ss = range(s0, s1, 0.3), u = fn(uIn);
      K.band(ss.map((s) => [sd * u(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { walk: true, face: [0, 1, 0] });
    },
    ceil(uIn, s0, s1) {
      const ss = range(s0, s1, 0.3), u = fn(uIn);
      K.band(ss.map((s) => [sd * u(s), ceil(s), s]), ss.map((s) => [sd * (tLin(s, ceil(s)) + 0.03), ceil(s), s]), M.liner, { face: [0, -1, 0] });
    },
    /** Inboard side of the hull: follows the flare of the skin, then stands upright at uMin up to yTop (a number or function of s). */
    skin(s0, s1, uMin, yTop, mat, y0 = SO) {
      const ss = range(s0, s1, 0.3), top = fn(yTop), ys = [0, -y0 / 1.1, 0.23, 0.34, 0.5, 0.75, 1]; // one row on the waterline, where the hull side changes shape
      K.grid(ss.map((s) => ys.map((f) => {
        const y = f < 1 ? Math.min(top(s), y0 + f * 1.1) : top(s);
        return new THREE.Vector3(sd * Math.max(uMin, y < Y.under ? tIn(s, y) + 0.04 : uMin), y, -s);
      })), mat, { face: [sd, 0, 0] });
    },
    /** Fore-and-aft wall at constant u from y0 to y1 (null = deckhead). dir +1 faces outboard. */
    wall(u, s0, s1, y0, y1, dir, mat) {
      if (typeof y1 === 'number') return H.wallU(u, s0, s1, y0, y1, dir, mat);
      const ss = range(s0, s1, 0.3);
      K.band(ss.map((s) => [sd * u, y0, s]), ss.map((s) => [sd * u, ceil(s) + 0.005, s]), mat, { face: [sd * dir, 0, 0] });
    },
    /** Thin partition at constant u with optional doorway [s0, s1]; mats are the inboard and outboard faces. */
    partition(u, s0, s1, matIn, matOut, door) {
      const run = (a, b, y0) => { T.wall(u - 0.015, a, b, y0, null, -1, matIn); T.wall(u + 0.015, a, b, y0, null, 1, matOut); };
      if (!door) return run(s0, s1, SO);
      run(s0, door[0], SO); run(door[1], s1, SO); run(door[0], door[1], DOOR);
      for (const s of door) H.box(u - 0.025, u + 0.025, s - 0.02, s + 0.02, SO, DOOR + 0.02, X.veneer);
      H.box(u - 0.025, u + 0.025, door[0], door[1], DOOR - 0.02, DOOR + 0.02, X.veneer);
    },
    /** Inboard edge of a bulkhead, from y0 to yTop: just behind the lining that skin() makes with the same uMin. */
    edge(s, uMin, yTop, y0 = SO) {
      const ys = [y0, 0, 0.06, 0.13, 0.22, 0.34, 0.48, 0.64, 0.8, 0.864].filter((y, i) => !i || y > y0);
      return [...ys.map((y) => [Math.max(uMin - 0.03, tIn(s, y) + 0.019), y]), [uMin - 0.03, Y.under + 0.01], [uMin - 0.03, yTop]];
    },
    /** Transverse bulkhead from an inboard profile [[u, y] bottom..top] out to the lining. doors: [u0, u1, yTop, yBottom?]. */
    bulk(s, inner, mat, doors = [], frame = true) {
      const y0 = inner[0][1], y1 = inner[inner.length - 1][1], pts = inner.slice();
      const yo = Math.min(y1, ceil(s));
      if (y1 > ceil(s) + 0.01) pts.push([Dr(s), y1], [Dr(s), ceil(s)]);
      for (let i = 9; i >= 0; i--) { const yy = y0 + ((yo - y0) * i) / 9; pts.push([tLin(s, yy) + 0.03, yy]); }
      H.sheet(s, pts, mat, { holes: doors.map(([a, b, yt, yb = y0 + 0.01]) => [[a, yb], [b, yb], [b, yt], [a, yt]]) });
      if (frame) for (const [a, b, yt, yb = y0] of doors) {
        for (const u of [a, b]) H.box(u - 0.02, u + 0.02, s - 0.035, s + 0.035, yb, yt + 0.02, X.veneer);
        H.box(a, b, s - 0.035, s + 0.035, yt - 0.02, yt + 0.02, X.veneer);
      }
    },
    /** Furniture against the topsides: front at u0, ends and top shaped to the lining. */
    unit(u0, s0, s1, y0, y1, front, top, ends = X.veneer2) {
      const ss = range(s0, s1, 0.2), yTop = y1 ?? 9;
      T.wall(u0, s0, s1, y0, y1 == null ? null : y1, -1, front);
      if (top) {
        K.band(ss.map((s) => [sd * (u0 - 0.02), yTop, s]), ss.map((s) => [sd * (tLin(s, yTop) + 0.02), yTop, s]), top, { face: [0, 1, 0] });
        H.wallU(u0 - 0.02, s0, s1, yTop - 0.035, yTop, -1, top); H.ceil(u0 - 0.02, u0, s0, s1, yTop - 0.035, top);
      }
      for (const s of [s0, s1]) {
        const yt = y1 ?? ceil(s), pts = [[u0, y0], [u0, yt]];
        for (let i = 6; i >= 0; i--) { const yy = y0 + ((yt - y0) * i) / 6; pts.push([tLin(s, yy) + 0.02, yy]); }
        H.sheet(s, pts, ends);
      }
    },
    /** Door lines on a fore-and-aft locker front. */
    doors(u, list, y0, y1, dir = -1) { for (const s of list) H.box(u + dir * 0.001, u + dir * 0.004, s - 0.003, s + 0.003, y0, y1, M.black); },
    /** Louvred vent in a fore-and-aft face. */
    louvre(u, s0, s1, y0, y1, dir) { const n = Math.round((y1 - y0) / 0.035); for (let i = 0; i < n; i++) { const y = y0 + i * 0.035; H.box(u + dir * 0.001, u + dir * 0.004, s0, s1, y, y + 0.014, M.black); } },
    led(pts, y = SO) { K.wall(pts.map(([u, s]) => [sd * u, s]), y + 0.015, y + 0.03, 0.01, X.led); },
    lamp(u, s, y) { const z = y ?? ceil(s); H.box(u - 0.035, u + 0.035, s - 0.035, s + 0.035, z - 0.01, z - 0.002, M.lamp); },
    basin(u0, u1, s0, s1, y, tapOut = true) {
      H.rbox(u0, u1, s0, s1, y - 0.01, y + 0.07, M.ceramic, 0.03);
      H.quad([[u0 + 0.03, y + 0.072, s0 + 0.03], [u1 - 0.03, y + 0.072, s0 + 0.03], [u1 - 0.03, y + 0.072, s1 - 0.03], [u0 + 0.03, y + 0.072, s1 - 0.03]], M.wet, { face: [0, 1, 0] });
      const sm = (s0 + s1) / 2, ut = tapOut ? u1 + 0.03 : u0 - 0.03, d = tapOut ? -0.13 : 0.13;
      H.rod([ut, y, sm], [ut, y + 0.17, sm], 0.011, M.black); H.rod([ut, y + 0.17, sm], [ut + d, y + 0.15, sm], 0.011, M.black);
    },
    showerHead(u, s, y0, yTop = ceil(s)) {
      H.rod([u, y0 + 0.9, s], [u, yTop - 0.12, s], 0.01, M.black);
      H.rod([u, yTop - 0.12, s], [u + 0.06, yTop - 0.15, s], 0.04, M.black, { seg: 14 });
      H.box(u - 0.02, u + 0.03, s - 0.07, s + 0.07, y0 + 0.95, y0 + 1.0, M.black);
    },
    /** Sides of an opening through a transverse bulkhead. */
    reveal(s0, s1, [u0, u1, y0, y1]) {
      H.floor(u0, u1, s0, s1, y0, M.liner, { walk: false }); H.ceil(u0, u1, s0, s1, y1, M.liner);
      H.wallU(u0, s0, s1, y0, y1, 1, M.liner); H.wallU(u1, s0, s1, y0, y1, -1, M.liner);
    },
    pillow(u0, u1, s0, s1, y, h = 0.14) { H.rbox(u0, u1, s0, s1, y, y + h, M.linen, 0.06); },
  };
  return T;
}
