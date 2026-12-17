// Saloon with the L-shaped galley: bench to port, settee and small table to starboard, and the galley
// against the forward bulkhead.
// Plan positions traced from the builder's nacelle plan "L-shaped galley, 3".

import { Y } from '../windelo54/lines.js';
import { flat, walk, rect, plank } from '../windelo54/util.js';
import { TOP, SEAT, PAD, BH, cushion } from '../windelo54/nacelle.js';

const y0 = Y.sole;
/** After and forward side of each stairwell. */
export const PORT = [6.25, 6.97], STBD = [5.29, 5.97];

export function saloon(K, M, W) {
  const cush = (...a) => cushion(K, W, ...a);
  // floor, cut out for the two stairways
  const [P1, P2] = PORT, A2 = STBD[1];
  flat(K, [
    [-1.5, 2.8], [1.65, 2.8], [1.65, A2 - 0.02], [1.75, A2 - 0.02], [1.75, BH], [-2.3, BH], [-2.3, P2 - 0.02],
    [-1.65, P2 - 0.02], [-1.65, P1 + 0.03], [-2.02, P1 + 0.03], [-2.02, 5.32], [-1.5, 5.32],
  ], y0, W.floor);
  flat(K, rect(1.65, 2.66, 2.8, 2.865), y0, W.floor); flat(K, rect(-2.66, -1.5, 2.8, 2.865), y0, W.floor); // sill of the after doors

  // where a visitor can stand
  walk(K, [ // in from the cockpit, forward along the bench; round the table to the stairs and the galley
    [-0.68, 2.6], [-0.02, 2.6], [-0.02, 3.66], [-0.28, 3.7], [-0.28, 4.32], [0.02, 4.4], [0.02, 4.9], [1.3, 4.9], [1.3, 5.4], [1.62, 5.4], [1.62, 5.84],
    [1.57, 5.9], [1.57, 6.2], [0.82, 6.2], [0.82, 5.25], [-0.1, 5.25], [-0.1, 6.88], [-1.6, 6.88], [-1.6, 6.38], [-0.95, 6.38], [-0.68, 6.15],
  ], y0);

  // straight bench along the pilot berth
  K.box(-1.36, -0.84, 3.06, 5.78, y0, y0 + 0.07, W.trim); K.rbox(-1.38, -0.79, 3.0, 5.81, y0 + 0.07, SEAT + 0.01, W.cream, 0.02);
  for (const s of [3.0, 3.94, 4.88]) cush(-1.36, -0.78, s, s + 0.94, SEAT, PAD);
  for (const s of [3.0, 4.06]) cush(-1.49, -1.35, s, s + 1.06, PAD - 0.04, y0 + 0.93);
  for (const s of [3.3, 4.82]) K.rbox(-1.36, -1.24, s - 0.2, s + 0.2, PAD - 0.01, PAD + 0.36, W.throw, 0.055); // loose cushions
  K.faces(-2.66, -1.26, 2.862, 2.99, y0, y0 + 0.82, W.walnut, ['aft', '+t', 'top']);     // end panel by the cockpit doors
  K.quad([[-1.5, y0, 2.99], [-1.26, y0, 2.99], [-1.26, y0 + 0.82, 2.99], [-1.5, y0 + 0.82, 2.99]], W.walnut, { face: [0, 0, -1] });

  dining(K, M, W, cush);
  galley(K, M, W);
}

// ------------------------------------------------------------ starboard side: dining

