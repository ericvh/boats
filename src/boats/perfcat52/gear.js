// Deck hardware, drawn from the photographs of the example boat: winches, sheaves, blocks, cleats, rings, handles, rope.
// All of it is generic in shape and carries no maker's marks.

import { turned, tube, hoop, dial } from './util.js';

/** Axis frame: the point at distance a along the unit vector d from c, all in [t, y, s]. */
const along = (c, d, a) => c.map((v, i) => v + d[i] * a);

/** Self-tailing winch: wide skirt, narrow drum, jaws with a groove, cap with a steel centre. r is the skirt's radius. */
export function winch(K, M, c, r, h, { dir = [0, 1, 0], up = [0, 0, 1], seg = 18 } = {}) {
  turned(K, c, dir, [[0.97, 0], [1, 0.03], [1, 0.24], [0.94, 0.36], [0.72, 0.45], [0.61, 0.49], [0.6, 0.74], [0.79, 0.78], [0.8, 0.82], [0.66, 0.85], [0.66, 0.87], [0.8, 0.9], [0.78, 0.97], [0.66, 1], [0, 1]].map(([a, b]) => [a * r, b * h]), M.black, seg);
  hoop(K, along(c, dir, 0.2 * h), dir, r * 1.003, 0.0018, M.ink.grey, { n: seg, seg: 4 });
  dial(K, M.pic.cap, along(c, dir, h + 0.0015), dir, up, r * 0.5, 12);
}
/** Standing sheave that leads a line round a corner: a low mushroom with a steel bolt. */
export function sheave(K, M, c, r = 0.048, h = 0.06, dir = [0, 1, 0]) {
  turned(K, c, dir, [[1.12, 0], [1.12, 0.12], [0.8, 0.2], [0.72, 0.5], [0.98, 0.74], [1, 0.9], [0.86, 1], [0.3, 1], [0.3, 1.08], [0, 1.08]].map(([a, b]) => [a * r, b * h]), M.black, 12);
  hoop(K, along(c, dir, 0.16 * h), dir, r * 1.0, 0.003, M.steel, { n: 12, seg: 4 });
}
/** Low-friction ring on a lashing, hanging from an eye at a to the ring at b. */
export function ring(K, M, a, b, dir, r = 0.022) {
  hoop(K, b, dir, r, r * 0.42, M.black, { n: 10, seg: 5 });
  const w = a.map((v, i) => v - b[i]), l = Math.hypot(...w), k = r / l, q = b.map((v, i) => v + w[i] * k);
  for (const e of [-0.006, 0.006]) K.rod([a[0] + e, a[1], a[2]], [q[0] + e * 1.8, q[1], q[2]], 0.005, M.ink.rubber, { seg: 5 });
}
/** Row of n turning sheaves on one bolt lying along t, between steel cheeks. */
export function bank(K, M, t, y, s, n, dt = 0.026, r = 0.036) {
  for (let i = 0; i < n; i++) turned(K, [t + i * dt, y, s], [1, 0, 0], [[0, 0], [r, 0], [r, dt * 0.16], [r * 0.76, dt * 0.3], [r * 0.76, dt * 0.5], [r, dt * 0.64], [r, dt * 0.8], [0, dt * 0.8]], M.black, 10);
  const a = t - 0.012, b = t + n * dt + 0.004;
  K.rod([a - 0.008, y, s], [b + 0.008, y, s], 0.008, M.steel, { seg: 6 });
  for (const x of [a, b]) K.prism([[x - 0.003, s - 0.03], [x + 0.003, s - 0.03], [x + 0.003, s + 0.03], [x - 0.003, s + 0.03]], y - r - 0.02, y + 0.016, M.steel);
  K.box(a - 0.02, b + 0.02, s - 0.045, s + 0.045, y - r - 0.026, y - r - 0.014, M.steel);
}
/** Long black horn cleat, fore and aft, turned by yaw radians (to starboard). */
export function cleat(K, M, t, y, s, half = 0.15, yaw = 0) {
  const d = [Math.sin(yaw), 0, Math.cos(yaw)], at = (a, h) => [t + d[0] * a, y + h, s + d[2] * a];
  turned(K, at(0, 0.05), d, [[0, -1], [0.55, -0.97], [0.95, -0.6], [1, 0], [0.95, 0.6], [0.55, 0.97], [0, 1]].map(([r, a]) => [r * 0.015, a * half]), M.black, 8);
  for (const e of [-0.42, 0.42]) K.rod(at(e * half, 0), at(e * half, 0.05), 0.02, M.black, { seg: 8, r2: 0.013 });
}
/** D-handle or grab rail: from a to b, standing off by the vector o, with bent ends and round feet. */
export function handle(K, M, a, b, o, r = 0.011, mat = M.steel, { feet = true, k = 0.1 } = {}) {
  const p = (f, g) => a.map((v, i) => v + (b[i] - v) * f + o[i] * g);
  tube(K, [a, p(0.004, 0.6), p(k * 0.55, 0.95), p(k * 1.4, 1), p(1 - k * 1.4, 1), p(1 - k * 0.55, 0.95), p(0.996, 0.6), b], r, mat, { n: 14, seg: 6 });
  if (feet) { const l = Math.hypot(...o); for (const q of [a, b]) K.rod(q, q.map((v, i) => v + (o[i] / l) * 0.006), r * 2, mat, { seg: 10 }); }
}
/** Folding steel eye on a round base. */
export function padeye(K, M, c, dir = [0, 1, 0], r = 0.018) {
  turned(K, c, dir, [[r * 1.3, 0], [r * 1.3, 0.004], [r * 1.0, 0.007], [0, 0.007]], M.steel, 10);
  const side = Math.abs(dir[1]) > 0.7 ? [0, 0, 1] : [0, 1, 0];
  hoop(K, along(c, dir, r * 0.9), side, r * 0.8, r * 0.22, M.steel, { n: 8, seg: 4 });
}
/** Line of rope through points, in an ink or cloth colour. */
export const rope = (K, pts, mat, r = 0.0065, o = {}) => tube(K, pts, r, mat, { seg: 5, ...o });
/** Screw heads: little steel discs facing dir. */
export function screws(K, M, pts, dir, r = 0.005) { for (const p of pts) turned(K, p, dir, [[r, 0], [r * 0.7, 0.002], [0, 0.002]], M.steel, 6); }
