// Saloon, open to the cockpit through its sliding bulkhead: L-shaped galley to port, the cook facing aft; refrigerator and chart
// table forward of the port stairs, the chair turning towards galley or table; dinette to starboard. This arrangement is
// published; positions and sizes are estimated.

import * as THREE from 'three';
import { Y, roofTop, roofLow } from './lines.js';
import { BH, ROOF_HATCH } from './exterior.js';
import { CLOTH } from '../perfcat50/mats.js';
import { cushion, turned } from '../perfcat50/soft.js';
import { cbox, lathe, tube, round, rect, slab, paint, decal, downlight, pad, fan } from '../perfcat50/parts.js';

const A = BH + 0.04, y = Y.sole, top = Y.counter;

/** Cabinet front on a face: dark reveal, wider along the top where the fingers go, and the panel. P(a, h) gives a point d proud of the face. */
function drawer(K, X, M, P, face, a, b, y0, y1) {
  const q = (m, d, i, t) => K.quad([P(a + i, y0 + i, d), P(b - i, y0 + i, d), P(b - i, y1 - t, d), P(a + i, y1 - t, d)], m, { face });
  q(M.black, 0.003, 0, 0); q(X.walnut, 0.008, 0.005, 0.02);
}
const facing = { // the four ways a front can look: a point on it, and its world normal
  aft: (s) => [(a, h, d) => [a, h, s - d], [0, 0, 1]], fwd: (s) => [(a, h, d) => [a, h, s + d], [0, 0, -1]],
  stbd: (t) => [(a, h, d) => [t + d, h, a], [1, 0, 0]], port: (t) => [(a, h, d) => [t - d, h, a], [-1, 0, 0]],
};
/** A run of cabinet under a worktop, from a to b on one face: front, white toe kick, light strip, and its drawers. */
function front(K, M, X, way, at, a, b, y1, fronts) {
  const [P, face] = facing[way](at), q = (m, d, h0, h1) => K.quad([P(a, h0, d), P(b, h0, d), P(b, h1, d), P(a, h1, d)], m, { face });
  q(X.walnut, 0, y + 0.07, y1); q(M.gel, -0.03, y, y + 0.072); q(X.led, -0.028, y + 0.055, y + 0.068);
  for (const [u, v, rows] of fronts) rows.forEach(([lo, hi]) => drawer(K, X, M, P, face, u, v, y + lo, y + hi));
}
const TWO = [[0.1, 0.46], [0.49, 0.84]], THREE_ = [[0.1, 0.33], [0.36, 0.59], [0.62, 0.84]];

export function saloon(K, M, X) {
  K.prism([[-1.77, BH], [1.85, BH], [1.85, 8.5], [-1.77, 8.5]], y - 0.05, y, X.weave, { walk: true });
  shell(K, M, X);
  galley(K, M, X);
  chart(K, M, X);
  dinette(K, M, X);
}

