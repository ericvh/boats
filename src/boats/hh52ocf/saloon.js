// Saloon, galley, inside helm and the two stairways down to the hulls.
// Positions are traced from the builder's plan; heights, arrangement and finishes from photographs.

import { lerp } from '../../kit.js';
import { roundPoly, scatter, slab } from './util.js';
import { Y, FOOT, HEAD, ceilY, footU } from './lines.js';

const y = Y.sole, TOP = y + 0.92;                  // worktop height
export const SOLE = Y.hullSole;
export const RISE = (Y.sole - Y.hullSole) / 6;
export const step = (n) => Y.sole - RISE * n;       // level n risers below the saloon
export const HULLTOP = 1.83;                        // deckhead in the hulls
export const PORT = { s0: 7.37, s1: 8.08, u: [1.39, 1.63, 1.87, 2.09, 2.3, 2.5], wall: 2.63 };
/** lock(s) is the slanting face of the lockers beside the passage to the forward cabin. */
export const STBD = { lock: (s) => 2.65 + 0.22 * Math.min(1, Math.max(0, (s - 8.35) / 0.76)),  s0: 7.33, s1: 8.08, u: [1.48, 1.8, 2.12], wall: 2.63, aft: [7.0, 6.68, 6.35], fwd: [8.08, 8.3, 8.52], in: 2.205 };

export function buildSaloon(K, M) {
  shellInside(K, M);
  helm(K, M);
  dinette(K, M);
  navDesk(K, M);
  galley(K, M);
  forwardStarboard(K, M);
  portStairs(K, M);
  starboardStairs(K, M);
}

/** Thin dark shadow gap that reads as a recessed handle, on a face looking along t or s. */
const gapT = (K, M, t, s0, s1, yy, dir) => K.quad([[t, yy, s0], [t, yy, s1], [t, yy + 0.022, s1], [t, yy + 0.022, s0]], M.black, { face: [dir, 0, 0] });
const gapS = (K, M, s, t0, t1, yy, dir) => K.quad([[t0, yy, s], [t1, yy, s], [t1, yy + 0.022, s], [t0, yy + 0.022, s]], M.black, { face: [0, 0, dir] });

