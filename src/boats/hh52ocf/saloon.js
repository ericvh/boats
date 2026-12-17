// Saloon, galley and the two stairways down to the hulls (the inside helm and the navigation desk are in helm.js).
// Positions are traced from the builder's plan; heights, arrangement and finishes from photographs.

import { range, roundPoly, scatter, softSlab, trace, frame, plate, stick, turned, hoop, tube, flowers, ball, rect } from './util.js';
import { Y, FOOT, HEAD, ceilY, footU } from './lines.js';
import { helm, navDesk, downlight } from './helm.js';
import { handle, screws } from './gear.js';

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
  navDesk(K, M, PORT.s1, shelf);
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
    K.band(FOOT.map(([u, s]) => [sd * (u - 0.012), HULLTOP + 0.004, Math.max(5.03, s)]), FOOT.map(([u, s]) => [sd * (u - 0.012), Y.foot + 0.01, Math.max(5.03, s)]), M.black2);
    K.pipe(rail(0.122), 0.006, M.wal, { seg: 4 });
    // cords of the blinds, hanging at the pillars
    for (const i of [1, 2, 4]) { const [hu, hs] = HEAD[i], [fu, fs] = FOOT[i]; for (const e of [0, 0.035]) K.rod([sd * (hu - 0.02), ceilY(hu, hs) - 0.02, hs + e], [sd * (fu - 0.045), Y.foot - 0.02, fs + e], 0.0012, M.ink.white, { seg: 3, open: true }); }
  }
  // joints of the white deckhead
  const dn = [0, -1, 0], jl = (q) => trace(K, q.map(([t, s]) => [t, ceilY(t, s), s]), 0.005, M.ink.seam, dn, { lift: 0.003 });
  for (const t of [-1.25, 1.25]) jl(range(5.05, 7.8, 0.45).map((s) => [t, s]));
  for (const s of [5.95, 7.45]) jl([-2.2, -1.7, -1.2, -0.6, 0, 0.6, 1.2, 1.7, 2.2].map((t) => [t, s]));
  const lamp = (t, s) => downlight(K, M, t, s);
  for (const t of [-1.9, 1.7]) for (const s of [5.4, 6.2, 7.0, 7.7]) lamp(t, s);
  for (const t of [-1.2, 0, 1.2]) lamp(t, 5.5);
  lamp(-0.6, 7.6); lamp(0.6, 7.6);
  for (const sd of [-1, 1]) { const c = [sd * 1.8, ceilY(1.8, 5.15) - 0.085, 5.16]; ball(K, c, 0.06, M.gel, 2); K.rod([c[0], c[1] + 0.05, c[2]], [c[0], c[1] + 0.09, c[2]], 0.028, M.gel, { seg: 8 }); }   // loudspeakers (the forward pair is in helm.js)
  // pull on the sliding door's frame
  handle(K, M, [-0.035, y + 0.95, 5.045], [-0.035, y + 1.2, 5.045], [0, 0, 0.045], 0.011, M.steel, { k: 0.12 });
}

