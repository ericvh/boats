// Spars, standing rigging, stowed sails, pulpits and lifelines.

import { Do, sheer, topY, trunkEdge } from './lines.js';
import { V, spar, mix, pl, disc } from './util.js';

const MAST = { s0: 4.42, y0: 1.45, s1: 4.36, y1: 10.06 };
export const mastS = (y) => mix(MAST.s0, MAST.s1, (y - MAST.y0) / (MAST.y1 - MAST.y0));

export function buildRig(K, M, C) {
  const W = 0.0032, GN = 2.4;                                          // wire radius; boom height
  // mast step, mast, boom
  K.box(-0.09, 0.09, 4.33, 4.51, 1.44, 1.462, M.alu);
  spar(K, [0, MAST.y0, MAST.s0], [0, MAST.y1, MAST.s1], 0.0425, 0.0625, M.alu, 20);
  K.box(-0.04, 0.04, 4.2, 4.46, 10.05, 10.075, M.alu);
  K.as('boom', () => { spar(K, [0, GN, 4.34], [0, GN, 1.19], 0.037, 0.05, M.alu); });
  K.box(-0.02, 0.02, 4.3, 4.37, GN - 0.04, GN + 0.04, M.steel);
  // spreaders
  for (const sd of [-1, 1]) {
    const ys = 5.8, sm = mastS(ys), tip = [sd * 0.76, ys + 0.03, sm - 0.04], hd = [sd * 0.03, 9.98, mastS(9.98)];
    K.rod([sd * 0.04, ys, sm], tip, 0.016, M.alu, { r2: 0.011 });
    const cp = (t, s) => [sd * t, sheer(s) + 0.012, s];
    const shroud = (a, b) => { K.rod(a, b, W, M.steel, { seg: 5 }); turnbuckle(K, M, a, b); };
    shroud(cp(0.96, 4.44), tip); K.rod(tip, hd, W, M.steel, { seg: 5 });
    shroud(cp(0.985, 4.03), [sd * 0.04, 5.66, sm - 0.03]);
    shroud(cp(0.88, 4.87), [sd * 0.04, 5.66, sm + 0.04]);
    for (const [t, s] of [[0.96, 4.44], [0.985, 4.03], [0.88, 4.87]]) K.box(sd * (t - 0.02), sd * (t + 0.02), s - 0.03, s + 0.03, sheer(s) - 0.002, sheer(s) + 0.014, M.steel);
  }
  // backstay, forestay under the furled genoa, topping lift
  K.rod([0.1, 1.0, 0.02], [0, 10.05, 4.22], W, M.steel, { seg: 5 });
  turnbuckle(K, M, [0.1, 1.0, 0.02], [0, 10.05, 4.22]);
  const f0 = [0, 1.24, 7.53], f1 = [0, 10.0, 4.46], on = (f) => f0.map((v, i) => mix(v, f1[i], f));
  K.rod(f0, f1, W, M.steel, { seg: 5 });
  K.rod(on(0.018), on(0.03), 0.06, M.black, { seg: 16 });
  K.as('jibStow', () => { K.rod(on(0.05), on(0.3), 0.03, C.cover, { r2: 0.052, seg: 12 }); });
  K.as('jibStow', () => { K.rod(on(0.3), on(0.92), 0.052, C.cover, { r2: 0.018, seg: 12 }); });
  K.as('mainStow', () => { K.rod([0, GN + 0.05, 1.22], [0, 10.03, 4.28], 0.002, M.rope, { seg: 4 }); });

  // flaked mainsail under its cover
  const h = pl([[1.3, 0.13], [2.5, 0.2], [3.6, 0.28], [4.28, 0.4]]), w = pl([[1.3, 0.055], [2.5, 0.09], [4.1, 0.11], [4.28, 0.085]]);
  const ss = [1.27, 1.3, 1.6, 2.0, 2.5, 3.0, 3.6, 3.9, 4.1, 4.28, 4.42], N = 14;
  K.as('mainStow', () => { K.grid(ss.map((s, i) => {
    const k = i === 0 || i === ss.length - 1 ? 0.03 : 1, row = [];
    for (let j = 0; j <= N; j++) { const a = (j / N) * Math.PI * 2; row.push(V(k * w(s) * Math.sin(a) * (1 - 0.35 * Math.max(0, -Math.cos(a))), GN - 0.07 + (h(s) + 0.07) * (0.5 - 0.5 * Math.cos(a) * (i ? 1 : 0.1)), s)); }
    return row;
  }), C.cover, { face: [1, 0, 0] }); });

  // mainsheet to the traveller
  K.as('boom', () => { K.box(-0.02, 0.02, 1.28, 1.34, GN - 0.11, GN - 0.04, M.black); });
  K.as('mainStow', () => { for (const d of [-0.016, 0, 0.016]) K.rod([d, 1.1, 0.07], [d, GN - 0.1, 1.31], 0.005, M.rope, { seg: 5 }); });
  // halyard winches on the cabin top with their cleats
  for (const sd of [-1, 1]) {
    const y = topY(4.2, 0.35);
    disc(K, sd * 0.36, topY(4.28, 0.36) - 0.003, 4.28, 0.04, 0.02, M.steel); disc(K, sd * 0.36, topY(4.28, 0.36) + 0.017, 4.28, 0.028, 0.06, M.steel);
  }

  guardRails(K, M);
}

