// Raised helm to port: base, console, wheel, winches and clutches with their lines, seat, and the canvas over it.
// Layout by eye from photos of the example boat's helm (Cruising cat 50); the Cruising cat 54 brings its own dash and its hardtop.

import * as THREE from 'three';
import { Y, sheer, tSide, tEdge, roofY, lerp, clamp } from './lines.js';
import { range } from './util.js';

const HALF = tEdge(5.87), CUT = -0.95;                              // half-width of the hardtop; inboard edge of the opening in it

// console section [s, y] and, across it, how far each column [t, k] rises above the coachroof
const PROF = [[5.62, Y.helm], [5.62, 3.0], [5.72, 3.12], [6.08, 3.48], [6.2, 3.58], [6.7, 3.6], [6.95, 3.52]];
const COLS = [[null, 0], [-2.22, 0.75], [-2.05, 1], [-1.5, 1], [-1.15, 1], [-1.02, 0.8], [CUT, 0]];
/** Point on the sloping face of the console: v = 0 at its lower edge, 1 at its upper edge, d above it. */
const slope = (t, v, d = 0) => {
  const s = lerp(5.72, 6.08, v), y = lerp(3.12, 3.48, v), b = roofY(Math.max(-HALF, t), s), c = COLS.slice(1), i = clamp(c.findIndex(([x]) => x > t) - 1, 0, c.length - 2);
  const k = lerp(c[i][1], c[i + 1][1], clamp((t - c[i][0]) / (c[i + 1][0] - c[i][0]), 0, 1));
  return [t, (y > b ? b + (y - b) * k : y) + d * 0.7, s - d * 0.7];
};

