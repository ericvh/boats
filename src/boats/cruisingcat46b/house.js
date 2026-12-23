// Deckhouse with its glazing, the one-piece roof over saloon and both cockpits, the lounge on it and the helm station.
// Arrangement from the reviews (NOTES.md); positions, sizes and shapes are estimated.

import * as THREE from 'three';
import { Kit, lerp } from '../../kit.js';
import { Y, sheer, COAM, AFT, FWD, ROOF1, FDOOR, MAST } from './lines.js';
import { filletAll, shrink, lid, loft, tube, lathe, plate, rounded, decal, pillow, drape, pads, winch, clutches, spot, solid, leaning, bowl } from '../cruisingcat48/parts.js';

/** Outline whose starboard half is mirrored to port: starts and ends on the centreline aft. */
const both = (half) => [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];

export const DOOR = [-2.16, 0.92];                       // opening of the sliding doors aft (t range); the leaves stack to starboard, below the helm
const HEAD = 2.92, SILL = Y.sole + 0.012;
/** Plan of the glazing, starboard, aft to forward and round the corner on to the front. */
const FOOT = [[2.78, AFT], [2.78, 5.6], [2.77, 6.5], [2.72, 7.8], [2.65, 8.4], [2.56, 8.56], [2.42, FWD]];
const TOPS = [[2.73, AFT], [2.73, 5.6], [2.72, 6.5], [2.67, 7.8], [2.6, 8.4], [2.52, 8.55], [2.4, FWD]];
const POSTS = [1, 2, 3];                                 // aluminium mullions, by point of FOOT

// the roof, clockwise from the after edge; the helm stands in the notch to starboard
const NOTCH = { t: 0.98, s0: 2.55, s1: 4.82 };
const ROOF = filletAll([[-2.35, 0.92], [2.35, 0.92], [2.62, 1.35], [2.72, NOTCH.s0], [NOTCH.t, NOTCH.s0], [NOTCH.t, NOTCH.s1], [2.92, NOTCH.s1], [2.92, 6.5], [2.86, 7.8], [2.72, 8.7], [2.1, 9.36], [0, ROOF1], [-2.1, 9.36], [-2.72, 8.7], [-2.86, 7.8], [-2.92, 6.5], [-2.92, 4.4], [-2.72, NOTCH.s0], [-2.62, 1.35]],
  [0, 0.3, 0.3, 0.3, 0.06, 0.03, 0.03, 0.06, 0.3, 0.3, 0.4, 0.5, 0.6, 0.5, 0.4, 0.3, 0.3, 0.3, 0.3, 0.3], 3);

export function buildHouse(K, M) {
  glazing(K, M); aftBulkhead(K, M); front(K, M); roof(K, M); lounge(K, M); helm(K, M);
}

function glazing(K, M) {
  for (const sd of [-1, 1]) {
    const at = (L, y, d = 0) => L.map(([t, s]) => [sd * (t + d), typeof y === 'function' ? y(s) : y, s]), out = { face: [sd, 0, 0] };
    K.band(at(FOOT, (s) => sheer(s) - 0.03), at(FOOT, Y.sill), M.gel, out);
    K.window(() => K.band(at(FOOT, Y.sill), at(TOPS, Y.winTop), M.saloonGlass, out));
    K.band(at(TOPS, Y.winTop), at(TOPS, Y.hardUnder + 0.02), M.gel2, out);
    const across = (f) => FOOT.map(([t, s], i) => [sd * (lerp(t, TOPS[i][0], f) + 0.005), lerp(Y.sill, Y.winTop, f), lerp(s, TOPS[i][1], f)]);
    K.band(across(0), across(0.07), M.black, out); K.band(across(0.93), across(1), M.black, out);
    for (const i of POSTS) {
      const [t, s] = FOOT[i], [a, b] = TOPS[i], w = 0.045;
      K.quad([[sd * (t + 0.006), Y.sill, s - w], [sd * (t + 0.006), Y.sill, s + w], [sd * (a + 0.006), Y.winTop, b + w], [sd * (a + 0.006), Y.winTop, b - w]], M.black, out);
      loft(K, [[Y.sill - 0.12, t], [Y.ceil, a]].map(([y, x]) => [[0.05, -0.055], [0.05, 0.055], [0.1, 0.045], [0.1, -0.045]].map(([d, e]) => [sd * (x - d), y, s + e])), M.white, [0, 0]);
    }
    loft(K, [[Y.sill - 0.12, 0], [Y.ceil, 0.02]].map(([y, d]) => [[2.6, 8.36], [2.52, 8.5], [2.34, 8.56], [2.34, 8.49], [2.48, 8.42], [2.54, 8.32]].map(([t, s]) => [sd * (t - d), y, s])), M.white, [0, 0]);   // corner post
    K.box(sd * 2.72, sd * 2.79, AFT - 0.02, AFT + 0.1, Y.sill, Y.winTop, M.black);
    drape(K, M, [sd * 2.6, 5.42], [sd * 2.6, 5.62], Y.sill - 0.06, Y.winTop + 0.03, { tie: 2.35, pleats: 3 }); drape(K, M, [sd * 2.55, 7.55], [sd * 2.55, 7.76], Y.sill - 0.06, Y.winTop + 0.03, { tie: 2.35, pleats: 3 });
  }
}

