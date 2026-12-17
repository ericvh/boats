// Hull accommodation, from the builder's hull plan for the L-shaped galley boat:
//   port:      owner's cabin, landing with the companionway, office and dressing, bathroom forward
//   starboard: guest cabin aft, landing with the laundry, separate WC, shower room, guest cabin forward;
//              its stairs come down 0.96 m further aft than those to port, behind the galley
// u is |t|, the distance from the boat's centreline, so one description serves either side.
//
// The hulls run under the nacelle furniture, as on the real boat: the owner's berth head is
// below the pilot berth, the guest berth head is in a niche below the dining settee, and the
// separate WC's basin is in a niche below the forward cockpit seat.

import { Y, tLin, tLinIn, tWing } from './lines.js';
import { CABIN_AFT } from './hull.js';
import { range, uniq, flat, walkRect, walk, plank, rect } from './util.js';
import { STAIR } from './nacelle.js';

const F = Y.hull, BED = Y.bed, LOW = Y.low, MID = Y.mid, FWD = 2.1;
const A0 = CABIN_AFT + 0.03;   // after end of the cabins
const [S1, S2] = STAIR.port, S3 = 9.35; // bulkheads either side of the port companionway (S2 to starboard too), and forward of the hull passage

export function buildCabins(K, M, W) {
  port(K, M, W, tools(K, M, W, -1));
  starboard(K, M, W, tools(K, M, W, 1));
}

