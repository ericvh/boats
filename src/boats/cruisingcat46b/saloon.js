// Saloon: settee to port, chart table ahead of it, galley to starboard and forward, and the three stairs down into the hulls.
// Which piece stands where comes from the reviews (NOTES.md); sizes are estimated, and finishes follow the other cruising cats here.

import { Y, houseFoot, AFT, FWD, FDOOR, SIDE, LEDGE, LOW, SOLE, PS, SA, SF, ceilY } from './lines.js';
import { filletAll, tube, lathe, plate, rounded, pic, kick, pillow, pads, spot, soft, fronts, upright, books, bowl, sprig } from '../cruisingcat48/parts.js';
import { range } from '../cruisingcat50/util.js';

const y = Y.sole, TOP = LEDGE, UNDER = TOP - 0.04, IN = 1.86;      // IN: outboard of it the hull rooms need the height, and furniture is a shelf only

export function buildSaloon(K, M) {
  // sole, cut away over the stairs
  const e = 1.76, u = 1.1;
  K.prism([[-e, AFT + 0.01], [e, AFT + 0.01], [e, SA.s0], [u, SA.s0], [u, SA.s1], [e, SA.s1], [e, SF.s0], [u, SF.s0], [u, SF.s1], [e, SF.s1], [e, FWD - 0.01], [-e, FWD - 0.01], [-e, PS.s1], [-u, PS.s1], [-u, PS.s0], [-e, PS.s0]], y - 0.05, y, M.sole, { walk: true });
  shell(K, M); settee(K, M); chart(K, M); galley(K, M); companion(K, M, -1, PS); companion(K, M, 1, SA); companion(K, M, 1, SF); ceiling(K, M);
}

/** Sides below the glass, the ledge out to it, the panels on both bulkheads, and the mast's post. */
function shell(K, M) {
  for (const sd of [-1, 1]) {
    const H = K.side(sd), ss = range(AFT + 0.02, 8.5, 0.45), a = AFT + 0.02;
    H.wallU(SIDE, a, 8.6, LOW, LEDGE, -1, M.oak); for (const S of sd < 0 ? [PS] : [SA, SF]) H.wallU(SIDE - 0.002, S.s0 - 0.01, S.s1 + 0.01, ceilY(S.s0) - 0.02, LEDGE, -1, M.oak);
    K.band(ss.map((s) => [sd * SIDE, LEDGE, s]), ss.map((s) => [sd * (houseFoot(s) - 0.03), LEDGE, s]), M.oak, { face: [0, 1, 0] });
    K.band(ss.map((s) => [sd * (houseFoot(s) - 0.035), LEDGE - 0.02, s]), ss.map((s) => [sd * (houseFoot(s) - 0.035), Y.sill + 0.005, s]), M.liner2);
    H.quad([[SIDE - 0.02, LEDGE, 8.5], [2.6, LEDGE, 8.5], [2.42, LEDGE, 8.6], [SIDE - 0.02, LEDGE, 8.6]], M.oak, { face: [0, 1, 0] });
  }
  // forward bulkhead, below and between the windows
  const s = FWD - 0.012, [a, b] = FDOOR, q = (t0, t1, y0, y1, m) => K.quad([[t0, y0, s], [t1, y0, s], [t1, y1, s], [t0, y1, s]], m, { face: [0, 0, 1] });
  q(b + 0.05, IN, y, Y.sill - 0.01, M.oak); q(-IN, a - 0.05, y, Y.sill - 0.01, M.oak); for (const [t0, t1] of [[-2.38, -IN], [IN, 2.38]]) q(t0, t1, LOW, Y.sill - 0.01, M.oak); q(-2.38, 2.38, 2.99, Y.ceil, M.liner); q(b + 0.05, -0.18, Y.sill - 0.01, 2.99, M.liner); q(-1.12, a - 0.05, Y.sill - 0.01, 2.99, M.liner);
  // after bulkhead to starboard: a panel of joinery with the breakers, tank gauges and the battery page, over the stairs' head
  const p = AFT + 0.02; upright(K.quad([[0.98, y, p], [1.74, y, p], [1.74, Y.ceil, p], [0.98, Y.ceil, p]], M.oak, { face: [0, 0, -1] })); upright(K.quad([[1.74, LOW, p], [2.7, LOW, p], [2.7, Y.ceil, p], [1.74, Y.ceil, p]], M.oak, { face: [0, 0, -1] }));
  K.box(1.12, 1.98, p, p + 0.012, 2.28, 2.86, M.gloss(0x111417)); const scr = (n, t0, t1, y0, y1, screen) => { K.box(t0 - 0.012, t1 + 0.012, p + 0.012, p + 0.02, y0 - 0.012, y1 + 0.012, M.black); pic(K, M, n, 's', p + 0.0215, 1, t0, t1, y0, y1, { screen }); };
  scr('gauges', 1.18, 1.4, 2.62, 2.79); scr('data', 1.46, 1.68, 2.62, 2.79, 'data'); scr('audio', 1.74, 1.92, 2.7, 2.77); scr('breakers', 1.18, 1.52, 2.36, 2.49); scr('breakers', 1.58, 1.92, 2.36, 2.49);
  K.rbox(-0.14, 0.14, 8.14, 8.5, y, Y.ceil, M.liner, 0.04); pic(K, M, 'socket', 's', 8.137, -1, -0.05, 0.05, y + 1.2, y + 1.25);
}