/** After bulkhead: four tall leaves of glass that slide away behind the helm, solid either side of them. */
function aftBulkhead(K, M) {
  const [a, b] = DOOR, y0 = Y.sole, alc = 1.56;
  K.sheet(AFT, [[-2.76, 2.05], [-2.3, 2.05], [-2.3, y0 + 0.34], [a, y0 + 0.34], [a, y0], [1.72, y0], [1.72, alc], [COAM, alc], [COAM, 2.05], [2.76, 2.05], [2.72, Y.hardUnder + 0.02], [-2.72, Y.hardUnder + 0.02]], M.gel2, {
    holes: [[[a + 0.01, y0 + 0.36], [-1.4, y0 + 0.36], [-1.4, SILL], [b, SILL], [b, HEAD], [a + 0.01, HEAD]]],
  });
  K.faces(a, -1.4, AFT - 0.012, AFT + 0.012, y0, y0 + 0.36, M.gel, ['aft', 'fwd', 'top']);
  for (const t of [a, b]) K.box(t - 0.03, t + 0.03, AFT - 0.035, AFT + 0.03, t < 0 ? y0 + 0.36 : y0, HEAD, M.black);
  K.box(a - 0.03, 1.74, AFT - 0.11, AFT + 0.03, HEAD, HEAD + 0.06, M.black); K.box(-1.4, 1.7, AFT - 0.1, AFT + 0.03, y0, y0 + 0.012, M.black, { walk: true });
  for (const s of [0.085, 0.06, 0.035, 0.01]) K.box(-1.38, 1.68, AFT - s - 0.003, AFT - s + 0.003, y0 + 0.012, y0 + 0.016, M.alu);
  K.ajar(() => {                                         // the leaves, slid to starboard
    for (let i = 0; i < 3; i++) {
      const s = AFT - 0.035 - i * 0.026, t0 = 0.93 + i * 0.02;
      K.quad([[t0, SILL, s], [t0 + 0.74, SILL, s], [t0 + 0.74, HEAD, s], [t0, HEAD, s]], M.glass);
      K.box(t0 - 0.02, t0 + 0.02, s - 0.011, s + 0.011, SILL, HEAD, M.black); K.box(t0, t0 + 0.74, s - 0.011, s + 0.011, SILL, SILL + 0.07, M.black); K.box(t0, t0 + 0.74, s - 0.011, s + 0.011, HEAD - 0.05, HEAD, M.black);
    }
    tube(K, [[0.93, 2.05, AFT - 0.1], [0.93, 2.05, AFT - 0.14], [0.93, 2.35, AFT - 0.14], [0.93, 2.35, AFT - 0.1]], 0.01, M.steel, { bend: 0.03 });
  });
  K.shut(() => { K.leaves(AFT - 0.04, -1.4, b, SILL, HEAD, 3, M.black); K.leaves(AFT - 0.04, a, -1.4, y0 + 0.37, HEAD, 1, M.black); }, [0, y0, AFT]);
}

