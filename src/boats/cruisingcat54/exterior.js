// The Cruising cat 54's own exterior parts: hardtop over the helm, solar panels, davits, black rig with its
// in-boom furler, and the position of the saloon hatches. Everything else comes from ../cruisingcat50/exterior.js.
// Positions come from four builder's renders (June 2024) through matched cameras, checked against photos of
// a real Cruising cat 54 (a second example boat) and the plan shown on her control screen. See NOTES.md.

import { Y, TAIL, yEdge, winHi, tSide, tEdge, roofY, lerp, smooth, spline } from './lines.js';
import { range, roundPoly, panel, skin } from '../cruisingcat50/util.js';
import { roofPlan, davits as davits5 } from '../cruisingcat50/exterior.js';
import { levers, battery, display } from '../cruisingcat50/helm.js';
import { rigging } from '../cruisingcat50/rigging.js';

/** Saloon hatches [f0, f1, s0, s1] (f = fraction of the roof half-width), from render 04. */
export const ROOF = roofPlan([[0.56, 0.79, 7.2, 7.7], [0.48, 0.7, 9.2, 9.65], [-0.7, -0.48, 9.2, 9.65]],
  [-1, -0.88, -0.7, -0.6, -0.48, -0.3, -0.15, 0, 0.15, 0.32, 0.48, 0.56, 0.7, 0.79, 0.9, 1]);

const UP = [0, 1, 0], DOWN = [0, -1, 0];

function solar(K, M, F, X) {
  // ---- wing carried aft of the hardtop: five panels between black ribs, arched across the beam
  const s0 = 1.12, s1 = 2.6, half = (s) => lerp(2.62, 2.4, smooth(2.2, 2.6, s));
  const y = (t, s) => lerp(3.76, 3.7, (s - s0) / (s1 - s0)) - 0.3 * (t / 2.62) ** 2;
  const ss = [s0, 1.6, 2.2, 2.4, s1], fs = range(-1, 1, 0.125), map = (d) => (s, f) => [f * half(s), y(f * half(s), s) - d, s];
  skin(K, ss, fs, map(0), F.black, UP); skin(K, ss, fs, map(0.13), F.black, DOWN);
  K.band(fs.map((f) => map(0)(s0, f)), fs.map((f) => map(0.16)(s0, f)), F.black);
  for (const f of [-1, 1]) K.band(ss.map((s) => map(0)(s, f)), ss.map((s) => map(0.16)(s, f)), F.black);
  K.band(fs.map((f) => map(0)(s1, f)), fs.map((f) => { const t = f * tEdge(2.85); return [t, roofY(t, 2.85), 2.85]; }), M.gel, { face: UP }); // moulding down to the roof
  for (let i = 0; i < 5; i++) {
    const c = (i - 2) * 0.9;
    skin(K, [s0 + 0.1, s1 - 0.08], range(c - 0.41, c + 0.41, 0.205), (s, t) => [t, y(t, s) + 0.014, s], M.solar, UP);
    // pale lining panels under the wing, each with a lamp, between its black ribs
    skin(K, [s0 + 0.14, s1 - 0.3], range(c - 0.39, c + 0.39, 0.26), (s, t) => [t, y(t, s) - 0.134, s], M.gel, DOWN); X.downlight([c, y(c, 1.75) - 0.134, 1.75]);
  }
  for (const k of [-1, 1]) X.tube(ss.map((s) => map(0.065)(s, k)), 0.062, F.black, { seg: 8 });                                  // rounded ends
  X.tube(fs.map((f) => map(0.07)(s0, f)), 0.062, F.black, { seg: 8 });
  // ---- panels lying on the coachroof
  const lay = (t0, t1, a, b) => skin(K, range(a, b, 0.5), range(t0, t1, 0.25), (s, t) => [t, roofY(t, s) + 0.014, s], M.solar, UP);
  lay(-2.1, 2.1, 3.2, 3.75);
  for (const p of [[1.3, 1.98, 4.1, 5.62], [1.28, 1.96, 5.7, 7.12], [0.48, 1.16, 4.1, 5.62], [0.46, 1.14, 5.7, 7.12], [0.3, 0.98, 7.76, 9.12], [1.1, 1.78, 7.76, 9.12], [0.32, 1.62, 9.72, 10.14], [-1.62, -0.32, 9.72, 10.14]]) lay(...p);

  // ---- dark band under the edge of the roof
  for (const sd of [-1, 1]) for (const [a, b] of sd < 0 ? [[2.86, 4.2], [6.95, 11.7]] : [[2.86, 11.7]]) {
    const r = range(a, b, 0.3), h = (s) => Math.min(0.13, Math.max(0.02, (yEdge(s) - (s > 6.5 ? winHi(s) : 3)) * 0.6)), p = (s, yy) => [sd * (tSide(s, yy) + 0.008), yy, s];
    K.band(r.map((s) => p(s, yEdge(s))), r.map((s) => p(s, yEdge(s) - h(s))), F.black);
  }
}

