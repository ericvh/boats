// Mast, boom, sail bag, standing rigging, furled headsails and the fittings on them.
// The boom, what is stowed on it and the furled headsails are parts the sailing simulator moves or hides (K.as).

import { sheer, roofY, Do } from './lines.js';
import { tint, stub, lathe, loft, oval, rope, block, turnbuckle, rolledSail } from './bits.js';

const FOOT = [0, sheer(9.3) + 0.07, 9.32], HEAD = [0, 23.9, 8.62];
/** Centre of the mast at height h. */
export const mastAt = (h) => { const f = (h - FOOT[1]) / (HEAD[1] - FOOT[1]); return [0, h, FOOT[2] + (HEAD[2] - FOOT[2]) * f]; };
/** Height of the boom's axis at s. */
const boomY = (s) => 3.82 + 0.6 * (9.14 - s) / 7.49;
export const TRAVELLER = 2.96;            // the mainsheet track across the coachroof

export function buildRig(K, M, W) {
  const at = mastAt, col = (g, c) => tint(g, c), aft = (h, d) => { const p = at(h); return [0, h, p[2] - d]; };
  const rad = (h) => 0.14 - 0.04 * (h - FOOT[1]) / (HEAD[1] - FOOT[1]);

  // ---- mast: sail track, halyards, winches, lights, radar, masthead
  K.rod(FOOT, HEAD, 0.14, M.gel, { seg: 18, r2: 0.1 });
  K.box(-0.21, 0.21, 9.1, 9.54, FOOT[1], FOOT[1] + 0.02, M.alu); lathe(K, M.black, FOOT, [[0.2, 0.02], [0.2, 0.05], [0.152, 0.07], [0.15, 0.13], [0.142, 0.135]], 18);
  K.rod(aft(3.5, 0.142), aft(23.6, 0.105), 0.014, M.black, { seg: 4 });
  [['navy', -0.6], ['red', -1.05], ['black', 0.6], ['green', 1.05]].forEach(([c, a], i) => {
    const on = (h) => { const p = at(h), r = rad(h) + 0.012; return [r * Math.sin(Math.PI + a), h, p[2] + r * Math.cos(Math.PI + a)]; };
    col(K.rod(on(2.5), on([22, 21.8, 12.9, 23.2][i]), 0.006, W.print, { seg: 4 }), c);
  });
  for (const sd of [-1, 1]) { // a winch on each side above the boom's neck, and a cleat below it
    const p = [sd * 0.13, 3.3, 9.27], f = sd > 0 ? '+t' : '-t';
    stub(K, M.black, p, f, 0.062, 0.05, { seg: 16 }); stub(K, M.black, [p[0] + sd * 0.05, p[1], p[2]], f, 0.042, 0.05, { seg: 14, r2: 0.05 }); stub(K, M.steel, [p[0] + sd * 0.1, p[1], p[2]], f, 0.052, 0.014, { seg: 14, r2: 0.034 });
    K.rod([sd * 0.15, 2.95, 9.22], [sd * 0.15, 2.95, 9.4], 0.011, M.black, { seg: 6 }); stub(K, M.black, [sd * 0.13, 2.95, 9.31], f, 0.02, 0.03, { seg: 8 });
    block(K, M, sd * 0.28, FOOT[1] + 0.045, 9.22, 0.04); block(K, M, sd * 0.2, FOOT[1] + 0.045, 9.12, 0.04); block(K, M, sd * 0.3, FOOT[1] + 0.045, 9.36, 0.04);
  }
  ['ropeBlue', 'ropeRed', 'ropeFleck', 'ropeGreen', 'ropeGrey'].forEach((c, i) => { // halyards and reefs aft to the windscreen
    const a = (i - 2) * 0.62, t = (i - 2) * 0.1; rope(K, W, c, [[0.152 * Math.sin(a), FOOT[1] + 0.7, 9.3 - 0.152 * Math.cos(a)], [0.17 * Math.sin(a), FOOT[1] + 0.2, 9.31 - 0.17 * Math.cos(a)], [t * 1.05, FOOT[1] + 0.06, 9.13], [t * 1.2, FOOT[1] + 0.014, 9.04]], 0.0065, { n: 10 });
  });
  { // radar on a bracket ahead of the mast, steaming light above it
    const p = at(11.2), s = p[2] + 0.42; K.box(-0.07, 0.07, p[2] + 0.08, s + 0.1, 11.12, 11.16, M.gel); K.rod([0, 10.9, p[2] + 0.1], [0, 11.12, s], 0.02, M.gel, { seg: 6 });
    lathe(K, M.gel, [0, 11.16, s], [[0.2, 0], [0.29, 0.035], [0.3, 0.09], [0.27, 0.17], [0.16, 0.215], [0, 0.225]], 22);
    const q = at(12.0); K.box(-0.035, 0.035, q[2] + 0.1, q[2] + 0.18, 11.95, 12.05, M.black); col(K.box(-0.025, 0.025, q[2] + 0.18, q[2] + 0.19, 11.965, 12.035, W.print), 'lens');
    const d = at(8.6); K.box(-0.05, 0.05, d[2] + 0.11, d[2] + 0.2, 8.55, 8.63, M.black); // deck light
  }
  K.box(-0.07, 0.07, HEAD[2] - 0.24, HEAD[2] + 0.2, 23.86, 23.93, M.black);
  K.rod([0.05, 23.9, 8.5], [0.05, 25.0, 8.48], 0.006, M.black, { seg: 5, r2: 0.003 });                                         // VHF whip
  lathe(K, M.black, [-0.04, 23.93, 8.72], [[0.035, 0], [0.035, 0.03]], 10); col(lathe(K, W.print, [-0.04, 23.96, 8.72], [[0.032, 0], [0.032, 0.07], [0, 0.085]], 10), 'lens');
  K.pipe([[0, 23.9, 8.8], [0, 24.1, 9.2], [0, 24.18, 9.2]], 0.008, M.black, { seg: 5 }); K.rod([0, 24.2, 9.05], [0, 24.2, 9.34], 0.006, M.black, { seg: 5 }); // wind wand
  K.quad([[0, 24.15, 9.06], [0, 24.15, 8.94], [0, 24.28, 8.94], [0, 24.24, 9.06]], W.trim2); for (let i = 0; i < 3; i++) { const a = i * 2.094; lathe(K, M.black, [0.06 * Math.cos(a), 24.08, 9.2 + 0.06 * Math.sin(a)], [[0.004, 0], [0.024, 0.02], [0.024, 0.026]], 7); }

  // ---- boom: white box section with black ends, reefing lines and sheaves
  const tilt = 0.6 / 7.49;
  K.as('boom', () => {
    const R = (s, a, b, dy = 0) => oval([0, boomY(s) + dy, s], a, b, 12, 0.42, tilt);
    loft(K, M.gel, [R(8.98, 0.1, 0.12), R(5.3, 0.105, 0.135), R(1.78, 0.1, 0.12)]); loft(K, M.black, [R(1.78, 0.104, 0.124), R(1.66, 0.104, 0.124)], { ends: true }); loft(K, M.black, [R(9.0, 0.104, 0.124), R(8.9, 0.104, 0.124)], { ends: true });
    K.rod([0, 3.82, 9.14], [0, 3.83, 8.98], 0.035, M.steel, { seg: 10 }); K.box(-0.05, 0.05, 9.06, 9.16, 3.68, 3.96, M.black);
    for (const [i, c] of [[-1, 'navy'], [1, 'red']]) { col(K.rod([i * 0.05, boomY(1.9) - 0.135, 1.9], [i * 0.05, boomY(8.6) - 0.135, 8.6], 0.005, W.print, { seg: 4 }), c); }
    K.box(-0.03, 0.03, 2.82, 3.02, boomY(2.9) - 0.16, boomY(2.9) - 0.11, M.steel);
  });

  // ---- mainsail in its bag: high against the mast, sagging between the lazy jacks
  const top = (s) => boomY(s) + 0.42 + 0.62 * Math.max(0, (s - 6.6) / 2.4) ** 1.6 + 0.05 * Math.cos((s - 2.6) * 2.9);
  const OUT = [[0.11, 0], [0.2, 0.16], [0.235, 0.36], [0.215, 0.56], [0.15, 0.78], [0.07, 0.94], [0.018, 1]];
  K.as('mainStow', () => {
    const n = 30, ringAt = (s, i) => {
      const y0 = boomY(s) + 0.1, h = top(s) - y0, pt = (a, f, sd) => { const w = 0.014 * Math.sin(i * 2.1 + f * 9 + sd) + 0.01 * Math.sin(i * 0.9 - f * 14 * sd); return [sd * (a + (f > 0.05 && f < 0.95 ? w : 0)), y0 + h * f, s]; };
      return [...OUT.map(([a, f]) => pt(a, f, 1)), ...OUT.slice().reverse().map(([a, f]) => pt(a, f, -1))];
    };
    const rings = Array.from({ length: n + 1 }, (_, i) => ringAt(9.02 - 7.05 * i / n, i));
    loft(K, W.canvas, rings, { ends: true });
    K.pipe(rings.filter((_, i) => i % 2 === 0).map((r) => [0, r[6][1] + 0.009, r[6][2]]), 0.013, M.black, { seg: 5 }); // zip
    for (const sd of [-1, 1]) {
      for (const s of [2.9, 4.95, 7.0]) { const y = boomY(s) + 0.1 + 0.8 * (top(s) - boomY(s) - 0.1); K.rod([sd * 0.15, y, s], [sd * 0.06, 12.6, at(12.6)[2] - 0.08], 0.0042, M.black, { seg: 4 }); K.box(sd * 0.13, sd * 0.165, s - 0.05, s + 0.05, y - 0.07, y + 0.03, M.black); }
      const a = [sd * 0.03, boomY(2.92) - 0.19, 2.92], b = [sd * 0.5, roofY(TRAVELLER) + 0.1, TRAVELLER]; // mainsheet
      block(K, M, a[0], a[1], a[2], 0.045); block(K, M, b[0], b[1] + 0.04, b[2], 0.045);
      for (const k of [-0.016, 0.016]) rope(K, W, 'ropeBlue', [[a[0] + k, a[1], a[2] + k], [(a[0] + b[0]) / 2 + k, (a[1] + b[1]) / 2, a[2]], [b[0] + k, b[1] + 0.04, b[2] - k]], 0.0065, { n: 4 });
    }
  });

  // ---- standing rigging: dark rod, steel rigging screws, plates on the outside of the hulls
  for (const sd of [-1, 1]) {
    const tip = [sd * 1.45, 13.1, at(13.1)[2] - 0.75], T = (s) => sd * (Do(s) + 0.012);
    loft(K, M.gel, [oval([sd * 0.05, 13.1, at(13.1)[2] - 0.02], 0.035, 0.035, 8), oval([sd * 0.75, 13.1, at(13.1)[2] - 0.39], 0.034, 0.026, 8), oval(tip, 0.024, 0.018, 8)], { ends: true });
    K.rod([tip[0] - sd * 0.03, 13.1, tip[2] + 0.01], [tip[0] + sd * 0.02, 13.1, tip[2] - 0.01], 0.032, M.black, { seg: 8 });
    const c1 = [T(6.6), sheer(6.6) + 0.08, 6.6], c2 = [T(7.1), sheer(7.1) + 0.08, 7.1];
    for (const [c, to] of [[c1, tip], [c2, at(12.9)]]) {
      K.box(c[0] - 0.007, c[0] + 0.007, c[2] - 0.045, c[2] + 0.045, sheer(c[2]) - 0.42, c[1] + 0.03, M.steel);
      for (let k = 0; k < 4; k++) K.rod([c[0], sheer(c[2]) - 0.37 + k * 0.08, c[2]], [c[0] + sd * 0.013, sheer(c[2]) - 0.37 + k * 0.08, c[2]], 0.012, M.steel, { seg: 6 });
      turnbuckle(K, M, c, to); K.rod(c, to, 0.007, M.black, { seg: 6 });
    }
    K.rod(tip, at(21.9), 0.006, M.black, { seg: 6 });
  }

  // ---- forestay with the solent rolled on it, its drum and cage
  const tack = [0, 2.25, 15.1], hound = at(21.9), along = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
  K.rod(tack, hound, 0.007, M.black);
  K.as('jibStow', () => rolledSail(K, M.sail, W.canvas, along(0.047), along(0.94), (f) => 0.034 + 0.05 * Math.sin(Math.PI * Math.min(1, 0.22 + f * 0.8)) ** 0.8, 12, 2));
  K.box(-0.012, 0.012, 15.03, 15.17, 2.06, 2.3, M.steel); K.rod(along(0.002), along(0.013), 0.022, M.steel, { seg: 8 });
  K.rod(along(0.013), along(0.0145), 0.105, M.steel, { seg: 18 }); K.rod(along(0.0145), along(0.026), 0.072, M.black, { seg: 16 }); K.rod(along(0.026), along(0.028), 0.11, M.black, { seg: 18 }); K.rod(along(0.028), along(0.047), 0.045, M.alu, { seg: 12, r2: 0.034 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5, o = (p) => [p[0] + 0.1 * Math.cos(a), p[1], p[2] + 0.1 * Math.sin(a)]; K.rod(o(along(0.013)), o(along(0.027)), 0.006, M.steel, { seg: 5 }); }
  rope(K, W, 'ropeBlue', [[-0.07, 2.62, 15.05], [-0.12, 2.35, 14.7], [-0.2, sheer(14.2) + 0.0, 14.2], [-0.21, sheer(12.5) - 0.03, 12.5], [-0.21, sheer(10.8) - 0.03, 10.8]], 0.006, { n: 24, seg: 4 }); // furling line along the beam

  // ---- gennaker on its furler at the end of the sprit
  K.as('jibStow_gennaker', () => {
    const a = [0, 2.2, 17.13], b = [0, 23.1, 8.75], on = (f) => a.map((v, i) => v + (b[i] - v) * f);
    K.rod(a, b, 0.007, M.black, { seg: 5 }); rolledSail(K, M.sail, M.black, on(0.028), on(0.96), (f) => 0.026 + 0.05 * Math.sin(Math.PI * Math.min(1, 0.16 + f * 0.86)) ** 0.9, 16, 6); // furled, it shows mostly its dark UV strip (photo of the 54 Yachting ZIG-ZIG)
    K.rod(on(0.004), on(0.006), 0.075, M.black, { seg: 14 }); K.rod(on(0.006), on(0.011), 0.045, M.black, { seg: 12 }); K.rod(on(0.011), on(0.013), 0.075, M.black, { seg: 14 }); K.rod(on(0.013), on(0.028), 0.02, M.steel, { seg: 8 });
  });
}
