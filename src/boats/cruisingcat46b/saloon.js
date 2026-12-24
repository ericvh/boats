// Saloon: settee to port, chart table ahead of it, galley to starboard and forward, and the three stairs down into the hulls.
// Traced from the builder's plan, with shapes and colours after photographs (NOTES.md); heights are estimated.

import { Y, houseFoot, AFT, FWD, FDOOR, MAST, SIDE, LEDGE, LOW, SOLE, PS, SA, SF, ceilY } from './lines.js';
import { filletAll, tube, lathe, plate, rounded, pic, kick, pillow, pads, soft, fronts, upright, books, bowl, sprig } from '../cruisingcat48/parts.js';
import { range } from '../cruisingcat50/util.js';

const y = Y.sole, TOP = LEDGE, UNDER = TOP - 0.04, IN = 1.86;      // IN: outboard of it the hull rooms need the height, and furniture is a shelf only

export function buildSaloon(K, M) {
  // sole, cut away over the stairs
  const e = 1.76, u = SA.us[0], v = PS.us[0];
  K.prism([[-e, AFT + 0.01], [e, AFT + 0.01], [e, SA.s0], [u, SA.s0], [u, SA.s1], [e, SA.s1], [e, SF.s0], [u, SF.s0], [u, SF.s1], [e, SF.s1], [e, FWD - 0.01], [-e, FWD - 0.01], [-e, PS.s1], [-v, PS.s1], [-v, PS.s0], [-e, PS.s0]], y - 0.05, y, M.sole, { walk: true });
  shell(K, M); settee(K, M); chart(K, M); galley(K, M); companion(K, M, -1, PS); companion(K, M, 1, SA); companion(K, M, 1, SF); ceiling(K, M);
}

/** Sides below the glass, the ledge out to it, the panels on both bulkheads, and the mast's post. */
function shell(K, M) {
  for (const sd of [-1, 1]) {
    const H = K.side(sd), ss = range(AFT + 0.02, 8.85, 0.45), a = AFT + 0.02;
    H.wallU(SIDE, a, 8.95, LOW, LEDGE, -1, M.oak); for (const S of sd < 0 ? [PS] : [SA, SF]) H.wallU(SIDE - 0.002, S.s0 - 0.01, S.s1 + 0.01, ceilY(S.s0) - 0.02, LEDGE, -1, M.oak);
    K.band(ss.map((s) => [sd * SIDE, LEDGE, s]), ss.map((s) => [sd * (houseFoot(s) - 0.03), LEDGE, s]), M.oak, { face: [0, 1, 0] });
    K.band(ss.map((s) => [sd * (houseFoot(s) - 0.035), LEDGE - 0.02, s]), ss.map((s) => [sd * (houseFoot(s) - 0.035), Y.sill + 0.005, s]), M.liner2);
    H.quad([[SIDE - 0.02, LEDGE, 8.85], [2.6, LEDGE, 8.85], [2.42, LEDGE, 8.95], [SIDE - 0.02, LEDGE, 8.95]], M.oak, { face: [0, 1, 0] });
  }
  // forward bulkhead, below and between the windows
  const s = FWD - 0.012, [a, b] = FDOOR, q = (t0, t1, y0, y1, m) => K.quad([[t0, y0, s], [t1, y0, s], [t1, y1, s], [t0, y1, s]], m, { face: [0, 0, 1] });
  q(b + 0.05, IN, y, Y.sill - 0.01, M.oak); q(-IN, a - 0.05, y, Y.sill - 0.01, M.oak); for (const [t0, t1] of [[-2.38, -IN], [IN, 2.38]]) q(t0, t1, LOW, Y.sill - 0.01, M.oak); q(-2.38, 2.38, 2.99, Y.ceil, M.liner); q(b + 0.05, -0.08, Y.sill - 0.01, 2.99, M.liner); q(-1.02, a - 0.05, Y.sill - 0.01, 2.99, M.liner);
  // after bulkhead to starboard: a panel of joinery with the breakers, tank gauges and the battery page, over the stairs' head
  const p = AFT + 0.02; upright(K.quad([[0.98, y, p], [1.74, y, p], [1.74, Y.ceil, p], [0.98, Y.ceil, p]], M.oak, { face: [0, 0, -1] })); upright(K.quad([[1.74, LOW, p], [2.7, LOW, p], [2.7, Y.ceil, p], [1.74, Y.ceil, p]], M.oak, { face: [0, 0, -1] }));
  K.rod([0, y, MAST[0] + 0.05], [0, Y.ceil, MAST[0] + 0.05], 0.075, M.steel, { seg: 20 }); K.rod([0, Y.ceil - 0.015, MAST[0] + 0.05], [0, Y.ceil, MAST[0] + 0.05], 0.1, M.steel, { seg: 20 });      // polished post under the mast, through the end of the counter
  // television on a case that swings out from it
  K.box(1.2, 2.3, p + 0.03, p + 0.09, 2.3, 2.95, M.oak); K.box(1.23, 2.27, p + 0.09, p + 0.1, 2.33, 2.92, M.gloss(0x111417)); pic(K, M, 'tv', 's', p + 0.1015, 1, 1.25, 2.25, 2.35, 2.9);
}

