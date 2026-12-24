// The helm: one wheel on a swinging arm, on the starboard coaming abreast the bimini, so that whoever steers looks forward
// along the side deck, sits out to the side, or swings the wheel inboard and steers from the cockpit. Abaft it a bench for two,
// and at the edge of the coachroof the two winches that take sheets, halyards and reefs. Arrangement and shapes from photographs; sizes estimated.

import * as THREE from 'three';
import { Y, roofTop, roofLow } from './lines.js';
import { V, cbox, beam, lathe, tube, round, rect, slab, paint, decal, winch, pad, coil, line } from '../perfcat50/parts.js';

const HUB = [2.98, 2.62], WS = 4.42, R = 0.47, POST = [2.74, 4.62];

export function buildHelm(K, M, X) {
  seat(K, M, X, 1);
  seat(K, M, X, -1);
  pedestal(K, M, X);
  winches(K, M, X);
}

/** Bench for two, one each side: a thin white shell on two legs, curved up behind, with a cushion on it. */
function seat(K, M, X, sd) {
  const f = Y.coam, t0 = 2.36, t1 = 3.4, T = (a, b) => (sd > 0 ? [a, b] : [-b, -a]);
  const sect = [[4.08, 0.5], [4.06, 0.54], [3.98, 0.555], [3.72, 0.535], [3.62, 0.56], [3.56, 0.66], [3.5, 0.9], [3.485, 0.93], [3.46, 0.92], [3.52, 0.64], [3.58, 0.52], [3.7, 0.49], [3.98, 0.5]];
  slab(K, 'sy', sect.map(([s, h]) => [s, f + h]), ...T(t0, t1), M.gel, { bevel: 0.012 });
  for (const t of [2.58, 3.18]) { cbox(K, ...T(t - 0.055, t + 0.055), 3.72, 3.86, f - 0.01, f + 0.51, M.gel, 0.03); cbox(K, ...T(t - 0.09, t + 0.09), 3.68, 3.9, f - 0.005, f + 0.02, M.gel, 0.01); }
  pad(K, X, ...T(t0 + 0.03, t1 - 0.03), 3.64, 4.05, f + 0.54, f + 0.61);
  pad(K, X, ...T(t0 + 0.03, t1 - 0.03), 3.53, 3.6, f + 0.66, f + 0.9, X.pewter, { upright: '-s', r: 0.03 });
}