/** L-shaped settee: across the after doors and up the starboard side, over the guest berth's head. */
function dining(K, M, W, cush) {
  K.box(0.14, 1.52, 2.862, 3.54, y0, SEAT, W.walnut);
  K.faces(1.5, 2.2, 2.862, 4.75, y0, SEAT, W.walnut, ['-t', 'top', 'aft']);               // open underneath: see the hull
  for (const [a, b, c, d] of [[0.14, 0.81, 3.06, 3.58], [0.81, 1.48, 3.06, 3.58], [1.48, 2.12, 3.06, 3.84], [1.48, 2.12, 3.84, 4.62]]) cush(a, b, c, d, SEAT, PAD);
  for (const t of [0.14, 1.13]) cush(t, t + 0.99, 2.88, 3.08, PAD - 0.04, y0 + 0.9);
  for (const s of [3.04, 3.83]) cush(2.07, 2.185, s, s + 0.79, PAD - 0.04, y0 + 0.93);
  cush(1.49, 2.1, 4.6, 4.74, SEAT, y0 + 0.9);
  K.rbox(1.95, 2.08, 4.12, 4.52, PAD - 0.01, PAD + 0.36, W.throw, 0.055); K.rbox(0.3, 0.7, 3.07, 3.2, PAD - 0.01, PAD + 0.36, W.throw, 0.055);
  // ledge between the settee and the window
  K.quad([[2.195, SEAT, 2.862], [2.195, SEAT, 4.75], [2.195, TOP - 0.04, 4.75], [2.195, TOP - 0.04, 2.862]], W.walnut, { face: [-1, 0, 0] });
  K.quad([[2.1, y0, 2.862], [2.66, y0, 2.862], [2.66, TOP - 0.04, 2.862], [2.1, TOP - 0.04, 2.862]], W.walnut, { face: [0, 0, 1] });
  plank(K, W, rect(2.17, 2.645, 2.862, 4.74), TOP - 0.04, TOP);
  // table, and three loose stools
  K.prism([[0.2, 3.61], [1.48, 3.61], [1.54, 3.67], [1.54, 4.36], [1.48, 4.42], [0.2, 4.42], [0.14, 4.36], [0.14, 3.67]], y0 + 0.7, y0 + 0.74, W.walnut);
  for (const t of [0.5, 1.18]) { K.rod([t, y0, 4.0], [t, y0 + 0.7, 4.0], 0.04, M.black); K.rod([t, y0, 4.0], [t, y0 + 0.02, 4.0], 0.17, M.black, { seg: 20 }); }
  for (const [t, s] of [[0.475, 4.55], [1.075, 4.55], [0.065, 4.005]]) {
    K.rbox(t - 0.215, t + 0.215, s - 0.215, s + 0.215, y0 + 0.01, y0 + 0.385, W.cream, 0.03); cush(t - 0.225, t + 0.225, s - 0.225, s + 0.225, y0 + 0.38, y0 + 0.46);
  }
}

// ------------------------------------------------------------ starboard side: galley

/**
 * L-shaped galley: one leg runs aft beside the gangway with the sinks and a raised bar, the
 * other crosses the forward bulkhead with the hob and oven and turns aft again as a short
 * block with the fridge, over the stairs. A cabinet stands on the after side of the stairs.
 * Plan positions from the builder; the raised bar, wall cupboards, shelves and fridge door
 * as in photos of a real boat with this galley. Colours carried over from Blue Wave.
 */