/** Port: seats along the side and across the forward end, a table in two leaves on steel legs, and a stool bench inboard of it. */
function settee(K, M) {
  const F = M.fabric, b = y + 0.26, q = y + 0.45, k = y + 0.87, s0 = 4.76, s1 = PS.s0 - 0.05, s2 = 6.28;      // s2: after edge of the forward leg
  const L = [[-IN, s0], [-1.04, s0], [-1.04, s2 + 0.06], [-0.06, s2 + 0.06], [-0.06, s1], [-IN, s1]];
  K.prism(L, y, b, M.oak); kick(K, M, [[-1.04, s2 + 0.06], [-1.04, s0]], y); kick(K, M, [[-0.06, s1], [-0.06, s2 + 0.06], [-1.04, s2 + 0.06]], y);
  pads(K, F, [-1.68, -0.98], [s0, s1 - 0.1], [b, q], { ns: 2 }); pads(K, F, [-0.98, 0], [s2, s1 - 0.1], [b, q]);
  pads(K, F, [-1.88, -1.64], [s0, s1 - 0.05], [q - 0.03, k], { ns: 3, r: 0.07 }); pads(K, F, [-1.64, -0.4], [s1 - 0.21, s1], [q - 0.03, k], { nt: 2, r: 0.07 });
  K.box(-SIDE, -IN, AFT + 0.03, s1 + 0.02, LOW, LEDGE, M.oak); K.box(-SIDE, -0.42, s1, s1 + 0.045, LOW, LEDGE, M.oak); K.quad([[-0.42, y, s1 + 0.045], [-PS.us[0], y, s1 + 0.045], [-PS.us[0], LOW, s1 + 0.045], [-0.42, LOW, s1 + 0.045]], M.oak, { face: [0, 0, -1] }); K.box(-0.42, -0.41, s1 - 0.0, s1 + 0.045, y, LEDGE, M.oak);
  // open shelves for glasses at the after end, and flowers and a basket on the ledge
  K.box(-2.36, -1.7, AFT + 0.03, AFT + 0.24, LEDGE, 2.94, M.oak); for (const h of [2.2, 2.56]) { K.box(-2.27, -1.79, AFT + 0.241, AFT + 0.244, h, h + 0.27, M.black); for (let i = 0; i < 4; i++) K.rod([-2.2 + i * 0.12, h, AFT + 0.262], [-2.2 + i * 0.12, h + 0.12, AFT + 0.262], 0.014, M.glass, { seg: 8 }); K.box(-2.27, -1.79, AFT + 0.24, AFT + 0.29, h - 0.012, h, M.oak); }
  books(K, M, -2.25, LEDGE, 5.75, -1, 6); lathe(K, -2.2, LEDGE, 5.3, [[0.05, 0], [0.075, 0.06], [0.06, 0.14], [0.045, 0.19]], M.counter, 12); sprig(K, M.satin(0x6f8459), -2.2, LEDGE + 0.17, 5.3, 0.16, 0.28, 18); bowl(K, M.wicker, -2.2, LEDGE, 6.3, 0.15, 0.1);
  // table: two pale leaves side by side
  for (const s of [5.3, 5.95]) { K.box(-0.52, -0.44, s - 0.03, s + 0.03, y, y + 0.62, M.steel); K.rbox(-0.66, -0.3, s - 0.13, s + 0.13, y, y + 0.012, M.steel, 0.005); K.box(-0.74, -0.22, s - 0.03, s + 0.03, y + 0.62, y + 0.65, M.steel); }
  for (const [a, b2] of [[4.93, 5.6], [5.61, 6.28]]) soft(K, filletAll([[-0.96, a], [0, a], [0, b2], [-0.96, b2]], 0.07), y + 0.65, y + 0.685, M.oak, 0.012);
  soft(K, [[-0.72, 5.36], [-0.24, 5.36], [-0.24, 5.88], [-0.72, 5.88]], y + 0.685, y + 0.69, M.fabricDark, 0.002); bowl(K, M.satin(0x8a5c33), -0.48, y + 0.69, 5.62, 0.14, 0.07); for (const [t, s] of [[-0.3, 5.4], [-0.36, 5.5], [-0.27, 5.52]]) lathe(K, t, y + 0.69, s, [[0.03, 0], [0.004, 0.01], [0.004, 0.08], [0.034, 0.12], [0.028, 0.18]], M.glass, 10);
  // stool bench
  pads(K, F, [0.08, 0.5], [5.12, 6.1], [y + 0.36, y + 0.46]); for (const s of [5.3, 5.92]) tube(K, [[0.13, y + 0.37, s], [0.13, y + 0.01, s], [0.45, y + 0.01, s], [0.45, y + 0.37, s]], 0.013, M.steel, { bend: 0.03 });
  pillow(K, M, M.pillowSage, -1.5, q, s0 + 0.3, 60, 0.42); pillow(K, M, M.pillowCream, -1.52, q, 5.3, 90, 0.42); pillow(K, M, M.pillowTan, -1.44, q, s1 - 0.5, 125, 0.42); pillow(K, M, M.pillowSea, -0.75, q, s1 - 0.36, 180, 0.4);
}

