// Mast, boom and rigging. The masthead's height is published (22.9 m with what stands on it), as are the sail areas; the mast is set well
// aft (YACHT). Its place, its rake, the boom, the forestay and the chainplates are traced from the builder's side profile; the spreaders are estimated.

import { lerp } from '../../kit.js';
import { Y, sheer, Do, MAST } from './lines.js';
import { filletAll, tube, lathe, plate, rounded, block, solid, loft } from '../cruisingcat48/parts.js';

export const NECK = [0, 4.72, 7.44], CLEW = [0, 5.2, 0.65], TACK = [0, 2.15, 13.45], HOUND = 19.9, CHAIN = 5.15;
const HEAD = 22.65;

export function buildRig(K, M) {
  const R = Y.top, at = (h, d = 0) => { const f = (h - R) / (HEAD - R); return [0, h, lerp(MAST[0], MAST[1], f) + d]; };
  const dark = M.satin(0x4a5055), wire = (a, b, r = 0.006) => K.rod(a, b, r, dark, { seg: 5 });
  const oval = (h, k) => { const c = at(h); return Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return [Math.sin(a) * 0.108 * k, h, c[2] + Math.cos(a) * 0.17 * k]; }); };
  loft(K, [oval(R, 1), oval(19, 1), oval(HEAD, 0.72)], M.alu, [0, 1]);
  K.rod(at(4.6, -0.17), at(22.4, -0.14), 0.013, M.black, { seg: 5 });
  solid(K, filletAll([[-0.26, 7.47], [0.26, 7.47], [0.26, 8.03], [-0.26, 8.03]], 0.12), [[0, R], [0, R + 0.03], [0.03, R + 0.05]], M.alu, [0, 1]);
  for (const t of [-0.2, 0.2]) { block(K, M, t, R + 0.09, 7.57, 0.035); block(K, M, t, R + 0.09, 7.89, 0.035); K.rod([t * 0.6, R + 0.09, 7.65], [t * 0.5, 4.5, 7.6], 0.006, M.navyRope, { seg: 4 }); }
  for (const t of [-0.06, 0, 0.06]) K.box(t - 0.015, t + 0.015, at(4.3)[2] - 0.178, at(4.3)[2] - 0.1, 4.1, 4.32, M.black);                              // halyard exits
  { const r = at(9.6, 0.3); K.box(-0.05, 0.05, r[2] - 0.2, r[2] + 0.12, 9.46, 9.5, M.white); lathe(K, 0, 9.5, r[2] + 0.08, [[0.26, 0], [0.3, 0.05], [0.3, 0.14], [0.24, 0.21], [0.1, 0.24], [0, 0.245]], M.gel, 18); }   // radar
  const mh = at(HEAD)[2]; K.box(-0.09, 0.09, mh - 0.2, mh + 0.2, HEAD - 0.02, HEAD + 0.01, M.black); K.rod([0.05, HEAD, mh - 0.12], [0.05, SPEAK, mh - 0.12], 0.006, M.black, { seg: 5 });
  K.rod([0, HEAD, mh + 0.2], [0, HEAD + 0.03, mh + 0.62], 0.008, M.black, { seg: 5 }); K.rod([0, HEAD + 0.03, mh + 0.62], [0, HEAD + 0.07, mh + 0.62], 0.03, M.black, { seg: 8 }); K.rod([-0.05, HEAD, mh], [-0.05, HEAD + 0.08, mh], 0.03, M.white, { seg: 8 });
  for (const h of [8.8, 14.4]) { const p = at(h, 0.18); K.box(-0.04, 0.04, p[2] - 0.02, p[2] + 0.05, h, h + 0.07, M.black); }

  const up = (s) => lerp(NECK[1], CLEW[1], (NECK[2] - s) / (NECK[2] - CLEW[2]));
  K.as('boom', () => {
    const sec = (s, k) => rounded(-0.095 * k, 0.095 * k, -0.15 * k, 0.15 * k, 0.07 * k, 2).map(([x, y]) => [x, up(s) + y, s]);
    loft(K, [sec(7.34, 0.9), sec(6.9, 1), sec(1.05, 1), sec(0.67, 0.86)], M.alu, [1, 1]);
    K.box(-0.06, 0.06, 7.28, 7.48, NECK[1] - 0.07, NECK[1] + 0.07, M.black); K.rod([0, NECK[1] - 0.17, 7.44], [0, NECK[1] + 0.17, 7.44], 0.022, M.steel, { seg: 8 });
    K.box(-0.075, 0.075, 0.62, 0.68, up(0.65) - 0.09, up(0.65) + 0.09, M.black);
    for (const s of [0.9, 1.25, 4]) for (const t of [-0.045, 0.045]) block(K, M, t, up(s) - 0.19, s, 0.035);
    K.rod([0, up(5.6) - 0.16, 5.6], [0, 3.72, 7.45], 0.02, M.steel, { seg: 7 }); block(K, M, 0, up(5.6) - 0.18, 5.6, 0.04);                                // rod vang
  });
  K.as('mainStow', () => {                               // sail in its bag, a wedge open along the top, with the lazy jacks
    const st = [7.34, 6.9, 5.9, 4.8, 3.7, 2.6, 1.6, 1], tall = (s) => lerp(0.36, 0.84, ((s - 1) / 6.34) ** 1.15);
    const ring = (s) => { const y = up(s) + 0.1, h = tall(s), w = lerp(0.14, 0.2, (s - 1) / 6.4), half = [[0.03, h], [0.075, h - 0.02], [w * 0.85, h * 0.62], [w, h * 0.3], [w * 0.8, 0.03], [0.07, -0.01]]; return [...half, ...half.slice().reverse().map(([x, d]) => [-x, d])].map(([x, d]) => [x, y + d, s]); };
    loft(K, st.map(ring), M.canvas, [1, 1]); K.pipe(st.map((s) => [0, up(s) + 0.095 + tall(s), s]), 0.02, M.sail, { seg: 5 });
    for (const s of [6.4, 5.2, 4.1, 3, 1.9]) { const r = ring(s).map(([x, y, q]) => [x * 1.02, y, q]); K.pipe(r.slice(1, 6), 0.008, M.black, { seg: 4 }); K.pipe(r.slice(6, 11), 0.008, M.black, { seg: 4 }); }
    for (const sd of [-1, 1]) { const j = [sd * 0.3, 7.9, 4.5]; K.rod(at(12.9), j, 0.004, M.navyRope, { seg: 4 }); for (const s of [6, 3.7, 1.7]) K.rod(j, [sd * 0.17, up(s) + 0.35, s], 0.004, M.navyRope, { seg: 4 }); }
    for (const [t, s] of [[-0.045, 0.9], [0.045, 0.9], [-0.045, 1.25], [0.045, 1.25]]) K.rod([t, up(s) - 0.2, s], [t * 1.2, R + 0.18, 0.8], 0.0065, M.navyRope, { seg: 5 });                // mainsheet
  });
  K.as('car_main', () => { for (const t of [-0.05, 0.05]) block(K, M, t, R + 0.19, 0.8, 0.035); });

  for (const sd of [-1, 1]) {
    const u = Do(CHAIN), yS = sheer(CHAIN), spr = [[9.6, 1.25, 0.72], [14.9, 1.12, 0.62]], tip = spr.map(([h, w, d]) => [sd * w, h + 0.05, at(h)[2] - d]);
    plate(K, [sd * (u + 0.004), yS - 0.24, CHAIN - 0.085], [0, 0, 1], [0, 1, 0], rounded(0, 0.17, 0, 0.36, 0.075), sd * -0.012, M.steel);
    spr.forEach(([h], i) => K.rod(at(h), tip[i], 0.034, M.alu, { seg: 8, r2: 0.024 }));
    const cap = [sd * u, yS + 0.09, CHAIN - 0.05], low = [sd * u, yS + 0.09, CHAIN + 0.05];
    for (const [a, b, r] of [[cap, tip[0], 0.0065], [tip[0], tip[1], 0.006], [tip[1], at(HOUND - 0.1), 0.006], [low, at(9.5), 0.0065], [tip[0], at(14.7), 0.005]]) wire(a, b, r);
    for (const [a, b] of [[cap, tip[0]], [low, at(9.5)]]) { const n = Math.hypot(...a.map((v, i) => b[i] - v)), p = (d) => a.map((v, i) => v + ((b[i] - v) * d) / n); K.rod(p(0.04), p(0.36), 0.013, M.steel, { seg: 7 }); K.rod(p(-0.05), p(0.06), 0.016, M.steel, { seg: 7 }); }
    // genoa track on the roof (YACHT: its leads are on the coachroof), with its car
    K.box(sd * 1.72, sd * 1.755, 5.75, 7.4, R + 0.008, R + 0.024, M.black);
    K.as(sd < 0 ? 'car_p' : 'car_s', () => { K.rbox(sd * 1.69, sd * 1.785, 6.32, 6.48, R + 0.024, R + 0.068, M.black, 0.01); block(K, M, sd * 1.738, R + 0.108, 6.4, 0.04); });
  }

  // forestay from the middle of the forward beam, the genoa rolled on it, its drum and line
  const hound = at(HOUND, 0.14), along = (f) => TACK.map((v, i) => v + (hound[i] - v) * f); wire(TACK, hound);
  K.as('jibStow', () => {
    K.rod(along(0.04), along(0.5), 0.09, M.sail, { seg: 12, r2: 0.074 }); K.rod(along(0.5), along(0.95), 0.074, M.sail, { seg: 12, r2: 0.036 });
    const ax = along(1).map((v, i) => v - TACK[i]), n = Math.hypot(...ax), u = ax.map((v) => v / n), e = [1, 0, 0], g = [0, -u[2], u[1]], N = 96;
    K.pipe(Array.from({ length: N + 1 }, (_, i) => { const f = i / N, c = along(lerp(0.045, 0.9, f)), a = f * 24 * Math.PI, r = lerp(0.088, 0.044, f); return c.map((v, k) => v + (e[k] * Math.cos(a) + g[k] * Math.sin(a)) * r); }), 0.016, M.canvas, { seg: 4 });
  });
  for (const [a, b, r, m] of [[0.004, 0.008, 0.1, M.black], [0.008, 0.017, 0.07, M.navyRope], [0.017, 0.021, 0.1, M.black], [0.021, 0.026, 0.045, M.alu], [0.026, 0.04, 0.06, M.alu]]) K.rod(along(a), along(b), r, m, { seg: 13 });
  tube(K, [along(0.013), [0.6, sheer(12) + 0.08, 12.6], [2.3, sheer(11) + 0.08, 11.5], [2.95, sheer(9) + 0.05, 9.2], [2.95, sheer(5) + 0.06, 5.0]], 0.006, M.navyRope, { seg: 4 });
}
const SPEAK = 22.89;                                     // tip of the aerial: the published height