/** Forward bulkhead: a watertight door to port of the mast, and a deep window each side. */
function front(K, M) {
  const [a, b] = FDOOR, y0 = Y.sole, top = 2.98, s = FWD, w = [[-2.4, -1.12], [-0.18, 2.4]];
  K.sheet(s, [[-2.42, 1.94], [-PITX, 1.94], [-PITX, y0 - 0.02], [PITX, y0 - 0.02], [PITX, 1.94], [2.42, 1.94], [2.4, Y.hardUnder + 0.02], [-2.4, Y.hardUnder + 0.02]], M.gel2, {
    holes: [rounded(a, b, y0 + 0.05, top, 0.09), ...w.map(([p, q]) => rounded(p + 0.04, q - 0.04, Y.sill, Y.winTop, 0.05))],
  });
  for (const [p, q] of w) {
    K.window(() => K.quad([[p + 0.03, Y.sill - 0.01, s + 0.004], [q - 0.03, Y.sill - 0.01, s + 0.004], [q - 0.03, Y.winTop + 0.01, s + 0.004], [p + 0.03, Y.winTop + 0.01, s + 0.004]], M.saloonGlass));
    plate(K, [p, Y.sill - 0.04, s + 0.012], [1, 0, 0], [0, 1, 0], rounded(0, q - p, 0, Y.winTop - Y.sill + 0.08, 0.07), 0.01, M.black, [rounded(0.06, q - p - 0.06, 0.06, Y.winTop - Y.sill + 0.02, 0.04)]);
  }
  K.box(1.08, 1.16, s - 0.05, s + 0.014, Y.sill, Y.winTop, M.black);
  // the door's frame, and the door itself: open against the bulkhead on its forward side, dogged shut when she is
  plate(K, [a - 0.05, y0 + 0.0, s + 0.016], [1, 0, 0], [0, 1, 0], rounded(0, b - a + 0.1, 0, top - y0 + 0.05, 0.12), 0.03, M.alu, [rounded(0.05, b - a + 0.05, 0.05, top - y0, 0.09)]);
  const leaf = (o, ax, n, pane) => {
    const W = b - a - 0.02, H = top - y0 - 0.07;
    plate(K, o, ax, [0, 1, 0], rounded(0, W, 0, H, 0.09), 0.035, M.gel, [rounded(0.09, W - 0.09, 0.5, H - 0.1, 0.06)]);
    const p = (x, y, d) => [o[0] + ax[0] * x + n[0] * d, o[1] + y, o[2] + ax[2] * x + n[2] * d];
    K.quad([p(0.08, 0.49, 0.016), p(W - 0.08, 0.49, 0.016), p(W - 0.08, H - 0.09, 0.016), p(0.08, H - 0.09, 0.016)], pane);
    for (const y of [0.3, 0.95, 1.5]) { K.rod(p(W - 0.05, y, -0.02), p(W - 0.05, y, 0.055), 0.014, M.steel, { seg: 6 }); K.rod(p(W - 0.05, y, 0.055), p(W - 0.17, y, 0.055), 0.009, M.steel, { seg: 6 }); }
  };
  K.ajar(() => leaf([a - 0.05, y0 + 0.21, s + 0.05], [-1, 0, 0.09], [0, 0, 1], M.glass));                                                 // clear of the sunbed's edge
  K.shut(() => leaf([a + 0.01, y0 + 0.055, s + 0.01], [1, 0, 0], [0, 0, 1], Kit.blind));
  K.box(a, b, s - 0.05, s + 0.05, y0 - 0.01, y0 + 0.052, M.steel, { walk: true });
}
const PITX = 0.98;

