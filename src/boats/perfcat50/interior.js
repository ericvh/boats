// Companionways and hull accommodation - three-cabin owner's version (the saloon is in saloon.js):
//   starboard hull: owner's suite (berth forward, dressing passage with desk, bathroom aft,
//                   walk-in locker in the bow)
//   port hull:      guest cabin forward, separate WC and shower rooms amidships, double aft
// Positions are traced from the builder's 502 general arrangement. In the hulls, u is the
// distance from the boat centreline (|t|), so one description serves either side.

import * as THREE from 'three';
import { Y, Dr, sheer, tIn, tLin, roofLow } from './lines.js';
import { range, uniq } from './hull.js';
import { CABIN_HATCH } from './exterior.js';
import { saloon } from './saloon.js';
import { CLOTH } from './mats.js';
import { cushion, drape, panel, turned } from './soft.js';
import { downlight, cbox, paint, slab, round, decal } from './parts.js';
import { blinds, picture, vent, switchPlate, wallFan, readingLight, vanityTop, mixer, toilet, floorHatch } from './cabins.js';

const SO = Y.hull, FC = 1.94;             // hull sole; deckhead under the raised foredeck
const ceil = (s) => sheer(s) - 0.06;      // deckhead under the side decks
const DOOR = 1.74;                        // top of the hull doorways

/**
 * mirrored: for a sister boat with the saloon the other way round (../perfcat48/): called round it, to build it so. The after stairs
 * then go down to starboard and the forward ones to port, and the inner walls of the passages, at |t| = `wall`, open where they come down.
 */
export function buildInterior(K, M, X, { mirrored = null } = {}) {
  const aft = mirrored ? 1 : -1;
  (mirrored || ((fn) => fn()))(() => saloon(K, M, X));
  stairs(K, M, X, aft, true, 6.24, 6.9, [1.77, 1.77], [2.0, 1.89], [2.25, 2.13], [2.47, 2.47], 2.35);
  stairs(K, M, X, -aft, false, 7.4, 8.01, [1.85, 1.85], [1.97, 2.08], [2.21, 2.12], [2.28, 2.34], mirrored ? 2.42 : 2.45);
  portHull(K, M, X, !!mirrored);
  stbdHull(K, M, X, !!mirrored);
  blinds(K, M);
}

/**
 * Companionway (after: the one abaft the lounge, not the one abaft the nav station): three alternating ("paddle") treads between the saloon and a hull sole.
 * Each nosing line is [|t| on the aft half, |t| on the forward half], as drawn on the plan.
 */