/** Port: a U of seats round a table whose top folds out to twice its width, and a shelf behind. */
function settee(K, M) {
  const F = M.fabric, b = y + 0.3, q = y + 0.45, k = y + 0.87, s0 = AFT + 0.14, s1 = PS.s0 - 0.05;
  K.box(-IN + 0.02, -1.08, s0, s1, y, b, M.oak); K.box(-1.08, -0.42, s0, s0 + 0.52, y, b, M.oak); K.box(-1.08, -0.42, s1 - 0.52, s1, y, b, M.oak);
  kick(K, M, [[-0.42, s0 + 0.52], [-0.42, s0]], y); kick(K, M, [[-0.42, s1], [-0.42, s1 - 0.52]], y);
  pads(K, F, [-1.68, -1.04], [s0, s1], [b, q], { ns: 3 }); pads(K, F, [-1.04, -0.39], [s0, s0 + 0.55], [b, q]); pads(K, F, [-1.04, -0.39], [s1 - 0.55, s1], [b, q]);
  pads(K, F, [-1.86, -1.64], [s0, s1], [q - 0.03, k], { ns: 3, r: 0.06 }); pads(K, F, [-1.64, -0.42], [s1 - 0.17, s1 + 0.02], [q - 0.03, k], { nt: 2, r: 0.06 });
  K.box(-SIDE, -IN, AFT + 0.03, s1 + 0.02, LOW, LEDGE, M.oak); K.box(-SIDE, -0.4, s1 + 0.0, s1 + 0.045, LOW - 0.0, LEDGE, M.oak); K.quad([[-0.4, y, s1 + 0.045], [-1.1, y, s1 + 0.045], [-1.1, LOW, s1 + 0.045], [-0.4, LOW, s1 + 0.045]], M.oak, { face: [0, 0, -1] });
  tube(K, [[-1.95, LEDGE, 5.2], [-1.95, LEDGE + 0.06, 5.2], [-1.95, LEDGE + 0.06, 6.5], [-1.95, LEDGE, 6.5]], 0.009, M.steel, { bend: 0.03 });
  books(K, M, -2.3, LEDGE, 5.2, -1, 7); lathe(K, -2.2, LEDGE, 6.2, [[0.05, 0], [0.065, 0.06], [0.045, 0.14], [0.05, 0.17]], M.counter, 12); sprig(K, M.satin(0x6f8459), -2.2, LEDGE + 0.15, 6.2, 0.13, 0.2, 16);
  // table, folded: two leaves one on the other
  const c = (s0 + s1) / 2; for (const s of [c - 0.2, c + 0.2]) { lathe(K, -0.62, y, s, [[0.11, 0], [0.1, 0.02], [0.035, 0.04], [0.035, 0.6], [0.08, 0.62]], M.steel, 12); }
  for (const h of [0.62, 0.655]) soft(K, filletAll([[-0.96, c - 0.42], [-0.3, c - 0.42], [-0.3, c + 0.42], [-0.96, c + 0.42]], 0.06), y + h, y + h + 0.03, M.oak, 0.01); for (const s of [c - 0.3, c + 0.3]) K.box(-0.305, -0.292, s - 0.04, s + 0.04, y + 0.63, y + 0.68, M.steel);
  bowl(K, M.satin(0x8a5c33), -0.62, y + 0.685, c, 0.12, 0.07);
  pillow(K, M, M.pillowSage, -1.5, q, s0 + 0.35, 60, 0.42); pillow(K, M, M.pillowCream, -1.52, q, c, 90, 0.42); pillow(K, M, M.pillowRust, -1.48, q, s1 - 0.42, 125, 0.4);
}