function tools(K, M, W, sd) {
  const H = K.side(sd), [S1, S2] = sd < 0 ? STAIR.port : STAIR.stbd, sa = S1 + 0.11, sb = S2 - 0.09;
  const t = {
    H, sd,
    /** Visible floor from u out to the hull lining. */
    floor(u, s0, s1, mat = W.floor, y = F) {
      const ss = range(s0, s1, 0.4);
      K.band(ss.map((s) => [sd * Math.max(u, tWing(s, y) + 0.02), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { face: [0, 1, 0] });
    },
    walk: (u0, u1, s0, s1, y = F) => walkRect(K, sd * u0, sd * u1, s0, s1, y),
    ceil(u, s0, s1, y) {
      const ss = uniq([...range(s0, s1, 0.4), ...[10.56, 10.58].filter((s) => s > s0 && s < s1)]); // the hull parts from the bridgedeck here
      K.band(ss.map((s) => [sd * (s < 10.57 ? u : Math.max(u, tLinIn(s, y) - 0.03)), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.03), y, s]), W.ceiling, { face: [0, -1, 0] });
    },
    /**
     * Transverse bulkhead from an inboard profile [[u, y] bottom..top] out to the lining,
     * with framed doorways [u0, u1, height].
     */
    bulk(s, inner, mat = W.cabin, doors = []) {
      const a = inner[0][1], b = inner[inner.length - 1][1], pts = inner.slice();
      for (let i = 8; i >= 0; i--) { const y = a + ((b - a) * i) / 8; pts.push([tLin(s, y) + 0.03, y]); }
      H.sheet(s, pts, mat, { holes: doors.map(([p, q, h]) => [[p, a + 0.01], [q, a + 0.01], [q, h], [p, h]]) });
      for (const [p, q, h] of doors) {
        for (const u of [p, q]) H.box(u - 0.025, u + 0.025, s - 0.035, s + 0.035, a, h, W.trim);
        H.box(p - 0.025, q + 0.025, s - 0.035, s + 0.035, h, h + 0.05, W.trim);
      }
    },
    lamp: (u, s, y) => H.box(u - 0.045, u + 0.045, s - 0.045, s + 0.045, y - 0.012, y - 0.004, M.lamp),
    /** Panel facing outboard at constant u. */
    face: (u, s0, s1, y0, y1, mat, o) => H.wallU(u, s0, s1, y0, y1, 1, mat, o),
    /** Open shelves with charcoal edges, facing outboard (dir 1) or inboard (-1). */
    shelves(u, s0, s1, ys, dir) {
      for (const y of ys) H.box(u, u + dir * 0.03, s0, s1, y - 0.045, y, W.trim);
    },
    toilet(u, s0) { // pan facing forward, cistern against the after wall
      H.rbox(u - 0.18, u + 0.18, s0 + 0.04, s0 + 0.5, F, F + 0.41, M.ceramic, 0.09);
      H.rbox(u - 0.19, u + 0.19, s0, s0 + 0.1, F, F + 0.8, M.ceramic, 0.04);
    },
    tap(u, s, y, du, ds) {
      H.rod([u, y, s], [u, y + 0.2, s], 0.013, M.black); H.rod([u, y + 0.2, s], [u + du, y + 0.18, s + ds], 0.012, M.black);
    },
    shower(u, s, y) {
      H.rod([u, y - 0.12, s], [u, y - 0.105, s], 0.11, M.black, { seg: 20 }); H.rod([u, y - 0.105, s], [u, y, s], 0.012, M.black);
    },
    drain(u, s) { H.box(u - 0.17, u + 0.17, s - 0.18, s + 0.18, F + 0.012, F + 0.018, M.black); },
    /** Reading lamp on a short black arm, on the wall at s, reaching dir (+1 forward, -1 aft). */
    reading(u, s, y, dir) { H.rod([u, y, s], [u + 0.02, y + 0.02, s + dir * 0.14], 0.008, M.black); H.rod([u + 0.02, y + 0.02, s + dir * 0.14], [u + 0.1, y + 0.01, s + dir * 0.15], 0.014, M.black); },
    /** Daggerboard case, through from sole to deck. */
    trunk(u0, u1, top) { H.box(u0, u1, 7.55, 8.35, F, top, W.cabin); },
  };

  // ---- companionway: three treads between the saloon sole and the hull sole
  const rise = (Y.sole - F) / 4, e = [...STAIR.u.map((u) => u), 2.42], [a, b] = [S1 + 0.01, S2 - 0.01];
  for (let i = 0; i < 3; i++) {
    const y = Y.sole - rise * (i + 1);
    H.box(e[i] - 0.005, e[i + 1] + 0.02, a, b, y - 0.04, y, W.floor);
    H.wallU(e[i] - 0.004, a, b, y, y + rise - (i ? 0.04 : 0), 1, W.cabin);
    t.walk(e[i] - 0.06, e[i + 1] + 0.02, sa, sb, y);
  }
  H.wallU(e[3], a, b, F, F + rise - 0.04, 1, W.cabin);
  H.box(1.6, 1.66, S1 + 0.02, S2 - 0.02, Y.sole - 0.05, Y.sole + 0.004, W.trim);
  // cheeks, up to the saloon sole
  const cheek = [[1.6, 0.64], [2.1, 0.46], [2.26, F], [2.5, F], [2.5, Y.sole], [1.6, Y.sole]];
  for (const s of [S1 + 0.012, S2 - 0.012]) H.sheet(s, cheek, W.cabin);
  // landing between the two bulkheads
  t.floor(2.3, S1, S2);
  t.ceil(2.6, S1, S2, MID);
  H.wallU(2.6, S1, S2, MID, Y.sill, -1, W.cabin);
  t.lamp(2.9, (S1 + S2) / 2, MID);
  t.walk(2.44, sd < 0 ? 3.3 : 3.06, sa, sb);
  const sr = sd < 0 ? S2 - 0.05 : S1 + 0.05;                              // handrail, clear of the fridge to starboard
  H.rod([2.46, 0.95, sr], [1.7, 1.95, sr], 0.018, W.trim);
  return t;
}

const mattress = (H, W, u0, u1, s0, s1) => H.rbox(u0, u1, s0, s1, BED + 0.01, BED + 0.2, W.sheet, 0.05);
const pillow = (H, W, u0, u1, s0, s1) => H.rbox(u0, u1, s0, s1, BED + 0.19, BED + 0.31, W.sheet, 0.055);
/** Cushion standing on edge on the mattress. */
const cushion = (H, u0, u1, s0, s1, mat, h = 0.36) => H.rbox(u0, u1, s0, s1, BED + 0.2, BED + 0.2 + h, mat, 0.055);

// ------------------------------------------------------------------ owner's hull

function port(K, M, W, T) {
  const { H, sd } = T;

  // --- cabin, s 2.87 .. 6.25
  T.floor(2.3, A0, S1);
  T.ceil(1.5, A0 + 0.2, 5.3, LOW); T.ceil(2.3, 5.3, S1, LOW);
  H.ceil(1.5, 2.7, A0, A0 + 0.2, LOW, W.ceiling); T.ceil(2.7, A0, A0 + 0.2, 1.76);
  H.wallS(A0 + 0.2, 2.7, 3.9, 1.76, LOW, 1, W.cabin); H.wallU(2.7, A0, A0 + 0.2, 1.76, LOW, -1, W.cabin);
  aftWall(T, M, W, [[1.5, BED - 0.1], [1.5, LOW]]);
  // berth head: alcove under the pilot berth
  T.face(1.515, A0, 5.3, BED - 0.1, 1.2, W.walnut); T.face(1.515, A0, 5.3, 1.2, LOW, W.cabin);
  H.box(1.515, 1.545, A0, 5.28, 1.2, 1.212, W.joint);                                              // metal joint
  for (const s of [3.3, 4.75]) { H.rod([1.515, 1.5, s], [1.6, 1.5, s], 0.008, M.black); H.rod([1.6, 1.5, s], [1.6, 1.49, s - 0.12], 0.014, M.black); }
  H.wallS(5.3, 1.5, 2.3, BED - 0.1, LOW, -1, W.cabin);
  // berth, athwartships: 1.60 x 2.00 m
  H.box(1.5, 2.3, 3.14, 4.82, BED - 0.08, BED, W.walnut); H.box(2.3, 3.5, 3.17, 4.75, F, BED - 0.14, W.walnut); H.box(2.28, 2.5, 4.74, 4.83, F, BED - 0.14, W.walnut); H.box(2.28, 2.308, 4.74, 4.82, F, BED - 0.02, W.walnut); H.rbox(1.6, 3.56, 3.13, 4.8, BED - 0.15, BED + 0.02, W.walnut, 0.03);
  mattress(H, W, 1.58, 3.54, 3.17, 4.77);
  pillow(H, W, 1.64, 2.04, 3.28, 3.9); pillow(H, W, 1.64, 2.04, 4.05, 4.67);
  H.rbox(2.75, 3.35, 3.16, 4.78, BED + 0.185, BED + 0.212, W.throw, 0.012);
  cushion(H, 1.98, 2.12, 3.32, 3.84, W.rust, 0.4); cushion(H, 1.98, 2.12, 4.1, 4.62, W.rust, 0.4); cushion(H, 2.13, 2.25, 3.74, 4.2, W.throw, 0.28);
  H.box(2.3, 3.5, A0, 3.15, F, BED + 0.06, W.walnut); H.box(1.5, 2.3, A0, 3.15, BED - 0.08, BED + 0.06, W.walnut);
  plank(H, W, rect(3.52, tLin(3.3, 0.55) - 0.01, A0, 4.77), 0.5, 0.55);                 // ledge at the berth foot
  H.wallS(A0, 3.48, tLin(A0, 0.6) + 0.02, 0.5, BED - 0.1, 1, W.cabin);                   // wall behind it, below the berth line
  H.box(1.52, 2.3, 4.81, 5.28, BED - 0.08, BED + 0.28, W.walnut); H.box(2.28, 2.31, 4.81, 5.28, F, BED + 0.3, W.walnut);
  // lockers inboard, with mirrors over; seat outboard
  T.face(2.31, 5.28, S1, F, 0.85, W.walnut); T.face(2.31, 5.28, S1, 0.85, LOW, W.mirror);
  for (const s of [5.3, 5.77, 6.21]) H.box(2.29, 2.325, s - 0.015, s + 0.015, F, LOW, W.trim);
  H.box(2.29, 2.325, 5.28, S1, 0.83, 0.87, W.trim);
  H.box(3.34, tLin(5.4, 0.1) - 0.02, 5.3, 6.2, F, 0.38, W.walnut); H.rbox(3.33, tLin(5.4, 0.45) - 0.01, 5.3, 6.2, 0.38, 0.48, W.cream, 0.04);
  T.lamp(2.9, 5.3, LOW); T.lamp(2.0, 3.6, LOW); T.lamp(2.0, 4.5, LOW); T.lamp(3.4, 4.0, LOW);
  T.bulk(S1, [[2.2, F], [2.2, MID]], W.cabin, [[2.64, 3.32, 1.82]]);
  T.walk(2.45, 3.22, 4.95, 6.17); T.walk(2.76, 3.2, 6.1, 6.45);

  // --- landing: tall locker outboard
  H.box(3.6, tLin(6.6, 0) - 0.01, S1 + 0.02, S2 - 0.02, F, 1.12, W.walnut); H.box(3.58, tLin(6.6, 1.12) - 0.01, S1 + 0.02, S2 - 0.02, 1.12, 1.16, W.trim);
  T.bulk(S2, [[2.27, F], [2.27, MID]], W.cabin, [[2.64, 3.36, 1.86]]);
  T.walk(2.76, 3.24, 6.75, 7.2);

  // --- office and dressing, s 6.97 .. 9.35
  T.floor(2.3, S2, S3); T.ceil(2.3, S2, S3, MID);
  // lockers inboard: walnut drawers below, mirrored doors above
  T.face(2.36, S2, S3, F, 0.86, W.walnut); T.face(2.36, S2, 8.0, 0.86, MID, W.walnut); T.face(2.36, 8.0, S3, 0.86, MID, W.mirror);
  for (const s of [7.0, 8.0, 8.6, 9.32]) H.box(2.34, 2.375, s - 0.015, s + 0.015, F, MID, W.trim);
  plank(H, W, rect(2.34, 2.4, S2, S3), 0.85, 0.89);
  // L-shaped desk around the daggerboard case, stool
  const desk = [[3.42, 6.99], [3.42, 7.52], [3.36, 7.6], [3.04, 7.64], [3.04, 8.3], [tLin(8.3, 0.74) - 0.01, 8.3], [tLin(7.6, 0.74) - 0.01, 7.6], [tLin(6.99, 0.74) - 0.01, 6.99]];
  plank(H, W, desk, 0.7, 0.74);
  H.rod([3.18, F, 7.3], [3.18, 0.42, 7.3], 0.19, W.cream, { seg: 24 }); H.rod([3.18, 0.42, 7.3], [3.18, 0.5, 7.3], 0.2, W.cream, { seg: 24 });
  T.trunk(2.893, 3.007, MID);
  // wardrobe outboard, its after side fitted with shelves over the desk
  T.H.wallU(3.18, 8.32, S3, F, MID, -1, W.walnut);
  T.bulk(8.32, [[3.18, F], [3.18, MID]]);
  for (const y of [1.15, 1.45, 1.75]) H.box(3.2, 3.8, 8.16, 8.32, y - 0.04, y, W.walnut);
  H.box(3.17, 3.185, 8.83, 8.845, F, MID, M.alu);
  T.lamp(2.65, 7.4, MID); T.lamp(2.75, 8.8, MID); T.lamp(3.4, 7.6, MID);
  T.bulk(S3, [[2.27, F], [2.27, MID]], W.cabin, [[2.58, 3.12, 1.86]]);
  T.walk(2.47, 3.3, 7.06, 7.1); T.walk(2.47, 2.82, 7.06, 9.28); T.walk(2.47, 3.08, 8.45, 9.28); T.walk(2.7, 3.0, 9.2, 9.55);

  // --- bathroom, s 9.35 .. 12.53
  T.floor(2.2, S3, 12.53); T.ceil(2.0, S3, 12.53, FWD);
  H.wallS(S3 + 0.004, 2.0, 3.82, MID - 0.03, FWD, 1, W.cabin);
  T.toilet(3.37, S3 + 0.04);
  T.face(2.5, S3, 10.18, F, FWD, W.walnut); H.box(2.48, 2.505, 9.75, 9.765, F, FWD, W.trim);        // tall cupboard (laundry)
  H.wallS(10.18, 2.3, 2.5, F, FWD, 1, W.walnut); H.wallS(10.18, 2.0, 2.3, 0.86, FWD, 1, W.walnut);
  T.face(2.66, 10.18, 11.375, F, 0.82, W.walnut); H.wallS(10.18, 2.49, 2.66, F, 0.82, -1, W.walnut);
  H.sheet(11.37, [[2.66, F], [2.66, 0.84], [2.37, 0.86], [2.37, FWD], ...[FWD, 1.4, 1, 0.8, 0.6, 0.45, 0.3, 0.15, F].map((y) => [tLinIn(11.38, y) - 0.03, y])], W.cabin);
  H.box(2.28, 2.69, 10.18, 11.36, 0.82, 0.86, W.quartz);
  T.face(2.3, 10.18, 11.36, 0.86, 1.2, W.quartz); H.box(2.1, 2.36, 10.18, 11.36, 1.2, FWD, W.cabin);
  T.face(2.363, 10.2, 11.34, 1.22, 1.95, W.mirror);
  H.rbox(2.31, 2.62, 10.38, 10.82, 0.86, 0.98, M.black, 0.02); H.box(2.34, 2.59, 10.41, 10.79, 0.975, 0.985, M.appliance);
  for (const s of [10.58, 10.96]) H.box(2.355, 2.366, s - 0.002, s + 0.002, 1.22, 1.95, W.trim);        // joints between the mirror doors
  T.tap(2.32, 10.95, 0.86, 0.14, -0.1);
  H.box(2.645, 2.664, 10.2, 11.36, 0.4, 0.41, W.trim); H.box(2.645, 2.664, 10.2, 11.36, 0.79, 0.8, W.trim);
  T.bulk(11.38, [[2.44, F], [2.36, 0.4], [2.36, 1.98]], M.showerGlass, [[2.72, 3.3, 1.9]]);
  T.floor(2.3, 11.4, 12.5, W.gloss, F + 0.012); T.drain(2.98, 11.95); T.shower(2.98, 12.2, FWD);
  H.rod([2.98, 1.1, 12.48], [2.98, 1.9, 12.48], 0.014, M.black); H.rod([2.98, 0.98, 12.53], [2.98, 0.98, 12.49], 0.045, M.black, { seg: 18 });
  bulkFree(T, 12.53, FWD, W.gloss);
  T.lamp(3.0, 9.8, FWD); T.lamp(3.0, 10.8, FWD); T.lamp(2.6, 11.2, FWD); T.lamp(2.98, 11.7, FWD);
  T.walk(2.66, 3.1, 9.45, 10.3); T.walk(2.82, 3.4, 10.0, 11.3); T.walk(2.8, 3.2, 11.2, 11.5); T.walk(2.65, 3.3, 11.45, 12.35);
}

// ------------------------------------------------------------------- guest hull

function starboard(K, M, W, T) {
  const { H } = T;

  // --- after cabin, s 2.87 .. 5.29: berth athwartships, its head in a niche under the dining settee
  const [A1, A2] = STAIR.stbd, B0 = 1.735, NI = 1.42, BF = 4.37, HL = 4.6; // berth head, niche ceiling, forward side of the berth, hanging locker
  T.floor(2.3, A0, A1);
  T.ceil(2.2, A0 + 0.2, A1, LOW);
  H.ceil(2.2, 2.7, A0, A0 + 0.2, LOW, W.ceiling); T.ceil(2.7, A0, A0 + 0.2, 1.76);
  H.wallS(A0 + 0.2, 2.7, 3.9, 1.76, LOW, 1, W.cabin); H.wallU(2.7, A0, A0 + 0.2, 1.76, LOW, -1, W.cabin);
  aftWall(T, M, W, [[B0 - 0.01, BED - 0.1], [B0 - 0.01, NI + 0.005], [2.2, NI + 0.005], [2.2, LOW]]);
  T.face(B0, A0, HL, BED - 0.1, 1.16, W.walnut); T.face(B0, A0, HL, 1.16, NI + 0.005, W.cabin); H.box(B0, B0 + 0.03, A0, HL, 1.16, 1.172, W.joint);
  H.ceil(B0 - 0.005, 2.205, A0, HL + 0.005, NI, W.cabin); T.face(2.2, A0, HL + 0.005, NI, LOW, W.cabin);
  for (const s of [3.3, 4.02]) { H.rod([B0, 1.32, s], [B0 + 0.08, 1.32, s], 0.008, M.black); H.rod([B0 + 0.08, 1.32, s], [B0 + 0.08, 1.31, s - 0.12], 0.014, M.black); }
  const foot = tLin(2.95, 0.95) - 0.02;
  flat(K, [[B0 - 0.005, A0], [tLin(A0, BED) - 0.005, A0], [tLin(3.6, BED) - 0.005, 3.6], [tLin(BF, BED) - 0.005, BF], [B0 - 0.005, BF]], BED, W.walnut);
  H.wallS(BF, 2.22, tLin(BF, 0) - 0.005, F, BED, 1, W.walnut);
  mattress(H, W, B0 + 0.03, foot, A0 + 0.04, BF - 0.01);
  pillow(H, W, 1.79, 2.19, 2.99, 3.6); pillow(H, W, 1.79, 2.19, 3.69, 4.3);
  H.rbox(2.85, 3.45, A0 + 0.03, BF, BED + 0.185, BED + 0.212, W.throw, 0.012);
  cushion(H, 2.16, 2.3, 3.04, 3.54, W.rust); cushion(H, 2.16, 2.3, 3.74, 4.24, W.rust); cushion(H, 2.31, 2.43, 3.4, 3.9, W.throw, 0.26);
  // shelf beside the head, hanging locker between it and the stairs
  H.box(B0 - 0.005, 2.32, BF, HL + 0.01, BED - 0.08, BED + 0.06, W.walnut); H.box(2.28, 2.32, BF, HL + 0.01, F, BED + 0.05, W.walnut);
  H.wallS(HL, B0 - 0.005, 2.33, BED, LOW, -1, W.walnut); H.box(2.28, 2.33, HL, A1 - 0.005, F, LOW, W.walnut);
  H.box(2.315, 2.335, 4.945, 4.96, F, LOW, W.trim);
  // step and seat outboard
  H.box(3.37, tLin(BF, 0) - 0.01, BF + 0.005, A1 - 0.02, F, 0.4, W.walnut); plank(H, W, rect(3.36, tLin(BF, 0.4) - 0.005, BF + 0.005, 4.7), 0.4, 0.44);
  H.rbox(3.36, tLin(4.8, 0.4) - 0.01, 4.7, A1 - 0.015, 0.4, 0.49, W.cream, 0.04);
  T.lamp(2.85, 4.8, LOW); T.lamp(2.6, 3.4, LOW); T.lamp(3.5, 3.4, LOW);
  T.bulk(A1, [[2.2, F], [2.2, MID + 0.006]], W.cabin, [[2.42, 3.14, 1.82]]);
  T.walk(2.44, 3.25, 4.47, A1 - 0.08); T.walk(2.54, 3.02, A1 - 0.15, A1 + 0.2);

  // --- landing and on past the galley: deep locker below the worktop, laundry outboard
  const AW = A2 - 0.01;
  H.wallS(AW, 2.26, 2.5, F, MID, -1, W.cabin); T.face(2.47, AW, S2, F, MID, W.walnut); H.box(2.46, 2.5, AW - 0.012, AW + 0.03, F, MID, W.trim);
  H.box(2.465, 2.475, 6.46, 6.475, F, MID, W.trim);
  T.floor(2.3, A2, S2); T.ceil(2.2, A2, S2, MID); T.lamp(2.85, 6.5, MID);
  T.ceil(3.6, A1 - 0.01, A1 + 0.5, MID - 0.004);                                                    // closes the joint with the lining
  const lau = (out, y) => [[3.18 - out, A1 + 0.04], [3.18 - out, 6.3], [3.46 - out, S2 - 0.02], [tLin(S2, y) - 0.01, S2 - 0.02], [tLin(6.1, y) - 0.01, 6.1], [tLin(A1, y) - 0.01, A1 + 0.04]];
  H.prism(lau(0, 0), F, 0.88, W.walnut); plank(H, W, lau(0.02, 0.9), 0.88, 0.92);
  H.box(3.17, 3.185, 5.42, 6.04, 0.04, 0.84, W.gloss);                                              // washing machine
  H.rod([3.18, 0.46, 5.73], [3.155, 0.46, 5.73], 0.2, M.steel, { seg: 28 }); H.rod([3.16, 0.46, 5.73], [3.145, 0.46, 5.73], 0.155, M.appliance, { seg: 28 });
  walk(K, [[2.57, A2 - 0.12], [3.06, A2 - 0.12], [3.06, 6.35], [3.2, 6.7], [3.2, 7.1], [2.76, 7.1], [2.74, 6.88], [2.57, 6.85]], F);
  T.bulk(S2, [[2.27, F], [2.27, MID]], W.cabin, [[2.64, 3.34, 1.86]]);

  // --- passage outboard of the daggerboard case, s 6.97 .. 9.35
  T.floor(2.2, S2, S3); T.ceil(2.2, S2, S3, MID);
  K.band([S2, 8.2, S3].map((s) => [T.sd * 3.65, 0.88, s]), [S2, 8.2, S3].map((s) => [T.sd * (tLin(s, 0.88) + 0.01), 0.88, s]), W.walnutF, { face: [0, 1, 0] }); plank(H, W, rect(3.64, 3.67, S2 + 0.02, S3 - 0.02), 0.78, 0.9);
  T.trunk(2.893, 3.007, MID);
  T.lamp(3.3, 7.4, MID); T.lamp(3.25, 8.8, MID);
  walk(K, [[2.72, 7.04], [3.5, 7.04], [3.5, 9.2], [3.12, 9.2], [3.12, 7.5], [2.98, 7.42], [2.72, 7.1]], F);

  // --- separate WC, s 6.97 .. 8.1, entered through the angled corner
  const [p, q] = [[2.5, S2 + 0.02], [2.9, 7.56]], at = (f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  const panel = (f0, f1, y0, y1, mat = W.cabin) => { const [a, b] = [at(f0), at(f1)]; H.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], mat); };
  panel(0, 0.06, F, MID); panel(0.94, 1, F, MID); panel(0.06, 0.94, 1.86, MID);
  for (const f of [0.06, 0.94]) { const a = at(f); H.rod([a[0], F, a[1]], [a[0], 1.88, a[1]], 0.026, W.trim); }
  H.rod([...mix(at(0.06), 1.88)], [...mix(at(0.94), 1.88)], 0.026, W.trim);
  T.H.wallS(8.1, 2.22, 2.9, F, MID, -1, W.cabin); T.H.wallS(8.04, 1.66, 2.23, 0.6, 1.5, -1, W.cabin); T.face(2.235, 8.02, 8.1, F, MID, W.cabin);
  T.H.wallS(S2 + 0.02, 2.2, 2.5, F, MID, 1, W.cabin); T.H.wallS(S2 + 0.02, 1.66, 2.2, 0.6, 1.5, 1, W.cabin);
  T.face(2.235, S2, 8.1, 1.5, MID, W.cabin); H.ceil(1.66, 2.235, S2, 8.04, 1.5, W.cabin); T.face(1.67, S2, 8.1, 0.6, 1.5, W.petrol);
  T.face(2.22, S2, 8.1, F, 0.76, W.walnut); H.box(1.67, 2.24, S2 + 0.02, 8.035, 0.76, 0.8, W.quartz);
  H.rbox(1.78, 2.1, 7.1, 7.54, 0.8, 0.92, M.ceramic, 0.05); T.tap(1.74, 7.32, 0.8, 0.14, 0);
  // pan against the forward wall
  H.rbox(2.24, 2.58, 7.58, 8.02, F, 0.41, M.ceramic, 0.09); H.rbox(2.25, 2.6, 7.98, 8.09, F, 0.8, M.ceramic, 0.04);
  T.lamp(2.5, 7.5, MID);
  walk(K, [[2.3, 7.08], [2.5, 7.08], [2.78, 7.5], [2.3, 7.5]], F);
  walk(K, [[2.42, 7.08], [2.95, 7.08], [3.2, 7.4], [2.68, 7.4]], F);

  // --- shower room, s 8.1 .. 9.35
  flat(K, [[2.26, 8.11], [2.885, 8.11], [2.885, S3 - 0.01], [2.26, S3 - 0.01]], F + 0.006, W.gloss);
  T.H.wallS(8.11, 2.22, 2.9, F, MID, 1, W.gloss); T.H.wallS(S3 - 0.01, 2.265, 2.9, F, MID, -1, W.gloss);
  T.face(2.27, 8.1, S3, F, MID, W.gloss);
  const dr = [8.52, 9.2];
  for (const [u, dir, mat] of [[2.885, -1, W.gloss], [2.915, 1, W.cabin]]) {
    H.wallU(u, 8.34, dr[0], F, MID, dir, mat); H.wallU(u, dr[1], S3, F, MID, dir, mat); H.wallU(u, dr[0], dr[1], 1.86, MID, dir, mat);
  }
  for (const s of dr) H.box(2.87, 2.93, s - 0.025, s + 0.025, F, 1.86, W.trim); H.box(2.87, 2.93, dr[0] - 0.025, dr[1] + 0.025, 1.86, 1.91, W.trim);
  H.box(2.2, 2.84, 8.12, 8.46, 0.72, 0.76, W.quartz); H.box(2.24, 2.84, 8.12, 8.42, F, 0.72, W.walnut);
  H.rbox(2.3, 2.72, 8.15, 8.43, 0.76, 0.88, M.black, 0.02); T.tap(2.26, 8.2, 0.76, 0.14, 0.06);
  H.quad([[2.24, 1.1, 8.125], [2.82, 1.1, 8.125], [2.82, 1.8, 8.125], [2.24, 1.8, 8.125]], W.mirror, { face: [0, 0, -1] });
  H.box(2.2, 2.38, 8.5, 9.33, 1.25, 1.95, W.walnut);                                              // wall cupboards
  T.drain(2.54, 8.88); T.shower(2.58, 9.1, MID); H.rod([2.58, 1.0, 9.32], [2.58, 1.85, 9.32], 0.014, M.black);
  T.lamp(2.6, 8.7, MID);
  T.walk(2.42, 2.82, 8.5, 9.25); T.walk(2.75, 3.2, 8.64, 9.08);

  // --- forward cabin, s 9.35 .. 12.25: berth fore-and-aft, head forward
  T.bulk(S3, [[2.27, F], [2.27, MID]], W.cabin, [[2.98, 3.5, 1.86]]);
  T.floor(2.2, S3, 10.25); T.ceil(1.9, S3, 12.25, FWD); H.wallS(S3 + 0.004, 2.0, 3.82, MID - 0.03, FWD, 1, W.cabin); H.wallS(S3 + 0.004, 2.05, 2.3, 0.45, FWD, 1, W.cabin);
  T.face(2.13, S3, 10.2, 0.45, FWD, W.mirror); for (const s of [9.37, 9.78, 10.18]) H.box(2.11, 2.145, s - 0.015, s + 0.015, 0.45, FWD, W.trim);
  T.face(2.34, S3, 10.22, F, 0.46, W.walnut); plank(H, W, rect(2.13, 2.36, S3 + 0.01, 10.2), 0.45, 0.49);
  H.wallS(10.2, 2.05, 2.16, 0.49, FWD, -1, W.walnut);
  const g = (s, y) => [tLinIn(s, y) + 0.01, tLin(s, y) - 0.01], ss = [10.22, 10.8, 11.4, 12.0, 12.24];
  K.band(ss.map((s) => [g(s, BED)[0], BED, s]), ss.map((s) => [g(s, BED)[1], BED, s]), W.cabin, { face: [0, 1, 0] });
  H.sheet(10.22, [[g(10.22, 0)[0], F], [g(10.22, 0)[1], F], [g(10.22, 0.4)[1], 0.4], [g(10.22, BED)[1], BED], [g(10.22, BED)[0], BED], [g(10.22, 0.4)[0], 0.4]], W.walnut);
  H.prism([[2.05, 10.24], [3.6, 10.24], [3.55, 11.4], [tLin(12.2, BED + 0.1) - 0.03, 12.22], [tLinIn(12.2, BED + 0.1) + 0.03, 12.22], [2.05, 11.4]], BED + 0.01, BED + 0.19, W.sheet);
  pillow(H, W, 2.2, 2.78, 11.82, 12.19); pillow(H, W, 2.86, 3.44, 11.82, 12.19);
  H.prism([[2.042, 10.232], [3.612, 10.232], [3.59, 10.95], [2.042, 10.95]], BED + 0.19, BED + 0.2, W.rust);
  cushion(H, 2.24, 2.74, 11.66, 11.8, W.rust); cushion(H, 2.9, 3.4, 11.66, 11.8, W.rust); cushion(H, 2.58, 3.06, 11.53, 11.65, W.sheet, 0.26);
  for (const u of [2.5, 3.14]) T.reading(u, 12.24, 1.6, -1);
  bulkFree(T, 12.25, FWD, W.cabin);
  H.box(tLinIn(12.2, 1.9) - 0.02, 2.2, 10.22, 12.24, 1.66, 1.98, W.walnut);          // overhead lockers, with a blue strip below
  H.box(tLinIn(12.2, 1.9) - 0.02, 2.17, 10.22, 12.24, 1.6, 1.66, W.petrol);
  T.lamp(2.9, 9.8, FWD); T.lamp(2.9, 11.0, FWD);
  T.walk(2.48, 3.48, 9.48, 10.1); T.walk(3.1, 3.4, 9.15, 9.55);
}

