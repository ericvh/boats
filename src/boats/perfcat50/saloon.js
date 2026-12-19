// Saloon, galley, lounge and nav station. Positions from the general arrangement; fittings from the
// designer's gallery (nos. 12, 21 to 25, 38) and the nav-desk and helm-dash photos of the BoatMart review.

import * as THREE from 'three';
import { Y, roofTop, roofLow } from './lines.js';
import { BH, ROOF_HATCH } from './exterior.js';
import { CLOTH } from './mats.js';
import { cushion, drape, turned } from './soft.js';
import { V, cbox, beam, lathe, tube, round, rect, slab, paint, decal, downlight, pad, fan } from './parts.js';

const A = BH + 0.04;

/** Cabinet front let into a face at constant s: dark reveal, wider along the top where the fingers go, and a walnut panel. dir = +1 faces aft, -1 forward. */
export function drawer(K, X, M, at, a, b, y0, y1, dir) {
  const f = dir > 0 ? [0, 0, 1] : [0, 0, -1], d = dir > 0 ? -1 : 1;
  const q = (m, at2, i, top) => K.quad([[a + i, y0 + i, at2], [b - i, y0 + i, at2], [b - i, y1 - top, at2], [a + i, y1 - top, at2]], m, { face: f });
  q(M.black, at + d * 0.003, 0, 0); q(X.walnut, at + d * 0.009, 0.005, 0.02);
}

export function saloon(K, M, X) {
  K.prism([[-1.77, BH], [1.85, BH], [1.85, 8.5], [-1.77, 8.5]], Y.sole - 0.05, Y.sole, X.weave, { walk: true });
  shell(K, M, X);
  coldCounter(K, M, X);
  galley(K, M, X);
  nav(K, M, X);
  lounge(K, M, X);
}

const plinth = (K, X, pts) => K.wall(pts, Y.sole + 0.02, Y.sole + 0.035, 0.01, X.led);

function shell(K, M, X) {
  const P = K.side(-1), S = K.side(1);
  // dash and side ledges inside the windows (they run over the hull passages)
  const dash = [[-2.27, 6.92], [-2.27, 8.15], [-2.1, 8.38], [-1.9, 8.52], [0.15, 8.52], [0.15, 8.46], [1.86, 8.46], [1.86, 8.03], [2.45, 8.03],
    [2.45, A], [2.85, A], [2.87, 7.3], [2.18, 8.53], [0.97, 9.03], [-0.97, 9.03], [-2.18, 8.53], [-2.87, 7.3], [-2.85, A], [-2.35, A], [-2.35, 6.92]];
  K.prism(dash, Y.ledge - 0.03, Y.ledge, M.liner);
  P.wallU(2.35, A, 6.92, 1.78, Y.ledge - 0.03, -1, M.liner); S.wallU(2.45, A, 8.03, 1.78, Y.ledge - 0.03, -1, M.liner);
  for (const [a, b] of [[[-2.355, A], [-2.355, 6.9]], [[2.445, A], [2.445, 8.02]], [[0.17, 8.455], [1.85, 8.455]]]) K.rod([a[0], Y.ledge - 0.015, a[1]], [b[0], Y.ledge - 0.015, b[1]], 0.0155, M.gel, { seg: 8 });   // rounded nosing

  // ceiling: raised frame round the hatch with its latches, round lights, rolled blinds at the window heads
  const R = ROOF_HATCH, sm = (R.s0 + R.s1) / 2, ym = roofLow(0.65, sm), slope = Math.atan2(roofTop(0.65, R.s0) - roofTop(0.65, R.s1), R.s1 - R.s0);
  const tilt = (g) => g.translate(0, -ym, sm).rotateX(-slope).translate(0, ym, -sm), ring = (d, r) => round(rect(R.t0 - d, R.t1 + d, R.s0 - d, R.s1 + d), r, 4);
  tilt(slab(K, 'ts', ring(0.1, 0.12), ym - 0.022, ym + 0.01, M.gel, { holes: [ring(-0.012, 0.06)], bevel: 0.01 }));
  for (const t of [-0.38, 0.38]) { tilt(cbox(K, t - 0.03, t + 0.03, R.s1 - 0.13, R.s1 - 0.05, ym + 0.055, ym + 0.085, M.black, 0.01)); tilt(K.rod([t, ym + 0.05, R.s1 - 0.1], [t, ym + 0.05, R.s1 - 0.19], 0.009, M.black, { seg: 6 })); }
  for (const [t, s] of [[-1.6, 6.0], [-0.1, 6.0], [1.5, 6.0], [-1.6, 6.8], [1.5, 6.8], [-1.3, 8.0], [0, 8.1], [1.2, 8.0]]) downlight(K, M, t, s, roofLow(t, s), 0.038);
  const head = [[2.62, 5.7], [2.58, 6.76], [1.98, 7.9], [0.9, 8.34]];
  for (const sd of [-1, 1]) head.slice(0, -1).forEach(([t, s], i) => { const [u, v] = head[i + 1], f = (k) => [sd * (t + (u - t) * k), Y.winTop + 0.035, s + (v - s) * k]; K.rod(f(0.07), f(0.93), 0.021, M.gel, { seg: 8 }); });
  K.rod([-0.82, Y.winTop + 0.035, 8.34], [0.82, Y.winTop + 0.035, 8.34], 0.021, M.gel, { seg: 8 });
  lathe(K, [2.35, roofLow(2.35, 5.75), 5.75], [[0.05, 0], [0.046, 0.028], [0.03, 0.034], [0, 0.034]], M.gel, 12, [0, -1, 0]);   // smoke alarm
}