function davits(K, M, F, X) {
  davits5(K, M, F, X, [[1.3, 1.25], [1.2, 1.75], [1.05, 2.15], [0.78, 2.42], [0.4, 2.56], [0, 2.6], [-0.4, 2.58]], 1.25);
  // transom moulding that runs up to the sunbed, with the davits standing against it (photos 02 and 04)
  const tail = spline(TAIL), bed = spline([[0, 1.02], [1, 1.07], [1.5, 1.13], [1.9, 1.3]]), ts = range(-1.9, 1.9, 0.19);
  for (const [a, b] of [[[1.61, (t) => bed(t) + 0.02], [1.5, (t) => lerp(bed(t), tail(t), 0.55)]], [[1.5, (t) => lerp(bed(t), tail(t), 0.55)], [Y.sole - 0.002, (t) => tail(t) + 0.004]]]) {
    K.band(ts.map((t) => [t, a[0], a[1](Math.abs(t))]), ts.map((t) => [t, b[0], b[1](Math.abs(t))]), M.gel, { face: [0, 0.4, 1] });
  }
  for (const sd of [-1, 1]) K.quad([[sd * 1.9, Y.sole, 1.31], [sd * 1.9, 1.61, 1.31], [sd * 1.9, 1.5, lerp(bed(1.9), tail(1.9), 0.55)], [sd * 1.9, Y.sole, tail(1.9)]], M.gel2);
  // solar panel on top of the davits, over the dinghy: five modules, as in render 02 and on a second example boat's plan
  K.box(-1.66, 1.66, -0.46, 0.96, 2.67, 2.71, F.black);
  for (let i = 0; i < 5; i++) { const t = -1.64 + i * 0.658; K.box(t, t + 0.646, -0.44, 0.94, 2.71, 2.716, M.solar); }
  for (const s of [-0.46, 0.96]) X.tube([[-1.68, 2.69, s], [1.68, 2.69, s]], 0.026, F.black, { seg: 7 }); for (const t of [-1.66, 1.66]) X.tube([[t, 2.69, -0.46], [t, 2.69, 0.96]], 0.026, F.black, { seg: 7 });
  for (const sd of [-1, 1]) for (const s of [-0.2, 0.5]) K.rod([sd * 1.3, 2.5, s], [sd * 1.3, 2.68, s], 0.018, M.steel);
}

