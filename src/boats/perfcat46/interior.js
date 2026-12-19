// Saloon, galley, nav station and hull accommodation - three-cabin owner's version:
//   starboard hull: owner's suite (berth forward, dressing passage with desk, bathroom aft)
//   port hull:      guest cabin forward, shared head amidships, convertible office / bunk aft
//   bows:           walk-in lockers with steps up to their deck hatches
// Furniture positions come from the 442 plan moved 0.69 m forward (see lines.js); finishes,
// and what stands where, from the photographs of 464 hull no. 1.

import * as THREE from 'three';
import { S, Y, COAM, Dr, sheer, tIn, tLin, roofLow } from './lines.js';
import { range, uniq, AFT_WIN } from './hull.js';
import { BH, CABIN_HATCH, HEAD_HATCH, BOW_HATCH } from './exterior.js';
import { CLOTH } from './finishes.js';
import { cushion, drape, panel, turned as turned2 } from './soft.js';
import { SO, DOOR, ceil, drawer, drawerU, stairs, tools } from './rooms.js';
import { FIT, ROPE, bevel, blob, bowl, card, cardS, cardT, cushion2, fan, hatchUnder, line, loft, rope, rr, seam, spot, tinted, toilet, tube, turned } from './parts.js';

const FC = 1.94;                          // deckhead under the raised foredeck
const A = BH + 0.04;                      // forward face of the cockpit bulkhead
const PS = [5.99, 6.69], SS = [7.24, 7.99]; // port and starboard companionways
const TOP = [1.76, 1.88];                   // |t| of their top nosings: just clear of the hull side

export function buildInterior(K, M, X) {
  saloon(K, M, X);
  portHull(K, M, X);
  stbdHull(K, M, X);
}

// ------------------------------------------------------------------ saloon

