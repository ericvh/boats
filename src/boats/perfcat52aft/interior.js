// Companionways and the accommodation in the hulls (the saloon is in saloon.js), three-cabin owner's version:
//   starboard hull: the owner's suite: berth aft, wardrobes and a desk amidships, head and shower forward
//   port hull:      double cabin aft, separate head and shower amidships, double cabin forward
// This order is published; the positions are estimated. The tools, stairs and middle of the port hull are the Performance cat
// 50's, fitted to these lines. In the hulls, u is the distance from the boat centreline (|t|), so one description serves either side.

import * as THREE from 'three';
import { Y, Dr, sheer, tIn, tLin } from './lines.js';
import { range } from './hull.js';
import { HATCHES } from './exterior.js';
import { saloon } from './saloon.js';
import { CLOTH } from '../perfcat50/mats.js';
import { cushion, drape, panel } from '../perfcat50/soft.js';
import { downlight, cbox, paint, slab, round, rect, decal } from '../perfcat50/parts.js';
import { blinds, picture, vent, switchPlate, wallFan, readingLight, vanityTop, mixer, toilet, floorHatch } from './cabins.js';

const SO = Y.hull;                        // hull sole
const ceil = (s) => sheer(s) - 0.06;      // deckhead under the side decks
const DOOR = 1.74;                        // top of the hull doorways
const FWD = 9.16;                         // bulkhead at the after end of the forward cabins

export function buildInterior(K, M, X) {
  saloon(K, M, X);
  stairs(K, M, X, -1, 6.95, 7.65, [1.77, 1.77], [2.0, 1.89], [2.25, 2.13], [2.47, 2.47], 2.35);
  stairs(K, M, X, 1, 7.4, 8.01, [1.85, 1.85], [1.97, 2.08], [2.21, 2.12], [2.28, 2.34], 2.45);
  portHull(K, M, X);
  stbdHull(K, M, X);
  blinds(K, M);
}

/**
 * Companionway: three alternating ("paddle") treads between the saloon and a hull sole.
 * Each nosing line is [|t| on the aft half, |t| on the forward half], estimated.
 */
function stairs(K, M, X, sd, s0, s1, l0, l1, l2, l3, uWall) {
  const H = K.side(sd), rise = (Y.sole - SO) / 4, L = [l0, l1, l2, l3];
  const a = s0 + (s1 - s0) * 0.4, b = s0 + (s1 - s0) * 0.6, line = (l) => [[l[0], s0], [l[0], a], [l[1], b], [l[1], s1]];
  for (let i = 0; i < 4; i++) {
    const yT = Y.sole - rise * i, p = line(L[i]);
    for (let k = 0; k < 3; k++) // riser below each nosing
      H.quad([[p[k][0], yT - rise, p[k][1]], [p[k + 1][0], yT - rise, p[k + 1][1]], [p[k + 1][0], yT, p[k + 1][1]], [p[k][0], yT, p[k][1]]], M.gel2, { face: [1, 0, 0] });
    if (i === 3) break;
    H.prism([...p, ...line(L[i + 1]).reverse()], yT - rise - 0.025, yT - rise, X.oak, { walk: true });
  }
  // side cheeks, stepping down just behind the risers so nothing shows beside the treads
  for (const [s, dir, e] of [[s0 - 0.005, 1, 0], [s1 - 0.012, -1, 1]]) {
    const pts = [[uWall, SO], [uWall, Y.ledge - 0.02], [l0[0], Y.ledge - 0.02]], edge = (i) => Math.min(uWall - 0.01, L[i][e] - 0.012);
    for (let i = 0; i < 4; i++) {
      if (i) pts.push([edge(i), Y.sole - rise * i - 0.03]);
      pts.push([edge(i), i === 3 ? SO : Y.sole - rise * (i + 1) - 0.03]);
    }
    if (l3[e] > uWall) H.quad([[uWall - 0.01, SO, s], [l3[e], SO, s], [l3[e], SO + rise, s], [uWall - 0.01, SO + rise, s]], M.gel2); // end of the bottom step
    const low = pts.map(([u, yy]) => [u, Math.min(yy, Y.counter - 0.04)]);
    H.sheet(s, sd < 0 && dir < 0 ? pts.map(([u, yy]) => [u, Math.min(yy, 1.97)]) : sd > 0 && dir < 0 ? pts : low, X.walnut2);
  }
  H.rod([uWall + 0.02, 0.95, dirIn(s0, s1)], [uWall + 0.02, 1.6, dirIn(s0, s1)], 0.014, M.black);
}
const dirIn = (s0) => s0 - 0.04;

