// Fittings of the cabins and heads, drawn from the builder's photographs of the example boat (aft cabins) and from the
// builder's 360-degree tour of the Performance cat 52, which shares the hull interiors (heads, forward cabin). See NOTES.md.
// Everything is in boat coordinates [t, y, s]; frames come from util.frame.

import { roundPoly, shell, fan, turned, tube, rect, dial, decal, trace } from './util.js';

/** Upright solid on an ellipse: prof [[k, h], ...] from the bottom up scales the half-axes a (along t) and b (along s). */
export function oval(K, c, a, b, prof, mat, n = 16) {
  const rows = prof.map(([k, h]) => { const r = []; for (let i = 0; i <= n; i++) { const q = (6.28319 * i) / n; r.push([c[0] + Math.cos(q) * a * k, c[1] + h, c[2] + Math.sin(q) * b * k]); } return r; });
  shell(K, rows, [1, 0, 0], () => mat, { out: true });
}

/** Rounded oblong outline [[t, s], ...] of half-sizes a by b about (t, s). */
export const oblong = (t, s, a, b, r) => roundPoly(rect(t - a, t + a, s - b, s + b), r, 3);

/** Basin moulded into a top at height y: an oblong of half-sizes a (along t) and b (along s), d deep, with its drain. */
export function basin(K, M, t, y, s, a, b, d, r = 0.07) {
  const rings = [[1, 0], [0.97, 0.3], [0.9, 0.62], [0.76, 0.88], [0.52, 1]].map(([k, h]) => { const p = oblong(t, s, a * k, b * k, r * k); return [...p, p[0]].map(([u, v]) => [u, y - h * d, v]); });
  shell(K, rings, [0, 1, 0], () => M.ceramic);
  fan(K, rings[rings.length - 1].slice(1), M.ceramic, [0, 1, 0]);
  dial(K, M.pic.drain, [t, y - d + 0.002, s], [0, 1, 0], [0, 0, 1], 0.022, 10);
}

/** Single-lever mixer standing on a top at c, its spout reaching along the unit vector [dt, ds]. */
export function mixer(K, M, c, [dt, ds], reach = 0.13) {
  const [t, y, s] = c;
  turned(K, c, [0, 1, 0], [[0.024, 0], [0.024, 0.004], [0.018, 0.01], [0.016, 0.12], [0.019, 0.14], [0.019, 0.165], [0.012, 0.172], [0, 0.172]], M.steel, 10);
  K.rod([t + dt * 0.01, y + 0.148, s + ds * 0.01], [t + dt * reach, y + 0.132, s + ds * reach], 0.0085, M.steel, { seg: 8 });
  K.rod([t, y + 0.17, s], [t - dt * 0.07, y + 0.19, s - ds * 0.07], 0.005, M.steel, { seg: 6 });
}

/** Pump bottle of hand soap or lotion, amber or white. */
export function bottle(K, M, c, mat, h = 0.15) {
  turned(K, c, [0, 1, 0], [[0.03, 0], [0.032, 0.01], [0.032, h * 0.8], [0.012, h * 0.9], [0.012, h], [0, h]], mat, 8);
  K.rod([c[0], c[1] + h, c[2]], [c[0], c[1] + h + 0.04, c[2]], 0.006, M.steel, { seg: 6 });
}

/**
 * Toilet against a wall at u along t (sd: side, dir +1 or -1: the way the pan faces along t), centred at s:
 * a low moulded housing over the cistern with its flush plate, an oval pan on a pedestal, seat and closed lid.
 */
export function toilet(K, M, sd, u, s, dir, y0) {
  const T = (x) => sd * (u + dir * x);
  K.rbox(T(0), T(0.17), s - 0.21, s + 0.21, y0, y0 + 0.8, M.ceramic, 0.03);
  const e = 0.05 * sd * dir;
  decal(K, M.pic.flush, [[T(0.172), y0 + 0.62, s - e], [T(0.172), y0 + 0.62, s + e], [T(0.172), y0 + 0.7, s + e], [T(0.172), y0 + 0.7, s - e]]);
  const c = [T(0.39), y0, s];
  oval(K, c, 0.22, 0.175, [[0.5, 0], [0.52, 0.02], [0.55, 0.16], [0.72, 0.28], [0.93, 0.35], [1, 0.375]], M.ceramic, 18);
  oval(K, [T(0.395), y0 + 0.378, s], 0.225, 0.18, [[1, 0], [1, 0.02], [0.96, 0.024]], M.ceramic, 18);           // seat
  oval(K, [T(0.4), y0 + 0.403, s], 0.215, 0.172, [[1, 0], [1, 0.012], [0.93, 0.026], [0, 0.032]], M.ceramic, 18); // lid
  K.box(T(0.17), T(0.2), s - 0.05, s + 0.05, y0 + 0.39, y0 + 0.43, M.steel);                                       // hinge block
}

