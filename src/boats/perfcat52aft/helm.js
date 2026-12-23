// The helm: one wheel on a swinging pedestal, on the starboard coaming abreast the bimini, so that whoever steers looks forward
// along the side deck, sits out to the side, or swings the wheel inboard and steers from the cockpit. Beside it a seat for two,
// and at the edge of the coachroof the two winches that take sheets, halyards and reefs. Arrangement from published tests; sizes estimated.

import * as THREE from 'three';
import { Y, roofTop } from './lines.js';
import { V, cbox, beam, lathe, tube, round, rect, slab, paint, decal, winch, pad, coil, line } from '../perfcat50/parts.js';

const HUB = [2.98, 2.62], WS = 4.42, R = 0.42, POST = [2.62, 4.62];

export function buildHelm(K, M, X) {
  seat(K, M, X, 1);
  seat(K, M, X, -1);
  pedestal(K, M, X);
  winches(K, M, X);
}

/** Seat for two on the coaming, one each side: a moulded box, split cushion, low back on a rail. */
function seat(K, M, X, sd) {
  const f = Y.coam, T = (a, b) => (sd > 0 ? [a, b] : [-b, -a]), box = (a, b, ...r) => cbox(K, ...T(a, b), ...r);
  slab(K, 'ts', round([[2.42, 3.66], [3.36, 3.66], [3.36, 3.98], [3.26, 4.06], [2.52, 4.06], [2.42, 3.98]], 0.05, 3).map(([u, s]) => [sd * u, s]), f - 0.01, f + 0.46, M.gel, { bevel: 0.025 });
  for (const [a, b] of [[2.44, 2.886], [2.894, 3.34]]) pad(K, X, ...T(a, b), 3.7, 4.07, f + 0.455, f + 0.55);
  tube(K, [[2.46, f + 0.45, 3.68], [2.46, f + 0.86, 3.6], [2.52, f + 0.92, 3.59], [3.26, f + 0.92, 3.59], [3.32, f + 0.86, 3.6], [3.32, f + 0.45, 3.68]].map(([u, y, s]) => [sd * u, y, s]), 0.016, M.steel, { n: 26, seg: 8 });
  pad(K, X, ...T(2.5, 3.28), 3.6, 3.68, f + 0.62, f + 0.9, X.pewter, { upright: '-s', r: 0.03 });
  box(2.8, 2.98, 4.055, 4.07, f + 0.3, f + 0.325, M.black, 0.005);
}