function shell(K, M, X) {
  const P = K.side(-1), S = K.side(1), led = Y.ledge;
  // ledges inside the windows; they run over the passages in the hulls
  const dash = [[-2.27, A], [-2.27, 8.02], [-2.1, 8.3], [-1.85, 8.48], [1.6, 8.48], [1.86, 8.3], [1.86, 8.03], [2.45, 8.03], [2.45, A],
    [2.75, A], [2.72, 7.18], [2.09, 8.46], [0.98, 8.94], [0, 8.98], [-0.98, 8.94], [-2.09, 8.46], [-2.72, 7.18], [-2.75, A]];
  K.prism(dash, led - 0.03, led, M.liner);
  P.wallU(2.27, A, 8.02, 1.78, led - 0.03, -1, M.liner); S.wallU(2.45, A, 8.03, 1.78, led - 0.03, -1, M.liner);
  K.wall([[-2.27, 8.02], [-2.1, 8.3], [-1.85, 8.48], [1.6, 8.48], [1.86, 8.3], [1.86, 8.03]], y, led - 0.02, 0.012, M.liner);
  K.quad([[-1.77, y, 7.66], [-1.77, y, 8.5], [-1.77, top, 8.5], [-1.77, top, 7.66]], X.walnut, { face: [1, 0, 0] });

  K.rod([0, led, 8.74], [0, roofLow(0, 8.74) + 0.01, 8.74], 0.06, X.carbon, { seg: 16 });                                     // post under the mast (photos)
  // ceiling: raised frame round the hatch with its latches, round lights, rolled blinds at the window heads
  const R = ROOF_HATCH, sm = (R.s0 + R.s1) / 2, ym = roofLow(0.65, sm), slope = Math.atan2(roofTop(0.65, R.s0) - roofTop(0.65, R.s1), R.s1 - R.s0);
  const tilt = (g) => g.translate(0, -ym, sm).rotateX(-slope).translate(0, ym, -sm), ring = (d, r) => round(rect(R.t0 - d, R.t1 + d, R.s0 - d, R.s1 + d), r, 4);
  tilt(slab(K, 'ts', ring(0.1, 0.12), ym - 0.022, ym + 0.01, M.gel, { holes: [ring(-0.012, 0.06)], bevel: 0.01 }));
  for (const t of [-0.38, 0.38]) tilt(cbox(K, t - 0.03, t + 0.03, R.s1 - 0.13, R.s1 - 0.05, ym + 0.055, ym + 0.085, M.black, 0.01));
  for (const [t, s] of [[-1.5, 5.9], [0, 5.9], [1.5, 5.9], [-1.5, 6.9], [1.5, 6.9], [-1.2, 8.0], [0, 8.1], [1.2, 8.0]]) downlight(K, M, t, s, roofLow(t, s), 0.038);
  const head = [[2.56, 5.8], [2.5, 6.95], [1.93, 8.12], [0.92, 8.58], [0.06, 8.62]];
  for (const sd of [-1, 1]) head.slice(0, -1).forEach(([t, s], i) => { const [u, v] = head[i + 1], f = (k) => [sd * (t + (u - t) * k), Y.winTop + 0.035, s + (v - s) * k]; K.rod(f(0.07), f(0.93), 0.021, M.gel, { seg: 8 }); });
  K.rod([-1.6, roofLow(1.6, 6.6) - 0.05, 6.0], [-1.6, roofLow(1.6, 6.6) - 0.05, 7.4], 0.014, M.steel, { seg: 8 }); for (const s of [6.05, 7.35]) K.rod([-1.6, roofLow(1.6, s), s], [-1.6, roofLow(1.6, 6.6) - 0.05, s], 0.01, M.steel);   // grab rail over the stairs
}