/** Port forward: a chart table with a seat facing ahead, over the foredeck. */
function chart(K, M) {
  const h = y + 0.74, s = 8.08, H = K.side(-1);
  // back of the stairs, up to the ledge
  K.box(-IN, -1.1, PS.s1 + 0.006, PS.s1 + 0.04, y, LEDGE, M.oak); K.box(-SIDE, -IN, PS.s1 + 0.006, PS.s1 + 0.04, LOW, LEDGE, M.oak); K.box(-SIDE, -IN, PS.s1 + 0.04, FWD - 0.01, LOW, LEDGE, M.oak);
  // seat
  K.rbox(-1.82, -1.12, PS.s1 + 0.05, 7.93, y, y + 0.36, M.oak, 0.012); pads(K, M.fabric, [-1.83, -1.1], [PS.s1 + 0.13, 7.95], [y + 0.36, y + 0.48], { nt: 2 }); pads(K, M.fabric, [-1.83, -1.1], [PS.s1 + 0.05, PS.s1 + 0.17], [y + 0.46, y + 0.92], { nt: 2, r: 0.05 });
  // desk with its fiddle, drawer and pedestal
  K.box(-IN, -1.06, s, FWD - 0.012, h - 0.12, h, M.oak); K.box(-IN, -1.06, s, s + 0.015, h, h + 0.022, M.oak); K.box(-1.075, -1.06, s, FWD - 0.012, h, h + 0.022, M.oak); K.box(-1.3, -1.06, s + 0.08, FWD - 0.012, y, h - 0.12, M.oak);
  fronts(K, M, 's', s, -1, [-1.84, -1.32, -1.08], [h - 0.11, h - 0.01], M.oak, () => 'knob'); fronts(H, M, 'u', 1.06, -1, [s + 0.1, FWD - 0.03], [y + 0.1, y + 0.36, h - 0.13], M.oak, () => 'bar');
  // displays on the bulkhead behind it, below the window; radio, lamp, chart
  const p = FWD - 0.014; K.box(-1.84, -1.08, p - 0.012, p, h + 0.03, h + 0.2, M.gloss(0x111417));
  for (const [n, a, b, scr] of [['chart', -1.8, -1.56, 'chart'], ['wind', -1.52, -1.34, 'wind'], ['audio', -1.3, -1.12]]) pic(K, M, n, 's', p - 0.0135, -1, a, b, h + 0.05, h + 0.18, { screen: scr });
  K.box(-1.7, -1.24, s + 0.08, s + 0.38, h, h + 0.002, M.linen); K.rod([-1.6, h + 0.007, s + 0.12], [-1.34, h + 0.007, s + 0.3], 0.005, M.satin(0xa5281f), { seg: 5 });
  tube(K, [[-1.81, h, 8.5], [-1.81, h + 0.34, 8.5], [-1.7, h + 0.4, 8.42]], 0.007, M.black, { seg: 5, bend: 0.08 }); K.rod([-1.72, h + 0.4, 8.43], [-1.64, h + 0.37, 8.38], 0.018, M.black, { seg: 8, r2: 0.026 });
}