function stairs(K, M, X, sd, after, s0, s1, l0, l1, l2, l3, uWall) {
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
    H.sheet(s, dir > 0 ? low : after ? pts.map(([u, yy]) => [u, Math.min(yy, 1.97)]) : pts, X.walnut2);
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
    lamp(u, s, y) { downlight(K, M, sd * u, s, y ?? ceil(s), 0.036); },          // round, in a steel ring (gallery nos. 3, 29, 31)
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

/** Forward double cabin: athwartships berth on the bridgedeck, reached by steps either side of its foot. */
function forwardCabin(K, M, X, T, sd, closet) {
  const H = T.H, B = Y.bed, s0 = 9.16, s1 = 11.73;
  const inner = (s, y) => tIn(s, y) + 0.05;
  T.floor((s) => Math.max(2.15, inner(s, SO) - 0.01), s0, s1);

  // inboard hull side below the berth deck, and up to the deckhead right forward
  const skin = (a, b, yTop, n) => {
    const ss = uniq([...range(a, b, 0.2)]);
    K.grid(ss.map((s) => Array.from({ length: n + 1 }, (_, k) => { const y = SO + ((yTop(s) - SO) * k) / n; return new THREE.Vector3(sd * inner(s, y), y, -s); })), M.liner, { face: [sd, 0, 0] });
  };
  skin(s0, 11.64, () => B, 5); skin(11.6, s1, ceil, 7); // overlapped: the two panels have different divisions
  const ds = range(s0, 11.6, 0.3);
  K.band(ds.map((s) => [sd * 0.47, B, s]), ds.map((s) => [sd * inner(s, B), B, s]), X.walnut, { face: [0, 1, 0] });

  // deckhead: raised foredeck inboard, side deck outboard, with the step between them
  const [h0, h1, h2, h3] = CABIN_HATCH, es = uniq([...range(s0, 11.35, 0.3), 11.52, 11.6]);
  H.prism([[0.47, s0], ...es.map((s) => [Dr(s) + 0.005, s]), [0.47, 11.6]], FC, FC + 0.01, M.liner, { holes: [[[h0, h2], [h1, h2], [h1, h3], [h0, h3]]] });
  H.wallU(h0, h2, h3, FC, 2.02, 1, M.liner); H.wallU(h1, h2, h3, FC, 2.02, -1, M.liner);
  H.wallS(h2, h0, h1, FC, 2.02, 1, M.liner); H.wallS(h3, h0, h1, FC, 2.02, -1, M.liner);
  T.ceil((s) => (s < 11.6 ? Dr(s) - 0.02 : inner(s, ceil(s)) - 0.02), s0, 11.6); T.ceil((s) => inner(s, ceil(s)) - 0.02, 11.6, s1);
  K.band(es.map((s) => [sd * (Dr(s) - 0.02), ceil(s), s]), es.map((s) => [sd * (Dr(s) - 0.02), FC, s]), M.liner, { face: [-sd, 0, 0] });

  // walls
  H.wallU(0.47, s0, 11.6, B, FC, 1, M.liner);
  T.bulk(s0, [...[SO, 0.1, 0.35, 0.6, 0.9].map((y) => [inner(s0, y) - 0.02, y]), [0.47, 0.9], [0.47, FC]], M.liner2, [[2.47, 3.1, DOOR]]);
  H.wallS(11.16, 0.47, 1.9, B, B + 0.3, -1, X.walnut); H.wallS(11.16, 0.47, 1.9, B + 0.3, FC, -1, M.liner);   // white above the berth (gallery nos. 4, 31)
  H.quad([[1.9, B, 11.16], [2.3, B, 11.6], [2.3, FC, 11.6], [1.9, FC, 11.16]], M.liner, { face: [1, 0, 1] }); // overlaps the bow skin so no slit shows
  const fp = []; for (let k = 0; k <= 6; k++) { const y = SO + ((ceil(s1) - SO) * k) / 6; fp.push([inner(s1, y) - 0.02, y]); }
  T.bulk(s1, fp, M.liner2, closet ? [[2.66, 3.06, 1.7]] : []);

  // berth
  const bed = [[0.53, 9.31], [1.74, 9.31], [2.52, 9.64], [2.52, 10.72], [1.74, 11.05], [0.53, 11.05]];
  H.prism(bed.map(([u, s]) => [u * 1.006, 10.18 + (s - 10.18) * 1.006]), B + 0.02, B + 0.13, X.band); // upholstered band
  H.prism(bed.map(([u, s]) => [u * 0.995 + 0.01, 10.18 + (s - 10.18) * 0.985]), B + 0.06, B + 0.24, M.linen);
  drape(K, X, closet ? CLOTH.tanThrow : CLOTH.tartan, [9.7, 9.9, 10.1, 10.3, 10.5, 10.66].map((s, i) => [[1.2, 0.246], [1.65, 0.247], [2.1, 0.247], [2.526, 0.247], [2.542, 0.215], [2.55, 0.1], [2.552, -0.14 - 0.015 * (i % 2)]].map(([u, h]) => [sd * u, B + h, s])));
  if (closet) for (const s of [9.8, 10.6]) cushion(K, X, CLOTH.tan, [sd * 0.74, B + 0.54, s], 0.46, 0.42, 0.14, sd * 90, 0.45);
  cushion(K, X, closet ? CLOTH.tan : CLOTH.ikat, [sd * 1.13, B + 0.44, 10.2], 0.5, 0.46, 0.15, sd * 90, 0.5);
  for (const s of [9.5, 10.32]) T.pillow(0.62, 1.02, s, s + 0.6, B + 0.23);
  H.rbox(0.475, 0.54, 9.31, 11.05, B + 0.1, B + 0.62, X.cream, 0.02); panel(K, X, CLOTH.headboard, [sd * 0.543, 9.325], [sd * 0.543, 11.035], B + 0.2, B + 0.605, 4);
  H.box(0.47, 1.74, s0 + 0.01, 9.31, B, B + 0.3, X.walnut); H.box(0.47, 1.74, 11.05, 11.16, B, B + 0.3, X.walnut);
  // tapered sides of the base: [|t|, s, lower edge]; the lower edge stays on the berth deck, then inside the hull skin
  const sides = [
    [[1.74, 9.33, B], [1.98, 9.432, B], [1.98, 9.432, 0.66], [2.2, 9.525, 0.04], [2.5, 9.655, SO]],
    [[1.74, 11.03, B], [2.1, 10.877, B], [2.1, 10.877, 0.68], [2.2, 10.835, 0.3], [2.5, 10.705, SO]]];
  sides.forEach((p, e) => [0, 2, 3].forEach((i) => {
    const [ua, sa, ya] = p[i], [ub, sb, yb] = p[i + 1];
    H.quad([[ua, ya, sa], [ub, yb, sb], [ub, B + 0.02, sb], [ua, B + 0.02, sa]], X.walnut, { face: [0.4, 0, e ? -1 : 1] });
  }));
  H.wallU(2.5, 9.655, 10.705, SO, B + 0.02, 1, X.walnut);
  for (const y of [0.26, 0.6, 0.928]) H.box(2.5, 2.507, 9.66, 10.7, y - 0.006, y + 0.006, M.black);   // three full-width drawers, finger gap under the band (gallery nos. 3, 29, 35)
  H.box(2.5, 2.507, 9.66, 10.7, SO, SO + 0.05, M.black);
  // bedside boxes either side of the head, each with an open cubby facing the pillows, and a reading light above
  for (const [a, b, f] of [[9.17, 9.315, 1], [11.045, 11.16, -1]]) {
    cbox(K, sd * 0.475, sd * 0.93, a, b, B + 0.29, B + 0.5, X.walnut, 0.01);
    H.wallS(f > 0 ? b + 0.001 : a - 0.001, 0.53, 0.87, B + 0.33, B + 0.46, f, M.black);
    readingLight(K, M, [sd * 0.72, B + 0.7, f > 0 ? 9.162 : 11.158], [sd * 0.15, -0.55, f]);
  }

  // steps up to the berth deck, either side
  const step = (a, b, us) => {
    const r = (B - SO) / 4;
    for (let k = 0; k < 3; k++) {
      const yT = SO + r * (k + 1), uN = k < 2 ? us[k + 1] : us[2] - 0.17;
      H.wallU(us[k], a, b, yT - r, yT, 1, X.walnut); H.floor(uN, us[k], a, b, yT, X.oak);
    }
    H.wallU(us[2] - 0.17, a, b, B - r, B, 1, X.walnut);
  };
  step(s0 + 0.005, 9.64, [2.42, 2.28, 2.15]); step(10.72, 11.38, [2.53, 2.39, 2.27]);

  // outboard: hanging locker, dressing counter, then the open topside under the window
  T.unit(3.17, 9.19, 9.8, SO, null, X.walnut, null); T.doors(3.17, [9.5], SO + 0.08, 1.75);
  T.unit(3.17, 9.8, 10.6, SO, 0.75, X.walnut, M.counter); T.doors(3.17, [10.2], SO + 0.08, 0.7);
  // seat against the forward bulkhead
  const u1 = closet ? 2.6 : null, ss = range(11.4, s1, 0.15);
  const uo = (s, y) => u1 ?? tLin(s, y) + 0.01, ui = (s, y) => inner(s, y) - 0.02;
  H.sheet(11.4, [[ui(11.4, SO), SO], [uo(11.4, SO), SO], [uo(11.4, 0.34), 0.34], [ui(11.4, 0.34), 0.34]], X.walnut2);
  if (closet) H.wallU(2.6, 11.4, s1, SO, 0.34, 1, X.walnut);
  K.band(ss.map((s) => [sd * ui(s, 0.34), 0.34, s]), ss.map((s) => [sd * uo(s, 0.34), 0.34, s]), X.walnut, { face: [0, 1, 0] });
  H.rbox(ui(11.7, 0.36) + 0.02, (closet ? 2.6 : tLin(11.7, 0.36)) - 0.02, 11.4, s1 - 0.02, 0.34, 0.46, X.cream, 0.04);

  T.lamp(2.85, 9.6); T.lamp(2.9, 10.9); T.lamp(1.0, 9.6, FC); T.lamp(1.0, 10.8, FC);

  // on the walls: a picture beside the door, vents high up, a switch plate, the fan over the window (gallery nos. 3, 4, 29, 31)
  picture(K, M, X, closet ? 'hills' : 'rocks', sd, s0, closet ? 1.75 : 1.85, closet ? 2.35 : 2.25, closet ? 1.3 : 1.22, closet ? 1.633 : 1.62, 1);
  if (!closet) picture(K, M, X, 'sunset', sd, s1, 2.75, 3.05, 0.95, 1.385, -1);
  vent(K, M, X, sd, s1, 2.3, 2.52, 1.56, 1.67, -1); vent(K, M, X, sd, 11.16, 1.18, 1.42, 1.66, 1.78, -1);
  switchPlate(K, M, X, 'rockers', sd, s0, 2.38, 1.2, 1);
  if (!closet) wallFan(K, M, X, sd, 9.9, 1.68);
}

// -------------------------------------------------------------- port: guests

function portHull(K, M, X, flip) {
  const T = tools(K, M, X, -1), H = T.H, B = Y.bedAft;

  // --- aft double, s 3.05..5.35: the berth fills the cabin, under the side deck and daybed
  T.ceil(1.9, 3.05, 5.35);
  H.quad([[2.0, B - 0.03, 3.05], [2.0, B - 0.03, 5.35], [1.92, 0.82, 5.35], [1.92, 0.82, 3.05]], X.walnut, { face: [1, 0.3, 0] });
  T.wall(1.92, 3.05, 5.35, 0.82, null, 1, X.walnut);
  T.wall(2.2, 3.05, 5.35, 1.2, null, 1, X.walnut); H.ceil(1.9, 2.2, 3.05, 5.35, 1.2, X.walnut); T.doors(2.2, [3.6, 4.2, 4.8], 1.22, 1.62, 1);
  const w = [2.45, 3.05, 1.3, 1.6];
  T.bulk(3.05, [[2.02, B - 0.03], [1.9, 0.82], [1.9, ceil(3.05)]], M.liner2, [[w[0], w[1], w[3], w[2]]], false); T.reveal(3.0, 3.05, ...w);
  H.floor(2.0, 3.66, 3.05, 5.34, B, X.walnut, { walk: false });
  for (const [a, b] of [[2.02, 2.775], [2.825, 3.56]]) H.rbox(a, b, 3.1, 5.32, B, B + 0.2, M.linen, 0.05);
  slab(K, 'sy', round([[3.12, B + 0.02], [5.31, B + 0.02], [5.31, B + 0.34], [5.02, B + 0.25], [3.12, B + 0.25]], 0.03, 2), -2.815, -2.785, X.walnut, { bevel: 0.006, steps: 1 }); // board between the berths (gallery no. 34)
  for (const [a, b] of [[2.06, 2.72], [2.87, 3.53]]) {                                  // photographed made up as two singles
    drape(K, X, CLOTH.plaid, [a, (a + b) / 2, b].map((u) => [[-u, B + 0.207, 4.45], [-u, B + 0.209, 4.8], [-u, B + 0.207, 5.15]]));
    cushion(K, X, CLOTH.navy, [-(a + b) / 2, B + 0.35, 3.62], 0.52, 0.34, 0.13, 0, 0.6);
  }
  for (const u of [2.1, 2.86]) T.pillow(u, u + 0.62, 3.14, 3.52, B + 0.19);
  const ss = range(3.05, 5.35, 0.3);
  H.wallU(3.58, 3.05, 5.35, B, 0.8, -1, X.walnut);
  K.band(ss.map((s) => [-3.56, 0.8, s]), ss.map((s) => [-(tLin(s, 0.8) + 0.02), 0.8, s]), X.walnut, { face: [0, 1, 0] });
  T.bulk(5.335, [[2.2, SO], [2.05, B + 0.01]], X.walnut2); 
  T.bulk(5.36, [[2.2, SO], [1.97, 0.38], [1.9, 0.82], [1.9, ceil(5.36)]], M.liner2, [[flip ? 2.47 : 2.4, 3.22, DOOR]]);
  T.lamp(2.7, 3.4); T.lamp(3.2, 4.8);
  for (let k = 0; k < 6; k++) paint(H.box(2.2, 2.204, 3.7, 4.1, 1.42 + k * 0.035, 1.432 + k * 0.035, X.deco), 'louvre');   // louvred locker door
  H.quad([[2.17, 1.199, 3.06], [2.19, 1.199, 3.06], [2.19, 1.199, 5.33], [2.17, 1.199, 5.33]], X.led, { face: [0, -1, 0] });   // strip light under the lockers
  wallFan(K, M, X, -1, 5.22, 1.6);

  // --- passage, s 5.36..9.16
  T.floor(2.15, 5.33, 9.16);
  T.ceil(flip ? 2.4 : 2.25, 5.36, 9.16);
  if (flip) {
    for (const [a, b] of [[5.36, 7.395], [7.995, 9.16]]) { T.wall(2.42, a, b, SO, 0.95, 1, X.walnut); T.wall(2.42, a, b, 0.95, null, 1, a < 6 ? X.walnut : M.liner); }
    T.doors(2.42, [5.88, 6.4, 6.9], SO + 0.08, 1.75, 1); T.doors(2.42, [8.58], SO + 0.08, 0.95, 1);
  } else {
    T.wall(2.35, 5.36, 6.235, SO, null, 1, X.walnut); T.doors(2.35, [5.9], SO + 0.08, 1.75, 1);
    T.wall(2.27, 6.885, 9.16, SO, 0.95, 1, X.walnut); T.wall(2.27, 6.885, 9.16, 0.95, null, 1, M.liner); T.doors(2.27, [7.3, 7.9, 8.5], SO + 0.08, 0.95, 1);
  }
  T.unit(3.25, 5.37, 5.93, SO, null, X.walnut, null, M.liner2);
  // frame of the sliding door that closes off the aft cabin
  const jamb = flip ? 2.44 : 2.37;
  for (const u of [jamb, 2.88]) H.box(u - 0.02, u + 0.02, 5.91, 5.97, SO, DOOR + 0.02, X.walnut);
  H.box(jamb, 2.88, 5.91, 5.97, DOOR - 0.02, ceil(5.95), M.liner);

  // --- guest WC, s 5.95..7.03 (sliding door from the passage)
  T.partition(2.9, 5.95, 7.05, M.liner, M.liner, [6.5, 6.97]);
  T.bulk(5.96, [[2.9, SO], [2.9, ceil(5.96)]], M.liner2); T.bulk(7.04, [[2.9, SO], [2.9, ceil(7.04)]], M.liner2);
  toilet(K, M, X, -1, 3.19, 5.961, SO, [0, 1]);
  T.vanity(3.45, 5.98, 7.02, [3.49, 3.63, 6.52, 6.92], 3.665, [6.5]);
  decal(K, X, 'wc', [-3.4465, 0.48, 6.56], [-3.4465, 0.48, 6.7], [-3.4465, 0.58, 6.7], [-3.4465, 0.58, 6.56]);        // flush plate on the vanity (gallery no. 33)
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
  for (const [a, b] of flip ? [[6.6, 7.1], [8.58, 9.05]] : [[7.12, 7.62], [8.58, 9.05]]) floorHatch(K, X, -1, flip ? 2.47 : 2.42, 2.84, a, b, SO);

  forwardCabin(K, M, X, T, -1, false);
}

// ---------------------------------------------------------- starboard: owner

function stbdHull(K, M, X, flip) {
  const T = tools(K, M, X, 1), H = T.H, pan = Y.pan;

  // --- bathroom aft: walk-in shower s 3.05..4.28 with its sole recessed, then vanity and WC
  T.ceil(2.2, 4.28, 5.38);
  // shower deckhead, let up under the coaming to give the published 1.96 m over the recessed pan
  const up = pan + 1.96, us = range(3.05, 4.28, 0.3), ud = (s) => Dr(s) - 0.04;
  K.band(us.map((s) => [2.2, up, s]), us.map((s) => [ud(s), up, s]), M.liner, { face: [0, -1, 0] });
  K.band(us.map((s) => [ud(s), ceil(s), s]), us.map((s) => [ud(s), up, s]), M.liner, { face: [-1, 0, 0] });
  T.ceil(ud, 3.05, 4.28);
  H.wallS(4.28, 2.2, ud(4.28), ceil(4.28), up + 0.002, -1, M.liner2);
  T.floor(2.2, 3.05, 4.28, M.wet, pan);
  H.wallS(4.28, 2.2, 3.45, pan, SO, -1, M.wet);
  T.floor(2.2, 4.28, 5.38);
  T.wall(2.22, 3.05, 4.28, pan, up + 0.005, 1, M.wet);
  T.wall(2.22, 4.28, 5.38, SO, null, 1, X.walnut); T.doors(2.22, [4.65, 5.0], 0.6, 1.66, 1);
  const w = [2.45, 3.05, 1.3, 1.6];
  T.bulk(3.05, [[2.2, pan], [2.2, up + 0.005]], M.liner2, [[w[0], w[1], w[3], w[2]]], false); T.reveal(3.0, 3.05, ...w);
  T.unit(3.3, 3.07, 3.5, pan, 0.28, M.wet, M.wet, M.liner2);                            // corner seat
  T.bulk(4.28, [[2.24, SO], [2.24, 1.72]], M.showerGlass, [[2.55, 3.1, 1.68]], false);
  H.rod([2.24, 1.72, 4.28], [3.75, 1.72, 4.28], 0.012, M.steel); H.rod([3.06, 0.8, 4.25], [3.06, 1.0, 4.25], 0.01, M.steel);
  T.showerHead(2.26, 3.75, pan);
  toilet(K, M, X, 1, 2.221, 4.75, SO, [1, 0]);
  decal(K, X, 'wc', [2.2225, 0.62, 4.68], [2.2225, 0.62, 4.82], [2.2225, 0.72, 4.82], [2.2225, 0.72, 4.68]);
  T.vanity(3.17, 4.33, 5.35, [3.25, 3.52, 4.48, 5.14], 3.62, [4.67, 5.01]);                                       // long trough basin (gallery no. 37)
  for (const y of [0.22, 1.32]) cbox(K, 3.085, 3.125, 4.27, 4.29, y, y + 0.075, M.steel, 0.004);                      // glass door hinges
  K.rod([2.54, 0.85, 4.275], [2.54, 1.25, 4.275], 0.008, M.steel, { seg: 6 });
  cbox(K, 2.66, 2.74, 3.61, 3.69, Y.pan, Y.pan + 0.004, M.steel, 0.002);                                            // drain
  cbox(K, 2.4, 3.1, 3.056, 3.116, 1.625, 1.695, M.gel, 0.012);                                                      // blind over the aft window
  T.unit(3.58, 4.33, 5.35, 1.05, null, X.mirror, null); H.ceil(3.58, 3.9, 4.33, 5.35, 1.05, X.walnut); T.doors(3.58, [4.67, 5.01], 1.06, 1.72);
  T.bulk(5.38, [[2.2, SO], [2.2, ceil(5.38)]], M.liner2, [[2.5, 3.08, DOOR]]);
  T.lamp(2.6, 3.6, up); T.lamp(2.9, 4.6); T.lamp(2.9, 5.15);
  K.side(1).box(3.555, 3.6, 4.33, 5.35, 1.03, 1.055, X.walnut);                                                      // walnut ledge under the mirror

  // --- dressing passage, s 5.38..9.16
  T.floor(2.15, 5.38, 9.16);
  const wall = flip ? 2.35 : 2.45;
  T.ceil(flip ? 2.25 : 2.43, 5.38, 9.16);
  for (const [a, b] of flip ? [[5.38, 6.235], [6.885, 9.16]] : [[5.38, 7.395], [7.995, 9.16]]) {
    T.wall(wall, a, b, SO, 0.95, 1, X.walnut); T.wall(wall, a, b, 0.95, null, 1, a < 6 ? M.liner : X.walnut);
  }
  T.doors(wall, flip ? [5.8] : [6.0, 6.6], SO + 0.08, 0.95, 1); T.doors(wall, flip ? [7.45, 8.02, 8.59] : [8.6], SO + 0.08, 1.75, 1);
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
  picture(K, M, X, 'tree', 1, 5.38, 3.2, 3.48, 1.0, 1.378, 1);                                                      // gallery no. 36
  for (const [a, b] of flip ? [[5.38, 5.8], [5.8, 6.235]] : [[5.38, 6.0], [6.0, 6.6], [6.6, 7.395]]) for (let k = 0; k < 6; k++) paint(K.box(wall + 0.0005, wall + 0.005, a + 0.06, b - 0.06, 0.56 + k * 0.05, 0.572 + k * 0.05, X.deco), 'louvre');
  floorHatch(K, X, 1, 2.55, 3.08, 6.75, 7.25, SO); floorHatch(K, X, 1, 2.55, 3.08, 8.55, 9.0, SO);

  forwardCabin(K, M, X, T, 1, true);

  // --- walk-in locker in the bow, s 11.73..13.5
  const inner = (s, y) => tIn(s, y) + 0.05, a = 11.74, b = 13.5, cs = range(a, b, 0.25);
  T.floor((s) => inner(s, SO) - 0.02, a, b); T.ceil((s) => inner(s, ceil(s)) - 0.02, a, b);
  K.grid(cs.map((s) => Array.from({ length: 7 }, (_, k) => { const y = SO + ((ceil(s) - SO) * k) / 6; return new THREE.Vector3(inner(s, y), y, -s); })), M.liner, { face: [1, 0, 0] });
  const ep = []; for (let k = 0; k <= 6; k++) { const y = SO + ((ceil(b) - SO) * k) / 6; ep.push([inner(b, y) - 0.02, y]); }
  T.bulk(b, ep, M.liner2);
  for (const y of [0.45, 0.9, 1.35]) {
    const q = range(12.1, b - 0.02, 0.25), uo = (s) => tLin(s, y) + 0.01;
    K.band(q.map((s) => [uo(s) - 0.28, y, s]), q.map((s) => [uo(s), y, s]), X.walnut, { face: [0, 1, 0] });
    K.band(q.map((s) => [uo(s) - 0.28, y - 0.02, s]), q.map((s) => [uo(s), y - 0.02, s]), X.walnut, { face: [0, -1, 0] });
    K.band(q.map((s) => [uo(s) - 0.28, y - 0.02, s]), q.map((s) => [uo(s) - 0.28, y, s]), X.walnut, { face: [-1, 0, 0] });
  }
  T.lamp(2.8, 12.3);
}
