// Saloon with the U-shaped galley: settee and long table to port, galley to starboard.
// Plan positions traced from the builder's "U-shaped galley" nacelle plan; finishes and fittings matched to the
// builder's photos of the same layout.

import { Y } from './lines.js';
import { flat, walk, walkRect, plank } from './util.js';
import { TOP, SEAT, PAD, BH } from './nacelle.js';
import { cushioned, fronts, pedestal, bowl, grooves, mat, board, sockets, oven, fridge, book } from './furniture.js';
import { decal, soft, pad, jar, moka, cup, tap, plate, rectOn, rrect, lathe } from './bits.js';

const y0 = Y.sole;

export function saloon(K, M, W) {
  // floor, cut out for the two stairways
  const [P0, P1] = [6.28, 6.95];
  const hole = (sd) => [[sd * 1.65, P0], [sd * 1.65, P1]];
  flat(K, [
    [-1.5, 2.8], [2.17, 2.8], [2.17, P0], ...hole(1), [2.3, P1], [2.3, BH], [-2.3, BH], [-2.3, P1],
    ...hole(-1).reverse(), [-2.02, P0], [-2.02, 5.32], [-1.5, 5.32],
  ], y0, W.floor);

  // where a visitor can stand
  walk(K, [[0.28, 2.6], [0.88, 2.6], [0.88, 6.35], [1.6, 6.35], [1.6, 6.88], [-1.6, 6.88], [-1.6, 6.38], [-0.95, 6.38], [-0.7, 6.15], [0.28, 6.15]], y0);
  walkRect(K, 0.86, 1.62, 3.72, 4.2, y0); walkRect(K, 1.62, 2.05, 3.72, 5.42, y0);  // galley

  // settee: bench along the pilot berth, returning across the after doors
  K.box(-1.36, -0.84, 3.5, 5.78, y0, y0 + 0.07, W.trim); soft(K, -1.38, -0.79, 3.5, 5.81, y0 + 0.07, SEAT + 0.01, W.cream, 0.05, 2);
  for (const [a, b] of [[3.57, 4.66], [4.665, 5.82]]) cushioned(K, W, W.cream, -1.36, -0.77, a, b, SEAT, PAD);
  K.box(-1.4, -0.06, 2.9, 3.5, y0 + 0.05, SEAT, W.walnut); K.box(-1.38, -0.1, 2.93, 3.47, y0, y0 + 0.05, W.trim);
  fronts(K, W, W.walnut, [-1.4, y0 + 0.05, 2.9], 'aft', 1.34, SEAT - y0 - 0.05, [[0, 0.67, 0, 0.27, ''], [0.67, 1.34, 0, 0.27, '']], { d: 0.008 });
  K.box(-1.36, -0.06, 2.96, 3.5, SEAT, SEAT + 0.09, W.cream); for (const [a, b] of [[-1.38, -0.7], [-0.695, -0.02]]) { cushioned(K, W, W.cream, a, b, 3.06, 3.56, SEAT, PAD); cushioned(K, W, W.cream, a, b, 2.89, 3.07, PAD - 0.02, y0 + 0.9, 'cream', 'fwd'); }
  for (const [a, b] of [[3.08, 4.09], [4.095, 5.11]]) cushioned(K, W, W.cream, -1.49, -1.35, a, b, PAD - 0.03, y0 + 0.93, 'cream', '+t');
  for (const t of [-1.395, -0.016]) { K.box(t, t + 0.008, 2.95, 2.99, SEAT - 0.14, PAD + 0.34, M.steel); K.rod([t - 0.004, SEAT - 0.07, 2.97], [t + 0.014, SEAT - 0.07, 2.97], 0.03, M.steel, { seg: 14 }); } // hinged brackets: the back flips over to face the cockpit
  for (const [s, r] of [[3.74, 4], [4.86, -5]]) pad(K, W, null, [-1.35, PAD + 0.2, s], '+t', 0.44, 0.42, 0.15, { lean: 12, turn: r, cell: 'stripe' }); // loose cushions

  // dining table and stools
  plank(K, W, rrect(-0.78, 0.02, 3.57, 5.67, 0.09, 4), y0 + 0.7, y0 + 0.74);
  for (const s of [4.05, 5.15]) pedestal(K, M, -0.38, s, y0, 0.7);
  mat(K, W, -0.2, y0 + 0.741, 4.1); mat(K, W, -0.2, y0 + 0.741, 4.68); cup(K, W, -0.5, y0 + 0.741, 4.42, 'teal'); book(K, W, -0.45, y0 + 0.741, 5.2, 0.21, 0.28, 0.3);
  const stool = (t, s) => { soft(K, t - 0.19, t + 0.19, s - 0.19, s + 0.19, y0 + 0.035, y0 + 0.385, W.cream, 0.03); K.box(t - 0.17, t + 0.17, s - 0.17, s + 0.17, y0, y0 + 0.04, W.trim); cushioned(K, W, W.cream, t - 0.2, t + 0.2, s - 0.2, s + 0.2, y0 + 0.385, y0 + 0.47); };
  stool(0.04, 4.09); stool(0.04, 4.67); stool(0.04, 5.28); stool(-0.37, 5.86);

  galley(K, M, W);
}

