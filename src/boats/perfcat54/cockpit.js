// Forward cockpit: L-shaped seats, two wheels, the winch console with the steps out to the foredeck.
// Plan traced from the builder's nacelle plans; gear and finishes from the photos listed in NOTES.md.

import * as THREE from 'three';
import { Y, ceilS } from './lines.js';
import { flat, walkRect } from './util.js';
import { tint, stub, lathe, tube, rope, soft, slab, plate, piping, winch, clutches, face, decal, facing, slice, ring } from './bits.js';

const y0 = Y.sole, D = 2.02, S0 = Y.sill - 0.03;       // sole, top of the winch console, top of the dash and coamings

export function forwardCockpit(K, M, W) {
  for (const sd of [-1, 1]) { seats(K, M, W, sd); helm(K, M, W, sd); }
  console_(K, M, W);
  // grab rails on the ceiling, and the rolled-up clear blinds at the openings
  for (const t of [-1.08, 1.08]) { const y = (s) => ceilS(s) - 0.065; K.rod([t, y(7.35), 7.35], [t, y(8.6), 8.6], 0.015, M.black, { seg: 10 }); for (const s of [7.4, 8.0, 8.55]) K.rod([t, y(s), s], [t, ceilS(s), s], 0.011, M.black, { seg: 8 }); }
  for (const [a, b, y, s] of [[0.1, 0.93, ceilS(8.26) - 0.035, 8.26], [0.1, 1.02, Y.sill + 0.06, 8.99]]) { tint(K.rod([a, y, s], [b, y, s], 0.032, W.print, { seg: 12 }), 'offwhite'); for (const t of [a + 0.14, b - 0.14]) K.rod([t - 0.012, y, s], [t + 0.012, y, s], 0.034, M.black, { seg: 12 }); }
}