/** Starboard: cooker and drawer fridge in a run along the side between the two stairs, and the double sink under the forward window. */
function galley(K, M) {
  const S = K.side(1), u = 1.4, a = SA.s1 + 0.04, b = SF.s0 - 0.04, c = SF.s1 + 0.04, e = FWD - 0.013;
  // run along the side
  S.wallU(u, a, b, y, UNDER, -1, M.oak); for (const [s, d] of [[a, -1], [b, 1]]) { S.wallS(s, u, 1.94, y, UNDER, d, M.oak); S.wallS(s, 1.94, SIDE, LOW - 0.02, UNDER, d, M.oak); } kick(K, M, [[u, b], [u, a]], y);
  const hob = [1.5, 1.98, 5.78, 6.34];
  K.prism(filletAll([[u - 0.02, a - 0.012], [SIDE, a - 0.012], [SIDE, b + 0.012], [u - 0.02, b + 0.012]], [0, 0.03, 0.004, 0.004, 0.03], 2), UNDER, TOP, M.counter);
  fronts(S, M, 'u', u, -1, [6.4, b - 0.01], [y + 0.095, y + 0.47, UNDER - 0.012], M.alu, () => 'bar');               // drawer fridge and freezer
  K.rbox(...hob, TOP, TOP + 0.008, M.gloss(0x0c0e10), 0.004); for (const [t, s, r] of [[1.62, 5.92, 0.08], [1.85, 5.92, 0.065], [1.62, 6.2, 0.065], [1.85, 6.2, 0.08]]) for (const k of [1, 0.93]) K.rod([t, TOP + 0.008, s], [t, TOP + 0.0085 + (1 - k) * 0.004, s], r * k, k === 1 ? M.dim : M.black, { seg: 22 });      // electric (SAIL)
  S.box(u - 0.012, u, 5.7, 6.39, y + 0.2, y + 0.77, M.alu); S.box(u - 0.016, u - 0.011, 5.78, 6.31, y + 0.27, y + 0.6, M.darkGlass); pic(K, M, 'oven', 't', u - 0.0125, -1, 5.72, 6.37, y + 0.69, y + 0.76); S.box(u - 0.01, u, 5.7, 6.39, y + 0.1, y + 0.19, M.oak);
  tube(K, [[u - 0.012, y + 0.64, 5.8], [u - 0.05, y + 0.64, 5.8], [u - 0.05, y + 0.64, 6.29], [u - 0.012, y + 0.64, 6.29]], 0.008, M.steel, { bend: 0.02 }); for (const d of [0.036, 0.064]) K.rbox(u - d - 0.006, u - d + 0.006, 5.95, 6.13, y + 0.36, y + 0.65, M.towel, 0.004);
  tube(K, [[u - 0.03, TOP + 0.0, a + 0.03], [u - 0.03, TOP + 0.06, a + 0.03], [u - 0.03, TOP + 0.06, 6.36], [u - 0.03, TOP, 6.36]], 0.009, M.steel, { bend: 0.03 });
  // forward run: double sink, microwave in its inboard end, lockers
  const f = c + 0.12; S.wallU(0.24, f, e, y, UNDER, -1, M.oak); K.quad([[0.24, y, f], [IN, y, f], [IN, UNDER, f], [0.24, UNDER, f]], M.oak, { face: [0, 0, 1] }); K.quad([[IN, LOW, f], [SIDE, LOW, f], [SIDE, UNDER, f], [IN, UNDER, f]], M.oak, { face: [0, 0, 1] });
  fronts(K, M, 's', f, -1, [0.26, 0.66, 1.1, 1.52, 1.84], [y + 0.095, y + 0.52, UNDER - 0.012], M.oak, (i, j) => (j ? 'bar' : i % 2 ? 'barL' : 'barR')); kick(K, M, [[IN, f], [0.24, f]], y);
  S.wallS(c, 1.1, IN, y, y + 0.02, -1, M.oak); K.box(1.1, IN, SF.s1 + 0.004, SF.s1 + 0.03, y, y + 0.02, M.oak);
  const sinks = [[0.56, 0.92], [0.98, 1.34]], s0 = 8.12, s1 = 8.42;
  K.prism(filletAll([[0.21, f - 0.025], [SIDE, f - 0.025], [SIDE, e], [0.21, e]], [0, 0.03, 0.004, 0.004, 0.004], 2), UNDER, TOP, M.counter, { holes: sinks.map(([p, q]) => rounded(p, q, s0, s1, 0.05)) });
  for (const [p, q] of sinks) {
    const d = TOP - 0.18; K.quad([[p - 0.01, d, s0 - 0.01], [q + 0.01, d, s0 - 0.01], [q + 0.01, d, s1 + 0.01], [p - 0.01, d, s1 + 0.01]], M.alu, { face: [0, 1, 0] }); K.rod([(p + q) / 2, d, 8.27], [(p + q) / 2, d + 0.004, 8.27], 0.04, M.black, { seg: 12 });
    for (const [m, n, w] of [[[p, s0], [q, s0], [0, 0, -1]], [[p, s1], [q, s1], [0, 0, 1]], [[p, s0], [p, s1], [1, 0, 0]], [[q, s0], [q, s1], [-1, 0, 0]]]) K.quad([[m[0], d, m[1]], [n[0], d, n[1]], [n[0], UNDER + 0.004, n[1]], [m[0], UNDER + 0.004, m[1]]], M.alu, { face: w });
  }
  K.rod([0.95, TOP, 8.49], [0.95, TOP + 0.02, 8.49], 0.026, M.steel, { seg: 10 }); tube(K, [[0.95, TOP, 8.49], [0.95, TOP + 0.3, 8.49], [0.95, TOP + 0.3, 8.29], [0.95, TOP + 0.22, 8.29]], 0.012, M.steel, { seg: 8, bend: 0.08 }); K.rod([0.95, TOP + 0.1, 8.49], [1.02, TOP + 0.13, 8.49], 0.007, M.steel, { seg: 6 });
  lathe(K, 1.42, TOP, 8.48, [[0.03, 0], [0.032, 0.12], [0.012, 0.14], [0.012, 0.17]], M.satin(0xc9a56a), 10); bowl(K, M.satin(0x9a6a3c), 1.9, TOP, 8.28, 0.15, 0.08); for (const [t, s] of [[1.85, 8.26], [1.95, 8.24], [1.91, 8.35]]) lathe(K, t, TOP + 0.045, s, [[0.015, 0], [0.037, 0.025], [0.037, 0.05], [0.012, 0.072]], M.satin(0xd08a2c), 8);
  // over the side run: jars and a knife block on the counter, sockets
  for (const [s, r, h] of [[6.62, 0.045, 0.17], [6.74, 0.045, 0.13], [6.86, 0.04, 0.1]]) { lathe(K, 2.24, TOP, s, [[r, 0], [r, h], [r * 0.95, h + 0.003]], M.counter, 12); lathe(K, 2.24, TOP + h, s, [[r * 1.04, 0], [r * 1.04, 0.015], [0, 0.016]], M.tableTop, 12); }
  plate(K, [2.12, TOP, 6.52], [1, 0, 0], [0, 1, 0], [[0, 0], [0.12, 0], [0.09, 0.2], [0.02, 0.24]], -0.11, M.tableTop); for (const x of [0.03, 0.055, 0.08]) K.rod([2.12 + x, TOP + 0.21, 6.46], [2.11 + x, TOP + 0.28, 6.46], 0.008, M.black, { seg: 5 });
  for (const s of [SF.s0 - 0.03, SA.s1 + 0.03]) K.rod([1.12, y, s], [1.12, Y.ceil, s], 0.02, M.steel, { seg: 10 });                      // handholds at the stairs
}