/** Port forward: a chart table with a seat facing ahead, over the foredeck. */
function chart(K, M) {
  const h = y + 0.74, s = 8.22, H = K.side(-1), a = PS.s1 + 0.006, e = FWD - 0.012;
  // forward side of the stairs, up to the ledge
  K.box(-IN, -PS.us[0], a, a + 0.034, y, LEDGE - 0.35, M.oak); K.box(-SIDE, -IN, a, a + 0.034, LOW, LEDGE, M.oak); K.box(-SIDE, -IN, a + 0.034, FWD - 0.01, LOW, LEDGE, M.oak);
  // seat
  K.rbox(-1.7, -0.98, a + 0.04, 8.0, y, y + 0.36, M.oak, 0.012); pads(K, M.fabric, [-1.72, -0.94], [a + 0.13, 8.04], [y + 0.36, y + 0.48], { nt: 2 }); pads(K, M.fabric, [-1.72, -0.94], [a + 0.05, a + 0.18], [y + 0.46, y + 0.9], { nt: 2, r: 0.05 }); K.box(-IN, -1.7, a + 0.034, s, y, y + 0.36, M.oak);
  // desk with its fiddle, drawer and pedestal
  K.box(-IN, -0.92, s, e, h - 0.12, h, M.oak); K.box(-IN, -0.92, s, s + 0.015, h, h + 0.022, M.oak); K.box(-0.935, -0.92, s, e, h, h + 0.022, M.oak); K.box(-1.2, -0.94, s + 0.1, e, y, h - 0.12, M.oak);
  fronts(K, M, 's', s, -1, [-1.84, -1.38, -0.94], [h - 0.11, h - 0.01], M.oak, () => 'knob'); fronts(H, M, 'u', 0.94, -1, [s + 0.12, FWD - 0.03], [y + 0.1, y + 0.36, h - 0.13], M.oak, () => 'bar');
  // displays on the bulkhead behind it, below the window; radio, lamp, chart
  const p = FWD - 0.014; K.box(-1.84, -1.0, p - 0.012, p, h + 0.03, h + 0.2, M.gloss(0x111417));
  for (const [n, c, d, scr] of [['chart', -1.8, -1.54, 'chart'], ['wind', -1.5, -1.3, 'wind'], ['audio', -1.25, -1.05]]) pic(K, M, n, 's', p - 0.0135, -1, c, d, h + 0.05, h + 0.18, { screen: scr });
  K.box(-1.62, -1.12, s + 0.1, s + 0.48, h, h + 0.002, M.linen); K.rod([-1.5, h + 0.007, s + 0.15], [-1.24, h + 0.007, s + 0.36], 0.005, M.satin(0xa5281f), { seg: 5 });
  tube(K, [[-1.81, h, 8.85], [-1.81, h + 0.34, 8.85], [-1.7, h + 0.4, 8.77]], 0.007, M.black, { seg: 5, bend: 0.08 }); K.rod([-1.72, h + 0.4, 8.78], [-1.64, h + 0.37, 8.73], 0.018, M.black, { seg: 8, r2: 0.026 });
}