/** One roof from the stern to the forward cockpit: rounded lip, lining, lamps, solar panels let into it. */
function roof(K, M) {
  const U = Y.hardUnder, R = Y.top, ring = (d, y) => shrink(ROOF, d).map(([t, s]) => [t, y, s]);
  loft(K, [ring(0.16, U), ring(0.05, U + 0.012), ring(0, U + 0.06), ring(0.012, R - 0.06), ring(0.05, R - 0.014), ring(0.13, R)], M.gel, [0, 0]);
  lid(K, shrink(ROOF, 0.13), R, M.gel, true, { walk: true });
  // underneath it is lined over the cockpits; within the deckhouse the saloon has its own ceiling
  const inside = both(FOOT.map(([t, s]) => [t - 0.03, s])); lid(K, shrink(ROOF, 0.16), U, M.liner, false, { holes: [inside] });
  K.below(() => lid(K, both(TOPS), Y.ceil, M.liner, false), Y.sole);
  for (const [t, s] of [[-1.7, 1.7], [0, 1.7], [1.7, 1.7], [-1.7, 3.2], [-0.3, 3.2], [-1.7, 4.4], [-0.3, 4.4], [-1.5, 9.0], [1.5, 9.0], [0, 9.2]]) spot(K, M, t, U, s, 0.036);
  for (const t of [-0.98, -2.4]) K.box(t - 0.012, t + 0.012, 1.3, 4.7, U - 0.004, U, M.dim); K.box(-2.3, 0.9, 2.42, 2.45, U - 0.004, U, M.dim);
  for (const sd of [-1, 1]) decal(K, M, 'grille', [[sd * 1.3 - 0.08, U - 0.004, 2.0], [sd * 1.3 + 0.08, U - 0.004, 2.0], [sd * 1.3 + 0.08, U - 0.004, 2.16], [sd * 1.3 - 0.08, U - 0.004, 2.16]], [0, -1, 0]);
  tube(K, [[-2.3, U - 0.035, 1.2], [2.3, U - 0.035, 1.2]], 0.032, M.canvas, { seg: 8 });                                            // the blind across the stern, rolled up
  // posts: two at the after corners, one each side where the coaming ends
  for (const sd of [-1, 1]) {
    loft(K, [[1.62, sheer(2.2) - 0.02, 0.1], [1.36, U + 0.01, 0.075]].map(([s, y, w]) => [[-0.035, -w], [0.035, -w], [0.035, w], [-0.035, w]].map(([d, e]) => [sd * (2.42 + d), y, s + e + 0.12])), M.gel, [0, 0]);
    if (sd < 0) K.rod([sd * 2.66, sheer(3.2), 3.35], [sd * 2.66, U + 0.01, 3.25], 0.024, M.steel, { seg: 10 });
  }
  // four rigid panels, set flush, either side of a walkway to the mast (Cruising World counts four of 400 W)
  for (const [t0, t1] of [[-2.55, -0.55], [0.55, 2.55]]) for (const [a, b] of [[5.95, 6.93], [6.98, 7.96]]) { if (t0 > 0 && a < 6.2) { panel(K, M, t0 + 1.05, t1, a, b); continue; } panel(K, M, t0, t1, a, b); }
  // forward edge: grab rails and the two hatches over the saloon
  for (const sd of [-1, 1]) {
    tube(K, [[sd * 2.78, R + 0.0, 6.0], [sd * 2.78, R + 0.07, 6.05], [sd * 2.72, R + 0.07, 7.7], [sd * 2.72, R + 0.0, 7.75]], 0.012, M.steel, { bend: 0.05 });
    plate(K, [sd * 1.3 - 0.27, R, 8.1], [1, 0, 0], [0, 0, 1], rounded(0, 0.54, 0, 0.5, 0.05), -0.018, M.alu); plate(K, [sd * 1.3 - 0.24, R + 0.018, 8.13], [1, 0, 0], [0, 0, 1], rounded(0, 0.48, 0, 0.44, 0.04), -0.006, M.darkGlass);
  }
}
function panel(K, M, t0, t1, a, b) { K.prism(rounded(t0, t1, a, b, 0.03, 2), Y.top, Y.top + 0.008, M.solar); }

