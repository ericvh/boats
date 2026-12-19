// Helpers for the hull rooms. u is the distance from the boat centreline (|t|), so one
// description serves either hull.

import * as THREE from 'three';
import { Y, Dr, sheer, tIn, tLin } from './lines.js';
import { range } from './hull.js';
import { FIT, bevel, bowl, card, cardS, cardT, line, loft, rr, spot, toilet, tube, turned } from './parts.js';

export const SO = Y.hull;                        // hull sole
export const ceil = (s) => sheer(s) - 0.06;      // deckhead under the side decks
export const DOOR = 1.7;                         // top of the hull doorways (1.83 m clear)

/** Drawer or door front in a face at constant s. Fronts have no handles: each stops short of the one above, leaving a black finger groove. dir = +1 faces aft, -1 forward. */
export function drawer(K, X, M, at, a, b, y0, y1, dir) {
  const f = dir > 0 ? [0, 0, 1] : [0, 0, -1], d = dir > 0 ? -1 : 1;
  K.quad([[a, y0, at + d * 0.003], [b, y0, at + d * 0.003], [b, y1, at + d * 0.003], [a, y1, at + d * 0.003]], M.black, { face: f });
  K.box(a + 0.004, b - 0.004, at, at + d * 0.016, y0 + 0.004, y1 - 0.022, X.veneer);
}
/** The same in a fore-and-aft face at u; dir = +1 looks outboard, -1 inboard. */
export function drawerU(H, X, M, u, a, b, y0, y1, dir, mat = X.veneer) {
  H.wallU(u + dir * 0.003, a, b, y0, y1, dir, M.black);
  H.box(u, u + dir * 0.016, a + 0.004, b - 0.004, y0 + 0.004, y1 - 0.022, mat);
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
  // round black handrail with its ends turned into the wall, a courtesy light and the switch plate at the foot
  const hs = s1 - 0.035, hr = [[uWall - 0.06, 0.96, s1 + 0.004], [uWall - 0.06, 0.96, hs], [lines[0][0] + 0.16, 1.78, hs], [lines[0][0] + 0.16, 1.78, s1 + 0.004]];
  tube(K, hr.map(([u, y, s]) => [sd * u, y, s]), 0.015, M.black, { bend: 0.06, n: 3 });
  for (const i of [0, 3]) turned(K, [sd * hr[i][0], hr[i][1], s1 + 0.004], [[0.03, 0], [0.028, 0.006], [0.015, 0.008]], M.black, 10, [0, 0, -1]);
  turned(K, [sd * (uWall - 0.16), 0.45, s0 - 0.004], [[0.028, 0], [0.026, 0.006], [0.018, 0.007], [0, 0.005]], M.gel, 10, [0, 0, 1]);
  H.quad([[uWall - 0.2, 0.62, s1 + 0.002], [uWall - 0.11, 0.62, s1 + 0.002], [uWall - 0.11, 0.7, s1 + 0.002], [uWall - 0.2, 0.7, s1 + 0.002]], M.gel, { face: [0, 0, 1] });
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
      for (const y of [0.9, 1.5]) H.box(u - 0.012, u + 0.012, door[0] + 0.019, door[0] + 0.023, y - 0.05, y + 0.05, M.steel);   // striker and bolts in the frame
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
        H.wallU(u0 - 0.02, s0, s1, yTop - 0.022, yTop, -1, top); H.ceil(u0 - 0.02, u0, s0, s1, yTop - 0.022, top); H.wallU(u0 - 0.0015, s0, s1, yTop - 0.05, yTop - 0.02, -1, M.black); // 2 cm top over a black shadow gap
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
    lamp(u, s, y) { spot(K, M, [sd * u, (y ?? ceil(s)) - 0.001, s], 0.034); },
    /** Printed fitting on a fore-and-aft wall at u (dir +1 looks outboard) or a transverse one at s (dir +1 looks forward). */
    cardU(cell, u, s0, s1, y0, y1, dir, ...n) { cardT(K, X, cell, sd * (u + dir * 0.003), s0, s1, y0, y1, sd * dir, ...n); },
    cardS(cell, s, u0, u1, y0, y1, dir, ...n) { cardS(K, X, cell, s + dir * 0.003, sd > 0 ? u0 : -u1, sd > 0 ? u1 : -u0, y0, y1, dir, ...n); },
    /** Panel joint between two [u, y, s] points on a surface facing n. */
    joint(a, b, n, w = 0.005) { line(K, X, [sd * a[0], a[1], a[2]], [sd * b[0], b[1], b[2]], [sd * n[0], n[1], n[2]], w); },
    /** Round chrome lock on a fore-and-aft face, or (dirS) a transverse one. */
    lock(u, s, y, dir, dirS) { const d = dirS ? [0, 0, dirS] : [sd * dir, 0, 0]; turned(K, [sd * u, y, s], [[0.026, 0], [0.025, 0.006], [0.015, 0.008], [0.014, 0.004], [0, 0.004]], M.steel, 12, d); },
    /** Coat knob on a transverse (dirS) or fore-and-aft wall. */
    knob(u, s, y, dir, dirS) { turned(K, [sd * u, y, s], [[0.012, 0], [0.008, 0.015], [0.016, 0.028], [0.014, 0.04], [0, 0.042]], M.steel, 8, dirS ? [0, 0, dirS] : [sd * dir, 0, 0]); },
    /** Pleated blind drawn part of the way down a hull window, under a white head rail. */
    blind(s0, s1, y0, y1 = 1.47) {
      const n = Math.max(1, Math.round((s1 - s0) / 0.45)), at = (s, y) => [sd * (tLin(s, y) - 0.028), y, s];
      for (let i = 0; i < n; i++) { let [a, b] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n]; if (sd > 0) [a, b] = [b, a]; card(K, X, FIT.blind, [at(b, y0), at(a, y0), at(a, y1), at(b, y1)], 1, Math.max(1, Math.round((y1 - y0) / 0.06))); }
      for (const [y, r] of [[y1 + 0.012, 0.02], [y0 - 0.004, 0.009]]) tube(K, range(s0 - 0.02, s1 + 0.02, 0.5).map((s) => at(s, y)), r, M.gel, { seg: 6 });
    },
    /** White case of the daggerboard, rounded in plan, from y0 up to the deckhead. */
    boardCase(u, y0) {
      const o = (s) => tLin(s, 1.2) + 0.04, p = [[o(6.92), 6.92], [u + 0.1, 6.925], [u + 0.035, 6.95], [u + 0.006, 7.01], [u, 7.1], [u, 7.57], [u + 0.006, 7.66], [u + 0.035, 7.72], [u + 0.1, 7.745], [o(7.75), 7.75]];
      const run = (q) => K.band(q.map(([a, s]) => [sd * a, y0, s]), q.map(([a, s]) => [sd * a, ceil(s) + 0.005, s]), M.liner2, { face: [-sd, 0, 0] });
      run(p);
    },
    /** Moulded basin standing a little above its top, with a chrome mixer. */
    basin(u0, u1, s0, s1, y, tapOut = true) {
      const a = sd > 0 ? u0 : -u1, b = sd > 0 ? u1 : -u0, e = (d, yy) => rr(a - d, b + d, s0 - d, s1 + d, 0.06 + d, 3).map(([t, s]) => [t, yy, s]);
      loft(K, [e(0, y - 0.005), e(0.012, y + 0.05), e(0.014, y + 0.062)], M.ceramic, { caps: false, smooth: true });
      K.prism(rr(a - 0.014, b + 0.014, s0 - 0.014, s1 + 0.014, 0.074, 3), y + 0.0615, y + 0.066, M.ceramic, { holes: [rr(a + 0.012, b - 0.012, s0 + 0.012, s1 - 0.012, 0.05, 3)] });
      bowl(K, a + 0.012, b - 0.012, s0 + 0.012, s1 - 0.012, y + 0.065, 0.058, M.ceramic, 0.05, M.steel);
      T.tap(tapOut ? u1 + 0.045 : u0 - 0.045, (s0 + s1) / 2, y, tapOut ? -1 : 1);
    },
    /** Single-lever mixer; dir = the way it reaches across the boat. */
    tap(u, s, y, dir, h = 0.16) {
      turned(K, [sd * u, y, s], [[0.026, 0], [0.025, 0.006], [0.019, 0.01], [0.018, h - 0.02], [0.02, h], [0, h + 0.004]], M.steel, 12);
      tube(K, [[sd * u, y + h - 0.05, s], [sd * (u + dir * 0.07), y + h - 0.035, s], [sd * (u + dir * 0.125), y + h - 0.045, s], [sd * (u + dir * 0.13), y + h - 0.065, s]], 0.011, M.steel, { bend: 0.03, n: 2 });
      tube(K, [[sd * u, y + h + 0.004, s], [sd * (u + dir * 0.015), y + h + 0.02, s], [sd * (u + dir * 0.075), y + h + 0.035, s]], 0.006, M.steel, { seg: 6 });
    },
    /** Chrome shower set on a transverse wall at s (dir = the way the wall faces): rail, handset, hose and two round mixers. */
    shower(u, s, y0, dir, h = 0.62) {
      const at = (du, y, d) => [sd * (u + du), y, s + dir * d];
      K.rod(at(0, y0 + 0.95, 0.045), at(0, y0 + 0.95 + h, 0.045), 0.01, M.steel); for (const y of [y0 + 0.97, y0 + 0.93 + h]) K.rod(at(0, y, 0), at(0, y, 0.05), 0.013, M.steel);
      const top = y0 + 0.95 + h - 0.08; K.rod(at(0, top, 0.03), at(0.02, top + 0.02, 0.1), 0.014, M.steel); turned(K, at(0.025, top + 0.035, 0.12), [[0.012, -0.03], [0.045, -0.006], [0.045, 0.004], [0, 0.005]], M.steel, 14, [0, -0.75, dir * 0.65]);
      tube(K, Array.from({ length: 15 }, (_, k) => { const f = k / 14; return at(0.02 + 0.11 * Math.sin(f * Math.PI), top - 0.02 - (top - y0 - 0.62) * f - 0.16 * Math.sin(f * Math.PI), 0.06 - 0.03 * f); }), 0.006, M.steel, { seg: 5 });
      for (const [du, y] of [[0, 0.62], [0, 0.78]]) { turned(K, at(du, y0 + y, 0), [[0.042, 0], [0.04, 0.008], [0.022, 0.012], [0.022, 0.035], [0, 0.037]], M.steel, 14, [0, 0, dir]); K.rod(at(du, y0 + y, 0.03), at(du + 0.05, y0 + y + 0.01, 0.035), 0.006, M.steel, { seg: 6 }); }
    },
    /** Towel over a rail along u, hung on a transverse wall facing dir. */
    towel(s, u0, u1, y, dir, cell, l = 0.4) {
      const d = dir * 0.055; K.rod([sd * (u0 - 0.04), y, s + d], [sd * (u1 + 0.04), y, s + d], 0.008, M.steel); for (const u of [u0 - 0.04, u1 + 0.04]) K.rod([sd * u, y, s], [sd * u, y, s + d], 0.008, M.steel, { seg: 6 });
      T.cardS(cell, s + dir * 0.066, u0, u1, y - l, y + 0.006, dir); T.cardS(cell, s + dir * 0.04, u0, u1, y - l * 0.8, y + 0.006, dir);
      H.quad([[u0, y + 0.009, s + dir * 0.041], [u1, y + 0.009, s + dir * 0.041], [u1, y + 0.009, s + dir * 0.069], [u0, y + 0.009, s + dir * 0.069]], X.sofa, { face: [0, 1, 0] });
    },
    /** Wire shelf with two bottles on a transverse wall. */
    caddy(s, u, y, dir) {
      const at = (a, yy, d) => [sd * (u + a), yy, s + dir * d];
      for (const yy of [y, y + 0.05]) tube(K, [at(-0.12, yy, 0.004), at(-0.12, yy, 0.1), at(0.12, yy, 0.1), at(0.12, yy, 0.004)], 0.004, M.steel, { seg: 5, bend: 0.02, n: 2 });
      for (let k = 0; k < 6; k++) K.rod(at(-0.1 + k * 0.04, y, 0), at(-0.1 + k * 0.04, y, 0.1), 0.0025, M.steel, { seg: 4 });
      for (const a of [-0.05, 0.05]) turned(K, at(a, y + 0.004, 0.05), [[0.026, 0], [0.028, 0.01], [0.028, 0.12], [0.012, 0.135], [0.012, 0.16], [0, 0.162]], M.linen, 10);
    },
    /** Flush hatch in the sole with a drop ring. */
    floorHatch(u0, u1, s0, s1) {
      const g = 0.004, y = SO + 0.0025, q = (a, b, c, d) => H.quad([[a, y, c], [b, y, c], [b, y, d], [a, y, d]], M.black, { face: [0, 1, 0] });
      q(u0, u1, s0, s0 + g); q(u0, u1, s1 - g, s1); q(u0, u0 + g, s0, s1); q(u1 - g, u1, s0, s1);
      turned(K, [sd * (u0 + 0.1), SO, (s0 + s1) / 2], [[0.032, 0.001], [0.03, 0.004], [0.02, 0.004], [0.018, 0.0015], [0, 0.0015]], M.steel, 14);
    },
    /** Sides of an opening through a transverse bulkhead. */
    reveal(s0, s1, [u0, u1, y0, y1]) {
      H.floor(u0, u1, s0, s1, y0, M.liner, { walk: false }); H.ceil(u0, u1, s0, s1, y1, M.liner);
      H.wallU(u0, s0, s1, y0, y1, 1, M.liner); H.wallU(u1, s0, s1, y0, y1, -1, M.liner);
    },
  };
  return T;
}