function shellInside(K, M) {
  K.prism([[-1.9, 5.0], [1.46, 5.0], [1.46, STBD.s0], [STBD.u[0], STBD.s0], [STBD.u[0], STBD.s1], [1.1, STBD.s1], [1.08, 7.98], [0.42, 7.88], [-0.42, 7.88], [-1.08, 7.98],
    [-1.1, PORT.s1], [-PORT.u[0], PORT.s1], [-PORT.u[0], PORT.s0], [-1.9, PORT.s0]], y - 0.05, y, M.sole, { walk: true });
  for (const sd of [-1, 1]) {
    // veneer band round the top of the glass
    const n = HEAD.map((h, i) => { const a = HEAD[Math.max(0, i - 1)], b = HEAD[Math.min(HEAD.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [h[0] - (0.04 * (b[1] - a[1])) / l, h[1] + (0.04 * (b[0] - a[0])) / l]; });
    const rail = (d) => n.map(([u, s], i) => [sd * u, ceilY(u, s) - d, Math.max(5.04, s) - (i > 8 ? 0.02 : 0)]);
    K.band(rail(0), rail(0.12), M.wal2);
    // foot of the glass, seen from inside
    K.band(FOOT.map(([u, s]) => [sd * (u - 0.012), HULLTOP - 0.02, Math.max(5.03, s)]), FOOT.map(([u, s]) => [sd * (u - 0.012), Y.foot + 0.01, Math.max(5.03, s)]), M.liner2);
  }
  const lamp = (t, s) => K.rod([t, ceilY(t, s) - 0.008, s], [t, ceilY(t, s) + 0.002, s], 0.038, M.lamp, { seg: 14 });
  for (const t of [-1.9, 1.7]) for (const s of [5.4, 6.2, 7.0, 7.7]) lamp(t, s);
  for (const t of [-1.2, 0, 1.2]) lamp(t, 5.5);
  lamp(-0.6, 7.6); lamp(0.6, 7.6);
  for (const t of [-0.95, 0.95]) K.rbox(t - 0.05, t + 0.05, 7.72, 7.82, ceilY(t, 7.8) - 0.1, ceilY(t, 7.8), M.gel, 0.04);   // speakers by the helm doors
}

/** Wheel, console and instruments at the forward bulkhead, and the leaning seat behind them. */
function helm(K, M) {
  // console: walnut body, black sloping face with two large displays, white pedestal below
  slab(K, [[7.84, 1.42], [7.84, 2.0], [7.78, 2.03], [7.72, 2.0], [7.42, 1.66], [7.31, 1.62], [7.29, 1.52], [7.42, 1.42]], -0.45, 0.45, M.wal);
  const f = (a, d) => [lerp(7.72, 7.42, a) - 0.004 - d, lerp(2.0, 1.66, a) + 0.004 + d];
  const face = (t0, t1, a, b, m, d = 0, screen) => K.quad([[t0, f(b, d)[1], f(b, d)[0]], [t1, f(b, d)[1], f(b, d)[0]], [t1, f(a, d)[1], f(a, d)[0]], [t0, f(a, d)[1], f(a, d)[0]]], m, { face: [0, 0.6, 0.7], screen });
  face(-0.44, 0.44, 0.0, 1.0, M.black);
  face(-0.42, -0.01, 0.1, 0.72, M.screen, 0.003, 'chart'); face(0.01, 0.42, 0.1, 0.72, M.screen, 0.003, 'wind');
  K.quad([[-0.42, 1.665, 7.41], [0.42, 1.665, 7.41], [0.42, 1.63, 7.32], [-0.42, 1.63, 7.32]], M.black, { face: [0, 1, 0.4] });
  for (const t of [-0.3, -0.2, 0.2, 0.3]) K.rod([t, 1.64, 7.37], [t, 1.665, 7.37], 0.016, M.steel, { seg: 10 });
  K.rod([0.32, 1.65, 7.4], [0.32, 1.78, 7.36], 0.018, M.steel); K.rbox(0.28, 0.36, 7.33, 7.39, 1.77, 1.82, M.black, 0.015);      // engine controls
  slab(K, [[7.82, y], [7.82, 1.42], [7.55, 1.42], [7.6, 1.2], [7.52, y]], -0.17, 0.17, M.counter);
  K.rbox(-0.34, 0.34, 7.46, 7.82, 1.2, 1.235, M.black, 0.015);                                     // black shelf under the dash
  // wheel
  const c = [0, 1.62, 7.16], R = 0.42, n = 40, p = (a, r = R) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2] + 0.05 * Math.sin(a) * (r / R)];
  K.as('wheel', () => { K.pipe(Array.from({ length: n + 1 }, (_, i) => p((2 * Math.PI * i) / n)), 0.016, M.black, { seg: 8 }); }, { at: c, r: R, tilt: -0.12 });
  K.as('wheel', () => { for (const a of [Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83]) K.rod(p(a), c, 0.011, M.black, { seg: 8 }); });
  K.rod([0, 1.62, 7.14], [0, 1.6, 7.36], 0.035, M.black, { seg: 14 });
  // instruments overhead
  K.rbox(-0.4, 0.4, 7.68, 7.83, 2.64, 2.84, M.black, 0.02);
  for (const t of [-0.26, 0, 0.26]) { K.box(t - 0.1, t + 0.1, 7.674, 7.68, 2.68, 2.8, M.screen); K.screen('num', [[t - 0.1, 2.68, 7.674], [t + 0.1, 2.68, 7.674], [t + 0.1, 2.8, 7.674], [t - 0.1, 2.8, 7.674]], [0, 0, 1]); }

  // seat and worktop island
  K.box(-0.2, 0.74, 6.28, 6.58, y, TOP - 0.04, M.counter);
  for (const [a, b] of [[-0.24, -0.2], [0.74, 0.78]]) K.prism([[a, 6.3], [b, 6.25], [b, 6.6], [a, 6.6]], y, TOP - 0.04, M.wal);
  gapS(K, M, 6.277, -0.2, 0.74, y + 0.44, 1);
  K.quad([[0.262, y, 6.277], [0.27, y, 6.277], [0.27, TOP - 0.05, 6.277], [0.262, TOP - 0.05, 6.277]], M.black, { face: [0, 0, 1] });
  K.prism(roundPoly([[-0.27, 6.2], [0.81, 6.2], [0.81, 6.62], [-0.27, 6.62]], 0.07), TOP - 0.04, TOP, M.stone);
  K.rbox(-0.2, 0.74, 6.58, 6.7, y + 0.16, y + 0.6, M.hide, 0.05);
  K.rbox(-0.2, 0.74, 6.6, 6.74, y + 0.64, TOP + 0.12, M.hide, 0.05);
}