/** Shower set on a wall: at is a frame on the wall at floor level (x across, y up, z out of the wall). Rail, mixer, hand set, overhead rose. */
export function shower(K, M, at, arm = 0.3) {
  const P = (x, y, z) => at(x, y, z);
  K.rod(P(0, 1.12, 0.035), P(0, 1.9, 0.035), 0.011, M.steel, { seg: 8 });
  for (const y of [1.12, 1.9]) K.rod(P(0, y, 0), P(0, y, 0.04), 0.013, M.steel, { seg: 8 });
  turned(K, P(0, 1.04, 0), at.dir, [[0.045, 0], [0.045, 0.012], [0.03, 0.03], [0.026, 0.07], [0, 0.07]], M.steel, 12);
  K.rod(P(0, 1.04, 0.06), P(0.07, 1.02, 0.07), 0.006, M.steel, { seg: 6 });
  // overhead rose on an arm from the top of the rail
  K.rod(P(0, 1.9, 0.035), P(0, 1.93, arm), 0.01, M.steel, { seg: 8 });
  turned(K, P(0, 1.925, arm), [0, -1, 0], [[0.1, 0], [0.1, 0.006], [0.06, 0.016], [0, 0.018]], M.steel, 16);
  // hand set clipped to the rail, and its hose
  K.rod(P(0, 1.48, 0.06), P(0, 1.67, 0.075), 0.013, M.steel, { seg: 8 });
  turned(K, P(0, 1.67, 0.075), at.dir, [[0.04, 0], [0.04, 0.012], [0, 0.016]], M.steel, 12);
  tube(K, [P(0, 1.0, 0.05), P(0.04, 0.84, 0.07), P(0.09, 0.74, 0.08), P(0.06, 0.95, 0.08), P(0, 1.48, 0.06)], 0.007, M.steel, { seg: 5, n: 16 });
}

/** Opening port in a hull window: a rounded black frame on the inside of the pane, with its two catches. */
export function port(K, M, sd, tAt, s0, s1, y0, y1) {
  const q = roundPoly(rect(s0, s1, y0, y1), 0.065, 3), P = (off) => [...q, q[0]].map(([s, y]) => [sd * (tAt(s, y) - off), y, s]);
  tube(K, P(0.012), 0.012, M.black, { closed: true, n: 28, seg: 4 });
  trace(K, P(0.024), 0.007, M.ink.grey, [-sd, 0, 0], { closed: true, lift: 0 });
  for (const s of [s0 + 0.1, s1 - 0.1]) { const y = y1 - 0.01; K.rod([sd * (tAt(s, y) - 0.012), y, s], [sd * (tAt(s, y) - 0.045), y - 0.018, s], 0.008, M.black, { seg: 6 }); }
}

/** Pilaster on the hull lining between two windows: lin(s, y) is the lining, d how far the pilaster stands in. */
export function pilaster(K, sd, lin, s0, s1, y0, y1, d, mat) {
  const ys = [y0, (y0 + y1) / 2, y1], R = (s, e) => ys.map((y) => [sd * (lin(s, y) - e), y, s]);
  K.band(R(s0, d), R(s1, d), mat, { face: [-sd, 0, 0] });
  K.band(R(s0, 0), R(s0, d), mat, { face: [0, 0, 1] }); K.band(R(s1, 0), R(s1, d), mat, { face: [0, 0, -1] });
  K.quad([[sd * lin(s0, y1), y1, s0], [sd * (lin(s0, y1) - d), y1, s0], [sd * (lin(s1, y1) - d), y1, s1], [sd * lin(s1, y1), y1, s1]], mat, { face: [0, 1, 0] });
}