/** Lounge on the roof to port of the helm: a C of seats round a table, a sunpad ahead of it, reached by steps from the port side deck. */
function lounge(K, M) {
  const R = Y.top, C = M.cushionOut, base = R + 0.24, seat = R + 0.37, back = R + 0.58, G = M.gel;
  const seats = [[[-2.3, -1.68], [2.05, 4.1]], [[-1.68, 0.12], [2.05, 2.67]], [[0.12, 0.74], [2.05, 3.55]]];                         // port, aft, starboard
  for (const [[a, b], [c, d]] of seats) K.rbox(a, b, c, d, R, base, G, 0.03);
  pads(K, C, [-2.14, -1.66], [2.67, 4.08], [base, seat], { ns: 2 }); pads(K, C, [-2.14, 0.58], [2.21, 2.67], [base, seat], { nt: 4 }); pads(K, C, [0.1, 0.58], [2.67, 3.53], [base, seat]);
  pads(K, C, [-2.32, -2.12], [2.2, 4.08], [base, back], { ns: 3, r: 0.06 }); pads(K, C, [-2.32, 0.76], [2.02, 2.22], [base, back], { nt: 4, r: 0.06 }); pads(K, C, [0.56, 0.76], [2.2, 3.53], [base, back], { ns: 2, r: 0.06 });
  // table on one pedestal
  lathe(K, -0.78, R, 3.32, [[0.16, 0], [0.15, 0.02], [0.05, 0.04], [0.05, 0.54], [0.12, 0.56]], M.steel, 14); solid(K, filletAll([[-1.28, 2.95], [-0.28, 2.95], [-0.28, 3.7], [-1.28, 3.7]], 0.1), [[0.01, R + 0.56], [0, R + 0.57], [0, R + 0.59], [0.01, R + 0.6]], M.tableTop, [1, 1]);
  bowl(K, M.satin(0x9a6a3c), -0.78, R + 0.6, 3.32, 0.13, 0.07);
  // sunpad, ahead of the seats, with its bolster
  K.rbox(-2.0, 0.6, 4.55, 5.85, R, R + 0.1, G, 0.03); pads(K, C, [-2.0, 0.6], [4.55, 5.85], [R + 0.1, R + 0.22], { nt: 3, r: 0.05 }); for (const t of [-1.57, -0.7, 0.17]) K.rod([t - 0.36, R + 0.29, 5.72], [t + 0.36, R + 0.29, 5.72], 0.075, M.pillowTan, { seg: 12 });
  pillow(K, M, M.pillowSea, -1.9, seat, 3.7, 90, 0.42); pillow(K, M, M.linen, -1.86, seat, 2.6, 45, 0.42); pillow(K, M, M.pillowTan, 0.34, seat, 2.56, 330, 0.42);
  // rail round it, open to port where the steps come up
  const h = 0.59, posts = (P) => P.forEach(([t, s]) => { K.rod([t, R, s], [t, R + h, s], 0.0125, M.steel, { seg: 7 }); K.rod([t, R, s], [t, R + 0.012, s], 0.032, M.steel, { seg: 8 }); });
  const P1 = [[-2.5, 3.3], [-2.48, 2.0], [-1.5, 1.86], [0, 1.86], [0.85, 1.92], [0.88, 2.5]]; posts(P1);
  for (const k of [1, 0.52]) tube(K, P1.map(([t, s]) => [t, R + h * k, s]), k === 1 ? 0.0125 : 0.006, M.steel, { bend: 0.1 });
  const P2 = [[-2.66, 4.25], [-2.7, 5.1], [-2.66, 5.85]]; posts(P2); for (const k of [1, 0.52]) tube(K, P2.map(([t, s]) => [t, R + h * k, s]), k === 1 ? 0.0125 : 0.006, M.steel, { bend: 0.1 });
  // steps from the side deck, on two stringers
  const yd = sheer(4), n = 4, rise = (R - yd) / (n + 1);
  for (let i = 0; i < n; i++) { const s = 4.66 - i * 0.27, y = yd + rise * (i + 1); K.rbox(-3.32, -2.93, s - 0.27, s, y - 0.035, y, M.tableTop, 0.012, { walk: true }); }
  for (const t of [-3.3, -2.95]) K.pipe([[t, yd, 4.86], [t, R - 0.04, 3.52]], 0.018, M.steel, { seg: 8 });
  K.box(-3.32, -2.8, 3.3, 3.6, R - 0.035, R, G, { walk: true }); for (const s of [3.34, 3.56]) K.rod([-3.28, R - 0.03, s], [-3.05, yd + 0.01, s], 0.014, M.steel, { seg: 7 });
  tube(K, [[-3.36, yd, 4.8], [-3.36, yd + 0.85, 4.78], [-3.36, R + 0.75, 3.6], [-3.36, R + 0.75, 3.3], [-3.36, R - 0.02, 3.3]], 0.0135, M.steel, { bend: 0.12 });
}

