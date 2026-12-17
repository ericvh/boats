// Saloon with the U-shaped galley: settee and long table to port, galley to starboard.
// Plan positions traced from the builder's "U-shaped galley" nacelle plan; finishes matched to the
// builder's photos of the same layout.

import { Y } from './lines.js';
import { flat, walk, walkRect, plank } from './util.js';
import { TOP, SEAT, PAD, BH, cushion } from './nacelle.js';

const y0 = Y.sole;

export function saloon(K, M, W) {
  const cush = (...a) => cushion(K, W, ...a);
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
  K.box(-1.36, -0.84, 3.5, 5.78, y0, y0 + 0.07, W.trim); K.rbox(-1.38, -0.79, 3.5, 5.81, y0 + 0.07, SEAT + 0.01, W.cream, 0.02); cush(-1.36, -0.78, 3.5, 4.66, SEAT, PAD); cush(-1.36, -0.78, 4.66, 5.82, SEAT, PAD);
  K.box(-1.4, -0.06, 2.9, 3.5, y0, SEAT, W.walnut); cush(-1.38, -0.02, 3.06, 3.56, SEAT, PAD);
  cush(-1.38, -0.02, 2.88, 3.08, PAD - 0.04, y0 + 0.9);
  cush(-1.49, -1.35, 3.06, 5.12, PAD - 0.04, y0 + 0.93);
  for (const s of [3.72, 4.82]) K.rbox(-1.36, -1.24, s - 0.2, s + 0.2, PAD - 0.01, PAD + 0.36, W.throw, 0.055); // loose cushions

  // dining table and stools
  const tb = [[-0.72, 3.57], [-0.05, 3.57], [0.02, 3.64], [0.02, 5.6], [-0.05, 5.67], [-0.72, 5.67], [-0.78, 5.6], [-0.78, 3.64]];
  plank(K, W, tb, y0 + 0.7, y0 + 0.74);
  for (const s of [4.05, 5.15]) { K.rod([-0.38, y0, s], [-0.38, y0 + 0.7, s], 0.04, M.black); K.rod([-0.38, y0, s], [-0.38, y0 + 0.02, s], 0.17, M.black, { seg: 20 }); }
  const stool = (t, s) => { K.rbox(t - 0.19, t + 0.19, s - 0.19, s + 0.19, y0 + 0.01, y0 + 0.385, W.cream, 0.03); cush(t - 0.2, t + 0.2, s - 0.2, s + 0.2, y0 + 0.38, y0 + 0.46); };
  stool(0.04, 4.09); stool(0.04, 4.67); stool(0.04, 5.28); stool(-0.37, 5.86);

  galley(K, M, W);
}

// ------------------------------------------------------------ starboard side: galley