function dinette(K, M) {
  // L-shaped settee: walnut plinth on a shadow gap, hide cushions, veneer capping and the shelf behind
  K.faces(-2.47, -1.02, 5.04, 5.72, y + 0.04, y + 0.33, M.wal, ['+t', 'fwd']); K.faces(-2.47, -1.04, 5.04, 5.7, y, y + 0.05, M.black, ['+t', 'fwd']);
  K.faces(-2.47, -1.84, 5.72, 7.35, y + 0.04, y + 0.33, M.wal, ['+t', 'fwd']); K.faces(-2.47, -1.86, 5.7, 7.35, y, y + 0.05, M.black, ['+t', 'fwd']);
  for (const s of [6.25, 6.8]) K.quad([[-1.838, y + 0.06, s], [-1.838, y + 0.06, s + 0.005], [-1.838, y + 0.32, s + 0.005], [-1.838, y + 0.32, s]], M.black, { face: [1, 0, 0] });
  const piped = (q, y1) => tube(K, [...q, q[0]].map(([t, s]) => [t, y1 - 0.037, s]), 0.003, M.cloth.stitch, { n: q.length * 2, seg: 4 });
  const c = (a, b, s0, s1, r) => { const q = roundPoly([[a, s0], [b, s0], [b, s1], [a, s1]], r, 3); softSlab(K, q, y + 0.325, y + 0.46, M.hide, 0.036); piped(q, y + 0.46); };
  c(-2.36, -0.985, 5.14, 5.765, [0.02, 0.07, 0.07, 0.02]); c(-2.36, -1.795, 5.775, 6.595, 0.03); c(-2.36, -1.795, 6.605, 7.36, 0.03);
  K.rbox(-2.48, -2.33, 5.06, 6.2, y + 0.42, y + 0.94, M.hide, 0.045); K.rbox(-2.48, -2.33, 6.21, 7.36, y + 0.42, y + 0.94, M.hide, 0.045);
  K.rbox(-2.34, -1.05, 5.04, 5.16, y + 0.42, y + 0.94, M.hide, 0.045);
  K.box(-2.5, -2.2, 7.35, 7.37, y, y + 0.97, M.wal);
  const g = (s) => -(footU(s) - 0.005);
  K.quad([[-2.44, Y.sill, 5.03], [g(5.03), Y.sill, 5.03], [g(6.2), Y.sill, 6.2], [-2.44, Y.sill, 6.2]], M.wal, { face: [0, 1, 0] });
  K.quad([[-2.44, Y.sill, 6.2], [g(6.2), Y.sill, 6.2], [g(7.38), Y.sill, 7.38], [-2.44, Y.sill, 7.38]], M.wal, { face: [0, 1, 0] });
  K.rbox(-2.485, -2.435, 5.03, 7.38, y + 0.8, Y.sill + 0.018, M.wal, 0.01);
  scatter(K, M.pBlue, -2.14, Y.seat, 5.42, 60, 0.46); scatter(K, M.pNavy, -2.02, Y.seat, 5.75, 72, 0.42);
  scatter(K, M.pBlue, -2.16, Y.seat, 7.12, 120, 0.46); scatter(K, M.pNavy, -2.06, Y.seat, 6.75, 105, 0.42);
  // table on its black column, two cube stools
  softSlab(K, roundPoly([[-1.8, 5.74], [-1.08, 5.74], [-1.08, 6.94], [-1.8, 6.94]], 0.08, 4), y + 0.708, y + 0.745, M.walGloss, 0.008); K.prism(roundPoly([[-1.78, 5.76], [-1.1, 5.76], [-1.1, 6.92], [-1.78, 6.92]], 0.08, 3), y + 0.695, y + 0.71, M.walGloss);
  turned(K, [-1.45, y, 6.34], [0, 1, 0], [[0.205, 0], [0.205, 0.012], [0.17, 0.026], [0.07, 0.04], [0.06, 0.07], [0.06, 0.36], [0.072, 0.365], [0.072, 0.64], [0.16, 0.66], [0.16, 0.697]], M.black, 20);
  flowers(K, M, -1.42, y + 0.745, 6.42, 1.15);
  for (const s of [5.83, 6.4]) {
    K.box(-1.275, -0.885, s + 0.015, s + 0.435, y + 0.035, y + 0.36, M.wal); K.box(-1.26, -0.9, s + 0.03, s + 0.42, y, y + 0.04, M.black);
    const q = roundPoly([[-1.3, s], [-0.86, s], [-0.86, s + 0.45], [-1.3, s + 0.45]], 0.035, 2); softSlab(K, q, y + 0.35, y + 0.46, M.hide, 0.034); piped(q, y + 0.46);
  }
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
  // steel refrigerator drawers in their frame, with latches let in
  const G = frame([1.45, y, 0], [-1, 0, 0]), S = (s) => -s, lt = M.pic.latch;       // in this frame x runs aft, so x = -s
  plate(K, G, S(7.285), S(6.7), 0.06, 0.87, 0, 0.012, M.inox, { r: 0.006 });
  for (const [a, b] of [[0.085, 0.455], [0.475, 0.85]]) { plate(K, G, S(7.265), S(6.72), a, b, 0.01, 0.026, M.inox, { r: 0.008, bevel: 0.004 }); stick(K, lt, G, S(7.05), S(6.93), b - 0.105, b - 0.045, 0.0272); trace(K, [G(S(7.05), b - 0.045, 0.026), G(S(6.93), b - 0.045, 0.026)], 0.006, M.steel, G.dir); }
  // oven: glass front, bar handle; a drawer under it
  plate(K, G, S(6.63), S(5.97), 0.3, 0.83, 0, 0.018, M.band, { r: 0.006 }); stick(K, M.pic.oven, G, S(6.625), S(5.975), 0.305, 0.825, 0.0192);
  K.rod(G(S(6.57), 0.69, 0.055), G(S(6.03), 0.69, 0.055), 0.009, M.steel, { seg: 8 }); for (const q of [6.5, 6.1]) K.rod(G(S(q), 0.69, 0.018), G(S(q), 0.69, 0.055), 0.006, M.steel, { seg: 6 });
  K.box(1.44, 1.452, 5.94, 6.67, y + 0.255, y + 0.28, M.black);
  K.box(1.44, 1.452, 5.63, 7.3, y, y + 0.05, M.black); for (const s of [5.95, 6.665]) K.box(1.446, 1.452, s - 0.003, s + 0.003, y + 0.05, TOP - 0.05, M.black);
  for (const k of [0.36, 0.62]) K.box(1.444, 1.452, 5.63, 5.947, y + k, y + k + 0.022, M.black);
  // aft run under the cockpit windows: sink, drawers, black end panel
  K.quad([[-0.03, y, 5.59], [1.45, y, 5.59], [1.45, TOP - 0.04, 5.59], [-0.03, TOP - 0.04, 5.59]], W, { face: [0, 0, -1] });
  for (const t of [0.44, 0.94]) K.quad([[t, y + 0.05, 5.593], [t + 0.006, y + 0.05, 5.593], [t + 0.006, TOP - 0.05, 5.593], [t, TOP - 0.05, 5.593]], M.black, { face: [0, 0, -1] });
  for (const k of [0.36, 0.62, 0.85]) gapS(K, M, 5.593, -0.03, 1.45, y + k, -1);
  K.box(-0.07, -0.03, 5.035, 5.62, y, TOP, M.stone);
  const hob = [[1.46, 5.93], [1.97, 5.93], [1.97, 6.49], [1.46, 6.49]], sink = roundPoly([[0.74, 5.13], [1.39, 5.13], [1.39, 5.5], [0.74, 5.5]], 0.04);
  K.prism([[-0.03, 5.035], [2.1, 5.035], [2.1, s0], [1.41, s0], [1.41, 5.62], [-0.03, 5.62]], TOP - 0.04, TOP, M.stone, { holes: [sink] });
  K.prism(roundPoly(hob, 0.012, 2), TOP, TOP + 0.006, M.appliance); trace(K, hob.map(([t, s]) => [t, TOP + 0.006, s]), 0.005, M.steel, [0, 1, 0], { closed: true });
  stick(K, M.pic.hob, frame([1.715, TOP + 0.006, 6.21], [0, 1, 0], [1, 0, 0]), -0.27, 0.27, -0.245, 0.245, 0.0012);
  // sink bowl, board, spring tap
  K.quad([[0.74, TOP - 0.2, 5.13], [1.39, TOP - 0.2, 5.13], [1.39, TOP - 0.2, 5.5], [0.74, TOP - 0.2, 5.5]], M.inox, { face: [0, 1, 0] });
  for (const [p, q, f] of [[[0.74, 5.13], [1.39, 5.13], [0, 0, -1]], [[0.74, 5.5], [1.39, 5.5], [0, 0, 1]], [[0.74, 5.13], [0.74, 5.5], [1, 0, 0]], [[1.39, 5.13], [1.39, 5.5], [-1, 0, 0]]]) K.quad([[p[0], TOP - 0.2, p[1]], [q[0], TOP - 0.2, q[1]], [q[0], TOP - 0.04, q[1]], [p[0], TOP - 0.04, p[1]]], M.inox, { face: f });
  K.rbox(1.12, 1.38, 5.12, 5.51, TOP - 0.012, TOP + 0.012, M.wood, 0.006);
  // spring tap: steel post, black hose in its coil, pull-down head; beside it a small filtered-water spout
  turned(K, [1.06, TOP, 5.1], [0, 1, 0], [[0.03, 0], [0.028, 0.012], [0.018, 0.016], [0.018, 0.2], [0.014, 0.205], [0.014, 0.26]], M.steel, 10);
  const arch = [[1.06, TOP + 0.24, 5.1], [1.06, TOP + 0.42, 5.1], [1.06, TOP + 0.5, 5.14], [1.06, TOP + 0.5, 5.2], [1.06, TOP + 0.42, 5.245], [1.06, TOP + 0.3, 5.25]];
  tube(K, arch, 0.012, M.black, { n: 14, seg: 6 }); for (let k = 0; k < 9; k++) hoop(K, [1.06, TOP + 0.27 + k * 0.019, 5.1], [0, 1, 0], 0.015, 0.0035, M.steel, { n: 8, seg: 3 });
  turned(K, [1.06, TOP + 0.3, 5.25], [0, -1, 0], [[0.016, 0], [0.019, 0.02], [0.019, 0.09], [0.024, 0.1], [0.024, 0.125], [0, 0.125]], M.steel, 10);
  K.rod([1.06, TOP + 0.21, 5.1], [1.06, TOP + 0.22, 5.24], 0.005, M.steel, { seg: 5 }); K.rod([1.08, TOP + 0.09, 5.1], [1.14, TOP + 0.13, 5.1], 0.007, M.steel, { seg: 6 });
  tube(K, [[0.82, TOP, 5.1], [0.82, TOP + 0.17, 5.1], [0.82, TOP + 0.235, 5.13], [0.82, TOP + 0.225, 5.18], [0.82, TOP + 0.19, 5.195]], 0.009, M.steel, { n: 12, seg: 6 }); turned(K, [0.82, TOP, 5.1], [0, 1, 0], [[0.02, 0], [0.018, 0.03], [0.01, 0.035]], M.steel, 10);
  K.box(1.0, 1.1, 5.26, 5.36, TOP - 0.199, TOP - 0.197, M.steel);
  // splashback to the window sill, with sockets
  K.box(-0.03, 1.95, 5.032, 5.05, TOP, 1.935, M.stone);
  const B = frame([0, TOP, 5.05], [0, 0, 1]);      // this face looks forward, so x = -t
  for (const t of [0.14, 0.3, 1.66]) { plate(K, B, -t - 0.06, -t + 0.06, 0.004, 0.06, 0, 0.005, M.black, { r: 0.004, n: 1 }); stick(K, M.pic.socket, B, -t - 0.055, -t + 0.055, 0.007, 0.057, 0.0062); }
  // pop-up ring in the worktop by the door
  hoop(K, [0.28, TOP + 0.001, 5.33], [0, 1, 0], 0.055, 0.003, M.ink.grey, { n: 16, seg: 3 }); trace(K, [[0.13, TOP, 5.19], [0.43, TOP, 5.19], [0.43, TOP, 5.47], [0.13, TOP, 5.47]], 0.003, M.ink.dark, [0, 1, 0], { closed: true });
  // black bowl of lemons, with a little plant behind it
  turned(K, [1.78, TOP, 5.37], [0, 1, 0], [[0.05, 0], [0.085, 0.02], [0.125, 0.07], [0.118, 0.072], [0.07, 0.03], [0, 0.026]], M.black, 14);
  for (const [a, b, h] of [[-0.04, 0.02, 0.075], [0.045, 0.01, 0.075], [0, -0.04, 0.078], [0.01, 0.015, 0.112]]) ball(K, [1.78 + a, TOP + h, 5.37 + b], 0.036, M.ink.lemon, 1, [1.15, 0.92, 0.92]);
  for (let k = 0; k < 7; k++) { const a = k * 0.9, q = [1.8 + 0.07 * Math.cos(a), TOP + 0.2 + 0.03 * (k % 3), 5.4 + 0.05 * Math.sin(a)]; K.quad([[1.8, TOP + 0.08, 5.4], [1.8 + 0.02 * Math.sin(a), TOP + 0.14, 5.4 + 0.02 * Math.cos(a)], q, [1.8 - 0.02 * Math.sin(a), TOP + 0.14, 5.4 - 0.02 * Math.cos(a)]], M.ink.leaf); }
  // veneer shelf outboard, ending where the stairwell opens
  const g = (s) => footU(s) - 0.005, e = STBD.aft[2], hi = 1.94;
  K.quad([[2.1, hi, 5.03], [g(5.03), hi, 5.03], [g(e), hi, e], [2.1, hi, e]], M.wal, { face: [0, 1, 0] });
  K.box(2.08, 2.11, 5.03, e, TOP - 0.04, hi + 0.015, M.wal);
  K.quad([[2.1, HULLTOP, e], [g(e), HULLTOP, e], [g(e), hi, e], [2.1, hi, e]], M.wal, { face: [0, 0, -1] });
  K.quad([[2.1, 1.0, e], [2.1, 1.0, s0], [2.1, TOP - 0.04, s0], [2.1, TOP - 0.04, e]], M.liner, { face: [1, 0, 0] });
  K.box(2.08, 2.11, e, s0, TOP - 0.04, TOP + 0.03, M.wal);
  // glossy overhead locker hiding the television
  const L = frame([1.98, 2.625, 6.275], [-1, 0, 0]);
  plate(K, L, -0.725, 0.725, -0.205, 0.205, -0.26, 0, M.counter, { r: 0.045, n: 4, bevel: 0.008, back: true });
  plate(K, L, -0.69, 0.69, -0.16, 0.165, -0.004, 0.004, M.band, { r: 0.02, n: 2 }); for (const x of [-0.23, 0.23]) trace(K, [L(x, -0.16, 0.004), L(x, 0.165, 0.004)], 0.005, M.ink.grey, L.dir);
  // bracket of the swing-down screen folded up beneath it
  K.rod([2.12, 2.36, 6.62], [2.12, 2.42, 6.62], 0.035, M.gel, { seg: 10 }); K.rod([2.12, 2.375, 6.62], [2.16, 2.345, 6.95], 0.016, M.gel, { seg: 8 }); K.rbox(2.08, 2.2, 6.9, 7.02, 2.3, 2.37, M.gel, 0.015);
}

/** Cabinet ahead of the starboard stairs: refrigerator door facing aft, veneer top. */
function forwardStarboard(K, M) {
  const s1 = STBD.s1, hi = 1.94, u1 = 2.12;
  K.quad([[1.1, y, s1], [STBD.u[0], y, s1], [STBD.u[0], hi, s1], [1.1, hi, s1]], M.wal, { face: [0, 0, 1] });
  K.quad([[STBD.u[0], y, s1], [u1, y, s1], [u1, hi, s1], [STBD.u[0], hi, s1]], M.wal, { face: [0, 0, 1] });
  const A = frame([0, y, s1], [0, 0, -1]);
  plate(K, A, 1.19, 1.78, 0.05, 0.86, 0, 0.008, M.inox, { r: 0.006 });
  for (const [a, b] of [[0.07, 0.5], [0.515, 0.845]]) { plate(K, A, 1.205, 1.765, a, b, 0.006, 0.022, M.inox, { r: 0.008, bevel: 0.004 }); stick(K, M.pic.latch, A, 1.43, 1.54, b - 0.09, b - 0.035, 0.0232); }
  stick(K, M.pic.usb, A, 1.83, 1.88, 0.9, 0.95, 0.004);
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