const mix = ([u, s], y) => [u, y, s];

/** After bulkhead of either hull, with the window that looks out over the transom. */
function aftWall(T, M, W, inner) {
  const { H } = T, top = LOW, win = [[2.95, 1.28], [3.5, 1.28], [3.5, 1.66], [2.95, 1.66]];
  const pts = [...inner];
  for (let i = 8; i >= 0; i--) { const y = inner[0][1] + ((top - inner[0][1]) * i) / 8; pts.push([tLin(A0, y) + 0.03, y]); }
  H.sheet(A0, pts, W.cabin, { holes: [win] });
  // outside face, seen from the cockpit under the side-deck step
  H.sheet(2.81, [[2.7, Y.sole], [3.64, Y.sole], [3.64, 1.8], [2.7, 1.8]], M.gel2, { holes: [win] });
  const w = win.map(([u, y]) => [u, y, 2.84]);
  H.quad(w, W.paneOut, { face: [0, 0, 1] }); H.quad(w.map(([u, y, s]) => [u, y, s + 0.004]), W.paneIn, { face: [0, 0, -1] });
  H.box(2.92, 3.53, A0 - 0.07, A0 + 0.012, 1.24, 1.28, W.trim); H.box(2.92, 3.53, A0 - 0.07, A0 + 0.012, 1.66, 1.7, W.trim);
  for (const u of [2.92, 3.5]) H.box(u, u + 0.03, A0 - 0.07, A0 + 0.012, 1.28, 1.66, W.trim);
}

/** Bulkhead across a free-standing hull, between its two linings. */
function bulkFree(T, s, top, mat) {
  const ys = [0, 0.15, 0.35, 0.6, 0.9, 1.5, top];
  T.H.sheet(s, [...ys.map((y) => [tLinIn(s, y) - 0.03, y]), ...ys.slice().reverse().map((y) => [tLin(s, y) + 0.03, y])], mat);
}