// ------------------------------------------------------------ starboard side: galley

/** After counter, outboard counter, forward counter with hob and oven, and an inboard leg with the sinks; open to the saloon aft. */
function galley(K, M, W) {
  const c = TOP - 0.04, toe = 0.07, ht = c - y0 - toe, sink = [[1.14, 1.49, 4.4, 4.7], [1.14, 1.49, 4.76, 4.98]];
  const kick = ([[t0, s0], [t1, s1]], f) => K.quad([[t0, y0, s0], [t1, y0, s1], [t1, y0 + toe, s1], [t0, y0 + toe, s0]], W.trim, { face: f });
  // after counter, outboard counter, forward counter with the hob, and the inboard leg with the sinks
  K.prism([[1.0, 2.95], [2.64, 2.95], [2.64, 6.27], [1.0, 6.27], [1.0, 4.3], [1.55, 4.3], [1.55, 5.57], [2.13, 5.57], [2.13, 3.6], [1.0, 3.6]], c, TOP, W.quartz, { holes: sink.map(([a, b, d, e]) => [[a, d], [b, d], [b, e], [a, e]]) });
  for (const [a, b] of [[[1.006, 4.3], [1.006, 6.27]], [[1.0, 4.306], [1.55, 4.306]], [[1.0, 3.594], [2.13, 3.594]], [[2.136, 3.6], [2.136, 5.57]], [[1.544, 4.3], [1.544, 5.57]]]) K.rod([a[0], TOP - 0.02, a[1]], [b[0], TOP - 0.02, b[1]], 0.0205, W.quartz, { seg: 8 }); // rounded edge
  // Blue Wave: walnut faces the saloon and cockpit, petrol blue lines the inside of the U,
  // and the white quartz turns down over the ends
  K.faces(1.02, 2.15, 2.97, 3.57, y0, c, W.walnut, ['aft']); K.box(1.0, 1.021, 2.955, 3.595, y0, c, W.quartz);
  fronts(K, W, W.walnut, [1.02, y0 + 0.04, 2.97], 'aft', 1.13, c - y0 - 0.04, [[0, 0.56, 0.2, 0.84, 'u'], [0.56, 1.13, 0.2, 0.84, 'u'], [0, 1.13, 0, 0.2, '']]); plate(K, W, 'vent', [1.6, y0 + 0.14, 2.958], 'aft', 0.26, 0.1, 0.004, 'grey');
  kick([[1.02, 3.576], [2.15, 3.576]], [0, 0, -1]); fronts(K, W, W.petrol, [2.15, y0 + toe, 3.58], 'fwd', 1.13, ht, [[0.02, 0.57, 0.55, ht, 'u'], [0.57, 1.13, 0.55, ht, 'u'], [0.02, 0.57, 0, 0.55, 'u'], [0.57, 1.13, 0, 0.55, 'u']]);
  K.quad([[2.15, y0, 3.58], [2.15, y0, 5.6], [2.15, y0 + toe, 5.6], [2.15, y0 + toe, 3.58]], W.trim, { face: [-1, 0, 0] });
  { const w = 1.98 / 3; fronts(K, W, W.petrol, [2.15, y0 + toe, 5.6], '-t', 2.02, ht, [0, 1, 2].flatMap((i) => [[0.02 + i * w, 0.02 + (i + 1) * w, 0.55, ht, 'u'], ...(i === 1 ? [[0.02 + i * w, 0.02 + (i + 1) * w, 0.275, 0.55, 'u'], [0.02 + i * w, 0.02 + (i + 1) * w, 0, 0.275, 'u']] : [[0.02 + i * w, 0.02 + (i + 1) * w, 0, 0.55, 'u']])])); }
  // inboard leg
  K.faces(1.02, 1.53, 4.32, 6.25, y0, c, W.walnut, ['-t']); K.box(1.0, 1.55, 4.3, 4.33, y0, c, W.quartz);
  kick([[1.54, 4.33], [1.54, 5.6]], [1, 0, 0]); fronts(K, W, W.petrol, [1.53, y0 + toe, 4.33], '+t', 1.27, ht, [[0, 0.62, 0, ht, 'u'], [0.62, 1.25, 0, ht, 'u']]);
  K.box(1.005, 1.02, 4.33, 6.25, y0, y0 + 0.05, W.trim); fronts(K, W, W.walnut, [1.02, y0 + 0.05, 6.25], '-t', 1.92, c - y0 - 0.05, [[0, 0.03, 0, 0.83, ''], [0.64, 1.28, 0, 0.83, 'u'], [1.28, 1.92, 0, 0.83, 'u']]);
  fridge(K, M, W, [1.02, y0 + 0.47, 5.915], '-t', 0.58, 0.74);
  // forward counter: oven below the hob
  kick([[1.53, 5.59], [2.15, 5.59]], [0, 0, 1]); fronts(K, W, W.petrol, [1.55, y0 + toe, 5.6], 'aft', 0.59, ht, [[0, 0.59, 0, 0.16, 'u']]); oven(K, M, W, [1.845, y0 + 0.54, 5.6], 'aft', 0.57, 0.57);
  K.quad([[1.53, y0, 6.262], [2.3, y0, 6.262], [2.3, c, 6.262], [1.53, c, 6.262]], W.walnut, { face: [0, 0, -1] });
  K.quad([[2.3, 1.98, 6.262], [2.66, 1.98, 6.262], [2.66, c, 6.262], [2.3, c, 6.262]], W.walnut, { face: [0, 0, -1] });
  K.quad([[2.15, 1.94, 2.94], [2.66, 1.94, 2.94], [2.66, c, 2.94], [2.15, c, 2.94]], W.walnut, { face: [0, 0, 1] });
  K.prism(rrect(1.56, 2.12, 5.65, 6.13, 0.02), TOP, TOP + 0.004, M.alu); decal(K, W, 'hob', rectOn([1.84, TOP + 0.0048, 5.89], 'up', 0.545, 0.465));
  // sinks with grooves beside them, pull-out mixer, soap
  for (const h of sink) bowl(K, M, M.alu, h, TOP, 0.17);
  grooves(K, W, 1.16, 1.47, [5.04, 5.08, 5.12, 5.16, 5.2, 5.24], TOP); tap(K, M.black, 1.085, TOP, 4.73, 0.23, 0, 0.27);
  lathe(K, M.black, [1.085, TOP, 4.56], [[0.018, 0], [0.018, 0.03], [0.008, 0.034], [0.008, 0.06], [0, 0.061]], 10); K.rod([1.085, TOP + 0.056, 4.56], [1.14, TOP + 0.052, 4.56], 0.005, M.black, { seg: 6 });
  // on the worktop
  moka(K, M, 1.7, TOP + 0.006, 5.78); board(K, W, 1.27, TOP, 5.55, 0.26, 0.38); jar(K, W, 2.5, TOP, 3.95, 0.055, 0.2, 'pasta'); jar(K, W, 2.5, TOP, 4.1, 0.055, 0.15, 'coffee'); cup(K, W, 1.3, TOP, 5.98, 'white'); cup(K, W, 1.22, TOP, 6.07, 'orange');
  // upstand against the window, sockets in it and in the turned-down ends
  K.box(2.6, 2.655, 2.95, 6.27, TOP, Y.sill, W.quartz);
  for (const s of [3.5, 4.6]) sockets(K, W, [2.6, TOP + 0.076, s], '-t'); sockets(K, W, [1.14, c - 0.07, 4.3], 'aft', ['socket', 'plate']); sockets(K, W, [1.43, c - 0.07, 4.3], 'aft', ['twin']); sockets(K, W, [1.0, c - 0.07, 3.27], '-t', ['twin', 'socket']);
}
