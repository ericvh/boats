// Saloon with the L-shaped galley: bench to port, settee and small table to starboard, and the galley
// against the forward bulkhead.
// Plan positions traced from the builder's nacelle plan "L-shaped galley, 3".

import { Y } from '../windelo54/lines.js';
import { flat, walk, rect, plank } from '../windelo54/util.js';
import { TOP, SEAT, PAD, BH } from '../windelo54/nacelle.js';
import { cushioned, curvedBack, fronts, pedestal, bowl, grooves, mat, board, sockets, oven, gasHob, fridge, book } from '../windelo54/furniture.js';
import { tint, soft, pad, jar, moka, cup, tap, rrect, lathe, tube } from '../windelo54/bits.js';

const y0 = Y.sole;
/** After and forward side of each stairwell. */
export const PORT = [6.25, 6.97], STBD = [5.29, 5.97];

export function saloon(K, M, W) {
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
  K.box(-1.36, -0.84, 3.06, 5.78, y0, y0 + 0.07, W.trim); soft(K, -1.38, -0.79, 3.0, 5.81, y0 + 0.07, SEAT + 0.01, W.cream, 0.05, 2);
  for (const s of [3.0, 3.94, 4.88]) cushioned(K, W, W.cream, -1.36, -0.77, s, s + 0.937, SEAT, PAD);
  for (const s of [3.0, 4.06]) cushioned(K, W, W.cream, -1.49, -1.35, s, s + 1.057, PAD - 0.03, y0 + 0.93, 'cream', '+t');
  for (const [s, r] of [[3.34, 4], [4.84, -5]]) pad(K, W, null, [-1.35, PAD + 0.2, s], '+t', 0.44, 0.42, 0.15, { lean: 12, turn: r, cell: 'stripe' }); // loose cushions
  K.faces(-2.66, -1.26, 2.862, 2.99, y0, y0 + 0.82, W.walnut, ['+t', 'top']);            // end panel by the cockpit doors
  fronts(K, W, W.walnut, [-2.66, y0 + 0.06, 2.862], 'aft', 1.4, 0.76, [[0, 0.7, 0, 0.76, 'u'], [0.7, 1.4, 0, 0.76, 'u']], { d: 0.008 }); K.box(-2.66, -1.27, 2.858, 2.866, y0, y0 + 0.06, W.trim);
  K.quad([[-1.5, y0, 2.99], [-1.26, y0, 2.99], [-1.26, y0 + 0.82, 2.99], [-1.5, y0 + 0.82, 2.99]], W.walnut, { face: [0, 0, -1] });

  dining(K, M, W);
  galley(K, M, W);
}

// ------------------------------------------------------------ starboard side: dining