/** Seat with its lockers; the hull's separate WC is underneath. */
function seats(K, M, W, sd) {
  const seat = y0 + 0.42, f = (t0, t1, s0, s1, a, b, mat, sides) => K.faces(sd * t0, sd * t1, s0, s1, a, b, mat, sides.map((k) => (k === 'in' ? (sd > 0 ? '-t' : '+t') : k))), inb = facing(sd, -1);
  f(1.14, 2.2, 7.06, 7.55, y0, seat, M.gel, ['in', 'top', 'fwd']); f(1.66, 2.2, 7.55, 8.1, y0, seat, M.gel, ['in', 'top', 'fwd']);
  for (const [t0, t1, s0, s1] of [[1.15, 2.1, 7.14, 7.55], [1.65, 2.1, 7.56, 8.08]]) { const a = Math.min(sd * t0, sd * t1), b = Math.max(sd * t0, sd * t1); soft(K, a, b, s0, s1, seat + 0.003, seat + 0.12, W.denim, 0.028); piping(K, W, 'teal', a + 0.01, b - 0.01, s0 + 0.01, s1 - 0.01, seat + 0.11); }
  // back cushions, seamed across
  soft(K, sd * 1.16, sd * 1.66, 7.05, 7.16, seat + 0.12, seat + 0.56, W.denim, 0.035); soft(K, sd * 1.68, sd * 2.2, 7.05, 7.16, seat + 0.12, seat + 0.56, W.denim, 0.035);
  soft(K, sd * 2.08, sd * 2.2, 7.17, 7.61, seat + 0.12, seat + 0.56, W.denim, 0.035); soft(K, sd * 2.08, sd * 2.2, 7.63, 8.06, seat + 0.12, seat + 0.56, W.denim, 0.035);
  for (const y of [0.26, 0.42]) { K.rod([sd * 1.18, seat + y, 7.162], [sd * 2.06, seat + y, 7.162], 0.0035, W.denim, { seg: 4 }); K.rod([sd * 2.078, seat + y, 7.19], [sd * 2.078, seat + y, 8.04], 0.0035, W.denim, { seg: 4 }); }
  // tube brackets that hold the cushions at the ends of the seat
  tube(K, M.black, [[sd * 2.19, seat, 8.085], [sd * 2.19, seat + 0.3, 8.085], [sd * 2.16, seat + 0.4, 8.085], [sd * 2.08, seat + 0.4, 8.085], [sd * 2.05, seat + 0.3, 8.085], [sd * 2.05, seat, 8.085]], 0.011, { n: 18, seg: 7 });
  tube(K, M.black, [[sd * 1.142, seat + 0.05, 7.1], [sd * 1.142, seat + 0.42, 7.1], [sd * 1.142, seat + 0.5, 7.14], [sd * 1.142, seat + 0.42, 7.18], [sd * 1.142, seat + 0.13, 7.18]], 0.011, { n: 16, seg: 7 });
  // loudspeaker and locker doors in the fronts
  tint(stub(K, W.print, [sd * 1.14, y0 + 0.25, 7.22], inb, 0.085, 0.008, { seg: 20 }), 'dark'); face(K, W, 'speaker', [sd * 1.1315, y0 + 0.25, 7.22], inb, 0.074);
  for (const [t, s, w] of [[1.14, 7.42, 0.18], [1.66, 7.83, 0.42]]) { slab(K, W.trim, [sd * t, y0 + 0.21, s], inb, w, 0.3, 0.012); slab(K, M.steel, [sd * (t - 0.012), y0 + 0.29, s], inb, 0.045, 0.045, 0.006); slab(K, M.black, [sd * (t - 0.018), y0 + 0.285, s], inb, 0.03, 0.018, 0.004); }
  for (const [a, b] of [[[1.13, 7.56], [1.13, 7.08]], [[1.67, 7.56], [1.13, 7.56]], [[1.65, 8.1], [1.65, 7.56]]]) K.rod([sd * a[0], seat - 0.012, a[1]], [sd * b[0], seat - 0.012, b[1]], 0.014, M.gel, { seg: 8 }); // rounded edge of the seat moulding
  // coaming outboard of the seat, up to the window sill
  K.quad([[sd * 2.21, seat, 7.04], [sd * 2.21, seat, 8.05], [sd * 2.21, S0, 8.05], [sd * 2.21, S0, 7.04]], M.gel, { face: [-sd, 0, 0] });
  K.quad([[sd * 2.21, S0, 7.04], [sd * 2.7, S0, 7.04], [sd * 2.7, S0, 8.05], [sd * 2.21, S0, 8.05]], M.gel, { face: [0, 1, 0] });
  K.rod([sd * 2.215, S0 - 0.004, 7.05], [sd * 2.215, S0 - 0.004, 8.05], 0.016, M.gel, { seg: 8 });
}