/** After counter, outboard counter, forward counter with hob and oven, and an inboard leg with the sinks; open to the saloon aft. */
function galley(K, M, W) {
  const c = TOP - 0.04, toe = 0.07;
  const front = (pts, face) => K.quad(pts, W.walnut, { face }), blue = (pts, face) => K.quad(pts, W.petrol, { face });
  const line = (t0, t1, s0, s1, a, b) => K.box(t0, t1, s0, s1, a, b, W.trim);       // shadow gap between doors
  const kick = ([[t0, s0], [t1, s1]], face) => K.quad([[t0, y0, s0], [t1, y0, s1], [t1, y0 + toe, s1], [t0, y0 + toe, s0]], W.trim, { face });
  // after counter, outboard counter, forward counter with the hob, and the inboard leg with the sinks
  K.prism([[1.0, 2.95], [2.64, 2.95], [2.64, 6.27], [1.0, 6.27], [1.0, 4.3], [1.55, 4.3], [1.55, 5.57], [2.13, 5.57], [2.13, 3.6], [1.0, 3.6]], c, TOP, W.quartz);
  // Blue Wave: walnut faces the saloon and cockpit, petrol blue lines the inside of the U,
  // and the white quartz turns down over the ends
  K.box(1.02, 2.15, 2.97, 3.57, y0, c, W.walnut); K.box(1.0, 1.021, 2.955, 3.595, y0, c, W.quartz);
  blue([[1.02, y0 + toe, 3.58], [2.15, y0 + toe, 3.58], [2.15, c, 3.58], [1.02, c, 3.58]], [0, 0, -1]);
  K.quad([[2.15, y0 + toe, 3.58], [2.15, y0 + toe, 5.6], [2.15, c, 5.6], [2.15, c, 3.58]], W.petrol, { face: [-1, 0, 0] });
  for (const s of [4.1, 4.62, 5.12]) line(2.146, 2.15, s - 0.003, s + 0.003, y0 + toe, c);
  line(2.145, 2.15, 3.58, 5.6, c - 0.03, c - 0.012); line(2.146, 2.15, 4.1, 5.6, c - 0.27, c - 0.264);
  K.quad([[2.15, y0, 3.58], [2.15, y0, 5.6], [2.15, y0 + toe, 5.6], [2.15, y0 + toe, 3.58]], W.trim, { face: [-1, 0, 0] });
  kick([[1.02, 3.576], [2.15, 3.576]], [0, 0, -1]); kick([[1.54, 4.33], [1.54, 5.6]], [1, 0, 0]); kick([[1.53, 5.59], [2.15, 5.59]], [0, 0, 1]);
  blue([[1.53, y0, 5.6], [2.15, y0, 5.6], [2.15, c, 5.6], [1.53, c, 5.6]], [0, 0, 1]);
  K.box(1.02, 1.53, 4.32, 6.25, y0, c, W.walnut); K.box(1.0, 1.55, 4.3, 4.33, y0, c, W.quartz);
  blue([[1.535, y0 + toe, 4.33], [1.535, y0 + toe, 5.6], [1.535, c, 5.6], [1.535, c, 4.33]], [1, 0, 0]);
  line(1.535, 1.539, 4.94, 4.946, y0 + toe, c); line(1.535, 1.54, 4.33, 5.6, c - 0.03, c - 0.012);
  line(1.016, 1.02, 4.33, 5.6, c - 0.03, c - 0.012); line(1.016, 1.02, 4.97, 4.976, y0, c - 0.03);
  front([[1.53, y0, 6.262], [2.3, y0, 6.262], [2.3, c, 6.262], [1.53, c, 6.262]], [0, 0, -1]);
  K.quad([[2.3, 1.98, 6.262], [2.66, 1.98, 6.262], [2.66, c, 6.262], [2.3, c, 6.262]], W.walnut, { face: [0, 0, -1] });
  K.quad([[2.15, 1.94, 2.94], [2.66, 1.94, 2.94], [2.66, c, 2.94], [2.15, c, 2.94]], W.walnut, { face: [0, 0, 1] });
  // hob and oven in the forward counter, fridge door in the end of the inboard leg
  K.box(1.57, 2.11, 5.66, 6.12, TOP, TOP + 0.006, M.appliance);
  for (const [t, s] of [[1.71, 5.79], [1.97, 5.79], [1.71, 6.0], [1.97, 6.0]]) K.rod([t, TOP + 0.006, s], [t, TOP + 0.008, s], 0.085, M.black, { seg: 20 });
  K.quad([[1.57, y0 + 0.2, 5.594], [2.12, y0 + 0.2, 5.594], [2.12, y0 + 0.8, 5.594], [1.57, y0 + 0.8, 5.594]], M.appliance, { face: [0, 0, 1] });
  K.quad([[1.014, y0 + 0.1, 5.62], [1.014, y0 + 0.1, 6.2], [1.014, c - 0.04, 6.2], [1.014, c - 0.04, 5.62]], M.steel, { face: [-1, 0, 0] });
  // sinks and mixer
  for (const [a, b] of [[4.38, 4.66], [4.72, 4.95]]) K.box(1.16, 1.5, a, b, TOP, TOP + 0.004, M.black);
  K.pipe([[1.1, TOP, 4.69], [1.1, TOP + 0.26, 4.69], [1.32, TOP + 0.28, 4.69]], 0.016, M.black);
  // upstand against the window
  K.box(2.6, 2.655, 2.95, 6.27, TOP, Y.sill, W.quartz);
}