export function helm(K, M, F, X, V) {
  const f = Y.helm, dk = sheer(5) - 0.01, UP = [0, 1, 0], FWD = [0, 0, -1];
  // moulded base with two crescent steps up from the cockpit
  const nose = new THREE.CatmullRomCurve3([[-0.92, 5.35], [-1.12, 5.18], [-1.28, 4.85], [-1.65, 4.5]].map(([t, s]) => new THREE.Vector3(t, 0, s))).getPoints(10).map((p) => [p.x, p.z]);
  const bow = (d) => nose.map(([t, s], i) => { const k = Math.sin((Math.PI * (0.1 + 0.8 * (i / 10)))) * d; return [t + 0.72 * k, s - 0.69 * k]; });
  const base = (line) => [...line, [-2.13, 4.5], [-2.13, 5.62], [-0.92, 5.62]];
  K.prism(base(nose), Y.sole, f, M.gel, { walk: true });
  K.prism([[-2.12, 4.5], [-2.55, 4.5], [-2.55, 5.62], [-2.12, 5.62]], dk, f, M.gel);
  K.prism([...nose.map(([t, s]) => [t - 0.05, s + 0.05]), [-2.5, 4.55], [-2.5, 5.62], [-0.97, 5.62]], f, f + 0.008, F.deck, { walk: true });
  const rise = (f - Y.sole) / 3;
  [[0.56, 1], [0.28, 2]].forEach(([d, k]) => {
    const prev = k === 1 ? bow(0.28) : nose, poly = [...bow(d), ...prev.slice().reverse()], yy = Y.sole + rise * k;
    K.prism(poly, Y.sole, yy, M.gel, { walk: true });
    K.prism([...bow(d - 0.05).slice(1, -1), ...prev.map(([t, s]) => [t + 0.03, s - 0.03]).slice(1, -1).reverse()], yy, yy + 0.008, F.deck);
    X.tube(bow(d + 0.003).slice(1, -1).map(([t, s]) => [t, yy - 0.03, s]), 0.007, M.steel, { seg: 5 });                 // bright strip along each nosing
  });
  X.tube(nose.map(([t, s]) => [t + 0.004, f - 0.03, s - 0.004]), 0.007, M.steel, { seg: 5 });
  // small lights in the risers, lockers in the side of the base
  for (const [d, k] of [[0.56, 0], [0.28, 1], [0, 2]]) { const q = bow(d)[5]; X.frame([q[0] + 0.004, Y.sole + rise * (k + 0.5), q[1] - 0.004], [0.72, 0, 0.69]).disc(0, 0, 0, 0.006, 0.02, M.steel, { seg: 10 }); }
  // teak grating under the helmsman
  for (let i = 0; i < 7; i++) K.box(-2.0, -1.36, 5.12 + i * 0.062, 5.165 + i * 0.062, f + 0.03, f + 0.045, F.deck, { walk: true });
  for (const t of [-1.97, -1.68, -1.42]) K.box(t - 0.02, t + 0.02, 5.12, 5.54, f + 0.006, f + 0.03, F.deck);

  // console: one moulding rising out of the coachroof, with the dash let into its sloping face
  const P = PROF.map(([s, y]) => COLS.map(([t, k]) => {
    const tt = t ?? -tSide(5.87, Math.min(y, 3.28)), b = roofY(Math.max(-HALF, tt), s);
    return new THREE.Vector3(tt, y > b ? b + (y - b) * k : y, -s);
  }));
  K.grid(P, M.gel2, { face: [0, 0.5, 1] });
  for (const j of [1, 5]) X.tube(P.slice(1, 6).map((r) => [r[j].x, r[j].y + 0.003, -r[j].z - 0.004]), 0.007, M.steel, { seg: 5 });          // bright strips along its edges
  K.quad([[CUT, f, 5.62], [CUT, f, 5.87], [CUT, V.bulkhead.cheek(5.87), 5.87], [CUT, V.bulkhead.cheek(5.62), 5.62]], M.gel, { face: [1, 0, 0] });
  // upstand between the console and the edge of the roof opening
  const up = PROF.slice(1, 5).map(([s, y]) => [s, y, roofY(CUT, s)]);
  K.band(up.map(([s, y, r]) => [CUT, Math.min(y, r), s]), up.map(([s, , r]) => [CUT, r, s]), M.gel2, { face: [-1, 0, 0] });
  V.dash(X.frame([-1.64, 3.3, 5.9], [0, 1, 1]), X.frame([-1.64, 3.59, 6.42], UP, FWD), K, M, F, X);
  // front of the console under the dash: access door, switches, hand grip
  const C = X.frame([-1.64, f, 5.62], [0, 0, 1]);
  X.gaps(C, [-0.27, 0.27], [0.08, 0.62]); C.box(-0.268, 0.268, 0.082, 0.618, 0.002, 0.012, M.gel, 0.006); X.knob(C.sub(0, 0, 0.012, [0, 0, 1]), 0.22, 0.55);
  C.box(-0.2, 0.2, 0.7, 0.765, 0.001, 0.008, 'black', 0.003); for (let i = 0; i < 8; i++) C.box(-0.185 + i * 0.048, -0.153 + i * 0.048, 0.712, 0.753, 0.006, 0.014, i === 5 ? 'red' : 'mid', 0.003);
  X.tube([[-0.948, 2.45, 5.78], [-0.9, 2.45, 5.78], [-0.9, 2.95, 5.78], [-0.948, 2.95, 5.78]], 0.014, M.steel, { bend: 0.05, seg: 8 });

  // winches on their pods either side of the wheel, clutches behind the dash, and the lines between them
  const LINES = [['ropeBlue', 'ropeYellow', 'ropeGreen', 'ropeBlack', 'rope'], ['ropeBlack', 'ropeBlue', 'ropeRed', 'rope', 'ropeGreen']];
  [[-2.26, -2.0, 1], [-1.14, -1.2, -1]].forEach(([tw, tc, dir], k) => {
    X.lathe([tw, f, 5.56], UP, [[0.19, 0], [0.172, 0.04], [0.155, 0.95], [0.145, 0.965], null, [0.145, 0.965], [0.001, 0.97]], M.gel, 22);
    X.winch([tw, f + 0.97, 5.56], UP, k ? 2.6 : -2.2); C.box(tw + 1.64 - 0.035, tw + 1.64 + 0.035, 0.8, 0.83, 0.215, 0.24, 'black', 0.008); C.disc(tw + 1.64, 0.815, 0.235, 0.25, 0.011, 'grey', { seg: 8 });
    X.clutches(X.frame([tc, 3.588, 6.31], UP, FWD), LINES[k]);
    LINES[k].forEach((c, i) => {
      const t = tc + (i - 2) * 0.034, e = k ? -1.17 + (i - 4) * 0.018 : -2.075 + i * 0.018;                        // lines lie side by side clear of the dash
      X.tube([[t, 3.616, 6.22], [t, 3.612, 6.17], slope(e, 0.9, 0.012), slope(e, 0.05, 0.012), [e, 3.06, 5.645], [e, 2.95 - 0.02 * i, 5.6]], 0.0065, c, { bend: 0.06, n: 2, seg: 5 });
      // the end of each line made up in a hank
      const y = 2.93 - 0.02 * i, l = 0.2 + 0.05 * ((i * 2 + k) % 3), s = 5.6 - 0.012 * (i % 3);
      for (const q of [0, 1]) X.tube(Array.from({ length: 10 }, (_, j) => { const a = (j / 10) * Math.PI * 2; return [e + (0.034 + q * 0.012) * Math.sin(a) * (1 - 0.35 * Math.cos(a)), y - l / 2 - q * 0.015 + (l / 2 + q * 0.012) * Math.cos(a), s - q * 0.011 + 0.006 * Math.sin(a * 2)]; }), 0.0065, c, { seg: 4, closed: true });
      X.tube(Array.from({ length: 8 }, (_, j) => [e + 0.026 * Math.cos(j * 0.785), y - 0.05 - 0.006 * Math.sin(j * 0.785), s + 0.014 * Math.sin(j * 0.785) - 0.005]), 0.0075, c, { seg: 5, closed: true });
      // and on forward over the roof to the mast, turned at an organiser
      if (k || i > 3) return;
      const r = (tt, s2) => [tt, roofY(tt, s2) + 0.014, s2], a = -0.72 + i * 0.026;
      X.tube([[t, 3.616, 6.42], [t, 3.625, 6.72], r(t, 7.02), r(lerp(t, a, 0.5), 7.5), r(a, 8.02), r(lerp(a, -0.22 + i * 0.03, 0.5), 8.85), r(-0.22 + i * 0.03, 9.62)], 0.0065, c, { bend: 0.08, n: 2, seg: 5 });
    });
    for (let j = 0; j < 3; j++) X.lathe([tw, f + 1.085 + j * 0.0135, 5.56], UP, [[0.078, -0.006], [0.0905, -0.003], [0.0905, 0.003], [0.078, 0.006]], LINES[k][k ? 1 : 0], 14);
    X.tube([[k ? -1.152 : -2.093, 3.1, 5.66], [tw + dir * 0.088, f + 1.085, 5.58]], 0.0065, LINES[k][k ? 1 : 0], { seg: 5 });
  });
  { const o = X.frame([-0.68, roofY(-0.68, 8.03), 8.03], UP, [0.35, 0, -1]); o.box(-0.07, 0.07, -0.035, 0.035, 0, 0.034, 'black', 0.008); for (let i = 0; i < 4; i++) o.disc(-0.045 + i * 0.03, 0, 0.034, 0.037, 0.01, M.steel, { seg: 6 }); }

  wheel(K, M, X, [-1.68, 3.0, 5.42]);

  // double seat on a steel frame, backrest, and the white case stowed under it
  const seat = f + 0.6;
  for (const t of [-2.2, -1.25]) {
    X.tube([[t, f, 5.12], [t, seat, 5.12], [t, seat, 4.68], [t, f, 4.64]], 0.017, M.steel, { bend: 0.07, seg: 8 }); X.tube([[t, seat, 4.7], [t, seat + 0.44, 4.58]], 0.015, M.steel, { seg: 8 });
    for (const s of [5.12, 4.64]) X.lathe([t, f + 0.008, s], UP, [[0.04, 0], [0.038, 0.006], [0.018, 0.012]], M.steel, 10);
    K.rod([t, f + 0.16, 5.12], [t, f + 0.16, 4.65], 0.012, M.steel);
  }
  for (const [y, s] of [[seat, 5.1], [seat, 4.72], [f + 0.16, 5.1], [f + 0.16, 4.66], [seat + 0.16, 4.655], [seat + 0.42, 4.585]]) K.rod([-2.2, y, s], [-1.25, y, s], 0.013, M.steel);
  for (const [t0, t1] of [[-2.23, -1.735], [-1.715, -1.22]]) {
    X.soft([[t0, 4.68], [t1, 4.68], [t1, 5.15], [t0, 5.15]], seat + 0.02, seat + 0.12, F.seat, 0.035); K.box((t0 + t1) / 2 - 0.002, (t0 + t1) / 2 + 0.002, 4.71, 5.12, seat + 0.1195, seat + 0.1212, F.charcoal);
    const B = X.frame([(t0 + t1) / 2, seat + 0.31, 4.695], [0, 0.25, -1]); B.box(-0.235, 0.235, -0.13, 0.13, -0.07, 0.0, F.seat, 0.03, 2);
  }
  X.soft([[-2.08, 4.73], [-1.37, 4.73], [-1.37, 5.06], [-2.08, 5.06]], f + 0.18, f + 0.5, M.gel, 0.05); for (const t of [-1.92, -1.53]) K.box(t - 0.02, t + 0.02, 4.715, 5.075, f + 0.175, f + 0.508, F.charcoal);
  V.helmTop(K, M, F, X);
  // rail between helm and side deck, leaving the forward end open
  X.tube([[-2.5, f, 4.55], [-2.5, f + 0.72, 4.55], [-2.5, f + 0.72, 5.0], [-2.5, f, 5.0]], 0.014, M.steel, { bend: 0.09, n: 4, seg: 8 }); K.rod([-2.5, f + 0.36, 4.55], [-2.5, f + 0.36, 5.0], 0.011, M.steel);
}