function saloon(K, M, X) {
  const y = Y.sole, top = Y.counter, GAP = 0.05; // worktops are 2 cm thick over a 3 cm black shadow gap (photographs of the galley)
  const cush = (t0, t1, s0, s1, y0, y1, r = 0.05) => cushion2(K, t0, t1, s0, s1, y0, y1, X.sofa, r);
  const P = K.side(-1), R = K.side(1);
  const plinth = (pts, yy = y) => K.wall(pts, yy + 0.015, yy + 0.03, 0.01, X.led);
  const front = (pts, faces, y0 = y, y1 = top - GAP, gap = true) => pts.slice(0, -1).forEach(([t, s], i) => {
    const [t1, s1] = pts[i + 1], q = (a, b, m) => K.quad([[t, a, s], [t1, a, s1], [t1, b, s1], [t, b, s]], m, { face: faces[i] });
    q(y0, y1, X.veneer); if (gap) q(y1, y1 + 0.03, M.black);
  });

  K.prism([[-1.7, BH], [1.94, BH], [1.94, SS[0] - 0.02], [TOP[1], SS[0] - 0.02], [TOP[1], SS[1]], [1.72, SS[1]], [1.72, 8.62], [-1.78, 8.62], [-1.78, PS[1] + 0.02], [-TOP[0], PS[1] + 0.02], [-TOP[0], PS[0] - 0.03], [-1.7, PS[0] - 0.03]], y - 0.05, y, X.sole, { walk: true });

  // dash and side ledges inside the windows (they run over the hull passages)
  const dash = [[-1.78, PS[1]], [-1.78, 8.4], [-1.42, 8.53], [-1.3, 8.58], [1.3, 8.58], [1.42, 8.53], [1.74, 8.41], [1.74, SS[1]], [2.27, SS[1]], [2.47, 7.42], [2.47, A], [2.83, A], [2.82, 6.69], [2.18, 8.28], [0.94, 8.73],
    [-0.94, 8.73], [-2.18, 8.28], [-2.82, 6.69], [-2.83, A], [-2.27, A], [-2.27, PS[0]], [-2.47, PS[0]], [-2.47, PS[1]]];
  K.prism(dash, Y.ledge - 0.03, Y.ledge, M.liner);
  P.wallU(2.27, A, PS[0], 1.74, Y.ledge - 0.03, -1, M.liner); P.wallU(2.47, ...PS, 1.74, Y.ledge - 0.03, -1, M.liner);
  P.wallS(PS[0] + 0.002, 2.25, 2.49, 1.78, Y.ledge - 0.005, 1, M.liner);
  R.wallU(2.47, A, SS[1], 1.74, Y.ledge - 0.01, -1, M.liner);
  // over the owner's stairs the windscreen stands inboard of the hull, so the deck is the ceiling there
  K.band([[2.5, 1.945, 7.3], [2.34, 1.945, 7.7], [2.2, 1.945, 8.05]], [[2.5, 1.945, 7.3], [2.5, 1.945, 7.7], [2.5, 1.945, 8.05]], M.liner, { face: [0, -1, 0] });
  // light well over the guest shower, let into the ledge behind the settee
  K.prism(rr(-2.3, -2.06, 6.86, 7.16, 0.04, 2), Y.ledge, Y.ledge + 0.012, M.gel, { holes: [rr(-2.27, -2.09, 6.89, 7.13, 0.03, 2)] }); K.quad([[-2.27, Y.ledge + 0.004, 6.89], [-2.09, Y.ledge + 0.004, 6.89], [-2.09, Y.ledge + 0.004, 7.13], [-2.27, Y.ledge + 0.004, 7.13]], M.ceramic, { face: [0, 1, 0] });

  // the settee corner and the locker run a little way under the foredeck
  for (const sd of [-1, 1]) K.side(sd).ceil(1.2, 1.8, 8.38, 8.62, 1.945, M.liner);

  // --- port: cold counter (fridge and freezer drawers) against the cockpit bulkhead
  K.prism([[-2.27, A], [-0.68, A], [-0.68, 5.99], [-2.27, 5.99]], top - 0.022, top, M.counter);
  front([[-0.72, A], [-0.72, 5.96], [-2.27, 5.96]], [[1, 0, 0], [0, 0, -1]]);
  for (const t of [-1.68, -1.2]) for (const [a, b] of [[0.1, 0.47], [0.475, 0.85]]) { drawer(K, X, M, 5.963, t, t + 0.475, y + a, y + b, -1); bevel(K, t + 0.215, t + 0.26, 5.976, 5.988, y + b - 0.075, y + b - 0.035, M.steel, 0.004); } // steel push latches
  cardT(K, X, FIT.vent, -0.717, 5.34, 5.52, y + 0.1, y + 0.28, 1); K.box(-0.717, -0.713, 5.57, 5.576, y + 0.08, top - GAP, M.black);
  K.box(-0.72, -0.704, 5.6, 5.94, y + 0.1, top - GAP - 0.02, X.veneer);
  plinth([[-0.715, A], [-0.715, 5.965], [-1.7, 5.965]]);

  // --- starboard: U-shaped galley, with one deep steel sink let into the top
  const sk = [1.34, 1.8, 5.53, 5.89];
  K.prism([[0.33, A], [2.47, A], [2.47, SS[0]], [0.95, SS[0]], [0.95, 6.62], [1.88, 6.62], [1.88, 5.99], [0.33, 5.99]], top - 0.022, top, M.counter, { holes: [rr(...sk, 0.04, 3)] });
  bowl(K, ...sk, top + 0.001, 0.2, M.alu, 0.04, M.black); K.prism(rr(1.325, 1.815, 5.515, 5.905, 0.05, 3), top, top + 0.003, M.steel, { holes: [rr(...sk, 0.04, 3)] });
  const g = [[0.37, A], [0.37, 5.96], [1.91, 5.96], [1.91, 6.65], [0.99, 6.65], [0.99, SS[0] - 0.03], [1.94, SS[0] - 0.03]];
  front(g, [[-1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]]);
  plinth(g.map(([t, s], i) => [t + (i < 2 || i === 4 || i === 5 ? -0.006 : 0), s]));
  R.wallS(SS[0] - 0.002, 1.9, 2.47, y - 0.05, top, 1, M.liner);                        // back of the counter above the stairs
  // oven: black glass, its controls, and a fluted veneer panel above
  bevel(K, 0.5, 1.08, 5.955, 5.978, y + 0.12, y + 0.62, M.appliance, 0.006); cardS(K, X, FIT.ovenKeys, 5.98, 0.72, 0.86, y + 0.565, y + 0.61, 1);
  tube(K, [[0.56, y + 0.53, 5.976], [0.56, y + 0.53, 6.01], [1.02, y + 0.53, 6.01], [1.02, y + 0.53, 5.976]], 0.009, M.black, { bend: 0.015, n: 2, seg: 6 });
  for (let i = 0; i < 14; i++) K.rod([0.52 + i * 0.0415, y + 0.65, 5.962], [0.52 + i * 0.0415, y + 0.84, 5.962], 0.018, X.veneer, { seg: 6, open: true });
  for (const [a, b] of [[0.1, 0.35], [0.355, 0.6], [0.605, 0.85]]) drawer(K, X, M, 5.963, 1.11, 1.86, y + a, y + b, -1);
  for (const [a, b] of [[0.1, 0.35], [0.355, 0.6], [0.605, 0.85]]) drawer(K, X, M, 6.647, 1.02, 1.88, y + a, y + b, 1);
  for (const [a, b] of [[1.03, 1.46], [1.465, 1.9]]) drawer(K, X, M, SS[0] - 0.027, a, b, y + 0.1, y + 0.85, -1);
  for (const [a, b] of [[0.1, 0.47], [0.475, 0.85]]) { K.quad([[0.987, y + a, 6.68], [0.987, y + b, 6.68], [0.987, y + b, SS[0] - 0.06], [0.987, y + a, SS[0] - 0.06]], M.black, { face: [-1, 0, 0] }); K.box(0.974, 0.99, 6.684, SS[0] - 0.064, y + a + 0.004, y + b - 0.022, X.veneer); }
  K.box(0.354, 0.372, 5.3, 5.93, y + 0.1, top - GAP - 0.02, X.veneer); K.box(0.366, 0.369, 5.28, 5.95, y + 0.09, top - GAP, M.black);
  // open shelves under the hob, with a steel rail to each
  for (const yy of [0.34, 0.6]) { K.quad([[1.906, y + yy - 0.22, 6.02], [1.906, y + yy - 0.22, 6.6], [1.906, y + yy + 0.02, 6.6], [1.906, y + yy + 0.02, 6.02]], M.black, { face: [-1, 0, 0] }); K.box(1.89, 1.91, 6.01, 6.61, y + yy - 0.235, y + yy - 0.215, X.veneer); K.rod([1.893, y + yy - 0.15, 6.03], [1.893, y + yy - 0.15, 6.59], 0.006, M.steel, { seg: 6 }); }
  K.box(1.92, 2.42, 6.02, 6.6, top, top + 0.006, M.appliance);                         // induction hob
  for (const [t, s] of [[2.05, 6.17], [2.3, 6.17], [2.05, 6.45], [2.3, 6.45]]) K.add(new THREE.TorusGeometry(0.075, 0.002, 3, 24).rotateX(Math.PI / 2).translate(t, top + 0.0065, -s), M.alu);
  for (let i = 0; i < 4; i++) turned(K, [1.97 + i * 0.03, top + 0.006, 6.31], [[0.007, 0], [0, 0.0007]], M.alu, 6);
  card(K, X, FIT.slats, [[0.5, top + 0.004, 5.33], [1.24, top + 0.004, 5.33], [1.24, top + 0.004, 5.47], [0.5, top + 0.004, 5.47]]); tube(K, rr(0.5, 1.24, 5.33, 5.47, 0.01, 1).map(([t, s]) => [t, top + 0.003, s]), 0.005, M.steel, { closed: true, seg: 4 });   // slatted drainer along the back
  // sprung black and chrome tap, and a plain one for drinking water beside it
  turned(K, [1.57, top, 5.45], [[0.03, 0], [0.029, 0.01], [0.018, 0.016], [0.017, 0.13], [0.012, 0.135]], M.steel, 12);
  tube(K, [[1.57, top + 0.12, 5.45], [1.57, top + 0.46, 5.45], [1.57, top + 0.52, 5.53], [1.57, top + 0.46, 5.64], [1.57, top + 0.3, 5.65]], 0.009, M.black, { bend: 0.09, n: 5 });
  for (let i = 0; i < 18; i++) K.rod([1.57, top + 0.15 + i * 0.016, 5.45], [1.57, top + 0.157 + i * 0.016, 5.45], 0.0145, M.steel, { seg: 8, open: true });
  K.rod([1.57, top + 0.31, 5.65], [1.57, top + 0.2, 5.655], 0.015, M.steel, { r2: 0.02 }); tube(K, [[1.57, top + 0.28, 5.45], [1.57, top + 0.28, 5.62]], 0.005, M.steel, { seg: 6 }); K.rod([1.585, top + 0.08, 5.45], [1.65, top + 0.11, 5.45], 0.006, M.steel, { seg: 6 });
  tube(K, [[1.3, top, 5.44], [1.3, top + 0.2, 5.44], [1.3, top + 0.22, 5.5], [1.3, top + 0.17, 5.55]], 0.008, M.steel, { bend: 0.04 }); turned(K, [1.3, top, 5.44], [[0.02, 0], [0.018, 0.01]], M.steel, 10);
  for (const [s, c] of [[5.5, FIT.outUS], [5.66, FIT.outEU], [6.78, FIT.outUS], [6.92, FIT.outEU]]) cardT(K, X, c, 2.468, s, s + 0.12, top + 0.015, top + 0.1, -1);                // sockets on the upstand

  // on the worktops: a tray with bottle and glasses, peppers on a board, and the fruit bowl (video, 5:30 to 7:00)
  const set = (c, at, profile, seg = 10) => tinted(K, X, c, turned(K, at, profile, 0, seg));
  K.prism(rr(-1.62, -1.2, 5.42, 5.72, 0.04, 2), top, top + 0.014, X.table);
  set(ROPE.bottle, [-1.5, top + 0.014, 5.56], [[0, 0], [0.042, 0], [0.043, 0.16], [0.03, 0.2], [0.014, 0.25], [0.0145, 0.3]], 12); set(ROPE.foil, [-1.5, top + 0.214, 5.56], [[0.0285, 0], [0.0155, 0.04], [0.016, 0.09], [0, 0.092]]);
  for (const [t, s] of [[-1.36, 5.5], [-1.3, 5.6], [-1.39, 5.64]]) turned(K, [t, top + 0.015, s], [[0.03, 0], [0.004, 0.005], [0.004, 0.08], [0.024, 0.11], [0.027, 0.17], [0.022, 0.2]], M.showerGlass, 10);
  K.prism(rr(1.1, 1.5, 6.78, 7.04, 0.03, 2), top, top + 0.022, X.nosing);
  for (const [c, t, s] of [[ROPE.pepperRed, 1.19, 6.87], [ROPE.pepperYellow, 1.3, 6.95], [ROPE.pepperGreen, 1.4, 6.86]]) { blob(K, X, c, [t, top + 0.062, s], [0.038, 0.042, 0.036], 8); K.rod([t, top + 0.1, s], [t + 0.01, top + 0.12, s], 0.005, X.nosing, { seg: 5 }); }
  set(ROPE.white, [1.72, top, 6.95], [[0, 0.004], [0.06, 0], [0.07, 0.012], [0.15, 0.085], [0.155, 0.09], [0.148, 0.088], [0.06, 0.02], [0, 0.018]], 18);
  blob(K, X, ROPE.pineapple, [1.7, top + 0.15, 6.97], [0.055, 0.095, 0.055], 10); for (let k = 0; k < 9; k++) { const a = k * 2.4, l = 0.1 + (k % 3) * 0.02; K.quad([[1.7, top + 0.235, 6.97], [1.7 + 0.03 * Math.cos(a + 0.4), top + 0.26, 6.97 + 0.03 * Math.sin(a + 0.4)], [1.7 + 0.055 * Math.cos(a), top + 0.235 + l, 6.97 + 0.055 * Math.sin(a)], [1.7 + 0.03 * Math.cos(a - 0.4), top + 0.26, 6.97 + 0.03 * Math.sin(a - 0.4)]], X.textile); }
  for (const [t, s] of [[1.79, 6.9], [1.8, 7.0], [1.64, 6.88], [1.71, 6.86]]) blob(K, X, ROPE.tangerine, [t, top + 0.075, s], [0.036, 0.034, 0.036], 8);

  // veneered cupboard on the cockpit bulkhead, beside the parked doors
  K.box(1.52, 2.3, A, A + 0.14, 2.2, 2.74, X.veneer2); for (const [a, b] of [[1.525, 1.908], [1.912, 2.295]]) K.box(a, b, A + 0.14, A + 0.155, 2.205, 2.735, X.veneer); K.box(1.9, 1.92, A + 0.135, A + 0.142, 2.2, 2.74, M.black);
  cardS(K, X, FIT.switch, A + 0.003, 0.36, 0.45, 2.3, 2.39, 1); cardS(K, X, FIT.switch, A + 0.003, 0.36, 0.45, 2.42, 2.51, 1);

  // --- nav station at the windscreen: a sloped white console on veneered drawers
  const n0 = 7.96, dk = y + 0.68;
  K.box(0.46, 1.72, n0, 8.57, y, dk, X.veneer); K.box(0.46, 1.72, n0 - 0.002, n0, dk - 0.03, dk, M.black);
  for (const [a, b] of [[0.48, 0.89], [0.895, 1.295], [1.3, 1.7]]) for (const [p, q] of [[0.08, 0.365], [0.37, 0.65]]) drawer(K, X, M, n0 - 0.003, a, b, y + p, y + q, 1);
  K.prism([[0.44, n0 - 0.03], [1.74, n0 - 0.03], [1.74, 8.58], [0.44, 8.58]], dk, dk + 0.03, M.counter);
  K.quad([[0.46, dk + 0.03, n0 + 0.04], [1.72, dk + 0.03, n0 + 0.04], [1.72, dk + 0.1, 8.3], [0.46, dk + 0.1, 8.3]], M.counter, { face: [0, 1, 0.2] });
  K.quad([[0.46, dk + 0.1, 8.3], [1.72, dk + 0.1, 8.3], [1.72, Y.ledge + 0.02, 8.5], [0.46, Y.ledge + 0.02, 8.5]], M.appliance, { face: [0, 0.4, 1] });
  K.quad([[0.46, Y.ledge + 0.02, 8.5], [1.72, Y.ledge + 0.02, 8.5], [1.72, Y.ledge, 8.6], [0.46, Y.ledge, 8.6]], M.counter, { face: [0, 1, 0] });
  for (const t of [0.46, 1.72]) K.prism([[t - 0.012, n0 - 0.02], [t + 0.012, n0 - 0.02], [t + 0.012, 8.58], [t - 0.012, 8.58]], dk + 0.03, dk + 0.1, M.counter);
  for (const t of [0.46, 1.72]) K.quad([[t, dk, 8.28], [t, dk, 8.58], [t, Y.ledge, 8.58], [t, Y.ledge, 8.48]], M.liner2);
  const q = (t, f, d = 0) => [t, dk + 0.1 + (Y.ledge + 0.02 - dk - 0.1) * f + d * 0.5, 8.3 + 0.2 * f - d], on = (cell, a, b, f0, f1) => card(K, X, cell, [q(a, f0, 0.004), q(b, f0, 0.004), q(b, f1, 0.004), q(a, f1, 0.004)]);
  for (const [a, b] of [[0.52, 0.94], [1.0, 1.36]]) { K.quad([q(a, 0.14, 0.005), q(b, 0.14, 0.005), q(b, 0.88, 0.005), q(a, 0.88, 0.005)], X.screen, { face: [0, 0.4, 1], screen: a < 0.9 ? 'chart' : 'wind' }); tube(K, [q(a - 0.008, 0.11, 0.004), q(b + 0.008, 0.11, 0.004), q(b + 0.008, 0.91, 0.004), q(a - 0.008, 0.91, 0.004)], 0.005, M.black, { closed: true, seg: 4 }); }
  on(FIT.breakers, 1.4, 1.54, 0.2, 0.84); on(FIT.keys, 0.955, 0.985, 0.2, 0.7); on(FIT.gauge, 1.57, 1.63, 0.55, 0.85); on(FIT.outUS, 1.645, 1.71, 0.62, 0.8);
  bevel(K, 1.575, 1.625, 8.31, 8.345, dk + 0.12, dk + 0.24, M.black, 0.008); cardS(K, X, FIT.vhf, 8.306, 1.578, 1.622, dk + 0.125, dk + 0.235, -1);            // VHF handset in its clip
  tube(K, [[1.6, dk + 0.12, 8.32], [1.61, dk + 0.085, 8.29], [1.66, dk + 0.095, 8.31], [1.67, dk + 0.15, 8.34]], 0.004, M.black, { bend: 0.03, seg: 5 });
  set(ROPE.terracotta, [0.6, dk + 0.04, 8.12], [[0.035, 0], [0.05, 0.03], [0.052, 0.06], [0.042, 0.085], [0.038, 0.083], [0, 0.07]], 12); for (let k = 0; k < 7; k++) { const a = k * 0.9; blob(K, X, ROPE.leaf, [0.6 + 0.03 * Math.cos(a), dk + 0.15 + (k % 2) * 0.03, 8.12 + 0.03 * Math.sin(a)], [0.016, 0.035, 0.016], 5); } // plant pot
  plinth([[0.45, 8.57], [0.45, n0 - 0.005], [1.72, n0 - 0.005]]);
  // tall locker between the console and the windscreen corner, at the head of the owner's stairs
  K.faces(1.74, 2.47, SS[1], 8.4, y - 0.05, Y.ledge - 0.03, X.veneer, ['aft']);
  for (const [a, b] of [[1.75, 2.1], [2.104, 2.46]]) drawer(K, X, M, SS[1] - 0.001, a, b, y + 0.04, Y.ledge - 0.05, 1);

  // --- lounge to port on its low platform, black nosing and a lit veneer riser
  const pf = y + 0.2, s0 = PS[1];
  K.box(-1.78, 0.44, s0, 8.6, y, pf, X.sole, { walk: true });
  front([[-1.7, s0 - 0.003], [0.443, s0 - 0.003], [0.443, 8.57]], [[0, 0, 1], [1, 0, 0]], y, pf, false);
  bevel(K, -1.7, 0.452, s0 - 0.012, s0 + 0.03, pf - 0.03, pf + 0.003, M.black, 0.006); bevel(K, 0.42, 0.452, s0, n0, pf - 0.03, pf + 0.003, M.black, 0.006);
  plinth([[-1.7, s0 - 0.008], [0.448, s0 - 0.008], [0.448, n0]]);
  const st = pf + 0.42, pipe = (pts, c = ROPE.stone) => rope(K, X, c, pts, 0.0045, { seg: 3 });
  const base = (t0, t1, a, b) => { K.box(t0 + 0.03, t1 - 0.03, a + 0.03, b - 0.03, pf, pf + 0.05, M.gel);    // white plinths (photo salon-1-43)
    cush(t0, t1, a, b, pf + 0.05, pf + 0.27, 0.035); };
  base(-1.76, -1.06, s0 + 0.04, 8.55); cush(-1.58, -1.04, s0 + 0.2, 7.71, pf + 0.28, st);
  base(-1.76, 0.42, 7.74, 8.55); cush(-1.58, -0.61, 7.72, 8.38, pf + 0.28, st); cush(-0.59, 0.42, 7.72, 8.38, pf + 0.28, st);
  base(-0.23, 0.42, s0 + 0.12, 7.76); cush(-0.24, 0.43, s0 + 0.11, 7.7, pf + 0.28, st);                  // chaise / ottoman
  for (const [a, b, c, d] of [[-1.56, -1.06, s0 + 0.22, 7.69], [-1.56, -0.63, 7.74, 8.36], [-0.57, 0.4, 7.74, 8.36], [-0.22, 0.41, s0 + 0.13, 7.68]]) rope(K, X, ROPE.stone, rr(a, b, c, d, 0.04, 2).map(([t, s]) => [t, st - 0.013, s]), 0.004, { closed: true, seg: 3 });
  tube(K, [[0.02, st - 0.07, s0 + 0.115], [0.03, st - 0.09, s0 + 0.08], [0.15, st - 0.09, s0 + 0.08], [0.16, st - 0.07, s0 + 0.115]], 0.009, X.sofa, { bend: 0.02, n: 2, seg: 6 });               // its pull strap
  for (const [a, b] of [[s0 + 0.2, 7.56], [7.57, 8.38]]) { cush(-1.78, -1.57, a, b, pf + 0.28, 1.94, 0.07); pipe([[-1.575, 1.75, a + 0.02], [-1.573, 1.75, b - 0.02]]); }                        // backs, with a seam across
  for (const [a, b] of [[-1.57, -0.6], [-0.59, 0.42]]) { cush(a, b, 8.36, 8.57, pf + 0.28, 1.94, 0.07); pipe([[a + 0.02, 1.75, 8.357], [b - 0.02, 1.75, 8.357]]); }
  cush(-1.77, -1.04, s0 + 0.03, s0 + 0.2, pf + 0.1, pf + 0.64, 0.07);                                   // arm
  K.wall([[-1.79, s0], [-1.79, 8.59], [0.45, 8.59]], y, Y.ledge - 0.02, 0.012, M.liner);
  // folding table: two leaves with steel catches, on a black telescopic pedestal
  bevel(K, -0.98, -0.632, 7.02, 7.62, pf + 0.505, pf + 0.54, X.table, 0.01); bevel(K, -0.628, -0.28, 7.02, 7.62, pf + 0.505, pf + 0.54, X.table, 0.01);
  for (const s of [7.1, 7.54]) K.box(-0.65, -0.61, s - 0.02, s + 0.02, pf + 0.539, pf + 0.542, M.steel);
  K.box(-0.85, -0.41, 7.2, 7.44, pf + 0.485, pf + 0.505, M.black);
  turned(K, [-0.63, pf, 7.32], [[0.15, 0], [0.15, 0.012], [0.06, 0.025], [0.058, 0.26], [0.066, 0.265], [0.066, 0.3], [0.044, 0.305], [0.044, 0.485]], M.black, 16);

  // cushions, the throw over the ottoman and a bowl on the table, as photographed
  cushion(K, X, CLOTH.navy, [-1.38, st + 0.2, 7.5], 0.5, 0.36, 0.15, 105, 0.35);
  cushion(K, X, CLOTH.wave, [-1.32, st + 0.23, 8.2], 0.44, 0.44, 0.15, 150, 0.35);
  cushion(K, X, CLOTH.knit, [-0.55, st + 0.19, 8.22], 0.5, 0.34, 0.14, 182, 0.35, 0.06);
  cushion(K, X, CLOTH.navy, [-0.02, st + 0.2, 8.2], 0.44, 0.38, 0.15, 190, 0.35);
  cushion(K, X, CLOTH.wave, [0.2, st + 0.23, 8.16], 0.44, 0.44, 0.15, 205, 0.38);
  const over = [[-0.262, -0.3], [-0.257, -0.06], [-0.2, 0.014], [0.1, 0.016], [0.38, 0.014], [0.442, -0.05], [0.449, -0.26], [0.452, -0.42]];
  drape(K, X, CLOTH.throwNavy, over.map(([t, h], i) => [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.46].map((d, j) => [t + (i < 2 ? -1 : i > 4 ? 1 : 0) * 0.008 * (j % 2), st + h + (i > 1 && i < 5 ? 0.005 * Math.sin(d * 40 + i) : 0), 7.02 + d + 0.02 * i])));
  turned2(K, X, CLOTH.wave, [-0.78, pf + 0.54, 7.36], [[0.05, 0], [0.06, 0.02], [0.13, 0.07], [0.125, 0.07], [0.05, 0.03], [0, 0.03]]);
  for (const [t, s] of [[-0.81, 7.34], [-0.74, 7.38], [-0.78, 7.42], [-0.77, 7.36]]) blob(K, X, ROPE.tangerine, [t, pf + 0.615, s], [0.034, 0.033, 0.034], 8);

  // --- ceiling: panel joints, round lights, the white trims of the two hatches, smoke alarms; blinds rolled up over the windows
  const low = (t, s, d = 0.003) => [t, roofLow(t, s) - d, s], wide = (s) => 2.64 - Math.max(0, s - 6.3) * 0.42;
  for (const s of [6.2, 7.6]) seam(K, X, (f) => low(-wide(s) + 2 * wide(s) * f, s), 8, [0, -1, 0], 0.005);
  for (const t of [-1.45, 1.45]) seam(K, X, (f) => low(t, A + (8.0 - A) * f), 3, [0, -1, 0], 0.005);
  for (const [t, s] of [[-2.1, 5.65], [-0.75, 5.65], [0.6, 5.65], [2.1, 5.65], [-2.1, 6.7], [2.1, 6.7], [-1.2, 7.8], [0, 7.95], [1.2, 7.8], [-0.95, 6.75], [0.95, 6.75]]) spot(K, M, low(t, s, 0), 0.034);
  const h0 = 2.945; K.prism(rr(-0.47, 0.47, 6.7, 7.4, 0.06, 3), h0 + 0.045, h0 + 0.07, M.gel, { holes: [rr(-0.405, -0.02, 6.765, 7.335, 0.05, 3), rr(0.02, 0.405, 6.765, 7.335, 0.05, 3)] });
  for (const [t, s] of [[-0.95, 5.95], [0.95, 7.5]]) turned(K, low(t, s, 0), [[0.05, 0], [0.048, 0.02], [0.03, 0.03], [0, 0.031]], M.gel, 14, [0, -1, 0]);
  const HD = [[2.66, 5.66], [2.6, 6.3], [2.02, 7.7], [0.9, 8.1], [0, 8.1]];
  for (const sd of [-1, 1]) for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4]]) { const [a, b] = [HD[i], HD[j]], at = (f) => [sd * (a[0] + (b[0] - a[0]) * f), 2.8, a[1] + (b[1] - a[1]) * f]; tube(K, [at(i ? 0.05 : 0.02), at(j === 4 ? 1 : 0.95)], 0.026, M.gel, { seg: 8 }); }

  stairs(K, M, X, -1, ...PS, [[TOP[0], TOP[0]], [1.91, 2.03], [2.21, 2.11], [2.31, 2.44], [2.62, 2.62]], 2.47, [top - 0.04, Y.ledge - 0.02]);
  stairs(K, M, X, 1, ...SS, [[TOP[1], TOP[1]], [2.11, 2.02], [2.2, 2.28], [2.49, 2.4], [2.66, 2.66]], 2.47, [Y.sole - 0.04, Y.ledge - 0.02]);
  P.wallU(1.7, PS[0] - 0.001, PS[0], y, top, 1, X.veneer);
}