/** L-shaped settee: across the after doors and up the starboard side, over the guest berth's head. */
function dining(K, M, W) {
  K.box(0.14, 1.52, 2.872, 3.52, y0 + 0.05, SEAT, W.walnut); K.box(0.17, 1.5, 2.9, 3.49, y0, y0 + 0.05, W.trim);
  fronts(K, W, W.walnut, [0.14, y0 + 0.05, 2.872], 'aft', 1.38, SEAT - y0 - 0.05, [[0, 0.69, 0, 0.27, ''], [0.69, 1.38, 0, 0.27, '']], { d: 0.008 });
  K.faces(1.5, 2.2, 2.862, 4.75, y0, SEAT, W.walnut, ['-t', 'top', 'aft']); K.box(1.49, 1.5, 3.5, 4.74, y0, y0 + 0.05, W.trim);               // open underneath: see the hull
  for (const [a, b, c, d] of [[0.14, 0.808, 3.06, 3.58], [0.812, 1.478, 3.06, 3.58], [1.482, 2.12, 3.06, 3.838], [1.482, 2.12, 3.842, 4.62]]) cushioned(K, W, W.cream, a, b, c, d, SEAT, PAD);
  // striped backrests on steel brackets: they flip over to serve the cockpit side
  for (const t of [0.15, 1.15]) curvedBack(K, W, t, t + 0.97, PAD - 0.01, 0.47, 2.95);
  for (const t of [0.135, 1.13, 2.125]) { K.box(t, t + 0.008, 2.93, 2.97, SEAT - 0.14, PAD + 0.3, M.steel); K.rod([t - 0.004, SEAT - 0.07, 2.95], [t + 0.014, SEAT - 0.07, 2.95], 0.03, M.steel, { seg: 14 }); }
  for (const s of [3.1, 3.865]) cushioned(K, W, W.cream, 2.07, 2.19, s, s + 0.76, PAD - 0.03, y0 + 0.93, 'cream', '-t');
  cushioned(K, W, W.cream, 1.49, 2.1, 4.6, 4.74, SEAT, y0 + 0.9);
  pad(K, W, null, [2.065, PAD + 0.2, 4.3], '-t', 0.42, 0.4, 0.15, { lean: 12, turn: 4, cell: 'stripe' }); pad(K, W, W.denim, [0.5, PAD + 0.18, 3.07], 'fwd', 0.42, 0.38, 0.14, { lean: 12, turn: -5 });
  // ledge between the settee and the window
  K.quad([[2.195, SEAT, 2.862], [2.195, SEAT, 4.75], [2.195, TOP - 0.04, 4.75], [2.195, TOP - 0.04, 2.862]], W.walnut, { face: [-1, 0, 0] });
  K.quad([[2.1, y0, 2.862], [2.66, y0, 2.862], [2.66, TOP - 0.04, 2.862], [2.1, TOP - 0.04, 2.862]], W.walnut, { face: [0, 0, 1] });
  plank(K, W, rect(2.17, 2.645, 2.862, 4.74), TOP - 0.04, TOP); K.rod([2.173, TOP - 0.02, 2.862], [2.173, TOP - 0.02, 4.74], 0.0195, W.walnut, { seg: 8 });
  lathe(K, W.walnut, [2.42, TOP, 4.1], [[0.05, 0], [0.06, 0.008], [0.12, 0.05], [0.15, 0.085], [0.143, 0.085], [0.1, 0.04], [0, 0.02]], 20); // bowl
  for (const [t, s, c] of [[2.38, 4.08, 'orange'], [2.46, 4.12, 'orange'], [2.42, 4.04, 'yellow'], [2.42, 4.15, 'leaf']]) tint(lathe(K, W.print, [t, TOP + 0.045, s], [[0.004, 0], [0.028, 0.012], [0.037, 0.036], [0.027, 0.06], [0.004, 0.07]], 10), c);
  sockets(K, W, [2.195, TOP - 0.13, 3.5], '-t');
  // table, and three loose stools
  plank(K, W, rrect(0.14, 1.54, 3.61, 4.42, 0.09, 4), y0 + 0.7, y0 + 0.74);
  for (const t of [0.5, 1.18]) pedestal(K, M, t, 4.0, y0, 0.7);
  mat(K, W, 0.46, y0 + 0.741, 4.17); mat(K, W, 1.06, y0 + 0.741, 4.17); cup(K, W, 0.82, y0 + 0.741, 3.92, 'teal'); book(K, W, 1.25, y0 + 0.741, 3.82, 0.21, 0.28, 1.2);
  for (const [t, s] of [[0.475, 4.55], [1.075, 4.55], [0.065, 4.005]]) {
    soft(K, t - 0.2, t + 0.2, s - 0.2, s + 0.2, y0 + 0.035, y0 + 0.385, W.cream, 0.03); K.box(t - 0.18, t + 0.18, s - 0.18, s + 0.18, y0, y0 + 0.04, W.trim); cushioned(K, W, W.cream, t - 0.215, t + 0.215, s - 0.215, s + 0.215, y0 + 0.385, y0 + 0.47);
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
  const up = (a, b, y1, y2, mat, face) => K.quad([[a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y2, b[1]], [a[0], y2, a[1]]], mat, { face }), ht = c - toe;
  const kick = (a, b, face) => up(a, b, y0, toe, W.trim, face), P = W.petrol, N = W.walnut;
  // worktop, its edges rounded over; two sinks let into it
  const sink = [[0.35, 0.65, 5.97, 6.22], [0.35, 0.65, 6.28, 6.53]];
  K.prism([[0, 5.41], [0.06, 5.35], [0.66, 5.35], [0.72, 5.41], [0.72, 6.3], [1.66, 6.3], [1.66, FA - 0.02], [WIN, FA - 0.02], [WIN, BH - 0.02], [1.16, BH - 0.02], [1.16, BK], [0, BK]], c, TOP, W.quartz, { holes: sink.map(([a, b, d, e]) => [[a, d], [b, d], [b, e], [a, e]]) });
  for (const [a, b] of [[[0.006, 5.41], [0.006, BK]], [[0.004, 5.414], [0.063, 5.355]], [[0.06, 5.356], [0.66, 5.356]], [[0.657, 5.355], [0.716, 5.414]], [[0.714, 5.41], [0.714, 6.3]], [[0.72, 6.306], [1.66, 6.306]], [[1.666, FA - 0.02], [1.666, 6.3]], [[1.66, FA - 0.014], [WIN, FA - 0.014]]]) K.rod([a[0], TOP - 0.02, a[1]], [b[0], TOP - 0.02, b[1]], 0.0205, W.quartz, { seg: 8 });
  // inboard leg: walnut to the saloon, white end with its sockets, petrol blue to the cook
  K.box(0.02, 0.7, 5.37, 5.39, y0, c, W.quartz); sockets(K, W, [0.14, c - 0.08, 5.37], 'aft', ['twin', 'socket']); sockets(K, W, [0.58, c - 0.08, 5.37], 'aft', ['plate']);
  kick([0.02, 5.39], [0.02, BK], T_); fronts(K, W, N, [0.02, toe, BK], '-t', BK - 5.39, ht, [0, 1, 2].map((i) => [i * 0.5317, (i + 1) * 0.5317, 0, ht, 'u']));
  kick([0.7, 5.39], [0.7, 6.32], T); fronts(K, W, P, [0.7, toe, 5.39], '+t', 0.93, ht, [[0, 0.465, 0, ht, 'u'], [0.465, 0.92, 0.56, ht, 'u'], [0.465, 0.92, 0, 0.56, 'u']]);
  // forward counter with hob and oven, and the block beside the window
  kick([0.7, 6.32], [1.68, 6.32], AFT); fronts(K, W, P, [0.7, toe, 6.32], 'aft', 0.98, ht, [[0.02, 0.38, 0.56, ht, 'u'], [0.02, 0.38, 0.28, 0.56, 'u'], [0.02, 0.38, 0, 0.28, 'u'], [0.38, 0.97, 0, 0.13, 'u']]);
  oven(K, M, W, [1.375, toe + 0.43, 6.32], 'aft', 0.57, 0.56); gasHob(K, M, 1.09, 1.66, 6.36, 6.82, TOP);
  kick([1.68, FA], [1.68, 6.32], T_); fronts(K, W, P, [1.68, toe, 6.31], '-t', 6.31 - FA, ht, [[0, 6.31 - FA, 0, ht, 'u']]);
  // fridge, reached from the top of the stairs
  up([1.68, FA], [2.5, FA], y0, c, N, AFT); up([2.5, FA], [2.66, FA], 1.98, c, N, AFT);
  fridge(K, M, W, [2.045, y0 + 0.46, FA - 0.001], 'aft', 0.56, 0.76, M.appliance);
  // sinks, mixer, grooves beside them
  for (const h of sink) bowl(K, M, M.alu, h, TOP, 0.17); tap(K, M.steel, 0.3, TOP, 6.25, 0.2, 0, 0.17); grooves(K, W, 0.37, 0.63, [6.6, 6.64, 6.68, 6.72], TOP);
  // raised bar on thin posts, level with the window sill; it carries on in front of the glass
  const bar = [[0.02, 5.45], [0.08, 5.38], [0.21, 5.38], [0.27, 5.45], [0.27, 6.68], [0.82, 6.68], [0.93, 6.8], [1.07, 6.8], [1.07, BK - 0.005], [0.02, BK - 0.005]];
  K.prism(bar, TOP + 0.19, TOP + 0.22, W.quartz); for (let i = 0; i < 8; i++) K.rod([bar[i][0], TOP + 0.205, bar[i][1]], [bar[i + 1][0], TOP + 0.205, bar[i + 1][1]], 0.0152, W.quartz, { seg: 8 });
  for (const [t, s] of [[0.145, 5.62], [0.145, 6.15], [0.145, 6.78], [0.62, 6.84], [1.0, 6.89]]) { K.rod([t, TOP, s], [t, TOP + 0.19, s], 0.009, M.steel, { seg: 8 }); K.box(t - 0.03, t + 0.03, s - 0.03, s + 0.03, TOP, TOP + 0.005, M.steel); K.box(t - 0.03, t + 0.03, s - 0.03, s + 0.03, TOP + 0.185, TOP + 0.19, M.steel); }
  for (const s of [5.85, 6.4]) mat(K, W, 0.145, TOP + 0.22, s, 0.11);
  // steel splashback, a row of sockets, two shelves with what stands on them, wall cupboards
  up([1.16, BH - 0.024], [2.645, BH - 0.024], TOP, 2.87, M.alu, AFT); sockets(K, W, [2.12, TOP + 0.09, BH - 0.024], 'aft', ['socket', 'socket', 'twin', 'socket'], 0.066);
  K.box(1.3, 2.5, 6.86, 6.99, 2.5, 2.525, W.trim); K.box(1.85, 2.5, 6.86, 6.99, 2.26, 2.285, W.trim); for (const [a, b, y] of [[1.3, 2.5, 2.53], [1.85, 2.5, 2.29]]) K.box(a, b, 6.86, 6.866, y, y + 0.012, W.trim);
  for (const [t, y, r, h, f] of [[1.4, 2.525, 0.05, 0.16, 'pasta'], [1.52, 2.525, 0.05, 0.12, 'coffee'], [1.64, 2.525, 0.05, 0.19, 'cream'], [1.76, 2.525, 0.045, 0.1, 'offwhite'], [1.93, 2.285, 0.03, 0.07, 'orange'], [2.0, 2.285, 0.03, 0.07, 'leaf'], [2.07, 2.285, 0.03, 0.07, 'bronze'], [2.14, 2.285, 0.03, 0.07, 'red'], [2.21, 2.285, 0.03, 0.07, 'offwhite']]) jar(K, W, t, y, 6.93, r, h, f);
  tint(lathe(K, W.print, [2.2, 2.525, 6.925], [[0.1, 0], [0.12, 0.05], [0.125, 0.11], [0.115, 0.11], [0.105, 0.02], [0, 0.02]], 18, 1, 0.5), 'straw'); for (const y of [0.03, 0.06, 0.09]) tint(lathe(K, W.print, [2.2, 2.525 + y, 6.925], [[0.122, -0.006], [0.129, 0], [0.122, 0.006]], 18, 1, 0.5), 'straw'); // rope basket
  for (const [t, k] of [[2.36, 0.034], [2.43, 0.034]]) cup(K, W, t, 2.285, 6.92, 'white', k, 0.075);
  K.box(1.17, 2.645, 6.68, 6.99, 2.87, 3.36, W.trim); fronts(K, W, N, [1.17, 2.875, 6.68], 'aft', 1.475, 0.475, [[0, 0.4917, 0, 0.475, 'd'], [0.4917, 0.9833, 0, 0.475, 'd'], [0.9833, 1.475, 0, 0.475, 'd']]);
  up([1.17, 6.68], [1.17, 6.99], 2.87, 3.36, N, T_); for (const t of [1.5, 2.2]) { K.rod([t, 2.87, 6.84], [t, 2.866, 6.84], 0.035, M.alu, { seg: 14 }); K.rod([t, 2.867, 6.84], [t, 2.8645, 6.84], 0.025, M.lamp, { seg: 12 }); }
  // cabinet on the after side of the stairs: drawers to the gangway
  K.prism([[1.41, 4.79], [1.46, 4.74], [WIN, 4.74], [WIN, CF + 0.01], [1.46, CF + 0.01], [1.41, CF - 0.04]], c, TOP, W.quartz); for (const [a, b] of [[[1.416, 4.79], [1.416, CF - 0.04]], [[1.414, 4.794], [1.464, 4.744]], [[1.414, CF - 0.044], [1.464, CF + 0.006]], [[1.46, CF + 0.004], [WIN, CF + 0.004]]]) K.rod([a[0], TOP - 0.02, a[1]], [b[0], TOP - 0.02, b[1]], 0.0205, W.quartz, { seg: 8 });
  kick([1.43, 4.75], [1.43, CF], T_); { const w = CF - 4.75; fronts(K, W, N, [1.43, toe, CF], '-t', w, ht, [[0, w, 0.57, ht, 'u'], [0, w, 0.3, 0.57, 'u'], [0, w, 0, 0.3, 'u']]); }
  up([1.43, 4.75], [2.2, 4.75], y0, c, N, AFT);
  up([1.43, CF], [2.34, CF], y0, c, N, FWD); up([2.34, CF], [2.66, CF], 1.98, c, N, FWD);
  board(K, W, 2.0, TOP, 4.98, 0.3, 0.3); lantern(K, M, W, 2.0, TOP + 0.016, 4.98);
  // on the worktop
  moka(K, M, 1.24, TOP + 0.038, 6.48); board(K, W, 2.15, TOP, 6.6, 0.28, 0.4); cup(K, W, 1.9, TOP, 6.86, 'teal'); cup(K, W, 1.82, TOP, 6.8, 'white');
  tint(lathe(K, W.print, [2.35, TOP, 6.12], [[0.055, 0], [0.06, 0.06], [0.055, 0.13], [0.05, 0.13], [0, 0.1]], 14), 'offwhite'); for (const [a, b, h] of [[0.02, 0.01, 0.27], [-0.025, 0.015, 0.25], [0.0, -0.025, 0.28]]) K.rod([2.35 + a * 0.5, TOP + 0.09, 6.12 + b * 0.5], [2.35 + a * 1.6, TOP + h, 6.12 + b * 1.6], 0.006, W.walnut, { seg: 6, r2: 0.011 }); // spoons in a pot
  // upstands against the window
  K.box(2.6, 2.655, FA - 0.015, BH - 0.02, TOP, Y.sill, W.quartz); K.box(2.6, 2.655, 4.74, CF + 0.005, TOP, Y.sill, W.quartz); sockets(K, W, [2.6, TOP + 0.076, 5.1], '-t', ['socket', 'socket']);
}

/** Storm lantern standing on the cabinet, as in the photos. */
function lantern(K, M, W, t, y, s) {
  lathe(K, M.black, [t, y, s], [[0.06, 0], [0.062, 0.02], [0.04, 0.035], [0.035, 0.05]], 14); tint(lathe(K, W.print, [t, y + 0.05, s], [[0.03, 0], [0.046, 0.035], [0.044, 0.075], [0.03, 0.11]], 14), 'lens'); lathe(K, M.black, [t, y + 0.16, s], [[0.034, 0], [0.036, 0.012], [0.018, 0.03], [0.012, 0.045], [0, 0.046]], 12);
  tube(K, M.black, [[t - 0.055, y + 0.02, s], [t - 0.062, y + 0.12, s], [t - 0.035, y + 0.22, s], [t, y + 0.245, s], [t + 0.035, y + 0.22, s], [t + 0.062, y + 0.12, s], [t + 0.055, y + 0.02, s]], 0.0035, { n: 16, seg: 4 });
}