function dinette(K, M) {
  // L-shaped settee: walnut plinth, hide cushions, veneer capping and the shelf behind
  K.faces(-2.47, -1.02, 5.04, 5.72, y, y + 0.34, M.wal, ['+t', 'fwd']);
  K.faces(-2.47, -1.84, 5.72, 7.35, y, y + 0.34, M.wal, ['+t', 'fwd']);
  const c = (a, b, s0, s1, y0, y1, r = 0.05) => K.rbox(a, b, s0, s1, y0, y1, M.hide, r);
  c(-2.36, -0.99, 5.14, 5.77, y + 0.335, y + 0.46); c(-2.36, -1.8, 5.78, 6.6, y + 0.335, y + 0.46); c(-2.36, -1.8, 6.61, 7.36, y + 0.335, y + 0.46);
  K.rbox(-2.48, -2.33, 5.06, 6.2, y + 0.42, y + 0.94, M.hide, 0.05); K.rbox(-2.48, -2.33, 6.21, 7.36, y + 0.42, y + 0.94, M.hide, 0.05);
  K.rbox(-2.34, -1.05, 5.04, 5.16, y + 0.42, y + 0.94, M.hide, 0.05);
  K.box(-2.5, -2.2, 7.35, 7.37, y, y + 0.97, M.wal);
  const g = (s) => -(footU(s) - 0.005);
  K.quad([[-2.44, Y.sill, 5.03], [g(5.03), Y.sill, 5.03], [g(6.2), Y.sill, 6.2], [-2.44, Y.sill, 6.2]], M.wal, { face: [0, 1, 0] });
  K.quad([[-2.44, Y.sill, 6.2], [g(6.2), Y.sill, 6.2], [g(7.38), Y.sill, 7.38], [-2.44, Y.sill, 7.38]], M.wal, { face: [0, 1, 0] });
  K.box(-2.48, -2.44, 5.03, 7.38, y + 0.8, Y.sill + 0.015, M.wal);
  scatter(K, M.pBlue, -2.14, Y.seat, 5.42, 60, 0.46); scatter(K, M.pNavy, -2.02, Y.seat, 5.75, 72, 0.42);
  scatter(K, M.pBlue, -2.16, Y.seat, 7.12, 120, 0.46); scatter(K, M.pNavy, -2.06, Y.seat, 6.75, 105, 0.42);
  // table and two stools
  K.prism(roundPoly([[-1.8, 5.74], [-1.08, 5.74], [-1.08, 6.94], [-1.8, 6.94]], 0.08), y + 0.7, y + 0.745, M.walGloss);
  K.rod([-1.45, y, 6.34], [-1.45, y + 0.025, 6.34], 0.2, M.black, { seg: 24 }); K.rod([-1.45, y, 6.34], [-1.45, y + 0.7, 6.34], 0.055, M.black, { seg: 14 });
  for (const s of [5.83, 6.4]) { K.box(-1.28, -0.88, s + 0.01, s + 0.44, y, y + 0.36, M.wal); K.rbox(-1.3, -0.86, s, s + 0.45, y + 0.36, y + 0.46, M.hide, 0.045); }
}