/** Starboard: cooker, oven and drawer fridge in a run along the side between the two stairs; ahead, an L with the sink under the window and the mast's post through its end. */
function galley(K, M) {
  const S = K.side(1), u = 1.2, a = SA.s1 + 0.04, b = SF.s0 - 0.04, e = FWD - 0.013;
  // run along the side, with the breakers in its after end and a raised back
  S.wallU(u, a, b, y, UNDER, -1, M.oak); for (const [s, d] of [[a, -1], [b, 1]]) { S.wallS(s, u, 1.94, y, UNDER, d, M.oak); S.wallS(s, 1.94, SIDE, LOW - 0.02, UNDER, d, M.oak); } kick(K, M, [[u, b], [u, a]], y);
  K.prism(filletAll([[u - 0.02, a - 0.012], [1.94, a - 0.012], [1.94, b + 0.012], [u - 0.02, b + 0.012]], [0, 0.12, 0.004, 0.004, 0.12], 4), UNDER, TOP, M.counter);
  K.box(1.94, SIDE, a, b, UNDER, TOP, M.oak); K.box(1.94, 1.97, a, b, TOP, Y.sill, M.oak); K.box(1.97, SIDE, a, b, TOP, Y.sill, M.oak);
  K.box(1.28, 1.62, a - 0.006, a, y + 0.14, y + 0.72, M.gloss(0x111417)); for (const [q, n] of [[y + 0.46, 'breakers'], [y + 0.3, 'breakers'], [y + 0.16, 'gauges']]) pic(K, M, n, 's', a - 0.0075, -1, 1.31, 1.59, q, q + 0.12);
  fronts(S, M, 'u', u, -1, [a + 0.13, 6.2], [y + 0.095, y + 0.47, UNDER - 0.012], M.alu, () => 'bar');               // drawer fridge and freezer
  fronts(S, M, 'u', u, -1, [6.22, 6.6], [y + 0.095, UNDER - 0.012], M.oak, () => 'barR'); fronts(S, M, 'u', u, -1, [7.26, b - 0.12], [y + 0.095, UNDER - 0.012], M.oak, () => 'barL');
  const hob = [1.3, 1.78, 6.82, 7.32], o0 = 6.62, o1 = 7.24;
  K.rbox(...hob, TOP, TOP + 0.008, M.gloss(0x0c0e10), 0.004); for (const [t, s, r] of [[1.42, 6.95, 0.08], [1.65, 6.95, 0.065], [1.42, 7.2, 0.065], [1.65, 7.2, 0.08]]) for (const k of [1, 0.93]) K.rod([t, TOP + 0.008, s], [t, TOP + 0.0085 + (1 - k) * 0.004, s], r * k, k === 1 ? M.dim : M.black, { seg: 22 });      // electric (SAIL)
  S.box(u - 0.012, u, o0, o1, y + 0.2, y + 0.77, M.alu); S.box(u - 0.016, u - 0.011, o0 + 0.07, o1 - 0.07, y + 0.27, y + 0.6, M.darkGlass); pic(K, M, 'oven', 't', u - 0.0125, -1, o0 + 0.02, o1 - 0.02, y + 0.69, y + 0.76); S.box(u - 0.01, u, o0, o1, y + 0.1, y + 0.19, M.oak);
  tube(K, [[u - 0.012, y + 0.64, o0 + 0.08], [u - 0.05, y + 0.64, o0 + 0.08], [u - 0.05, y + 0.64, o1 - 0.08], [u - 0.012, y + 0.64, o1 - 0.08]], 0.008, M.steel, { bend: 0.02 }); for (const d of [0.036, 0.064]) K.rbox(u - d - 0.006, u - d + 0.006, o0 + 0.2, o0 + 0.38, y + 0.36, y + 0.65, M.towel, 0.004);
  // the L ahead: a return with a rounded end round the post, then the run under the forward window
  const f = SF.s1 + 0.035, p0 = -0.12, p1 = 0.28, a1 = 7.56;
  K.prism(filletAll([[p0, a1], [p1, a1], [p1, f], [IN, f], [IN, e], [p0, e]], [0, 0.16, 0.16, 0.004, 0.004, 0.004, 0.004], 5), y, UNDER, M.oak);
  const sinks = [[0.58, 1.06]], s0 = 8.52, s1 = 8.84;
  const edge = [[p0 - 0.02, a1 - 0.02], [p1 + 0.02, a1 - 0.02], [p1 + 0.02, f - 0.025], [1.24, f - 0.025], [SIDE, f - 0.025], [SIDE, e], [p0 - 0.02, e]];
  K.prism(filletAll(edge, [0, 0.17, 0.17, 0.03, 0.004, 0.004, 0.004, 0.004], 5), UNDER, TOP, M.counter, { holes: sinks.map(([p, q]) => rounded(p, q, s0, s1, 0.05)) });
  K.quad([[IN, LOW, f], [SIDE, LOW, f], [SIDE, UNDER, f], [IN, UNDER, f]], M.oak, { face: [0, 0, 1] });
  fronts(K, M, 's', f, -1, [0.36, 0.86, 1.24], [y + 0.095, y + 0.52, UNDER - 0.012], M.oak, (i, j) => (j ? 'bar' : i % 2 ? 'barL' : 'barR')); fronts(S, M, 'u', p1, 1, [a1 + 0.2, f - 0.06], [y + 0.095, UNDER - 0.012], M.oak, () => 'barR', { vert: true });
  kick(K, M, [[1.24, f], [p1, f], [p1, a1 + 0.16]], y); K.box(SF.us[0], IN, SF.s1 + 0.004, SF.s1 + 0.03, y - 0.4, UNDER, M.oak);
  for (const [p, q] of sinks) {
    const d = TOP - 0.18; K.quad([[p - 0.01, d, s0 - 0.01], [q + 0.01, d, s0 - 0.01], [q + 0.01, d, s1 + 0.01], [p - 0.01, d, s1 + 0.01]], M.alu, { face: [0, 1, 0] }); K.rod([(p + q) / 2, d, 8.68], [(p + q) / 2, d + 0.004, 8.68], 0.04, M.black, { seg: 12 });
    for (const [m, n, w] of [[[p, s0], [q, s0], [0, 0, -1]], [[p, s1], [q, s1], [0, 0, 1]], [[p, s0], [p, s1], [1, 0, 0]], [[q, s0], [q, s1], [-1, 0, 0]]]) K.quad([[m[0], d, m[1]], [n[0], d, n[1]], [n[0], UNDER + 0.004, n[1]], [m[0], UNDER + 0.004, m[1]]], M.alu, { face: w });
  }
  K.rod([0.82, TOP, 8.9], [0.82, TOP + 0.02, 8.9], 0.026, M.steel, { seg: 10 }); tube(K, [[0.82, TOP, 8.9], [0.82, TOP + 0.3, 8.9], [0.82, TOP + 0.3, 8.7], [0.82, TOP + 0.22, 8.7]], 0.012, M.steel, { seg: 8, bend: 0.08 }); K.rod([0.82, TOP + 0.1, 8.9], [0.89, TOP + 0.13, 8.9], 0.007, M.steel, { seg: 6 });
  lathe(K, 1.18, TOP, 8.86, [[0.03, 0], [0.032, 0.12], [0.012, 0.14], [0.012, 0.17]], M.satin(0x6b3f1e), 10); lathe(K, 0.18, TOP, 8.7, [[0.05, 0], [0.065, 0.05], [0.05, 0.13], [0.03, 0.16]], M.counter, 12); sprig(K, M.satin(0xe8e4da), 0.18, TOP + 0.15, 8.7, 0.16, 0.34, 14);
  bowl(K, M.wicker, 0.12, TOP, 8.12, 0.14, 0.09); for (const [t, s] of [[0.07, 8.1], [0.16, 8.07], [0.13, 8.18]]) lathe(K, t, TOP + 0.055, s, [[0.015, 0], [0.037, 0.025], [0.037, 0.05], [0.012, 0.072]], M.satin(0xd08a2c), 8);
  // over the side run: plants and jars on its back, a board and a bowl on the counter
  for (const [s, r, h] of [[6.3, 0.045, 0.1], [6.42, 0.045, 0.1], [6.54, 0.045, 0.1]]) lathe(K, 2.18, Y.sill, s, [[r, 0], [r, h], [0, h + 0.003]], M.black, 12);
  for (const s of [7.0, 5.9]) { lathe(K, 2.18, Y.sill, s, [[0.045, 0], [0.06, 0.09], [0.05, 0.09]], M.counter, 12); sprig(K, M.satin(0x55713f), 2.18, Y.sill + 0.08, s, 0.12, 0.17, 16); }
  soft(K, filletAll([[1.36, 6.2], [1.66, 6.2], [1.66, 6.62], [1.36, 6.62]], 0.05), TOP, TOP + 0.018, M.tableTop, 0.004); bowl(K, M.counter, 1.52, TOP, 5.82, 0.16, 0.08);
  for (const s of [SF.s0 - 0.03, SA.s1 + 0.03]) tube(K, [[1.08, y + 0.05, s], [1.08, TOP + 0.05, s]], 0.014, M.steel, { seg: 9 });                      // handholds at the stairs
}

