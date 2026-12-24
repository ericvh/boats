// The two cockpits: dining and lounging aft, and the well with its sunbeds ahead of the deckhouse.
// Arrangement and positions traced from the builder's plan (NOTES.md); heights estimated.

import { Y, sheer, Do, COAM, TOPSTEP, PIT, AFT, FWD, DECKEND } from './lines.js';
import { PITW } from './hull.js';
import { filletAll, tube, lathe, plate, rounded, decal, pillow, pads, solid, soft, bowl, sprig, winch } from '../cruisingcat48/parts.js';

export function buildCockpits(K, M) { aft(K, M); forward(K, M); traveller(K, M); }

/** Varnished table top with cup holders let in. */
function top(K, M, poly, y, cups = []) {
  solid(K, poly, [[0.02, y], [0.004, y + 0.006], [0.004, y + 0.018]], M.black, [1, 0]); solid(K, poly, [[0, y + 0.018], [0, y + 0.036], [0.006, y + 0.042]], M.tableTop, [1, 1]);
  for (const [t, s] of cups) { K.rod([t, y + 0.042, s], [t, y + 0.045, s], 0.042, M.steel, { seg: 12 }); K.rod([t, y + 0.045, s], [t, y + 0.046, s], 0.034, M.black, { seg: 12 }); }
}

function aft(K, M) {
  const y = Y.sole, base = y + 0.35, seat = y + 0.48, C = M.cushionOut, G = M.gel, a = TOPSTEP, w = Do(1.4) - 0.12;
  // sole: one level from the steps to the door. The cabins' berths reach in beneath the seats at the sides, so it stops short of them
  K.prism([[1.9, a], [w, a], [Do(1.6) - 0.12, 1.6], [COAM, 1.6], [COAM, 2.18], [1.5, 2.18], [1.5, AFT], [-1.5, AFT], [-1.5, 2.18], [-COAM, 2.18], [-COAM, 1.6], [-(Do(1.6) - 0.12), 1.6], [-w, a], [-1.9, a], [-1.9, a - 0.1], [1.9, a - 0.1]], y - 0.05, y, M.teak, { walk: true });
  K.box(-1.9, 1.9, a - 0.12, a - 0.1, y - 0.06, y + 0.004, G);

  // port: bench across the after end, its bolster on two arms so that it faces either way (published), a side seat, the dining table and two chairs
  K.rbox(-1.72, 0, 1.68, 2.3, y, base, G, 0.05); pads(K, C, [-1.72, 0], [1.66, 2.32], [base, seat], { nt: 3, r: 0.055 });
  for (const t of [-1.43, -0.86, -0.29]) K.rbox(t - 0.27, t + 0.27, 1.64, 1.77, y + 0.6, y + 0.9, C, 0.055, { seg: 2 });
  for (const t of [-1.6, -0.12]) tube(K, [[t, y + 0.2, 1.98], [t, y + 0.5, 1.84], [t, y + 0.74, 1.71]], 0.018, M.steel, { bend: 0.1 });
  for (const t of [-1.6, -0.82]) { plate(K, [t, y + 0.07, 1.676], [1, 0, 0], [0, 1, 0], rounded(0, 0.7, 0, 0.23, 0.03), 0.006, G); K.box(t + 0.3, t + 0.4, 1.658, 1.67, y + 0.25, y + 0.262, M.steel); }
  K.faces(-COAM, -1.24, 2.34, 4.42, y, base, G, ['+t', 'fwd', 'top']);
  pads(K, C, [-1.7, -1.2], [2.36, 4.42], [base, seat], { ns: 3 }); pads(K, C, [-1.85, -1.66], [2.36, 4.42], [base, y + 0.92], { ns: 3, r: 0.07 });
  top(K, M, filletAll([[-1.05, 2.5], [0, 2.5], [0, 4.02], [-1.05, 4.02]], 0.14), y + 0.7, [[-0.12, 2.68], [-0.12, 3.84]]);
  for (const s of [2.88, 3.64]) { K.box(-0.57, -0.49, s - 0.04, s + 0.04, y, y + 0.68, M.steel); K.box(-0.85, -0.2, s - 0.03, s + 0.03, y + 0.68, y + 0.7, M.white); K.rod([-0.53, y, s], [-0.53, y + 0.012, s], 0.1, M.steel, { seg: 14 }); }
  bowl(K, M.satin(0x8a5c33), -0.55, y + 0.742, 3.0, 0.14, 0.08); lathe(K, -0.55, y + 0.742, 3.5, [[0.05, 0], [0.09, 0.05], [0.1, 0.1], [0.045, 0.17], [0.04, 0.2]], M.satin(0xb9a894), 12); sprig(K, M.satin(0x6f8459), -0.55, y + 0.9, 3.5, 0.13, 0.26, 16);
  for (const s of [2.86, 3.66]) chair(K, M, 0.36, y, s);
  pillow(K, M, M.pillowSea, -1.52, seat, 2.62, 75, 0.42); pillow(K, M, M.pillowCream, -1.52, seat, 4.2, 105, 0.42); pillow(K, M, M.pillowTan, -1.5, seat, 1.95, 20, 0.42);

  // starboard: lounge seat, abaft the steps to the helm
  K.faces(1.0, COAM, 1.72, 2.94, y, base, G, ['-t', 'aft', 'top']);
  pads(K, C, [0.97, 1.66], [1.72, 2.92], [base, seat], { ns: 2 }); pads(K, C, [1.64, 1.85], [1.72, 2.92], [base, y + 0.88], { ns: 2, r: 0.07 }); pillow(K, M, M.pillowRust, 1.42, seat, 2.66, 250, 0.4); pillow(K, M, M.linen, 1.42, seat, 2.02, 285, 0.4);
  for (const [t, s, f] of [[0.997, 2.3, -1], [-1.237, 3.2, 1]]) decal(K, M, 'grille', [[t, y + 0.1, s + f * 0.08], [t, y + 0.1, s - f * 0.08], [t, y + 0.26, s - f * 0.08], [t, y + 0.26, s + f * 0.08]], [f, 0, 0]);

  // barbecue let into the port coaming, a sheet winch on either coaming, padded coaming tops
  const yc = sheer(2.2);
  K.rbox(-2.56, -1.94, 1.7, 2.18, yc - 0.01, yc + 0.03, M.steel, 0.012); K.rbox(-2.53, -1.97, 1.73, 2.15, yc + 0.03, yc + 0.075, M.satin(0xa9adb0), 0.02); K.rod([-2.4, yc + 0.095, 1.71], [-2.1, yc + 0.095, 1.71], 0.009, M.black, { seg: 6 });
  winch(K, M, 2.22, yc, 1.92, 0.8, null); winch(K, M, -2.22, yc, 2.4, 0.8, null);
  const yd = sheer(3.4) + 0.004; pads(K, C, [-2.52, -1.92], [2.6, 4.42], [yd, yd + 0.09], { ns: 3, r: 0.04 });
  // hatches in the sole and drains
  for (const [t0, t1, s0, s1] of [[0.1, 0.9, 1.9, 2.55]]) plate(K, [t0, y, s1], [1, 0, 0], [0, 0, -1], rounded(0, t1 - t0, 0, s1 - s0, 0.06), -0.003, M.white, [rounded(0.02, t1 - t0 - 0.02, 0.02, s1 - s0 - 0.02, 0.05)]);
  for (const sd of [-1, 1]) { K.rod([sd * 1.75, y, 1.5], [sd * 1.75, y + 0.004, 1.5], 0.035, M.steel, { seg: 12 }); plate(K, [sd > 0 ? 2.1 : -3.0, y, 1.55], [1, 0, 0], [0, 0, -1], rounded(0, 0.9, 0, 0.34, 0.05), -0.003, M.white, [rounded(0.02, 0.88, 0.02, 0.32, 0.04)]); }
}