/** Wheel, 800 mm (published): three spokes that fork towards the rim (photos of both boats). */
function wheel(K, M, X, hub) {
  const R = 0.385, tilt = 0.25;
  K.rod([hub[0], hub[1] - 0.02, 5.46], [hub[0], hub[1] - 0.05, 5.63], 0.035, M.gel, { seg: 12, r2: 0.055 });
  K.as('wheel', () => {
    const L = X.frame(hub, [0, -Math.sin(tilt), Math.cos(tilt)]);
    L.ring(0, 0, 0, R, 0.0165, M.black, { seg: 44, rs: 8 });
    L.lathe(0, 0, -0.035, [[0.045, 0], [0.058, 0.02], [0.058, 0.045], [0.045, 0.055]], M.black, 18); L.lathe(0, 0, 0.018, [[0.045, 0], [0.04, 0.008], [0.015, 0.014], [0.001, 0.014]], M.steel, 16);
    for (const a of [90, 210, 330].map((v) => v * Math.PI / 180)) {
      const p = (r, b = 0) => [r * Math.cos(a + b), r * Math.sin(a + b), 0];
      L.tube([p(0.04), p(0.22)], (f) => lerp(0.02, 0.014, f), M.black, { seg: 7 });
      for (const b of [-1, 1]) L.tube([p(0.205), p(0.28, b * 0.1), p(R, b * 0.27)], (f) => lerp(0.013, 0.009, f), M.black, { seg: 6, bend: 0.05, n: 2 });
    }
  }, { at: hub, r: R, tilt });
}