/** Steps down into a hull, descending outboard, each lit from under its nosing. */
function companion(K, M, sd, { s0, s1, us }) {
  const H = K.side(sd), n = us.length - 1, rise = (y - SOLE) / (n + 1), un = us[n];
  const riser = (u, yT) => { H.wallU(u, s0, s1, yT, yT + rise, 1, M.oak); H.quad([[u + 0.002, yT + rise - 0.035, s0 + 0.06], [u + 0.002, yT + rise - 0.035, s1 - 0.06], [u + 0.002, yT + rise - 0.025, s1 - 0.06], [u + 0.002, yT + rise - 0.025, s0 + 0.06]], M.lamp, { face: [1, 0, 0] }); };
  for (let i = 0; i < n; i++) { const yT = y - rise * (i + 1); H.floor(us[i], us[i + 1], s0, s1, yT, M.sole); riser(us[i], yT); H.box(us[i + 1] - 0.012, us[i + 1], s0, s1, yT - 0.004, yT + 0.002, M.steel); }
  riser(un, SOLE);
  const skirt = [[us[0], 0.75], [1.62, 0.5], [1.9, SOLE], [un + 0.02, SOLE], [un + 0.02, y], [us[0], y]]; H.sheet(s0, skirt, M.oak2); H.sheet(s1, skirt, M.oak2);
}