/** Raised helm to starboard: floor level with the side deck, seat for two, wheel and dash against the deckhouse, three winches on the roof's edge, hardtop. */
function helm(K, M) {
  const f = Y.helm, R = Y.top, y = Y.sole, C = M.cushionOut, G = M.gel, s0 = 3.42, s1 = AFT - 0.015;
  K.faces(1.02, 2.8, s0, s1, y, f - 0.02, G, ['-t']); K.box(1.0, 2.82, s0 - 0.02, s1, f - 0.05, f - 0.01, G); K.box(1.03, 2.79, s0, s1 - 0.01, f - 0.01, f, M.teak, { walk: true });
  K.quad([[1.02, y, s0], [1.5, y, s0], [1.5, f - 0.02, s0], [1.02, f - 0.02, s0]], G, { face: [0, 0, 1] }); K.quad([[1.5, y + 0.34, s0], [COAM, y + 0.34, s0], [COAM, f - 0.02, s0], [1.5, f - 0.02, s0]], G, { face: [0, 0, 1] });
  K.faces(COAM, 2.8, s0, s1, sheer(3.4) - 0.02, f - 0.02, G, ['+t', 'aft']);
  // fridge under it, beside the steps (published), with a locker ahead
  for (const [a, b, m] of [[3.5, 3.86, M.alu]]) { plate(K, [1.012, y + 0.12, a], [0, 0, 1], [0, 1, 0], rounded(0, b - a, 0, 0.82, 0.03), -0.012, m); K.box(0.984, 0.998, b - 0.05, b - 0.03, y + 0.42, y + 0.62, M.black); }
  // three steps up from the cockpit
  const rise = (f - y) / 4;
  for (let i = 0; i < 3; i++) { const t = 0.28 + i * 0.245, yT = y + rise * (i + 1); K.rbox(t, t + 0.265, 3.92, 4.48, yT - 0.04, yT, M.tableTop, 0.014, { walk: true }); K.box(t + 0.04, t + 0.24, 4.17, 4.23, yT - 0.07, yT - 0.04, M.steel); }
  plate(K, [0.24, y, 4.17], [0.245, rise, 0], [0, 1, 0], [[0, 0], [1.05, 0], [1.05, 0.11], [0, 0.11]], -0.06, M.satin(0x3b3835));
  tube(K, [[0.98, f, 3.86], [0.98, f + 0.95, 3.86], [0.62, f + 0.62, 3.86], [0.3, y + 1.15, 3.86], [0.3, y, 3.86]], 0.014, M.steel, { bend: 0.1 });

  // seat for two over the starboard settee, on a moulded pedestal
  const tub = filletAll([[1.22, 2.62], [2.66, 2.62], [2.66, 3.36], [1.22, 3.36]], 0.14);
  solid(K, tub, [[0.3, 2.62], [0.12, 2.64], [0.02, 2.74], [0, 2.83]], G, [1, 1]);
  loft(K, [[0.3, f - 0.05, 3.38], [0.26, 2.5, 3.3], [0.4, 2.65, 3.1]].map(([w, yy, s]) => [[1.94 - w, s - 0.3], [1.94 + w, s - 0.3], [1.94 + w, s + 0.04], [1.94 - w, s + 0.04]].map(([t, q]) => [t, yy, q])), G, [1, 0]);
  pads(K, C, [1.27, 2.61], [2.78, 3.35], [2.82, 2.93], { nt: 2 }); K.rbox(1.22, 2.66, 2.6, 2.72, 2.8, 3.3, G, 0.05);
  for (const t of [1.6, 2.28]) leaning(K, t, 3.17, 2.76, 0.66, 0.5, 0.1, -0.1, C);
  tube(K, [[1.24, 2.85, 2.72], [1.24, 3.05, 2.76], [1.24, 3.05, 3.2], [1.24, 2.85, 3.26]], 0.013, M.steel, { bend: 0.07 }); tube(K, [[2.64, 2.85, 2.72], [2.64, 3.05, 2.76], [2.64, 3.05, 3.2], [2.64, 2.85, 3.26]], 0.013, M.steel, { bend: 0.07 });

  // console against the deckhouse, carried up to the roof, and the dash tilted on its after face
  K.rbox(1.2, 2.72, 4.5, 4.9, f, f + 0.78, G, 0.05); loft(K, [[4.5, f + 0.72, 1.2, 2.72], [4.62, R + 0.02, 1.16, 2.76]].map(([s, yy, a, b]) => [[a, s], [b, s], [b, 4.92], [a, 4.92]].map(([t, q]) => [t, yy, q])), G, [0, 1]);
  const O = [1.42, f + 0.755, 4.503], ay = [0, R - f - 0.74, 0.115], L = Math.hypot(ay[1], ay[2]), at = (x, u, d = 0) => [O[0] + x, O[1] + (ay[1] * u + ay[2] * d) / L, O[2] + (ay[2] * u - ay[1] * d) / L];
  plate(K, at(0, 0.02, 0.002), [1, 0, 0], ay, rounded(0, 1.18, 0, 0.38, 0.05), 0.012, M.gloss(0x0b0d0f));
  const page = (name, x0, x1, u0, u1, screen) => { plate(K, at(0, 0, 0.014), [1, 0, 0], ay, rounded(x0 - 0.012, x1 + 0.012, u0 - 0.012, u1 + 0.012, 0.012, 2), 0.006, M.satin(0x24282b)); decal(K, M, name, [at(x0, u0, 0.022), at(x1, u0, 0.022), at(x1, u1, 0.022), at(x0, u1, 0.022)], [0, 0.3, 1], { screen }); };
  page('chart', 0.38, 0.8, 0.07, 0.35, 'chart'); page('wind', 0.06, 0.2, 0.24, 0.35, 'wind'); page('data', 0.06, 0.2, 0.08, 0.19, 'data'); page('gauges', 0.88, 1.08, 0.21, 0.35); page('audio', 0.88, 1.08, 0.08, 0.155);
  plate(K, at(0.235, 0.08, 0.014), [1, 0, 0], ay, rounded(0, 0.1, 0, 0.26, 0.012, 2), 0.006, M.satin(0x15181a));
  const w = [1.92, f + 0.72, 4.33];                      // close to the console, as the reviews complain
  K.as('wheel', () => {
    K.add(new THREE.TorusGeometry(0.41, 0.0165, 7, 34).translate(w[0], w[1], -w[2]), M.black); K.rod([w[0], w[1], w[2] - 0.02], [w[0], w[1], w[2] + 0.03], 0.055, M.black, { seg: 12 }); K.rod([w[0], w[1], w[2] - 0.028], [w[0], w[1], w[2] - 0.02], 0.03, M.steel, { seg: 10 });
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5, p = (r, d = 0) => [w[0] + r * Math.sin(a + d), w[1] + r * Math.cos(a + d), w[2]]; K.rod(p(0.03), p(0.41), 0.0115, M.steel, { seg: 6 }); }
  }, { at: w, r: 0.41 });
  K.rod([w[0], w[1], w[2] + 0.02], [w[0], w[1], 4.54], 0.032, M.steel, { seg: 10 });
  // throttles to starboard, foot switches for the winches (Yachting World), handhold
  K.rbox(2.44, 2.7, 4.28, 4.52, f + 0.5, f + 0.64, G, 0.03); for (const t of [2.51, 2.63]) { K.rod([t, f + 0.64, 4.4], [t, f + 0.79, 4.45], 0.008, M.steel, { seg: 6 }); K.rod([t - 0.02, f + 0.795, 4.452], [t + 0.02, f + 0.795, 4.452], 0.013, M.black, { seg: 8 }); }
  for (const t of [1.32, 1.45, 1.58]) { K.rod([t, f, 4.36], [t, f + 0.02, 4.36], 0.045, M.black, { seg: 12 }); K.rod([t, f + 0.02, 4.36], [t, f + 0.026, 4.36], 0.03, M.dim, { seg: 10 }); }
  tube(K, [[1.24, R + 0.02, 4.72], [1.24, R + 0.14, 4.7], [2.68, R + 0.14, 4.7], [2.68, R + 0.02, 4.72]], 0.014, M.steel, { bend: 0.06 });

  // winches and clutches on a plinth at the roof's edge: every line comes back here from the mast
  solid(K, filletAll([[1.1, 4.94], [2.76, 4.94], [2.72, 5.86], [1.1, 5.86]], 0.12), [[-0.04, R - 0.01], [0, R + 0.045], [0.02, R + 0.055]], G, [0, 1]);
  const yT = R + 0.055, rope = [M.satin(0x9a9c9e), M.satin(0xb58a2a), M.satin(0x1f7a3d), M.satin(0x3a4046), M.satin(0xa5281f), M.satin(0xd9d6cc)];
  for (const [t, s, r] of WINCH) winch(K, M, t, yT, s, 1, r == null ? null : rope[r]);
  clutches(K, M, 1.32, yT, 5.7, 4, rope); clutches(K, M, 1.62, yT, 5.7, 4, rope.slice(2));
  for (let i = 0; i < 6; i++) { const x = i < 4 ? 1.32 + (i - 1.5) * 0.042 : 1.62 + (i - 5.5) * 0.042, t = 0.24 + i * 0.045; K.pipe([[x, yT + 0.03, 5.8], [t + 0.12, R + 0.05, 6.05], [t, R + 0.03, 7.9], [t * 0.7, R + 0.08, MAST[0] - 0.05]], 0.006, rope[i], { seg: 5 }); }
  K.rbox(0.18, 0.56, 7.86, 7.98, R, R + 0.05, M.black, 0.012);
  K.rod([1.3, yT + 0.14, 5.24], [1.32, yT + 0.04, 5.56], 0.007, rope[0], { seg: 5 }); K.rod([1.84, yT + 0.14, 5.36], [1.62, yT + 0.04, 5.56], 0.007, rope[1], { seg: 5 });

  // hardtop over it on four legs, with the clear panel for a look at the mainsail
  const low = 4.36, top = 4.46, plan = filletAll([[0.98, 2.5], [2.78, 2.5], [2.84, 4.9], [2.5, 5.42], [1.28, 5.42], [0.96, 4.9]], 0.25, 4), hole = rounded(1.5, 2.3, 3.4, 4.2, 0.06);
  loft(K, [shrink(plan, 0.08).map(([t, s]) => [t, low, s]), shrink(plan, 0.01).map(([t, s]) => [t, low + 0.02, s]), plan.map(([t, s]) => [t, low + 0.06, s]), shrink(plan, 0.08).map(([t, s]) => [t, top, s])], G, [0, 0]);
  lid(K, shrink(plan, 0.08), top, G, true, { holes: [hole] }); lid(K, shrink(plan, 0.08), low, M.liner, false, { holes: [hole] });
  K.quad([[1.5, top - 0.03, 3.4], [2.3, top - 0.03, 3.4], [2.3, top - 0.03, 4.2], [1.5, top - 0.03, 4.2]], M.glass); for (let i = 0; i < hole.length; i++) { const [p, q] = [hole[i], hole[(i + 1) % hole.length]]; K.quad([[p[0], low, p[1]], [q[0], low, q[1]], [q[0], top, q[1]], [p[0], top, p[1]]], M.black, { face: [1.9 - p[0], 0, p[1] - 3.8] }); }
  for (const [a, b] of [[[1.06, R, 2.44], [1.1, low + 0.01, 2.72]], [[2.62, R, 2.44], [2.68, low + 0.01, 2.72]], [[1.14, R, 5.42], [1.16, low + 0.01, 5.04]], [[2.7, R, 5.42], [2.68, low + 0.01, 5.0]]]) { K.rod(a, b, 0.024, M.steel, { seg: 9 }); K.rod(a, [a[0], a[1] + 0.02, a[2]], 0.045, M.steel, { seg: 10 }); }
  for (const s of [3.1, 4.6]) spot(K, M, 1.9, low, s, 0.034);
  const roll = shrink(plan, 0.12).filter(([, s]) => s > 4.7); tube(K, roll.map(([t, s]) => [t, low - 0.035, s]), 0.032, M.canvas, { seg: 7, bend: 0.001 });       // clear curtains, rolled
}
/** The three winches: [t, s, colour of the line on it]. */
export const WINCH = [[1.3, 5.14, 0], [1.84, 5.26, 1], [2.38, 5.14, null]];