/** Navigation desk over the port stairs, with the switch and instrument panel behind it. */
function navDesk(K, M) {
  const s0 = PORT.s1, d = y + 0.74, hi = 1.94;
  K.quad([[-2.52, 1.0, s0], [-1.1, 1.0, s0], [-1.1, d, s0], [-2.52, d, s0]], M.wal, { face: [0, 0, 1] });
  K.quad([[-1.84, y, s0], [-1.1, y, s0], [-1.1, 1.0, s0], [-1.84, 1.0, s0]], M.wal, { face: [0, 0, 1] });
  for (const k of [0.18, 0.36, 0.55]) gapS(K, M, s0 - 0.003, -2.1, -1.2, y + k, 1);
  K.prism([[-2.52, s0 - 0.015], [-1.1, s0 - 0.015], [-1.22, 8.76], [-2.5, 8.76]], d - 0.04, d, M.wal);
  K.prism([[-2.17, s0 + 0.02], [-1.25, s0 + 0.02], [-1.27, 8.7], [-2.17, 8.7]], d, d + 0.006, M.stone);
  K.quad([[-1.1, y, s0], [-1.1, d, s0], [-1.08, d, 7.98], [-1.08, y, 7.98]], M.wal2);
  // raised back: sloping instrument panel, then the shelf under the windscreen
  K.quad([[-2.17, d, 8.62], [-1.22, d, 8.62], [-1.22, hi, 8.76], [-2.17, hi, 8.76]], M.black, { face: [0, 0.5, 1] });
  const pt = (f, g) => [lerp(-2.1, -1.3, f), lerp(d, hi, g), lerp(8.62, 8.76, g) - 0.006];
  for (const [a, b] of [[0, 0.26], [0.32, 0.58], [0.64, 0.98]]) K.quad([pt(a, 0.18), pt(b, 0.18), pt(b, 0.85), pt(a, 0.85)], M.screen, { face: [0, 0.5, 1], screen: a < 0.1 ? 'num' : a < 0.5 ? 'wind' : 'chart' });
  K.quad([[-2.17, d, 8.62], [-2.17, hi, 8.76], [-2.17, hi, s0], [-2.17, d, s0]], M.wal, { face: [1, 0, 0] });
  K.quad([[-2.52, d, s0], [-2.17, d, s0], [-2.17, hi, s0], [-2.52, hi, s0]], M.wal, { face: [0, 0, 1] });
  shelf(K, M, -1, [[2.17, s0], [2.17, 8.76], [1.21, 8.76]], hi);
  K.quad([[-1.09, d, 8.0], [-1.22, d, 8.76], [-1.22, hi, 8.76], [-1.09, hi, 8.0]], M.wal, { face: [-1, 0, 0] });
}

/** Veneer shelf from the given inner edge out to the foot of the forward glass. */
function shelf(K, M, sd, innerEdge, yy) {
  const edge = FOOT.filter(([, s]) => s > 8.1).map(([u, s]) => [u - 0.015, s - 0.015]);
  K.prism([...innerEdge, [1.335, 9.47], ...edge.reverse(), [footU(8.08) - 0.015, 8.08]].map(([u, s]) => [sd * u, s]), yy - 0.03, yy, M.wal);
}