// ----------------------------------------------------------- forward cabins

/** Forward double cabin: athwartships queen on the bridgedeck, steps on both sides of its foot. */
function forwardCabin(K, M, X, T, sd) {
  const H = T.H, B = Y.bed, s0 = S.fwd + 0.01, s1 = S.bow, b0 = 8.97, b1 = 10.52, owner = sd > 0;
  const door = owner ? [2.5, 3.1, DOOR] : [2.76, 3.24, DOOR], uL = owner ? 3.15 : 3.25; // the port passage is pushed outboard by the shared head
  const inner = (s, y) => tIn(s, y) + 0.045, at = (u, y, s) => [sd * u, y, s];
  T.floor((s) => inner(s, SO) - 0.01, s0, s1);
  const ss = range(s0, s1, 0.2);
  K.grid(ss.map((s) => Array.from({ length: 6 }, (_, k) => { const y = SO + ((B - SO) * k) / 5; return new THREE.Vector3(sd * inner(s, y), y, -s); })), M.liner, { face: [sd, 0, 0] });
  K.band(ss.map((s) => [sd * 0.45, B, s]), ss.map((s) => [sd * inner(s, B), B, s]), X.sole, { face: [0, 1, 0] });

  // deckhead: raised foredeck inboard, side deck outboard, with the step between them
  const [h0, h1, h2, h3] = CABIN_HATCH, es = uniq([...range(s0, 10.4, 0.3), 10.65, 10.8, s1]);
  H.prism([[0.45, s0], ...es.map((s) => [Dr(s) + 0.005, s]), [0.45, s1]], FC, FC + 0.01, M.liner, { holes: [[[h0, h2], [h1, h2], [h1, h3], [h0, h3]]] });
  H.wallU(h0, h2, h3, FC, Y.fore + 0.015, 1, M.liner); H.wallU(h1, h2, h3, FC, Y.fore + 0.015, -1, M.liner);
  H.wallS(h2, h0, h1, FC, Y.fore + 0.015, 1, M.liner); H.wallS(h3, h0, h1, FC, Y.fore + 0.015, -1, M.liner);
  hatchUnder(K, M, sd * h0, sd * h1, h2, h3, FC);
  for (const u of [h0 + 0.12, h1 - 0.12]) H.box(u - 0.012, u + 0.012, h2 + 0.02, h2 + 0.08, FC + 0.018, FC + 0.034, M.black); // latches
  for (const s of [9.2, 10.25]) T.joint([0.47, FC - 0.002, s], [Dr(s) - 0.03, FC - 0.002, s], [0, -1, 0]); for (const u of [1.15, 2.12]) T.joint([u, FC - 0.002, s0 + 0.02], [u, FC - 0.002, s1 - 0.02], [0, -1, 0]);
  T.ceil((s) => Dr(s) - 0.02, s0, s1);
  K.band(es.map((s) => [sd * (Dr(s) - 0.02), ceil(s), s]), es.map((s) => [sd * (Dr(s) - 0.02), FC, s]), M.liner, { face: [-sd, 0, 0] });
  tube(K, es.map((s) => at(Dr(s) - 0.02, ceil(s), s)), 0.012, M.gel, { seg: 6 });                          // rounded lower edge of that step

  // walls: inboard side, aft bulkhead with the door, forward bulkhead with the door to the bow locker
  H.wallU(0.45, s0, s1, B, FC, 1, M.liner);
  const prof = (s, n) => [...Array.from({ length: n + 1 }, (_, k) => SO + ((B - SO) * k) / n).map((y) => [inner(s, y) - 0.02, y]), [0.45, B], [0.45, FC]];
  T.bulk(s0, prof(s0, 5), M.liner2, [door]);
  T.bulk(s1, prof(s1, 5), M.liner2, [[2.52, 2.98, 1.62]]);
  for (const [s, d] of [[s0 + 0.003, 1], [s1 - 0.003, -1]]) { T.joint([0.47, 1.53, s], [2.4, 1.53, s], [0, 0, d]); for (const u of [1.15, 2.12]) T.joint([u, B + 0.02, s], [u, FC, s], [0, 0, d]); }

  // bedhead: woven panels in a veneer rail, a louvred vent above, and veneer cubbies stepping up each side
  const hb0 = b0 + 0.03, hb1 = b1 - 0.03, w3 = (hb1 - hb0) / 3;
  H.box(0.45, 0.474, hb0 - 0.03, hb1 + 0.03, B + 0.2, B + 0.66, X.veneer);
  for (let i = 0; i < 3; i++) {
    const a = hb0 + i * w3 + 0.006, b = a + w3 - 0.012, yb = B + 0.22, yt = B + 0.63, m = 0.03;
    panel(K, X, CLOTH.headboard, [sd * 0.505, a + m], [sd * 0.505, b - m], yb + m, yt - m, 1);
    for (const [p, r] of [[[a, yb], [b, yb]], [[b, yb], [b, yt]], [[b, yt], [a, yt]], [[a, yt], [a, yb]]]) { const c = (v) => [Math.min(b - m, Math.max(a + m, v[0])), Math.min(yt - m, Math.max(yb + m, v[1]))], [pi, ri] = [c(p), c(r)]; drape(K, X, CLOTH.headboard, [[at(0.476, p[1], p[0]), at(0.476, r[1], r[0])], [at(0.505, pi[1], pi[0]), at(0.505, ri[1], ri[0])]]); }
    rope(K, X, ROPE.lightGrey, rr(a + m, b - m, yb + m, yt - m, 0.02, 1).map(([q, y]) => at(0.506, y, q)), 0.004, { closed: true, seg: 3 });
  }
  T.cardU(FIT.bedVent, 0.45, 9.47, 10.03, 1.6, 1.88, 1);
  for (const [a, b, n] of [[s0 + 0.01, b0 - 0.03, 1], [b1 + 0.03, s1 - 0.01, -1]]) {
    for (const [d, y0, y1] of [[0.52, B, B + 0.3], [0.28, B + 0.3, B + 0.66]]) {                              // each an open box: back, shelf, sides
      H.box(0.45, 0.45 + d, a, b, y1 - 0.018, y1, X.veneer); H.box(0.45, 0.45 + d, a, a + 0.014, y0, y1 - 0.018, X.veneer); H.box(0.45, 0.45 + d, b - 0.014, b, y0, y1 - 0.018, X.veneer); H.wallU(0.455, a, b, y0, y1, 1, X.veneer2);
    }
    const m = (a + b) / 2;
    T.cardU(FIT.outUS, 0.455, m - 0.05, m + 0.05, B + 0.44, B + 0.51, 1); T.cardU(FIT.switch, 0.45, m - 0.04, m + 0.04, B + 0.72, B + 0.8, 1);
    const l = at(0.5, 1.72, m + n * 0.02); turned(K, at(0.452, 1.72, m), [[0.03, 0], [0.028, 0.008], [0.01, 0.012], [0.009, 0.05]], M.steel, 12, [sd, 0, 0]);   // reading light
    K.rod(l, [l[0] + sd * 0.05, 1.66, l[2] + n * 0.02], 0.022, M.steel, { seg: 10 }); K.rod([l[0] + sd * 0.0495, 1.6605, l[2] + n * 0.0198], [l[0] + sd * 0.053, 1.6565, l[2] + n * 0.0212], 0.017, M.lamp, { seg: 10 });
    if (owner) tinted(K, X, ROPE.terracotta, turned(K, at(0.64, B + 0.301, m), [[0, 0], [0.04, 0], [0.058, 0.035], [0.055, 0.075], [0.035, 0.1], [0.03, 0.1]], 0, 12));
  }

  // berth: high on veneered drawers, with rounded foot corners, a deep mattress and a white waffle cover
  const bed = [[0.48, b0], [1.95, b0], ...[0, 1, 2, 3, 4].map((k) => [1.95 + 0.55 * Math.sin((k / 4) * Math.PI / 2) ** 1.2, b0 + 0.02 + 0.2 * (1 - Math.cos((k / 4) * Math.PI / 2))]), ...[4, 3, 2, 1, 0].map((k) => [1.95 + 0.55 * Math.sin((k / 4) * Math.PI / 2) ** 1.2, b1 - 0.02 - 0.2 * (1 - Math.cos((k / 4) * Math.PI / 2))]), [1.95, b1], [0.48, b1]];
  const inset = (d) => bed.map(([u, s]) => [u > 0.5 ? u - d : u, s + (s < (b0 + b1) / 2 ? d : -d)]), ring = (d, y) => inset(d).map(([u, s]) => at(u, y, s));
  H.prism(inset(0), B + 0.005, B + 0.075, X.veneer);
  loft(K, [ring(0.015, B + 0.075), ring(0.006, B + 0.09), ring(0.006, B + 0.185), ring(0.016, B + 0.2)], M.linen, { caps: false });
  loft(K, [ring(0.0, B + 0.13), ring(-0.006, B + 0.2), ring(0.004, B + 0.23), ring(0.03, B + 0.242)], M.linen, { smooth: true });       // duvet turned over the edge
  drape(K, X, CLOTH.waffle, [0.98, 1.4, 1.9, 2.34].map((u) => [b0 + 0.06, 9.4, 9.9, b1 - 0.06].map((s) => at(u, B + 0.2445, s))));
  const u0 = 2.49, dr0 = b0 + 0.24, dr1 = b1 - 0.24, dm = (dr0 + dr1) / 2;
  H.wallU(u0, dr0 - 0.02, dr1 + 0.02, SO, B + 0.02, 1, X.veneer);                                         // drawers at the foot, with a vent in the plinth
  for (const [ya, yb] of [[SO + 0.1, SO + 0.38], [SO + 0.385, SO + 0.67], [SO + 0.675, B]]) for (const [a, b] of [[dr0, dm - 0.003], [dm + 0.003, dr1]]) drawerU(H, X, M, u0, a, b, ya, yb, 1);
  T.led([[u0 + 0.005, dr0], [u0 + 0.005, dr1]]);
  for (const e of [0, 1]) { // rounded corners beside the steps, carried down to the hull side
    const half = e ? bed.slice(bed.length / 2, -1) : bed.slice(1, bed.length / 2), fine = half.slice(0, -1).flatMap((p, i) => [0, 1, 2, 3, 4].map((k) => p.map((v, j) => v + ((half[i + 1][j] - v) * k) / 5))).concat([half[half.length - 1]]).map(([u, s]) => [u - 0.004, s]);
    const foot = ([u, s]) => { let y = SO; while (y < B && tIn(s, y) + 0.04 > u) y += 0.01; return y; };
    K.band(fine.map((p) => at(p[0], foot(p), p[1])), fine.map((p) => at(p[0], B + 0.02, p[1])), X.veneer2, { face: [sd * 0.3, 0, e ? -1 : 1] });
  }
  // pillows, the long striped cushion and the throw across the foot
  for (const s of [b0 + 0.4, b1 - 0.4]) { cushion(K, X, CLOTH.white, at(0.7, B + 0.44, s), 0.68, 0.46, 0.2, sd * 90, 0.5); cushion(K, X, owner ? CLOTH.knit : CLOTH.white, at(0.9, B + 0.4, s + (s < dm ? 0.03 : -0.03)), 0.6, 0.4, 0.17, sd * 90, 0.62); }
  cushion(K, X, owner ? CLOTH.striped : CLOTH.blueCushion, at(1.1, B + 0.39, dm), 0.56, 0.34, 0.14, sd * 90, 0.7);
  const us = [1.55, 1.85, 2.15, 2.4, 2.49, 2.515, 2.52, 2.522], hs = [0.252, 0.25, 0.25, 0.248, 0.22, 0.16, 0.0, -0.16], ta = 9.2, tb = 10.0;
  drape(K, X, owner ? CLOTH.bedThrow : CLOTH.portThrow, us.map((u, i) => range(ta, tb, 0.1).map((s, j) => at(u + (i > 5 ? 0.006 * (j % 2) : 0), B + hs[i] + (i < 4 ? 0.004 * Math.sin(j * 2.1 + i) : 0), s))));
  drape(K, X, owner ? CLOTH.fringe : CLOTH.portFringe, range(ta, tb, 0.032).map((s, i) => [at(2.524, B - 0.158, s), at(2.528, B - (i % 2 ? 0.235 : 0.19), s)]));

  // steps up to the berth deck, either side
  const step = (a, b, us) => { // set out to clear the hull side, which flares outboard towards the bow
    const r = (B - SO) / 4;
    for (let k = 0; k < 4; k++) { const yT = SO + r * (k + 1); H.wallU(us[k], a, b, yT - r, yT, 1, X.veneer); H.box(us[k] - 0.03, us[k] + 0.006, a, b, yT - 0.022, yT + 0.002, X.nosing); if (k < 3) H.floor(us[k + 1], us[k], a, b, yT, X.sole); }
  };
  step(s0 + 0.005, b0 + 0.1, [2.46, 2.3, 2.15, 2.01]); step(b1 - 0.1, s1 - 0.005, [2.52, 2.4, 2.3, 2.2]);
  H.floor(0.75, 2.01, s0, b0, B + 0.002, X.sole); H.floor(1.8, 2.01, b0, b0 + 0.1, B + 0.002, X.sole);
  H.floor(0.75, 2.2, b1, s1, B + 0.002, X.sole); H.floor(1.8, 2.2, b1 - 0.1, b1, B + 0.002, X.sole);

  // outboard: tall veneered locker aft, then a low white-topped locker under the window, with its blind and a fan
  T.unit(uL, s0 + 0.02, 9.3, SO, null, X.veneer, null); drawerU(H, X, M, uL, s0 + 0.03, 8.972, SO + 0.07, ceil(9) - 0.06, -1); drawerU(H, X, M, uL, 8.978, 9.29, SO + 0.07, ceil(9) - 0.06, -1);
  for (const s of [8.94, 9.01]) T.lock(uL - 0.016, s, 0.95, -1);
  T.unit(3.08, 9.3, s1 - 0.01, SO, 0.78, X.veneer, M.counter); for (let i = 0; i < 3; i++) { const a = 9.32 + i * 0.495; drawerU(H, X, M, 3.08, a, a + 0.49, SO + 0.07, 0.725, -1); T.lock(3.064, a + 0.245, 0.62, -1); }
  T.led([[uL - 0.02, s0 + 0.04], [uL - 0.02, 9.29], [3.06, 9.3], [3.06, s1]]);
  T.blind(9.33, s1 - 0.04, 1.36); fan(K, M, at(tLin(10.6, 1.55) - 0.01, 1.58, 10.62), [-sd, -0.1, -0.5]);
  T.cardS(FIT.vent, s1 - 0.002, 2.05, 2.33, 1.56, 1.82, -1); T.cardS(FIT.switch, s1 - 0.002, 3.02, 3.1, 1.02, 1.1, -1); T.cardS(FIT.outEU, s1 - 0.002, 3.02, 3.12, 0.86, 0.94, -1);
  for (const u of [3.02, 3.14]) T.knob(u, s1 - 0.004, 1.5, 0, -1);
  if (owner) { // straw bag on the worktop
    turned2(K, X, CLOTH.knit, at(3.28, 0.78, 9.55), [[0.1, 0], [0.15, 0.08], [0.16, 0.2], [0.14, 0.27], [0.135, 0.27], [0.12, 0.1], [0, 0.04]]);
    tube(K, [at(3.28, 1.04, 9.42), at(3.28, 1.2, 9.46), at(3.28, 1.2, 9.64), at(3.28, 1.04, 9.68)], 0.008, X.nosing, { bend: 0.08, seg: 6 });
  }
  T.lamp(2.8, 9.2); T.lamp(2.8, 10.3); T.lamp(0.85, 9.1, FC); T.lamp(0.85, 10.38, FC); T.lamp(2.28, 9.75, FC);
  T.floorHatch(2.62, 2.98, 9.5, 10.1);

  bowLocker(K, M, X, T, sd, s1);
}