/** Twin engine levers on their base, at x, y on a dash. */
export function levers(L, M, x, y, z = 0.012) {
  L.box(x - 0.04, x + 0.04, y - 0.055, y + 0.055, z, z + 0.035, M.steel, 0.014, 2); L.box(x - 0.012, x + 0.012, y - 0.04, y + 0.04, z + 0.03, z + 0.042, 'black', 0.005);
  for (const [d, k] of [[-0.028, 0.02], [0.028, 0.045]]) { L.tube([[x + d, y, z + 0.03], [x + d * 1.3, y + k * 0.7, z + 0.1], [x + d * 1.3, y + k, z + 0.135]], 0.008, M.steel, { seg: 7 }); L.ball(x + d * 1.3, y + k * 1.1, z + 0.145, 0.018, 'black', { sz: 1.4, seg: 8 }); }
}
/** Round battery switch with a red key. */
export const battery = (L, x, y, z = 0.012) => { L.disc(x, y, z, z + 0.016, 0.03, 'black', { seg: 14 }); L.box(x - 0.007, x + 0.007, y - 0.022, y + 0.022, z + 0.014, z + 0.03, 'red', 0.005); };
/** Instrument in a raised bezel; kind is the page the sailing simulator starts it on. */
export function display(L, M, x0, x1, y0, y1, kind, rim = 0.012, z = 0.012, finish = 'black') {
  L.box(x0 - rim, x1 + rim, y0 - rim, y1 + rim, z - 0.004, z + 0.022, finish, Math.min(0.012, rim)); L.quad(x0, x1, y0, y1, z + 0.0235, M.appliance, { screen: kind });
}

