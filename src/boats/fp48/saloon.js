// Saloon and galley on the bridgedeck, and the stairs down into the hulls. Positions are traced from the builder's
// saloon plan; joinery and fittings follow interior photos 19 to 31 and YACHT's saloon photo (URLs in NOTES.md).

import { Y, sheer, houseFoot, SOLE, LOW, LEDGE, SIDE, PS, SS, ceilY } from './lines.js';
import { range } from './hull.js';
import {
  filletAll, lid, tube, lathe, plate, rounded, decal, pic, kick, pillow, drape, pads, spot, solid, soft, fronts, upright, books, bowl, sprig, tap,
} from './parts.js';

export function buildSaloon(K, M) {
  const y = Y.sole, top = y + 0.87, P = K.side(-1), S = K.side(1);

  K.prism([[-1.38, 5.76], [1.4, 5.76], [1.4, 9.28], [-0.2, 9.28], [-0.2, 8.82], [-1.48, 8.82], [-1.48, PS.s1], [-PS.us[0], PS.s1], [-PS.us[0], PS.s0], [-1.38, PS.s0]], y - 0.06, y, M.sole, { walk: true });

  // dashboard under the windscreen, with the deep oak ledge behind the glass
  const inner = [[-SIDE, 8.55], [-2.28, 8.98], [-1.95, 9.27], [1.95, 9.27], [2.28, 8.98], [SIDE, 8.55]];
  K.wall(inner, top, LEDGE - 0.02, 0.03, M.oak);
  K.wall([[-0.2, 9.27], [1.95, 9.27]], y, top, 0.03, M.oak);
  K.prism([...inner, [2.76, 8.55], [2.59, 9.3], [2.37, 9.6], [1.83, 9.93], [-1.83, 9.93], [-2.37, 9.6], [-2.59, 9.3], [-2.76, 8.55]], LEDGE - 0.025, LEDGE, M.oak);
  for (const t of [-1.2, 0.75, 1.5]) K.box(t - 0.12, t + 0.12, 9.78, 9.83, LEDGE, LEDGE + 0.002, M.dim);       // air vents below the glass

  // sides below the glazing, and the ledge out to the glass
  for (const [sd, H, a] of [[-1, P, 5.8], [1, S, 6.82]]) {
    H.wallU(SIDE, a, 8.55, sd < 0 ? top : ceilY(7.5), LEDGE, -1, M.oak);
    const ss = range(a, 8.55, 0.45);
    K.band(ss.map((s) => [sd * SIDE, LEDGE, s]), ss.map((s) => [sd * (houseFoot(s) - 0.02), LEDGE, s]), M.oak, { face: [0, 1, 0] });
  }
  const sill = (pts) => K.band(pts.map(([t, s]) => [t, LEDGE - 0.02, s]), pts.map(([t, s]) => [t, Y.sill - 0.005, s]), M.liner2);   // up to the glass
  sill([[-2.76, 8.55], [-2.59, 9.3], [-2.37, 9.6], [-1.83, 9.93], [1.83, 9.93], [2.37, 9.6], [2.59, 9.3], [2.76, 8.55]]);
  for (const [sd, a] of [[-1, 5.8], [1, 6.82]]) sill(range(a, 8.55, 0.45).map((s) => [sd * (houseFoot(s) - 0.025), s]));

  galley(K, M, P, y, top);
  lounge(K, M, S, y);
  column(K, M, S, y);

  // mast support
  K.rbox(-0.15, 0.15, 8.92, 9.4, y, Y.ceil, M.liner, 0.04);
  for (const yy of [y + 1.25, y + 1.36]) pic(K, M, 'socket', 's', 8.917, -1, -0.045, 0.045, yy, yy + 0.05);

  // ceiling: dropped beige panel round the skylight with light coves down both sides, beige perimeter, square downlights
  const yc = Y.ceil;
  K.prism(filletAll([[-1.0, 6.2], [1.0, 6.2], [1.0, 8.85], [-1.0, 8.85]], 0.08), yc - 0.05, yc - 0.004, M.beige, { holes: [rounded(-0.3, 0.3, 6.95, 8.45, 0.06)] });
  plate(K, [-0.3, yc - 0.05, 6.95], [1, 0, 0], [0, 0, 1], rounded(-0.035, 0.635, -0.035, 1.535, 0.08), -0.008, M.white, [rounded(0.0, 0.6, 0, 1.5, 0.06)]);
  const seam = (t0, t1, s0, s1, yy) => K.quad([[t0, yy, s0], [t1, yy, s0], [t1, yy, s1], [t0, yy, s1]], M.dim, { face: [0, -1, 0] });
  for (const s of [6.95, 8.45]) { seam(-1.0, -0.34, s, s + 0.004, yc - 0.0515); seam(0.34, 1.0, s, s + 0.004, yc - 0.0515); }
  for (const sd of [-1, 1]) {
    K.box(sd * 1.02, sd * 1.05, 6.25, 8.8, yc - 0.012, yc + 0.001, M.lamp); K.box(sd * 1.01, sd * 1.016, 6.2, 8.85, yc - 0.03, yc - 0.004, M.white);
    K.quad([[sd * 1.75, yc - 0.004, 5.85], [sd * 2.6, yc - 0.004, 5.85], [sd * 2.6, yc - 0.004, 8.4], [sd * 1.75, yc - 0.004, 8.9]], M.beige, { face: [0, -1, 0] });
    K.box(sd * 1.742, sd * 1.75, 5.85, 8.9, yc - 0.012, yc - 0.003, M.white); seam(Math.min(sd * 1.75, sd * 2.6), Math.max(sd * 1.75, sd * 2.6), 7.15, 7.154, yc - 0.0055);
  }
  for (const [t, s] of [[-2.1, 6.3], [-2.1, 7.2], [-2.1, 8.1], [2.1, 7.3], [2.1, 8.1], [-0.65, 6.5], [0.65, 6.5], [-0.65, 8.6], [0.65, 8.6], [0, 5.95], [-1.35, 6.3], [-1.35, 7.5], [1.35, 8.3]]) spot(K, M, t, Math.abs(t) < 1 && s > 6.2 ? yc - 0.05 : Math.abs(t) > 1.75 ? yc - 0.004 : yc, s, 0.034);

  companion(K, M, -1, PS); companion(K, M, 1, SS);
}

