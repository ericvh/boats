// The two cockpits: dining and lounging aft, and the well with its sunbeds ahead of the deckhouse.
// Arrangement from the reviews (NOTES.md); sizes estimated.

import { Y, sheer, Do, COAM, TOPSTEP, PIT, AFT, FWD } from './lines.js';
import { PITW } from './hull.js';
import { filletAll, tube, lathe, plate, rounded, decal, pillow, pads, solid, soft, leaning, bowl, sprig, winch } from '../cruisingcat48/parts.js';

export function buildCockpits(K, M) { aft(K, M); forward(K, M); traveller(K, M); }

/** Varnished table top with cup holders let in. */
function top(K, M, poly, y, cups = []) {
  solid(K, poly, [[0.02, y], [0.004, y + 0.006], [0.004, y + 0.018]], M.black, [1, 0]); solid(K, poly, [[0, y + 0.018], [0, y + 0.036], [0.006, y + 0.042]], M.tableTop, [1, 1]);
  for (const [t, s] of cups) { K.rod([t, y + 0.042, s], [t, y + 0.045, s], 0.042, M.steel, { seg: 12 }); K.rod([t, y + 0.045, s], [t, y + 0.046, s], 0.034, M.black, { seg: 12 }); }
}

function aft(K, M) {
  const y = Y.sole, base = y + 0.35, seat = y + 0.48, C = M.cushionOut, G = M.gel, a = TOPSTEP, w = Do(1.4) - 0.12;
  // sole: one level from the steps to the door. The cabins' berths reach in beneath the seats at the sides, so it stops short of them
  K.prism([[1.9, a], [w, a], [Do(1.6) - 0.12, 1.6], [COAM, 1.6], [COAM, 2.22], [1.5, 2.22], [1.5, AFT], [-1.5, AFT], [-1.5, 2.22], [-COAM, 2.22], [-COAM, 1.6], [-(Do(1.6) - 0.12), 1.6], [-w, a], [-1.9, a], [-1.9, a - 0.1], [1.9, a - 0.1]], y - 0.05, y, M.teak, { walk: true });
  K.box(-1.9, 1.9, a - 0.12, a - 0.1, y - 0.06, y + 0.004, G);

  // bench right across the stern, its bolster on two arms so that it faces either way (published)
  K.rbox(-1.38, 1.38, 1.24, 1.84, y, base, G, 0.05); pads(K, C, [-1.38, 1.38], [1.22, 1.86], [base, seat], { nt: 4, r: 0.055 });
  for (const k of [0, 1, 2, 3]) { const t = -1.035 + k * 0.69; K.rbox(t - 0.33, t + 0.33, 1.2, 1.33, y + 0.6, y + 0.9, C, 0.055, { seg: 2 }); }
  for (const t of [-1.3, 0, 1.3]) tube(K, [[t, y + 0.2, 1.54], [t, y + 0.5, 1.4], [t, y + 0.74, 1.27]], 0.018, M.steel, { bend: 0.1 }); for (const sd of [-1, 1]) K.rod([sd * 1.385, y + 0.2, 1.54], [sd * 1.4, y + 0.2, 1.54], 0.04, M.steel, { seg: 12 });
  for (const t of [-1.0, -0.33, 0.34]) { plate(K, [t, y + 0.07, 1.842], [1, 0, 0], [0, 1, 0], rounded(0, 0.62, 0, 0.23, 0.03), -0.006, G); K.box(t + 0.26, t + 0.36, 1.848, 1.856, y + 0.25, y + 0.262, M.steel); }
  pillow(K, M, M.pillowTan, 1.0, seat, 1.5, 0, 0.42); pillow(K, M, M.linen, -0.98, seat, 1.5, 10, 0.42);

  // port: L of seats round the dining table
  K.faces(-COAM, -1.18, 2.45, 4.56, y, base, G, ['+t', 'aft', 'fwd', 'top']); K.box(-1.18, -0.36, 2.45, 3.0, y, base, G);
  pads(K, C, [-1.7, -1.14], [2.45, 4.56], [base, seat], { ns: 3 }); pads(K, C, [-1.14, -0.33], [2.62, 3.02], [base, seat]);
  pads(K, C, [-1.88, -1.66], [2.45, 4.56], [base, y + 0.92], { ns: 3, r: 0.07 }); pads(K, C, [-1.66, -0.33], [2.41, 2.63], [base, y + 0.86], { nt: 2, r: 0.07 });
  top(K, M, filletAll([[-1.22, 3.08], [-0.36, 3.08], [-0.36, 4.42], [-1.22, 4.42]], 0.07), y + 0.7, [[-0.46, 3.2], [-0.46, 4.3]]);
  for (const s of [3.42, 4.08]) { K.box(-0.83, -0.75, s - 0.04, s + 0.04, y, y + 0.68, M.steel); K.box(-1.08, -0.5, s - 0.03, s + 0.03, y + 0.68, y + 0.7, M.white); K.rod([-0.79, y, s], [-0.79, y + 0.012, s], 0.1, M.steel, { seg: 14 }); }
  bowl(K, M.satin(0x8a5c33), -0.82, y + 0.742, 3.66, 0.14, 0.08); lathe(K, -0.8, y + 0.742, 4.02, [[0.05, 0], [0.09, 0.05], [0.1, 0.1], [0.045, 0.17], [0.04, 0.2]], M.satin(0xb9a894), 12); sprig(K, M.satin(0x6f8459), -0.8, y + 0.9, 4.02, 0.13, 0.26, 16);
  for (const s of [3.42, 4.08]) {                         // two stools that stow beneath the table
    const p = filletAll([[-0.3, s - 0.2], [0.1, s - 0.2], [0.1, s + 0.2], [-0.3, s + 0.2]], 0.07); if (s > 4) continue; solid(K, p, [[0.04, y], [0.02, y + 0.03], [0, base]], G, [0, 1]); soft(K, p, base, seat, C, 0.04);
  }
  pillow(K, M, M.pillowSea, -1.52, seat, 3.0, 60, 0.42); pillow(K, M, M.pillowCream, -1.52, seat, 4.3, 105, 0.42);

  // starboard: lounge seat below the helm
  K.faces(1.15, COAM, 2.3, 3.42, y, base, G, ['-t', 'top']); K.quad([[1.15, y, 2.3], [COAM, y, 2.3], [COAM, base, 2.3], [1.15, base, 2.3]], G, { face: [0, 0, 1] });
  pads(K, C, [1.12, 1.68], [2.3, 3.41], [base, seat], { ns: 2 }); pads(K, C, [1.66, 1.88], [2.3, 3.41], [base, y + 0.88], { ns: 2, r: 0.07 }); pillow(K, M, M.pillowRust, 1.52, seat, 3.18, 250, 0.4);
  for (const [t, s, f] of [[1.147, 2.7, -1], [-1.177, 3.6, 1]]) decal(K, M, 'grille', [[t, y + 0.1, s + f * 0.08], [t, y + 0.1, s - f * 0.08], [t, y + 0.26, s - f * 0.08], [t, y + 0.26, s + f * 0.08]], [f, 0, 0]);

  // barbecue let into the port coaming, a sheet winch on either coaming, padded coaming tops
  const yc = sheer(2.2);
  K.rbox(-2.56, -1.94, 1.7, 2.18, yc - 0.01, yc + 0.03, M.steel, 0.012); K.rbox(-2.53, -1.97, 1.73, 2.15, yc + 0.03, yc + 0.075, M.satin(0xa9adb0), 0.02); K.rod([-2.4, yc + 0.095, 1.71], [-2.1, yc + 0.095, 1.71], 0.009, M.black, { seg: 6 });
  winch(K, M, 2.22, yc, 1.92, 0.8, null); winch(K, M, -2.22, yc, 2.4, 0.8, null);
  const yd = sheer(3.4) + 0.004; pads(K, C, [-2.52, -1.92], [2.6, 4.62], [yd, yd + 0.09], { ns: 3, r: 0.04 });
  // hatches in the sole and drains
  for (const [t0, t1, s0, s1] of [[-0.18, 0.72, 2.6, 3.5]]) plate(K, [t0, y, s1], [1, 0, 0], [0, 0, -1], rounded(0, t1 - t0, 0, s1 - s0, 0.06), -0.003, M.white, [rounded(0.02, t1 - t0 - 0.02, 0.02, s1 - s0 - 0.02, 0.05)]);
  for (const sd of [-1, 1]) { K.rod([sd * 1.62, y, 2.02], [sd * 1.62, y + 0.004, 2.02], 0.035, M.steel, { seg: 12 }); plate(K, [sd > 0 ? 2.1 : -3.0, y, 1.55], [1, 0, 0], [0, 0, -1], rounded(0, 0.9, 0, 0.34, 0.05), -0.003, M.white, [rounded(0.02, 0.88, 0.02, 0.32, 0.04)]); }
}