/** Cruising cat 50 dash (the example boat): plotter in a raised bezel, four instruments over it, levers to port, pilot keys to starboard. */
export function dash(L, B, K, M, F, X) {
  L.box(-0.37, 0.37, -0.25, 0.25, -0.004, 0.012, F.charcoal, 0.012);
  display(L, M, -0.205, 0.205, -0.195, 0.07, 'chart', 0.028); for (let i = 0; i < 5; i++) L.disc(0.02 + i * 0.03, -0.2105, 0.034, 0.037, 0.006, 'mid', { seg: 6 });
  for (let i = 0; i < 4; i++) display(L, M, -0.238 + i * 0.125, -0.137 + i * 0.125, 0.138, 0.224, 'num', 0.01, 0.012, 'dark');
  levers(L, M, -0.302, 0.1); battery(L, -0.335, -0.06); battery(L, -0.269, -0.06); L.print(-0.335, -0.275, -0.2, -0.14, 0.0135, 'stop');
  L.box(0.262, 0.345, 0.11, 0.225, 0.008, 0.022, 'black', 0.006); L.print(0.272, 0.334, -0.03, 0.07, 0.0135, 'keypad'); L.print(0.262, 0.345, -0.2, -0.07, 0.0135, 'rotary');
  // behind the dash: eight-sided cover over the compass between two plates of switches
  B.lathe(0, 0, 0, [[0.115, -0.01], [0.112, 0.02], [0.098, 0.065], [0.07, 0.085], null, [0.07, 0.085], [0.001, 0.09]], M.gel, 8);
  const U = X.frame([-1.64, 3.53, 6.14], [0, 1.2, 1]); for (const x of [-0.2, 0.2]) { U.box(x - 0.07, x + 0.07, -0.042, 0.042, 0, 0.006, 'black', 0.003); U.print(x - 0.062, x + 0.062, -0.035, 0.035, 0.0075, 'keys'); }
}