function turnbuckle(K, M, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), p = (d) => a.map((v, i) => v + ((b[i] - v) * d) / L);
  K.rod(p(0), p(0.2), 0.008, M.steel, { seg: 8 });
}

function guardRails(K, M) {
  const R = 0.0125;
  // stern pulpit: one rail at lifeline height on four legs (traced from the profile)
  const rail = [];
  for (const sd of [-1, 1]) {
    const P = [[0.82, 1.6, 0.67], [0.77, 1.6, 0.3], [0.71, 1.6, 0.0], [0.6, 1.6, -0.13], [0.42, 1.6, -0.19]];
    for (let i = 0; i < P.length - 1; i++) K.rod([sd * P[i][0], P[i][1], P[i][2]], [sd * P[i + 1][0], P[i + 1][1], P[i + 1][2]], R, M.steel);
    K.rod([sd * 0.82, 1.6, 0.67], [sd * (Do(0.55) - 0.07), sheer(0.5), 0.52], R, M.steel);
    K.rod([sd * 0.71, 1.6, 0.0], [sd * (Do(0.03) - 0.07), 1.0, 0.04], R, M.steel);
    rail.push([sd * 0.42, 1.6, -0.19]);
    // stanchions, 22 in
    const st = [[2.44, 0], [3.77, 0], [5.08, 0]].map(([s]) => [sd * (Do(s) - 0.075), sheer(s), s]);
    const tops = st.map(([t, y, s]) => [t + sd * 0.01, y + 0.56, s]);
    st.forEach((b, i) => { K.rod(b, tops[i], R, M.steel); disc(K, b[0], b[1] - 0.002, b[2], 0.035, 0.012, M.steel); });
    const line = [[sd * 0.82, 1.6, 0.67], ...tops, [sd * 0.14, 1.24, 7.42]];
    for (let i = 0; i < line.length - 1; i++) K.rod(line[i], line[i + 1], 0.003, M.steel, { seg: 5 });
    // bow pulpit
    const a = [sd * (Do(6.5) - 0.075), sheer(6.5), 6.5], b = [sd * (Do(7.38) - 0.06), sheer(7.38), 7.38];
    const A = [sd * 0.47, 1.72, 6.85], B = [sd * 0.23, 1.785, 7.7];
    K.rod(a, A, R, M.steel); K.rod(b, B, R, M.steel);
    K.pipe([A, [sd * 0.37, 1.755, 7.3], B, [sd * 0.14, 1.798, 7.95], [0, 1.8, 8.04]], R, M.steel);
    for (const p of [a, b]) disc(K, p[0], p[1] - 0.002, p[2], 0.03, 0.01, M.steel);
  }
  K.rod(rail[0], rail[1], R, M.steel);
  // running lights
  K.box(-0.03, 0.03, 8.0, 8.07, 1.74, 1.79, M.black);
}