// cold counter with the fridge drawers, to port against the cockpit bulkhead
function coldCounter(K, M, X) {
  const y = Y.sole, top = Y.counter;
  slab(K, 'ts', [[-2.35, A], [-0.6, A], [-0.6, 6.2], [-0.62, 6.22], [-2.35, 6.22]], top - 0.04, top, M.counter, { bevel: 0.006, steps: 1 });
  K.quad([[-0.64, y + 0.07, A], [-0.64, y + 0.07, 6.19], [-0.64, top - 0.04, 6.19], [-0.64, top - 0.04, A]], X.walnut, { face: [1, 0, 0] });
  K.quad([[-1.77, y + 0.07, 6.19], [-0.64, y + 0.07, 6.19], [-0.64, top - 0.04, 6.19], [-1.77, top - 0.04, 6.19]], X.walnut, { face: [0, 0, -1] });
  K.quad([[-0.66, y, A], [-0.66, y, 6.17], [-0.66, y + 0.07, 6.17], [-0.66, y + 0.07, A]], M.gel, { face: [1, 0, 0] }); K.quad([[-1.77, y, 6.17], [-0.66, y, 6.17], [-0.66, y + 0.07, 6.17], [-1.77, y + 0.07, 6.17]], M.gel, { face: [0, 0, -1] });   // white toe kick
  for (const t of [-1.72, -1.17]) for (const [a, b] of [[0.1, 0.46], [0.49, 0.84]]) {
    drawer(K, X, M, 6.193, t, t + 0.52, y + a, y + b, -1);
    cbox(K, t + 0.225, t + 0.295, 6.198, 6.209, y + b - 0.105, y + b - 0.05, M.steel, 0.008); cbox(K, t + 0.24, t + 0.28, 6.205, 6.211, y + b - 0.095, y + b - 0.062, M.black, 0.004);   // square flush latches
  }
  plinth(K, X, [[-0.64, A], [-0.64, 6.19], [-1.77, 6.19]]);
  for (const s of [5.56, 5.74]) decal(K, X, 'socket', [-0.6385, y + 0.7, s], [-0.6385, y + 0.7, s + 0.135], [-0.6385, y + 0.785, s + 0.135], [-0.6385, y + 0.785, s]);
  paint(lathe(K, [-1.3, top, 5.8], [[0.05, 0], [0.12, 0.03], [0.17, 0.075], [0.163, 0.077], [0.11, 0.035], [0, 0.015]], X.deco, 20), 'rust');
  turned(K, X, CLOTH.basket, [-2.55, Y.ledge, 5.95], [[0.05, 0], [0.075, 0.03], [0.08, 0.07], [0.074, 0.07], [0.05, 0.02], [0, 0.012]]);
}