function galley(K, M, X) {
  // worktop: along the bulkhead, where the cook looks out over the cockpit, and forward along the hull to the stairs
  const sink = [-1.62, -1.08, 5.56, 5.94];
  slab(K, 'ts', [[-2.27, A], [-0.84, A], [-0.82, A + 0.02], [-0.82, 6.06], [-0.84, 6.08], [-1.72, 6.08], [-1.72, 6.92], [-2.27, 6.92]], top - 0.04, top, M.counter, { holes: [round(rect(...sink), 0.05)], bevel: 0.006, steps: 1 });
  front(K, M, X, 'fwd', 6.05, -1.75, -0.85, top - 0.04, [[-1.7, -1.3, TWO], [-1.28, -0.88, THREE_]]);
  front(K, M, X, 'stbd', -0.85, A, 6.05, top - 0.04, [[5.5, 6.0, [[0.1, 0.84]]]]);
  front(K, M, X, 'stbd', -1.75, 6.05, 6.92, top - 0.04, [[6.1, 6.24, [[0.1, 0.84]]]]);
  for (const s of [5.62, 5.8]) decal(K, X, 'socket', [-0.8405, y + 0.7, s], [-0.8405, y + 0.7, s + 0.135], [-0.8405, y + 0.785, s + 0.135], [-0.8405, y + 0.785, s]);
  // one large sink (published), tall tap
  const [t0, t1, s0, s1] = sink, b = top - 0.2, h = top - 0.034;
  K.quad([[t0, b, s0], [t1, b, s0], [t1, b, s1], [t0, b, s1]], M.steel, { face: [0, 1, 0] });
  for (const [p, q, f] of [[[t0, s0], [t1, s0], [0, 0, -1]], [[t0, s1], [t1, s1], [0, 0, 1]], [[t0, s0], [t0, s1], [1, 0, 0]], [[t1, s0], [t1, s1], [-1, 0, 0]]]) K.quad([[p[0], b, p[1]], [q[0], b, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], M.steel, { face: f });
  lathe(K, [-1.35, b, 5.75], [[0.045, 0], [0.04, 0.004], [0.02, 0.001], [0, 0.001]], M.black, 12);
  tube(K, [[-1.35, top, 5.5], [-1.35, top + 0.26, 5.5], [-1.35, top + 0.34, 5.56], [-1.35, top + 0.32, 5.66], [-1.35, top + 0.24, 5.68]], 0.012, M.steel, { n: 18, seg: 8 }); lathe(K, [-1.35, top, 5.5], [[0.026, 0], [0.024, 0.04], [0.014, 0.045]], M.steel, 12); K.rod([-1.35, top + 0.03, 5.5], [-1.27, top + 0.055, 5.5], 0.006, M.steel, { seg: 6 });
  for (const [t, c] of [[-1.78, 'white'], [-1.86, 'bottle']]) { paint(lathe(K, [t, top, 5.5], [[0.03, 0], [0.031, 0.1], [0.012, 0.125], [0.012, 0.14], [0, 0.14]], X.deco, 10), c); K.rod([t, top + 0.14, 5.5], [t, top + 0.165, 5.52], 0.005, M.black, { seg: 5 }); }
  lathe(K, [-0.96, top - 0.002, 5.9], [[0.085, 0], [0.085, 0.006], [0.06, 0.009], [0, 0.009]], M.steel, 18);        // sweep-in lid of the bin
  // hob on the leg along the hull, oven under it
  slab(K, 'ts', round(rect(-2.2, -1.78, 6.3, 6.86), 0.015, 2), top - 0.002, top + 0.005, M.appliance, { bevel: 0.002, steps: 1 });
  for (const [t, s] of [[-1.89, 6.44], [-2.09, 6.44], [-1.89, 6.72], [-2.09, 6.72]]) paint(K.add(new THREE.TorusGeometry(0.075, 0.0018, 3, 24).rotateX(Math.PI / 2).translate(t, top + 0.0055, -s), X.deco), 'grey');
  cbox(K, -1.77, -1.738, 6.28, 6.88, y + 0.2, y + 0.8, M.appliance, 0.006); K.quad([[-1.7365, y + 0.27, 6.34], [-1.7365, y + 0.27, 6.82], [-1.7365, y + 0.62, 6.82], [-1.7365, y + 0.62, 6.34]], M.darkGlass, { face: [1, 0, 0] });
  K.rod([-1.705, y + 0.67, 6.32], [-1.705, y + 0.67, 6.84], 0.009, M.steel, { seg: 8 }); for (const s of [6.35, 6.81]) K.rod([-1.74, y + 0.67, s], [-1.705, y + 0.67, s], 0.007, M.steel, { seg: 6 });
  for (const s of [6.38, 6.78]) lathe(K, [-1.738, y + 0.75, s], [[0.018, 0], [0.016, 0.018], [0, 0.02]], M.steel, 10, [1, 0, 0]);
  // on the worktop and the ledge: fruit, a knife block, herbs, a vase
  paint(lathe(K, [-0.98, top, 5.62], [[0.08, 0], [0.13, 0.025], [0.15, 0.055], [0.142, 0.055], [0.12, 0.028], [0, 0.02]], X.deco, 20), 'fog'); for (const [t, s, c] of [[-1.03, 5.63, 'citrus'], [-0.95, 5.66, 'apple'], [-0.97, 5.58, 'citrus']]) paint(K.add(new THREE.SphereGeometry(0.038, 8, 6).translate(t, top + 0.065, -s), X.deco), c);
  cbox(K, -2.16, -2.04, 5.62, 5.8, top, top + 0.17, X.walnut, 0.01); for (let k = 0; k < 4; k++) paint(cbox(K, -2.145 + k * 0.026, -2.133 + k * 0.026, 5.66, 5.73, top + 0.16, top + 0.25, X.deco, 0.004), 'dark');
  for (const s of [6.0, 6.2, 6.4]) { lathe(K, [-2.5, Y.ledge, s], [[0.045, 0], [0.058, 0.09], [0.05, 0.09], [0, 0.08]], M.gel, 12); for (let k = 0; k < 9; k++) { const a = k * 0.7; paint(K.rod([-2.5, Y.ledge + 0.07, s], [-2.5 + 0.06 * Math.cos(a), Y.ledge + 0.17 + 0.03 * (k % 3), s + 0.06 * Math.sin(a)], 0.009, X.deco, { seg: 4, r2: 0.003 }), 'leaf'); } }
  fan(K, M, X, [-2.45, 2.72, 5.85], [1, -0.25, 0.1]);
}

/** Refrigerator against the port side forward of the stairs, chart table in the forward corner beside it. */
function chart(K, M, X) {
  cbox(K, -2.26, -1.74, 7.67, 8.0, y, top, M.gel, 0.012);
  const dk = y + 0.74, t0 = -1.76, t1 = 0.42, f = 8.0, w = 8.475;
  // refrigerator and freezer drawers, facing the table to starboard of them
  cbox(K, -1.76, -1.735, 7.69, 7.98, y + 0.07, top - 0.02, M.steel, 0.006);
  slab(K, 'ts', round([[t0, f], [t1, f], [t1, w], [t0, w]], 0.02, 2), dk - 0.035, dk, X.walnut, { bevel: 0.006, steps: 1 });
  front(K, M, X, 'aft', f + 0.03, -0.12, t1 - 0.02, dk - 0.035, [[-0.1, 0.38, [[0.08, 0.36], [0.38, 0.69]]]]);
  K.quad([[t1 - 0.02, y, f + 0.03], [t1 - 0.02, y, w], [t1 - 0.02, dk - 0.035, w], [t1 - 0.02, dk - 0.035, f + 0.03]], X.walnut, { face: [1, 0, 0] }); K.quad([[-0.12, y, f + 0.03], [-0.12, y, w], [-0.12, dk - 0.035, w], [-0.12, dk - 0.035, f + 0.03]], X.walnut, { face: [-1, 0, 0] });
  slab(K, 'ty', round(rect(-0.98, 0.36, dk + 0.03, Y.ledge - 0.035), 0.015, 3), w - 0.03, w - 0.008, M.appliance, { bevel: 0.005, steps: 1 });
  const D = (a, b, c, d, kind) => { cbox(K, a - 0.01, b + 0.01, w - 0.045, w - 0.028, dk + c - 0.01, dk + d + 0.01, M.black, 0.004); K.quad([[a, dk + c, w - 0.0465], [b, dk + c, w - 0.0465], [b, dk + d, w - 0.0465], [a, dk + d, w - 0.0465]], M.appliance, { face: [0, 0, 1], screen: kind }); };
  D(-0.9, -0.36, 0.05, 0.36, 'chart'); D(-0.3, -0.1, 0.08, 0.23, 'wind'); D(-0.05, 0.07, 0.13, 0.23, 'num');
  for (const [n, a, b] of [['switches', 0.11, 0.24], ['keypad', 0.27, 0.34]]) decal(K, X, n, [a, dk + 0.1, w - 0.0315], [b, dk + 0.1, w - 0.0315], [b, dk + 0.22, w - 0.0315], [a, dk + 0.22, w - 0.0315]);
  paint(cbox(K, -1.4, -1.1, 8.1, 8.22, dk, dk + 0.014, X.deco, 0.005), 'white'); paint(cbox(K, -0.72, -0.5, 8.12, 8.3, dk, dk + 0.02, X.deco, 0.003), 'blue');
  // chair on a turning column
  const c = [-0.55, 7.72];
  lathe(K, [c[0], y, c[1]], [[0.2, 0], [0.198, 0.014], [0.05, 0.03], [0.04, 0.05], [0.04, 0.4], [0.12, 0.42]], M.steel, 20);
  K.grid(Array.from({ length: 15 }, (_, i) => { const a = -2.0 + (4.0 * i) / 14, rim = 0.62 + 0.18 * Math.max(0, Math.cos(a * 0.8)) ** 1.4; return [[0.1, 0.43], [0.2, 0.44], [0.235, 0.5], [0.25, 0.58], [0.262, rim]].map(([r, h]) => new THREE.Vector3(c[0] + r * Math.sin(a), y + h, -(c[1] - r * 0.92 * Math.cos(a)))); }), X.canvas, { face: [0, 1, 0] });
  slab(K, 'ts', Array.from({ length: 18 }, (_, k) => { const a = (k * Math.PI) / 9; return [c[0] + 0.212 * Math.cos(a), c[1] + 0.2 * Math.sin(a)]; }), y + 0.42, y + 0.48, X.cream, { bevel: 0.02 });
}

function dinette(K, M, X) {
  const st = y + 0.45, P = (a, b, c, d, e, f, o = {}) => pad(K, X, a, b, c, d, e, f, X.cream, { welt: 'cream', r: 0.05, ...o });
  // U-shaped settee: along the bulkhead, down the side as far as the stairs
  K.prism([[0.87, A], [1.84, A], [1.84, 7.26], [1.35, 7.26], [1.35, 6.0], [0.87, 6.0]], y, y + 0.06, M.black);
  slab(K, 'ts', round([[0.83, A], [1.845, A], [1.845, 7.32], [1.31, 7.32], [1.31, 6.04], [0.83, 6.04]], 0.04), y + 0.06, y + 0.32, X.walnut, { bevel: 0.01 });
  P(0.82, 1.68, 5.56, 6.05, y + 0.32, st); for (const [a, b] of [[6.06, 6.68], [6.69, 7.32]]) P(1.3, 1.72, a, b, y + 0.32, st);
  for (const [a, b] of [[0.82, 1.27], [1.28, 1.72]]) P(a, b, A + 0.01, 5.57, st - 0.04, top - 0.01, { upright: '-s' });
  for (const [a, b] of [[5.6, 6.17], [6.18, 6.74], [6.75, 7.32]]) P(1.71, 1.845, a, b, st - 0.04, top - 0.01, { upright: -1 });
  K.box(1.845, 2.45, A, 7.34, top - 0.02, top + 0.002, X.walnut); K.quad([[1.84, y, 7.34], [2.45, y, 7.34], [2.45, top, 7.34], [1.84, top, 7.34]], X.walnut, { face: [0, 0, -1] });     // shelf over the passage, behind the backs
  // table with a folded leaf on a single column
  slab(K, 'ts', round(rect(0.28, 1.2, 6.14, 7.16), 0.08, 4), y + 0.69, y + 0.725, X.walnut, { bevel: 0.01 }); K.rod([0.6, y + 0.7255, 6.16], [0.6, y + 0.7255, 7.14], 0.002, M.black, { seg: 4 });
  lathe(K, [0.78, y, 6.65], [[0.22, 0], [0.218, 0.012], [0.07, 0.026], [0.05, 0.045], [0.05, 0.66], [0.16, 0.68], [0.16, 0.69]], M.steel, 22);
  // two loose stools on the open side
  for (const s of [6.32, 6.82]) { lathe(K, [0.12, y, s], [[0.16, 0], [0.17, 0.02], [0.13, 0.2], [0.17, 0.4], [0.16, 0.42], [0, 0.42]], X.cream, 18); }
  // low cabinet across the front, books and a vase on it
  slab(K, 'ts', [[0.44, 8.1], [1.84, 8.1], [1.84, 8.3], [1.6, 8.47], [0.44, 8.47]], y + 0.7, y + 0.735, M.counter, { bevel: 0.006, steps: 1 });
  front(K, M, X, 'aft', 8.13, 0.46, 1.82, y + 0.7, [[0.47, 0.78, TWO], [0.79, 1.3, TWO], [1.31, 1.8, TWO]].map(([a, b]) => [a, b, [[0.1, 0.38], [0.41, 0.67]]]));
  K.quad([[0.46, y, 8.13], [0.46, y, 8.47], [0.46, y + 0.7, 8.47], [0.46, y + 0.7, 8.13]], X.walnut, { face: [-1, 0, 0] });
  ['navy', 'rust', 'teal', 'tan', 'white', 'grey', 'green'].forEach((c, k) => paint(K.box(1.0 + k * 0.045, 1.04 + k * 0.045, 8.22, 8.38, y + 0.735, y + 0.94 - 0.02 * (k % 3), X.deco), c === 'navy' ? 'dark' : c));
  turned(K, X, CLOTH.basket, [0.64, y + 0.735, 8.3], [[0.06, 0], [0.1, 0.05], [0.112, 0.13], [0.09, 0.18], [0.1, 0.2], [0.09, 0.2], [0, 0.16]]);
  lathe(K, [0.7, y + 0.725, 6.55], [[0.05, 0], [0.07, 0.05], [0.06, 0.12], [0.03, 0.17], [0.036, 0.2]], M.glass, 14); for (let k = 0; k < 7; k++) paint(K.rod([0.7, y + 0.8, 6.55], [0.7 + 0.09 * Math.cos(k * 0.9), y + 1.02 + 0.03 * (k % 3), 6.55 + 0.09 * Math.sin(k * 0.9)], 0.006, X.deco, { seg: 4 }), 'leaf');
  cushion(K, X, CLOTH.navy, [1.0, st + 0.24, 5.66], 0.46, 0.46, 0.15, 0, 0.3); cushion(K, X, CLOTH.sand, [1.62, st + 0.24, 5.98], 0.46, 0.46, 0.15, 300, 0.3); cushion(K, X, CLOTH.navy, [1.62, st + 0.24, 7.0], 0.46, 0.46, 0.15, 270, 0.3);
}
