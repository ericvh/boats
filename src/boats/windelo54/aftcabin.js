// Starboard after cabin and landing below the U-shaped galley: berth fore-and-aft, stairs opposite
// those to port. From the builder's hull plan for the U-shaped galley boat.

import { tLin } from './lines.js';
import { flat, plank, rect } from './util.js';
import { F, BED, LOW, MID, A0, S1, S2, mattress, pillow, cushion, aftWall } from './cabins.js';

export function afterCabin(K, M, W, T) {
  const { H } = T;

  // --- after cabin, s 2.87 .. 6.25: berth fore-and-aft, head aft
  T.floor(2.3, A0, S1);
  T.ceil(2.2, A0 + 0.2, S1, LOW);
  H.ceil(2.2, 2.7, A0, A0 + 0.2, LOW, W.ceiling); T.ceil(2.7, A0, A0 + 0.2, 1.76);
  H.wallS(A0 + 0.2, 2.7, 3.9, 1.76, LOW, 1, W.cabin); H.wallU(2.7, A0, A0 + 0.2, 1.76, LOW, -1, W.cabin);
  aftWall(T, M, W, [[2.2, BED - 0.1], [2.2, LOW]]);
  T.face(2.2, A0, 5.3, BED - 0.1, LOW, W.cabin); H.box(2.2, 2.25, A0, 4.88, 1.14, 1.2, W.walnut);
  for (const u of [2.5, 3.0]) T.reading(u, A0 + 0.01, 1.72, 1);
  H.box(2.2, 2.42, A0, 4.88, BED - 0.02, BED, W.walnut);
  T.H.wallS(4.9, 2.22, tLin(4.9, 0) - 0.005, F, BED, 1, W.walnut);
  flat(K, [[2.2, A0], [tLin(A0, BED) - 0.005, A0], [tLin(3.9, BED) - 0.005, 3.9], [tLin(4.9, BED) - 0.005, 4.9], [2.2, 4.9]], BED, W.walnut);
  mattress(H, W, 2.24, tLin(2.95, 0.95) - 0.02, A0 + 0.02, 4.88);
  pillow(H, W, 2.36, 3.0, 2.95, 3.34); pillow(H, W, 3.12, 3.76, 2.95, 3.34);
  H.rbox(2.23, tLin(2.95, 0.95) - 0.012, 3.95, 4.6, BED + 0.185, BED + 0.212, W.throw, 0.012);
  cushion(H, 2.42, 2.92, 3.3, 3.44, W.rust); cushion(H, 3.14, 3.64, 3.3, 3.44, W.rust); cushion(H, 2.78, 3.28, 3.45, 3.57, W.throw, 0.26);
  H.box(2.2, 2.55, 4.898, 5.28, F, BED, W.walnut);                                                 // bedside unit
  H.box(2.5, 2.57, 5.29, S1 - 0.01, F, LOW, W.walnut);                                           // hanging locker
  H.box(2.55, 2.585, 5.76, 5.775, F, LOW, W.trim); T.H.wallS(5.29, 2.2, 2.57, F, LOW, -1, W.walnut);
  H.box(3.48, tLin(5.0, 0) - 0.01, 4.92, 5.45, F, 0.42, W.walnut); H.rbox(3.47, tLin(5.0, 0.42) - 0.01, 4.92, 5.45, 0.42, 0.5, W.cream, 0.03);
  H.box(3.42, tLin(5.5, 0) - 0.01, 5.47, S1 - 0.02, F, 0.86, W.walnut); plank(H, W, rect(3.4, tLin(5.5, 0.88) - 0.01, 5.47, S1 - 0.02), 0.86, 0.9);
  T.lamp(3.0, 5.6, LOW); T.lamp(2.6, 3.4, LOW); T.lamp(3.5, 3.4, LOW);
  T.bulk(S1, [[2.2, F], [2.2, MID]], W.cabin, [[2.64, 3.32, 1.82]]);
  T.walk(2.72, 3.3, 5.0, 6.17); T.walk(2.76, 3.2, 6.1, 6.45);

  // --- landing: washing machine outboard
  H.box(3.4, tLin(6.6, 0) - 0.01, S1 + 0.02, S2 - 0.02, F, 0.88, W.gloss); plank(H, W, rect(3.38, tLin(6.6, 0.9) - 0.01, S1 + 0.02, S2 - 0.02), 0.88, 0.92);
  H.rod([3.4, 0.48, 6.61], [3.375, 0.48, 6.61], 0.2, M.steel, { seg: 28 }); H.rod([3.38, 0.48, 6.61], [3.365, 0.48, 6.61], 0.155, M.appliance, { seg: 28 });
  T.walk(2.76, 3.2, 6.75, 7.1);
}
