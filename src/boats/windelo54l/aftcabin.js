// Starboard after cabin and landing of the L-shaped galley boat: berth athwartships with its head under
// the dining settee, and stairs 0.96 m further aft than those to port, behind the galley.
// From the builder's hull plan for the L-shaped galley boat.

import { tLin } from '../windelo54/lines.js';
import { flat, walk, plank, rect } from '../windelo54/util.js';
import { F, BED, LOW, MID, A0, S2, mattress, pillow, cushion, aftWall } from '../windelo54/cabins.js';
import { STBD } from './saloon.js';

export function afterCabin(K, M, W, T) {
  const { H } = T;

  // --- after cabin, s 2.87 .. 5.29: berth athwartships, its head in a niche under the dining settee
  const [A1, A2] = STBD, B0 = 1.735, NI = 1.42, BF = 4.37, HL = 4.6; // berth head, niche ceiling, forward side of the berth, hanging locker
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
}
