// Starboard after cabin and landing of the L-shaped galley boat: berth athwartships with its head under
// the dining settee, and stairs 0.96 m further aft than those to port, behind the galley.
// From the builder's hull plan for the L-shaped galley boat.

import { tLin } from '../windelo54/lines.js';
import { flat, walk, plank, rect } from '../windelo54/util.js';
import { F, BED, LOW, MID, A0, S2, aftWall } from '../windelo54/cabins.js';
import { washer } from '../windelo54/aftcabin.js';
import { mattress, cover, folded, cushioned, sockets } from '../windelo54/furniture.js';
import { reader, fan, plate, decal, rectOn, bottle, cup } from '../windelo54/bits.js';
import { STBD } from './saloon.js';

export function afterCabin(K, M, W, T) {
  const { H, sd, at } = T, OUT = T.side(1);

  // --- after cabin, s 2.87 .. 5.29: berth athwartships, its head in a niche under the dining settee
  const [A1, A2] = STBD, B0 = 1.735, NI = 1.42, BF = 4.37, HL = 4.6; // berth head, niche ceiling, forward side of the berth, hanging locker
  T.floor(2.3, A0, A1);
  T.ceil(2.2, A0 + 0.2, A1, LOW); T.seamU(2.86, A0 + 0.2, A1, LOW); T.seamS(4.52, 2.2, 3.85, LOW);
  H.ceil(2.2, 2.7, A0, A0 + 0.2, LOW, W.ceiling); T.ceil(2.7, A0, A0 + 0.2, 1.76);
  H.wallS(A0 + 0.2, 2.7, 3.9, 1.76, LOW, 1, W.cabin); H.wallU(2.7, A0, A0 + 0.2, 1.76, LOW, -1, W.cabin);
  aftWall(T, M, W, [[B0 - 0.01, BED - 0.1], [B0 - 0.01, NI + 0.005], [2.2, NI + 0.005], [2.2, LOW]]);
  // the berth's long side lies along the after wall: walnut band and lit ledge as along the berths in the cabin photos (estimated here)
  H.wallS(A0 + 0.004, B0, 3.83, BED - 0.1, 1.11, 1, W.walnut); H.box(B0, 3.83, A0, A0 + 0.045, 1.11, 1.14, W.walnut); H.box(B0 + 0.04, 3.79, A0 + 0.006, A0 + 0.02, 1.14, 1.147, M.lamp);
  // head of the berth: walnut with a lit ledge; the edge of the niche finished in walnut too
  T.face(B0, A0, HL, BED - 0.1, 1.16, W.walnut); T.face(B0, A0, HL, 1.16, NI + 0.005, W.lining); H.box(B0, B0 + 0.05, A0, HL, 1.13, 1.16, W.walnut); H.box(B0 + 0.005, B0 + 0.02, A0 + 0.04, HL - 0.04, 1.16, 1.168, M.lamp);
  H.ceil(B0 - 0.005, 2.205, A0, HL + 0.005, NI, W.lining); T.face(2.2, A0, HL + 0.005, NI, LOW, W.lining); H.box(2.195, 2.212, A0 + 0.005, HL, NI - 0.004, NI + 0.035, W.walnut); H.box(2.212, 2.215, A0 + 0.005, HL, NI + 0.035, NI + 0.042, W.trim);
  for (const [s, d] of [[3.28, -1], [4.02, 1]]) reader(K, M, at(B0, 1.3, s), OUT, d, 0.24); sockets(K, W, at(B0, 1.27, 3.65), OUT); fan(K, M, W, at(2.2, 1.66, 3.1), OUT);
  for (const t of [3.3, 4.0]) K.rod(at(1.98, NI, t), at(1.98, NI - 0.006, t), 0.035, M.alu, { seg: 14 }), K.rod(at(1.98, NI - 0.004, t), at(1.98, NI - 0.0075, t), 0.024, M.lamp, { seg: 12 });
  const foot = tLin(2.95, 0.95) - 0.02, lay = (a, b) => [sd * b, a];
  flat(K, [[B0 - 0.005, A0], [tLin(A0, BED) - 0.005, A0], [tLin(3.6, BED) - 0.005, 3.6], [tLin(BF, BED) - 0.005, BF], [B0 - 0.005, BF]], BED, W.walnut);
  H.wallS(BF, 2.22, tLin(BF, 0) - 0.005, F, BED, 1, W.walnut);
  T.frontS(W.walnut, BF + 0.002, 2.36, 3.32, 0.06, 0.62, 1, [[0, 0.48, 0, 0.62, 'u'], [0.48, 0.96, 0.31, 0.62, 'u'], [0.48, 0.96, 0, 0.31, '']]); decal(K, W, 'louvre', rectOn(at(2.6, 0.215, BF + 0.0125), 'fwd', 0.34, 0.15)); H.box(2.34, 3.36, BF, BF + 0.014, F, 0.055, W.trim);
  H.box(2.32, 3.7, BF - 0.012, BF + 0.016, BED - 0.07, BED + 0.05, W.walnut); H.rod([2.32, BED + 0.05, BF + 0.002], [3.7, BED + 0.05, BF + 0.002], 0.0142, W.walnut, { seg: 8 }); // rounded board along the side
  mattress(K, W, sd * (B0 + 0.03), sd * foot, A0 + 0.04, BF - 0.015, BED + 0.01);
  cover(K, W.sheet, A0 + 0.05, BF - 0.02, 2.36, foot - 0.01, BED + 0.2, lay, { open: [0, 0], lift: 0.012, seed: 3 }); cover(K, W.sheet, A0 + 0.05, BF - 0.02, 2.26, 2.58, BED + 0.2, lay, { open: [0, 0], lift: 0.026, seed: 5 });
  cover(K, W.throw, A0 + 0.05, BF - 0.02, 2.88, 3.42, BED + 0.2, lay, { open: [0, 0], lift: 0.037, seed: 2 });
  for (const [s, t] of [[3.27, 2], [3.98, -2]]) T.pillow(2.02, s, 0.42, 0.62, t);
  T.prop(W.rust, 2.2, 3.3, 0.5, 0.36, 'out', { turn: 3 }); T.prop(W.rust, 2.2, 3.97, 0.5, 0.36, 'out', { turn: -3 }); T.prop(null, 2.36, 3.63, 0.44, 0.28, 'out', { cell: 'stripe', d: 0.13 });
  // shelf beside the head, hanging locker between it and the stairs
  H.box(B0 - 0.005, 2.32, BF, HL + 0.01, BED - 0.08, BED + 0.06, W.walnut); H.box(2.28, 2.32, BF, HL + 0.01, F, BED + 0.05, W.walnut); bottle(K, M, W, sd * 2.1, BED + 0.06, 4.49, 'glass', 0.03, 0.19); cup(K, W, sd * 2.2, BED + 0.06, 4.47, 'glass');
  H.wallS(HL, B0 - 0.005, 2.205, BED, NI + 0.005, -1, W.walnut); H.wallS(HL, 2.195, 2.33, BED, LOW, -1, W.walnut); // inboard of 2.2 it stops at the niche, below the settee
  H.box(2.28, 2.32, HL, A1 - 0.005, F, LOW, W.walnut); T.frontU(W.walnut, 2.321, HL + 0.01, A1 - 0.035, 0.05, LOW - 0.07, 1, [[0, 0.3225, 0, LOW - 0.07, 'r'], [0.3225, 0.645, 0, LOW - 0.07, 'l']]);
  // step and seat outboard
  H.box(3.37, tLin(BF, 0) - 0.01, BF + 0.015, A1 - 0.02, 0.05, 0.4, W.walnut); H.box(3.39, tLin(BF, 0) - 0.01, BF + 0.02, A1 - 0.02, F, 0.05, W.trim); T.frontU(W.walnut, 3.37, 4.4, A1 - 0.03, 0.05, 0.34, -1, [[0, 0.56, 0, 0.34, 'u'], [0.56, 0.86, 0, 0.34, '']], { d: 0.008 }); plank(H, W, rect(3.355, tLin(BF, 0.4) - 0.005, BF + 0.015, 4.7), 0.4, 0.44);
  cushioned(K, W, W.cream, sd * 3.35, sd * (tLin(4.8, 0.4) - 0.01), 4.71, A1 - 0.015, 0.4, 0.5); folded(K, W.throw, sd * 3.64 - 0.11, sd * 3.64 + 0.11, 4.95, 5.22, 0.502);
  T.hatch(3.28, 4.1, LOW, 0.56); T.blind(3.15, 4.75); T.spots([3.35, 4.45, 5.1]);
  T.lamp(2.65, 4.85, LOW); T.lamp(2.6, 3.4, LOW); T.lamp(2.65, 4.2, LOW);
  T.bulk(A1, [[2.2, F], [2.2, MID + 0.006]], W.cabin, [[2.42, 3.14, 1.82]]); plate(K, W, 'twin', at(3.26, 1.12, A1), 'aft', 0.075, 0.075, 0.008); plate(K, W, 'louvre', at(3.42, 1.72, A1), 'aft', 0.22, 0.13, 0.008);
  T.walk(2.44, 3.25, 4.47, A1 - 0.08); T.walk(2.54, 3.02, A1 - 0.15, A1 + 0.2);

  // --- landing and on past the galley: deep locker below the worktop, laundry outboard
  const AW = A2 - 0.01;
  H.wallS(AW, 2.26, 2.5, F, MID, -1, W.cabin); T.face(2.465, AW, S2, F, MID, W.trim); T.frontU(W.walnut, 2.467, AW + 0.03, S2 - 0.01, 0.05, MID - 0.07, 1, [[0, 0.48, 0, 1.2, 'r'], [0.48, 0.96, 0, 1.2, 'l'], [0, 0.48, 1.2, MID - 0.07, 'd'], [0.48, 0.96, 1.2, MID - 0.07, 'd']]); H.box(2.46, 2.5, AW - 0.012, AW + 0.03, F, MID, W.trim);
  T.floor(2.3, A2, S2); T.ceil(2.2, A2, S2, MID); T.lamp(2.85, 6.5, MID); T.hatch(3.33, 5.64, MID - 0.001, 0.42); T.spots([6.15, 6.8]);
  T.ceil(3.6, A1 - 0.01, A1 + 0.5, MID - 0.004);                                                    // closes the joint with the lining
  const lau = (out, y) => [[3.18 - out, A1 + 0.04], [3.18 - out, 6.3], [3.46 - out, S2 - 0.02], [tLin(S2, y) - 0.01, S2 - 0.02], [tLin(6.1, y) - 0.01, 6.1], [tLin(A1, y) - 0.01, A1 + 0.04]];
  H.prism(lau(0, 0), F, 0.88, W.walnut); plank(H, W, lau(0.02, 0.9), 0.88, 0.92);
  washer(K, M, W, T, 3.182, 5.71, 0.04); T.frontU(W.walnut, 3.18, 6.04, 6.28, 0.05, 0.82, -1, [[0, 0.24, 0, 0.82, 'u']], { d: 0.008 }); H.box(3.172, 3.18, A1 + 0.04, 6.3, F, 0.05, W.trim);
  // shelves with dark edges over the laundry
  for (const y of [1.3, 1.62]) { H.box(3.62, tLin(6.1, y) - 0.005, 6.0, S2 - 0.02, y - 0.025, y, W.cabin); H.box(3.605, 3.622, 6.0, S2 - 0.02, y - 0.03, y + 0.02, W.trim); }
  for (const [s, c, h] of [[6.12, 'offwhite', 0.2], [6.22, 'navy', 0.18], [6.32, 'straw', 0.15]]) bottle(K, M, W, sd * 3.74, 0.92, s, c, 0.04, h); folded(K, W.denim, sd * 3.76 - 0.08, sd * 3.76 + 0.08, 6.1, 6.36, 1.3, 4, 0.03); folded(K, W.sheet, sd * 3.76 - 0.08, sd * 3.76 + 0.08, 6.45, 6.75, 1.3, 4, 0.03);
  walk(K, [[2.57, A2 - 0.12], [3.06, A2 - 0.12], [3.06, 6.35], [3.2, 6.7], [3.2, 7.1], [2.76, 7.1], [2.74, 6.88], [2.57, 6.85]], F);
}