// ------------------------------------------------------------------ lounge

/** Starboard: U-shaped sofa round a low table, and the open shelf behind it. */
function lounge(K, M, S, y) {
  const F = M.fabric, b = y + 0.3, q = y + 0.45;
  K.box(1.24, 1.93, SS.s1, 9.2, y, b, M.oak); K.box(0.0, 1.24, 8.46, 9.2, y, b, M.oak); K.box(-0.6, -0.05, 7.68, 8.86, y, b, M.oak);
  kick(K, M, [[-0.6, 8.79], [-0.6, 7.68], [-0.05, 7.68], [-0.05, 8.46], [1.24, 8.46], [1.24, SS.s1]], y);
  for (const s of [7.98, 8.2]) K.box(1.236, 1.24, s, s + 0.004, y + 0.09, b, M.gap);
  K.box(0.6, 0.604, 8.456, 8.46, y + 0.09, b, M.gap);
  pads(K, F, [1.2, 1.78], [7.56, 9.1], [b, q], { ns: 2 }); pads(K, F, [0.0, 1.2], [8.4, 9.1], [b, q], { nt: 2 }); pads(K, F, [-0.65, -0.02], [7.62, 8.88], [b, q], { ns: 2 });
  pads(K, F, [1.74, 1.94], [7.56, 9.2], [y + 0.42, y + 0.86], { ns: 3, r: 0.06 }); pads(K, F, [0.18, 1.76], [9.0, 9.23], [y + 0.42, y + 0.86], { nt: 3, r: 0.06 }); pads(K, F, [-0.65, -0.17], [8.8, 8.98], [y + 0.42, y + 0.8], { r: 0.06 });
  pillow(K, M, M.pillowSage, 1.58, q, 7.85, 270, 0.42); pillow(K, M, M.pillowCream, 1.58, q, 8.3, 270, 0.42);
  pillow(K, M, M.pillowRust, 1.5, q, 8.8, 225, 0.4); pillow(K, M, M.pillowCream, 0.95, q, 8.85, 180, 0.42); pillow(K, M, M.pillowSage, 0.5, q, 8.85, 180, 0.4);
  // knitted throw over the end of the chaise
  soft(K, filletAll([[-0.665, 7.78], [-0.005, 7.78], [-0.005, 8.1], [-0.665, 8.1]], 0.04), y + 0.33, q + 0.012, M.towel, 0.03);
  // low table: oak box with a thick white top (photos 25 and 30)
  soft(K, filletAll([[0.15, 7.3], [0.67, 7.3], [0.67, 7.95], [0.15, 7.95]], 0.04), y + 0.085, y + 0.37, M.oak, 0.01);
  solid(K, filletAll([[0.19, 7.34], [0.63, 7.34], [0.63, 7.91], [0.19, 7.91]], 0.03), [[0, y], [0, y + 0.09]], M.black, [0, 0]);
  soft(K, filletAll([[0.1, 7.25], [0.72, 7.25], [0.72, 8.0], [0.1, 8.0]], 0.07), y + 0.37, y + 0.42, M.counter, 0.016);
  bowl(K, M.satin(0x8a5c33), 0.5, y + 0.42, 7.78, 0.1, 0.06); books(K, M, 0.34, y + 0.42, 7.5, 1, 3, true);
  K.rbox(-0.74, -0.57, 7.9, 8.4, y, y + 0.58, F, 0.05); K.rbox(-0.76, -0.55, 7.88, 8.42, y + 0.58, y + 0.61, M.oak, 0.012);   // arm with an oak cap
  // shelf behind the sofa with its fiddle and a few things on it; outboard of it the passage below is open to the saloon
  K.box(1.94, 2.12, SS.s1, 8.22, y + 0.84, y + 0.88, M.oak); K.box(1.94, SIDE, 8.22, 8.98, y + 0.84, y + 0.88, M.oak);
  S.wallS(SS.s1, 1.2, 1.94, y, y + 0.42, -1, M.oak); S.wallS(SS.s1, 1.94, 2.13, y, y + 0.84, -1, M.oak);
  S.wallS(8.2, 2.1, SIDE, LOW, y + 0.84, -1, M.oak);
  tube(K, [[2.12, y + 0.88, 7.56], [2.12, y + 1.02, 7.56], [2.12, y + 1.02, 8.18], [2.12, y + 0.88, 8.18]], 0.012, M.steel, { bend: 0.05 });
  bowl(K, M.wicker, 2.3, y + 0.88, 8.66, 0.13, 0.14); sprig(K, M.satin(0x6f8459), 2.3, y + 0.93, 8.66, 0.17, 0.2, 14);
  for (const [a, c] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) K.rod([2.06 + a * 0.05, y + 0.88, 8.42 + c * 0.05], [2.06 + a * 0.05, y + 1.08, 8.42 + c * 0.05], 0.006, M.tableTop, { seg: 5 });   // lantern
  K.box(2.0, 2.12, 8.36, 8.48, y + 1.08, y + 1.092, M.tableTop); K.box(2.0, 2.12, 8.36, 8.48, y + 0.88, y + 0.892, M.tableTop); K.rod([2.06, y + 0.892, 8.42], [2.06, y + 0.99, 8.42], 0.028, M.linen, { seg: 10 });
  books(K, M, 1.2, LEDGE, 9.42, 1, 4, true);
}