/** Well reached through the forward door, to port of the forward berth: a seat either side, steps up to the foredeck and its two sunbeds. */
function forward(K, M) {
  const { s0, s1, t0, t1, floor: [f0, f1] } = PIT, f = Y.foot, L = f + 0.3, G = M.gel, C = M.cushionOut, yd = sheer(s1), q = (t, a, b, lo, hi, dir) => K.quad([[t, lo, a], [t, lo, b], [t, hi, b], [t, hi, a]], G, { face: [dir, 0, 0] });
  K.box(f0, f1, FWD + 0.02, s1, f - 0.05, f, M.nonskid, { walk: true });
  // the deck round it, level with the side decks: over the forward berth to starboard, a strip to port
  for (const [a, b] of [[t1, PITW], [-PITW, t0]]) K.band([[a, sheer(FWD), FWD], [a, yd, s1]], [[b, sheer(FWD), FWD], [b, yd, s1]], G, { walk: true, face: [0, 1, 0] });
  K.box(t1 + 0.1, PITW - 0.02, FWD + 0.08, s1 - 0.05, yd + 0.002, yd + 0.012, M.nonskid);
  q(t0, FWD, s1, f, yd, 1); q(t1, FWD, s1, f, yd, -1); K.quad([[t0, f, s1], [t1, f, s1], [t1, yd, s1], [t0, yd, s1]], G, { face: [0, 0, 1] });
  // the seats: along the port side and part of the forward end, and to starboard against the berth's side
  K.box(t0, f0, FWD + 0.42, s1, f, L, G); K.box(f1, t1, FWD + 0.06, s1 - 0.06, f, L, G);
  pads(K, C, [t0 + 0.2, f0 + 0.02], [FWD + 0.42, s1 - 0.02], [L, L + 0.12], { ns: 2 }); pads(K, C, [t0 + 0.02, t0 + 0.2], [FWD + 0.42, s1 - 0.02], [L, L + 0.46], { ns: 2, r: 0.06 });
  pads(K, C, [f1 - 0.02, t1 - 0.18], [FWD + 0.08, s1 - 0.08], [L, L + 0.12], { ns: 2 }); pads(K, C, [t1 - 0.19, t1 - 0.01], [FWD + 0.08, s1 - 0.08], [L, L + 0.46], { ns: 2, r: 0.06 });
  pillow(K, M, M.pillowSea, t0 + 0.34, L + 0.12, FWD + 0.7, 75, 0.42); pillow(K, M, M.pillowTan, t1 - 0.32, L + 0.12, FWD + 0.4, 285, 0.4);
  K.quad([[f1 - 0.004, f + 0.03, 9.75], [f1 - 0.004, f + 0.03, 9.82], [f1 - 0.004, f + 0.05, 9.82], [f1 - 0.004, f + 0.05, 9.75]], M.lamp, { face: [-1, 0, 0] });
  for (const t of [f0 + 0.1, f1 - 0.1]) K.rod([t, f, s0 + 0.12], [t, f + 0.004, s0 + 0.12], 0.03, M.steel, { seg: 10 });
  // two steps up to the foredeck, with a rail
  const n = 2; for (let i = 0; i < n; i++) { const yT = f + ((yd - f) * (i + 1)) / (n + 1), a = s1 - 0.56 + i * 0.28; K.rbox(f0 + 0.08, f1 - 0.02, a, s1, f, yT, G, 0.02); K.box(f0 + 0.13, f1 - 0.07, a + 0.03, a + 0.26, yT, yT + 0.006, M.nonskid, { walk: true }); }
  // sunbeds on the foredeck, either side of the way forward to the windlass
  for (const [a, b] of [[-1.86, -0.78], [0.5, 1.86]]) { pads(K, C, [a, b], [s1 + 0.06, DECKEND - 0.1], [yd - 0.005, yd + 0.085], { nt: 2, r: 0.04 }); K.rod([a + 0.12, yd + 0.15, s1 + 0.17], [b - 0.12, yd + 0.15, s1 + 0.17], 0.075, M.pillowTan, { seg: 12 }); }
}