function galley(K, M) {
  const { s0 } = STBD, W = M.counter;
  // fore-and-aft run: white fronts, oven, steel refrigerator drawers at the forward end
  K.quad([[1.45, y, 5.59], [1.45, y, 7.3], [1.45, TOP - 0.04, 7.3], [1.45, TOP - 0.04, 5.59]], W, { face: [-1, 0, 0] });
  K.box(1.41, 2.1, s0 - 0.03, s0, y, TOP - 0.04, M.wal);
  for (const [a, b] of [[0.08, 0.46], [0.485, 0.85]]) {
    K.rbox(1.43, 1.46, 6.72, 7.27, y + a, y + b, M.inox, 0.008);
    K.box(1.423, 1.43, 6.92, 7.07, y + b - 0.1, y + b - 0.06, M.black);
  }
  K.box(1.438, 1.455, 5.98, 6.62, y + 0.3, y + 0.82, M.appliance); K.rod([1.42, y + 0.74, 6.06], [1.42, y + 0.74, 6.54], 0.009, M.steel);
  gapT(K, M, 1.447, 5.98, 6.62, y + 0.22, -1);
  // aft run under the cockpit windows: sink, drawers, black end panel
  K.quad([[-0.03, y, 5.59], [1.45, y, 5.59], [1.45, TOP - 0.04, 5.59], [-0.03, TOP - 0.04, 5.59]], W, { face: [0, 0, -1] });
  for (const t of [0.44, 0.94]) K.quad([[t, y + 0.05, 5.593], [t + 0.006, y + 0.05, 5.593], [t + 0.006, TOP - 0.05, 5.593], [t, TOP - 0.05, 5.593]], M.black, { face: [0, 0, -1] });
  for (const k of [0.36, 0.62, 0.85]) gapS(K, M, 5.593, -0.03, 1.45, y + k, -1);
  K.box(-0.07, -0.03, 5.035, 5.62, y, TOP, M.stone);
  const hob = [[1.46, 5.93], [1.97, 5.93], [1.97, 6.49], [1.46, 6.49]], sink = roundPoly([[0.74, 5.13], [1.39, 5.13], [1.39, 5.5], [0.74, 5.5]], 0.04);
  K.prism([[-0.03, 5.035], [2.1, 5.035], [2.1, s0], [1.41, s0], [1.41, 5.62], [-0.03, 5.62]], TOP - 0.04, TOP, M.stone, { holes: [sink] });
  K.prism(hob, TOP, TOP + 0.006, M.appliance);
  for (const [t, s] of [[1.6, 6.06], [1.84, 6.07], [1.6, 6.35], [1.84, 6.34]]) K.rod([t, TOP + 0.006, s], [t, TOP + 0.0075, s], 0.085, M.black, { seg: 24 });
  // sink bowl, board, spring tap
  K.quad([[0.74, TOP - 0.2, 5.13], [1.39, TOP - 0.2, 5.13], [1.39, TOP - 0.2, 5.5], [0.74, TOP - 0.2, 5.5]], M.inox, { face: [0, 1, 0] });
  for (const [p, q, f] of [[[0.74, 5.13], [1.39, 5.13], [0, 0, -1]], [[0.74, 5.5], [1.39, 5.5], [0, 0, 1]], [[0.74, 5.13], [0.74, 5.5], [1, 0, 0]], [[1.39, 5.13], [1.39, 5.5], [-1, 0, 0]]]) K.quad([[p[0], TOP - 0.2, p[1]], [q[0], TOP - 0.2, q[1]], [q[0], TOP - 0.005, q[1]], [p[0], TOP - 0.005, p[1]]], M.inox, { face: f });
  K.rbox(1.12, 1.38, 5.12, 5.51, TOP - 0.012, TOP + 0.012, M.wood, 0.006);
  K.pipe([[1.06, TOP, 5.09], [1.06, TOP + 0.42, 5.09], [1.06, TOP + 0.5, 5.14], [1.06, TOP + 0.48, 5.22], [1.06, TOP + 0.28, 5.25]], 0.016, M.black, { seg: 10 });
  K.rod([1.06, TOP + 0.28, 5.25], [1.06, TOP + 0.16, 5.25], 0.02, M.steel);
  K.pipe([[0.82, TOP, 5.09], [0.82, TOP + 0.2, 5.1], [0.82, TOP + 0.24, 5.16], [0.82, TOP + 0.2, 5.2]], 0.011, M.steel, { seg: 8 });
  // splashback to the window sill, with sockets
  K.box(-0.03, 1.95, 5.032, 5.05, TOP, 1.935, M.stone);
  for (const t of [0.08, 0.22, 1.6]) K.rbox(t, t + 0.12, 5.045, 5.056, TOP + 0.005, TOP + 0.06, M.black, 0.004);
  // bowl
  K.rod([1.78, TOP, 5.35], [1.78, TOP + 0.07, 5.35], 0.07, M.black, { seg: 18, r2: 0.13 });
  // veneer shelf outboard, ending where the stairwell opens
  const g = (s) => footU(s) - 0.005, e = STBD.aft[2], hi = 1.94;
  K.quad([[2.1, hi, 5.03], [g(5.03), hi, 5.03], [g(e), hi, e], [2.1, hi, e]], M.wal, { face: [0, 1, 0] });
  K.box(2.08, 2.11, 5.03, e, TOP - 0.04, hi + 0.015, M.wal);
  K.quad([[2.1, HULLTOP, e], [g(e), HULLTOP, e], [g(e), hi, e], [2.1, hi, e]], M.wal, { face: [0, 0, -1] });
  K.quad([[2.1, 1.0, e], [2.1, 1.0, s0], [2.1, TOP - 0.04, s0], [2.1, TOP - 0.04, e]], M.liner, { face: [1, 0, 0] });
  K.box(2.08, 2.11, e, s0, TOP - 0.04, TOP + 0.03, M.wal);
  // glossy overhead locker hiding the television
  K.rbox(1.98, 2.24, 5.55, 7.0, 2.42, 2.83, M.counter, 0.03);
  K.box(1.968, 1.982, 5.6, 6.95, 2.46, 2.79, M.appliance);
}

/** Cabinet ahead of the starboard stairs: refrigerator door facing aft, veneer top. */
function forwardStarboard(K, M) {
  const s1 = STBD.s1, hi = 1.94, u1 = 2.12;
  K.quad([[1.1, y, s1], [STBD.u[0], y, s1], [STBD.u[0], hi, s1], [1.1, hi, s1]], M.wal, { face: [0, 0, 1] });
  K.quad([[STBD.u[0], y, s1], [u1, y, s1], [u1, hi, s1], [STBD.u[0], hi, s1]], M.wal, { face: [0, 0, 1] });
  K.rbox(1.2, 1.76, s1 - 0.018, s1 + 0.01, y + 0.06, y + 0.84, M.inox, 0.008);
  K.box(1.4, 1.56, s1 - 0.025, s1 - 0.018, y + 0.72, y + 0.76, M.black);
  K.quad([[1.1, y, s1], [1.1, hi, s1], [1.08, hi, 7.98], [1.08, y, 7.98]], M.wal2);
  K.quad([[u1, HULLTOP - 0.03, s1], [footU(s1) - 0.01, HULLTOP - 0.03, s1], [footU(s1) - 0.01, hi, s1], [u1, hi, s1]], M.wal, { face: [0, 0, 1] });
  shelf(K, M, 1, [[1.1, s1 - 0.012], [1.21, 8.76]], hi);
}