/** Starboard aft: full-height oak column, grain upright, with the instruments over the fridge and freezer (photos 28 and 29). */
function column(K, M, S, y) {
  const u = 1.1, s0 = 5.8, s1 = SS.s0, dark = M.gloss(0x111417);
  upright(S.wallU(u, s0, s1, y, Y.ceil, -1, M.oak)); kick(K, M, [[u, s1], [u, s0 + 0.2]], y);
  upright(S.wallS(s1, u, 2.15, y, Y.ceil, 1, M.oak)); S.sheet(s1, [[2.15, ceilY(6.8)], [2.92, ceilY(6.8)], [2.93, Y.sill], [2.84, Y.winTop], [2.81, Y.ceil], [2.15, Y.ceil]], M.oak2);
  fronts(S, M, 'u', u, -1, [5.99, 6.4, 6.8], [y + 0.1, y + 0.62, y + 1.2], M.oak, (i, j) => (j ? (i ? 'barL' : 'barR') : i ? 'barL' : 'barR'), { vert: true });
  fronts(S, M, 'u', u, -1, [5.99, 6.4, 6.8], [y + 1.78, Y.ceil - 0.02], M.oak, (i) => (i ? 'barL' : 'barR'), { vert: true });
  // recessed dark panel between the doors: plotter, wind and data displays, radio, battery page, breakers
  K.box(u - 0.006, u, 5.99, 6.8, y + 1.205, y + 1.775, dark);
  const page = (name, a, b, y0, y1, screen) => { K.box(u - 0.016, u - 0.006, a - 0.012, b + 0.012, y0 - 0.012, y1 + 0.012, M.black); pic(K, M, name, 't', u - 0.0175, -1, a, b, y0, y1, { screen }); };
  page('chart', 6.45, 6.77, y + 1.52, y + 1.74, 'chart'); page('wind', 6.63, 6.77, y + 1.38, y + 1.485, 'wind'); page('data', 6.45, 6.59, y + 1.38, y + 1.485, 'data');
  page('audio', 6.03, 6.21, y + 1.66, y + 1.728); page('gauges', 6.25, 6.38, y + 1.63, y + 1.728); page('breakers', 6.45, 6.77, y + 1.235, y + 1.345); page('breakers', 6.03, 6.37, y + 1.235, y + 1.345);
  // VHF handset on its hook, with the coiled lead
  K.rbox(u - 0.05, u - 0.006, 6.28, 6.35, y + 1.43, y + 1.56, M.black, 0.012); K.box(u - 0.052, u - 0.05, 6.29, 6.34, y + 1.5, y + 1.545, M.dim);
  tube(K, [[u - 0.03, y + 1.43, 6.31], [u - 0.035, y + 1.37, 6.27], [u - 0.03, y + 1.37, 6.2], [u - 0.012, y + 1.44, 6.18]], 0.006, M.black, { seg: 5, bend: 0.03 });
  K.rbox(u - 0.035, u - 0.006, 6.05, 6.14, y + 1.42, y + 1.56, M.black, 0.01);
  drape(K, M, [1.045, 5.8], [1.045, 5.97], y + 0.04, y + 1.98, { tie: y + 0.95, deep: 0.07, pleats: 3 });       // curtain drawn back beside the door
  // television on the forward face, over the stairs
  K.rbox(1.24, 2.08, s1 + 0.004, s1 + 0.034, y + 1.12, y + 1.62, M.black, 0.01); pic(K, M, 'tv', 's', s1 + 0.0355, 1, 1.255, 2.065, y + 1.14, y + 1.605);
  for (const t of [1.32]) pic(K, M, 'socket', 's', s1 + 0.004, 1, t, t + 0.1, y + 0.96, y + 1.01);
}