/** Walk-in locker in the bow: white, with a port between the hulls, shelves forward and pads to climb to the hatch (video, 35:10). */
function bowLocker(K, M, X, T, sd, s1) {
  const H = T.H, l0 = S.front + 0.02, l1 = S.locker, ls = range(l0, l1, 0.25), top = (s) => sheer(s) - 0.05, at = (u, y, s) => [sd * u, y, s];
  const ui = (s, y) => tIn(s, y) + 0.04, uo = (s, y) => tLin(s, y);
  K.grid(ls.map((s) => Array.from({ length: 9 }, (_, k) => { const y = -0.25 + ((top(s) + 0.25) * k) / 8; return new THREE.Vector3(sd * ui(s, y), y, -s); })), M.liner, { face: [sd, 0, 0] });
  K.band(ls.map((s) => at(ui(s, SO) - 0.01, SO, s)), ls.map((s) => at(uo(s, SO) + 0.01, SO, s)), X.sole, { walk: true, face: [0, 1, 0] });
  // deckhead, with an opening for the hatch: it sits in a white light well (video, 35:29)
  const [c0, c1, c2, c3] = BOW_HATCH, uI = (s) => tIn(s, 1.8) + 0.02, uO = (s) => uo(s, 1.8) + 0.03, cs = [c2, (c2 + c3) / 2, c3];
  const roof = (ss, a, b) => K.band(ss.map((s) => at(a(s), top(s) - 0.01, s)), ss.map((s) => at(b(s), top(s) - 0.01, s)), M.liner, { face: [0, -1, 0] });
  roof([l0, c2], uI, uO); roof(range(c3, l1, 0.25), uI, uO); roof(cs, uI, () => c0); roof(cs, () => c1, uO);
  H.floor(tIn(s1, SO) + 0.03, uo(s1, SO) + 0.02, s1 - 0.005, s1 + 0.005, SO, M.liner, { walk: false });
  for (const [s, dir] of [[l0, 1], [l1 - 0.01, -1]]) {
    const ys = Array.from({ length: 7 }, (_, k) => SO + ((top(s) - SO) * k) / 6);
    H.sheet(s, [...ys.map((y) => [tIn(s, y) + 0.02, y]), ...ys.slice().reverse().map((y) => [uo(s, y) + 0.02, y])], M.liner2,
      dir > 0 ? { holes: [[[2.52, SO + 0.01], [2.98, SO + 0.01], [2.98, 1.62], [2.52, 1.62]]] } : {});
  }
  H.box(2.52, 2.98, s1, l0, SO - 0.02, SO + 0.002, X.veneer, { walk: true });                           // sill and sides of the doorway
  H.wallU(2.52, s1, l0, SO, 1.62, 1, M.liner); H.wallU(2.98, s1, l0, SO, 1.62, -1, M.liner); H.ceil(2.52, 2.98, s1, l0, 1.62, M.liner);
  for (const f of [ui, uo]) tube(K, ls.map((s) => at(f(s, SO + 0.02) + (f === ui ? 0.004 : -0.004), SO + 0.012, s)), 0.016, M.gel, { seg: 6 });                   // coving where the sole meets the hull

  // port in the inboard side, in a raised rounded moulding; the same port shows on the outside between the bows
  const pr = (d, r) => rr(11.24 - d, 11.86 + d, 0.5 - d, 0.94 + d, r, 4), on = (off) => ([s, y]) => at(tIn(s, y) + 0.04 + off, y, s), cap = (pts, mat, dir) => {
    const c = pts.reduce((a, p) => a.map((v, i) => v + p[i] / pts.length), [0, 0, 0]);
    K.add(new THREE.BufferGeometry().setFromPoints(pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return (sd * dir > 0 ? [c, p, q] : [c, q, p]).map(([t, y, s]) => new THREE.Vector3(t, y, -s)); })), mat);
  };
  K.grid([[0.09, 0.13, 0.0], [0.085, 0.13, 0.022], [0.06, 0.11, 0.035], [0.028, 0.08, 0.035], [0.02, 0.075, 0.012]].map(([d, r, o]) => { const q = pr(d, r).map(on(o)); return [...q, q[0]].map(([t, y, s]) => new THREE.Vector3(t, y, -s)); }), M.gel2);
  tube(K, pr(0.0, 0.07).map(on(0.022)), 0.017, M.alu, { closed: true, seg: 6 }); cap(pr(-0.005, 0.07).map(on(0.02)), M.darkGlass, -1);
  tube(K, [[11.42, 0.6], [11.42, 0.6], [11.68, 0.6], [11.68, 0.6]].map(([s, y], i) => { const p = on(i % 3 ? 0.07 : 0.025)([s, y]); return p; }), 0.011, M.black, { bend: 0.02, n: 2 });
  for (const s of [11.3, 11.8]) { const p = on(0.04)([s, 0.72]); K.box(p[0] - 0.02, p[0] + 0.02, s - 0.016, s + 0.016, 0.68, 0.76, M.black); }
  const ext = (d, r, o) => pr(d, r).map(([s, y]) => at(tIn(s, y) - o, y, s));
  tube(K, ext(0.0, 0.07, 0.006), 0.016, M.alu, { closed: true, seg: 6 }); cap(ext(-0.005, 0.07, 0.008), M.darkGlass, 1);

  // moulded step on the inboard side above the port, to climb out through the hatch (video, 35:29)
  { const y = 1.1, a = 11.36, b = 11.74, u = Math.min(ui(a, y), ui(b, y), ui(a, y + 0.07), ui(b, y + 0.07)) - 0.025;
    bevel(K, sd * u, sd * (u + 0.155), a, b, y, y + 0.07, M.gel, 0.025); H.quad([[u + 0.04, y + 0.0705, a + 0.03], [u + 0.13, y + 0.0705, a + 0.03], [u + 0.13, y + 0.0705, b - 0.03], [u + 0.04, y + 0.0705, b - 0.03]], M.nonskid, { face: [0, 1, 0] }); }
  // shelves across the forward end, with a lip
  for (const y of [0.42, 0.82, 1.22]) {
    const a = 12.62, qs = range(a, l1 - 0.01, 0.16);
    K.band(qs.map((s) => at(ui(s, y) - 0.02, y, s)), qs.map((s) => at(uo(s, y) + 0.02, y, s)), M.liner, { face: [0, 1, 0] }); K.band(qs.map((s) => at(ui(s, y) - 0.02, y - 0.025, s)), qs.map((s) => at(uo(s, y) + 0.02, y - 0.025, s)), M.liner, { face: [0, -1, 0] });
    H.quad([[ui(a, y - 0.025) - 0.01, y - 0.025, a], [uo(a, y - 0.025) + 0.01, y - 0.025, a], [uo(a, y + 0.03) + 0.01, y + 0.03, a], [ui(a, y + 0.03) - 0.01, y + 0.03, a]], M.gel2);
    tube(K, [at(ui(a, y + 0.03), y + 0.03, a), at(uo(a, y + 0.03), y + 0.03, a)], 0.008, M.gel, { seg: 6 });
  }
  // shock-cord along both sides near the top, on hooks; switch, socket, light and panel joints
  for (const [f, d] of [[ui, 1], [uo, -1]]) {
    const hk = range(l0 + 0.1, 12.7, 0.4), p = (s, y, o) => at(f(s, y) + d * o, y, s);                  // thin cord sagging a little between small hooks, at head height
    tube(K, hk.flatMap((s, i) => (i ? [p(s - 0.2, 1.525, 0.012), p(s, 1.54, 0.014)] : [p(s, 1.54, 0.014)])), 0.0035, M.black, { seg: 4, caps: false });
    for (const s of hk) turned(K, p(s, 1.54, 0), [[0.011, 0], [0.01, 0.006], [0.005, 0.009], [0.005, 0.02], [0, 0.02]], M.black, 6, [sd * d, 0, 0]);
    for (const s of [11.6, 12.3]) for (let k = 0; k < 4; k++) { const ya = 0.1 + k * 0.42, yb = Math.min(ya + 0.42, top(s) - 0.02); if (f === uo || s > 12 || yb < 0.45) line(K, X, p(s, ya, 0.004), p(s, yb, 0.004), [sd * d, 0, 0], 0.005); }
  }
  T.cardS(FIT.outEU, l0 + 0.003, 3.0, 3.09, 1.0, 1.08, 1); T.cardS(FIT.switch, l0 + 0.003, 3.0, 3.08, 1.12, 1.2, 1);
  for (const s of [11.85, 12.5]) T.joint([tIn(s, 1.8) + 0.03, top(s) - 0.012, s], [uo(s, 1.8), top(s) - 0.012, s], [0, -1, 0]);
  const yc = top(11.35) - 0.01, yd = sheer(11.35) - 0.006;                                                // the well up to the deck, a clear lens and its latches
  H.wallU(c0, c2, c3, yc, yd, 1, M.liner); H.wallU(c1, c2, c3, yc, yd, -1, M.liner); H.wallS(c2, c0, c1, yc, yd, 1, M.liner); H.wallS(c3, c0, c1, yc, yd, -1, M.liner);
  H.ceil(c0, c1, c2, c3, yd, M.glass); hatchUnder(K, M, sd * c0, sd * c1, c2, c3, yc - 0.001);
  for (const u of [c0 + 0.1, c1 - 0.1]) H.box(u - 0.012, u + 0.012, c2 + 0.02, c2 + 0.08, yd - 0.018, yd - 0.002, M.black);
  T.lamp(2.76, 12.15, top(12.15) - 0.012);
}