function helm(K, M, W, sd) {
  // dash ahead of the wheel
  const A = [2.21, 8.05], B = [1.86, 8.42], E = [0.95, 8.42], x = (a) => sd * a;
  const v = (p, q, n) => K.quad([[x(p[0]), y0, p[1]], [x(q[0]), y0, q[1]], [x(q[0]), S0, q[1]], [x(p[0]), S0, p[1]]], M.gel, { face: n });
  v(A, B, [-sd, 0, 1]); v(B, E, [0, 0, 1]);
  flat(K, [[2.72, 8.04], A, B, E, [0.95, 9.04], [1.15, 9.04]].map(([t, s]) => [x(t), s]), S0, M.gel);
  K.quad([[x(0.95), D, 8.42], [x(0.95), D, 9.04], [x(0.95), S0, 9.04], [x(0.95), S0, 8.42]], M.gel, { face: [-sd, 0, 0] });
  K.pipe([A, B, E, [0.95, 9.0]].map(([t, s]) => [x(t), S0 - 0.006, s]), 0.016, M.gel, { seg: 8 });
  // instrument pod leaning toward the helmsman: three small displays between dark ends
  const s0 = 8.47, h = 0.135, lean = 0.05, on = (t, f) => [t, S0 + 0.004 + h * f, s0 + lean * f - 0.0015];
  slice(K, M.black, [[s0, S0 - 0.002], [s0, S0 + 0.01], [s0 + lean, S0 + h], [s0 + lean + 0.05, S0 + h], [s0 + 0.16, S0 + 0.02], [s0 + 0.16, S0 - 0.002]], x(1.06), x(1.78));
  for (const [t, live] of [[1.2, 1], [1.42, 0], [1.64, 1]]) {
    const w = 0.085, p = [on(x(t) - w, 0.12), on(x(t) + w, 0.12), on(x(t) + w, 0.92), on(x(t) - w, 0.92)];
    decal(K, W, live ? 'helmlcd' : 'label', p); if (live) K.screen('num', p, [0, 0.3, 1]);
  }
  // open pocket and a switch panel in the face of the dash
  K.box(x(1.08), x(1.5), 8.405, 8.42, S0 - 0.24, S0 - 0.1, M.black); for (const q of [S0 - 0.24, S0 - 0.1]) K.rod([x(1.08), q, 8.408], [x(1.5), q, 8.408], 0.008, M.gel, { seg: 6 });
  plate(K, W, sd > 0 ? 'epanel' : 'start', [x(1.68), S0 - 0.17, 8.42], 'aft', sd > 0 ? 0.13 : 0.18, sd > 0 ? 0.17 : 0.09, 0.012, 'black');
  // wheel: leather-covered rim, five spokes, flanged hub
  const c = [x(1.42), y0 + 0.8, 8.28];
  K.as(sd < 0 ? 'wheel' : 'wheel2', () => {
    tint(K.add(new THREE.TorusGeometry(0.46, 0.017, 8, 44).translate(c[0], c[1], -c[2]), W.print), 'taupe');
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 + 0.3, q = (r, z) => [c[0] + r * Math.sin(a), c[1] + r * Math.cos(a), z]; K.rod(q(0.03, 8.285), q(0.45, 8.28), 0.011, M.steel); K.rod(q(0.428, 8.28), q(0.462, 8.28), 0.0185, M.steel, { seg: 8 }); }
    K.rod([c[0], c[1], 8.42], [c[0], c[1], 8.27], 0.04, M.steel, { seg: 14 }); K.rod([c[0], c[1], 8.272], [c[0], c[1], 8.258], 0.062, M.steel, { seg: 18 }); K.rod([c[0], c[1], 8.258], [c[0], c[1], 8.236], 0.03, M.black, { seg: 14, r2: 0.022 });
  }, { at: c, r: 0.46 });
  K.rod([c[0], c[1], 8.418], [c[0], c[1], 8.396], 0.085, M.steel, { seg: 18 });
  // plotter on its jointed arm
  const p = [x(2.16), S0 + 0.25, 7.95];
  stub(K, M.black, [x(2.42), S0, 8.0], 'up', 0.045, 0.014, { seg: 14 }); K.rod([x(2.42), S0, 8.0], [x(2.42), S0 + 0.1, 8.0], 0.018, M.black); K.rod([x(2.42), S0 + 0.09, 8.0], [x(2.2), S0 + 0.17, 8.01], 0.015, M.black); K.rod([x(2.2), S0 + 0.15, 8.01], [x(2.18), S0 + 0.24, 7.97], 0.015, M.black);
  soft(K, p[0] - 0.205, p[0] + 0.205, 7.935, 7.985, S0 + 0.1, S0 + 0.385, M.black, 0.018); K.box(p[0] - 0.185, p[0] + 0.185, 7.93, 7.937, S0 + 0.12, S0 + 0.365, M.appliance);
  K.screen('chart', [[p[0] - 0.175, S0 + 0.13, 7.93], [p[0] + 0.175, S0 + 0.13, 7.93], [p[0] + 0.175, S0 + 0.355, 7.93], [p[0] - 0.175, S0 + 0.355, 7.93]], [0, 0, 1]);
  if (sd > 0) { // throttles by the starboard seat
    soft(K, 2.3, 2.44, 7.42, 7.66, S0, S0 + 0.05, M.black, 0.02);
    for (const t of [2.335, 2.405]) { K.rod([t, S0 + 0.045, 7.54], [t, S0 + 0.16, 7.585], 0.009, M.steel, { seg: 8 }); soft(K, t - 0.022, t + 0.022, 7.565, 7.62, S0 + 0.15, S0 + 0.19, M.black, 0.012); }
  }
  // winch handle in its white pocket beside the window post
  const q = [x(1.06), 2.26, 8.95]; soft(K, q[0] - 0.045, q[0] + 0.045, 8.91, 8.985, S0 + 0.005, S0 + 0.2, M.gel, 0.012); K.box(q[0] - 0.03, q[0] + 0.03, 8.922, 8.972, S0 + 0.195, S0 + 0.2015, M.black);
  K.rod([q[0], S0 + 0.12, 8.947], [q[0], S0 + 0.29, 8.947], 0.011, M.steel, { seg: 8 }); K.rod([q[0], S0 + 0.285, 8.947], [x(0.97), S0 + 0.285, 8.93], 0.016, M.black, { seg: 8 });
}