/** Ceiling: white panels between two black fore-and-aft tracks with spotlights, strips of light across, and two hatches. */
function ceiling(K, M) {
  const c = Y.ceil, a = AFT + 0.08, b = FWD - 0.3, low = (t0, t1, s0, s1, h, m) => K.quad([[t0, c - h, s0], [t1, c - h, s0], [t1, c - h, s1], [t0, c - h, s1]], m, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) {
    K.box(sd * 0.71, sd * 0.79, a, b, c - 0.012, c, M.black); for (const s of [5.3, 6.4, 7.5, 8.3]) { K.rod([sd * 0.75, c - 0.05, s], [sd * 0.75, c - 0.01, s], 0.022, M.black, { seg: 10 }); K.rod([sd * 0.75, c - 0.052, s], [sd * 0.75, c - 0.05, s], 0.016, M.lamp, { seg: 10 }); }
    for (const s of [5.4, 6.75]) low(sd * 0.8, sd * 2.25, s, s + 0.022, 0.003, M.lamp);
    plate(K, [sd * 1.3 - 0.27, c, 8.2], [1, 0, 0], [0, 0, 1], rounded(-0.03, 0.57, -0.03, 0.53, 0.06), 0.012, M.white, [rounded(0.02, 0.52, 0.02, 0.48, 0.04)]); low(sd * 1.3 - 0.25, sd * 1.3 + 0.25, 8.22, 8.68, 0.004, M.daylight);
  }
  low(-0.7, 0.7, 6.07, 6.092, 0.003, M.lamp); low(-0.7, 0.7, 7.3, 7.322, 0.003, M.lamp); for (const s of [6.75, 8.1]) low(-2.3, 2.3, s, s + 0.004, 0.0015, M.dim);
}
