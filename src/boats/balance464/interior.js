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
import { cushion, drape, turned } from './soft.js';
import { SO, DOOR, ceil, drawer, stairs, tools } from './rooms.js';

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
  const y = Y.sole, top = Y.counter;
  const cush = (t0, t1, s0, s1, y0, y1, r = 0.05) => K.rbox(t0, t1, s0, s1, y0, y1, X.sofa, r);
  const P = K.side(-1), R = K.side(1);
  const plinth = (pts, yy = y) => K.wall(pts, yy + 0.015, yy + 0.03, 0.01, X.led);
  const front = (pts, faces, y0 = y, y1 = top - 0.035) => pts.slice(0, -1).forEach(([t, s], i) => {
    const [t1, s1] = pts[i + 1]; K.quad([[t, y0, s], [t1, y0, s1], [t1, y1, s1], [t, y1, s]], X.veneer, { face: faces[i] });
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

  // the settee corner and the locker run a little way under the foredeck
  for (const sd of [-1, 1]) K.side(sd).ceil(1.2, 1.8, 8.38, 8.62, 1.945, M.liner);

  // --- port: cold counter (fridge and freezer drawers) against the cockpit bulkhead
  K.prism([[-2.27, A], [-0.68, A], [-0.68, 5.99], [-2.27, 5.99]], top - 0.035, top, M.counter);
  front([[-0.72, A], [-0.72, 5.96], [-2.27, 5.96]], [[1, 0, 0], [0, 0, -1]]);
  for (const t of [-1.68, -1.2]) for (const [a, b] of [[0.1, 0.46], [0.49, 0.85]]) drawer(K, X, M, 5.963, t, t + 0.46, y + a, y + b, -1);
  K.box(-0.717, -0.713, 5.57, 5.576, y + 0.08, top - 0.05, M.black);
  plinth([[-0.715, A], [-0.715, 5.965], [-1.7, 5.965]]);

  // --- starboard: U-shaped galley
  K.prism([[0.33, A], [2.47, A], [2.47, SS[0]], [0.95, SS[0]], [0.95, 6.62], [1.88, 6.62], [1.88, 5.99], [0.33, 5.99]], top - 0.035, top, M.counter);
  const g = [[0.37, A], [0.37, 5.96], [1.91, 5.96], [1.91, 6.65], [0.99, 6.65], [0.99, SS[0] - 0.03], [1.94, SS[0] - 0.03]];
  front(g, [[-1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]]);
  plinth(g.map(([t, s], i) => [t + (i < 2 || i === 4 || i === 5 ? -0.006 : 0), s]));
  R.wallS(SS[0] - 0.002, 1.9, 2.47, y - 0.05, top, 1, M.liner);                        // back of the counter above the stairs
  K.box(0.5, 1.08, 5.955, 5.975, y + 0.14, y + 0.82, M.appliance); K.rod([0.55, y + 0.76, 5.995], [1.03, y + 0.76, 5.995], 0.01, M.steel); // oven
  for (const [a, b] of [[0.1, 0.46], [0.49, 0.85]]) drawer(K, X, M, 5.963, 1.14, 1.82, y + a, y + b, -1);
  for (const [a, b] of [[0.1, 0.33], [0.36, 0.59], [0.62, 0.85]]) drawer(K, X, M, 6.647, 1.06, 1.84, y + a, y + b, 1);
  for (const [a, b] of [[1.06, 1.44], [1.47, 1.86]]) drawer(K, X, M, SS[0] - 0.027, a, b, y + 0.1, y + 0.85, -1);
  K.box(1.92, 2.42, 6.02, 6.6, top, top + 0.006, M.appliance);                         // induction hob
  for (const [t, s] of [[2.05, 6.17], [2.3, 6.17], [2.05, 6.45], [2.3, 6.45]]) K.add(new THREE.TorusGeometry(0.075, 0.003, 4, 28).rotateX(Math.PI / 2).translate(t, top + 0.007, -s), M.steel);
  K.box(1.32, 1.83, 5.5, 5.92, top, top + 0.004, M.steel); K.box(1.35, 1.8, 5.53, 5.89, top + 0.004, top + 0.006, M.alu); // single deep sink
  K.box(0.5, 1.22, 5.36, 5.5, top, top + 0.005, M.appliance);                          // black slatted rack along the back
  for (let i = 0; i < 12; i++) K.box(0.53 + i * 0.057, 0.55 + i * 0.057, 5.38, 5.48, top + 0.005, top + 0.012, M.steel);
  K.pipe([[1.57, top, 5.44], [1.57, top + 0.3, 5.44], [1.57, top + 0.36, 5.52], [1.57, top + 0.31, 5.62], [1.57, top + 0.2, 5.63]], 0.012, M.black);

  // --- nav station at the windscreen: a sloped white console on veneered drawers
  const n0 = 7.96, dk = y + 0.68;
  K.box(0.46, 1.72, n0, 8.57, y, dk, X.veneer);
  for (const [a, b] of [[0.5, 0.88], [0.91, 1.29], [1.32, 1.68]]) for (const [p, q] of [[0.08, 0.36], [0.39, 0.66]]) drawer(K, X, M, n0 - 0.003, a, b, y + p, y + q, 1);
  K.prism([[0.44, n0 - 0.02], [1.74, n0 - 0.02], [1.74, 8.58], [0.44, 8.58]], dk, dk + 0.03, M.counter);
  K.quad([[0.46, dk + 0.03, n0 + 0.04], [1.72, dk + 0.03, n0 + 0.04], [1.72, dk + 0.1, 8.3], [0.46, dk + 0.1, 8.3]], M.counter, { face: [0, 1, 0.2] });
  K.quad([[0.46, dk + 0.1, 8.3], [1.72, dk + 0.1, 8.3], [1.72, Y.ledge + 0.02, 8.5], [0.46, Y.ledge + 0.02, 8.5]], M.appliance, { face: [0, 0.4, 1] });
  K.quad([[0.46, Y.ledge + 0.02, 8.5], [1.72, Y.ledge + 0.02, 8.5], [1.72, Y.ledge, 8.6], [0.46, Y.ledge, 8.6]], M.counter, { face: [0, 1, 0] });
  for (const t of [0.46, 1.72]) K.prism([[t - 0.012, n0 - 0.02], [t + 0.012, n0 - 0.02], [t + 0.012, 8.58], [t - 0.012, 8.58]], dk + 0.03, dk + 0.1, M.counter);
  for (const t of [0.46, 1.72]) K.quad([[t, dk, 8.28], [t, dk, 8.58], [t, Y.ledge, 8.58], [t, Y.ledge, 8.48]], M.liner2);
  for (const [a, b] of [[0.52, 0.94], [1.0, 1.42]]) { const q = (f) => [dk + 0.1 + (Y.ledge + 0.02 - dk - 0.1) * f, 8.295 + 0.2 * f]; const [ya, sa] = q(0.14), [yb, sb] = q(0.88); K.quad([[a, ya, sa], [b, ya, sa], [b, yb, sb], [a, yb, sb]], X.screen, { face: [0, 0.4, 1], screen: a < 0.9 ? 'chart' : 'wind' }); }
  plinth([[0.45, 8.57], [0.45, n0 - 0.005], [1.72, n0 - 0.005]]);
  // tall locker between the console and the windscreen corner, at the head of the owner's stairs
  K.faces(1.74, 2.47, SS[1], 8.4, y - 0.05, Y.ledge - 0.03, X.veneer, ['aft']);
  K.box(2.1, 2.104, SS[1] - 0.004, SS[1], y + 0.04, Y.ledge - 0.08, M.black);

  // --- lounge to port on its low platform, black nosing and a lit veneer riser
  const pf = y + 0.2, s0 = PS[1];
  K.box(-1.78, 0.44, s0, 8.6, y, pf, X.sole, { walk: true });
  front([[-1.7, s0 - 0.003], [0.443, s0 - 0.003], [0.443, 8.57]], [[0, 0, 1], [1, 0, 0]], y, pf);
  K.box(-1.7, 0.452, s0 - 0.012, s0 + 0.03, pf - 0.03, pf + 0.003, M.black); K.box(0.42, 0.452, s0, n0, pf - 0.03, pf + 0.003, M.black);
  plinth([[-1.7, s0 - 0.008], [0.448, s0 - 0.008], [0.448, n0]]);
  const st = pf + 0.42;
  const base = (t0, t1, a, b) => { K.box(t0 + 0.03, t1 - 0.03, a + 0.03, b - 0.03, pf, pf + 0.05, M.gel); cush(t0, t1, a, b, pf + 0.05, pf + 0.28); };
  base(-1.76, -1.06, s0 + 0.04, 8.55); cush(-1.58, -1.04, s0 + 0.2, 7.95, pf + 0.28, st);
  base(-1.76, 0.42, 7.74, 8.55); cush(-1.58, -0.6, 7.72, 8.38, pf + 0.28, st); cush(-0.6, 0.42, 7.72, 8.38, pf + 0.28, st);
  base(-0.23, 0.42, s0 + 0.12, 7.76); cush(-0.24, 0.43, s0 + 0.11, 7.74, pf + 0.28, st);                  // chaise / ottoman
  K.rod([0.02, st - 0.1, s0 + 0.1], [0.16, st - 0.1, s0 + 0.1], 0.012, X.sofa);                       // its pull strap
  cush(-1.78, -1.56, s0 + 0.2, 8.5, pf + 0.28, 1.94, 0.07);                                             // backs
  for (const [a, b] of [[-1.57, -0.6], [-0.59, 0.42]]) cush(a, b, 8.36, 8.57, pf + 0.28, 1.94, 0.07);
  cush(-1.77, -1.04, s0 + 0.03, s0 + 0.2, pf + 0.1, pf + 0.64, 0.07);                                   // arm
  K.wall([[-1.79, s0], [-1.79, 8.59], [0.45, 8.59]], y, Y.ledge - 0.02, 0.012, M.liner);
  K.rbox(-0.98, -0.28, 7.02, 7.62, pf + 0.5, pf + 0.545, X.table, 0.015);                                // table on a black pedestal
  K.rod([-0.63, pf, 7.32], [-0.63, pf + 0.5, 7.32], 0.045, M.black, { seg: 14 }); K.rod([-0.63, pf + 0.1, 7.32], [-0.63, pf + 0.3, 7.32], 0.06, M.black, { seg: 14 });
  K.rod([-0.63, pf, 7.32], [-0.63, pf + 0.02, 7.32], 0.13, M.black, { seg: 22 });

  // cushions, the throw over the ottoman and a bowl on the table, as photographed
  cushion(K, X, CLOTH.navy, [-1.38, st + 0.2, 7.5], 0.5, 0.36, 0.15, 105, 0.35);
  cushion(K, X, CLOTH.wave, [-1.32, st + 0.23, 8.2], 0.44, 0.44, 0.15, 150, 0.35);
  cushion(K, X, CLOTH.knit, [-0.55, st + 0.19, 8.22], 0.5, 0.34, 0.14, 182, 0.35, 0.06);
  cushion(K, X, CLOTH.navy, [-0.02, st + 0.2, 8.2], 0.44, 0.38, 0.15, 190, 0.35);
  cushion(K, X, CLOTH.wave, [0.2, st + 0.23, 8.16], 0.44, 0.44, 0.15, 205, 0.38);
  const over = [[-0.25, -0.3], [-0.245, -0.06], [-0.2, 0.008], [0.1, 0.01], [0.38, 0.008], [0.437, -0.05], [0.444, -0.26], [0.446, -0.42]];
  drape(K, X, CLOTH.throwNavy, over.map(([t, h], i) => [0, 0.16, 0.32, 0.46].map((d) => [t, st + h + (i > 1 && i < 5 ? 0.008 * Math.sin(d * 30 + i) : 0), 7.02 + d + 0.02 * i])));
  turned(K, X, CLOTH.wave, [-0.66, pf + 0.545, 7.36], [[0.05, 0], [0.06, 0.02], [0.13, 0.07], [0.125, 0.07], [0.05, 0.03], [0, 0.03]]);
  for (const [t, s] of [[-0.69, 7.34], [-0.62, 7.38], [-0.66, 7.42], [-0.65, 7.36]]) K.add(new THREE.SphereGeometry(0.034, 10, 8).translate(t, pf + 0.62, -s), X.nosing); // fruit

  for (const [t, s] of [[-1.5, 5.7], [-0.2, 5.7], [1.4, 5.7], [-1.5, 6.6], [1.4, 6.6], [-1.2, 7.7], [0, 7.9], [1.2, 7.7]]) {
    const z = roofLow(t, s); K.box(t - 0.035, t + 0.035, s - 0.035, s + 0.035, z - 0.008, z + 0.004, M.lamp);
  }

  stairs(K, M, X, -1, ...PS, [[TOP[0], TOP[0]], [1.91, 2.03], [2.21, 2.11], [2.31, 2.44], [2.62, 2.62]], 2.47, [top - 0.04, Y.ledge - 0.02]);
  stairs(K, M, X, 1, ...SS, [[TOP[1], TOP[1]], [2.11, 2.02], [2.2, 2.28], [2.49, 2.4], [2.66, 2.66]], 2.47, [Y.sole - 0.04, Y.ledge - 0.02]);
  P.wallU(1.7, PS[0] - 0.001, PS[0], y, top, 1, X.veneer);
}

// ----------------------------------------------------------- forward cabins

/** Forward double cabin: athwartships queen on the bridgedeck, steps on both sides of its foot. */
function forwardCabin(K, M, X, T, sd) {
  const H = T.H, B = Y.bed, s0 = S.fwd + 0.01, s1 = S.bow, b0 = 8.97, b1 = 10.52, owner = sd > 0;
  const door = owner ? [2.5, 3.1, DOOR] : [2.76, 3.24, DOOR], uL = owner ? 3.15 : 3.25; // the port passage is pushed outboard by the shared head
  const inner = (s, y) => tIn(s, y) + 0.045;
  T.floor((s) => inner(s, SO) - 0.01, s0, s1);
  const ss = range(s0, s1, 0.2);
  K.grid(ss.map((s) => Array.from({ length: 6 }, (_, k) => { const y = SO + ((B - SO) * k) / 5; return new THREE.Vector3(sd * inner(s, y), y, -s); })), M.liner, { face: [sd, 0, 0] });
  K.band(ss.map((s) => [sd * 0.45, B, s]), ss.map((s) => [sd * inner(s, B), B, s]), X.sole, { face: [0, 1, 0] });

  // deckhead: raised foredeck inboard, side deck outboard, with the step between them
  const [h0, h1, h2, h3] = CABIN_HATCH, es = uniq([...range(s0, 10.4, 0.3), 10.65, 10.8, s1]);
  H.prism([[0.45, s0], ...es.map((s) => [Dr(s) + 0.005, s]), [0.45, s1]], FC, FC + 0.01, M.liner, { holes: [[[h0, h2], [h1, h2], [h1, h3], [h0, h3]]] });
  H.wallU(h0, h2, h3, FC, Y.fore + 0.015, 1, M.liner); H.wallU(h1, h2, h3, FC, Y.fore + 0.015, -1, M.liner);
  H.wallS(h2, h0, h1, FC, Y.fore + 0.015, 1, M.liner); H.wallS(h3, h0, h1, FC, Y.fore + 0.015, -1, M.liner);
  T.ceil((s) => Dr(s) - 0.02, s0, s1);
  K.band(es.map((s) => [sd * (Dr(s) - 0.02), ceil(s), s]), es.map((s) => [sd * (Dr(s) - 0.02), FC, s]), M.liner, { face: [-sd, 0, 0] });

  // walls: inboard side, aft bulkhead with the door, forward bulkhead with the door to the bow locker
  H.wallU(0.45, s0, s1, B, FC, 1, M.liner);
  const prof = (s, n) => [...Array.from({ length: n + 1 }, (_, k) => SO + ((B - SO) * k) / n).map((y) => [inner(s, y) - 0.02, y]), [0.45, B], [0.45, FC]];
  T.bulk(s0, prof(s0, 5), M.liner2, [door]);
  T.bulk(s1, prof(s1, 5), M.liner2, [[2.52, 2.98, 1.62]]);
  // cubbies beside the bedhead, and the opening portlight above it (it looks into the deck locker between the cabins)
  for (const [a, b] of [[s0 + 0.01, b0 - 0.02], [b1 + 0.02, s1 - 0.01]]) {
    H.box(0.45, 0.72, a, b, B + 0.42, B + 0.62, X.veneer); H.quad([[0.723, B + 0.45, a + 0.02], [0.723, B + 0.45, b - 0.02], [0.723, B + 0.59, b - 0.02], [0.723, B + 0.59, a + 0.02]], M.black, { face: [1, 0, 0] });
  }
  H.box(0.45, 0.462, 9.5, 10.0, B + 0.72, B + 0.92, M.black); H.quad([[0.466, B + 0.745, 9.53], [0.466, B + 0.745, 9.97], [0.466, B + 0.895, 9.97], [0.466, B + 0.895, 9.53]], M.hullGlass, { face: [1, 0, 0] });

  // berth: high on veneered drawers, white waffle cover
  const bed = [[0.48, b0], [1.95, b0], [2.5, b0 + 0.14], [2.5, b1 - 0.14], [1.95, b1], [0.48, b1]];
  const inset = (d) => bed.map(([u, s]) => [u > 0.5 ? u - d : u, s + (s < (b0 + b1) / 2 ? d : -d)]);
  H.prism(inset(0), B + 0.005, B + 0.07, X.veneer);
  H.prism(inset(0.01), B + 0.07, B + 0.2, M.linen); H.prism(inset(-0.004), B + 0.12, B + 0.235, M.linen);
  const cov = [0.95, 1.4, 1.9, 2.3].map((u) => [b0 + 0.16, 9.4, 9.9, b1 - 0.16].map((s) => [sd * u, B + 0.2375, s]));
  drape(K, X, CLOTH.waffle, cov);
  H.prism(inset(0).map(([u, s]) => [u > 2.4 ? u - 0.02 : u, s]).map(([u, s]) => [u, s]), B, B + 0.005, X.veneer);
  H.wallU(2.49, b0 + 0.14, b1 - 0.14, SO, B + 0.02, 1, X.veneer);                                      // drawers at the foot
  for (const y of [SO + 0.36, SO + 0.7]) H.box(2.49, 2.494, b0 + 0.16, b1 - 0.16, y - 0.006, y + 0.006, M.black);
  T.doors(2.49, [(b0 + b1) / 2], SO + 0.06, B, 1);
  T.led([[2.495, b0 + 0.14], [2.495, b1 - 0.14]]);
  for (const [sa, sb, dir] of [[b0, b0 + 0.14, -1], [b1, b1 - 0.14, 1]]) {                             // splayed sides beside the steps, down to the hull side
    const line = Array.from({ length: 29 }, (_, k) => [1.95 + (0.55 * k) / 28, sa + ((sb - sa) * k) / 28]);
    const foot = ([u, s]) => { let y = SO; while (y < B && tIn(s, y) + 0.04 > u) y += 0.01; return y; };
    K.band(line.map((p) => [sd * p[0], foot(p), p[1]]), line.map((p) => [sd * p[0], B + 0.02, p[1]]), X.veneer, { face: [sd * 0.3, 0, -dir] });
  }
  for (const s of [b0 + 0.06, 9.78]) T.pillow(0.56, 0.98, s, s + 0.66, B + 0.23);
  cushion(K, X, CLOTH.striped, [sd * 1.1, B + 0.42, 9.75], 0.62, 0.36, 0.14, sd * 90, 0.55);
  if (owner) { // beige striped throw with a fringe across the foot
    const us = [1.5, 1.85, 2.2, 2.46, 2.508, 2.514, 2.516], hs = [0.242, 0.243, 0.243, 0.242, 0.2, 0.0, -0.2];
    drape(K, X, CLOTH.bedThrow, us.map((u, i) => [9.15, 9.35, 9.55, 9.75, 9.92].map((s) => [sd * u, B + hs[i], s])));
    drape(K, X, CLOTH.fringe, range(9.15, 9.92, 0.035).map((s, i) => [[sd * 2.517, B - 0.2, s], [sd * 2.52, B - (i % 2 ? 0.28 : 0.22), s]]));
  } else {
    drape(K, X, CLOTH.paleBlue, [1.75, 2.1, 2.46, 2.508, 2.514].map((u, i) => [9.2, 9.75, 10.3].map((s) => [sd * u, B + [0.242, 0.243, 0.242, 0.18, -0.05][i], s])));
  }

  // steps up to the berth deck, either side
  const step = (a, b, us) => { // set out to clear the hull side, which flares outboard towards the bow
    const r = (B - SO) / 4;
    for (let k = 0; k < 4; k++) { const yT = SO + r * (k + 1); H.wallU(us[k], a, b, yT - r, yT, 1, X.veneer); if (k < 3) H.floor(us[k + 1], us[k], a, b, yT, X.sole); }
  };
  step(s0 + 0.005, b0 + 0.1, [2.46, 2.3, 2.15, 2.01]); step(b1 - 0.1, s1 - 0.005, [2.52, 2.4, 2.3, 2.2]);
  H.floor(0.75, 2.01, s0, b0, B + 0.002, X.sole); H.floor(1.8, 2.01, b0, b0 + 0.1, B + 0.002, X.sole);
  H.floor(0.75, 2.2, b1, s1, B + 0.002, X.sole); H.floor(1.8, 2.2, b1 - 0.1, b1, B + 0.002, X.sole);

  // outboard: tall veneered locker aft, then a low white-topped locker under the window
  T.unit(uL, s0 + 0.02, 9.3, SO, null, X.veneer, null); T.doors(uL, [8.98], SO + 0.08, 1.75);
  T.unit(3.08, 9.3, s1 - 0.01, SO, 0.78, X.veneer, M.counter); T.doors(3.08, [9.8, 10.3], SO + 0.08, 0.72);
  T.led([[uL - 0.005, s0 + 0.04], [uL - 0.005, 9.29], [3.075, 9.3], [3.075, s1]]);
  T.lamp(2.8, 9.2); T.lamp(2.8, 10.3); T.lamp(1.0, 9.2, FC); T.lamp(1.0, 10.3, FC);

  // --- bow locker: plain white, with steps up to its deck hatch
  const l0 = S.front + 0.02, l1 = S.locker, ls = range(l0, l1, 0.25), top = (s) => sheer(s) - 0.05;
  K.grid(ls.map((s) => Array.from({ length: 7 }, (_, k) => { const y = -0.25 + ((top(s) + 0.25) * k) / 6; return new THREE.Vector3(sd * (tIn(s, y) + 0.04), y, -s); })), M.liner, { face: [sd, 0, 0] });
  K.band(ls.map((s) => [sd * (tIn(s, SO) + 0.03), SO, s]), ls.map((s) => [sd * (tLin(s, SO) + 0.01), SO, s]), M.nonskid, { walk: true, face: [0, 1, 0] });
  K.band(ls.map((s) => [sd * (tIn(s, 1.8) + 0.02), top(s) - 0.01, s]), ls.map((s) => [sd * (tLin(s, 1.8) + 0.03), top(s) - 0.01, s]), M.liner, { face: [0, -1, 0] });
  H.floor(tIn(s1, SO) + 0.03, tLin(s1, SO) + 0.02, s1 - 0.005, s1 + 0.005, SO, M.liner, { walk: false });
  for (const [s, dir] of [[l0, 1], [l1 - 0.01, -1]]) {
    const ys = Array.from({ length: 7 }, (_, k) => SO + ((top(s) - SO) * k) / 6);
    H.sheet(s, [...ys.map((y) => [tIn(s, y) + 0.02, y]), ...ys.slice().reverse().map((y) => [tLin(s, y) + 0.02, y])], M.liner2,
      dir > 0 ? { holes: [[[2.52, SO + 0.01], [2.98, SO + 0.01], [2.98, 1.62], [2.52, 1.62]]] } : {});
  }
  H.box(2.52, 2.98, s1, l0, SO - 0.02, SO + 0.002, X.veneer, { walk: true });                           // sill and sides of the doorway
  H.wallU(2.52, s1, l0, SO, 1.62, 1, M.liner); H.wallU(2.98, s1, l0, SO, 1.62, -1, M.liner); H.ceil(2.52, 2.98, s1, l0, 1.62, M.liner);
  for (const [s, h] of [[11.62, 0.2], [11.86, 0.53], [12.1, 0.86]]) H.box(tIn(s + 0.2, 0.3) + 0.05, tLin(s + 0.2, 0.3), s, s + 0.245, h - 0.03, h, M.gel2, { walk: true });
  const [c0, c1, c2, c3] = BOW_HATCH, yc = top(11.35) - 0.018;                                            // hatch, closed
  H.ceil(c0, c1, c2, c3, yc, M.darkGlass); K.pipe([[c0, c2], [c1, c2], [c1, c3], [c0, c3], [c0, c2]].map(([u, s]) => [sd * u, yc, s]), 0.015, M.black, { seg: 6 });
  T.lamp(2.78, 11.9, top(11.9) - 0.01);
}

// -------------------------------------------------------------- port: guests

function portHull(K, M, X) {
  const T = tools(K, M, X, -1), H = T.H, B = Y.bedAft, W = 3.15; // W: passage side of the outboard joinery
  const a0 = S.aft + 0.03, cIn = COAM - 0.05;                    // deckhead below the daybed

  // --- aft cabin: office with a bunk across the stern, s 3.15..5.17 (the bunk converts to a double)
  const step = (s) => Dr(s) - 0.02, cs = range(a0, BH, 0.3);
  H.ceil(1.95, 2.95, a0, BH, cIn, M.liner);
  T.ceil(step, a0, BH);
  K.band(cs.map((s) => [-step(s), ceil(s), s]), cs.map((s) => [-step(s), cIn + 0.02, s]), M.liner, { face: [1, 0, 0] });
  T.skin(a0, BH, 2.06, cIn + 0.01, X.veneer);
  const prof = (s, top) => T.edge(s, 2.06, top);
  T.bulk(a0, prof(a0, cIn + 0.005), M.liner2, [[AFT_WIN[0], AFT_WIN[1], AFT_WIN[3], AFT_WIN[2]]], false); T.reveal(S.aft, a0, AFT_WIN);
  T.floor(2.06, 4.05, 5.2);
  const bs = range(a0, 4.1, 0.2);                                                                         // bunk
  K.band(bs.map((s) => [-2.04, B, s]), bs.map((s) => [-(tLin(s, B) + 0.02), B, s]), X.veneer, { face: [0, 1, 0] });
  H.sheet(4.1, [[2.1, SO], [2.04, 0.2], [2.04, B], [tLin(4.1, B) + 0.01, B], [tLin(4.1, 0.1) + 0.01, 0.1], [tLin(4.1, SO) + 0.01, SO]], X.veneer2);
  for (let i = 0; i < 6; i++) H.box(2.55, 2.85, 4.1, 4.104, 0.08 + i * 0.03, 0.09 + i * 0.03, M.black);
  H.rbox(2.08, 3.5, a0 + 0.02, 4.08, B, B + 0.16, M.linen, 0.04);
  for (const [a, b] of [[2.12, 2.72], [2.8, 3.4]]) T.pillow(a, b, a0 + 0.03, 3.32, B + 0.15, 0.36);
  H.box(2.3, 3.3, a0 + 0.005, a0 + 0.05, 1.55, 1.59, M.linen);                                             // blind, rolled up
  cushion(K, X, CLOTH.navy, [-2.75, B + 0.38, 3.48], 0.42, 0.42, 0.14, 0, 0.35);
  T.led([[2.1, 4.11], [3.2, 4.11]]);
  // desk inboard, with overhead lockers and a louvred door
  H.box(2.04, 2.46, 4.1, 5.17, 0.56, 0.6, X.veneer); H.wallU(2.46, 4.1, 5.17, 0.48, 0.56, 1, X.veneer);
  H.box(2.3, 2.52, 4.55, 4.87, 0.6, 0.612, M.alu); H.quad([[2.3, 0.612, 4.55], [2.3, 0.612, 4.87], [2.2, 0.83, 4.87], [2.2, 0.83, 4.55]], X.screen, { face: [1, 0.3, 0], screen: 'data' }); H.quad([[2.297, 0.612, 4.55], [2.297, 0.612, 4.87], [2.197, 0.83, 4.87], [2.197, 0.83, 4.55]], M.alu, { face: [-1, 0, 0] }); // laptop
  for (const [a, b] of [[2.04, 2.36]]) { H.wallU(b, a0, 5.17, 1.14, cIn + 0.005, 1, X.veneer); H.ceil(a, b, a0, 5.17, 1.14, X.veneer); }
  H.box(2.355, 2.372, a0, 5.17, 1.125, 1.145, M.black);
  T.doors(2.36, [3.65, 4.15, 4.65], 1.16, cIn - 0.01, 1); T.louvre(2.36, 4.72, 5.1, 1.24, 1.6, 1);
  // bench and shelf along the topsides
  T.unit(3.2, 4.1, 5.17, SO, 0.3, X.veneer, X.veneer); T.unit(3.42, 4.1, 5.17, 0.3, 0.76, X.veneer, X.veneer);
  T.led([[3.195, 4.11], [3.195, 5.17]]);
  T.bulk(BH, prof(BH, cIn + 0.005), M.liner2, [[2.48, 3.1, DOOR]]);
  T.lamp(2.6, 3.7, cIn); T.lamp(2.6, 4.7, cIn);

  // --- passage, s 5.19..8.64
  T.floor(2.1, BH - 0.02, S.fwd + 0.02);
  T.ceil(2.22, BH, S.fwd);
  T.skin(BH, PS[0], 2.3, (s) => ceil(s) + 0.005, X.veneer); T.doors(2.3, [5.58], 0.5, 1.72, 1);             // pantry at the foot of the stairs
  H.rod([2.31, 0.95, 5.53], [2.31, 1.15, 5.53], 0.008, M.black);
  T.unit(3.25, BH + 0.02, 6.1, SO, 0.78, X.veneer, M.counter, M.liner2); T.doors(3.25, [5.65], SO + 0.08, 0.72);
  T.unit(3.25, 6.1, S.board0, SO, null, X.veneer, null); T.doors(3.25, [6.53], SO + 0.08, 1.75);
  T.wall(W, S.board0, S.board1, SO, null, -1, X.veneer); T.doors(W, [7.33], SO + 0.08, 1.75);              // daggerboard case
  for (const s of S.board0 < S.board1 ? [S.board0, S.board1] : []) H.sheet(s, [[W, SO], [W, ceil(s)], [tLin(s, 1.7) + 0.03, ceil(s)], [tLin(s, 0.9) + 0.02, 0.9], [tLin(s, SO) + 0.02, SO]], X.veneer2);
  T.unit(3.22, S.board1, S.fwd - 0.02, SO, 0.78, X.veneer, M.counter, M.liner2); T.doors(3.22, [8.15], SO + 0.08, 0.72);
  T.led([[3.245, BH + 0.02], [3.245, 6.95]]); T.led([[3.145, 6.99], [3.145, 7.69]]); T.led([[3.215, 7.71], [3.215, 8.6]]);
  T.lamp(2.85, 5.6); T.lamp(2.95, 6.6); T.lamp(2.95, 7.8);

  // --- shared head inboard, s 6.72..8.62: WC, basin, then the shower with its seat
  const h0 = PS[1] + 0.03, h1 = S.fwd - 0.02, scr = 7.86, ch = 1.84, uP = 2.72;
  T.partition(uP, h0, h1, M.wet, X.veneer, [7.22, 7.8]);
  T.skin(h0, h1, 1.83, ch + 0.005, M.wet);
  const [w0, w1, w2, w3] = HEAD_HATCH;
  H.prism([[1.83, h0], [uP, h0], [uP, h1], [1.83, h1]], ch, ch + 0.01, M.liner, { holes: [[[w0, w2], [w1, w2], [w1, w3], [w0, w3]]] });
  for (const [u, d] of [[w0, 1], [w1, -1]]) H.wallU(u, w2, w3, ch, Y.fore + 0.015, d, M.liner);
  for (const [s, d] of [[w2, 1], [w3, -1]]) H.wallS(s, w0, w1, ch, Y.fore + 0.015, d, M.liner);
  for (const s of [h0, h1]) H.sheet(s, [...T.edge(s, 1.83, ch + 0.01), [uP, ch + 0.01], [uP, SO]], M.liner2);
  H.floor(2.12, uP - 0.015, h0, h1, SO + 0.006, M.wet);
  H.rbox(2.0, 2.4, h0 + 0.14, h0 + 0.6, 0.02, SO + 0.44, M.ceramic, 0.09); H.rbox(1.98, 2.42, h0 + 0.01, h0 + 0.17, SO + 0.12, SO + 0.5, M.ceramic, 0.04); H.rbox(2.08, 2.34, h0 + 0.1, h0 + 0.5, SO, SO + 0.2, M.ceramic, 0.05);
  H.box(1.83, 2.18, 7.34, scr - 0.04, 0.12, 0.7, X.veneer); H.box(1.83, 2.2, 7.32, scr - 0.02, 0.7, 0.735, M.counter);
  T.basin(1.94, 2.16, 7.38, 7.76, 0.735, false);
  H.box(1.84, 1.93, 7.34, scr - 0.04, 1.08, 1.7, X.mirror); H.box(1.83, 1.925, 7.335, scr - 0.035, 1.075, 1.7, X.veneer);
  H.sheet(scr, [[1.9, 0.2], [1.9, 1.72], [2.2, 1.72], [2.2, SO + 0.02], [2.1, SO + 0.02]], M.showerGlass); H.rod([1.84, 1.72, scr], [2.22, 1.72, scr], 0.01, M.black); // fixed screen; the rest is open
  H.box(1.83, 2.16, 8.28, h1, 0.0, 0.3, M.wet);                                                             // seat
  T.showerHead(1.88, 8.05, SO, ch);
  T.lamp(2.3, 7.05, ch); T.lamp(2.05, 8.1, ch);

  forwardCabin(K, M, X, T, -1);
}

// ---------------------------------------------------------- starboard: owner

function stbdHull(K, M, X) {
  const T = tools(K, M, X, 1), H = T.H, pan = Y.pan, W = 3.2;
  const b0 = S.shower, sc = S.head, cIn = COAM - 0.05, hIn = 1.75; // deckhead: under the coaming aft, under the helm well forward

  // --- bathroom aft: walk-in shower with its pan recessed, then WC and vanity
  const ust = (s) => Dr(s) - 0.02, cs = range(b0, BH, 0.3);
  H.ceil(2.2, 2.95, b0, BH, hIn - 0.01, M.liner);
  T.ceil(ust, b0, BH);
  K.band(cs.map((s) => [ust(s), ceil(s), s]), cs.map((s) => [ust(s), Math.max(hIn, ceil(s)), s]), M.liner2);
  T.floor(2.18, b0, sc, M.wet, pan); H.wallS(sc, 2.1, 3.42, pan, SO, -1, M.wet);
  T.floor(2.1, sc, BH + 0.02);
  T.skin(b0, sc, 2.24, hIn, M.wet, pan); T.skin(sc, BH, 2.24, hIn, X.veneer);
  const prof = (s, top, y0) => T.edge(s, 2.24, top, y0);
  T.bulk(b0, prof(b0, hIn, pan), M.liner2, [[AFT_WIN[0], AFT_WIN[1], AFT_WIN[3], AFT_WIN[2]]], false); T.reveal(S.aft, b0, AFT_WIN);
  T.unit(3.2, b0 + 0.01, b0 + 0.36, pan, 0.28, M.wet, M.wet, M.liner2);                                     // corner seat
  T.bulk(sc, [[2.26, SO], [2.26, 1.68]], M.showerGlass, [[2.5, 3.05, 1.66]], false);
  H.rod([2.26, 1.68, sc], [3.7, 1.68, sc], 0.011, M.black); H.rod([3.0, 0.8, sc - 0.03], [3.0, 1.0, sc - 0.03], 0.01, M.black);
  T.showerHead(2.27, 3.95, pan, hIn);
  H.rbox(2.36, 2.76, 4.58, 4.94, SO, SO + 0.43, M.ceramic, 0.09); H.rbox(2.25, 2.42, 4.54, 4.98, SO + 0.04, SO + 0.48, M.ceramic, 0.04);
  T.unit(W, sc + 0.05, BH - 0.02, SO, 0.75, X.veneer, M.counter); T.doors(W, [4.77], SO + 0.08, 0.7);
  T.basin(3.27, 3.52, 4.55, 4.98, 0.75);
  T.unit(3.58, sc + 0.05, BH - 0.02, 1.06, null, X.mirror, null); H.ceil(3.58, 3.85, sc + 0.05, BH - 0.02, 1.06, X.veneer); T.doors(3.58, [4.77], 1.07, 1.68);
  T.led([[W - 0.005, sc + 0.06], [W - 0.005, BH - 0.03]]);
  T.bulk(BH, prof(BH, ceil(BH)), M.liner2, [[2.48, 3.08, DOOR]]);
  T.lamp(2.7, 3.95, hIn - 0.01); T.lamp(2.7, 4.8, hIn - 0.01);

  // --- dressing passage, s 5.19..8.64
  T.floor(2.1, BH, S.fwd + 0.02);
  T.ceil(2.4, BH, S.fwd);
  T.skin(BH, SS[0], 2.47, (s) => ceil(s) + 0.005, X.veneer); T.skin(SS[1], S.fwd, 2.47, (s) => ceil(s) + 0.005, X.veneer);
  T.doors(2.47, [5.85, 6.55], SO + 0.08, 1.75, 1);                                                            // washer-dryer and switchboard behind
  for (const s of [5.79, 6.49]) H.rod([2.48, 0.85, s], [2.48, 1.05, s], 0.008, M.black);
  // desk: drawers aft, kneehole with a stool, white top; tall locker and daggerboard case forward of it
  T.unit(W, BH + 0.02, 5.7, SO, 0.62, X.veneer, M.counter, M.liner2);
  for (const y of [0.12, 0.37]) H.box(W - 0.004, W - 0.001, BH + 0.04, 5.68, y - 0.008, y + 0.008, M.black);
  const ds = range(5.7, 6.46, 0.2);
  K.band(ds.map((s) => [W - 0.02, 0.62, s]), ds.map((s) => [tLin(s, 0.62) + 0.02, 0.62, s]), M.counter, { face: [0, 1, 0] });
  H.box(W - 0.02, 3.5, 5.7, 6.46, 0.49, 0.616, X.veneer);
  H.rbox(3.25, 3.46, 5.86, 6.3, SO, 0.3, M.gel, 0.05); H.rbox(3.24, 3.47, 5.85, 6.31, 0.29, 0.37, X.sofa, 0.03);
  T.unit(W, 6.46, S.board0, SO, null, X.veneer, null); T.doors(W, [6.72], SO + 0.08, 1.75);
  T.wall(W, S.board0, S.board1, SO, null, -1, X.veneer);
  T.unit(W, S.board1, S.fwd - 0.02, SO, null, X.veneer, null); T.doors(W, [8.16], SO + 0.04, 1.78);            // systems cupboard, sliding door
  for (const [a, b] of [[7.85, 8.1], [8.25, 8.5]]) T.louvre(W, a, b, 1.35, 1.62, -1);
  T.led([[W - 0.005, BH + 0.02], [W - 0.005, 5.7]]); T.led([[W - 0.005, 6.46], [W - 0.005, S.fwd - 0.03]]); T.led([[2.475, BH + 0.01], [2.475, SS[0]]]);
  T.lamp(2.83, 5.7); T.lamp(2.83, 6.7); T.lamp(2.83, 7.9);

  forwardCabin(K, M, X, T, 1);
}