/** Centre console with the winches, and the steps through it to the foredeck. */
function console_(K, M, W) {
  K.prism([[-0.95, 8.42], [-0.5, 8.2], [0.22, 8.2], [0.22, 9.04], [-0.95, 9.04]], y0, D, M.gel);
  K.prism([[0.65, 8.2], [0.95, 8.42], [0.95, 9.04], [0.65, 9.04]], y0, D, M.gel);
  for (const p of [[[-0.95, 8.42], [-0.5, 8.2], [0.22, 8.2], [0.22, 8.7]], [[0.65, 8.7], [0.65, 8.2], [0.95, 8.42]]]) K.pipe(p.map(([t, s]) => [t, D - 0.006, s]), 0.018, M.gel, { seg: 8 });
  K.box(0.22, 0.65, 8.7, 9.04, y0, D, M.gel);
  const r = (D - y0) / 3;
  soft(K, 0.225, 0.645, 8.2, 8.455, y0 + r - 0.045, y0 + r, M.gel, 0.014); K.rod([0.435, y0, 8.33], [0.435, y0 + r - 0.04, 8.33], 0.032, M.black, { seg: 14 }); K.rod([0.435, y0, 8.33], [0.435, y0 + 0.012, 8.33], 0.07, M.black, { seg: 16 }); // lowest step: a plate on one leg
  K.box(0.22, 0.65, 8.46, 8.7, y0, y0 + 2 * r, M.gel); K.rod([0.22, y0 + 2 * r - 0.012, 8.462], [0.65, y0 + 2 * r - 0.012, 8.462], 0.014, M.gel, { seg: 8 });
  K.box(0.24, 0.63, 8.22, 8.44, y0 + r, y0 + r + 0.004, W.deck); K.box(0.24, 0.63, 8.48, 8.69, y0 + 2 * r, y0 + 2 * r + 0.004, W.deck);
  K.box(0.12, 0.93, 8.71, 9.0, D, D + 0.004, W.deck);
  walkRect(K, 0.26, 0.61, 8.0, 8.46, y0 + r); walkRect(K, 0.26, 0.61, 8.44, 8.72, y0 + 2 * r); walkRect(K, 0.16, 0.9, 8.7, 9.06, D);
  K.quad([[-0.95, D, 9.035], [0.95, D, 9.035], [0.95, Y.sill, 9.035], [-0.95, Y.sill, 9.035]], M.gel, { face: [0, 0, 1] });

  // four self-tailing winches, a small capstan, two banks of clutches
  for (const [t, s, R, a] of [[-0.6, 8.8, 0.095, 200], [-0.66, 8.47, 0.105, 250], [0.06, 8.33, 0.09, 260], [0.8, 8.5, 0.105, 290]]) winch(K, M, W, t, D, s, R, a);
  lathe(K, M.black, [-0.85, D, 8.86], [[0.065, 0], [0.065, 0.02], [0.045, 0.03]], 16); lathe(K, M.steel, [-0.85, D + 0.028, 8.86], [[0.046, 0], [0.034, 0.02], [0.03, 0.05], [0.04, 0.08], [0.046, 0.09], [0.03, 0.1], [0, 0.102]], 16);
  clutches(K, M, W, -0.16, D, 8.62, 5, 0.054); clutches(K, M, W, -0.19, D, 8.9, 4, 0.054);
  const col = ['ropeBlue', 'ropeGreen', 'ropeFleck', 'ropeRed', 'ropeGrey'];
  for (let i = 0; i < 5; i++) { // halyards and reefs: windscreen, clutch, winch or down into the bag
    const t = -0.268 + i * 0.054; rope(K, W, col[i], [[t * 1.05, D + 0.03, 9.03], [t, D + 0.032, 8.72]], 0.0055, { n: 1 });
    const drop = -0.44 + i * 0.13, low = 1.62 + 0.04 * (i % 3);
    rope(K, W, col[i], [[t, D + 0.03, 8.52], [t * 0.6 + drop * 0.4, D + 0.012, 8.4], [drop, D + 0.019, 8.23], [drop, D + 0.016, 8.195], [drop, D - 0.008, 8.174], [drop + 0.002, D - 0.08, 8.17], [drop + 0.02, low, 8.15]], 0.0055, { n: 18 });
  }
  for (const [i, t] of [[0, -0.36], [3, -0.2], [2, -0.04], [1, 0.1]]) { const c = [t, 1.72, 8.142]; rope(K, W, col[i], [[t - 0.045, 1.55, 8.15], [t - 0.055, 1.72, c[2]], [t - 0.02, 1.8 + 0.02 * (i % 2), c[2] - 0.006], [t + 0.03, 1.8, c[2] - 0.006], [t + 0.055, 1.7, c[2]], [t + 0.04, 1.55, 8.15]], 0.0055, { n: 12, pitch: 0.1 }); }
  // rope bag in front of a dark recess, its mouth edged with tape
  K.box(-0.485, 0.205, 8.19, 8.2, 1.28, 1.86, M.black); soft(K, -0.48, 0.2, 8.118, 8.19, 1.25, 1.66, M.black, 0.02); K.rod([-0.47, 1.655, 8.122], [0.19, 1.655, 8.122], 0.009, W.trim, { seg: 6 }); K.box(-0.146, -0.134, 8.114, 8.12, 1.26, 1.66, W.trim);
  // push-buttons for the electric winches
  const keys = (c, side) => { stub(K, M.black, c, side, 0.038, 0.012, { seg: 16 }); const n = { aft: [0, 0, -1] }[side]; face(K, W, 'keys', c.map((v, i) => v + n[i] * 0.0128), side, 0.031, 16); };
  keys([-0.4, 1.935, 8.2], 'aft'); keys([0.1, 1.935, 8.2], 'aft');
  for (const [t0, s0, t1, s1, f] of [[-0.95, 8.42, -0.5, 8.2, 0.45], [0.65, 8.2, 0.95, 8.42, 0.5]]) { // and on the slanting faces
    const t = t0 + (t1 - t0) * f, s = s0 + (s1 - s0) * f, l = Math.hypot(t1 - t0, s1 - s0), n = [(s1 - s0) / l, 0, -(t1 - t0) / l]; K.rod([t, 1.93, s], [t + n[0] * 0.012, 1.93, s + n[2] * 0.012], 0.038, M.black, { seg: 16 });
    const r2 = [(t1 - t0) / l, (s1 - s0) / l], q = (a, b) => [t + n[0] * 0.0135 + r2[0] * a, 1.93 + b, s + n[2] * 0.0135 + r2[1] * a]; decal(K, W, 'keys', [q(-0.026, -0.024), q(0.026, -0.024), q(0.026, 0.024), q(-0.026, 0.024)]);
  }
  for (const [t, s] of [[-0.8, 8.65], [0.9, 8.85]]) { tint(stub(K, W.print, [t, D + 0.0005, s], 'up', 0.03, 0.006, { seg: 14 }), 'dark'); ring(K, M.steel, [t, D + 0.006, s], 'up', 0.03, 0.004, 14, 5); }
}