/** Well reached through the forward door, with a sunbed either side under the front of the roof, and lockers below them. */
function forward(K, M) {
  const { s0, s1, half: h } = PIT, f = Y.foot, L = Y.lounge, G = M.gel, C = M.cushionOut, yd = sheer(s1);
  K.box(-h, h, FWD + 0.02, s1, f - 0.05, f, M.nonskid, { walk: true });
  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    H.wallU(h, FWD, s1, f, L, -1, G); H.floor(h, PITW, FWD + 0.01, s1, L, G); H.wallU(PITW, FWD, s1, L, yd + 0.01, -1, G);
    H.wallS(s1, h, PITW, L, yd, -1, G);
    pads(K, C, [Math.min(sd * (h + 0.01), sd * (PITW - 0.03)), Math.max(sd * (h + 0.01), sd * (PITW - 0.03))], [FWD + 0.36, s1 - 0.05], [L, L + 0.11], { nt: 2, r: 0.045 });
    for (const t of [h + 0.27, h + 0.79]) leaning(K, sd * t, L + 0.33, FWD + 0.22, 0.5, 0.52, 0.11, 0.24, C);
    // locker doors in the well's sides, courtesy lights, a grab rail along the edge
    for (const s of [9.0, 9.75]) { plate(K, [sd * (h - 0.001), f + 0.08, s], [0, 0, 1], [0, 1, 0], rounded(0, 0.6, 0, 0.36, 0.04), sd * 0.008, G); K.box(sd * (h - 0.022), sd * (h - 0.01), s + 0.27, s + 0.33, f + 0.36, f + 0.385, M.steel); }
    H.quad([[h - 0.004, f + 0.03, 9.65], [h - 0.004, f + 0.03, 9.72], [h - 0.004, f + 0.05, 9.72], [h - 0.004, f + 0.05, 9.65]], M.lamp, { face: [-1, 0, 0] });
    K.rod([sd * (h - 0.2), f, s0 + 0.12], [sd * (h - 0.2), f + 0.004, s0 + 0.12], 0.03, M.steel, { seg: 10 });
    pillow(K, M, sd < 0 ? M.pillowSea : M.pillowTan, sd * 1.5, L + 0.11, FWD + 0.6, 0, 0.42);
  }
  // step up to the foredeck, and the well's forward wall
  const m = (f + yd) / 2; K.quad([[-h, f, s1], [h, f, s1], [h, yd, s1], [-h, yd, s1]], G, { face: [0, 0, 1] });
  K.rbox(-0.52, 0.52, s1 - 0.34, s1, f, m, G, 0.025); K.box(-0.46, 0.46, s1 - 0.31, s1 - 0.03, m, m + 0.005, M.nonskid, { walk: true });
}

/** Mainsheet traveller on its beam across the after end of the roof. */
function traveller(K, M) {
  const R = Y.top; K.rbox(-1.62, 1.62, 1.2, 1.5, R - 0.03, R + 0.07, M.gel, 0.03); K.box(-1.5, 1.5, 1.325, 1.375, R + 0.07, R + 0.105, M.black); K.box(-1.5, 1.5, 1.335, 1.365, R + 0.105, R + 0.111, M.steel);
  K.as('car_main', () => K.rbox(-0.12, 0.12, 1.29, 1.41, R + 0.111, R + 0.155, M.black, 0.015));
  for (const sd of [-1, 1]) { K.rbox(sd * 1.48, sd * 1.58, 1.28, 1.42, R + 0.065, R + 0.145, M.steel, 0.02); for (const d of [0, 0.03, 0.06]) K.rod([sd * 0.1, R + 0.13, 1.28 - d], [sd * 1.5, R + 0.095, 1.26 - d], 0.006, M.navyRope, { seg: 4 }); }
}