function pedestal(K, M, X) {
  const f = Y.coam, [pt, ps] = POST, [ht, hy] = HUB;
  // turning column, its ring and locking lever, then the arm out to the wheel
  lathe(K, [pt, f, ps], [[0.19, 0], [0.188, 0.018], [0.15, 0.03], [0.125, 0.06], [0.105, 0.35], [0.1, 0.58]], M.gel, 22);
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; K.rod([pt + 0.168 * Math.cos(a), f + 0.018, ps + 0.168 * Math.sin(a)], [pt + 0.168 * Math.cos(a), f + 0.032, ps + 0.168 * Math.sin(a)], 0.01, M.steel, { seg: 6 }); }
  K.rod([pt - 0.1, f + 0.1, ps], [pt - 0.24, f + 0.13, ps - 0.02], 0.012, M.steel, { seg: 8 }); K.rod([pt - 0.24, f + 0.13, ps - 0.02], [pt - 0.29, f + 0.14, ps - 0.03], 0.018, M.black, { seg: 8 });
  slab(K, 'ty', round([[pt - 0.13, f + 0.5], [pt + 0.13, f + 0.5], [ht + 0.12, hy - 0.08], [ht + 0.12, hy + 0.1], [ht - 0.1, hy + 0.12], [pt - 0.13, hy - 0.04]], 0.05, 4), ps - 0.11, ps + 0.09, M.gel, { bevel: 0.03, steps: 3 });
  // binnacle on top: a leaning face with the plotter, a wind display, autopilot keys, engine levers to one side
  const y0 = hy + 0.07, face = [0, 0.5, 0.87];
  slab(K, 'sy', round([[ps - 0.13, y0], [ps + 0.08, y0], [ps + 0.08, y0 + 0.24], [ps + 0.01, y0 + 0.27], [ps - 0.13, y0 + 0.04]], 0.02, 2), pt - 0.13, ht + 0.14, M.gel, { bevel: 0.015 });
  const a0 = [ps - 0.13, y0 + 0.04], a1 = [ps + 0.01, y0 + 0.27], len = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), n = [-(a1[1] - a0[1]) / len, (a1[0] - a0[0]) / len];
  const P = (u, v, h = 0.004) => [u, a0[1] + (a1[1] - a0[1]) * v + n[1] * h, a0[0] + (a1[0] - a0[0]) * v + n[0] * h], Q = (u0, u1, v0, v1, h) => [P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h)];
  K.quad(Q(pt - 0.1, ht + 0.11, 0.08, 0.93), M.appliance, { face });
  K.quad(Q(pt - 0.08, pt + 0.18, 0.14, 0.88, 0.007), X.screen, { face, screen: 'chart' });
  K.quad(Q(pt + 0.21, pt + 0.34, 0.42, 0.88, 0.007), X.screen, { face, screen: 'wind' });
  decal(K, X, 'keypad', ...Q(pt + 0.36, pt + 0.45, 0.42, 0.88, 0.007)); decal(K, X, 'rockers', ...Q(pt + 0.21, pt + 0.29, 0.12, 0.37, 0.007)); decal(K, X, 'labels', ...Q(pt + 0.31, pt + 0.4, 0.12, 0.37, 0.007));
  for (const [t, d] of [[pt - 0.165, 0], [pt - 0.215, 0.03]]) { lathe(K, [t, y0 + 0.05, ps - 0.02], [[0.03, -0.02], [0.03, 0.02]], M.steel, 12, [-1, 0, 0]); beam(K, [t, y0 + 0.05, ps - 0.02], [t, y0 + 0.2, ps - 0.06 + d], 0.016, 0.03, [0, 0, -1], M.steel, 0.006); K.rod([t - 0.022, y0 + 0.21, ps - 0.06 + d], [t + 0.022, y0 + 0.21, ps - 0.06 + d], 0.016, M.black, { seg: 8 }); }
  lathe(K, [(pt + ht) / 2 + 0.02, y0 + 0.25, ps + 0.03], [[0.06, 0], [0.06, 0.02], [0.05, 0.05], [0.025, 0.07], [0, 0.074]], M.darkGlass, 16);          // compass bowl
  lathe(K, [ht, hy, ps - 0.1], [[0.07, 0], [0.064, 0.05], [0.045, ps - 0.1 - WS - 0.01]], M.black, 14, [0, 0, -1]);
  K.as('wheel', () => {
    K.add(new THREE.TorusGeometry(R, 0.0165, 8, 48).translate(ht, hy, -WS), X.carbon);
    const at = (r, a, d = 0) => [ht + r * Math.sin(a), hy + r * Math.cos(a), WS + d];
    for (let k = 0; k < 5; k++) { const q = (k * 2 * Math.PI) / 5; beam(K, at(0.03, q, 0.018), at(R - 0.006, q), 0.028, 0.011, [0, 0, -1], X.carbon, 0.004); }
    lathe(K, [ht, hy, WS + 0.045], [[0.042, 0], [0.042, 0.05], [0.03, 0.065], [0, 0.068]], M.steel, 14, [0, 0, -1]);
    paint(K.add(new THREE.TorusGeometry(0.0185, 0.004, 5, 12).translate(...V(at(R, 0)).toArray()), X.deco), 'white');                                 // king-spoke mark
  }, { at: [ht, hy, WS], r: R });
}

/** Plate round the mast at roof height, with its turning blocks; the lines leave it for the helm. */
export const COLLAR = { y: 3.02, s: 9.28 };

function winches(K, M, X) {
  const up = (t, s, h) => [t, roofTop(t, s) + h, s], cols = [['blue', 'teal', 'red', 'white'], ['yellow', 'lime', 'pink', 'blue']];
  [[1.98, 'blue'], [2.36, 'red']].forEach(([t, rope], i) => {
    const s = 5.42 + i * 0.12, z = roofTop(t, s);
    lathe(K, [t, z - 0.04, s], [[0.16, 0], [0.155, 0.05], [0.13, 0.066], [0, 0.066]], M.gel, 18); winch(K, M, X, [t, z + 0.024, s], 1.35, rope);
    for (let k = 0; k < 4; k++) { // clutches, and their lines forward to the mast
      const u = t - 0.084 + 0.056 * k, y = roofTop(u, 6.0), n = i * 4 + k, e = [0.34 + n * 0.06, 8.1], q = [0.1 + n * 0.015, COLLAR.y + 0.03 + 0.012 * (n % 3), COLLAR.s - 0.16];
      cbox(K, u - 0.022, u + 0.022, 5.88, 6.06, y - 0.01, y + 0.048, M.black, 0.01); beam(K, [u, y + 0.053, 5.9], [u, y + 0.07, 6.03], 0.028, 0.014, [0, 1, 0], M.black);
      line(K, X, [up(u, 6.06, 0.026), up(u + (e[0] - u) * 0.4, 6.8, 0.03), up(u + (e[0] - u) * 0.75, 7.5, 0.03), up(e[0], e[1], 0.028), up(0.2 + n * 0.035, 8.65, 0.03), q], cols[i][k], 0.0055, 4);
      if (k === 1) line(K, X, [up(u, 5.89, 0.026), [t - 0.05, z + 0.17, s + 0.04]], cols[i][k], 0.0055, 4);
    }
  });
  coil(K, X, [2.12, Y.coam + 0.002, 4.98], 0.13, 'blue', 4); coil(K, X, [2.44, Y.coam + 0.002, 5.08], 0.12, 'red', 3);           // tails, on the coaming under the winches
}