function galley(K, M, W) {
  const c = TOP - 0.04, toe = y0 + 0.07, BK = BH - 0.035, WIN = 2.645;
  const [A1, A2] = STBD, FA = A2 - 0.012, CF = A1 + 0.012;                     // faces either side of the stairwell
  const T_ = [-1, 0, 0], T = [1, 0, 0], AFT = [0, 0, 1], FWD = [0, 0, -1];
  const up = (a, b, y1, y2, mat, face) => K.quad([[a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y2, b[1]], [a[0], y2, a[1]]], mat, { face });
  const unit = (a, b, mat, face) => { up(a, b, toe, c, mat, face); up(a, b, y0, toe, W.trim, face); }; // cupboard fronts over a black toe-kick
  const line = (t0, t1, s0, s1, a, b) => K.box(t0, t1, s0, s1, a, b, W.trim);                          // shadow gap between doors
  // worktop
  K.prism([[0, 5.41], [0.06, 5.35], [0.66, 5.35], [0.72, 5.41], [0.72, 6.3], [1.66, 6.3], [1.66, FA - 0.02], [WIN, FA - 0.02], [WIN, BH - 0.02], [1.16, BH - 0.02], [1.16, BK], [0, BK]], c, TOP, W.quartz);
  // inboard leg: walnut to the saloon, white end, petrol blue to the cook
  K.box(0.02, 0.7, 5.37, 5.39, y0, c, W.quartz);
  unit([0.02, 5.39], [0.02, BK], W.walnut, T_); unit([0.7, 5.39], [0.7, 6.32], W.petrol, T);
  line(0.016, 0.02, 5.39, BK, c - 0.03, c - 0.012); for (const s of [5.92, 6.45]) line(0.016, 0.02, s - 0.003, s + 0.003, toe, c - 0.03);
  line(0.7, 0.704, 5.39, 6.32, c - 0.03, c - 0.012); line(0.7, 0.704, 5.852, 5.858, toe, c - 0.03);
  // forward counter with hob and oven, and the block beside the window
  unit([0.7, 6.32], [1.68, 6.32], W.petrol, AFT); unit([1.68, FA], [1.68, 6.32], W.petrol, T_);
  line(1.676, 1.68, FA, 6.32, c - 0.03, c - 0.012); line(0.7, 1.08, 6.316, 6.32, c - 0.03, c - 0.012);
  K.box(1.09, 1.66, 6.306, 6.319, y0 + 0.2, y0 + 0.8, M.appliance); K.rod([1.15, y0 + 0.66, 6.285], [1.6, y0 + 0.66, 6.285], 0.009, M.steel); K.rod([1.375, y0 + 0.74, 6.307], [1.375, y0 + 0.74, 6.295], 0.022, M.steel, { seg: 16 });
  K.box(1.1, 1.65, 6.36, 6.8, TOP, TOP + 0.006, M.appliance);
  for (const [t, s] of [[1.23, 6.47], [1.52, 6.47], [1.23, 6.69], [1.52, 6.69]]) K.rod([t, TOP + 0.006, s], [t, TOP + 0.008, s], 0.085, M.black, { seg: 20 });
  // fridge door, reached from the top of the stairs
  up([1.68, FA], [2.5, FA], y0, c, W.walnut, AFT); up([2.5, FA], [2.66, FA], 1.98, c, W.walnut, AFT);
  K.box(1.76, 2.33, FA - 0.008, FA - 0.001, y0 + 0.05, c - 0.05, M.appliance);
  // sinks and mixer
  for (const [a, b] of [[5.98, 6.22], [6.29, 6.53]]) K.box(0.36, 0.65, a, b, TOP, TOP + 0.004, M.black);
  K.pipe([[0.31, TOP, 6.255], [0.31, TOP + 0.3, 6.255], [0.52, TOP + 0.31, 6.255]], 0.016, M.black);
  // raised bar on thin posts, level with the window sill; it carries on in front of the glass
  K.prism([[0.02, 5.45], [0.08, 5.38], [0.21, 5.38], [0.27, 5.45], [0.27, 6.68], [0.82, 6.68], [0.93, 6.8], [1.07, 6.8], [1.07, BK - 0.005], [0.02, BK - 0.005]], TOP + 0.19, TOP + 0.22, W.quartz);
  for (const [t, s] of [[0.145, 5.62], [0.145, 6.15], [0.145, 6.78], [0.62, 6.84], [1.0, 6.89]]) { K.rod([t, TOP, s], [t, TOP + 0.19, s], 0.008, M.black); K.box(t - 0.03, t + 0.03, s - 0.03, s + 0.03, TOP, TOP + 0.005, M.black); }
  // splashback, two shelves and wall cupboards on the solid part of the bulkhead
  up([1.16, BH - 0.024], [2.645, BH - 0.024], TOP, 2.87, W.petrol, AFT);
  K.box(1.3, 2.5, 6.86, 6.99, 2.5, 2.525, W.trim); K.box(1.85, 2.5, 6.86, 6.99, 2.26, 2.285, W.trim);
  [[1.45, 2.525, W.cream, 0.1], [1.58, 2.525, W.rust, 0.13], [1.71, 2.525, W.throw, 0.09], [2.2, 2.525, W.rust, 0.11], [2.33, 2.525, W.sheet, 0.13], [1.95, 2.285, W.throw, 0.08], [2.07, 2.285, W.cream, 0.08], [2.19, 2.285, W.throw, 0.08]].forEach(([t, y, m, h]) => {
    K.rod([t, y, 6.925], [t, y + h, 6.925], 0.042, m, { seg: 16 }); K.rod([t, y + h, 6.925], [t, y + h + 0.018, 6.925], 0.043, W.walnut, { seg: 16 });
  });
  K.box(1.17, 2.645, 6.66, 6.99, 2.86, 3.36, W.walnut); line(1.17, 2.645, 6.655, 6.66, 2.86, 2.872);
  for (const t of [1.66, 2.15]) line(t - 0.003, t + 0.003, 6.656, 6.66, 2.872, 3.34);
  // cabinet on the after side of the stairs: drawers to the gangway
  K.prism([[1.41, 4.79], [1.46, 4.74], [WIN, 4.74], [WIN, CF + 0.01], [1.46, CF + 0.01], [1.41, CF - 0.04]], c, TOP, W.quartz);
  unit([1.43, 4.75], [1.43, CF], W.walnut, T_); up([1.43, 4.75], [2.2, 4.75], y0, c, W.walnut, AFT);
  up([1.43, CF], [2.34, CF], y0, c, W.walnut, FWD); up([2.34, CF], [2.66, CF], 1.98, c, W.walnut, FWD);
  for (const y of [c - 0.03, c - 0.29, c - 0.55]) line(1.425, 1.43, 4.76, CF, y, y + 0.016);
  // upstands against the window
  K.box(2.6, 2.655, FA - 0.015, BH - 0.02, TOP, Y.sill, W.quartz); K.box(2.6, 2.655, 4.74, CF + 0.005, TOP, Y.sill, W.quartz);
}
