// Rig: raked mast with the mainsail furled inside it, three pairs of swept spreaders, two backstays, boom without a bag,
// self-tacking jib furled in its brown sleeve on the forestay. From the builder's side view and photographs.

import { sheer, MAST, mastS } from './lines.js';
import { crown, roofY } from './deck.js';
import { roundPoly } from '../cruisingcat50/util.js';
import { tube, loft, bar, lathe, disc, slab } from '../cruisingcat51/fittings.js';
import { SAILING } from '../../sail/specs.js';

export function buildRig(K, M) {
  const S = SAILING.explorercat48, [y0, s0] = MAST.foot, [y1, s1] = MAST.head, wire = (a, b, r = 0.006) => K.rod(a, b, r, M.steel, { seg: 5 });
  const oval = (y, a, b) => Array.from({ length: 16 }, (_, i) => { const q = (i / 16) * Math.PI * 2; return [a * Math.cos(q), y, mastS(y) + b * Math.sin(q)]; });
  loft(K, [y0, 12, 20, y1].map((y) => oval(y, y > 21 ? 0.09 : 0.115, y > 21 ? 0.15 : 0.19)), M.spar);
  K.box(-0.16, 0.16, s0 - 0.24, s0 + 0.24, crown(s0), y0 + 0.02, M.alu);
  bar(K, [0, 4.4, mastS(4.4) - 0.19], [0, 23.6, mastS(23.6) - 0.155], 0.03, 0.012, M.black);          // slot the sail comes out of
  // masthead
  K.box(-0.05, 0.05, s1 - 0.34, s1 + 0.24, y1, y1 + 0.06, M.alu); lathe(K, [0, y1 + 0.06, s1 + 0.1], [[0.035, 0], [0.035, 0.09], [0, 0.11]], M.lamp, 10);
  K.rod([0.06, y1 + 0.05, s1 - 0.2], [0.06, y1 + 0.62, s1 - 0.42], 0.007, M.black, { seg: 5 }); disc(K, [0.06, y1 + 0.62, s1 - 0.42], 0.06, 0.03, M.black);
  K.rod([-0.06, y1 + 0.05, s1 - 0.2], [-0.06, y1 + 0.95, s1 - 0.2], 0.005, M.gloss, { seg: 5 });
  // spreaders, shrouds to the deck edge abreast of the mast, and backstays to the corners of the roof
  const lv = [[8.2, 1.35], [13.3, 1.15], [18.4, 0.85]];
  for (const sd of [-1, 1]) {
    const tip = lv.map(([y, w]) => [sd * w, y + 0.06, mastS(y) - 0.1]), root = (y) => [sd * 0.1, y, mastS(y)], foot = [sd * 3.7, sheer(8.55) + 0.03, 8.55], foot2 = [sd * 3.7, sheer(8.8) + 0.03, 8.8];
    lv.forEach(([y], i) => bar(K, [sd * 0.08, y, mastS(y)], tip[i], 0.13, 0.03, M.spar, 0.012));
    wire(foot, tip[0], 0.007); wire(tip[0], tip[1]); wire(tip[1], tip[2]); wire(tip[2], root(y1 - 0.3));
    wire(foot2, root(8.05)); wire(tip[0], root(13.15)); wire(tip[1], root(18.25));
    for (const f of [foot, foot2]) lathe(K, f, [[0.013, 0], [0.013, 0.3], [0.008, 0.34]], M.steel, 8);
    const b = [sd * 3.36, roofY(3.36, 0.92), 0.92]; wire([sd * 0.03, y1, s1 - 0.32], b); lathe(K, b, [[0.03, 0], [0.012, 0.06], [0.012, 0.4], [0.006, 0.44]], M.steel, 8);
  }
  // on the front of the mast just above the first spreaders: a small platform to stand on with its guard, a camera under it, the radar above
  const sm = mastS(8.35) + 0.17, yp = 8.35;
  slab(K, roundPoly([[-0.12, sm], [0.12, sm], [0.23, sm + 0.2], [0.2, sm + 0.5], [-0.2, sm + 0.5], [-0.23, sm + 0.2]], 0.07), yp, yp + 0.03, M.gloss, 0.008); bar(K, [0, yp - 0.22, sm], [0, yp, sm + 0.34], 0.05, 0.02, M.gloss);
  tube(K, [[-0.19, yp + 0.03, sm + 0.24], [-0.2, yp + 0.72, sm + 0.2], [-0.19, yp + 0.76, sm + 0.5], [0.19, yp + 0.76, sm + 0.5], [0.2, yp + 0.72, sm + 0.2], [0.19, yp + 0.03, sm + 0.24]], 0.016, M.gloss, { bend: 0.1, seg: 7 });
  for (const sd of [-1, 1]) { K.rod([sd * 0.17, yp + 0.03, sm + 0.47], [sd * 0.18, yp + 0.76, sm + 0.5], 0.014, M.gloss, { seg: 6 }); K.rod([sd * 0.2, yp + 0.72, sm + 0.2], [sd * 0.08, yp + 0.6, sm - 0.02], 0.014, M.gloss, { seg: 6 }); }
  lathe(K, [0, yp - 0.005, sm + 0.3], [[0.05, 0], [0.065, 0.03], [0.065, 0.1], [0.05, 0.15], [0, 0.18]], M.gloss, 14, [0, -1, 0]); lathe(K, [0, yp - 0.12, sm + 0.3], [[0.055, 0], [0.05, 0.05], [0, 0.085]], M.black, 14, [0, -1, 0]);
  const yr = 9.6, sr = mastS(yr) + 0.17; bar(K, [0, yr - 0.14, sr - 0.02], [0, yr, sr + 0.34], 0.12, 0.04, M.gloss); lathe(K, [0, yr, sr + 0.36], [[0, 0], [0.24, 0.01], [0.275, 0.05], [0.275, 0.13], [0.22, 0.2], [0, 0.22]], M.gloss, 22);
  for (const y of [5.4, 13.1]) K.box(-0.05, 0.05, mastS(y) + 0.18, mastS(y) + 0.26, y, y + 0.1, M.black);  // steaming and deck lights
  // steps: folding, up both sides
  for (let y = 4.6, k = 1; y < 23; y += 0.45, k = -k) { K.box(k * 0.1, k * 0.125, mastS(y) - 0.03, mastS(y) + 0.03, y - 0.05, y + 0.05, M.black); K.box(k * 0.12, k * 0.21, mastS(y) - 0.022, mastS(y) + 0.022, y, y + 0.018, M.black); }

  // boom: slim, rising a little aft, no bag because the sail furls into the mast
  const [yN, sN] = S.main.neck, [yE, sE] = S.main.clew, yb = (s) => yN - 0.12 + ((yE - yN) * (sN - s)) / (sN - sE);
  K.box(-0.05, 0.05, sN - 0.02, mastS(yN) - 0.16, yN - 0.22, yN - 0.02, M.alu);
  K.as('boom', () => {
    loft(K, [sN, sN - 0.4, sE + 0.2, sE - 0.12].map((s, i) => Array.from({ length: 12 }, (_, k) => { const q = (k / 12) * Math.PI * 2, r = i === 0 ? 0.75 : 1; return [0.075 * r * Math.cos(q), yb(s) + 0.12 * r * Math.sin(q), s]; })), M.spar);
    K.box(-0.06, 0.06, sE - 0.16, sE + 0.02, yb(sE) - 0.12, yb(sE) + 0.12, M.black);
    for (const s of [4.72, 5.1]) K.box(-0.02, 0.02, s - 0.05, s + 0.05, yb(s) - 0.2, yb(s) - 0.11, M.black);
    tube(K, [[0, yb(7.2) - 0.1, 7.2], [0, yb(7.4) - 0.16, 7.4], [0, crown(8.8) + 0.18, 8.78]], 0.035, M.spar, { seg: 8 });
  });
  K.as('mainStow', () => {                                                                          // sheet, and the topping lift
    for (const d of [-0.03, 0, 0.03]) K.rod([d, yb(4.72) - 0.18, 4.72], [d, crown(4.72) + 0.16, 4.72], 0.006, d ? M.rope : M.ropeOrange, { seg: 4 });
    wire([0, yb(sE) + 0.12, sE - 0.1], [0, y1 - 0.05, s1 - 0.3], 0.004);
    // the corner of the mainsail that stays out when she is furled, with its block and the outhaul to the boom
    const c = [0, 4.75, mastS(4.75) - 1.15], tri = [[0, 4.95, mastS(4.95) - 0.19], c, [0, 6.6, mastS(6.6) - 0.62], [0, 8.1, mastS(8.1) - 0.19]];
    for (const k of [-1, 1]) K.quad(tri.map(([, y, s]) => [k * 0.004, y, s]), M.sail, { face: [k, 0, 0] }); for (const k of [-1, 1]) K.quad([[k * 0.006, 4.76, c[2]], [k * 0.006, 4.8, c[2] + 0.18], [k * 0.006, 6.66, mastS(6.66) - 0.5], [k * 0.006, 6.6, mastS(6.6) - 0.62]], M.uv, { face: [k, 0, 0] });
    disc(K, [-0.02, c[1], c[2] - 0.05], 0.07, 0.04, M.black, [1, 0, 0], 14); K.pipe([[0.015, c[1] - 0.04, c[2] - 0.08], [0.015, yb(6.2) + 0.13, 6.2]], 0.006, M.rope, { seg: 4 }); K.pipe([[-0.015, c[1] - 0.04, c[2] - 0.08], [-0.015, yb(6.2) + 0.13, 6.2]], 0.006, M.rope, { seg: 4 }); K.box(-0.03, 0.03, 6.12, 6.28, yb(6.2) + 0.11, yb(6.2) + 0.16, M.black);
  });

  // forestay, and the jib on it in its sleeve
  const j = S.headsails[0], P = (f) => [0, j.tack[0] + (j.head[0] - j.tack[0]) * f, j.tack[1] + (j.head[1] - j.tack[1]) * f];
  wire([0, 1.96, 14.52], P(0)); wire(P(0), P(1.012), 0.007); lathe(K, P(0.002), [[0.11, 0], [0.11, 0.03], [0.045, 0.05], [0.045, 0.16], [0.1, 0.18], [0.1, 0.21]], M.black, 16, [0, 0.95, 0.32]);
  const car = [0, crown(9.62) + 0.075, 9.62];
  K.box(-0.86, 0.86, 9.6, 9.64, crown(9.62) - 0.01, crown(9.62) + 0.035, M.black); for (const t of [-0.88, 0.88]) K.box(t - 0.03, t + 0.03, 9.57, 9.67, crown(9.62) - 0.02, crown(9.62) + 0.06, M.black);
  K.as('car_self', () => { K.box(-0.06, 0.06, 9.57, 9.67, crown(9.62) + 0.03, crown(9.62) + 0.065, M.steel); K.rod([0, crown(9.62) + 0.06, 9.62], [0, crown(9.62) + 0.13, 9.62], 0.028, M.black, { seg: 8 }); }, { at: car });
  K.as('jibStow', () => {
    const r = (f) => 0.035 + 0.075 * Math.sin(Math.PI * Math.min(1, f * 1.25 + 0.1)) * (1 - f * 0.45);
    loft(K, [0.02, 0.06, 0.12, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 0.97].map((f) => Array.from({ length: 10 }, (_, i) => { const p = P(f), q = (i / 10) * Math.PI * 2, w = Math.max(0.03, r(f)); return [p[0] + w * Math.cos(q), p[1], p[2] + w * Math.sin(q)]; })), M.sock);
    K.pipe([P(0.13), [0, 3.25, 10.8], [0, crown(9.62) + 0.12, 9.62]], 0.007, M.rope, { seg: 4 });
  });
}