// U-shaped galley to starboard
function galley(K, M, X) {
  const y = Y.sole, top = Y.counter, sink = [1.47, 1.89, 5.74, 6.12], trough = [0.93, 1.38, 5.76, 6.1];
  slab(K, 'ts', [[0.4, A], [2.45, A], [2.45, 7.38], [0.76, 7.38], [0.74, 7.36], [0.74, 6.86], [0.76, 6.84], [1.88, 6.84], [1.88, 6.22], [0.42, 6.22], [0.4, 6.2]], top - 0.04, top, M.counter,
    { holes: [round(rect(...sink), 0.04), round(rect(...trough), 0.03)], bevel: 0.006, steps: 1 });
  const g = [[0.44, A], [0.44, 6.19], [1.91, 6.19], [1.91, 6.87], [0.78, 6.87], [0.78, 7.35], [1.85, 7.35]];
  const face = [[-1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]];
  g.slice(0, -1).forEach(([t, s], i) => {
    const [t1, s1] = g[i + 1], n = face[i], k = 0.02, o = [t - n[0] * k, s + n[2] * k], p = [t1 - n[0] * k, s1 + n[2] * k];
    if (i !== 2) K.quad([[t, y + 0.07, s], [t1, y + 0.07, s1], [t1, top - 0.04, s1], [t, top - 0.04, s]], X.walnut, { face: n });
    K.quad([[o[0], y, o[1]], [p[0], y, p[1]], [p[0], y + 0.072, p[1]], [o[0], y + 0.072, o[1]]], M.gel, { face: n });   // white toe kick
  });
  plinth(K, X, g);
  // bowls under the worktop: one deep, one narrow with the rack and the black knife block in it
  const bowl = ([t0, t1, s0, s1], d, mat) => { const b = top - d, h = top - 0.034; K.quad([[t0, b, s0], [t1, b, s0], [t1, b, s1], [t0, b, s1]], mat, { face: [0, 1, 0] }); for (const [a, c, f] of [[[t0, s0], [t1, s0], [0, 0, -1]], [[t0, s1], [t1, s1], [0, 0, 1]], [[t0, s0], [t0, s1], [1, 0, 0]], [[t1, s0], [t1, s1], [-1, 0, 0]]]) K.quad([[a[0], b, a[1]], [c[0], b, c[1]], [c[0], h, c[1]], [a[0], h, a[1]]], mat, { face: f }); };
  bowl(sink, 0.2, M.steel); bowl(trough, 0.13, M.steel); lathe(K, [1.68, top - 0.199, 5.93], [[0.045, 0], [0.04, 0.004], [0.02, 0.001], [0, 0.001]], M.black, 12);
  for (let i = 0; i < 6; i++) K.rod([0.95 + i * 0.045, top - 0.012, 5.765], [0.95 + i * 0.045, top - 0.012, 6.095], 0.004, M.gel, { seg: 5 });
  for (const s of [5.78, 6.08]) K.rod([0.935, top - 0.017, s], [1.19, top - 0.017, s], 0.005, M.gel, { seg: 5 });
  cbox(K, 1.22, 1.37, 5.77, 6.09, top - 0.1, top - 0.015, M.black, 0.008); for (let i = 0; i < 4; i++) paint(cbox(K, 1.245 + i * 0.03, 1.257 + i * 0.03, 5.82 + (i % 2) * 0.03, 5.92, top - 0.016, top + 0.03, X.deco, 0.004), i % 2 ? 'dark' : 'steel');
  // tall black tap with its sprung hose, small steel tap beside it
  tube(K, [[1.68, top, 5.67], [1.68, top + 0.36, 5.67], [1.68, top + 0.45, 5.72], [1.68, top + 0.42, 5.82], [1.68, top + 0.26, 5.85]], 0.013, M.black, { n: 18, seg: 8 });
  for (let k = 0; k < 9; k++) K.add(new THREE.TorusGeometry(0.0175, 0.0035, 4, 10).rotateX(Math.PI / 2).translate(1.68, top + 0.15 + k * 0.022, -5.67), M.black);
  lathe(K, [1.68, top, 5.67], [[0.027, 0], [0.025, 0.05], [0.015, 0.055]], M.black, 12); K.rod([1.68, top + 0.035, 5.67], [1.76, top + 0.06, 5.67], 0.006, M.black, { seg: 6 }); K.rod([1.68, top + 0.27, 5.85], [1.68, top + 0.2, 5.855], 0.019, M.black, { seg: 8 }); K.rod([1.68, top + 0.28, 5.67], [1.68, top + 0.28, 5.85], 0.005, M.black, { seg: 5 });
  tube(K, [[1.86, top, 5.67], [1.86, top + 0.12, 5.67], [1.85, top + 0.15, 5.71], [1.84, top + 0.13, 5.77]], 0.009, M.steel, { n: 8 }); lathe(K, [1.86, top, 5.67], [[0.02, 0], [0.018, 0.03], [0.01, 0.034]], M.steel, 10);
  for (const [t, c] of [[2.05, 'white'], [2.13, 'bottle']]) { paint(lathe(K, [t, top, 5.6], [[0.03, 0], [0.031, 0.1], [0.012, 0.125], [0.012, 0.14], [0, 0.14]], X.deco, 10), c); K.rod([t, top + 0.14, 5.6], [t, top + 0.165, 5.6], 0.004, M.black, { seg: 5 }); K.rod([t, top + 0.165, 5.59], [t, top + 0.163, 5.635], 0.006, M.black, { seg: 5 }); }

  // oven let into the after counter, with its bar handle, window and control strip
  cbox(K, 0.5, 1.08, 6.15, 6.212, y + 0.2, y + 0.8, M.appliance, 0.006); K.quad([[0.56, y + 0.27, 6.2135], [1.02, y + 0.27, 6.2135], [1.02, y + 0.62, 6.2135], [0.56, y + 0.62, 6.2135]], M.darkGlass, { face: [0, 0, -1] });
  K.rod([0.54, y + 0.67, 6.245], [1.04, y + 0.67, 6.245], 0.009, M.steel, { seg: 8 }); for (const t of [0.57, 1.01]) K.rod([t, y + 0.67, 6.21], [t, y + 0.67, 6.245], 0.007, M.steel, { seg: 6 });
  for (const t of [0.6, 0.98]) lathe(K, [t, y + 0.75, 6.212], [[0.018, 0], [0.016, 0.018], [0, 0.02]], M.steel, 10, [0, 0, 1]); K.quad([[0.72, y + 0.73, 6.2135], [0.86, y + 0.73, 6.2135], [0.86, y + 0.772, 6.2135], [0.72, y + 0.772, 6.2135]], X.screen, { face: [0, 0, -1] });
  drawer(K, X, M, 6.193, 0.5, 1.08, y + 0.08, y + 0.185, -1);
  for (const [a, b] of [[0.1, 0.46], [0.49, 0.84]]) drawer(K, X, M, 6.193, 1.14, 1.82, y + a, y + b, -1);
  for (const [a, b] of [[0.1, 0.33], [0.36, 0.59], [0.62, 0.84]]) drawer(K, X, M, 6.867, 0.86, 1.82, y + a, y + b, 1);

  // open rack for glasses and bowls at the end of the U: walnut frame, three shelves, steel fiddle rails
  const r0 = 6.29, r1 = 6.77, b0 = y + 0.16, b1 = y + 0.76, bk = 2.12;
  slab(K, 'sy', rect(6.19, 6.87, y + 0.07, top - 0.04), 1.91, 1.93, X.walnut, { holes: [rect(r0, r1, b0, b1)] }); slab(K, 'sy', rect(r0 - 0.03, r1 + 0.03, b0 - 0.03, b1 + 0.03), 1.9, 1.912, X.walnut, { holes: [rect(r0, r1, b0, b1)], bevel: 0.004, steps: 1 });
  K.quad([[bk, b0, r0], [bk, b0, r1], [bk, b1, r1], [bk, b1, r0]], X.walnut, { face: [-1, 0, 0] });
  for (const [s, f] of [[r0, -1], [r1, 1]]) K.quad([[1.91, b0, s], [bk, b0, s], [bk, b1, s], [1.91, b1, s]], X.walnut, { face: [0, 0, f] });
  for (const h of [b0, b0 + 0.2, b0 + 0.4]) { K.box(1.915, bk, r0, r1, h - 0.016, h, X.walnut); K.rod([1.922, h + 0.065, r0], [1.922, h + 0.065, r1], 0.0035, M.steel, { seg: 5 }); }
  K.quad([[1.91, b1, r0], [bk, b1, r0], [bk, b1, r1], [1.91, b1, r1]], X.walnut, { face: [0, -1, 0] });
  for (let k = 0; k < 5; k++) lathe(K, [2.0, b0 + 0.2, 6.35 + k * 0.09], [[0.03, 0], [0.034, 0.1]], M.glass, 8);
  for (const [s, h, c] of [[6.43, 0.0, 'rust'], [6.63, 0.0, 'blue'], [6.54, 0.4, 'teal']]) paint(lathe(K, [2.0, b0 + h, s], [[0.03, 0], [0.06, 0.03], [0.068, 0.055], [0.062, 0.055], [0.05, 0.03], [0, 0.012]], X.deco, 12), c);

  // hob, flush in the worktop
  slab(K, 'ts', round(rect(1.96, 2.4, 6.24, 6.82), 0.015, 2), top - 0.002, top + 0.005, M.appliance, { bevel: 0.002, steps: 1 });
  for (const [t, s] of [[2.07, 6.39], [2.29, 6.39], [2.07, 6.67], [2.29, 6.67]]) paint(K.add(new THREE.TorusGeometry(0.075, 0.0018, 3, 24).rotateX(Math.PI / 2).translate(t, top + 0.0055, -s), X.deco), 'grey');

  // fruit bowl on the fore counter, patterned vase on the ledge, fan on the window pillar, round mat
  const f = [1.22, top, 7.12];
  paint(lathe(K, f, [[0.1, 0], [0.16, 0.025], [0.18, 0.05], [0.172, 0.05], [0.15, 0.028], [0, 0.02]], X.deco, 20), 'tan');
  for (const [t, s, c] of [[-0.07, 0.03, 'citrus'], [0.0, 0.08, 'citrus'], [-0.03, -0.06, 'rust'], [0.04, 0.0, 'apple']]) paint(K.add(new THREE.SphereGeometry(0.04, 8, 6).translate(f[0] + t, top + 0.065, -(f[2] + s)), X.deco), c);
  for (let k = 0; k < 3; k++) paint(K.add(new THREE.TorusGeometry(0.1, 0.017, 6, 8, 1.7).rotateZ(0.6).rotateY(0.5 + k * 0.28).translate(f[0] + 0.05, top + 0.03, -(f[2] - 0.02)), X.deco), 'banana');
  paint(lathe(K, [f[0] - 0.1, top + 0.03, f[2] - 0.06], [[0.03, 0], [0.052, 0.04], [0.05, 0.1], [0.02, 0.14]], X.deco, 10), 'tan'); for (let k = 0; k < 7; k++) { const a = k * 0.9; paint(beam(K, [f[0] - 0.1, top + 0.16, f[2] - 0.06], [f[0] - 0.1 + 0.05 * Math.cos(a), top + 0.25 + 0.02 * (k % 2), f[2] - 0.06 + 0.05 * Math.sin(a)], 0.014, 0.003, [Math.cos(a), 0, Math.sin(a)], X.deco), 'leaf'); }
  turned(K, X, CLOTH.ikat, [2.66, Y.ledge, 6.5], [[0.06, 0], [0.085, 0.06], [0.088, 0.14], [0.07, 0.22], [0.035, 0.265], [0.04, 0.29], [0.03, 0.32], [0, 0.35]]);
  fan(K, M, X, [2.5, 2.8, 6.1], [-1, -0.25, 0.1]);
}