/** Folding chair with a canvas seat and back, facing port. */
function chair(K, M, t, y, s) {
  for (const d of [-0.24, 0.24]) { tube(K, [[t - 0.22, y + 0.015, s + d], [t + 0.24, y + 0.015, s + d], [t - 0.2, y + 0.44, s + d], [t + 0.2, y + 0.44, s + d], [t - 0.2, y + 0.015, s + d]], 0.011, M.steel, { bend: 0.02 }); K.rod([t + 0.18, y + 0.44, s + d], [t + 0.25, y + 0.86, s + d], 0.011, M.steel, { seg: 6 }); K.box(t - 0.2, t + 0.21, s + d - 0.02, s + d + 0.02, y + 0.62, y + 0.64, M.tableTop); K.rod([t - 0.18, y + 0.44, s + d], [t - 0.18, y + 0.63, s + d], 0.01, M.steel, { seg: 6 }); }
  soft(K, [[t - 0.21, s - 0.23], [t + 0.2, s - 0.23], [t + 0.2, s + 0.23], [t - 0.21, s + 0.23]], y + 0.435, y + 0.465, M.fabricDark, 0.012);
  K.quad([[t + 0.2, y + 0.6, s - 0.24], [t + 0.2, y + 0.6, s + 0.24], [t + 0.25, y + 0.86, s + 0.24], [t + 0.25, y + 0.86, s - 0.24]], M.canvas);
}

/** Mainsheet traveller across the after end of the roof. */
function traveller(K, M) {
  const R = Y.top; K.rbox(-1.62, 1.62, 0.6, 0.94, R - 0.03, R + 0.07, M.gel, 0.03); K.box(-1.5, 1.5, 0.775, 0.825, R + 0.07, R + 0.105, M.black); K.box(-1.5, 1.5, 0.785, 0.815, R + 0.105, R + 0.111, M.steel);
  K.as('car_main', () => K.rbox(-0.12, 0.12, 0.74, 0.86, R + 0.111, R + 0.155, M.black, 0.015));
  for (const sd of [-1, 1]) { K.rbox(sd * 1.48, sd * 1.58, 0.73, 0.87, R + 0.065, R + 0.145, M.steel, 0.02); for (const d of [0, 0.03, 0.06]) K.rod([sd * 0.1, R + 0.13, 0.73 - d], [sd * 1.5, R + 0.095, 0.71 - d], 0.006, M.navyRope, { seg: 4 }); }
}