function pedestal(K, M, X) {
  const f = Y.coam, [ht, hy] = HUB, [pt, ps] = POST;
  // slim black arm: it swings about its foot, out over the side deck or in over the cockpit
  cbox(K, pt - 0.12, pt + 0.12, ps - 0.12, ps + 0.12, f - 0.005, f + 0.025, M.black, 0.01);
  lathe(K, [pt, f + 0.02, ps], [[0.085, 0], [0.085, 0.12], [0.06, 0.14]], M.black, 18);
  beam(K, [pt, f + 0.1, ps], [ht, hy + 0.07, WS + 0.13], 0.15, 0.085, [0, 0, -1], M.black, 0.02);
  K.rod([ht, hy, WS + 0.13], [ht, hy, WS + 0.03], 0.036, M.black, { seg: 12 });
  // engine levers on the inboard edge of the coaming
  cbox(K, 2.0, 2.18, 4.66, 4.86, f - 0.005, f + 0.07, M.gel, 0.02);
  for (const t of [2.05, 2.13]) { beam(K, [t, f + 0.06, 4.76], [t, f + 0.2, 4.72], 0.014, 0.026, [0, 0, -1], M.steel, 0.005); K.rod([t - 0.024, f + 0.21, 4.717], [t + 0.024, f + 0.21, 4.717], 0.016, M.black, { seg: 8 }); }
  // instrument console: a white moulding between coaming and coachroof, under the winches, its dark face looking aft
  const s0 = 5.12, c0 = 1.93, c1 = 2.62, yT = roofTop(2.4, 5.3) - 0.08, dark = [[2.0, 2.2], [2.55, 2.26], [2.5, 2.68], [2.0, 2.72]];
  slab(K, 'sy', round([[s0 - 0.05, f - 0.02], [5.4, f - 0.02], [5.4, yT], [s0 + 0.06, yT], [s0, yT - 0.08]], 0.03, 3), c0, c1, M.gel, { bevel: 0.03 });
  slab(K, 'ty', round(dark, 0.04, 4), s0 - 0.046, s0 + 0.02, M.appliance, { bevel: 0.006, steps: 1 });
  const face = [0, 0, 1], scr = (a, b, c, d, kind) => K.quad([[a, c, s0 - 0.048], [b, c, s0 - 0.048], [b, d, s0 - 0.048], [a, d, s0 - 0.048]], X.screen, { face, screen: kind });
  scr(2.26, 2.42, 2.42, 2.58, 'wind'); scr(2.05, 2.2, 2.46, 2.58, 'num');
  decal(K, X, 'keypad', [2.45, 2.36, s0 - 0.048], [2.51, 2.36, s0 - 0.048], [2.51, 2.52, s0 - 0.048], [2.45, 2.52, s0 - 0.048]);
  for (const t of [2.08, 2.18]) lathe(K, [t, 2.33, s0 - 0.046], [[0.035, 0], [0.034, 0.012], [0.02, 0.016], [0, 0.016]], M.steel, 14, [0, 0, 1]);
  // plotter in a white pod hung under the edge of the bimini, seen from the wheel and from the cockpit
  const q = [1.98, 2.62, 4.72], yr = roofLow(q[0], q[2]);
  K.rod([q[0], yr + 0.01, q[2]], [q[0], q[1] + 0.14, q[2]], 0.035, M.gel, { seg: 12 }); lathe(K, [q[0], yr, q[2]], [[0.075, 0], [0.07, 0.03], [0.04, 0.04]], M.gel, 16, [0, -1, 0]);
  cbox(K, q[0] - 0.21, q[0] + 0.21, q[2] - 0.045, q[2] + 0.045, q[1] - 0.14, q[1] + 0.14, M.gel, 0.03);
  K.quad([[q[0] - 0.185, q[1] - 0.115, q[2] - 0.047], [q[0] + 0.185, q[1] - 0.115, q[2] - 0.047], [q[0] + 0.185, q[1] + 0.115, q[2] - 0.047], [q[0] - 0.185, q[1] + 0.115, q[2] - 0.047]], M.appliance, { face });
  K.quad([[q[0] - 0.17, q[1] - 0.1, q[2] - 0.05], [q[0] + 0.17, q[1] - 0.1, q[2] - 0.05], [q[0] + 0.17, q[1] + 0.1, q[2] - 0.05], [q[0] - 0.17, q[1] + 0.1, q[2] - 0.05]], X.screen, { face, screen: 'chart' });
  K.as('wheel', () => { // black rim on a white hub with three broad spokes
    K.add(new THREE.TorusGeometry(R, 0.018, 8, 52).translate(ht, hy, -WS), X.carbon);
    const at = (r, a, d = 0) => [ht + r * Math.sin(a), hy + r * Math.cos(a), WS + d];
    for (let k = 0; k < 3; k++) { const a = Math.PI / 3 + (k * 2 * Math.PI) / 3; beam(K, at(0.03, a, 0.02), at(R - 0.008, a), 0.055, 0.016, [0, 0, -1], M.gel, 0.006); }
    lathe(K, [ht, hy, WS + 0.045], [[0.06, 0], [0.06, 0.05], [0.045, 0.065], [0, 0.068]], M.gel, 16, [0, 0, -1]);
    paint(K.add(new THREE.TorusGeometry(0.02, 0.004, 5, 12).translate(...V(at(R, 0)).toArray()), X.deco), 'white');                                 // king-spoke mark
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