/** Over the helm: glass windscreen in a steel frame, and the folding canvas top with clear side curtains (the example boat). */
export function helmTop(K, M, F, X) {
  const f = Y.helm;
  const w0 = [[-2.3, 3.42, 6.3], [-2.12, 3.58, 6.75], [-1.65, 3.6, 6.88], [-1.1, 3.6, 6.82], [-0.92, 3.56, 6.35]];
  const w1 = [[-2.22, 4.02, 5.95], [-2.05, 4.06, 6.35], [-1.65, 4.08, 6.45], [-1.15, 4.08, 6.4], [-0.98, 4.04, 5.95]];
  K.band(w0, w1, M.glass); X.tube(w0, 0.016, M.steel, { bend: 0.08 }); X.tube(w1, 0.018, M.steel, { bend: 0.08 }); for (const i of [0, 1, 3, 4]) K.rod(w0[i], w1[i], i % 4 ? 0.011 : 0.018, M.steel);
  const bs = [4.0, 4.6, 5.2, 5.8, 6.35], bt = [-2.35, -2.1, -1.65, -1.2, -0.95];
  const by = (i, j) => [4.12, 4.2, 4.22, 4.18, 4.1][i] - [0.12, 0.03, 0, 0.03, 0.12][j], at = (i, j, d = 0) => [bt[j], by(i, j) + d, bs[i]];
  for (const [d, face] of [[0, 1], [-0.012, -1]]) K.grid(bs.map((s, i) => bt.map((t, j) => new THREE.Vector3(t, by(i, j) + d, -s))), F.cover, { face: [0, face, 0] });
  for (const j of [0, 4]) K.band(bs.map((_, i) => at(i, j)), bs.map((_, i) => at(i, j, -0.1)), F.cover);                                          // valance all round
  for (const i of [0, 4]) K.band(bt.map((_, j) => at(i, j)), bt.map((_, j) => at(i, j, -0.09)), F.cover);
  for (const j of [1, 3]) X.ink((m) => K.band(bs.map((_, i) => at(i, j, 0.003)), bs.map((_, i) => { const p = at(i, j, 0.003); return [p[0] + 0.012, p[1], p[2]]; }), m, { face: [0, 1, 0] }), 'dark');
  for (const [s, i] of [[4.0, 0], [5.2, 2]]) { const b = s < 4.1 ? 3.95 : 4.5; X.tube([[-2.38, s < 4.1 ? 3.45 : f, b], [-2.35, by(i, 0) - 0.1, s], ...bt.map((t, j) => [t, by(i, j) - 0.028, s]), [-0.95, by(i, 4) - 0.1, s], [-0.93, 3.52, b]], 0.013, M.steel, { bend: 0.06, n: 2, seg: 7 }); }
  // clear curtains with dark zipped borders: to port, and from the windscreen up to the canvas
  const pane = (c) => { // corners: bottom aft, bottom fwd, top fwd, top aft
    const m = c.reduce((v, p) => v.map((x, i) => x + p[i] / 4), [0, 0, 0]), q = c.map((p) => { const d = m.map((x, i) => x - p[i]), l = Math.hypot(...d); return p.map((x, i) => x + (d[i] * 0.075) / l); });
    K.quad(q, M.glass); for (let i = 0; i < 4; i++) K.quad([c[i], c[(i + 1) % 4], q[(i + 1) % 4], q[i]], F.cover);
  };
  pane([[-2.36, 3.42, 5.25], [-2.3, 3.44, 6.28], [-2.28, 4.02, 5.97], [-2.35, 4.05, 5.2]]);
  K.band([...w1.slice(1, 4)], [at(4, 1, -0.02), at(4, 2, -0.02), at(4, 3, -0.02)], F.cover);
  for (let i = 0; i < 4; i++) K.rod([-2.2 + i * 0.4, by(0, 2) - 0.1, 4.06], [-2.2 + i * 0.4, by(0, 2) - 0.13, 4.06], 0.004, M.steel, { seg: 5 });
  X.tube([[-2.28, 4.02, 4.07], [-1.65, 4.09, 4.07], [-1.0, 4.02, 4.07]], 0.045, F.cover, { seg: 8 }); for (const t of [-2.0, -1.65, -1.3]) X.lathe([t - 0.01, 4.07, 4.07], [1, 0, 0], [[0.048, 0], [0.048, 0.022]], 'dark', 10);
}