// -------------------------------------------------------------- port: guests

function portHull(K, M, X) {
  const T = tools(K, M, X, -1), H = T.H, B = Y.bedAft;
  const a0 = S.aft + 0.03, cIn = COAM - 0.05;                    // deckhead below the daybed

  // --- aft cabin: office with a bunk across the stern, s 3.15..5.17 (the bunk converts to a double)
  // The side deck falls away aft, so the deckhead over the bunk steps down as one boxed, level moulding.
  const step = (s) => Dr(s) - 0.02, yBox = 1.578, sBox = 4.02, cs = range(a0, BH, 0.3), bx = range(a0, sBox, 0.3), out = (s, y) => tLin(s, y) + 0.03;
  H.ceil(1.95, 2.95, a0, BH, cIn, M.liner);
  K.band(range(sBox, BH, 0.3).map((s) => [-2.8, Math.min(cIn, ceil(s)), s]), range(sBox, BH, 0.3).map((s) => [-out(s, 1.7), Math.min(cIn, ceil(s)), s]), M.liner, { face: [0, -1, 0] });
  K.band(bx.map((s) => [-step(s), yBox, s]), bx.map((s) => [-out(s, yBox), yBox, s]), M.liner, { face: [0, -1, 0] });
  K.band(bx.map((s) => [-step(s), yBox, s]), bx.map((s) => [-step(s), cIn + 0.01, s]), M.liner, { face: [1, 0, 0] });
  H.quad([[step(sBox), yBox, sBox], [out(sBox, yBox), yBox, sBox], [out(sBox, cIn), cIn + 0.01, sBox], [step(sBox), cIn + 0.01, sBox]], M.liner, { face: [0, 0, -1] });
  tube(K, [...bx.map((s) => [-step(s), yBox + 0.008, s]), [-out(sBox, yBox), yBox + 0.008, sBox]], 0.011, M.gel, { seg: 6 });
  const lo = range(sBox, 4.4, 0.19);                                                                       // where the side deck dips below the inboard deckhead: a small step down outboard
  K.band(lo.map((s) => [-2.8, Math.min(cIn - 0.003, ceil(s) - 0.001), s]), lo.map((s) => [-2.8, cIn + 0.001, s]), M.liner, { face: [1, 0, 0] });
  T.joint([2.4, cIn - 0.002, a0], [2.4, cIn - 0.002, BH], [0, -1, 0]);
  T.skin(a0, BH, 2.06, cIn + 0.01, X.veneer);
  const prof = (s, top) => T.edge(s, 2.06, top);
  T.bulk(a0, prof(a0, cIn + 0.005), M.liner2, [[AFT_WIN[0], AFT_WIN[1], AFT_WIN[3], AFT_WIN[2]]], false); T.reveal(S.aft, a0, AFT_WIN);
  T.floor(2.06, 4.05, 5.2);
  const bs = range(a0, 4.1, 0.2);                                                                         // bunk: a veneer tray with a vent in its front
  K.band(bs.map((s) => [-2.04, B, s]), bs.map((s) => [-(tLin(s, B) + 0.02), B, s]), X.veneer, { face: [0, 1, 0] });
  H.sheet(4.1, [[2.1, SO], [2.04, 0.2], [2.04, B + 0.05], [tLin(4.1, B) + 0.01, B + 0.05], [tLin(4.1, 0.1) + 0.01, 0.1], [tLin(4.1, SO) + 0.01, SO]], X.veneer2);
  H.box(2.06, tLin(4.1, 0.45), 4.07, 4.112, B + 0.03, B + 0.055, X.nosing);
  for (const [a, b] of [[2.36, 2.66], [2.86, 3.16]]) { H.box(a, b, 4.1, 4.103, 0.1, 0.28, M.black); for (let i = 0; i < 5; i++) H.box(a + 0.01, b - 0.01, 4.1, 4.11, 0.112 + i * 0.035, 0.132 + i * 0.035, X.veneer); }
  for (const [a, b] of [[2.08, 2.8], [2.81, 3.5]]) { cushion2(K, -a, -b, a0 + 0.02, 4.06, B + 0.01, B + 0.18, M.linen, 0.04); rope(K, X, ROPE.lightGrey, rr(-b + 0.02, -a - 0.02, a0 + 0.04, 4.04, 0.04, 2).map(([t, s]) => [t, B + 0.168, s]), 0.004, { closed: true, seg: 3 }); }
  for (const u of [2.45, 3.12]) { cushion(K, X, CLOTH.white, [-u, B + 0.4, a0 + 0.2], 0.62, 0.44, 0.2, 0, 0.45); rope(K, X, ROPE.white, Array.from({ length: 29 }, (_, i) => { const q = rr(-0.29, 0.29, -0.2, 0.2, 0.05, 2)[Math.floor(i * 12 / 29)], w = i % 2 ? 1.07 : 1.0; return [-u + q[0] * w, B + 0.4 + q[1] * w * 0.9, a0 + 0.2 - q[1] * w * 0.42]; }), 0.006, { closed: true, seg: 3 }); } // ruffled edges
  cushion(K, X, CLOTH.blueCushion, [-2.78, B + 0.36, a0 + 0.42], 0.44, 0.4, 0.14, 0, 0.5);
  T.led([[2.1, 4.118], [3.2, 4.118]]);
  // blinds at both windows: the long one drawn halfway, the aft one rolled up
  T.blind(3.53, 4.87, 1.3, 1.46); tube(K, [[-AFT_WIN[0] + 0.02, 1.565, a0 + 0.03], [-AFT_WIN[1] - 0.02, 1.565, a0 + 0.03]], 0.022, M.gel, { seg: 8 });
  // desk inboard, with overhead lockers, a louvred door and a dark niche under them
  bevel(K, -2.04, -2.46, 4.1, 5.17, 0.565, 0.6, X.veneer, 0.006); H.wallU(2.44, 4.12, 5.16, 0.48, 0.565, 1, M.black); for (const [a, b] of [[4.13, 4.64], [4.645, 5.15]]) H.box(2.44, 2.455, a, b, 0.48, 0.55, X.veneer);
  H.box(2.06, 2.075, 4.12, 5.16, 0.62, 1.12, M.black);                                                       // back of the niche
  for (const [a, b, c] of [[4.2, 4.3, FIT.outUS], [4.32, 4.42, FIT.outEU], [4.98, 5.06, FIT.switch]]) T.cardU(c, 2.076, a, b, 0.72, 0.8, 1);
  H.box(2.3, 2.52 - 0.07, 4.55, 4.87, 0.6, 0.612, M.alu); T.cardU(FIT.rack, 2.3, 4.55, 4.87, 0, 0.001, 1); H.quad([[2.3, 0.612, 4.55], [2.3, 0.612, 4.87], [2.2, 0.83, 4.87], [2.2, 0.83, 4.55]], X.screen, { face: [1, 0.3, 0], screen: 'data' }); H.quad([[2.297, 0.612, 4.55], [2.297, 0.612, 4.87], [2.197, 0.83, 4.87], [2.197, 0.83, 4.55]], M.alu, { face: [-1, 0, 0] }); // laptop
  H.quad([[2.32, 0.6135, 4.57], [2.43, 0.6135, 4.57], [2.43, 0.6135, 4.85], [2.32, 0.6135, 4.85]], M.black, { face: [0, 1, 0] });
  H.wallU(2.36, a0, 5.17, 1.14, cIn + 0.005, 1, M.black); H.ceil(2.04, 2.36, a0, 5.17, 1.14, X.veneer);
  for (const [a, b] of [[a0 + 0.01, 3.65], [3.655, 4.15], [4.155, 4.66]]) { H.box(2.36, 2.376, a, b, 1.16, cIn - 0.02, X.veneer); T.lock(2.376, (a + b) / 2, 1.22, 1); }
  H.box(2.36, 2.372, 4.665, 5.16, 1.16, cIn - 0.02, X.veneer); for (let i = 0; i < 11; i++) { H.box(2.371, 2.374, 4.71, 5.11, 1.2 + i * 0.044, 1.222 + i * 0.044, M.black); H.box(2.372, 2.383, 4.71, 5.11, 1.216 + i * 0.044, 1.224 + i * 0.044, X.nosing); } // louvred panel over the air handling
  H.box(2.355, 2.38, a0, 5.17, 1.13, 1.15, X.nosing);
  turned(K, [-2.2, 1.139, 4.7], [[0.03, 0], [0.028, 0.006], [0, 0.006]], M.lamp, 10, [0, -1, 0]);
  // bench and shelf along the topsides, with a bag on the bench
  T.unit(3.2, 4.12, 5.17, SO, 0.3, X.veneer, X.veneer); T.unit(3.42, 4.12, 5.17, 0.3, 0.76, X.veneer, X.veneer);
  drawerU(H, X, M, 3.2, 4.14, 4.64, SO + 0.06, 0.25, -1); drawerU(H, X, M, 3.2, 4.645, 5.15, SO + 0.06, 0.25, -1); cushion2(K, -3.21, -3.42, 4.14, 5.15, 0.3, 0.36, X.sofa, 0.025);
  loft(K, [[0.36, 0.06, 0.15], [0.42, 0.075, 0.17], [0.55, 0.055, 0.155], [0.62, 0.02, 0.13]].map(([y, a, b]) => rr(-3.32 - a, -3.32 + a, 4.42 - b, 4.42 + b, 0.04, 2).map(([t, s]) => [t, y, s])), X.canvas, { smooth: true }); for (const d of [-0.03, 0.03]) tube(K, [[-3.32 + d, 0.6, 4.34], [-3.32 + d * 1.6, 0.76, 4.37], [-3.32 + d * 1.6, 0.76, 4.47], [-3.32 + d, 0.6, 4.5]], 0.007, X.nosing, { bend: 0.06, seg: 5 });
  T.led([[3.182, 4.13], [3.182, 5.17]]);
  T.bulk(BH, prof(BH, cIn + 0.005), M.liner2, [[2.48, 3.1, DOOR]]);
  for (const s of [2.2, 2.3]) T.knob(s, BH - 0.004, 1.06, 0, -1); T.cardS(FIT.switch, BH - 0.002, 3.16, 3.24, 1.02, 1.1, -1); T.lock(2.465, BH - 0.036, 0.9, 0, -1);
  fan(K, M, [-tLin(4.98, 1.5) + 0.01, 1.52, 5.0], [1, -0.1, -0.5]);
  turned(K, [-2.48, 1.4, a0 + 0.002], [[0.026, 0], [0.024, 0.006], [0.01, 0.01], [0.009, 0.04]], M.steel, 10, [0, 0, 1]); K.rod([-2.28, 1.42, a0 + 0.02], [-2.28, 1.36, a0 + 0.07], 0.02, M.steel, { seg: 10 });   // reading light
  T.floorHatch(2.56, 2.96, 4.35, 4.85);
  T.lamp(2.62, 3.7, cIn); T.lamp(2.62, 4.75, cIn); T.lamp(3.15, 3.6, yBox);

  // --- passage, s 5.19..8.64: drawers under a white worktop all along the topsides, the pantry standing on it
  const h0 = PS[1] + 0.03, h1 = S.fwd - 0.02, uP = 2.72, W = 3.23, wt = 0.78;
  T.floor(2.1, BH - 0.02, S.fwd + 0.02);
  T.ceil(2.22, BH, S.fwd);
  T.skin(BH, PS[0], 2.3, (s) => ceil(s) + 0.005, X.veneer); T.joint([2.302, 0.5, 5.58], [2.302, 1.72, 5.58], [1, 0, 0], 0.006); T.lock(2.302, 5.53, 1.0, 1);
  T.unit(W, BH + 0.02, S.fwd - 0.02, SO, wt, X.veneer, M.counter, M.liner2);
  for (const [a, b] of [[5.23, 5.86], [5.865, 6.49], [6.495, 7.12], [7.125, 7.85], [7.855, 8.6]]) { drawerU(H, X, M, W, a, b, SO + 0.06, 0.3, -1); drawerU(H, X, M, W, a, b, 0.305, wt - 0.05, -1); }
  const pan = [5.45, 6.45], uF = 3.4, pt = (s) => ceil(s) - 0.005;
  H.box(uF, 3.74, pan[0], pan[0] + 0.018, 0.98, 1.79, X.veneer2); H.box(uF, 3.74, pan[1] - 0.018, pan[1], 0.98, 1.8, X.veneer2); H.box(uF, 3.74, ...pan, 0.98, 1.0, X.veneer); H.box(uF, 3.74, ...pan, 1.78, 1.8, X.veneer);
  H.box(3.66, 3.68, ...pan, 1.0, 1.78, X.veneer); for (const y of [1.2, 1.4, 1.6]) H.box(uF + 0.02, 3.68, pan[0] + 0.018, pan[1] - 0.018, y - 0.016, y, M.gel);
  H.box(uF - 0.016, uF, pan[0] + 0.003, 5.948, 0.985, 1.795, X.veneer); T.lock(uF - 0.016, 5.9, 1.34, -1);                                   // one door shut, the other folded back against it
  H.box(uF - 0.036, uF - 0.02, pan[0] + 0.02, 5.94, 0.985, 1.795, X.veneer);
  for (const [s, y, r, h, c] of [[6.05, 1.2, 0.045, 0.15, ROPE.bottle], [6.16, 1.2, 0.04, 0.12, ROPE.red], [6.28, 1.2, 0.045, 0.14, ROPE.cream], [6.08, 1.4, 0.05, 0.11, ROPE.yellow], [6.22, 1.4, 0.04, 0.15, ROPE.blue], [6.34, 1.4, 0.04, 0.12, ROPE.white], [6.1, 1.6, 0.05, 0.12, ROPE.stone], [6.26, 1.6, 0.05, 0.12, ROPE.stone], [6.12, 1.0, 0.05, 0.16, ROPE.white], [6.3, 1.0, 0.055, 0.13, ROPE.orange]]) tinted(K, X, c, turned(K, [-3.53, y, s], [[0, 0], [r, 0], [r, h * 0.85], [r * 0.8, h * 0.9], [r * 0.8, h], [0, h]], 0, 10)); // stores (estimated)
  T.boardCase(3.35, wt); T.blind(7.97, 8.48, 1.28);
  turned2(K, X, CLOTH.knit, [-3.42, wt, 8.2], [[0.11, 0], [0.13, 0.02], [0.15, 0.16], [0.14, 0.16], [0.12, 0.03], [0, 0.02]]);                                         // basket of rolled towels
  for (const [d, e, c] of [[-0.05, -0.05, ROPE.lightGrey], [0.05, -0.04, ROPE.white], [0, 0.06, ROPE.teal]]) tinted(K, X, c, turned(K, [-3.42 + d, wt + 0.04, 8.2 + e], [[0, 0], [0.043, 0], [0.045, 0.16], [0.036, 0.172], [0, 0.165]], 0, 10));
  T.led([[W - 0.02, BH + 0.02], [W - 0.02, 8.6]]);
  T.cardU(FIT.switch, uP + 0.015, 6.98, 7.06, 1.05, 1.13, 1); T.cardU(FIT.vent, uP + 0.015, 8.0, 8.3, 1.4, 1.66, 1);
  T.lamp(2.85, 5.5); T.lamp(2.98, 6.6); T.lamp(2.98, 7.8); T.floorHatch(2.8, 3.14, 7.0, 7.6);

  // --- guest head inboard, s 6.72..8.62, all gloss white: shower aft, basin amidships, WC against the forward bulkhead (video, 19:02)
  const ch = 1.84, scr = 7.42, wet = M.wet, w = (s, y) => Math.max(1.83, tIn(s, y) + 0.04);
  T.partition(uP, h0, h1, wet, X.veneer, [7.22, 7.8]); T.lock(uP + 0.015, 7.17, 0.95, 1);
  T.skin(h0, h1, 1.83, ch + 0.005, wet);
  const [w0, w1, w2, w3] = HEAD_HATCH;
  H.prism([[1.83, h0], [uP, h0], [uP, h1], [1.83, h1]], ch, ch + 0.01, M.liner, { holes: [[[w0, w2], [w1, w2], [w1, w3], [w0, w3]]] });
  for (const [u, d] of [[w0, 1], [w1, -1]]) H.wallU(u, w2, w3, ch, Y.fore + 0.015, d, M.liner);
  for (const [s, d] of [[w2, 1], [w3, -1]]) H.wallS(s, w0, w1, ch, Y.fore + 0.015, d, M.liner);
  hatchUnder(K, M, -w0, -w1, w2, w3, ch);
  for (const s of [h0, h1]) H.sheet(s, [...T.edge(s, 1.83, ch + 0.01), [uP, ch + 0.01], [uP, SO]], wet);
  H.floor(2.12, uP - 0.015, h0, h1, SO + 0.006, wet);
  T.joint([1.85, ch - 0.002, 7.44], [uP, ch - 0.002, 7.44], [0, -1, 0]);
  for (const s of [7.44, 8.02]) T.joint([1.832, Y.under, s], [1.832, ch, s], [1, 0, 0], 0.004);
  // shower: bench, recessed shelf with a basket, chrome fittings, frosted light well, and a glass screen on an upstand
  H.prism(rr(1.84, 2.3, h0 + 0.002, 7.3, 0.05, 3), 0.24, 0.3, wet); H.wallU(2.25, h0, 7.28, SO, 0.25, 1, wet); H.wallS(7.28, 1.95, 2.25, SO, 0.25, 1, wet);
  H.quad([[2.0, 0.3005, 6.85], [2.2, 0.3005, 6.85], [2.2, 0.3005, 7.2], [2.0, 0.3005, 7.2]], M.nonskid, { face: [0, 1, 0] });
  K.prism(rr(-1.95, -1.83, 6.82, 7.3, 0.03, 2), 0.88, 0.9, wet); K.box(-1.95, -1.83, 6.82, 7.3, 1.28, 1.3, M.gel); for (const s of [6.83, 7.29]) K.box(-1.95, -1.83, s - 0.01, s + 0.01, 0.9, 1.28, M.gel);
  for (const y of [0.92, 1.0]) tube(K, rr(-1.94, -1.86, 6.9, 7.2, 0.02, 1).map(([t, s]) => [t, y, s]), 0.004, M.steel, { closed: true, seg: 5 }); for (let k = 0; k < 8; k++) K.rod([-1.94, 0.92, 6.92 + k * 0.037], [-1.94, 1.0, 6.92 + k * 0.037], 0.0025, M.steel, { seg: 4 });
  for (const s of [6.98, 7.1]) turned(K, [-1.9, 0.905, s], [[0.026, 0], [0.028, 0.01], [0.028, 0.12], [0.012, 0.135], [0.012, 0.17], [0, 0.172]], M.linen, 10);
  T.shower(2.38, h0 + 0.002, SO, 1, 0.66);
  H.box(1.9, 2.26, scr - 0.02, scr + 0.02, SO, 0.3, wet); H.sheet(scr, [[1.85, 0.3], [1.85, 1.7], [2.26, 1.7], [2.26, 0.3]], M.showerGlass); tube(K, [[-2.26, 0.3, scr], [-2.26, 1.7, scr]], 0.006, M.steel, { seg: 6 });
  for (const y of [0.42, 1.55]) H.box(1.845, 1.885, scr - 0.018, scr + 0.018, y - 0.025, y + 0.025, M.steel); H.box(2.12, 2.17, scr - 0.018, scr + 0.018, 0.29, 0.34, M.steel);
  H.quad([[2.0, ch - 0.003, 6.88], [2.22, ch - 0.003, 6.88], [2.22, ch - 0.003, 7.14], [2.0, ch - 0.003, 7.14]], M.lamp, { face: [0, -1, 0] }); K.prism(rr(-2.25, -1.97, 6.85, 7.17, 0.03, 2), ch - 0.012, ch, M.gel, { holes: [rr(-2.22, -2.0, 6.88, 7.14, 0.02, 2)] });
  // vanity with a splayed front, its basin, tap, soap and tumbler, and the mirror over it
  const van = [[1.86, 7.46], [2.1, 7.46], [2.22, 7.56], [2.22, 7.78], [2.08, 7.94], [1.86, 7.94]], vt = 0.64;
  H.prism(van.map(([u, s]) => [Math.max(u - 0.02, w(s, 0.1) - 0.02), s]), 0.02, vt - 0.03, wet); H.prism(van.map(([u, s]) => [u + (u > 1.9 ? 0.012 : 0), s + (s < 7.7 ? -0.006 : 0.006)]), vt - 0.03, vt, M.ceramic);
  T.basin(1.955, 2.165, 7.55, 7.83, vt, false); tube(K, rr(7.59, 7.75, 0.18, 0.48, 0.02, 2).map(([s, y]) => [-2.203, y, s]), 0.003, M.black, { closed: true, seg: 4 }); T.lock(2.202, 7.67, 0.42, 1);
  for (const [s, h] of [[7.5, 0.13], [7.89, 0.1]]) tinted(K, X, ROPE.stone, turned(K, [-1.94, vt, s], [[0, 0], [0.03, 0], [0.033, h], [0.028, h], [0.026, 0.02], [0, 0.02]], 0, 10)); K.rod([-1.94, vt + 0.12, 7.5], [-1.94, vt + 0.17, 7.5], 0.006, M.steel); K.rod([-1.94, vt + 0.17, 7.5], [-1.98, vt + 0.17, 7.5], 0.005, M.steel);
  H.box(1.835, 1.87, 7.48, 7.92, 0.98, 1.66, wet); H.wallU(1.872, 7.5, 7.9, 1.0, 1.64, 1, X.mirror); tube(K, rr(7.495, 7.905, 0.995, 1.645, 0.015, 1).map(([s, y]) => [-1.872, y, s]), 0.004, M.steel, { closed: true, seg: 4 });
  // WC, the box behind it, towels and paper
  toilet(K, M, [-2.36, SO + 0.006, 8.32], 180); H.box(2.06, 2.66, 8.5, h1, SO + 0.02, 0.34, wet); H.box(2.04, 2.68, 8.48, h1, 0.34, 0.36, M.ceramic);
  T.cardS(FIT.plate, 8.5, 2.33, 2.4, 0.18, 0.25, -1); T.towel(h1 - 0.001, 2.0, 2.24, 1.18, -1, FIT.towelBlue, 0.42); T.towel(h1 - 0.001, 2.34, 2.58, 1.18, -1, FIT.towelGrey, 0.42);
  K.rod([-1.83, 0.62, 8.12], [-1.9, 0.62, 8.12], 0.008, M.steel); for (const s of [8.06, 8.18]) K.rod([-1.9, 0.62, s - 0.045], [-1.9, 0.62, s + 0.045], 0.045, M.linen, { seg: 12 }); K.rod([-1.9, 0.62, 8.0], [-1.9, 0.62, 8.24], 0.007, M.steel);
  T.cardU(FIT.switch, uP - 0.015, 7.9, 7.98, 1.02, 1.1, -1); T.cardU(FIT.vent, uP - 0.015, 8.1, 8.34, 1.42, 1.64, -1);
  T.lamp(2.48, 7.3, ch); T.lamp(2.42, 7.72, ch); T.lamp(2.08, 8.3, ch);
  turned(K, [-2.45, SO + 0.0065, 7.2], [[0.045, 0.001], [0.043, 0.004], [0, 0.003]], M.steel, 14);

  forwardCabin(K, M, X, T, -1);
}