// ------------------------------------------------------------------ galley

function galley(K, M, P, y, top) {
  const e = PS.s0 - 0.002, under = top - 0.04;
  // main block along the port side, open to the cockpit through the door: drawers, oven, a narrow pull-out
  P.wallU(1.37, 5.8, e, y, under, -1, M.oak); P.wallS(e, 1.37, 2.32, y - 0.03, under, 1, M.oak); kick(K, M, [[-1.37, 5.8], [-1.37, e]], y);
  fronts(P, M, 'u', 1.37, -1, [5.82, 6.3, 6.77], [y + 0.095, y + 0.36, y + 0.6, under - 0.012], M.oak, () => 'bar'); fronts(P, M, 'u', 1.37, -1, [7.39, e - 0.01], [y + 0.095, under - 0.012], M.oak, () => 'barL');
  // worktop with the sink cut out of it
  const sink = [-1.81, -1.49, 6.2, 6.64];
  K.prism(filletAll([[-SIDE, 5.8], [-1.35, 5.8], [-1.35, PS.s0], [-SIDE, PS.s0]], [0, 0.004, 0.02, 0.02, 0.004], 2), under, top, M.counter, { holes: [rounded(...sink, 0.05)] });
  const [a, b, c, d] = sink, yb = top - 0.2; lid(K, [[a - 0.01, c - 0.01], [b + 0.01, c - 0.01], [b + 0.01, d + 0.01], [a - 0.01, d + 0.01]], yb, M.alu); K.rod([(a + b) / 2, yb, 6.42], [(a + b) / 2, yb + 0.004, 6.42], 0.045, M.black, { seg: 12 });
  for (const [p, q, n] of [[[a, c], [b, c], [0, 0, -1]], [[a, d], [b, d], [0, 0, 1]], [[a, c], [a, d], [1, 0, 0]], [[b, c], [b, d], [-1, 0, 0]]]) K.quad([[p[0], yb, p[1]], [q[0], yb, q[1]], [q[0], under + 0.004, q[1]], [p[0], under + 0.004, p[1]]], M.alu, { face: n });
  for (let i = 0; i < 6; i++) K.box(-1.78 + i * 0.05, -1.772 + i * 0.05, 5.9, 6.14, top, top + 0.0015, M.dim);            // drainer grooves
  K.rod([-1.9, top, 6.42], [-1.9, top + 0.02, 6.42], 0.026, M.steel, { seg: 10 }); tube(K, [[-1.9, top, 6.42], [-1.9, top + 0.3, 6.42], [-1.7, top + 0.3, 6.42], [-1.7, top + 0.22, 6.42]], 0.012, M.steel, { seg: 8, bend: 0.08 }); K.rod([-1.9, top + 0.1, 6.42], [-1.9, top + 0.13, 6.49], 0.007, M.steel, { seg: 6 });
  lathe(K, -1.93, top, 6.64, [[0.03, 0], [0.032, 0.12], [0.012, 0.14], [0.012, 0.17]], M.satin(0xc9a56a), 10);            // soap
  // gas hob: black glass, cast-iron grates, knobs (photo 22)
  K.rbox(-1.93, -1.42, 6.78, 7.38, top, top + 0.008, M.gloss(0x0c0e10), 0.004);
  for (const [t, s, r] of [[-1.8, 6.93, 0.05], [-1.56, 6.93, 0.036], [-1.8, 7.23, 0.036], [-1.56, 7.23, 0.05]]) {
    lathe(K, t, top + 0.008, s, [[r, 0], [r, 0.01], [r * 0.7, 0.012], [r * 0.7, 0.02], [0, 0.021]], M.black, 12);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) K.box(t + x * 0.03 - 0.005 - Math.abs(x) * 0.035, t + x * 0.03 + 0.005 + Math.abs(x) * 0.05 * 0.7, s + z * 0.03 - 0.005 - Math.abs(z) * 0.035, s + z * 0.03 + 0.005 + Math.abs(z) * 0.035, top + 0.034, top + 0.046, M.black);
  }
  for (const s of [6.82, 7.072, 7.088, 7.34]) K.box(-1.9, -1.46, s - 0.006, s + 0.006, top + 0.03, top + 0.044, M.black); for (const s of [6.82, 7.072, 7.088, 7.34]) for (const t of [-1.9, -1.46]) K.box(t - 0.006, t + 0.006, s - 0.006, s + 0.006, top + 0.008, top + 0.03, M.black);
  for (const s of [6.87, 7.0, 7.16, 7.29]) lathe(K, -1.437, top + 0.008, s, [[0.016, 0], [0.014, 0.018], [0, 0.019]], M.steel, 8);
  // oven with its control strip, towel over the handle, vent under the hob
  P.box(1.358, 1.37, 6.785, 7.375, y + 0.2, y + 0.745, M.alu); P.box(1.355, 1.359, 6.85, 7.31, y + 0.27, y + 0.585, M.darkGlass); pic(K, M, 'oven', 't', -1.356, 1, 6.8, 7.36, y + 0.665, y + 0.735);
  tube(K, [[-1.358, y + 0.625, 6.86], [-1.325, y + 0.625, 6.86], [-1.325, y + 0.625, 7.3], [-1.358, y + 0.625, 7.3]], 0.008, M.steel, { bend: 0.02 });
  for (const dy of [0.76, 0.775, 0.79]) P.box(1.36, 1.37, 6.8, 7.36, y + dy, y + dy + 0.007, M.gap); P.box(1.358, 1.37, 6.785, 7.375, y + 0.1, y + 0.192, M.oak);
  K.rbox(-1.346, -1.334, 6.94, 7.12, y + 0.3, y + 0.634, M.towel, 0.004); K.rbox(-1.318, -1.306, 6.94, 7.12, y + 0.36, y + 0.634, M.towel, 0.004); K.rbox(-1.346, -1.306, 6.94, 7.12, y + 0.626, y + 0.642, M.towel, 0.006);
  // tall cabinet on the counter in the aft corner, with two doors
  K.box(-SIDE, -1.99, 5.8, 6.12, top, y + 1.62, M.oak); fronts(P, M, 'u', 1.99, -1, [5.81, 6.11], [top + 0.02, y + 1.24, y + 1.61], M.oak, () => 'knob'); K.box(-SIDE, -1.97, 5.79, 6.13, y + 1.62, y + 1.64, M.counter);
  P.wallU(SIDE - 0.01, 6.12, 6.75, top, LEDGE, -1, M.counter); pic(K, M, 'socket', 't', -2.537, 1, 6.3, 6.4, top + 0.03, top + 0.08);
  // raised drawer box along the window with its white top, carried over the stairs (photos 19 and 22)
  K.box(-SIDE, -2.3, 6.75, 8.6, top, top + 0.13, M.oak); K.rbox(-SIDE, -2.28, 6.74, 8.61, top + 0.13, top + 0.15, M.counter, 0.008);
  fronts(P, M, 'u', 2.3, -1, [6.76, 7.2, 7.63], [top + 0.005, top + 0.128], M.oak, () => 'knob'); for (const s of [7.75, 8.2]) pic(K, M, 'socket', 't', -2.298, 1, s, s + 0.1, top + 0.04, top + 0.09);
  // what stands on it: knife block, jars, jug with a plant
  plate(K, [-2.47, top + 0.15, 6.86], [1, 0, 0], [0, 1, 0], [[0, 0], [0.12, 0], [0.09, 0.2], [0.02, 0.24]], -0.11, M.tableTop); for (const [i, x] of [0.03, 0.055, 0.08].entries()) for (const z of [6.88, 6.92]) K.rod([-2.47 + x, top + 0.36, z], [-2.48 + x, top + 0.43 - i * 0.012, z], 0.008, M.black, { seg: 5 });
  for (const [s, r, h, m] of [[7.14, 0.045, 0.17, M.counter], [7.26, 0.045, 0.13, M.counter], [7.38, 0.04, 0.1, M.black]]) { lathe(K, -2.43, top + 0.15, s, [[r, 0], [r, h], [r * 0.95, h + 0.003]], m, 12); lathe(K, -2.43, top + 0.15 + h, s, [[r * 1.04, 0], [r * 1.04, 0.015], [0, 0.016]], M.tableTop, 12); }
  lathe(K, -2.42, top + 0.15, 8.42, [[0.05, 0], [0.065, 0.06], [0.045, 0.14], [0.05, 0.17]], M.counter, 12); sprig(K, M.satin(0x6f8459), -2.42, top + 0.3, 8.42, 0.15, 0.22, 16);
  // forward counter, turning inboard under the windscreen
  P.wallS(PS.s1 + 0.005, 1.47, 2.3, y, under, -1, M.oak); P.wallU(1.47, PS.s1 + 0.005, 8.8, y, under, -1, M.oak); P.wallS(8.8, 0.18, 1.47, y, under, -1, M.oak); P.wallU(0.18, 8.8, 9.27, y, under, -1, M.oak);
  fronts(K, M, 's', 8.8, -1, [-1.45, -1.02, -0.6, -0.2], [y + 0.095, y + 0.56, under - 0.012], M.oak, () => 'bar'); kick(K, M, [[-1.47, PS.s1 + 0.005], [-1.47, 8.8], [-0.18, 8.8]], y);
  K.prism([[-2.34, PS.s1 - 0.01], [-1.45, PS.s1 - 0.01], [-1.45, 8.7], [-1.42, 8.765], [-1.36, 8.775], [-0.2, 8.775], [-0.16, 8.82], [-0.16, 9.26], [-1.95, 9.26], [-2.28, 8.97], [-2.34, 8.88]], under, top, M.counter);
  K.box(-SIDE, -2.34, PS.s1 - 0.01, 8.6, under, top, M.counter); lathe(K, -1.9, top, 8.95, [[0.05, 0], [0.058, 0.1], [0.045, 0.2], [0.05, 0.21]], M.satin(0x50656c), 12);
  bowl(K, M.satin(0x9a6a3c), -0.75, top, 9.04, 0.15, 0.08); for (const [t, s, h] of [[-0.8, 9.02, 0.085], [-0.71, 9.0, 0.085], [-0.74, 9.1, 0.085]]) lathe(K, t, top + h - 0.04, s, [[0.015, 0], [0.037, 0.025], [0.037, 0.05], [0.012, 0.072]], M.satin(0xd08a2c), 8);
  // island: rounded worktop on two levels with a tray rim, waste chute, doors with upright bars, microwave at the forward end (photos 19, 21 and 23)
  const L = [-0.66, -0.02, 5.98, 6.86]; K.box(...L, y, under, M.oak); kick(K, M, [[L[1], L[2]], [L[1], L[3]], [L[0], L[3]], [L[0], L[2]], [L[1], L[2]]], y);
  fronts(K, M, 'u', L[1], 1, [6.0, 6.42, 6.84], [y + 0.095, under - 0.012], M.oak, (i) => (i ? 'barL' : 'barR')); fronts(K, M, 'u', L[0], -1, [6.0, 6.42, 6.84], [y + 0.095, y + 0.6, under - 0.012], M.oak, (i, j) => (j ? 'bar' : i ? 'barL' : 'barR')); fronts(K, M, 's', L[2], -1, [-0.64, -0.04], [y + 0.095, under - 0.012], M.oak);
  soft(K, filletAll([[-0.69, 5.94], [0.01, 5.94], [0.01, 6.9], [-0.69, 6.9]], 0.06), under, top, M.counter, 0.014); soft(K, filletAll([[-0.5, 6.12], [0.012, 6.12], [0.012, 6.902], [-0.5, 6.902]], 0.05), top - 0.002, top + 0.05, M.counter, 0.014);
  K.box(-0.485, -0.005, 6.135, 6.143, top + 0.05, top + 0.062, M.counter); K.box(-0.485, -0.477, 6.135, 6.885, top + 0.05, top + 0.062, M.counter);
  lathe(K, -0.3, top, 6.03, [[0.075, 0], [0.072, 0.005], [0.05, 0.006], [0, 0.005]], M.steel, 16); pic(K, M, 'socket', 's', 5.966, -1, -0.2, -0.1, y + 0.72, y + 0.77);
  K.box(-0.62, -0.06, 6.862, 6.874, y + 0.46, y + 0.79, M.black); K.box(-0.6, -0.2, 6.874, 6.878, y + 0.49, y + 0.76, M.darkGlass); pic(K, M, 'audio', 's', 6.8755, 1, -0.17, -0.08, y + 0.66, y + 0.74); K.rod([-0.185, y + 0.5, 6.895], [-0.185, y + 0.75, 6.895], 0.007, M.steel, { seg: 6 });
  K.box(-0.62, -0.06, 6.861, 6.863, y + 0.1, y + 0.43, M.gap); K.rbox(-0.58, -0.1, 6.864, 6.882, y + 0.12, y + 0.34, M.wicker, 0.008);
  bowl(K, M.satin(0xe9e4da), -0.2, top + 0.05, 6.6, 0.12, 0.06); lathe(K, -0.36, top + 0.05, 6.72, [[0.04, 0], [0.04, 0.16], [0.014, 0.21], [0.014, 0.27], [0.017, 0.28]], M.satin(0x2f4a3a), 10);
}

