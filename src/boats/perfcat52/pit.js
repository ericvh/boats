// Forward cockpit: the moulded console under the mast with its winches, clutch, rope bags and line handling.
// Drawn from three photographs of the example boat (NOTES.md); sizes are scaled on the 0.98 m height of the console.

import { lerp } from '../../kit.js';
import { trace, roundPoly, softSlab, fence, shell, hoop, turned, frame, plate, stick, rect } from './util.js';
import { Y, pitU } from './lines.js';
import { winch, sheave, ring, bank, handle, rope, screws, padeye } from './gear.js';

export const CON = [[0.54, 8.9], [0.7, 9.04], [0.7, 9.13]];       // plan of one corner of the console, [u, s]
const S = 8.9, TOP = 1.972;                                       // aft face, top of the raised plinth

/** Soft black rope bag hanging from its top edge: at(a, d, y) maps width a, stand-off d and height y. Its mouth gapes. */
function bag(K, M, at, w, y0, y1, depth, sag = 0.05, pocket = true) {
  const A = [-1, -0.82, -0.4, 0, 0.4, 0.82, 1], f = [0, 0.06, 0.3, 0.62, 0.9, 1];
  const top = (a) => y1 - sag * (1 - a * a), b = (a, g) => depth * Math.pow(1 - a ** 4, 0.5) * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + 0.75 * (1 - g))), 0.7)) + 0.004;
  const P = f.map((g) => A.map((a) => at(a * w * (1 - 0.05 * (1 - g)), b(a, g) + (g < 0.01 ? -depth * 0.5 : 0), lerp(y0, top(a), g))));
  const c = P[2][3], o = at(0, 0, lerp(y0, y1, 0.3)), face = [c[0] - o[0], 0, -(c[2] - o[2])];
  shell(K, P, face, () => M.cloth.bag);
  const rim = A.map((a) => at(a * w, b(a, 1) + 0.002, top(a)));
  rope(K, rim, M.cloth.cord, 0.007, { n: 8 });
  if (pocket) shell(K, [0.1, 0.36, 0.5].map((g) => [-0.62, -0.3, 0.1, 0.4].map((a) => at(a * w, b(a, g) + (g > 0.4 ? 0.02 : 0.008), lerp(y0, top(a), g)))), face, () => M.cloth.mesh);
}

/** Winch handle: from a along d (unit), black grip with a red ring. */
function crank(K, M, a, d, l = 0.14) {
  const p = (k) => a.map((v, i) => v + d[i] * k);
  K.rod(p(0), p(l), 0.016, M.black, { seg: 8, r2: 0.018 }); K.rod(p(l * 0.9), p(l * 0.95), 0.0195, M.ink.red, { seg: 8 });
  K.rod(p(0.01), [p(0.01)[0], p(0.01)[1] - 0.12, p(0.01)[2] + 0.03], 0.01, M.black, { seg: 6 });
}