/** Steps down into a hull, descending outboard, each lit from under its nosing. */
function companion(K, M, sd, { s0, s1, us }) {
  const H = K.side(sd), n = us.length - 1, rise = (y - SOLE) / (n + 1), un = us[n];
  const riser = (u, yT) => { H.wallU(u, s0, s1, yT, yT + rise, 1, M.oak); H.quad([[u + 0.002, yT + rise - 0.035, s0 + 0.06], [u + 0.002, yT + rise - 0.035, s1 - 0.06], [u + 0.002, yT + rise - 0.025, s1 - 0.06], [u + 0.002, yT + rise - 0.025, s0 + 0.06]], M.lamp, { face: [1, 0, 0] }); };
  for (let i = 0; i < n; i++) { const yT = y - rise * (i + 1); H.floor(us[i], us[i + 1], s0, s1, yT, M.sole); riser(us[i], yT); H.box(us[i + 1] - 0.012, us[i + 1], s0, s1, yT - 0.004, yT + 0.002, M.steel); }
  riser(un, SOLE);
  const skirt = [[us[0], 0.75], [1.62, 0.5], [1.9, SOLE], [un + 0.02, SOLE], [un + 0.02, y], [us[0], y]]; H.sheet(s0, skirt, M.oak2); H.sheet(s1, skirt, M.oak2);
}

/** Ceiling: lined panels with shadow gaps, light coves, downlights and two hatches. */
function ceiling(K, M) {
  const c = Y.ceil, low = (t0, t1, a, b, h, m) => K.quad([[t0, c - h, a], [t1, c - h, a], [t1, c - h, b], [t0, c - h, b]], m, { face: [0, -1, 0] });
  K.prism(filletAll([[-0.85, 5.1], [0.85, 5.1], [0.85, 7.9], [-0.85, 7.9]], 0.08), c - 0.05, c - 0.004, M.beige);
  for (const sd of [-1, 1]) {
    K.box(sd * 0.87, sd * 0.9, 5.15, 7.85, c - 0.012, c + 0.001, M.lamp); K.quad([[sd * 1.5, c - 0.004, 5.0], [sd * 2.5, c - 0.004, 5.0], [sd * 2.5, c - 0.004, 7.9], [sd * 1.5, c - 0.004, 7.9]], M.beige, { face: [0, -1, 0] });
    plate(K, [sd * 1.3 - 0.27, c, 8.1], [1, 0, 0], [0, 0, 1], rounded(-0.03, 0.57, -0.03, 0.53, 0.06), 0.012, M.white, [rounded(0.02, 0.52, 0.02, 0.48, 0.04)]); low(sd * 1.3 - 0.25, sd * 1.3 + 0.25, 8.12, 8.58, 0.004, M.daylight);
    for (const s of [5.5, 6.5, 7.5]) spot(K, M, sd * 2.0, c - 0.004, s, 0.034);
  }
  for (const s of [5.5, 6.5, 7.5]) for (const t of [-0.45, 0.45]) spot(K, M, t, c - 0.05, s, 0.034);
  for (const s of [6.05, 7.0]) low(-0.85, 0.85, s, s + 0.004, 0.0515, M.dim);
}