/** Steps from the saloon down into a hull, descending outboard, each lit from under its nosing. */
function companion(K, M, sd, { s0, s1, us }) {
  const H = K.side(sd), n = us.length - 1, rise = (Y.sole - SOLE) / (n + 1);
  const strip = (u, yT) => H.quad([[u + 0.002, yT - 0.035, s0 + 0.06], [u + 0.002, yT - 0.035, s1 - 0.06], [u + 0.002, yT - 0.025, s1 - 0.06], [u + 0.002, yT - 0.025, s0 + 0.06]], M.lamp, { face: [1, 0, 0] });
  for (let i = 0; i < n; i++) {
    const yT = Y.sole - rise * (i + 1);
    H.floor(us[i], us[i + 1], s0, s1, yT, M.sole);
    H.wallU(us[i], s0, s1, yT, yT + rise, 1, M.oak); strip(us[i], yT + rise);
    H.box(us[i + 1] - 0.012, us[i + 1], s0, s1, yT - 0.004, yT + 0.002, M.steel);
  }
  H.wallU(us[n], s0, s1, SOLE, SOLE + rise, 1, M.oak); strip(us[n], SOLE + rise);
  const u0 = us[0], un = us[n], skirt = [[u0, 0.5], [1.95, 0.24], [2.1, SOLE], [un + 0.02, SOLE], [un + 0.02, Y.sole], [u0, Y.sole]];
  H.sheet(s0, skirt, M.oak2); H.sheet(s1, skirt, M.oak2);
}