// ------------------------------------------------------------------ stairs

const tread = (K, M, pts, yy) => K.prism(pts, yy - 0.03, yy, M.sole, { walk: true });

/** Five treads descending outboard to the owner's suite. */
function portStairs(K, M) {
  const { s0, s1, u, wall } = PORT, H = K.side(-1);
  for (let i = 0; i < 5; i++) {
    tread(K, M, [[-u[i], s0], [-u[i + 1], s0], [-u[i + 1], s1], [-u[i], s1]], step(i + 1));
    H.wallU(u[i], s0, s1, step(i + 1), step(i) - 0.03, 1, M.wal);
    K.box(-u[i + 1] - 0.005, -u[i + 1] + 0.03, s0, s1, step(i + 1) - 0.032, step(i + 1) + 0.003, M.wal);      // nosing
  }
  H.wallU(u[5], s0, s1, SOLE, step(5) - 0.03, 1, M.wal);
  const low = []; for (let i = 0; i < 5; i++) low.push([u[i], step(i + 1) - 0.03], [u[i + 1], step(i + 1) - 0.03]);
  const cheek = [[u[0], y], ...low, [u[5], SOLE], [wall, SOLE], [wall, HULLTOP], [1.82, HULLTOP], [1.82, y]];
  H.sheet(s0, cheek, M.wal2); H.sheet(s1, cheek, M.wal2);
}

/** Two treads to a landing, then steps curling aft to the aft cabin and forward to the forward cabin. */
function starboardStairs(K, M) {
  const { s0, s1, u, aft, fwd } = STBD, H = K.side(1), ui = STBD.in;
  for (let i = 0; i < 2; i++) {
    tread(K, M, [[u[i], s0], [u[i + 1], s0], [u[i + 1], s1], [u[i], s1]], step(i + 1));
    H.wallU(u[i], s0, s1, step(i + 1), step(i) - 0.03, 1, M.wal);
    K.box(u[i + 1] - 0.03, u[i + 1] + 0.005, s0, s1, step(i + 1) - 0.032, step(i + 1) + 0.003, M.wal);
  }
  H.wallU(u[2], s0, s1, step(3), step(2) - 0.03, 1, M.wal);
  tread(K, M, [[u[2] - 0.01, aft[0] - 0.008], [ui, aft[0] - 0.008], [2.66, aft[0] + 0.092], [2.66, fwd[0] - 0.03], [ui, fwd[0] + 0.012], [u[2] - 0.01, fwd[0] + 0.012]], step(3));
  const curl = (e, dir, n0) => {
    // treads run a little wider outboard, as drawn; each one tucks 1 cm under the riser above it
    const side = e.map((s) => [(dir > 0 ? STBD.lock(s) : 2.65) + 0.012, s - dir * 0.1]);
    for (let i = 0; i < 2; i++) tread(K, M, [[ui, e[i] - dir * 0.01], [side[i][0], side[i][1] - dir * 0.01], side[i + 1], [ui, e[i + 1]]], step(n0 + i));
    for (let i = 0; i < 3; i++) K.quad([[ui, step(n0 + i) - 0.004, e[i]], [side[i][0], step(n0 + i) - 0.004, side[i][1]], [side[i][0], step(n0 + i - 1) - 0.002, side[i][1]], [ui, step(n0 + i - 1) - 0.002, e[i]]], M.wal, { face: [0, 0, -dir] });
  };
  curl(aft, -1, 4); curl(fwd, 1, 4);
  // cheeks beside the two upper treads
  const cheek = [[u[0], y], [u[0], step(1) - 0.03], [u[1], step(1) - 0.03], [u[1], step(2) - 0.03], [u[2], step(2) - 0.03], [u[2], y]];
  H.sheet(s0, cheek, M.wal2); H.sheet(s1, cheek, M.wal2);
}