/** Fixed hardtop over the helm on four legs, with a hatch, solar on top and a framed windscreen. */
function helmTop(K, M, F, X) {
  const low = 4.02, top = 4.13;                                  // top traced at 4.06-4.13
  const plan = roundPoly([[-2.62, 4.62], [-2.28, 4.3], [-0.85, 4.3], [-0.52, 4.6], [-0.52, 6.1], [-0.95, 6.68], [-1.95, 6.68], [-2.62, 6.1]], 0.12, 2);
  const hatch = [[-1.87, 5.16], [-1.37, 5.16], [-1.37, 5.75], [-1.87, 5.75]], inset = (k) => plan.map(([t, s]) => [-1.57 + (t + 1.57) * k, 5.49 + (s - 5.49) * k]);
  K.prism(inset(0.985), low + 0.02, top, F.black, { holes: [hatch] }); X.tube(inset(0.975).map(([t, s]) => [t, (low + top) / 2 + 0.01, s]), 0.048, F.black, { seg: 8, closed: true });        // rounded rim
  K.prism(inset(0.94), low, low + 0.02, M.gel, { holes: [hatch] });
  K.prism(inset(0.9), top, top + 0.006, M.solar, { holes: [hatch] });
  K.quad(hatch.map(([t, s]) => [t, top, s]), M.glass, { face: UP }); X.tube(hatch.map(([t, s]) => [t, top + 0.006, s]), 0.018, F.black, { seg: 6, closed: true });
  // moulded ceiling: frame round the hatch, joints, lamps, speakers, curtain tracks and the curtains rolled up aft (photos 8 and 9)
  X.tube(hatch.map(([t, s]) => [t, low, s]), 0.02, M.gel, { seg: 6, closed: true });
  const under = X.frame([-1.57, low, 5.49], DOWN, [0, 0, -1]);
  for (const x of [-0.62, 0.62]) under.quad(x - 0.003, x + 0.003, -1.0, 0.95, 0.0015, 'joint'); for (const y of [-0.55, 0.45]) under.quad(-0.9, 0.9, y - 0.003, y + 0.003, 0.0015, 'joint');
  for (const [t, s] of [[-2.2, 5.45], [-0.95, 5.45], [-1.62, 6.3]]) X.downlight([t, low, s]);
  for (const t of [-2.2, -0.95]) X.speaker(X.frame([t, low, 4.9], DOWN, [0, 0, -1]), 0, 0);
  X.tube([[-2.42, low - 0.05, 4.72], [-2.2, low - 0.05, 4.46], [-0.9, low - 0.05, 4.46], [-0.7, low - 0.05, 4.7]], 0.046, F.cover, { seg: 8, bend: 0.1 }); for (const t of [-2.0, -1.55, -1.1]) X.lathe([t - 0.01, low - 0.05, 4.46], [1, 0, 0], [[0.049, 0], [0.049, 0.02]], 'dark', 10);
  X.tube([[-2.5, low - 0.04, 5.2], [-2.5, low - 0.04, 5.95]], 0.04, F.cover, { seg: 8 });
  { // radio handset with its coiled lead, and the two small displays beside it
    const L = X.frame([-1.1, low, 6.18], [0, -0.35, 1]); L.box(-0.1, 0.1, -0.13, 0.0, -0.02, 0.03, 'black', 0.012); L.print(-0.09, 0.09, -0.12, -0.02, 0.0315, 'vhf'); L.box(0.13, 0.18, -0.14, -0.02, 0, 0.04, 'dark', 0.014);
    L.tube(Array.from({ length: 49 }, (_, i) => [0.155 - 0.0026 * i + 0.011 * Math.cos(i * 1.57), -0.15 - 0.075 * Math.sin((i / 48) * Math.PI) + 0.011 * Math.sin(i * 1.57), 0.02]), 0.0035, 'black', { seg: 4 });
  }

  // inboard side: two broad black legs down to the roof
  for (const leg of [[[4.36, low + 0.03], [4.66, low + 0.03], [4.86, 3.5], [4.62, 3.5]], [[6.1, low + 0.03], [6.4, low + 0.03], [6.98, 3.45], [6.72, 3.45]]]) {
    for (const [t, f] of [[-0.62, -1], [-0.55, 1]]) panel(K, leg, [], (s, y) => [t, y, s], F.black, [f, 0, 0]);
    const loop = [...leg, leg[0]]; K.band(loop.map(([s, y]) => [-0.62, y, s]), loop.map(([s, y]) => [-0.55, y, s]), F.black);
    for (const [k, j] of [[0, 3], [1, 2]]) X.tube([[-0.585, leg[k][1], leg[k][0]], [-0.585, leg[j][1], leg[j][0]]], 0.034, F.black, { seg: 8 });                                                  // rounded edges
  }
  // outboard side: steel pair aft, black strut forward
  for (const d of [0, 0.1]) { K.rod([-2.3 + d, low + 0.03, 4.4], [-2.27 + d, 3.31, 4.15], 0.018, M.steel); X.lathe([-2.27 + d, 3.325, 4.155], UP, [[0.04, -0.01], [0.038, 0.006], [0.02, 0.012]], M.steel, 10); }
  K.rod([-2.5, low + 0.03, 6.12], [-2.24, 3.34, 6.72], 0.03, F.black);
  X.tube([[-0.66, 3.95, 4.62], [-0.72, 3.9, 4.62], [-0.72, 3.62, 4.7], [-0.66, 3.58, 4.71]], 0.013, M.steel, { bend: 0.04 });                                                                      // hand grip on the aft leg

  // windscreen between the console and the hardtop: raked panes in black frames (photos 09 and 23)
  const w0 = [[-2.3, 3.44, 6.28], [-2.12, 3.58, 6.72], [-1.6, 3.6, 6.86], [-1.1, 3.6, 6.8], [-0.95, 3.56, 6.36]];
  const w1 = [[-2.44, low, 5.95], [-2.08, low, 6.42], [-1.6, low, 6.52], [-1.02, low, 6.45], [-0.72, low, 6.05]];
  K.band(w0, w1, M.glass);
  X.tube(w0, 0.018, F.black, { bend: 0.05 }); X.tube(w1, 0.018, F.black, { bend: 0.05 });
  w0.forEach((p, i) => K.rod(p, w1[i], 0.02, F.black));
  // wiper on the middle pane
  { const p = (f, g) => [lerp(lerp(w0[2][0], w0[1][0], g), lerp(w1[2][0], w1[1][0], g), f), lerp(w0[2][1], w1[2][1], f) + 0.02, lerp(lerp(w0[2][2], w0[1][2], g), lerp(w1[2][2], w1[1][2], g), f) + 0.03]; X.tube([p(0.06, 0.5), p(0.5, 0.35)], 0.007, M.black); X.tube([p(0.2, 0.28), p(0.8, 0.42)], 0.008, M.black); }
}