// nav station at the windscreen, starboard of centre
function nav(K, M, X) {
  const y = Y.sole, dk = y + 0.74;
  slab(K, 'ts', round(rect(0.162, 1.85, 8.03, 8.47), 0.012, 2), dk - 0.035, dk, M.counter, { bevel: 0.006, steps: 1 });
  K.box(0.17, 1.1, 8.06, 8.45, dk - 0.14, dk - 0.035, X.walnut); drawer(K, X, M, 8.057, 0.22, 1.06, dk - 0.135, dk - 0.037, 1);
  K.box(1.12, 1.85, 8.06, 8.45, y + 0.05, dk - 0.035, X.walnut); K.box(1.13, 1.84, 8.09, 8.45, y, y + 0.05, M.black);
  for (const [a, b] of [[0.06, 0.26], [0.28, 0.47], [0.49, 0.68]]) drawer(K, X, M, 8.057, 1.16, 1.81, y + a, y + b, 1);
  K.quad([[0.15, y, 8.46], [1.12, y, 8.46], [1.12, dk, 8.46], [0.15, dk, 8.46]], X.walnut, { face: [0, 0, 1] });
  for (let k = 0; k < 7; k++) paint(K.box(0.26, 0.5, 8.455, 8.4595, y + 0.14 + k * 0.022, y + 0.15 + k * 0.022, X.deco), 'louvre');                                          // air slots in the knee space
  K.quad([[0.15, dk, 8.46], [1.86, dk, 8.46], [1.86, Y.ledge - 0.03, 8.46], [0.15, Y.ledge - 0.03, 8.46]], M.liner, { face: [0, 0, 1] });
  // gloss black panel the width of the desk: two monitors, three small displays, switches, radio
  slab(K, 'ty', round(rect(0.2, 1.82, dk + 0.03, dk + 0.315), 0.02, 3), 8.435, 8.455, M.appliance, { bevel: 0.006, steps: 1 });
  for (const [a, b] of [[0.26, 0.62], [0.68, 1.04]]) cbox(K, a - 0.012, b + 0.012, 8.422, 8.437, dk + 0.065, dk + 0.285, M.black, 0.005);
  const D = (a, b, c, d, kind) => K.quad([[a, dk + c, 8.4205], [b, dk + c, 8.4205], [b, dk + d, 8.4205], [a, dk + d, 8.4205]], M.appliance, { face: [0, 0, 1], screen: kind });
  D(0.26, 0.62, 0.08, 0.27, 'chart'); D(0.68, 1.04, 0.08, 0.27, 'wind');
  for (const [a, b] of [[1.1, 1.24], [1.29, 1.43], [1.48, 1.62]]) { cbox(K, a - 0.01, b + 0.01, 8.424, 8.437, dk + 0.165, dk + 0.29, M.black, 0.005); D(a, b, 0.175, 0.28, 'num'); }
  const pic = (name, a, b, c, d) => decal(K, X, name, [a, dk + c, 8.4335], [b, dk + c, 8.4335], [b, dk + d, 8.4335], [a, dk + d, 8.4335]);
  pic('switches', 1.1, 1.29, 0.05, 0.155); pic('keypad', 1.32, 1.41, 0.05, 0.155); pic('switches', 1.45, 1.62, 0.055, 0.15);
  cbox(K, 1.68, 1.74, 8.4, 8.437, dk + 0.12, dk + 0.27, M.black, 0.012); cbox(K, 1.765, 1.8, 8.41, 8.437, dk + 0.06, dk + 0.28, M.black, 0.008);
  tube(K, Array.from({ length: 17 }, (_, k) => { const a = k * Math.PI / 2, h = k / 16; return [1.71 + 0.01 * Math.cos(a) - 0.05 * h, dk + 0.12 - 0.07 * Math.sin(h * Math.PI), 8.41 + 0.01 * Math.sin(a)]; }), 0.003, M.black, { n: 32, seg: 4 });
  // white keyboard, notebook and tray on the desk
  paint(cbox(K, 0.3, 0.6, 8.12, 8.24, dk, dk + 0.014, X.deco, 0.005), 'white'); for (let r = 0; r < 4; r++) paint(K.quad([[0.31, dk + 0.0145, 8.133 + r * 0.026], [0.59, dk + 0.0145, 8.133 + r * 0.026], [0.59, dk + 0.0145, 8.151 + r * 0.026], [0.31, dk + 0.0145, 8.151 + r * 0.026]], X.deco, { face: [0, 1, 0] }), 'steel');
  turned(K, X, CLOTH.basket, [1.55, Y.ledge, 8.6], [[0.06, 0], [0.1, 0.05], [0.112, 0.13], [0.09, 0.21], [0.055, 0.25], [0.065, 0.28], [0.058, 0.28], [0, 0.24]]);
  K.box(0.142, 0.158, 8.03, 8.52, y, Y.ledge - 0.03, X.walnut);                        // end panel between desk and lounge

  // white bucket chair on splayed black legs, tucked in: the way to the owner's stairs runs behind it
  const c = [0.65, 8.12], n = 14, rows = [[0.12, 0.43], [0.2, 0.44], [0.24, 0.5], [0.255, 0.58], [0.27, 1]];
  K.grid(Array.from({ length: n + 1 }, (_, i) => { const a = -2.15 + (4.3 * i) / n, rim = 0.64 + 0.15 * Math.pow(Math.max(0, Math.cos(a * 0.8)), 1.4); return rows.map(([r, h]) => new THREE.Vector3(c[0] + r * Math.sin(a), y + (h === 1 ? rim : h), -(c[1] - r * 0.92 * Math.cos(a)))); }), M.gel2, { face: [0, 1, 0] });
  slab(K, 'ts', Array.from({ length: 18 }, (_, k) => { const a = (k * Math.PI) / 9; return [c[0] + 0.212 * Math.cos(a), c[1] + 0.2 * Math.sin(a)]; }), y + 0.425, y + 0.447, M.gel, { bevel: 0.006, steps: 1 });
  for (const [t, s] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.rod([c[0] + t * 0.2, y, c[1] + s * 0.19], [c[0] + t * 0.1, y + 0.43, c[1] + s * 0.1], 0.013, M.black, { seg: 7, r2: 0.016 });
}

// lounge to port on its low platform
function lounge(K, M, X) {
  const y = Y.sole, pf = y + 0.14, st = pf + 0.43, P = (...a) => pad(K, X, ...a.slice(0, 6), X.cream, { welt: 'cream', r: 0.05, ...(a[6] || {}) }), body = (t0, t1, s0, s1, y0, y1, r = 0.04) => cbox(K, t0, t1, s0, s1, y0, y1, X.cream, r, 2);
  K.prism([[-2.25, 6.9], [0.15, 6.9], [0.15, 8.52], [-1.9, 8.52], [-2.25, 8.15]], y, pf, X.lounge, { walk: true });
  K.quad([[-1.77, y, 6.895], [0.15, y, 6.895], [0.15, pf - 0.02, 6.895], [-1.77, pf - 0.02, 6.895]], X.walnut, { face: [0, 0, 1] });
  K.quad([[0.155, y, 6.9], [0.155, y, 8.46], [0.155, pf - 0.02, 8.46], [0.155, pf - 0.02, 6.9]], X.walnut, { face: [1, 0, 0] });
  K.rod([-1.77, pf - 0.011, 6.9], [0.15, pf - 0.011, 6.9], 0.0115, X.walnut, { seg: 8 }); K.rod([0.15, pf - 0.011, 6.9], [0.15, pf - 0.011, 8.46], 0.0115, X.walnut, { seg: 8 });
  plinth(K, X, [[-1.77, 6.89], [0.16, 6.89], [0.16, 8.05]]);
  // dark recessed base, upholstered body, loose seat and back cushions with piped seams, rounded arm
  for (const b of [[-2.22, -1.66, 6.98, 8.1], [-1.95, 0.1, 7.95, 8.45], [-0.48, 0.1, 6.98, 8.0]]) K.box(...b, pf, pf + 0.05, M.black);
  body(-2.22, -1.62, 6.94, 8.1, pf + 0.045, pf + 0.28); body(-1.95, 0.13, 7.88, 8.45, pf + 0.045, pf + 0.28); body(-0.52, 0.13, 6.92, 7.95, pf + 0.045, pf + 0.285);
  P(-2.03, -1.6, 7.07, 7.87, pf + 0.28, st); P(-2.03, -1.28, 7.875, 8.31, pf + 0.28, st); P(-1.275, -0.535, 7.865, 8.31, pf + 0.28, st); P(-0.53, 0.135, 6.91, 8.31, pf + 0.285, st);
  for (const [a, b] of [[-1.86, -1.2], [-1.19, -0.53], [-0.52, 0.14]]) P(a, b, 8.27, 8.49, pf + 0.38, 2.04, { upright: 's' });
  P(-2.25, -2.0, 7.07, 7.98, pf + 0.38, 2.04, { upright: 1 });
  K.prism([[-2.25, 7.99], [-2.04, 7.99], [-1.87, 8.28], [-1.87, 8.5], [-1.9, 8.5], [-2.1, 8.36], [-2.25, 8.15]], pf, 2.02, X.cream);
  cbox(K, -2.24, -1.6, 6.9, 7.06, pf + 0.045, pf + 0.64, X.cream, 0.055, 3);
  cbox(K, -0.23, -0.16, 6.9, 6.912, st - 0.175, st - 0.15, M.steel, 0.006);                                                                                                       // catch of the locker under the chaise
  K.wall([[-2.27, 6.92], [-2.27, 8.15], [-2.1, 8.38], [-1.9, 8.52], [0.15, 8.52]], 1.9, Y.ledge - 0.02, 0.012, M.liner);
  // folding table: two walnut leaves, brass hinges along the seam, black column and foot
  for (const [a, b] of [[-1.48, -1.0715], [-1.0685, -0.66]]) slab(K, 'ts', round(rect(a, b, 7.12, 7.68), 0.018, 2), pf + 0.46, pf + 0.498, X.walnut, { bevel: 0.007, steps: 1 });
  for (const s of [7.2, 7.6]) { paint(cbox(K, -1.1, -1.04, s - 0.022, s + 0.022, pf + 0.496, pf + 0.5005, X.deco, 0.002), 'brass'); K.rod([-1.07, pf + 0.499, s - 0.02], [-1.07, pf + 0.499, s + 0.02], 0.0035, M.steel, { seg: 5 }); }
  lathe(K, [-1.07, pf, 7.4], [[0.2, 0], [0.2, 0.012], [0.19, 0.018], [0.07, 0.026], [0.05, 0.04], [0.05, 0.44], [0.11, 0.45], [0.11, 0.46]], M.black, 22);

  // cushions, the throw across the chaise, a basket on the table and a vase on the ledge, as photographed
  cushion(K, X, CLOTH.rust, [-1.71, st + 0.24, 8.13], 0.5, 0.5, 0.16, 160, 0.3);
  cushion(K, X, CLOTH.orange, [-1.0, st + 0.135, 8.12], 0.42, 0.28, 0.13, 183, 0.35, 0.08);
  cushion(K, X, CLOTH.rust, [-0.22, st + 0.26, 8.08], 0.56, 0.54, 0.17, 192, 0.35);
  const over = [[-0.547, -0.16], [-0.544, -0.05], [-0.51, 0.006], [-0.2, 0.008], [0.1, 0.006], [0.143, -0.04], [0.15, -0.18], [0.152, -0.34]];
  drape(K, X, CLOTH.throwStripe, over.map(([t, h]) => [[t, st + h, 7.16], [t, st + h, 7.36], [t, st + h, 7.56]]));
  const fr = []; over.slice(0, -1).forEach(([t, h], i) => { const [t1, h1] = over[i + 1], n = Math.max(3, Math.round(Math.hypot(t1 - t, h1 - h) / 0.018)); for (let k = 0; k < n; k++) fr.push([t + ((t1 - t) * k) / n, st + h + ((h1 - h) * k) / n]); });
  drape(K, X, CLOTH.orange, fr.map(([t, h], i) => [[t, h, i % 2 ? 7.1 : 7.15], [t, h, 7.165]]));     // fringe
  turned(K, X, CLOTH.basket, [-1.0, pf + 0.5, 7.5], [[0.08, 0], [0.095, 0.05], [0.09, 0.1], [0.05, 0.118], [0.015, 0.125], [0, 0.15]]);
  turned(K, X, CLOTH.basket, [-1.2, Y.ledge, 8.62], [[0.05, 0], [0.08, 0.06], [0.07, 0.12], [0.035, 0.18], [0.03, 0.23], [0, 0.23]]);
}