// ---------------------------------------------------------- starboard: owner

function stbdHull(K, M, X) {
  const T = tools(K, M, X, 1), H = T.H, pan = Y.pan, W = 3.2;
  const b0 = S.shower, sc = S.head, cIn = COAM - 0.05, hIn = 1.75; // deckhead: under the coaming aft, under the helm well forward

  // --- bathroom aft: walk-in shower with its pan recessed, then WC and vanity
  const ust = (s) => Dr(s) - 0.02, cs = range(b0, BH, 0.3), hc = hIn - 0.01;
  H.ceil(2.2, 2.95, b0, BH, hc, M.liner);
  T.ceil(ust, b0, BH);
  K.band(cs.map((s) => [ust(s), ceil(s), s]), cs.map((s) => [ust(s), Math.max(hIn, ceil(s)), s]), M.liner2);
  T.joint([2.24, hc - 0.002, sc], [2.9, hc - 0.002, sc], [0, -1, 0]); T.joint([2.6, hc - 0.002, b0], [2.6, hc - 0.002, BH], [0, -1, 0]);
  T.floor(2.18, b0, sc, M.wet, pan); H.wallS(sc, 2.1, 3.42, pan, SO, -1, M.wet);
  T.floor(2.1, sc, BH + 0.02);
  T.skin(b0, sc, 2.24, hIn, M.wet, pan); T.skin(sc, BH, 2.24, hIn, M.wet);
  const prof = (s, top, y0) => T.edge(s, 2.24, top, y0);
  T.bulk(b0, prof(b0, hIn, pan), M.liner2, [[AFT_WIN[0], AFT_WIN[1], AFT_WIN[3], AFT_WIN[2]]], false); T.reveal(S.aft, b0, AFT_WIN);
  // bench across the stern end, under the black-framed window with its opening lower pane and pleated blind
  const b1 = b0 + 0.3, bq = [2.24, 2.5, 2.8, 3.1, tLin(b1, 0.24)];
  H.prism([[2.24, b0], [tLin(b0, 0.24), b0], [tLin(b1, 0.24), b1], [2.3, b1], [2.25, b1 - 0.05]], 0.22, 0.28, M.wet); H.quad([[2.3, pan, b1 - 0.02], [tLin(b1, pan) + 0.01, pan, b1 - 0.02], [tLin(b1, 0.22) + 0.01, 0.22, b1 - 0.02], [2.24, 0.22, b1 - 0.02]], M.wet, { face: [0, 0, -1] });
  H.quad([[2.4, 0.281, b0 + 0.05], [3.2, 0.281, b0 + 0.05], [3.2, 0.281, b1 - 0.04], [2.4, 0.281, b1 - 0.04]], M.nonskid, { face: [0, 1, 0] }); tube(K, [[2.27, 0.272, b1], ...bq.slice(1).map((u) => [u, 0.272, b1])], 0.008, M.ceramic, { seg: 5 });
  const [f0, f1, y0, y1] = AFT_WIN;
  tube(K, rr(f0 - 0.01, f1 + 0.01, y0 - 0.01, y1 + 0.005, 0.03, 2).map(([u, y]) => [u, y, b0 + 0.004]), 0.018, M.black, { closed: true, seg: 6 }); tube(K, rr(f0 + 0.03, f1 - 0.03, y0 + 0.03, 1.13, 0.04, 3).map(([u, y]) => [u, y, S.aft + 0.04]), 0.013, M.black, { closed: true, seg: 6 });
  const bl = (y) => y; card(K, X, FIT.blind, [[f1 + 0.02, bl(1.36), b0 + 0.03], [f0 - 0.02, bl(1.36), b0 + 0.03], [f0 - 0.02, 1.575, b0 + 0.03], [f1 + 0.02, 1.575, b0 + 0.03]], 2, 4); for (const [y, r] of [[1.59, 0.02], [1.356, 0.009]]) K.rod([f0 - 0.03, y, b0 + 0.03], [f1 + 0.03, y, b0 + 0.03], r, M.gel);
  T.caddy(b0 + 0.002, 2.33 + 0.03, 0.62, 1);
  // half-height partition between shower and vanity, a glass panel over it, the rail above, and the hinged glass door standing open
  H.box(3.06, tLin(sc, 0.5) + 0.02, sc - 0.02, sc + 0.02, SO, 1.0, M.wet); tube(K, [[3.06, SO, sc], [3.06, 0.99, sc], [tLin(sc, 1) + 0.01, 0.99, sc]], 0.021, M.ceramic, { bend: 0.05, seg: 8 });
  H.sheet(sc, [[3.08, 1.0], [3.08, 1.66], [tLin(sc, 1.6), 1.66], [tLin(sc, 1.2), 1.0]], M.showerGlass); H.sheet(sc, [[2.26, SO], [2.26, 1.66], [2.44, 1.66], [2.44, SO]], M.showerGlass);
  tube(K, [[2.24, 1.68, sc], [tLin(sc, 1.68), 1.68, sc]], 0.012, M.steel); for (const u of [2.24, tLin(sc, 1.68)]) turned(K, [u, 1.68, sc], [[0.026, 0], [0.024, 0.01]], M.steel, 10, [u < 3 ? 1 : -1, 0, 0]);
  H.quad([[2.452, -0.12, sc - 0.03], [2.452, -0.12, sc - 0.58], [2.452, 1.62, sc - 0.58], [2.452, 1.62, sc - 0.03]], M.showerGlass); tube(K, [[2.452, 0.75, sc - 0.54], [2.49, 0.75, sc - 0.54], [2.49, 1.0, sc - 0.54], [2.452, 1.0, sc - 0.54]], 0.008, M.steel, { bend: 0.02, n: 2, seg: 6 });
  for (const y of [0.1, 1.45]) H.box(2.425, 2.47, sc - 0.06, sc + 0.015, y - 0.035, y + 0.035, M.steel); T.knob(3.2, sc + 0.02, 0.86, 0, 1);
  // shower set, hook rail and a recessed niche on the inboard side
  const sh = (du, y, d) => [2.245 + d, y, 3.98 + du]; K.rod(sh(0, 0.78, 0.045), sh(0, 1.5, 0.045), 0.01, M.steel); for (const y of [0.8, 1.48]) K.rod(sh(0, y, 0), sh(0, y, 0.05), 0.013, M.steel);
  K.rod(sh(0, 1.42, 0.03), sh(0, 1.45, 0.1), 0.014, M.steel); turned(K, sh(0, 1.465, 0.12), [[0.012, -0.03], [0.045, -0.006], [0.045, 0.004], [0, 0.005]], M.steel, 14, [0.65, -0.75, 0]);
  tube(K, Array.from({ length: 15 }, (_, k) => { const f = k / 14; return sh(-0.11 * Math.sin(f * Math.PI), 1.4 - 0.85 * f - 0.16 * Math.sin(f * Math.PI), 0.06 - 0.03 * f); }), 0.006, M.steel, { seg: 5 });
  for (const y of [0.5, 0.66]) turned(K, [2.3 - (y < Y.under ? 0.04 : 0), y, 3.98], [[0.042, 0], [0.04, 0.008], [0.022, 0.012], [0.022, 0.035], [0, 0.037]], M.steel, 14, [1, 0, 0]);
  K.box(2.242, 2.25, 4.1, 4.32, 1.18, 1.5, M.gel); K.box(2.25, 2.252, 4.12, 4.3, 1.2, 1.48, M.ceramic); for (const y of [1.2, 1.335]) K.box(2.25, 2.3, 4.12, 4.3, y, y + 0.008, M.showerGlass); for (const s of [4.17, 4.25]) turned(K, [2.275, 1.21, s], [[0.02, 0], [0.021, 0.08], [0.01, 0.09], [0.01, 0.11], [0, 0.112]], M.linen, 8);
  tube(K, [[2.5, 1.63, b0 + 0.06], [3.1, 1.63, b0 + 0.06]], 0.006, M.steel, { seg: 6 }); for (const u of [2.55, 2.75, 2.95, 3.06]) K.rod([u, 1.63, b0 + 0.005], [u, 1.63, b0 + 0.065], 0.006, M.steel, { seg: 6 });
  for (const u of [2.75]) turned(K, [u, pan, 4.1], [[0.06, 0.001], [0.058, 0.005], [0, 0.004]], M.steel, 16);
  // WC inboard, and the vanity: white top over a shadow gap, cream basin, dark splash and a mirrored cabinet
  toilet(K, M, [2.52, SO, 4.76], 90); H.box(2.14, 2.36, 4.5, 5.02, SO + 0.02, 0.36, M.wet); H.box(2.14, 2.37, 4.49, 5.03, 0.36, 0.38, M.ceramic); T.cardU(FIT.plate, 2.242, 4.72, 4.8, 0.92, 0.99, 1);
  K.rod([2.24, 0.62, 4.5], [2.31, 0.62, 4.5], 0.008, M.steel); K.rod([2.31, 0.62, 4.44], [2.31, 0.62, 4.56], 0.045, M.linen, { seg: 12 });
  T.unit(W, sc + 0.05, BH - 0.02, SO, 0.75, X.veneer, M.counter); drawerU(H, X, M, W, sc + 0.06, 4.775, SO + 0.07, 0.7, -1); drawerU(H, X, M, W, 4.78, BH - 0.03, SO + 0.07, 0.7, -1); for (const s of [4.73, 4.83]) T.lock(W - 0.016, s, 0.6, -1);
  T.basin(3.27, 3.5, 4.58, 4.98, 0.75);
  H.wallU(3.6, sc + 0.04, BH - 0.02, 0.75, 1.08, -1, X.veneer);
  T.unit(3.54, sc + 0.05, BH - 0.02, 1.06, null, X.mirror, null); H.ceil(3.54, 3.85, sc + 0.05, BH - 0.02, 1.06, X.veneer);
  H.box(3.53, 3.54, sc + 0.05, BH - 0.02, 1.05, 1.068, X.veneer); T.joint([3.539, 1.07, 4.77], [3.539, 1.7, 4.77], [-1, 0, 0], 0.006); for (const s of [4.75, 4.79]) T.lock(3.538, s + (s < 4.77 ? -0.03 : 0.03), 1.13, -1);
  tinted(K, X, ROPE.stone, turned(K, [3.3, 0.75, 5.07], [[0, 0], [0.03, 0], [0.033, 0.1], [0.028, 0.1], [0.026, 0.02], [0, 0.02]], 0, 10)); tinted(K, X, ROPE.stone, turned(K, [3.4, 0.75, 5.09], [[0, 0], [0.03, 0], [0.033, 0.12], [0.01, 0.135], [0, 0.135]], 0, 10)); K.rod([3.4, 0.88, 5.09], [3.4, 0.93, 5.09], 0.006, M.steel); K.rod([3.4, 0.93, 5.09], [3.36, 0.93, 5.09], 0.005, M.steel);
  T.led([[W - 0.02, sc + 0.06], [W - 0.02, BH - 0.03]]);
  T.bulk(BH, prof(BH, ceil(BH)), M.liner2, [[2.48, 3.08, DOOR]]);
  T.towel(BH - 0.002, 3.14, 3.34, 1.3, -1, FIT.towelGrey, 0.4); T.cardS(FIT.switch, BH - 0.002, 2.3, 2.38, 1.02, 1.1, -1); T.cardU(FIT.vent, 2.242, 4.5, 4.78, 1.42, 1.66, 1);
  T.lamp(2.7, 3.95, hc); T.lamp(2.7, 4.8, hc); T.lamp(3.3, 3.9, ceil(3.9)); T.floorHatch(2.82, 3.1, 4.5, 5.0);

  // --- dressing passage, s 5.19..8.64
  T.floor(2.1, BH, S.fwd + 0.02);
  T.ceil(2.4, BH, S.fwd); for (const s of [5.9, 6.9, 8.0]) T.joint([2.45, ceil(s) - 0.002, s], [3.6, ceil(s) - 0.002, s], [0, -1, 0]);
  T.skin(BH, SS[0], 2.47, (s) => ceil(s) + 0.005, X.veneer); T.skin(SS[1], S.fwd, 2.47, (s) => ceil(s) + 0.005, X.veneer);
  // inboard: washer-dryer behind a pair of doors, then the switchboard cupboard, standing open
  for (const [a, b] of [[5.21, 5.53], [5.535, 5.85]]) drawerU(H, X, M, 2.472, a, b, 0.5, 1.76, 1); for (const s of [5.49, 5.575]) T.lock(2.488, s, 1.0, 1);
  H.box(2.47, 2.474, 5.9, 6.98, 0.7, 1.72, M.gel); tube(K, rr(5.9, 6.98, 0.7, 1.72, 0.01, 1).map(([s, y]) => [2.478, y, s]), 0.01, X.veneer, { closed: true, seg: 4 });
  T.cardU(FIT.breakers, 2.474, 5.96, 6.4, 1.2, 1.64, 1); T.cardU(FIT.breakers, 2.474, 6.46, 6.9, 1.2, 1.64, 1); T.cardU(FIT.gauge, 2.474, 6.0, 6.12, 1.02, 1.14, 1); T.cardU(FIT.gauge, 2.474, 6.18, 6.3, 1.02, 1.14, 1); T.cardU(FIT.keys, 2.474, 6.5, 6.58, 0.98, 1.14, 1); T.cardU(FIT.label, 2.474, 6.66, 6.86, 1.0, 1.12, 1);
  for (const [s, r] of [[6.06, 0.05], [6.24, 0.05], [6.42, 0.05], [6.6, 0.04]]) { turned(K, [2.474, 0.84, s], [[r, 0], [r, 0.02], [r * 0.5, 0.024], [r * 0.45, 0.05], [0, 0.052]], s < 6.5 ? M.black : M.appliance, 12, [1, 0, 0]); }              // battery isolators
  // desk: drawers aft, kneehole with a stool, white top over a shadow gap
  T.unit(W, BH + 0.02, 5.7, SO, 0.62, X.veneer, M.counter, M.liner2); for (const [a, b] of [[SO + 0.06, 0.17], [0.175, 0.375], [0.38, 0.57]]) drawerU(H, X, M, W, BH + 0.04, 5.69, a, b, -1);
  const ds = range(5.7, 6.46, 0.2);
  K.band(ds.map((s) => [W - 0.02, 0.62, s]), ds.map((s) => [tLin(s, 0.62) + 0.02, 0.62, s]), M.counter, { face: [0, 1, 0] });
  H.box(W - 0.02, 3.5, 5.7, 6.46, 0.598, 0.619, M.counter); H.wallU(W - 0.001, 5.7, 6.46, 0.57, 0.6, -1, M.black); H.box(W, 3.5, 5.7, 6.46, 0.49, 0.57, X.veneer); H.box(W - 0.014, W, 5.71, 6.45, 0.485, 0.565, X.veneer);
  bevel(K, 3.25, 3.46, 5.86, 6.3, SO, 0.3, M.gel, 0.03); cushion2(K, 3.24, 3.47, 5.85, 6.31, 0.29, 0.37, X.sofa, 0.03);
  T.blind(5.48, 6.38, 1.33); T.cardS(FIT.outUS, 6.458, 3.3, 3.42, 0.7, 0.79, -1); T.cardS(FIT.outEU, 6.458, 3.45, 3.55, 0.7, 0.79, -1);
  turned2(K, X, CLOTH.knit, [3.42, 0.62, 5.42], [[0.09, 0], [0.11, 0.02], [0.13, 0.13], [0.12, 0.13], [0.1, 0.03], [0, 0.02]]); for (const [d, e, c] of [[-0.04, -0.04, ROPE.lightGrey], [0.045, -0.03, ROPE.white], [0, 0.05, ROPE.stone]]) tinted(K, X, c, turned(K, [3.42 + d, 0.65, 5.42 + e], [[0, 0], [0.038, 0], [0.04, 0.14], [0.03, 0.15], [0, 0.145]], 0, 10));
  // locker, the white daggerboard case, and the systems cupboard with its two black-framed sliding doors
  T.unit(W, 6.46, 6.93, SO, null, X.veneer, null); drawerU(H, X, M, W, 6.47, 6.92, SO + 0.07, ceil(6.5) - 0.05, -1); T.lock(W - 0.016, 6.87, 0.95, -1);
  T.boardCase(W - 0.005, SO);
  T.unit(W, 7.75, S.fwd - 0.02, SO, null, M.black, null);
  const dy = [SO + 0.05, 0.82, 1.78], dsl = [[7.76, 8.2, 0.012], [8.17, 8.61, 0.0]];
  for (const [i, [a, b, o]] of dsl.entries()) for (const [c, d] of [[dy[0], dy[1]], [dy[1] + 0.01, dy[2]]]) {
    if (i === 0 && c > 0.5) { // this one is slid back: chargers and inverters on the bulkhead behind
      T.cardU(FIT.sheet, W, a, b, c, d, -1); T.cardU(FIT.inverter, W - 0.003, a + 0.04, a + 0.2, c + 0.42, c + 0.84, -1); T.cardU(FIT.inverter, W - 0.003, a + 0.23, a + 0.39, c + 0.42, c + 0.84, -1); T.cardU(FIT.watermaker, W - 0.003, a + 0.05, a + 0.38, c + 0.06, c + 0.36, -1); continue;
    }
    H.box(W - 0.02 - o, W - 0.004 - o, a + 0.004, b - 0.004, c, d, X.veneer); tube(K, rr(a + 0.008, b - 0.008, c + 0.006, d - 0.006, 0.008, 1).map(([s, y]) => [W - 0.02 - o, y, s]), 0.008, M.black, { closed: true, seg: 4 });
    for (const y of [c + 0.1, d - 0.28]) for (let k = 0; k < 5; k++) H.box(W - 0.0225 - o, W - 0.02 - o, a + 0.08, b - 0.08, y + k * 0.034, y + k * 0.034 + 0.016, M.black);   // two rows of slots
  }
  T.led([[W - 0.02, BH + 0.02], [W - 0.02, 5.7]]); T.led([[W - 0.02, 6.46], [W - 0.02, S.fwd - 0.03]]); T.led([[2.49, BH + 0.01], [2.49, SS[0]]]);
  T.lamp(2.83, 5.7); T.lamp(2.83, 6.7); T.lamp(2.83, 7.9); T.floorHatch(2.62, 3.04, 5.5, 6.2); T.floorHatch(2.62, 3.04, 8.0, 8.5);
  T.cardS(FIT.switch, S.fwd + 0.006, 3.12, 3.2, 1.05, 1.13, -1);

  forwardCabin(K, M, X, T, 1);
}