export function forwardCockpit(K, M) {
  const y = Y.sole, ink = M.ink, cl = M.cloth, [A, B] = CON;
  K.prism([[-0.42, 7.87], [0.42, 7.87], [1.08, 7.97], [pitU(8.9), 8.9], [pitU(9.1), 9.1], [-pitU(9.1), 9.1], [-pitU(8.9), 8.9], [-1.08, 7.97]], y - 0.05, y, M.teak, { walk: true });
  for (const sd of [-1, 1]) {
    const H = K.side(sd), wallTo = (s0, s1, y0) => K.band([[sd * pitU(s0), y0, s0], [sd * pitU(s1), y0, s1]], [[sd * pitU(s0), Y.foot, s0], [sd * pitU(s1), Y.foot, s1]], M.black, { face: [-sd, 0, 0] });
    wallTo(7.98, 9.13, y); wallTo(9.13, 9.5, 1.85);
    // two steps up to the foredeck: teak set in a black frame, a canvas bag under each in place of a riser
    [[8.64, 8.9, 1.28, [[0.72, 8.64], A, [0.603, 8.955]]], [8.9, 9.13, 1.61, [A, B, [0.7, 9.13]]]].forEach(([a, b, yT, inner], k) => {
      const c = k ? b : b + 0.055, out = [[pitU(c) - 0.004, c], [pitU(a) - 0.004, a]], u0 = inner[0][0], u1 = pitU(a) - 0.004;
      H.prism([...inner, ...out], yT - 0.03, yT - 0.004, M.black);
      const pad = [[u0 + 0.035, a + 0.022], ...inner.slice(1).map(([u, s], i) => [u + (k && i === 0 ? 0.03 : 0.02), s - (k && i === inner.length - 2 ? 0.012 : 0)]), [pitU(c) - 0.026, c - (k ? 0.012 : 0)], [pitU(a) - 0.026, a + 0.022]];
      H.prism(pad, yT - 0.01, yT, M.teak, { walk: true });
      K.quad([[sd * (u0 + 0.01), k ? 1.28 : y, a + 0.05], [sd * u1, k ? 1.28 : y, a + 0.05], [sd * u1, yT - 0.03, a + 0.05], [sd * (u0 + 0.01), yT - 0.03, a + 0.05]], M.black2, { face: [0, 0, 1] });
      const w = (u1 - u0) / 2 - 0.015;
      bag(K, M, (e, d, h) => [sd * (u0 + u1) / 2 + e, h, a + 0.045 - d], w, (k ? 1.28 : y) + 0.008, yT - 0.045, 0.035, 0.075, false);
      if (!k) H.prism([[u0 + 0.012, a + 0.05], [A[0] + 0.012, 8.9], [u1, 8.9], [u1, a + 0.05]], y, yT - 0.03, M.black);
    });
    K.quad([[sd * 0.7, 1.3, 9.13], [sd * pitU(9.13), 1.3, 9.13], [sd * pitU(9.13), 1.93, 9.13], [sd * 0.7, 1.93, 9.13]], M.gel, { face: [0, 0, 1] });
    H.wallU(0.7, 9.04, 9.13, 1.3, 1.93, 1, M.gel);
    // splayed corner with the winch's push button
    K.quad([[sd * A[0], y, A[1]], [sd * B[0], y, B[1]], [sd * B[0], 1.93, B[1]], [sd * A[0], 1.93, A[1]]], M.gel, { face: [sd * 0.66, 0, 0.75] });
    const n = [sd * 0.66, 0, -0.75], btn = [sd * 0.612, 1.74, 8.963];
    turned(K, btn, n, [[0.019, 0], [0.019, 0.005], [0.014, 0.007], [0.013, 0.003], [0, 0.004]], M.steel, 12);

    winch(K, M, [sd * 0.567, TOP, 9.1], 0.125, 0.29);
    // carbon organiser along the edge, stepped down towards the middle, with its sheaves
    const prof = [[8.884, 1.895], [8.884, 1.985], [8.905, 2.006], [9.02, 2.006], [9.05, TOP]];
    const run = [[0.095, 0.5], [0.14, 1], [0.4, 1], [0.425, 0.72]];
    shell(K, run.map(([u, k]) => prof.map(([s, h]) => [sd * u, h > TOP ? lerp(TOP, h, k) : h, s])), [0, 0.6, 0.6], () => M.carbon);
    for (const [u, k] of [run[0], run[3]]) K.prism(prof.slice(0, 4).map(([s]) => [sd * u, s]).concat([[sd * (u + 0.002), 9.02], [sd * (u + 0.002), 8.884]]), 1.895, lerp(TOP, 2.006, k), M.carbon);
    const on = sd < 0 ? [[0.22, 8.955], [0.36, 9.2], [0.86, 9.26]] : [[0.33, 8.955], [0.27, 9.17], [0.22, 9.3]];
    on.forEach(([u, s], i) => sheave(K, M, [sd * u, i ? (u > 0.7 ? 1.93 : TOP) : 2.006, s]));
    const r0 = sd < 0 ? 0.11 : 0.16;
    ring(K, M, [sd * r0, 1.99, 8.88], [sd * (r0 + 0.02), 1.9, 8.855], [sd * 0.3, 0.1, -1], 0.024);

    // framed recess with a tall bag for the tails
    const u0 = 0.115, u1 = 0.49, ya = 1.03, yb = 1.815, hole = roundPoly([[u0, ya], [u1, ya], [u1, yb], [u0, yb]], 0.045);
    const wallsOf = hole.concat([hole[0]]);
    K.band(wallsOf.map(([u, h]) => [sd * u, h, S]), wallsOf.map(([u, h]) => [sd * lerp(u, (u0 + u1) / 2, 0.06), h, S + 0.075]), M.gel2);
    H.sheet(S + 0.075, hole, M.gel2);
    const lip = roundPoly([[u0 - 0.02, ya - 0.02], [u1 + 0.02, ya - 0.02], [u1 + 0.02, yb + 0.02], [u0 - 0.02, yb + 0.02]], 0.06);
    trace(K, lip.map(([u, h]) => [sd * u, h, S]), 0.004, ink.seam, [0, 0, -1], { closed: true });
    screws(K, M, [[u0 - 0.01, 1.2], [u0 - 0.01, 1.62], [u1 + 0.01, 1.2], [u1 + 0.01, 1.62]].map(([u, h]) => [sd * u, h, S]), [0, 0, -1]);
    bag(K, M, (e, d, h) => [sd * 0.3 + e, h, S + 0.045 - d], 0.172, 1.0, 1.72, 0.1, 0.06);
    for (const e of [-0.16, 0.16]) K.rod([sd * 0.3 + e, 1.72, S + 0.02], [sd * 0.3 + e * 0.95, 1.8, S + 0.07], 0.004, cl.cord, { seg: 5 });
    // foot switches in pairs on the sole
    for (const [u, s] of [[0.14, 8.8], [0.235, 8.79]]) turned(K, [sd * u + 0.02, y, s], [0, 1, 0], [[0.036, 0], [0.036, 0.004], [0.028, 0.012], [0, 0.013]], M.black, 12);
    K.rbox(sd * 0.14 - 0.012, sd * 0.235 + 0.04 - 0.02, 8.83, 8.85, y, y + 0.006, M.black, 0.002);
    // a pad eye low on the face and rams standing beside the mast
    padeye(K, M, [sd * 0.06 - 0.03, 1.0, S], [0, 0, -1], 0.014);
    const foot = [sd * 0.17, TOP, 9.2], head = [sd * 0.12, 3.05, 9.16], p = (f) => foot.map((v, i) => lerp(v, head[i], f));
    K.rod(p(0), p(0.06), 0.022, M.steel); K.rod(p(0.05), p(0.5), 0.021, M.black, { seg: 10 }); K.rod(p(0.5), p(0.86), 0.0125, M.steel, { seg: 8 }); K.rod(p(0.86), p(1), 0.018, M.black);
  }

  // aft face, with the two recesses cut out
  const holes = [-1, 1].map((sd) => roundPoly([[0.115, 1.03], [0.49, 1.03], [0.49, 1.815], [0.115, 1.815]], 0.045).map(([u, h]) => [sd * u, h]));
  K.sheet(S, [[-0.54, y], [0.54, y], [0.54, 1.93], [-0.54, 1.93]], M.gel2, { holes });
  fence(K, [[-0.7, 9.0], [-0.55, 8.875], [0.55, 8.875], [0.7, 9.0]], y, y + 0.035, M.gel2); // coved foot
  // raised plinth round the mast
  softSlab(K, roundPoly([[-0.54, 8.9], [0.54, 8.9], [0.695, 9.035], [0.695, 9.3], [0.5, 9.52], [-0.5, 9.52], [-0.695, 9.3], [-0.695, 9.035]], 0.03, 2), 1.925, TOP, M.gel, 0.016);
  K.prism([[-0.1, 8.885], [0.1, 8.885], [0.1, 8.98], [-0.1, 8.98]], 1.93, 1.985, M.carbon);

  // captive winch: a big drum on its side, standing out of a moulded hollow, and its clutch below
  const c = [0.015, 1.66, S];
  turned(K, c, [0, 0, -1], [[0.185, 0], [0.165, 0.016], [0.145, 0.035], [0.1, 0.045]], M.gel2, 18);
  turned(K, [c[0], c[1], S - 0.03], [0, 0, -1], [[0.11, 0], [0.135, 0.012], [0.14, 0.05], [0.135, 0.085], [0.115, 0.11], [0.074, 0.122], [0.066, 0.14], [0.066, 0.185], [0.084, 0.2], [0.1, 0.206], [0.102, 0.232], [0.094, 0.246], [0, 0.246]], M.black, 20);
  hoop(K, [c[0], c[1], S - 0.09], [0, 0, 1], 0.1385, 0.002, ink.grey, { n: 20, seg: 4 });
  hoop(K, [c[0], c[1], S - 0.2], [0, 0, 1], 0.067, 0.004, ink.rubber, { n: 14, seg: 4 });
  turned(K, [c[0], c[1], S - 0.276], [0, 0, -1], [[0.05, 0], [0.05, 0.004], [0.026, 0.006]], ink.dark, 14);
  turned(K, [c[0], c[1], S - 0.28], [0, 0, -1], [[0.02, 0], [0.02, 0.008], [0.009, 0.009], [0.008, 0.002], [0, 0.002]], M.steel, 12);
  K.box(0.0, 0.16, S - 0.05, S, 1.335, 1.362, M.black); screws(K, M, [0.02, 0.06, 0.1, 0.14].map((t) => [t, 1.349, S - 0.05]), [0, 0, -1], 0.008);
  for (const t of [0.045, 0.105]) {
    K.rbox(t - 0.022, t + 0.022, S - 0.075, S, 1.18, 1.33, M.black, 0.015);
    K.rbox(t - 0.016, t + 0.016, S - 0.1, S - 0.06, 1.2, 1.325, ink.rubber, 0.008);
    K.quad([[t - 0.009, 1.225, S - 0.1005], [t + 0.009, 1.225, S - 0.1005], [t + 0.009, 1.285, S - 0.1005], [t - 0.009, 1.285, S - 0.1005]], ink.white, { face: [0, 0, 1] });
  }
  // slotted plates for the line driver, in a rounded recess
  const pl = roundPoly([[-0.055, 0.99], [0.115, 0.99], [0.115, 1.155], [-0.055, 1.155]], 0.02);
  trace(K, pl.map(([t, h]) => [t, h, S]), 0.004, ink.seam, [0, 0, -1], { closed: true });
  for (const t of [-0.025, 0.035, 0.08]) { K.rbox(t - 0.014, t + 0.014, S - 0.012, S, 1.0, 1.145, M.black, 0.004); for (const h of [1.015, 1.072, 1.13]) screws(K, M, [[t, h, S - 0.012]], [0, 0, -1], 0.006); }

  // lines: round the sheaves, over the carbon edge and into the bags
  const over = (t0, s0, t1, t2, mat, dip = 1.56, r) => rope(K, [[t0, 2.03, s0], [lerp(t0, t1, 0.45), 2.035, 8.95], [t1, 2.0, 8.872], [t1 + 0.01, 1.86, 8.845], [t2, 1.72, 8.86], [t2, dip, 8.93]], mat, r, { n: 14 });
  rope(K, [[-0.27, 2.03, 8.96], [-0.35, 2.035, 8.94], [-0.41, 1.99, 8.872], [-0.425, 1.83, 8.84], [-0.41, 1.64, 8.83], [-0.35, 1.55, 8.825], [-0.27, 1.555, 8.825], [-0.2, 1.64, 8.835], [-0.19, 1.69, 8.87], [-0.2, 1.62, 8.92]], cl.blue2, 0.0078, { n: 26 });
  rope(K, [[-0.17, 2.03, 8.97], [-0.25, 2.035, 8.95], [-0.31, 2.0, 8.872], [-0.32, 1.86, 8.842], [-0.3, 1.66, 8.832], [-0.24, 1.6, 8.825], [-0.17, 1.67, 8.84], [-0.16, 1.71, 8.88], [-0.18, 1.62, 8.92]], cl.lime, 0.0072, { n: 24 });
  rope(K, [[-0.37, 1.6, 8.92], [-0.37, 1.69, 8.87], [-0.33, 1.65, 8.83], [-0.26, 1.63, 8.828], [-0.2, 1.68, 8.84], [-0.19, 1.6, 8.92]], cl.lime, 0.0072, { n: 14 });
  over(-0.17, 8.95, -0.27, -0.25, cl.grey); over(-0.22, 9.0, -0.35, -0.3, cl.plum, 1.6);
  over(0.29, 8.97, 0.22, 0.26, cl.blue2); over(0.37, 8.97, 0.3, 0.3, cl.grey); over(0.47, 9.01, 0.45, 0.36, cl.orange); over(0.49, 9.02, 0.47, 0.4, cl.lime);
  rope(K, [[0.13, 1.6, 8.75], [0.2, 1.61, 8.83], [0.24, 1.64, 8.85]], cl.orange);
  rope(K, [[0.045, 1.55, 8.84], [0.045, 1.42, 8.83], [0.045, 1.335, 8.83], [0.045, 1.1, 8.86], [-0.02, 1.06, 8.885]], cl.orange, 0.006, { n: 10 });
  rope(K, [[0.105, 1.56, 8.82], [0.105, 1.42, 8.83], [0.105, 1.335, 8.83], [0.1, 1.15, 8.87], [0.035, 1.08, 8.885]], cl.blue2, 0.006, { n: 10 });
  rope(K, [[-0.13, 1.9, 8.855], [-0.1, 1.83, 8.83], [-0.06, 1.78, 8.83]], cl.cord, 0.008, { n: 6 });
  crank(K, M, [-0.23, 1.44, 8.79], [0.03, 0.99, -0.02]); crank(K, M, [-0.19, 1.36, 8.785], [0.78, -0.5, -0.36]); crank(K, M, [0.25, 1.52, 8.79], [0.97, 0.16, -0.15]);

  // turning blocks either side of the mast foot, halyards and reefing lines up to it
  const yb = TOP + 0.066; bank(K, M, -0.3, yb, 9.1, 5); bank(K, M, 0.11, yb, 9.06, 4);
  [['plum', -0.29, 3.6], ['lime', -0.264, 4.6], ['grey', -0.238, 3.3], ['white', -0.212, 4.2], ['blue2', -0.186, 3.9], ['cord', 0.12, 4.4], ['blue2', 0.146, 3.5], ['orange', 0.172, 4.1], ['white', 0.198, 3.2]].forEach(([c0, t, h]) => {
    const e = [Math.sign(t) * 0.082, h, 9.3 - 0.0726 * (h - 2.02) + 0.02];
    K.rod([t + 0.01, yb + 0.02, (t < 0 ? 9.1 : 9.06) + 0.03], e, 0.0055, cl[c0], { seg: 5, open: true });
    K.rod([t + 0.01, yb - 0.02, (t < 0 ? 9.1 : 9.06) - 0.03], [t * 0.95, TOP + 0.05, 8.98], 0.0055, cl[c0], { seg: 5, open: true });
    K.rbox(e[0] - 0.007, e[0] + 0.007, e[2] - 0.012, e[2] + 0.012, h - 0.045, h + 0.045, M.ink.dark, 0.003);
  });
  // collar round the mast foot and the display beside it
  turned(K, [0, TOP, 9.3], [0, 1, 0], [[0.215, 0], [0.205, 0.03], [0.16, 0.05]], M.black, 20);
  const D = frame([0.2, 2.72, 9.03], [0, -0.08, -1]);
  plate(K, D, -0.09, 0.09, -0.155, 0.155, -0.035, 0.006, M.black, { r: 0.014, back: true }); K.rod([0.06, 2.72, 9.2], [0.2, 2.72, 9.06], 0.014, M.black);
  stick(K, M.pic.mast, D, -0.078, 0.078, -0.14, 0.14, 0.0075);
  [['bsp', 0.049, 0.135], ['awa', -0.044, 0.044], ['hdg', -0.135, -0.049]].forEach(([read, y0, y1]) => K.screens.push({ kind: 'num', read, face: D.n, pts: rect(-0.073, 0.073, y0, y1).map(([x, h]) => D(x, h, 0.009)) }));
}