/**
 * Helm instruments (photo 8): 19-inch plotter (published) in a raised bezel, four instruments over it, levers and battery
 * switches to port, pilot keys and the plotter's remote to starboard, engine gauge and compass on the white console behind.
 */
function dash(L, B, K, M, F, X) {
  L.box(-0.38, 0.38, -0.25, 0.25, -0.004, 0.016, F.charcoal, 0.014);
  display(L, M, -0.22, 0.22, -0.2, 0.075, 'chart', 0.018, 0.016); for (let i = 0; i < 4; i++) display(L, M, -0.232 + i * 0.122, -0.136 + i * 0.122, 0.135, 0.222, 'num', 0.011, 0.016);
  levers(L, M, -0.31, 0.1, 0.016); battery(L, -0.342, -0.07, 0.016); battery(L, -0.278, -0.07, 0.016); L.print(-0.34, -0.28, -0.205, -0.145, 0.0175, 'stop');
  L.box(0.27, 0.35, 0.125, 0.23, 0.012, 0.024, 'black', 0.006); L.print(0.28, 0.34, -0.005, 0.095, 0.0175, 'keypad'); L.print(0.268, 0.352, -0.2, -0.03, 0.0175, 'rotary');
  B.lathe(0, 0.02, 0, [[0.06, -0.01], [0.058, 0.02], [0.05, 0.03]], 'black', 16); B.ball(0, 0.02, 0.03, 0.048, M.darkGlass, { seg: 14, rows: 8 });                                                // compass
  const U = X.frame([-1.64, 3.53, 6.14], [0, 1.2, 1]); U.lathe(0.2, 0, 0, [[0.05, 0], [0.05, 0.012], [0.042, 0.014]], M.steel, 18); U.disc(0.2, 0, 0, 0.012, 0.043, 'black', { seg: 18 }); U.box(0.198, 0.202, 0, 0.032, 0.012, 0.014, 'red');
  U.box(-0.27, -0.13, -0.042, 0.042, 0, 0.006, 'black', 0.003); U.print(-0.262, -0.138, -0.035, 0.035, 0.0075, 'keys');
}

/** Black rig on the Cruising cat 50 spar plan: level in-boom furler 0.49 m deep, 2.06 to 9.65 m from the stern (render 03). */
const rig = (K, M, F, X) => rigging(K, M, F, X, { foot: 9.97, r: 0.145, spar: F.spar, boom: { a: [4.685, 9.65], b: [4.685, 2.06], h: 0.245 }, head: 1.05, vang: [[3.5, 9.76], [4.48, 8.35]], horse: 2.95 });

export const EXTERIOR = { roof: ROOF, solar, davits, helmTop, dash, rig };