// --------------------------------------------------------------- hull rooms

function tools(K, M, X, sd) {
  const H = K.side(sd);
  const fn = (u) => (typeof u === 'function' ? u : () => u);
  const T = {
    H,
    floor(uIn, s0, s1, mat = X.oak, y = SO) {
      const ss = range(s0, s1, 0.3), u = fn(uIn);
      K.band(ss.map((s) => [sd * u(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { walk: true, face: [0, 1, 0] });
    },
    ceil(uIn, s0, s1) {
      const ss = range(s0, s1, 0.3), u = fn(uIn);
      K.band(ss.map((s) => [sd * u(s), ceil(s), s]), ss.map((s) => [sd * (tLin(s, ceil(s)) + 0.03), ceil(s), s]), M.liner, { face: [0, -1, 0] });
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
      for (const s of door) H.box(u - 0.025, u + 0.025, s - 0.02, s + 0.02, SO, DOOR + 0.02, X.walnut);
      H.box(u - 0.025, u + 0.025, door[0], door[1], DOOR - 0.02, DOOR + 0.02, X.walnut);
    },
    /** Transverse bulkhead from an inboard profile [[u, y] bottom..top] out to the lining. doors: [u0, u1, yTop, yBottom?]. */
    bulk(s, inner, mat, doors = [], frame = true) {
      const y0 = inner[0][1], y1 = inner[inner.length - 1][1], pts = inner.slice();
      const yo = Math.min(y1, ceil(s));
      if (y1 > ceil(s) + 0.01) pts.push([Dr(s), y1], [Dr(s), ceil(s)]);
      for (let i = 9; i >= 0; i--) { const yy = y0 + ((yo - y0) * i) / 9; pts.push([tLin(s, yy) + 0.03, yy]); }
      H.sheet(s, pts, mat, { holes: doors.map(([a, b, yt, yb = y0 + 0.01]) => [[a, yb], [b, yb], [b, yt], [a, yt]]) });
      if (frame) for (const [a, b, yt, yb = y0] of doors) {
        for (const u of [a, b]) H.box(u - 0.02, u + 0.02, s - 0.035, s + 0.035, yb, yt + 0.02, X.walnut);
        H.box(a, b, s - 0.035, s + 0.035, yt - 0.02, yt + 0.02, X.walnut);
      }
    },
    /** Furniture against the topsides: front at u0, ends and top shaped to the lining. */
    unit(u0, s0, s1, y0, y1, front, top, ends = X.walnut2) {
      const ss = range(s0, s1, 0.2), yTop = y1 ?? 9;
      T.wall(u0, s0, s1, y0, y1 == null ? null : y1, -1, front);
      if (top) K.band(ss.map((s) => [sd * (u0 - 0.02), yTop, s]), ss.map((s) => [sd * (tLin(s, yTop) + 0.02), yTop, s]), top, { face: [0, 1, 0] });
      if (top) H.wallU(u0 - 0.02, s0, s1, yTop - 0.035, yTop, -1, top);
      if (top) H.ceil(u0 - 0.02, u0, s0, s1, yTop - 0.035, top);
      for (const s of [s0, s1]) {
        const yt = y1 ?? ceil(s), pts = [[u0, y0], [u0, yt]];
        for (let i = 6; i >= 0; i--) { const yy = y0 + ((yt - y0) * i) / 6; pts.push([tLin(s, yy) + 0.02, yy]); }
        H.sheet(s, pts, ends);
      }
    },
    /** Door lines on a fore-and-aft locker front. */
    doors(u, list, y0, y1, dir = -1) {
      for (const s of list) H.box(u + dir * 0.001, u + dir * 0.004, s - 0.003, s + 0.003, y0, y1, M.black);
    },
    lamp(u, s, y) { downlight(K, M, sd * u, s, y ?? ceil(s), 0.036); },          // round, in a steel ring
    basin(u0, u1, s0, s1, y, tapOut = true) {
      H.rbox(u0, u1, s0, s1, y - 0.01, y + 0.07, M.ceramic, 0.03);
      H.quad([[u0 + 0.03, y + 0.072, s0 + 0.03], [u1 - 0.03, y + 0.072, s0 + 0.03], [u1 - 0.03, y + 0.072, s1 - 0.03], [u0 + 0.03, y + 0.072, s1 - 0.03]], M.wet, { face: [0, 1, 0] });
      const sm = (s0 + s1) / 2, ut = tapOut ? u1 + 0.03 : u0 - 0.03, d = tapOut ? -0.13 : 0.13;
      H.rod([ut, y, sm], [ut, y + 0.17, sm], 0.011, M.steel); H.rod([ut, y + 0.17, sm], [ut + d, y + 0.15, sm], 0.011, M.steel);
    },
    /** Vanity: walnut cabinet from u0 to the lining, moulded top with the basin in it, mixer behind, dark toe kick lit from under. */
    vanity(u0, s0, s1, sink, tapU, doors) {
      T.unit(u0, s0, s1, SO, 0.75, X.walnut, null); T.doors(u0, doors, SO + 0.08, 0.7);
      vanityTop(K, M, sd, u0, s0, s1, 0.75, sink); mixer(K, M, sd, tapU, (sink[2] + sink[3]) / 2, 0.75, Math.min(0.12, tapU - (sink[0] + sink[1]) / 2));
      H.wallU(u0 - 0.003, s0 + 0.01, s1 - 0.01, SO, SO + 0.065, -1, M.black); H.wallU(u0 - 0.004, s0 + 0.01, s1 - 0.01, SO + 0.058, SO + 0.066, -1, X.led);
    },
    showerHead(u, s, y0) {
      H.rod([u, y0 + 0.9, s], [u, ceil(s) - 0.12, s], 0.01, M.steel);
      H.rod([u, ceil(s) - 0.12, s], [u + 0.06, ceil(s) - 0.15, s], 0.04, M.steel, { seg: 14 });
      H.box(u - 0.02, u + 0.03, s - 0.07, s + 0.07, y0 + 0.95, y0 + 1.0, M.steel);
    },
    reveal(s0, s1, u0, u1, y0, y1) { // sides of a window through a transverse bulkhead
      H.floor(u0, u1, s0, s1, y0, M.liner, { walk: false }); H.ceil(u0, u1, s0, s1, y1, M.liner);
      H.wallU(u0, s0, s1, y0, y1, 1, M.liner); H.wallU(u1, s0, s1, y0, y1, -1, M.liner);
    },
    pillow(u0, u1, s0, s1, y) { H.rbox(u0, u1, s0, s1, y, y + 0.13, M.linen, 0.06); },
  };
  return T;
}

/** Inner lining of the inboard side, up to the deckhead: the hull's flare below the bridgedeck, upright above it. */
const inner = (s, y) => (y > 0.8 ? Math.max(tIn(s, y), tIn(s, 0.8)) : tIn(s, y)) + 0.05;
const heights = (s, n = 8) => Array.from({ length: n + 1 }, (_, k) => SO + ((ceil(s) - SO) * k) / n);
const profile = (s) => heights(s).map((y) => [inner(s, y) - 0.02, y]);
const lineInboard = (K, M, sd, a, b) => K.grid(range(a, b, 0.2).map((s) => heights(s).map((y) => new THREE.Vector3(sd * inner(s, y), y, -s))), M.liner, { face: [sd, 0, 0] });

/** The underside of a deck hatch: white frame, daylight in the pane, two catches. */
function skylight(K, M, X, sd, [u, s0, s1, h]) {
  const y = ceil((s0 + s1) / 2) - 0.004, o = (d) => round(rect(sd * u - h - d, sd * u + h + d, s0 - d, s1 + d), 0.05);
  slab(K, 'ts', o(0.045), y - 0.022, y + 0.006, M.gel, { holes: [o(-0.01)], bevel: 0.006, steps: 1 });
  paint(K.quad([[sd * u - h, y - 0.003, s0], [sd * u + h, y - 0.003, s0], [sd * u + h, y - 0.003, s1], [sd * u - h, y - 0.003, s1]], X.deco, { face: [0, -1, 0] }), 'glaze');
  for (const d of [-0.5, 0.5]) cbox(K, sd * u + d * h - 0.012, sd * u + d * h + 0.012, s0 + 0.02, s0 + 0.09, y - 0.03, y - 0.006, M.black, 0.005);
}

/** After double cabin, s 3.05..5.35: a queen berth 1.60 m wide (published) fills it, under the side deck and the coaming; shelf and lights inboard. */
function afterCabin(K, M, X, T, sd, throwOver, scatter) {
  const H = T.H, B = Y.bed, w = [2.45, 3.05, 1.3, 1.6];
  T.ceil(1.9, 3.05, 5.35);
  H.quad([[2.0, B - 0.03, 3.05], [2.0, B - 0.03, 5.35], [1.92, 0.82, 5.35], [1.92, 0.82, 3.05]], X.walnut, { face: [1, 0.3, 0] });
  T.wall(1.92, 3.05, 5.35, 0.82, null, 1, M.liner);
  T.wall(2.16, 3.05, 5.35, 1.25, null, 1, X.walnut); H.ceil(1.9, 2.16, 3.05, 5.35, 1.25, X.walnut); T.doors(2.16, [3.6, 4.2, 4.8], 1.27, 1.6, 1);
  T.bulk(3.05, [[2.02, B - 0.03], [1.9, 0.82], [1.9, ceil(3.05)]], M.liner2, [[w[0], w[1], w[3], w[2]]], false); T.reveal(3.0, 3.05, ...w);
  H.floor(1.98, 3.7, 3.05, 5.34, B, X.walnut, { walk: false });
  H.rbox(2.02, 3.62, 3.1, 5.3, B, B + 0.21, M.linen, 0.06);
  const row = (s) => [[2.02, 0.05], [2.03, 0.2], [2.1, 0.219], [2.82, 0.221], [3.54, 0.219], [3.61, 0.2]].map(([u, h]) => [sd * u, B + h, s]);
  drape(K, X, throwOver, [4.35, 4.6, 4.85, 5.1].map(row));
  for (const u of [2.1, 2.86]) T.pillow(u, u + 0.68, 3.13, 3.55, B + 0.2);
  for (const u of [2.44, 3.2]) cushion(K, X, scatter, [sd * u, B + 0.38, 3.66], 0.5, 0.36, 0.13, 0, 0.6);
  const ss = range(3.05, 5.35, 0.3);
  H.wallU(3.64, 3.05, 5.35, B, 0.82, -1, X.walnut);
  K.band(ss.map((s) => [sd * 3.62, 0.82, s]), ss.map((s) => [sd * (tLin(s, 0.82) + 0.02), 0.82, s]), X.walnut, { face: [0, 1, 0] });
  T.bulk(5.335, [[2.2, SO], [2.05, B + 0.01]], X.walnut2);
  T.bulk(5.36, [[2.2, SO], [1.97, 0.38], [1.9, 0.82], [1.9, ceil(5.36)]], M.liner2, [[2.42, 3.22, DOOR]]);
  H.quad([[2.13, 1.249, 3.06], [2.15, 1.249, 3.06], [2.15, 1.249, 5.33], [2.13, 1.249, 5.33]], X.led, { face: [0, -1, 0] });
  for (const s of [3.4, 3.62]) decal(K, X, 'socket', ...(sd < 0 ? [[-1.925, 0.95, s], [-1.925, 0.95, s + 0.13], [-1.925, 1.03, s + 0.13], [-1.925, 1.03, s]] : [[1.925, 0.95, s + 0.13], [1.925, 0.95, s], [1.925, 1.03, s], [1.925, 1.03, s + 0.13]]));
  readingLight(K, M, [sd * 2.3, 1.18, 3.06], [sd * 0.1, -0.5, 1]); readingLight(K, M, [sd * 3.25, 1.18, 3.06], [-sd * 0.1, -0.5, 1]);
  skylight(K, M, X, sd, HATCHES[sd][0]); wallFan(K, M, X, sd, 5.22, 1.58); T.lamp(2.7, 3.4); T.lamp(3.4, 4.9);
}

// -------------------------------------------------------------- port: guests

function portHull(K, M, X) {
  const T = tools(K, M, X, -1), H = T.H;
  afterCabin(K, M, X, T, -1, CLOTH.plaid, CLOTH.navy);

  // --- passage, s 5.36..9.16
  T.floor(2.15, 5.33, 9.16);
  T.ceil(2.25, 5.36, 9.16);
  T.wall(2.35, 5.36, 6.945, SO, null, 1, X.walnut); T.doors(2.35, [5.9, 6.5], SO + 0.08, 1.75, 1);
  T.wall(2.27, 7.645, 9.16, SO, 0.95, 1, X.walnut); T.wall(2.27, 7.645, 9.16, 0.95, null, 1, M.liner); T.doors(2.27, [8.1, 8.6], SO + 0.08, 0.95, 1);
  T.unit(3.25, 5.37, 5.93, SO, null, X.walnut, null, M.liner2);
  // frame of the sliding door that closes off the aft cabin
  for (const u of [2.37, 2.88]) H.box(u - 0.02, u + 0.02, 5.91, 5.97, SO, DOOR + 0.02, X.walnut);
  H.box(2.37, 2.88, 5.91, 5.97, DOOR - 0.02, ceil(5.95), M.liner);

  // --- guest WC, s 5.95..7.03 (sliding door from the passage)
  T.partition(2.9, 5.95, 7.05, M.liner, M.liner, [6.5, 6.97]);
  T.bulk(5.96, [[2.9, SO], [2.9, ceil(5.96)]], M.liner2); T.bulk(7.04, [[2.9, SO], [2.9, ceil(7.04)]], M.liner2);
  toilet(K, M, X, -1, 3.19, 5.961, SO, [0, 1]);
  T.vanity(3.45, 5.98, 7.02, [3.49, 3.63, 6.52, 6.92], 3.665, [6.5]);
  decal(K, X, 'wc', [-3.4465, 0.48, 6.56], [-3.4465, 0.48, 6.7], [-3.4465, 0.58, 6.7], [-3.4465, 0.58, 6.56]);        // flush plate on the vanity
  K.side(-1).box(3.52, 3.8, 6.0, 6.47, 1.06, 1.085, X.walnut);                                                          // shelf under the window
  T.unit(3.64, 6.5, 7.02, 1.02, null, X.mirror, null); H.ceil(3.64, 3.9, 6.5, 7.02, 1.02, X.walnut);
  T.lamp(3.2, 6.3);

  // --- daggerboard trunk with a locker in front of it
  T.wall(2.885, 7.05, 7.76, SO, null, -1, X.walnut); T.doors(2.885, [7.4], SO + 0.08, 1.75);

  // --- guest shower, s 7.77..9.1
  T.partition(2.9, 7.76, 9.14, M.liner, M.liner, [8.0, 8.45]);
  T.bulk(7.77, [[2.9, SO], [2.9, ceil(7.77)]], M.liner2); T.bulk(9.12, [[2.9, SO], [2.9, ceil(9.12)]], M.liner2);
  H.floor(2.915, 3.45, 7.78, 9.11, SO + 0.012, M.wet);
  T.vanity(3.45, 7.79, 9.1, [3.47, 3.58, 7.94, 8.32], 3.612, [8.2, 8.65]);
  H.rod([3.2, ceil(8.8) - 0.03, 8.8], [3.2, ceil(8.8) - 0.015, 8.8], 0.1, M.steel, { seg: 18 }); T.showerHead(3.0, 9.08, SO);
  T.lamp(3.2, 8.2); T.lamp(2.6, 5.65); T.lamp(2.6, 7.4); T.lamp(2.6, 8.6);
  floorHatch(K, X, -1, 2.42, 2.84, 6.2, 6.7, SO); floorHatch(K, X, -1, 2.42, 2.84, 8.58, 9.05, SO);

  forwardDouble(K, M, X, T);
}

/** Forward cabin, s 9.16..12: standing room and a wardrobe inside the door, then the berth, as wide as the hull and drawn in with it. */
function forwardDouble(K, M, X, T) {
  const H = T.H, sd = -1, B = Y.bedFwd, s0 = FWD, s1 = 12.0, b0 = 9.98, out = (s, y) => tLin(s, y) + 0.01;
  T.floor((s) => inner(s, SO) - 0.02, s0, b0 + 0.02);
  lineInboard(K, M, sd, s0, s1); T.ceil((s) => inner(s, ceil(s)) - 0.02, s0, s1);
  T.bulk(s0, profile(s0), M.liner2, [[2.4, 3.1, DOOR]]); T.bulk(s1, profile(s1), M.liner2);
  // berth: front with three drawers, mattress to the shape of the hull
  const ss = range(b0, s1 - 0.02, 0.22), edge = (y, d) => [...ss.map((s) => [sd * (inner(s, y) + d), s]), ...ss.slice().reverse().map((s) => [sd * (out(s, y) - d), s])];
  H.sheet(b0, [[inner(b0, SO) - 0.03, SO], [out(b0, SO), SO], [out(b0, 0.2), 0.2], [out(b0, B), B], [inner(b0, B) - 0.03, B], [inner(b0, 0.2) - 0.03, 0.2]], X.walnut2);
  for (const y of [0.12, 0.34]) H.box(2.4, 3.4, b0 - 0.004, b0, y - 0.004, y + 0.004, M.black);
  K.prism(edge(B, -0.01), B - 0.03, B, X.walnut); slab(K, 'ts', round(edge(B + 0.05, 0.03), 0.06, 2), B, B + 0.2, M.linen, { bevel: 0.03 });
  for (const u of [2.2, 2.88]) H.rbox(u, u + 0.62, b0 + 0.08, b0 + 0.48, B + 0.19, B + 0.32, M.linen, 0.06);
  for (const u of [2.52, 3.17]) cushion(K, X, CLOTH.ikat, [sd * u, B + 0.37, b0 + 0.6], 0.46, 0.34, 0.13, 0, 0.6);
  drape(K, X, CLOTH.tanThrow, [10.95, 11.2, 11.45].map((s) => [0.06, 0.35, 0.65, 0.94].map((f) => [sd * (inner(s, B) + (out(s, B) - inner(s, B)) * f), B + 0.212, s])));
  // wardrobe outboard, shelf along the berth, picture and vent
  T.unit(3.17, s0 + 0.02, 9.66, SO, null, X.walnut, null); T.doors(3.17, [9.42], SO + 0.08, 1.7);
  const q = range(b0 + 0.1, s1 - 0.05, 0.25); K.band(q.map((s) => [sd * (out(s, 0.98) - 0.13), 0.98, s]), q.map((s) => [sd * out(s, 0.98), 0.98, s]), X.walnut, { face: [0, 1, 0] }); K.band(q.map((s) => [sd * (out(s, 0.98) - 0.13), 0.94, s]), q.map((s) => [sd * (out(s, 0.98) - 0.13), 0.98, s]), X.walnut, { face: [1, 0, 0] });
  picture(K, M, X, 'rocks', sd, s1, 2.6, 2.95, 1.05, 1.4, -1); vent(K, M, X, sd, s0, 2.1, 2.32, 1.5, 1.61, 1); switchPlate(K, M, X, 'rockers', sd, s0, 2.3, 1.15, 1);
  for (const u of [2.25, 3.3]) readingLight(K, M, [sd * u, 1.2, s1 - 0.002], [0, -0.4, -1]);
  skylight(K, M, X, sd, HATCHES[sd][1]); wallFan(K, M, X, sd, 11.75, 1.55); T.lamp(2.75, 9.5); T.lamp(2.9, 11.2);
}

// ---------------------------------------------------------- starboard: owner

function stbdHull(K, M, X) {
  const T = tools(K, M, X, 1), H = T.H;
  afterCabin(K, M, X, T, 1, CLOTH.tanThrow, CLOTH.tan);

  // --- dressing passage, s 5.38..9.16
  T.floor(2.15, 5.36, 9.16);
  T.ceil(2.43, 5.36, 9.16);
  for (const [a, b] of [[5.36, 7.395], [7.995, 9.16]]) {
    T.wall(2.45, a, b, SO, 0.95, 1, X.walnut); T.wall(2.45, a, b, 0.95, null, 1, a < 6 ? M.liner : X.walnut);
  }
  T.doors(2.45, [6.0, 6.6], SO + 0.08, 0.95, 1); T.doors(2.45, [8.6], SO + 0.08, 1.75, 1);
  // desk / vanity with drawers aft and a stool in the kneehole
  T.unit(3.17, 5.4, 5.84, SO, 0.64, X.walnut, M.counter);
  for (const y of [0.15, 0.38]) H.box(3.166, 3.169, 5.42, 5.82, y - 0.004, y + 0.004, M.black);
  const ss = range(5.84, 6.6, 0.2);
  K.band(ss.map((s) => [3.15, 0.64, s]), ss.map((s) => [tLin(s, 0.64) + 0.02, 0.64, s]), M.counter, { face: [0, 1, 0] });
  H.box(3.15, 3.5, 5.84, 6.6, 0.5, 0.636, X.walnut);
  H.rbox(3.2, 3.42, 6.0, 6.45, SO, 0.32, M.gel, 0.05); H.rbox(3.19, 3.43, 5.99, 6.46, 0.31, 0.39, X.cream, 0.03);
  T.unit(3.17, 6.6, 7.06, SO, null, X.walnut, null); T.doors(3.17, [6.83], SO + 0.08, 1.75);
  T.wall(3.17, 7.06, 7.77, SO, null, -1, M.liner);                                       // daggerboard trunk
  T.unit(3.17, 7.77, 8.47, SO, 0.75, X.walnut, M.counter, M.liner2); T.doors(3.17, [8.12], SO + 0.08, 0.7);
  H.sheet(7.77, [[3.17, 0.75], [3.17, ceil(7.77)], [tLin(7.77, 1.8) + 0.02, ceil(7.77)], [tLin(7.77, 1.3) + 0.02, 1.3], [tLin(7.77, 0.75) + 0.02, 0.75]], M.liner2);
  T.unit(3.17, 8.47, 9.14, SO, null, X.walnut, null); T.doors(3.17, [8.8], SO + 0.08, 1.75);
  T.lamp(2.8, 5.8); T.lamp(2.8, 6.9); T.lamp(2.8, 8.4);
  for (const [a, b] of [[5.38, 6.0], [6.0, 6.6], [6.6, 7.395]]) for (let k = 0; k < 6; k++) paint(K.box(2.4505, 2.455, a + 0.06, b - 0.06, 0.56 + k * 0.05, 0.572 + k * 0.05, X.deco), 'louvre');
  floorHatch(K, X, 1, 2.55, 3.08, 6.75, 7.25, SO); floorHatch(K, X, 1, 2.55, 3.08, 8.55, 9.0, SO);


  // --- owner's head, forward of the wardrobes: vanity and toilet, then a shower the full width of the hull
  const a = FWD, g = 10.7, b = 11.9;
  T.floor((s) => inner(s, SO) - 0.02, a, g); T.floor((s) => inner(s, Y.pan) - 0.02, g, b, M.wet, Y.pan);
  lineInboard(K, M, 1, a, g); K.grid(range(g, b, 0.2).map((s) => [Y.pan, ...heights(s)].map((y) => new THREE.Vector3(inner(s, y), y, -s))), M.wet, { face: [1, 0, 0] });
  T.ceil((s) => inner(s, ceil(s)) - 0.02, a, b);
  T.bulk(a, profile(a), M.liner2, [[2.5, 3.1, DOOR]]);
  T.bulk(b, [[inner(b, Y.pan) - 0.02, Y.pan], ...profile(b)], M.liner2);
  H.wallS(g, inner(g, SO) - 0.02, tLin(g, SO) + 0.01, Y.pan, SO, 1, M.wet);
  T.vanity(3.08, a + 0.02, 10.05, [3.16, 3.4, 9.32, 9.9], 3.5, [9.6]);
  T.unit(3.47, a + 0.02, 10.05, 1.05, null, X.mirror, null); H.ceil(3.47, 3.8, a + 0.02, 10.05, 1.05, X.walnut); H.box(3.445, 3.49, a + 0.02, 10.05, 1.03, 1.055, X.walnut);
  T.unit(3.42, 10.05, 10.68, SO, 0.98, X.walnut, M.counter); toilet(K, M, X, 1, 3.42, 10.38, SO, [-1, 0]);
  decal(K, X, 'wc', [3.4185, 0.6, 10.45], [3.4185, 0.6, 10.31], [3.4185, 0.7, 10.31], [3.4185, 0.7, 10.45]);
  // glass screen with its opening, rail shower on the forward bulkhead, corner seat, drain
  H.sheet(g, [[inner(g, SO), SO], ...[0.2, 0.5, 0.8].map((y) => [inner(g, y), y]), [inner(g, 1.6), 1.72], [tLin(g, 1.72), 1.72], ...[1.3, 0.8, 0.4, 0.1, SO].map((y) => [tLin(g, y), y])], M.showerGlass, { holes: [[[2.5, SO + 0.02], [3.06, SO + 0.02], [3.06, 1.69], [2.5, 1.69]]] });
  H.rod([inner(g, 1.72), 1.72, g], [tLin(g, 1.72), 1.72, g], 0.012, M.steel); H.rod([3.06, 0.8, g - 0.025], [3.06, 1.05, g - 0.025], 0.01, M.steel);
  H.rod([2.8, 0.75, b - 0.03], [2.8, 1.62, b - 0.03], 0.01, M.steel); H.rod([2.8, 1.6, b - 0.03], [2.8, 1.56, b - 0.13], 0.045, M.steel, { seg: 14 }); H.box(2.7, 2.9, b - 0.07, b - 0.02, 0.8, 0.85, M.steel);
  T.unit(3.2, 11.45, 11.88, Y.pan, 0.28, M.wet, M.wet, M.liner2); cbox(K, 2.76, 2.84, 11.2, 11.28, Y.pan, Y.pan + 0.004, M.steel, 0.002);
  skylight(K, M, X, 1, HATCHES[1][1]); vent(K, M, X, 1, b, 2.55, 2.75, 1.68, 1.78, -1); T.lamp(2.6, 9.45); T.lamp(2.9, 10.45); T.lamp(2.9, 11.4);
}
