// Starboard after cabin and landing below the U-shaped galley: berth fore-and-aft, stairs opposite
// those to port. From the builder's hull plan for the U-shaped galley boat.

import { tLin } from './lines.js';
import { flat, plank, rect } from './util.js';
import { F, BED, LOW, MID, A0, S1, S2, aftWall } from './cabins.js';
import { mattress, cover, folded, cushioned, sockets } from './furniture.js';
import { reader, fan, plate, decal, rectOn, rrect, bottle, cup, stub } from './bits.js';

export function afterCabin(K, M, W, T) {
  const { H, sd, at } = T, OUT = T.side(1);

  // --- after cabin, s 2.87 .. 6.25: berth fore-and-aft, head aft
  T.floor(2.3, A0, S1);
  T.ceil(2.2, A0 + 0.2, S1, LOW); T.seamU(2.86, A0 + 0.2, S1, LOW); T.seamS(4.95, 2.2, 3.85, LOW);
  H.ceil(2.2, 2.7, A0, A0 + 0.2, LOW, W.ceiling); T.ceil(2.7, A0, A0 + 0.2, 1.76);
  H.wallS(A0 + 0.2, 2.7, 3.9, 1.76, LOW, 1, W.cabin); H.wallU(2.7, A0, A0 + 0.2, 1.76, LOW, -1, W.cabin);
  aftWall(T, M, W, [[2.2, BED - 0.1], [2.2, LOW]]);
  // inboard side: walnut band, a lit ledge, paler lining above
  T.face(2.2, A0, 5.3, BED - 0.1, 1.14, W.walnut); T.face(2.2, A0, 5.3, 1.14, LOW, W.lining); H.box(2.2, 2.26, A0, 4.88, 1.14, 1.17, W.walnut); H.box(2.205, 2.22, A0 + 0.04, 4.84, 1.17, 1.178, M.lamp);
  for (const s of [3.55, 4.22]) H.box(2.2, 2.203, s - 0.002, s + 0.002, BED, 1.14, W.trim);
  for (const [u, y, d] of [[2.42, 1.5, sd], [3.55, 1.7, -sd]]) reader(K, M, at(u, y, A0 + 0.004), 'fwd', -d, 0.24); sockets(K, W, at(2.34, 1.3, A0 + 0.004), 'fwd'); fan(K, M, W, at(2.2, 1.62, 3.5), OUT);
  H.box(2.2, 2.42, A0, 4.88, BED - 0.02, BED, W.walnut);
  T.H.wallS(4.9, 2.22, tLin(4.9, 0) - 0.005, F, BED, 1, W.walnut);
  flat(K, [[2.2, A0], [tLin(A0, BED) - 0.005, A0], [tLin(3.9, BED) - 0.005, 3.9], [tLin(4.9, BED) - 0.005, 4.9], [2.2, 4.9]], BED, W.walnut);
  // berth end: two drawers and a louvred vent, rounded board at the foot of the mattress
  T.frontS(W.walnut, 4.902, 2.58, 3.46, 0.06, 0.6, 1, [[0, 0.88, 0.32, 0.6, 'u'], [0, 0.88, 0, 0.32, '']]); decal(K, W, 'louvre', rectOn(at(3.02, 0.22, 4.9125), 'fwd', 0.36, 0.15)); H.box(2.56, 3.48, 4.9, 4.915, F, 0.055, W.trim);
  H.box(2.5, 3.62, 4.885, 4.915, BED - 0.1, BED + 0.05, W.walnut); H.rod([2.5, BED + 0.05, 4.9], [3.62, BED + 0.05, 4.9], 0.0152, W.walnut, { seg: 8 });
  const u1 = tLin(2.95, 0.95) - 0.02, lay = (a, b) => [sd * a, b];
  mattress(K, W, sd * 2.24, sd * u1, A0 + 0.02, 4.88, BED + 0.01);
  cover(K, W.sheet, 2.25, u1, 3.65, 4.86, BED + 0.2, lay, { open: [0, 0], lift: 0.012, seed: 3 }); cover(K, W.sheet, 2.25, u1, 3.52, 3.85, BED + 0.2, lay, { open: [0, 0], lift: 0.026, seed: 5 });
  cover(K, W.throw, 2.25, u1, 4.05, 4.62, BED + 0.2, lay, { open: [0, 0], lift: 0.037, seed: 2 });
  for (const [u, t] of [[2.68, 2], [3.43, -2]]) T.pillow(u, 3.14, 0.66, 0.42, t);
  T.prop(W.rust, 2.68, 3.28, 0.5, 0.38, 'fwd', { turn: 3 }); T.prop(W.rust, 3.4, 3.28, 0.5, 0.38, 'fwd', { turn: -3 }); T.prop(null, 3.04, 3.45, 0.46, 0.3, 'fwd', { cell: 'stripe', d: 0.13 });
  // bedside unit, hanging locker
  H.box(2.2, 2.55, 4.898, 5.28, F, BED - 0.02, W.walnut); H.prism(rrect(2.2, 2.57, 4.89, 5.285, 0.02), BED - 0.02, BED, W.walnutF); T.frontU(W.walnut, 2.552, 4.91, 5.27, 0.05, 0.69, 1, [[0, 0.36, 0.44, 0.69, 'u'], [0, 0.36, 0, 0.44, 'u']], { d: 0.008 });
  bottle(K, M, W, sd * 2.36, BED, 5.12, 'glass', 0.03, 0.19); cup(K, W, sd * 2.44, BED, 5.04, 'glass');
  H.box(2.5, 2.558, 5.29, S1 - 0.01, F, LOW, W.walnut); T.frontU(W.walnut, 2.56, 5.3, S1 - 0.02, 0.05, LOW - 0.07, 1, [[0, 0.465, 0, LOW - 0.07, 'r'], [0.465, 0.93, 0, LOW - 0.07, 'l']]); T.H.wallS(5.29, 2.2, 2.57, F, LOW, -1, W.walnut);
  // seat outboard, chest of drawers
  H.box(3.48, tLin(5.0, 0) - 0.01, 4.93, 5.45, F, 0.42, W.walnut); cushioned(K, W, W.cream, sd * 3.47, sd * (tLin(5.0, 0.42) - 0.01), 4.93, 5.45, 0.42, 0.51);
  H.box(3.42, tLin(5.5, 0) - 0.01, 5.47, S1 - 0.02, F, 0.86, W.walnut); T.frontU(W.walnut, 3.42, 5.48, S1 - 0.03, 0.06, 0.78, -1, [0, 1, 2].map((i) => [0, 0.74, i * 0.26, (i + 1) * 0.26, 'u'])); H.box(3.412, 3.42, 5.48, S1 - 0.03, F, 0.06, W.trim); plank(H, W, rect(3.4, tLin(5.5, 0.88) - 0.01, 5.47, S1 - 0.02), 0.86, 0.9);
  folded(K, W.sheet, sd * 3.62 - 0.14, sd * 3.62 + 0.14, 5.6, 5.95, 0.9, 3, 0.035);
  T.hatch(3.28, 4.1, LOW, 0.56); T.hatch(3.33, 5.6, LOW, 0.42); T.blind(3.15, 4.9); T.spots([3.35, 4.75, 5.95]);
  T.lamp(2.85, 5.75, LOW); T.lamp(2.6, 3.4, LOW); T.lamp(2.6, 4.6, LOW);
  T.bulk(S1, [[2.2, F], [2.2, MID]], W.cabin, [[2.64, 3.32, 1.82]]); plate(K, W, 'twin', at(3.44, 1.12, S1), 'aft', 0.075, 0.075, 0.008); plate(K, W, 'louvre', at(3.52, 1.72, S1), 'aft', 0.2, 0.13, 0.008);
  T.walk(2.72, 3.3, 5.0, 6.17); T.walk(2.76, 3.2, 6.1, 6.45);

  // --- landing: washing machine outboard under a walnut top, shelves over it
  H.box(3.43, tLin(6.6, 0) - 0.01, S1 + 0.02, S2 - 0.02, F, 0.88, W.trim); plank(H, W, rect(3.38, tLin(6.6, 0.9) - 0.01, S1 + 0.02, S2 - 0.02), 0.88, 0.92);
  washer(K, M, W, T, 3.43, 6.61, 0.04); for (const s of [S1 + 0.035, S2 - 0.035]) H.box(3.4, 3.43, s - 0.015, s + 0.015, F, 0.88, W.walnut);
  for (const y of [1.28, 1.6]) { H.box(3.62, tLin(6.6, y) - 0.005, S1 + 0.02, S2 - 0.02, y - 0.025, y, W.cabin); H.box(3.605, 3.622, S1 + 0.02, S2 - 0.02, y - 0.03, y + 0.02, W.trim); }
  for (const [s, c, h] of [[6.36, 'offwhite', 0.2], [6.46, 'navy', 0.18], [6.56, 'straw', 0.15]]) bottle(K, M, W, sd * 3.72, 0.92, s, c, 0.04, h); folded(K, W.denim, sd * 3.75 - 0.08, sd * 3.75 + 0.08, 6.4, 6.66, 1.28, 4, 0.03); folded(K, W.sheet, sd * 3.75 - 0.08, sd * 3.75 + 0.08, 6.5, 6.8, 1.6, 4, 0.03);
  T.walk(2.76, 3.2, 6.75, 7.1);
}

/** Washing machine with its door in the plane u, facing inboard: s is its middle, y its foot. */
export function washer(K, M, W, T, u, s, y) {
  const { at, sd } = T, IN = T.side(-1), w = 0.6, h = 0.82, c = at(u - 0.012, y + h / 2, s); plate(K, W, 'washer', c, IN, w, h, 0.012);
  const o = (k) => [c[0] - sd * k, y + h * 0.42, s]; // the glass bulges out of the door ring
  stub(K, M.alu, o(0.012), IN, 0.2, 0.012, { seg: 28, r2: 0.185 }); stub(K, M.appliance, o(0.02), IN, 0.15, 0.012, { seg: 24, r2: 0.12 }); K.rod([o(0.03)[0], o(0)[1] - 0.04, s + 0.168], [o(0.03)[0], o(0)[1] + 0.04, s + 0.168], 0.012, M.steel, { seg: 8 });
}
